"""Láminas C18. Desde la raíz, ejecutar tras exportar-mallas-c18.mjs.
Uso: python scripts/comparar-aerea-c18.py MALLAS.json CARPETA. Requiere Pillow y NumPy.
Las posiciones y colores del panel de modelo proceden de la malla de recorrido.
"""
import argparse
import csv
import hashlib
import json
import math
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

LEVT = Path("public/levantamiento")
REC = Path("public/recorrido")
FONT_DIR = Path("/usr/share/fonts/truetype/dejavu")
WHITE, INK, GREEN, BLUE, GOLD = "#faf9f5", "#213137", "#66eeb0", "#26d2ff", "#ffb755"
PW, PH = 380, 185
GAP, MARGIN = 14, 30


def font(size, bold=False):
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    try:
        return ImageFont.truetype(str(FONT_DIR / name), size)
    except OSError:
        return ImageFont.load_default(size=size)


def read_json(path):
    return json.loads(Path(path).read_text())


def hashfile(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def pixels(x, z, ref):
    lat, lng = 29.076115 - z / 110950, x / 97200 - 110.9547151
    n = 256 * 2 ** ref["tileZoom"]
    s = math.sin(math.radians(lat))
    tx, ty = ref["tileBounds"][:2]
    return ((lng + 180) / 360 * n - tx * 256,
            (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n - ty * 256)


def panel_views(aerial, ref, building, sidewalk, inegi):
    footprint = building["points"]
    u, v = zip(*(pixels(x, z, ref) for x, z in footprint))
    cx, cy = (min(u) + max(u)) / 2, (min(v) + max(v)) / 2
    span = max(24, (max(u) - min(u)) / PW * 1.37 * PH, (max(v) - min(v)) * 1.35)
    scale = PH / span
    box = (cx - PW / 2 / scale, cy - PH / 2 / scale,
           cx + PW / 2 / scale, cy + PH / 2 / scale)
    photo = aerial.transform((PW, PH), Image.Transform.EXTENT, box, Image.Resampling.BICUBIC)
    overlay = photo.copy()
    plan = Image.new("RGB", (PW, PH), "#536065")
    d = ImageDraw.Draw(overlay)

    def loc(x, z):
        x, y = pixels(x, z, ref)
        return ((x - box[0]) * scale, (y - box[1]) * scale)

    def ring(points, color, width):
        pts = [loc(*p) for p in points]
        d.line(pts + pts[:1], fill=color, width=width, joint="curve")

    for poly in inegi:
        for loop in poly:
            ring(loop, GOLD, 2)
    for strip in sidewalk:
        ring(strip["points"], BLUE, 2)
    ring(footprint, GREEN, 3)
    for hole in building["holes"]:
        ring(hole, GREEN, 3)
    dra = ImageDraw.Draw(plan)
    triangles = [t for m in building["meshes"] for t in m["triangles"]]
    for t in sorted(triangles, key=lambda t: (t[1] + t[4] + t[7]) / 3):
        pp = [loc(t[i], t[i + 2]) for i in (0, 3, 6)]
        # Los triángulos verticales se proyectan a una línea en planta.
        area2 = (pp[1][0]-pp[0][0])*(pp[2][1]-pp[0][1])-(pp[1][1]-pp[0][1])*(pp[2][0]-pp[0][0])
        if abs(area2) > 0.001:
            dra.polygon(pp, fill="#" + t[9])
    # La escala de cada fila es independiente. Los tres paneles usan la misma ventana.
    x0, z0 = footprint[0]
    bar_width = loc(x0 + 5, z0)[0] - loc(x0, z0)[0]
    for im in (photo, overlay, plan):
        di = ImageDraw.Draw(im)
        di.rectangle((6, PH-24, 18+bar_width+30, PH-5), fill=INK)
        di.line((12, PH-13, 12+bar_width, PH-13), fill="white", width=2)
        di.text((17+bar_width, PH-21), "5 m", font=font(11), fill="white")
    return photo, overlay, plan


def read_modules():
    # Los usos hipotéticos y los atributos de fachada se leen de la revisión auditada.
    js = """
    const result = [];
    for (let n=119;n<=139;n++) {
      const path = './public/levantamiento/c18-'+n+'-data.js';
      const {buildings} = (await import(path))['C18_'+n];
      const b = buildings[0];
      result.push({n,id:b.id,h:b.hypothesis,facades:b.facades||[]});
    }
    console.log(JSON.stringify(result));
    """
    return json.loads(subprocess.check_output(["node","--input-type=module","-e",js], text=True))


def loaded_panoramas():
    source = read_json(REC / "rutas.json")["rutas"]
    supplemental = read_json(REC / "puntos.json")["puntos"]
    by_id = {}
    for route in source:
        for point in route["puntos"]:
            by_id.setdefault(point["id"], {**point, "ruta": route["id"], "aliases":[]})
            by_id[point["id"]]["aliases"].append(f"{route['id']}/P{point['orden']:02d}")
    for p in supplemental:
        by_id.setdefault(p["id"], {**p, "ruta":"Serdán (11 puntos)", "aliases":[]})
        by_id[p["id"]]["aliases"].append(f"puntos.json/P{p['orden']:02d}")
    for point in by_id.values():
        point["xz"] = ((point["lng"]+110.9547151)*97200, (29.076115-point["lat"])*110950)
    return by_id


def distance_to_segment(p, a, b):
    v = np.subtract(b, a)
    if not np.any(v):
        return math.dist(p,a)
    foot = np.add(a,np.clip(np.dot(np.subtract(p,a),v)/np.dot(v,v),0,1)*v)
    return math.dist(p, foot)


def perspective(im, yaw, w, h):
    # Misma convención que panorama-ligero.js: u=0.5 al norte, rumbo horario.
    f = w / (2*math.tan(math.radians(35)))
    yy, xx = np.indices((h,w))
    vx = (xx+.5-w/2)/f
    vy = (h/2-yy-.5)/f
    px = vx*np.cos(yaw)+np.sin(yaw)
    pz = vx*np.sin(yaw)-np.cos(yaw)
    u = (.5+np.arctan2(px,-pz)/(2*math.pi))%1
    v = .5-np.arcsin(vy/np.sqrt(1+vy*vy+vx*vx))/math.pi
    return Image.fromarray(np.asarray(im)[(v*im.height).astype(int), (u*im.width).astype(int)])


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("mesh",type=Path)
    ap.add_argument("out",type=Path)
    ap.add_argument("--blender",type=Path,help="Carpeta Blender con renders/ y antes/renders/")
    args = ap.parse_args()
    out = args.out
    out.mkdir(exist_ok=True,parents=True)
    source = LEVT / "calco/referencia.webp"
    fit = read_json(LEVT / "ajuste-visual/cuadras.json")
    ref = fit["reference"]
    assert hashfile(source) == ref["imageSha256"]
    aerial = Image.open(source).convert("RGB")
    m = read_json(args.mesh)
    blocks = m["buildings"]
    sidewalk = m["sidewalkPlan"]["polygons"]
    inegi = m["inegi"]["geometry"]["coordinates"]
    props = read_modules()
    panos = loaded_panoramas()
    rows = []
    for offset in range(0, len(blocks), 3):
        width = 2*MARGIN + 3*PW + 2*GAP
        outpic = Image.new("RGB",(width,892),WHITE)
        draw = ImageDraw.Draw(outpic)
        draw.text((MARGIN,16), f"C18  /  Cubiertas {119+offset}–{121+offset}",fill=INK,font=font(29,True))
        draw.text((width-218,23),"NORTE ARRIBA  ↑",fill=INK,font=font(17,True))
        for j,label in enumerate(("AÉREA  ·  Esri / Vantor", "COTEJO  ·  misma ventana", "MODELO  ·  malla en planta")):
            draw.text((MARGIN+j*(PW+GAP),66),label,fill=INK,font=font(17,True))
        for i,b in enumerate(blocks[offset:offset+3]):
            row = i+offset
            n = row+119
            h = props[row]["h"]
            assert b["id"] == props[row]["id"]
            y = 107+i*244
            draw.text((MARGIN,y-1), f"{n}   /   {b['id']}", fill=INK,font=font(17,True))
            grade = "planta retrazada, ±1 m" if n<=125 else "planta de inventario, ±3 m"
            draw.text((MARGIN+155,y+1),grade+("   ·   paño norte cotejado en P14" if n == 124 else "   ·   fachada estimada"),fill="#4b5b60",font=font(15))
            for j,im in enumerate(panel_views(aerial,ref,b,sidewalk,inegi)):
                outpic.paste(im, (MARGIN+j*(PW+GAP),y+30))
            x = b["points"]
            def edge_dist(p):
                return min(distance_to_segment(p["xz"],a,bb) for a,bb in zip(x,x[1:]+x[:1]))
            nearest = min(panos.values(),key=edge_dist)
            rows.append([n,b["id"],h["observed"],h["estimated"],h.get("interpretation") or "—",
                         len(b["holes"]),len(props[row]["facades"]),nearest["aliases"][0],
                         round(edge_dist(nearest),3),f"cubiertas-{119+offset}-{121+offset}.jpg"])
        ly = 842
        for lx,c,label in [(MARGIN,GREEN,"Planta y patios del edificio"),(444,BLUE,"Banqueta abierta"),(825,GOLD,"Límite de inventario INEGI")]:
            draw.rectangle((lx,ly+6,lx+30,ly+10),fill=c,outline=INK)
            draw.text((lx+38,ly),label,font=font(16),fill=INK)
        draw.text((MARGIN,867),"Escala común dentro de cada fila. La imagen satelital no proporciona cotas del terreno.",fill="#4b5b60",font=font(14))
        outpic.save(out/f"cubiertas-{119+offset}-{121+offset}.jpg",quality=90,subsampling=0)

    with (out/"cotejo-21.csv").open("w",newline="") as fp:
        writer=csv.writer(fp)
        writer.writerow(["n","id","observado_aerea_o_calle","estimado","hipotesis","anillos_patio",
                         "aristas_con_fachada_configurada","punto_mas_proximo","m_del_punto_a_la_huella",
                         "comparativa"])
        writer.writerows(rows)

    # Las seis primeras cubiertas forman el borde de la cuadra más próximo a R-001.
    sheet = Image.new("RGB",(1150,801),WHITE)
    d = ImageDraw.Draw(sheet)
    d.text((24,12),"C18  /  Qué muestran las cámaras más próximas",font=font(28,True),fill=INK)
    d.text((24,52),"Recortes de R-001 hacia las huellas 119–124. Se ve el primer frente de la calle intermedia.",font=font(17),fill=INK)
    for i,b in enumerate(blocks[:6]):
        center = np.mean(b["points"],axis=0)
        p = min(panos.values(),key=lambda p: math.dist(center,p["xz"]))
        px,pz=p["xz"]
        yaw=math.atan2(center[0]-px,pz-center[1])
        x=24+(i%3)*372
        y=100+(i//3)*323
        photo=perspective(Image.open(REC/(p["id"]+".jpg")).convert("RGB"),yaw,359,235)
        sheet.paste(photo,(x,y))
        d.text((x,y+244),f"Hacia {119+i}/{b['id']}   ·   {p['aliases'][0]}",font=font(15,True),fill=INK)
        d.text((x,y+270),f"Rumbo {math.degrees(yaw)%360:.0f}°   ·   centro de la huella a {math.dist(center,p['xz']):.1f} m",font=font(14),fill=INK)
    d.text((24,747),"Orientación aproximada, campo horizontal de 70°. Distancia al promedio de vértices del contorno exterior.",font=font(16),fill=INK)
    d.text((24,773),"La toma de esquina P14, más al este, se examina aparte para 124. Las seis vistas de esta lámina carecen de esa atribución.",font=font(15),fill=INK)
    sheet.save(out/"panoramas-borde-norte.jpg",quality=88)

    # P14 ofrece una visual adicional por la boca de Abasolo.
    # Planos por identidad de inventario; el rayado no representa una vista de campo.
    p14 = next(p for p in panos.values() if "R-001/P14" in p["aliases"])
    p13 = next(p for p in panos.values() if "R-001/P13" in p["aliases"])
    fixed = {b["id"]:b["points"] for b in blocks}
    for key in ("C3-03","C3-10"):
        fixed[key] = read_json(LEVT / f"evidence/{key}/20261006-01-cierre.json")["source"]["points"]
    plate = Image.new("RGB",(1230,738),WHITE)
    dr = ImageDraw.Draw(plate)
    dr.text((24,14),"124 / C3-09   ·   Frente norte hacia Sufragio",font=font(28,True),fill=INK)
    dr.text((24,59),"R-001/P14  ·  Foto hacia el suroeste",font=font(19,True),fill=INK)
    dr.text((816,59),"Registro de la estación en planta",font=font(18,True),fill=INK)
    cam = perspective(Image.open(REC/(p14["id"]+".jpg")).convert("RGB"),math.radians(207),780,490)
    plate.paste(cam,(24,94))
    ax,ay=pixels(137,-8,ref)
    bx,by=pixels(199,68,ref)
    sw,sh=392,490
    satellite = aerial.transform((sw,sh), Image.Transform.EXTENT, (ax,ay,bx,by),Image.Resampling.BICUBIC)
    sd=ImageDraw.Draw(satellite)
    def on_map(x,z):
        u,v=pixels(x,z,ref)
        return ((u-ax)*sw/(bx-ax),(v-ay)*sh/(by-ay))
    for key,col,label in (("C3-03",GOLD,"C22"),("C3-10","#d9c4f1","52"),("C3-09",GREEN,"124")):
        pts=[on_map(*pt) for pt in fixed[key]]
        sd.line(pts+pts[:1],fill=col,width=3)
        xx,yy=np.mean(pts,axis=0)
        sd.text((xx-8,yy),label,font=font(16,True),fill=col,stroke_width=2,stroke_fill=INK)
    a,b=fixed["C3-09"][:2]
    for j,pnt in enumerate((p13,p14)):
        px,py=on_map(*pnt["xz"])
        col="#ffb755" if j==0 else "white"
        for q in (a,b):
            sd.line(((px,py),on_map(*q)),fill=col,width=2)
        sd.ellipse((px-4,py-4,px+4,py+4),fill=col,outline=INK)
        sd.text((px-10,py-22),"P13" if j==0 else "P14",font=font(14,True),fill=col,stroke_width=2,stroke_fill=INK)
    plate.paste(satellite,(816,94))
    dr.text((24,603),"Dos vanos oscuros flanquean el acceso con visera corta. La reja se distingue parcialmente en la ventana oriental.",font=font(17),fill=INK)
    dr.text((24,636),"52 ocupa el lado opuesto de la boca de Abasolo. El remate curvo de C22 y el poste interrumpen la lectura del extremo poniente.",font=font(16),fill=INK)
    dr.text((24,669),"Rumbo 207° · campo horizontal 70° · sin nivelación de esfera. La posición de cada vano y la extensión de la pintura son aproximadas.",font=font(15),fill=INK)
    dr.text((24,703),"Aérea Esri / Vantor  ·  referencia de esquina C3-10 (52), huella C22/C3-03 y arista norte de 124.",font=font(14),fill=INK)
    plate.save(out/"124-atribucion-P14.jpg",quality=90)

    if args.blender:
        pair=Image.new("RGB",(1430,1098),WHITE)
        d=ImageDraw.Draw(pair)
        d.text((24,15),"124 / C3-09    ·    Foto y corrección de fachada",font=font(29,True),fill=INK)
        sources = [
            (cam,"Foto oblicua  ·  R-001/P14"),
            (Image.open(args.blender/"renders/124-R001-P14.png"),"Modelo de diciembre  ·  cámara P14"),
            (Image.open(args.blender/"antes/renders/124-R001-P14.png"),"Modelo de la base 0835523  ·  cámara P14"),
            (Image.open(args.blender/"renders/124-frente-sufragio.png"),"Inspección frontal del paño  ·  cámara independiente"),
        ]
        for i,(im,title) in enumerate(sources):
            x=24+(i%2)*703
            y=78+(i//2)*475
            d.text((x,y),title,font=font(19,True),fill=INK)
            box=(680,421)
            im=im.convert("RGB")
            im.thumbnail(box, Image.Resampling.LANCZOS)
            if np.max(np.asarray(im).std(axis=(0,1))) < 3:
                raise ValueError(f"Vista uniforme u ocluida: {title}")
            pair.paste(im,(x+(box[0]-im.width)//2,y+34+(box[1]-im.height)//2))
        d.text((24,1037),"La posición, el giro y las oclusiones del entorno son aproximados. El cuerpo de C22 oculta una parte mayor en el modelo.",font=font(18),fill=INK)
        d.text((24,1071),"La última vista permite comprobar la reja, la puerta y su visera. Las dimensiones y el alcance de la pintura se estiman.",font=font(16),fill=INK)
        pair.save(out/"124-foto-y-modelo.jpg",quality=90)

    def crossing(p, q, a, b):
        def cross(i, j, k):
            return (j[0]-i[0])*(k[1]-i[1])-(j[1]-i[1])*(k[0]-i[0])
        return cross(p,q,a)*cross(p,q,b)<0 and cross(a,b,p)*cross(a,b,q)<0

    tests = []
    blocker = fixed["C3-03"]
    for point in (p13,p14):
        eye = point["xz"]
        for step in range(11):
            t = step/10
            pos = (a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
            az = math.degrees(math.atan2(pos[0]-eye[0],eye[1]-pos[1])) % 360
            blocked = any(crossing(eye,pos,i,j) for i,j in zip(blocker,blocker[1:]+blocker[:1]))
            tests.append({"punto":point["aliases"][0],"fraccion_desde_poniente":t,
                          "rumbo_grados":round(az,4),"cruza_planta_C3_03":blocked})
    (out/"124-rayos-en-planta.json").write_text(json.dumps(tests,indent=2)+"\n")

    catalog = []
    for pano in sorted(REC.glob("*.jpg")):
        p = panos.get(pano.stem,{})
        catalog.append({"archivo":pano.name,"sha256":hashfile(pano),"puntos":p.get("aliases",[]),
                        "lat":p.get("lat"),"lng":p.get("lng")})
    (out/"panoramas-fuentes.json").write_text(json.dumps(catalog,indent=2,ensure_ascii=False)+"\n")
    source_paths=[source,LEVT/"ajuste-visual/C18.jpg",LEVT/"ajuste-visual/cuadras.json",
                  LEVT/"cuadras.json",REC/"rutas.json",REC/"puntos.json",REC/"roll.json"]
    (out/"fuentes-sha256.txt").write_text("".join(f"{hashfile(p)}  {p}\n" for p in source_paths))


if __name__ == "__main__":
    main()
