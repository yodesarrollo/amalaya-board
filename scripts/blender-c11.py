"""Audita y renderiza la geometría de producción del 89. Requiere Blender 4.3.2 y GDAL/GEOS.

node scripts/exportar-c11-revision.mjs /tmp/c11.json
blender -b -t 2 --python-exit-code 1 -P scripts/blender-c11.py -- /tmp/c11.json /tmp/c11
"""
import hashlib
import json
import math
import sys
from collections import defaultdict
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import closest_point_on_tri
from osgeo import ogr

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / "public/levantamiento/evidence/D1-12/20261110-modelado"
args = sys.argv[sys.argv.index("--") + 1:]
source, output = map(Path, args[:2])
output = output.resolve()
output.mkdir(parents=True, exist_ok=True)
source_bytes = source.read_bytes()
world = json.loads(source_bytes)
source_hash = hashlib.sha256(source_bytes).hexdigest()
world_hash = hashlib.sha256((ROOT/"public/levantamiento/world.js").read_bytes()).hexdigest()
if world.get("worldSha256") != world_hash:
    raise ValueError("La exportación de mallas no corresponde al SHA-256 del world.js del checkout")
walkway_name = "Ajuste visual · sidewalk · C11"
walkway_meshes = [m for m in world["meshes"] if m["name"] == walkway_name]
if not walkway_meshes or not any(m["faces"] for m in walkway_meshes):
    raise ValueError("Falta la malla de banqueta C11 o carece de triángulos")
adjustment = json.loads((ROOT/"public/levantamiento/ajuste-visual/cuadras.json").read_text())
canonical_plan = next(p for p in adjustment["planCorrections"] if p["id"] == "D1-12")
if len(world["plan"]["holes"]) != 2:
    raise ValueError("Se requieren los dos anillos de patio del 89")
assert bpy.app.version == (4, 3, 2)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1.0


def ring(points):
    r = ogr.Geometry(ogr.wkbLinearRing)
    for x, z in points:
        r.AddPoint_2D(x, z)
    r.CloseRings()
    return r


def polygon(points, holes=()):
    shape = ogr.Geometry(ogr.wkbPolygon)
    shape.AddGeometry(ring(points))
    for hole in holes:
        shape.AddGeometry(ring(hole))
    return shape


def union(shapes):
    multi = ogr.Geometry(ogr.wkbMultiPolygon)
    for shape in shapes:
        if shape.GetArea() > 1e-10:
            multi.AddGeometry(shape)
    return multi.UnionCascaded() if multi.GetGeometryCount() else multi


def above(vertices, height):
    """Recortar el triángulo con el plano horizontal antes de proyectarlo."""
    result = []
    for a, b in zip(vertices, vertices[1:] + vertices[:1]):
        if (a[1] > height) != (b[1] > height):
            t = (height - a[1]) / (b[1] - a[1])
            result.append([a[k] + t * (b[k] - a[k]) for k in range(3)])
        if b[1] > height:
            result.append(b)
    return result


def linear_color(value):
    value /= 255
    return value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4


def material(color):
    if color in bpy.data.materials:
        return bpy.data.materials[color]
    m = bpy.data.materials.new(color)
    rgba = [linear_color(int(color[i:i+2], 16)) for i in (0, 2, 4)] + [1]
    m.diffuse_color = rgba
    m.use_nodes = True
    shader = m.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = rgba
    shader.inputs["Roughness"].default_value = .95
    return m


def collection(name):
    c = bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c


building = collection("89 · D1-12")
context = collection("Contexto · calles, banquetas y vecinos")
review = collection("Cámaras de revisión")
environment = collection("Iluminación y fondo de render")
triangles = defaultdict(int)
projections = defaultdict(list)
high_surfaces = []
bounds_y = defaultdict(list)
sidewalk = []
verts_bvh, faces_bvh = [], []

