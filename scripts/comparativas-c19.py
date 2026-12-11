"""Componer el calco aéreo y el render ortográfico con un encuadre común (Pillow)."""
import argparse
import csv
import hashlib
import json
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
LEV = ROOT / 'public/levantamiento'
REC = ROOT / 'public/recorrido'
N = 400
FEATURES = {
    103: ('Esquina de Sufragio Efectivo y Juan Álvarez', 'La cubierta clara forma un quiebre hacia el sur. El patio queda al sureste.'),
    104: ('Franja de Sufragio Efectivo', 'Superficie moteada junto al jardín. La continuidad y el tipo de cubierta son hipótesis.'),
    105: ('Acceso al carril de estacionamiento', 'Superficie oscura al oeste del carril. La cubierta continua y el portón son interpretaciones.'),
    106: ('Conjunto hacia Garmendia', 'Once cuerpos en el modelo. Se leen la cubierta rojiza y los patios; los 15 equipos tienen función hipotética.'),
    107: ('Frente de Juan Álvarez', 'Franja clara, bloque interior y cubierta gris al sur. Se modeló un tinaco sobre un punto oscuro.'),
    108: ('Cubierta en L y bloque oriental', 'El patio queda al sur. Se modelaron tres tinacos sobre puntos oscuros de función incierta.'),
    109: ('Tramo medio de Juan Álvarez', 'Cubierta clara al sur de 108 y antes del patio oscuro. Se conserva la planta de inventario (±3 m).'),
    110: ('Extremo sur de Juan Álvarez', 'Cubierta gris y zona oscura al frente; explanada al sur. El modelo usa un tono medio.'),
    111: ('Anexo interior detrás de 110', 'Pequeña azotea clara con espacio abierto alrededor. La cara sur se estimó por tipología.'),
}


def read(path):
    return json.loads(path.read_text())


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def font(size, bold=False):
    name = 'DejaVuSans-Bold' if bold else 'DejaVuSans'
    try:
        return ImageFont.truetype(name + '.ttf', size)
    except OSError:
        return ImageFont.load_default(size=size)


def mosaic_pixel(x, z, reference):
    # Misma transformación local y mosaico que scripts/ajuste-visual-evidencias.py.
    lon = -110.9547151 + x / 97200
    lat = math.radians(29.076115 - z / 110950)
    tiles = 2 ** reference['tileZoom']
    left, top = reference['tileBounds'][:2]
    return (256 * ((lon + 180) / 360 * tiles - left),
            256 * ((1 - math.asinh(math.tan(lat)) / math.pi) * tiles / 2 - top))


def aerial_comparison(camera, building, mosaic, reference, renders, destination):
    number, ident = building['number'], building['id']
    title, feature = FEATURES[number]
    x0, z0, x1, z1 = camera['bounds']
    pixel_box = (*mosaic_pixel(x0, z0, reference), *mosaic_pixel(x1, z1, reference))
    photo = mosaic.transform((N, N), Image.Transform.EXTENT, pixel_box, Image.Resampling.BICUBIC)
    trace = photo.copy()
    d = ImageDraw.Draw(trace)
    for section in building['sections']:
        points = [(N * (x - x0) / (x1 - x0), N * (z - z0) / (z1 - z0)) for x, z in section['points']]
        d.line(points + points[:1], fill='#164240', width=4, joint='curve')
        d.line(points + points[:1], fill='#68f5cd', width=2, joint='curve')
    render_file = renders / camera['file']
    with Image.open(render_file) as im:
        assert list(im.size) == camera['resolution'] and im.width == im.height
        model = im.convert('RGB').resize((N, N), Image.Resampling.LANCZOS)
    panel = Image.new('RGB', (1248, 562), 'white')
    d = ImageDraw.Draw(panel)
    d.text((16, 9), f'{number} / {ident}   ·   {title}', font=font(24, True), fill='#162d30')
    d.text((16, 45), '1   Aérea de referencia', font=font(17), fill='#162d30')
    d.text((424, 45), '2   Misma aérea + contorno del modelo', font=font(17), fill='#162d30')
    d.text((832, 45), '3   Blender 4.3.2 / vista a nadir', font=font(17), fill='#162d30')
    for x, im in zip((16, 424, 832), (photo, trace, model)):
        panel.paste(im, (x, 75))
    d.text((16, 487), feature, font=font(17, True), fill='#132e30')
    d.text((16, 524), f'Esri, Vantor  ·  Mismo encuadre en las tres vistas  ·  Norte arriba  ·  Ancho {x1-x0:.1f} m del modelo  ·  Fachadas estimadas',
           font=font(15), fill='#394f50')
    out = destination / f'{number}-{ident}-comparativa.jpg'
    panel.save(out, quality=91, optimize=True)
    return {'numero': number, 'id': ident, 'camara': camera['name'], 'encuadreXZ_m': camera['bounds'],
            'recorteMosaico_px': pixel_box, 'render': camera['file'], 'renderSha256': digest(render_file),
            'comparativa': out.name, 'sha256': digest(out)}


def edge_distance(x, z, polygon):
    distances = []
    for a, b in zip(polygon, polygon[1:]):
        dx, dz = b[0] - a[0], b[1] - a[1]
        u = max(0, min(1, ((x-a[0])*dx + (z-a[1])*dz) / (dx*dx+dz*dz)))
        distances.append(math.hypot(x-a[0]-u*dx, z-a[1]-u*dz))
    return min(distances)


