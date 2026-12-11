"""Compara dos renders Blender de 136/D3-12 con la misma cámara e iluminación."""
import argparse
from hashlib import sha256
import io
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

CAMERA = '136-contacto-ladera'


def load(directory):
    rows = json.loads((directory/'camaras.json').read_text())
    row = next(r for r in rows if r['name'] == CAMERA).copy()
    path = directory/'renders'/row['file']
    expected = row.pop('sha256')
    if sha256(path.read_bytes()).hexdigest() != expected:
        raise ValueError(f'El render cambió después de la verificación: {path}')
    inputs = json.loads((directory/'verificacion-blender.json').read_text())
    with Image.open(path) as image:
        return row, expected, inputs, image.convert('RGB')


def font(size, bold=False):
    try:
        return ImageFont.truetype('DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf', size)
    except OSError:
        return ImageFont.load_default(size=size)


def cut(points, z):
    hits = []
    for a, b in zip(points, points[1:] + points[:1]):
        if (a[2] <= z < b[2]) or (b[2] <= z < a[2]):
            u = (z - a[2]) / (b[2] - a[2])
            hits.append((a[0] + u*(b[0]-a[0]), a[1] + u*(b[1]-a[1])))
    return hits if len(hits) == 2 else []


def section(buildings, surfaces, width):
    import matplotlib
    matplotlib.use('Agg')
    from matplotlib import pyplot as plt
    from matplotlib.collections import LineCollection
    z = 168.5
    fig, ax = plt.subplots(figsize=(width/120, 3.0), dpi=120)
    fig.subplots_adjust(left=.053, bottom=.18, right=.985, top=.77)
    ax.set_facecolor('#faf9f5')
    unit = next(b for b in json.loads(buildings.read_text())['buildings'] if b['id'] == 'D3-12')
    edges = []
    for mesh in unit['meshes']:
        for tri in mesh['triangles']:
            segment = cut([tri[i:i+3] for i in (0, 3, 6)], z)
            if segment:
                edges.append(segment)
    ax.add_collection(LineCollection(edges, colors='#222927', linewidths=2.4, label='Malla del edificio'))
    for source, color, name, linestyle in zip(surfaces, ['#b45e30','#167166'],
            ['Superficie base', 'Superficie corregida'], ['dashed','solid']):
        hill = next(m for m in json.loads(source.read_text())['meshes'] if m['name'].startswith('Cerro'))
        vertices, indices = hill['vertices'], hill['indices']
        segs = []
        for i in range(0, len(indices), 3):
            seg = cut([vertices[indices[k]] for k in range(i,i+3)], z)
            if seg:
                segs.append(seg)
        ax.add_collection(LineCollection(segs, colors=color, linewidths=2.8,
                                        linestyles=linestyle, label=name))
    ax.axhline(0, color='#787b75', linewidth=.6, zorder=0)
    ax.set_xlim(104, 121)
    ax.set_ylim(-.4, 5.1)
    ax.set_yticks(range(0,6))
    ax.set_ylabel('Altura local (m)')
    ax.set_xlabel('X local (m), del poniente al oriente')
    ax.grid(axis='y', alpha=.18)
    ax.spines[['top','right']].set_visible(False)
    ax.legend(ncols=3, loc='upper left', frameon=False)
    ax.set_title('Corte por D3-12   ·   Z local = 168.50 m', loc='left', weight='bold', fontsize=14)
    buffer = io.BytesIO()
    fig.savefig(buffer, format='png', facecolor='#faf9f5')
    plt.close(fig)
    buffer.seek(0)
    return Image.open(buffer).convert('RGB')


def compare(base, candidate, out, buildings, surfaces):
    before, after = load(base), load(candidate)
    if before[0] != after[0] or before[2]['mallas_por_edificio_sha256']['D3-12'] != after[2]['mallas_por_edificio_sha256']['D3-12']:
        raise ValueError('Cambió la cámara o la geometría de D3-12')
    if before[2]['sha256_superficies'] == after[2]['sha256_superficies']:
        raise ValueError('Las dos superficies digitales son iguales')
    if sha256(buildings.read_bytes()).hexdigest() != after[2]['fuente_mallas_sha256']:
        raise ValueError('La sección no corresponde a las mallas renderizadas')
    for source, proof in zip(surfaces, [before, after]):
        if sha256(source.read_bytes()).hexdigest() != proof[2]['sha256_superficies']:
            raise ValueError('La superficie del corte no corresponde al render')
    w, h = before[3].size
    diagram = section(buildings, surfaces, w*2+72)
    canvas = Image.new('RGB', (w*2+72, h+177+diagram.height), '#faf9f5')
    pen = ImageDraw.Draw(canvas)
    pen.text((24, 14), '136 / D3-12     Contacto con la ladera', font=font(35, True), fill='#20241d')
    for x, title, record in [(24, 'Base 0835523', before), (48+w, 'Revisión de diciembre', after)]:
        pen.text((x, 75), title, font=font(22, True), fill='#394330')
        canvas.paste(record[3], (x, 111))
    pen.text((24, h+126), 'Cámara e iluminación idénticas. El muro y la cubierta conservan su geometría. Las dos vistas representan el terreno del visor.',
             font=font(19), fill='#474940')
    canvas.paste(diagram, (0, h+177))
    canvas.save(out, quality=93, optimize=True)
    return {'camara': CAMERA, 'render_base_sha256': before[1], 'render_revision_sha256': after[1],
            'superficie_base_sha256': before[2]['sha256_superficies'],
            'superficie_revision_sha256': after[2]['sha256_superficies'],
            'mallas_edificios_base_sha256': before[2]['fuente_mallas_sha256'],
            'mallas_edificios_revision_sha256': after[2]['fuente_mallas_sha256'],
            'malla_D3_12_sha256': after[2]['mallas_por_edificio_sha256']['D3-12'],
            'comparativa_sha256': sha256(out.read_bytes()).hexdigest()}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ('base', 'revision', 'imagen'):
        parser.add_argument(arg, type=Path)
    parser.add_argument('--mallas', type=Path, required=True)
    parser.add_argument('--superficies', type=Path, nargs=2, required=True, metavar=('BASE','REVISION'))
    args = parser.parse_args()
    print(json.dumps(compare(args.base, args.revision, args.imagen, args.mallas, args.superficies), indent=2))