for idx, m in enumerate(world["meshes"]):
    if len(m["colors"]) != len(m["faces"]) or not m["faces"]:
        raise ValueError(f"Malla vacía o triángulos sin color en {m['name']}")
    if not all(len(v)==3 and all(math.isfinite(x) for x in v) for v in m["vertices"]):
        raise ValueError(f"Vértices inválidos en {m['name']}")
    if not all(len(face)==3 and all(isinstance(i,int) and 0<=i<len(m["vertices"]) for i in face)
               for face in m["faces"]):
        raise ValueError(f"Índices de triángulo inválidos en {m['name']}")
    owner = m["owner"]
    vertices = [(x, -z, y) for x, y, z in m["vertices"]]
    me = bpy.data.meshes.new(m["name"])
    me.from_pydata(vertices, [], m["faces"])
    me.update()
    me.calc_loop_triangles()
    assert len(me.loop_triangles) == len(m["faces"])
    obj = bpy.data.objects.new(f"{idx:02d} · {owner or 'Suelo'} · {m['name']}", me)
    (building if owner == "D1-12" else context).objects.link(obj)
    obj["origen"] = "/".join(m["path"])
    palette = dict.fromkeys(m["colors"])
    slots = {c: i for i, c in enumerate(palette)}
    for color in palette:
        me.materials.append(material(color))
    for face, color in zip(me.polygons, m["colors"]):
        face.material_index = slots[color]
    triangles[owner or "suelo"] += len(me.loop_triangles)
    offset = len(verts_bvh)
    verts_bvh.extend(vertices)
    faces_bvh.extend([[offset+i for i in f] for f in m["faces"]])
    if owner:
        bounds_y[owner].extend(p[1] for p in m["vertices"])
    for f in m["faces"]:
        v = [m["vertices"][i] for i in f]
        p = polygon([(x,z) for x,y,z in v])
        if p.GetArea() > 1e-10:
            if owner:
                projections[owner].append(p)
            if m["name"] == walkway_name:
                sidewalk.append(p)
        # Sólo el suelo se excluye del ensayo de cielo abierto.
        elevated = above(v, .20)
        if len(elevated) >= 3:
            clipped = polygon([(x,z) for x,y,z in elevated])
            if clipped.GetArea() > 1e-10:
                high_surfaces.append(clipped)

projections = {key: union(value) for key, value in projections.items()}
sky_obstructions = union(high_surfaces)
bvh = BVHTree.FromPolygons(verts_bvh, faces_bvh, all_triangles=True)
courtyards = []
for index, vertices in enumerate(world["plan"]["holes"], start=1):
    hole = polygon(vertices)
    if not hole.IsValid() or not math.isfinite(hole.GetArea()) or hole.GetArea() <= 0:
        raise ValueError(f"El patio {index} debe tener un polígono válido de área positiva")
    overlap = sky_obstructions.Intersection(hole).GetArea()
    core = hole.Buffer(-.02)
    if core.IsEmpty() or not math.isfinite(core.GetArea()) or core.GetArea() <= 0:
        raise ValueError(f"El patio {index} carece de interior medible")
    core_overlap = sky_obstructions.Intersection(core).GetArea()
    center = hole.Centroid()
    # Sondas independientes en el BVH de todas las caras, en el centro y hacia cada vértice.
    rays = []
    for x,z in [(center.GetX(),center.GetY())] + [
        ((center.GetX()+x)/2,(center.GetY()+z)/2) for x,z in vertices
    ]:
        hit = bvh.ray_cast((x,-z,80), (0,0,-1), 82)[0]
        rays.append({"xz":[x,z], "primer_impacto_m":None if hit is None else hit.z})
    courtyards.append({"patio":index, "area_m2":hole.GetArea(), "proyeccion_ocupada_sobre_020_m_m2":overlap,
                       "area_interior_a_002_m_del_borde_m2":core.GetArea(), "ocupa_interior_m2":core_overlap,
                       "ocupa_tras_margen_00001_m_m2":sky_obstructions.Intersection(hole.Buffer(-.0001)).GetArea(),
                       "sondas":rays})

if (world["plan"]["points"] != canonical_plan["points"] or
        world["plan"]["holes"][0] != canonical_plan["holes"][0] or
        world["plan"]["holes"][1] == canonical_plan["holes"][1]):
    raise ValueError("R2 requiere el contorno y patio mayor originales y el patio menor reanclado")

registry = json.loads((ROOT/"public/levantamiento/cuadras.json").read_text())
c11 = next(b for b in registry["blocks"] if b["id"]=="C11")
rings = c11["boundaryLocal"]["coordinates"][0]
lot = polygon(rings[0], rings[1:])
plan = polygon(world["plan"]["points"], world["plan"]["holes"])
envelope = projections["D1-12"]
sidewalk = union(sidewalk)
if sidewalk.IsEmpty() or not math.isfinite(sidewalk.GetArea()) or sidewalk.GetArea() <= 0:
    raise ValueError("La banqueta C11 carece de superficie medible")