def panorama_inventory(destination, boundary):
    routes = read(REC / 'rutas.json')['rutas']
    routes.append({'id': 'puntos.json', 'puntos': read(REC / 'puntos.json')['puntos']})
    locations = {}
    for r in routes:
        for point in r['puntos']:
            ident = point['id']
            pos = ((point['lng'] + 110.9547151) * 97200, (29.076115 - point['lat']) * 110950)
            anchor = f"{r['id']}/P{point['orden']:02d}"
            locations.setdefault(ident, []).append((edge_distance(*pos, boundary), pos, anchor))
    unlocated, near = [], []
    sources = sorted(REC.glob('*.jpg'))
    with (destination / 'cobertura-recorrido.csv').open('w', newline='') as f:
        w = csv.writer(f)
        w.writerow(['JPG', 'sha256', 'ruta/punto', 'X este (m)', 'Z sur (m)', 'distancia al borde INEGI (m)'])
        for p in sources:
            if p.stem in locations:
                # IDs compartidos entre rutas pueden diferir por redondeo. Usar la toma más próxima.
                entries = sorted(locations[p.stem])
                distance, (x, z), _ = entries[0]
                anchors = [anchor for _, _, anchor in entries]
                near.append((distance, p, ' · '.join(anchors)))
                row = [' | '.join(anchors), f'{x:.3f}', f'{z:.3f}', f'{distance:.3f}']
            else:
                unlocated.append(p)
                row = ['sin coordenadas en rutas.json / puntos.json', '', '', '']
            w.writerow([p.name, digest(p), *row])
    # Mantener imagen y ancla juntas. La distancia al borde no establece atribución de fachada.
    nearest = sorted(near)[:3]
    sheet = Image.new('RGB', (840, 90 + 3 * 245), 'white')
    draw = ImageDraw.Draw(sheet)
    draw.text((16, 12), 'Panorámicas más próximas al borde de C19', font=font(24, True), fill='#162d30')
    draw.text((16, 55), 'Bandas centrales de panoramas de 360° · Sin fachada de 103–111 atribuible',
              font=font(16), fill='#394f50')
    for idx, (distance, source, loc) in enumerate(nearest):
        top = 90 + idx * 245
        with Image.open(source) as im:
            w, h = im.size
            strip = im.crop((0, h * .28, w, h * .74)).resize((808, 184), Image.Resampling.LANCZOS)
        sheet.paste(strip, (16, top))
        draw.text((16, top + 190), f'{loc} · {distance:.1f} m al borde · {source.name}', font=font(16), fill='#162d30')
    sheet.save(destination / 'recorrido-tres-mas-cercanas.jpg', quality=89, optimize=True)
    return {'jpeg': len(sources), 'indexados': len(sources)-len(unlocated), 'sinCoordenadas': len(unlocated),
            'tresMasProximos': [{'distancia_m': round(d, 3), 'archivo': p.name, 'puntos': loc}
                                for d, p, loc in nearest]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('escena', type=Path, help='JSON producido por scripts/exportar-c19.mjs')
    parser.add_argument('renders', type=Path, help='Carpeta de scripts/blender-c19.py')
    parser.add_argument('salida', type=Path)
    args = parser.parse_args()
    args.salida.mkdir(parents=True, exist_ok=True)
    fit_file = LEV / 'ajuste-visual/cuadras.json'
    data = read(fit_file)
    reference = data['reference']
    image_file = ROOT / 'public' / reference['image']
    assert digest(image_file) == reference['imageSha256']
    mosaic = Image.open(image_file).convert('RGB')
    scene = read(args.escena)
    receipt = read(args.renders / 'conteo.json')
    assert digest(args.escena) == receipt['exportedSceneSha256'], 'Blender usó otro archivo de escena.'
    rows = read(args.renders / 'camaras.json')
    cameras = {c['id']: c for c in rows if c.get('type') == 'ortográfica a nadir'}
    assert set(cameras) == {b['id'] for b in scene['buildings']} and len(cameras) == 9
    for camera in cameras.values():
        name = camera['file']
        assert digest(args.renders / name) == receipt['renders'][name], 'El PNG cambió: '+name
    manifest = {'fuentes': {p.relative_to(ROOT).as_posix(): digest(p)
                            for p in [image_file, LEV/'ajuste-visual/C19.jpg', fit_file, REC/'rutas.json', REC/'puntos.json']},
                'recuperada': reference['retrievedAt'], 'fechasDeCapturaRegionales': reference['captureDates'],
                'alcanceFecha': reference['captureDateScope'], 'mundoSha256': scene['worldSha256']}
    manifest['comparativas'] = [aerial_comparison(cameras[b['id']], b, mosaic, reference, args.renders, args.salida)
                                for b in scene['buildings']]
    block = next(b for b in read(LEV/'cuadras.json')['blocks'] if b['id'] == 'C19')
    manifest['recorrido'] = panorama_inventory(args.salida, block['boundaryLocal']['coordinates'][0][0])
    (args.salida/'indice.json').write_text(json.dumps(manifest, indent=2, ensure_ascii=False)+'\n')


if __name__ == '__main__':
    main()
