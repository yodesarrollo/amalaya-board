"""Reproduce la escena y las comparativas de 21/C33 a partir del recorrido detallado.

Desde el repositorio con dependencias JS instaladas:
  blender -b -t 4 --factory-startup --python-exit-code 1 --python scripts/blender-c33.py -- --salida /tmp/c33 --base /ruta/al/checkout/0835523 --espacio /tmp/espacio.json

Los ejes del tablero (x, altura, z-sur) pasan a (x, -z, altura), en metros.
Las comparativas ortográficas usan la referencia geográfica y la escala de cámara.
"""
import argparse
import hashlib
import json
import math
import subprocess
import sys
from pathlib import Path

import bpy
from mathutils import Vector
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public/levantamiento"
UNITS = {"A1-01": 74, "A1-04": 75}

# Reutiliza el constructor detallado del recorrido, antes de fusionar por material.
# No recrea vanos ni equipos en Python. Conserva la transformación y el material
# de cada triángulo que Three dibuja bajo el propietario de cada edificio.
EXPORT = r"""
import assert from 'node:assert/strict';
import { loadWorld } from './scripts/sidewalk-real/load-world.mjs';
import { CUADRA_DETAILS } from './public/levantamiento/cuadra-detail-data.js';
import { SHEET_PLANS } from './public/levantamiento/sheet-plan-data.js';
const {R, world} = await loadWorld();
const before = process.argv.at(-1) === 'antes';
world.updateMatrixWorld(true);
const records = before ? SHEET_PLANS.filter(p=>['A1-01','A1-04'].includes(p.id)).map(p=>({
  id:p.id, height:p.heightMeters, hypothesis:{revision:'0835523',tipo:'Planta física'}
})) : CUADRA_DETAILS.filter(p => p.block === 'C33').flatMap(p => p.buildings);
assert.deepEqual(records.map(b => b.id).sort(), ['A1-01', 'A1-04']);
const units = records.map(b => {
  const name = 'Planta física · ' + b.id, owners = [];
  world.traverse(o => { if (o.name === name) owners.push(o); });
  assert.equal(owners.length, 1, name);
  const owner = owners[0];
  if (before) assert.equal(owner.userData.sheetPlanId, b.id);
  else assert.equal(owner.userData.frontageId, 'cuadra-' + b.id);
  const meshes = [];
  owner.traverseVisible(m => {
    if (!m.isMesh) return;
    assert(!m.isInstancedMesh && !m.isSkinnedMesh, 'Revisar instancias o deformación: ' + m.name);
    const g = m.geometry, pos = g.attributes.position;
    const idx = g.index ? Array.from(g.index.array) : Array.from({length:pos.count}, (_,i)=>i);
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    const start = g.drawRange.start, end = Math.min(idx.length, start + g.drawRange.count);
    const triangles = [];
    for (let i=start; i<end; i+=3) {
      const group = g.groups.find(gr=>gr.start <= i && i < gr.start + gr.count);
      const mat = mats[group?.materialIndex ?? 0] ?? mats[0];
      if (mat.visible) triangles.push([idx[i],idx[i+1],idx[i+2],mat.color.getHexString()]);
    }
    if (!triangles.length) return;
    const vertices = Array.from({length:pos.count}, (_,i)=>
      new R.Vector3().fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld).toArray());
    meshes.push({name:m.name, vertices, triangles});
  });
  assert(meshes.length > 0, name);
  const base = SHEET_PLANS.find(p=>p.id === b.id);
  return {id:b.id, hypothesis:b.hypothesis, base:base.points, height:b.height, meshes};
});
process.stdout.write(JSON.stringify(units));
"""


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def world_to_blender(point):
    return point[0], -point[2], point[1]


def collection(name):
    group = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(group)
    return group