reference = next(r for r in adjustment["surfaces"] if r["id"]=="C11" and r["kind"]=="sidewalk")
canonical_sidewalk = union([polygon(p["points"],p["holes"]) for p in reference["polygons"]])
missing_area = sidewalk.SymmetricDifference(canonical_sidewalk).GetArea()
# Admite el redondeo del constructor Three en vértices de ~200 m (0.00133 m² en la base).
if not math.isfinite(missing_area) or missing_area > .01:
    raise ValueError(f"La cobertura de banqueta difiere del ajuste canónico: {missing_area} m²")
clearance = {}
for label, p in [("planta_efectiva",plan),("proyeccion_todas_las_mallas_89",envelope)]:
    clearance[label] = {"a_banqueta_m":p.Distance(sidewalk),
                        "a_limite_INEGI_m":p.Distance(lot.Boundary()),
                        "sobre_banqueta_m2":p.Intersection(sidewalk).GetArea(),
                        "fuera_limite_INEGI_m2":p.Difference(lot).GetArea()}

# Clip tridimensional contra los tres semiplanos XZ de cada triángulo de banqueta.
# Conserva la altura en la frontera aun cuando una cara vertical proyecta una línea.
def clip_sidewalk(points, sidewalk_face):
    verts = [(v[0],v[2]) for v in sidewalk_face]
    orientation = sum(p[0]*q[1]-q[0]*p[1] for p,q in zip(verts,verts[1:]+verts[:1]))
    if abs(orientation) < 1e-12:
        return []
    sign = 1 if orientation > 0 else -1
    for (x,z),(u,w) in zip(verts,verts[1:]+verts[:1]):
        result = []
        for a,b in zip(points,points[1:]+points[:1]):
            da = sign*((u-x)*(a[2]-z)-(w-z)*(a[0]-x))
            db = sign*((u-x)*(b[2]-z)-(w-z)*(b[0]-x))
            if (da>=0) != (db>=0):
                t = da/(da-db)
                result.append([a[i]+t*(b[i]-a[i]) for i in range(3)])
            if db>=0:
                result.append(b)
        points = result
    return points


paving_triangles = []
for m in world["meshes"]:
    if m["name"] == walkway_name:
        paving_triangles.extend([[m["vertices"][i] for i in f] for f in m["faces"]])
if not paving_triangles:
    raise ValueError("Se requieren triángulos de banqueta para la distancia 3D")
levels = defaultdict(list)
touches_paving = False
for m in world["meshes"]:
    if m["owner"] != "D1-12":
        continue
    for face, color in zip(m["faces"], m["colors"]):
        t = [m["vertices"][i] for i in face]
        for paved in paving_triangles:
            clipped = clip_sidewalk(t, paved)
            if clipped:
                assert max(p[1] for p in paved) - min(p[1] for p in paved) < 1e-5
                heights = [p[1]-paved[0][1] for p in clipped]
                levels[color].extend(heights)
                touches_paving |= min(heights)<=0<=max(heights)

clearance["vuelo_sobre_banqueta"] = {
    "referencia":"Alturas verticales libres y máximas sobre los triángulos de banqueta, por color de la malla.",
    "alturas_sobre_pavimento_m_por_color":{color:[min(v),max(v)] for color,v in levels.items()},
    "altura_libre_minima_m":min(min(v) for v in levels.values()) if levels else None,
}

# Para triángulos disjuntos el mínimo ocurre vértice-cara o arista-arista.
# Si tocan el plano dentro de la banqueta, el recorte anterior da distancia cero.
def minimum_pair(t1, t2, best):
    for vertices, other in [(t1,t2), (t2,t1)]:
        for point in vertices:
            best = min(best, (point-closest_point_on_tri(point,*other)).length)
    for a,b in zip(t1,t1[1:]+t1[:1]):
        u = b-a
        for c,d in zip(t2,t2[1:]+t2[:1]):
            v, w = d-c, a-c
            aa,bb,cc,dd,ee = u@u,u@v,v@v,u@w,v@w
            den = aa*cc-bb*bb
            if den <= 1e-12*aa*cc:
                continue
            k, l = (bb*ee-cc*dd)/den,(aa*ee-bb*dd)/den
            if 0<=k<=1 and 0<=l<=1:
                best = min(best, (w+k*u-l*v).length)
    return best


def box(vertices):
    return [(min(p[k] for p in vertices), max(p[k] for p in vertices)) for k in range(3)]


min_surface = math.inf
paving_boxes = [(box(t),[Vector(v) for v in t]) for t in paving_triangles]
for m in world["meshes"]:
    if m["owner"] != "D1-12":
        continue
    for face in m["faces"]:
        t = [m["vertices"][i] for i in face]
        b = box(t)
        for c,paved in paving_boxes:
            lower_bound = sum(max(0,y[0]-x[1],x[0]-y[1])**2 for x,y in zip(b,c))
            if lower_bound >= min_surface**2:
                continue
            min_surface = minimum_pair([Vector(v) for v in t],paved,min_surface)
if not math.isfinite(min_surface):
    raise ValueError("No se obtuvo una distancia finita entre el 89 y el pavimento")
if touches_paving:
    min_surface = 0.0
clearance["malla_89_a_superficie_banqueta_distancia_euclidea_3D_m"] = min_surface

neighbors = []
for owner, p in projections.items():
    if owner == "D1-12":
        continue
    intersection = envelope.Intersection(p).GetArea()
    refs, z = bounds_y["D1-12"], bounds_y[owner]
    vertical = max(0, min(max(refs),max(z))-max(min(refs),min(z)))
    neighbors.append({"id":owner, "separacion_XZ_m":envelope.Distance(p),
                      "interseccion_XZ_m2":intersection, "intervalo_y_comun_m":vertical,
                      "solape_volumetrico_descartado":intersection <= 1e-8 or vertical==0})

# Iluminación, pose y aspecto reproducen el protocolo Blender histórico.
sun_data = bpy.data.lights.new("Sol suroeste", "SUN")
sun_data.energy, sun_data.angle = 3.6, math.radians(.6)
sun = bpy.data.objects.new("Sol suroeste", sun_data)
environment.objects.link(sun)
az, el = math.radians(225), math.radians(36)
sun.rotation_euler = Vector((math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),
                             math.sin(el))).to_track_quat("Z","Y").to_euler()
sun_default = sun.rotation_euler.copy()
scene.world = bpy.data.worlds.new("Cielo")
scene.world.use_nodes = True
bg = scene.world.node_tree.nodes["Background"]
bg.inputs[0].default_value = (.52,.66,.84,1)
bg.inputs[1].default_value = .9
ground = bpy.data.meshes.new("Fondo ilustrativo · excluido de las mediciones")
ground.from_pydata([(-3000,-3000,-.03),(3000,-3000,-.03),(3000,3000,-.03),(-3000,3000,-.03)],
                   [], [(0,1,2,3)])
ground.materials.append(material("bab4a4"))
environment.objects.link(bpy.data.objects.new("Fondo ilustrativo · sólo render", ground))
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 16
scene.cycles.use_denoising = False
scene.view_settings.view_transform = "Standard"
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = 960,660,100
scene.render.image_settings.file_format = "PNG"
scene.render.threads_mode = "FIXED"
scene.render.threads = 2


def camera(name):
    cam = bpy.data.cameras.new(name)
    cam.clip_end = 2000
    ob = bpy.data.objects.new(name, cam)
    review.objects.link(ob)
    return ob


cameras = []
camera_rows = json.loads((EVIDENCE/"camaras.json").read_text())
for name,lat,lng,heading,fov,pitch,eye in camera_rows:
    ob = camera(name)
    ob.data.angle = math.radians(fov)
    ob.location = ((lng + 110.9547151)*97200, -(29.076115-lat)*110950, eye)
    ob.rotation_euler = (math.radians(90+pitch),0,-math.radians(heading))
    cameras.append(ob)
photo = next(ob for ob in cameras if ob.name == "foto-streetview")
comparison = camera("bavispe-cotejo")
comparison.location = (photo.location.x,photo.location.y,2.14)
comparison.rotation_euler = photo.rotation_euler
comparison.data.angle = math.radians(112)
cameras.append(comparison)
top = camera("cenital")
top.data.type = "ORTHO"
top.data.ortho_scale = 86
top.location = (-97,-206,80)
cameras.append(top)
nw = camera("noroeste")
nw.data.angle = math.radians(65)
nw.location = (-145,-160,14)
nw.rotation_euler = (Vector((-104,-201,3))-nw.location).to_track_quat("-Z","Y").to_euler()
cameras.append(nw)
resolutions = {"bavispe-cotejo":(1440,784),"cenital":(860,680)}