def material(code):
    key = "#" + code
    if key in bpy.data.materials:
        return bpy.data.materials[key]
    rgb = [int(code[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    linear = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in rgb]
    mat = bpy.data.materials.new(key)
    mat.diffuse_color = (*linear, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    shader.inputs["Roughness"].default_value = .92
    return mat


def mesh(name, vertices, faces, colors, group):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.update()
    if data.validate():
        raise ValueError(f"Blender tuvo que modificar la malla {name}")
    obj = bpy.data.objects.new(name, data)
    group.objects.link(obj)
    slots = {}
    for poly, code in zip(data.polygons, colors, strict=True):
        if code not in slots:
            slots[code] = len(slots)
            data.materials.append(material(code))
        poly.material_index = slots[code]
    return obj


def build_units(units, prefix=''):
    report = {}
    for unit in units:
        group = collection(f"{prefix}{UNITS[unit['id']]} · {unit['id']}")
        group["revision"] = "0835523" if prefix else "candidata"
        group["hypothesis"] = json.dumps(unit["hypothesis"], ensure_ascii=False)
        meshes = []
        for i, m in enumerate(unit["meshes"]):
            faces = [tri[:3] for tri in m["triangles"]]
            obj = mesh(f"{prefix}{unit['id']} {i:03d} {m['name']}",
                       [world_to_blender(v) for v in m["vertices"]], faces,
                       [tri[3] for tri in m["triangles"]], group)
            obj["nombre_recorrido"] = m["name"]
            obj.data.calc_loop_triangles()
            count = len(obj.data.loop_triangles)
            if count != len(faces):
                raise ValueError(f"Triangulación distinta en {obj.name}")
            meshes.append({"nombre": m["name"], "triangulos": count})
        heights = [v[1] for m in unit["meshes"] for v in m["vertices"]]
        report[unit["id"]] = {"mallas": len(meshes), "triangulos": sum(m["triangulos"] for m in meshes),
                              "cotas_m": [round(min(heights), 6), round(max(heights), 6)],
                              "desglose": meshes}
    return report


def scene_context():
    context = collection("Contexto · sin contar como edificios")
    base = [(-480, -100, -.06), (60, -100, -.06), (60, 350, -.06), (-480, 350, -.06)]
    mesh("Fondo neutro", base, [(0, 1, 2, 3)], ["aaa9a1"], context)
    metadata = json.loads((DATA / "cuadras.json").read_text())
    block = next(row for row in metadata["blocks"] if row["id"] == "C33")
    assert block["cvegeo"] == "2603000013352024"
    for i, polygon in enumerate(block["boundaryLocal"]["coordinates"]):
        assert len(polygon) == 1, "Revisar agujeros de la manzana"
        ring = polygon[0][:-1]  # Anillo cerrado del GeoJSON.
        mesh(f"Manzana INEGI · {i+1}", [(x, -z, -.03) for x, z in ring],
             [tuple(range(len(ring)))], ["c8c5b8"], context)
    visual = json.loads((DATA / "ajuste-visual/cuadras.json").read_text())
    strip = next(s for s in visual["surfaces"] if s["id"] == "C33" and s["kind"] == "sidewalk")
    coords = strip["triangles"]
    vertices = [(coords[i], -coords[i + 1], .002) for i in range(0, len(coords), 2)]
    faces = [(i, i + 1, i + 2) for i in range(0, len(vertices), 3)]
    mesh("Banqueta abierta · tiras del ajuste visual", vertices, faces, ["d9d6cc"] * len(faces), context)
    return context


def aim(obj, point):
    obj.rotation_euler = (Vector(point) - obj.location).to_track_quat("-Z", "Y").to_euler()


def configure(scene):
    scene.unit_settings.system = "METRIC"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 8
    scene.cycles.use_denoising = False
    scene.cycles.seed = 33
    scene.render.threads_mode = "FIXED"
    scene.render.threads = 2
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "Standard"
    world = bpy.data.worlds.new("Luz ambiente")
    world.use_nodes = True
    world.node_tree.nodes.get("Background").inputs[0].default_value = (.82, .87, .96, 1)
    world.node_tree.nodes.get("Background").inputs[1].default_value = .65
    scene.world = world
    sun = bpy.data.lights.new("Luz de revisión", "SUN")
    sun.energy = 2.4
    sun.angle = math.radians(8)
    obj = bpy.data.objects.new(sun.name, sun)
    scene.collection.objects.link(obj)
    obj.location = (-260, 80, 80)
    aim(obj, (-205, 125, 0))


def camera(group, name, pos, focus, size, ortho=None, fov=60, overhead=False):
    cam = bpy.data.cameras.new(name)
    obj = bpy.data.objects.new(name, cam)
    group.objects.link(obj)
    obj.location = pos
    if overhead:
        obj.rotation_euler = (0, 0, 0)  # -Z mira al suelo; +Y (norte) hacia arriba.
    else:
        aim(obj, focus)
    cam.clip_end = 1000
    cam.type = "ORTHO" if ortho else "PERSP"
    if ortho:
        cam.ortho_scale = ortho
    else:
        cam.angle = math.radians(fov)
    return {"obj": obj, "size": size, "focus": list(focus), "scale": ortho}


def fit_to_frame(view, unit):
    """Mantiene el ángulo de toma y deja al menos 6 % libre en cada borde."""
    obj = view["obj"]
    # Conversión al sistema de la cámara sin depender de una actualización del viewport.
    inv_rotation = obj.rotation_euler.to_quaternion().inverted()
    tx = .88 * math.tan(obj.data.angle / 2)
    w, h = view["size"]
    ty = tx * h / w
    offset = 0
    for part in unit["meshes"]:
        for v in part["vertices"]:
            q = inv_rotation @ (Vector(world_to_blender(v)) - obj.location)
            offset = max(offset, abs(q.x)/tx + q.z, abs(q.y)/ty + q.z)
    if offset:
        obj.location += obj.rotation_euler.to_quaternion() @ Vector((0, 0, offset))


def serdan_views(group, pts):
    osm = json.loads((DATA / 'data/osm-context.json').read_text())['elements']
    road = next(way for way in osm if way['id'] == 996686907)
    rosales = next(way for way in osm if way['id'] == 1128404333)
    corner_node = 280889419
    assert corner_node in rosales['nodes']
    def local(point):
        return Vector(((point['lon']+110.9547151)*97200, (29.076115-point['lat'])*110950))
    edge_start, edge_end = map(Vector, pts[4:6])
    mid = (edge_start+edge_end)/2
    diff = edge_end-edge_start
    normal = Vector((diff.y, -diff.x)).normalized()
    p, q = map(local, road['geometry'][1:3])
    def cross(u,v):
        return u.x*v.y-u.y*v.x
    # Intersect the wall normal with the centre line of Aquiles Serdán.
    road_front = mid+normal*cross(p-mid,q-p)/cross(normal,q-p)
    corner = local(road['geometry'][road['nodes'].index(corner_node)])
    views = {}
    for kind, eye, focus, fov, edges in [
        ('frente',road_front,mid,102,[4]),
        ('esquina',corner,Vector((-201.,-101.)),78,[4,5]),
    ]:
        name = '74-'+kind
        pos = (eye.x,-eye.y,1.68)
        target = (focus.x,-focus.y,3.1)
        view = camera(group,name,pos,target,(1000,465),fov=fov)
        view['obj'].data.sensor_fit = 'HORIZONTAL'
        views[name] = {**view,'aristas':edges,
                      'referencia_vial_osm':road['id'],
                      'nodo_cruce_osm':corner_node if kind=='esquina' else None}
    return views


def cameras(units):
    group = collection("Cámaras de revisión")
    result = {}
    for unit in units:
        num, pts = UNITS[unit["id"]], unit["base"]
        xs, zs = zip(*pts)
        x, z = (min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2
        span = 1.22 * max(max(xs) - min(xs), max(zs) - min(zs))
        key = f"{num}-aerea"
        result[key] = camera(group, key, (x, -z, 130), (x, -z, 0), (640, 640), span, overhead=True)
        if num == 74:
            result.update(serdan_views(group,pts))
            continue
        edge = 0  # Cara norte del anexo 75.
        toward_corner = 1
        a, b = pts[edge], pts[(edge + 1) % len(pts)]
        dx, dz = b[0] - a[0], b[1] - a[1]
        length = math.hypot(dx, dz)
        nx, nz = dz / length, -dx / length
        mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        if (x - mx) * nx + (z - mz) * nz > 0:
            nx, nz = -nx, -nz
        gap = max(12, .98 * length)
        key = f"{num}-frente"
        result[key] = camera(group, key, (mx + gap * nx, -(mz + gap * nz), max(3, .079 * length)),
                             (mx, -mz, unit["height"] / 2), (840, 460), fov=62)
        distance = max(16, .86 * span)
        key = f"{num}-esquina"
        result[key] = camera(group, key, (x + distance * nx + toward_corner * .64 * distance * dx / length,
                                          -z - distance * nz - toward_corner * .64 * distance * dz / length,
                                          max(9, .34 * distance)), (x, -z, unit["height"] / 2),
                             (840, 520), fov=54)
        result[key]["aristas"] = [0, 1]
        result[f"{num}-frente"]["aristas"] = [edge]
        for label in ("frente", "esquina"):
            fit_to_frame(result[f"{num}-{label}"], unit)
    result["C33-conjunto"] = camera(group, "C33-conjunto", (-285, 38, 74), (-203, 127, 2),
                                    (820, 720), ortho=101)
    return result


def geo_pixel(x, z, ref):
    # Mismo SIG local que scripts/generar-ajuste-visual.py; mosaico Web Mercator.
    lon, lat = -110.9547151 + x / 97200, 29.076115 - z / 110950
    n = 2 ** ref["tileZoom"]
    tx, ty = ref["tileBounds"][:2]
    return (((lon + 180) / 360 * n - tx) * 256,
            ((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n - ty) * 256)


def font(size):
    try:
        return ImageFont.truetype("DejaVuSans.ttf", size)
    except OSError:
        return ImageFont.load_default(size=size)


def compare(output, units, views):
    ref = json.loads((DATA / "calco/cuadras-2d.json").read_text())["reference"]
    path = DATA / "calco/referencia.webp"
    if digest(path) != ref["imageSha256"]:
        raise ValueError("Referencia aérea distinta a la declarada en el calco")
    image = Image.open(path).convert("RGB")
    info = {}
    for unit in units:
        n = UNITS[unit["id"]]
        view = views[f"{n}-aerea"]
        x, neg_z, _ = view["obj"].location
        z = -neg_z
        s = view["scale"] / 2
        box = [*geo_pixel(x - s, z - s, ref), *geo_pixel(x + s, z + s, ref)]
        size = view["size"]
        crop = image.transform(size, Image.Transform.EXTENT, box, Image.Resampling.BICUBIC)
        render = Image.open(output / f"{n}-aerea.png").convert("RGB")
        title = f"{n} / {unit['id']}  ·  C33"
        w, h = size
        canv = Image.new("RGB", (2 * w + 54, h + 159), "#f4f1e9")
        d = ImageDraw.Draw(canv)
        d.text((18, 12), title, font=font(28), fill="#1d302a")
        d.text((18, 53), "Aérea Esri / Vantor", font=font(19), fill="#364942")
        d.text((w + 36, 53), "Geometría del recorrido · Blender", font=font(19), fill="#364942")
        canv.paste(crop, (18, 83))
        canv.paste(render, (w + 36, 83))
        d.text((18, h + 98), f"Norte arriba  ·  {2*s:.1f} m por lado  ·  Mismo marco local", font=font(18), fill="#364942")
        note = ("74: dos relieves visibles. Las alturas y el ajuste entre vuelos son estimados." if n == 74 else
                "75: la copa de un árbol oculta la cubierta en Esri. La planta procede del inventario previo.")
        d.text((18, h + 126), note,
               font=font(16), fill="#56615b")
        canv.save(output / f"{n}-comparativa-aerea.jpg", quality=91)
        info[unit["id"]] = {"limites_pixeles_referencia": box, "marco_m": 2 * s,
                            "centro_local_xz": [x, z], "proyeccion": "norte arriba"}
    return {"sha256_referencia": digest(path), "unidades": info}


def render(scene, view, target):
    scene.camera = view["obj"]
    scene.render.resolution_x, scene.render.resolution_y = view["size"]
    scene.render.filepath = str(target)
    bpy.ops.render.render(write_still=True)


def compare_street(output, name):
    # Las dos versiones se renderizan desde el mismo objeto cámara y luz.
    a = Image.open(output / f"{name}-antes.png").convert("RGB")
    b = Image.open(output / f"{name}.png").convert("RGB")
    w, h = a.size
    board = Image.new("RGB", (2*w+54, h+139), "#f4f1e9")
    d = ImageDraw.Draw(board)
    unit, kind = name.split("-")
    ident = next(ident for ident, num in UNITS.items() if str(num) == unit)
    d.text((18, 12), f"{unit} / {ident}  ·  {kind.capitalize()}", font=font(28), fill="#1d302a")
    d.text((18, 53), "Base 0835523", font=font(19), fill="#364942")
    d.text((w+36, 53), "Propuesta M8-42", font=font(19), fill="#364942")
    board.paste(a, (18, 83))
    board.paste(b, (w+36, 83))
    note = ("Dos revisiones, misma cámara. Frente de Serdán documentado; cotas estimadas."
            if num == "74" else "Dos revisiones, misma cámara. Fachada estimada por tipología.")
    d.text((18, h+100), note,
           font=font(18), fill="#364942")
    board.save(output / f"{name}-comparativa.jpg", quality=91)


def extract(repo, phase):
    command = ["node", "--single-threaded", "--regexp-interpret-all", "--max-old-space-size=350",
               "--input-type=module", "-e", EXPORT, phase]
    return json.loads(subprocess.run(command, cwd=repo, check=True, stdout=subprocess.PIPE).stdout)


def run():
    args = argparse.ArgumentParser()
    args.add_argument("--salida", type=Path, required=True)
    args.add_argument("--base", type=Path, help="Checkout limpio de la base para cotejo antes/después")
    args.add_argument("--espacio", type=Path, required=True, help="Recibo generado por validar-c33-espacio.py")
    opts = args.parse_args(sys.argv[sys.argv.index("--") + 1:])
    out = opts.salida.resolve()
    out.mkdir(parents=True, exist_ok=True)
    assert bpy.app.version == (4, 3, 2), f"Requiere Blender 4.3.2, encontrada {bpy.app.version_string}"
    sources = [DATA / f for f in ("c33-74-data.js", "c33-75-data.js", "cuadra-detail-data.js",
                                   "paramento-refinement.js", "sheet-plan-refinement.js", "sheet-plan-data.js",
                                   "world.js", "cuadras.json", "ajuste-visual/cuadras.json",
                                   "calco/referencia.webp", "calco/cuadras-2d.json")]
    hashes = {str(f.relative_to(ROOT)): digest(f) for f in sources}
    units = extract(ROOT, "candidata")
    baseline = None
    if opts.base:
        commit = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=opts.base, text=True).strip()
        if commit != "0835523d114b6c4b9576356f11a184b1d66b1cee":
            raise ValueError("El cotejo requiere exactamente 0835523")
        subprocess.run(["git", "diff", "--quiet", "HEAD", "--", "public", "scripts"], cwd=opts.base, check=True)
        baseline = extract(opts.base, "antes")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    configure(scene)
    report = build_units(units)
    scene_context()
    views = cameras(units)
    assert len(views) == len(bpy.data.cameras)
    receipt = {"blender": bpy.app.version_string, "sistema": "Blender (X, -Z, Y) del recorrido, en metros",
               "unidades": report, "camaras": {}, "numero_camaras": len(views),
               "sha256_fuentes": hashes}
    spatial = json.loads(opts.espacio.read_text())
    assert spatial["pasa"] and spatial["solapesVolumetricosEntreUnidadesYVecinos"] == 0
    distances = {}
    for ident, data in report.items():
        checked = spatial["unidades"][ident]
        assert (data["triangulos"], data["mallas"]) == (checked["triangulosDetallados"], checked["mallas"])
        assert data["cotas_m"] == checked["rangoAlturaM"], f"Recibo espacial de otra revisión: {ident}"
        assert checked["interseccionConBanquetaM2"] == checked["areaFueraManzanaM2"] == 0
        distances[ident] = {k: v["m"] for k, v in checked["distanciasProyeccionMallas"].items()}
    receipt["comprobacion_espacio"] = {"archivo": opts.espacio.name, "sha256": digest(opts.espacio),
                                        "solapes": 0, "distanciasMinimasMetros": distances}
    if baseline:
        receipt["antes"] = {"revision": commit, "unidades": build_units(baseline, "Antes · ")}
        current_groups = [g for g in bpy.data.collections if g.get("revision") == "candidata"]
        base_groups = [g for g in bpy.data.collections if g.get("revision") == "0835523"]
        for group in current_groups:
            group.hide_render = True
        for name, view in views.items():
            if name.endswith(("-frente", "-esquina")):
                render(scene, view, out / f"{name}-antes.png")
        for group in current_groups:
            group.hide_render = False
        for group in base_groups:
            group.hide_render = group.hide_viewport = True
    for name, view in views.items():
        obj = view["obj"]
        render(scene, view, out / (name + ".png"))
        if baseline and name.endswith(("-frente", "-esquina")):
            compare_street(out, name)
        receipt["camaras"][name] = {"proyeccion": obj.data.type, "posicion_blender": list(obj.location),
                                    "objetivo_blender": view["focus"], "resolucion": view["size"], "aristas": view.get("aristas"),
                                    "referencia_vial_osm": view.get("referencia_vial_osm"),
                                    "nodo_cruce_osm": view.get("nodo_cruce_osm"),
                                    "escala_orto_m": view["scale"],
                                    "fov_horizontal_grados": None if view["scale"] else math.degrees(obj.data.angle),
                                    "sha256_png": digest(out / (name + ".png"))}
    receipt["comparativas"] = compare(out, units, views)
    scene.render.filepath = "//C33-conjunto.png"
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                area.spaces.active.region_3d.view_perspective = "CAMERA"
                area.spaces.active.shading.color_type = "MATERIAL"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(out / "C33.blend"), compress=True)
    if hashes != {str(f.relative_to(ROOT)): digest(f) for f in sources}:
        raise RuntimeError("Cambió la geometría o referencia durante el render")
    receipt["sha256_escena"] = digest(out / "C33.blend")
    bpy.ops.wm.open_mainfile(filepath=str(out / "C33.blend"))
    assert set(bpy.data.cameras.keys()) == set(views)
    reopened = {}
    for ident in UNITS:
        group = bpy.data.collections[f"{UNITS[ident]} · {ident}"]
        total = 0
        for obj in group.objects:
            obj.data.calc_loop_triangles()
            total += len(obj.data.loop_triangles)
        assert group.get("revision") == "candidata" and total == report[ident]["triangulos"]
        reopened[ident] = total
    receipt["verificacion_blend_reabierto"] = {"unidades_triangulos": reopened, "camaras": len(bpy.data.cameras)}
    (out / "escena.json").write_text(json.dumps(receipt, ensure_ascii=False, indent=2) + "\n")
    print("C33", [(u, r["triangulos"]) for u, r in report.items()], f'{len(views)} cámaras')


if __name__ == "__main__":
    run()