checks = {
    "dos_patios_abiertos":len(courtyards)==2 and all(
        p["ocupa_tras_margen_00001_m_m2"] < 1e-8 and
        all(r["primer_impacto_m"] is None or r["primer_impacto_m"]<=.20 for r in p["sondas"])
        for p in courtyards
    ),
    "sin_solapes_con_los_nueve_edificios_del_recorte":len(neighbors)==9 and
        all(n["solape_volumetrico_descartado"] for n in neighbors),
    "planta_y_relieve_dentro_del_limite_INEGI":all(
        clearance[k]["fuera_limite_INEGI_m2"] < 1e-8 for k in ("planta_efectiva","proyeccion_todas_las_mallas_89")
    ),
    "sin_contacto_con_pavimento":min_surface>0,
    "sin_vuelo_sobre_banqueta":clearance["proyeccion_todas_las_mallas_89"]["sobre_banqueta_m2"] < 1e-8 and not levels,
    "herrerias_con_geometria":set(["Base de jaula","Marco oscuro","Barrotes de jaula",
                                  "Coronamiento de jaula","Barras horizontales","Aros centrales"])
                               <= {m["name"] for m in world["meshes"] if m["owner"]=="D1-12"},
    "ocho_camaras":len(cameras)==8,
}
report = {"controles":checks,"version_blender":bpy.app.version_string, "world_sha256":world["worldSha256"],
          "insumos":{"sha256_archivo_de_mallas":source_hash,"mallas_banqueta_C11":len(walkway_meshes),
                     "triangulos_banqueta_C11":len(paving_triangles),"area_banqueta_C11_m2":sidewalk.GetArea(),
                     "diferencia_simetrica_con_poligono_de_banqueta_m2":missing_area},
          "triangulos_por_propietario":triangles, "triangulos_recorte_sin_fondo":sum(triangles.values()),
          "mallas_89":len(building.objects), "plan_efectivo":world["plan"],
          "cota_apertura_m":.20, "patios":courtyards, "distancias_horizontales":clearance,
          "colision_entre_propietarios":{"candidatos_sin_descartar":sum(not n["solape_volumetrico_descartado"] for n in neighbors),
                                          "limite":"Proyección de todos los triángulos de cada edificio visible en el recorte. Excluye uniones internas y contextos que no están modelados.",
                                          "pares":neighbors},
          "camaras":[{"nombre":cam.name,"posicion_Blender":list(cam.location),
                      "euler_xyz_rad":list(cam.rotation_euler),"tipo":cam.data.type,
                      "fov_horizontal_grados":math.degrees(cam.data.angle) if cam.data.type=="PERSP" else None,
                      "resolucion_px":list(resolutions.get(cam.name,(960,660)))}
                     for cam in cameras],
          "cenital":{"limites_xz":[-140,172,-54,240],"ancho_m":86,"norte_arriba":True},
          "resolucion_px":[960,660]}
(output/"auditoria.json").write_text(json.dumps(report,ensure_ascii=False,indent=2,allow_nan=False)+"\n")
scene.camera = top
scene.render.resolution_x, scene.render.resolution_y = resolutions[top.name]
scene.render.filepath = "//cenital.png"
bpy.context.preferences.filepaths.save_version = 0
if "--solo-auditoria" not in args[2:]:
    bpy.ops.wm.save_as_mainfile(filepath=str(output/"C11-89.blend"),compress=True)
render = not any(flag in args[2:] for flag in ("--sin-render","--solo-auditoria"))
requested = next((a.split("=",1)[1].split(",") for a in args[2:] if a.startswith("--vistas=")),None)
for cam in (cameras if render else []):
    if requested is not None and cam.name not in requested:
        continue
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = resolutions.get(cam.name,(960,660))
    if cam == comparison:
        # Frente iluminado de sur en el cotejo. Las sombras de los aros quedan
        # junto al propio eje y no duplican el dibujo de la herrería.
        sun.rotation_euler = Vector((0,-math.cos(el),math.sin(el))).to_track_quat("Z","Y").to_euler()
    else:
        sun.rotation_euler = sun_default
    scene.render.filepath = str(output/(cam.name+".png"))
    bpy.ops.render.render(write_still=True)

if not all(checks.values()):
    raise RuntimeError("Controles pendientes: " + ", ".join(k for k,v in checks.items() if not v))
