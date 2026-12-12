#!/usr/bin/env python3
"""Primitivas geométricas 2D deterministas en Python + NumPy (sin dependencias C externas)."""
import math
import numpy as np

ORIGEN_LON = -110.9547151
ORIGEN_LAT = 29.076115
MX = 97200.0
MY = 110950.0


def to_m(lon, lat):
    return ((lon - ORIGEN_LON) * MX, (lat - ORIGEN_LAT) * MY)


def to_geo(x, y):
    return (round(ORIGEN_LON + x / MX, 6), round(ORIGEN_LAT + y / MY, 6))


def ring_to_m(ring):
    pts = [to_m(p[0], p[1]) for p in ring]
    if len(pts) > 1 and pts[0] == pts[-1]:
        pts = pts[:-1]
    return clean_collinear(pts)


def ring_to_geo(pts_m):
    coords = [list(to_geo(x, y)) for x, y in pts_m]
    if coords and coords[0] != coords[-1]:
        coords.append(list(coords[0]))
    return coords


def clean_collinear(pts, eps=1e-4):
    if len(pts) < 3:
        return list(pts)
    out = []
    for p in pts:
        if not out or math.hypot(p[0] - out[-1][0], p[1] - out[-1][1]) > eps:
            out.append(p)
    if len(out) > 1 and math.hypot(out[0][0] - out[-1][0], out[0][1] - out[-1][1]) <= eps:
        out.pop()
    return out


def signed_area(pts):
    if len(pts) < 3:
        return 0.0
    s = 0.0
    n = len(pts)
    for i in range(n):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        s += x1 * y2 - x2 * y1
    return 0.5 * s


def area_m2(pts):
    return abs(signed_area(pts))


def ensure_ccw(pts):
    pts = clean_collinear(pts)
    return list(reversed(pts)) if signed_area(pts) < 0 else pts


def point_in_poly(x, y, pts):
    inside = False
    n = len(pts)
    j = n - 1
    for i in range(n):
        xi, yi = pts[i]
        xj, yj = pts[j]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / (yj - yi) + xi):
            inside = not inside
        j = i
    return inside


def points_in_poly_np(xs, ys, pts):
    inside = np.zeros(xs.shape, dtype=bool)
    n = len(pts)
    j = n - 1
    for i in range(n):
        xi, yi = pts[i]
        xj, yj = pts[j]
        cond = (yi > ys) != (yj > ys)
        with np.errstate(divide='ignore', invalid='ignore'):
            x_int = (xj - xi) * (ys - yi) / np.where(yj - yi == 0, 1e-12, yj - yi) + xi
        inside ^= cond & (xs < x_int)
        j = i
    return inside


def grid_intersection_area(pts_a, pts_b, step_m=0.8):
    ax = [p[0] for p in pts_a]; ay = [p[1] for p in pts_a]
    bx = [p[0] for p in pts_b]; by = [p[1] for p in pts_b]
    x0 = max(min(ax), min(bx)); x1 = min(max(ax), max(bx))
    y0 = max(min(ay), min(by)); y1 = min(max(ay), max(by))
    if x1 <= x0 or y1 <= y0:
        return 0.0
    nx = max(12, min(260, int((x1 - x0) / step_m)))
    ny = max(12, min(260, int((y1 - y0) / step_m)))
    dx = (x1 - x0) / nx; dy = (y1 - y0) / ny
    gx = x0 + (np.arange(nx) + 0.5) * dx
    gy = y0 + (np.arange(ny) + 0.5) * dy
    xx, yy = np.meshgrid(gx, gy)
    mask = points_in_poly_np(xx, yy, pts_a) & points_in_poly_np(xx, yy, pts_b)
    return float(np.sum(mask)) * dx * dy


def poly_centroid(pts):
    if not pts:
        return (0.0, 0.0)
    a = signed_area(pts)
    if abs(a) < 1e-6:
        return (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))
    cx = cy = 0.0
    n = len(pts)
    for i in range(n):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        c = x1 * y2 - x2 * y1
        cx += (x1 + x2) * c
        cy += (y1 + y2) * c
    cx /= (6.0 * a)
    cy /= (6.0 * a)
    if point_in_poly(cx, cy, pts):
        return (cx, cy)
    # Fallback a un punto interior garantizado sobre la mediana del polígono
    xs = sorted(p[0] for p in pts); ys = sorted(p[1] for p in pts)
    gx = np.linspace(xs[0], xs[-1], 19)[1:-1]
    gy = np.linspace(ys[0], ys[-1], 19)[1:-1]
    xx, yy = np.meshgrid(gx, gy)
    m = points_in_poly_np(xx, yy, pts)
    if np.any(m):
        ix, iy = xx[m], yy[m]
        k = len(ix) // 2
        return (float(ix[k]), float(iy[k]))
    return (sum(p[0] for p in pts) / n, sum(p[1] for p in pts) / n)


def _dist_pt_seg(px, py, ax, ay, bx, by):
    vx, vy = bx - ax, by - ay
    l2 = vx * vx + vy * vy
    if l2 < 1e-12:
        return math.hypot(px - ax, py - ay)
    t = max(0.0, min(1.0, ((px - ax) * vx + (py - ay) * vy) / l2))
    return math.hypot(px - (ax + t * vx), py - (ay + t * vy))


def min_dist_to_boundary(px, py, pts):
    n = len(pts)
    return min(_dist_pt_seg(px, py, pts[i][0], pts[i][1], pts[(i + 1) % n][0], pts[(i + 1) % n][1]) for i in range(n))


def _seg_intersect(a1, a2, b1, b2):
    dx1, dy1 = a2[0] - a1[0], a2[1] - a1[1]
    dx2, dy2 = b2[0] - b1[0], b2[1] - b1[1]
    denom = dx1 * dy2 - dy1 * dx2
    if abs(denom) < 1e-10:
        return None
    rx, ry = b1[0] - a1[0], b1[1] - a1[1]
    ta = (rx * dy2 - ry * dx2) / denom
    tb = (rx * dy1 - ry * dx1) / denom
    if 0.0 < ta < 1.0 and 0.0 < tb < 1.0:
        return (ta, tb, a1[0] + ta * dx1, a1[1] + ta * dy1)
    return None


def _nudge_degeneracies(pts_a, pts_b, eps=2e-3):
    # Evita intersecciones vértice-sobre-arista o colineales con desplazamiento sub-milimétrico determinista
    out = []
    n_b = len(pts_b)
    for k, (x, y) in enumerate(pts_a):
        near = any(_dist_pt_seg(x, y, pts_b[j][0], pts_b[j][1], pts_b[(j + 1) % n_b][0], pts_b[(j + 1) % n_b][1]) < eps for j in range(n_b))
        if near:
            ang = 0.713 * (k + 1)
            x += eps * 2.5 * math.cos(ang)
            y += eps * 2.5 * math.sin(ang)
        out.append((x, y))
    # También verificar vértices de B cerca de aristas de A
    n_a = len(out)
    for j, (bx, by) in enumerate(pts_b):
        for i in range(n_a):
            if _dist_pt_seg(bx, by, out[i][0], out[i][1], out[(i + 1) % n_a][0], out[(i + 1) % n_a][1]) < eps:
                # desplazar ligeramente i
                ang = 1.137 * (i + j + 1)
                out[i] = (out[i][0] + eps * 2.5 * math.cos(ang), out[i][1] + eps * 2.5 * math.sin(ang))
    return out


def clip_poly_weiler(subj_pts, clip_pts):
    """Intersección vectorial 2D entre dos polígonos simples CCW en metros."""
    A = ensure_ccw(subj_pts)
    B = ensure_ccw(clip_pts)
    if len(A) < 3 or len(B) < 3:
        return []

    ax = [p[0] for p in A]; ay = [p[1] for p in A]
    bx = [p[0] for p in B]; by = [p[1] for p in B]
    if max(ax) < min(bx) or min(ax) > max(bx) or max(ay) < min(by) or min(ay) > max(by):
        return []

    A = _nudge_degeneracies(A, B)
    nA, nB = len(A), len(B)

    inter_A = [[] for _ in range(nA)]
    inter_B = [[] for _ in range(nB)]
    nodes = []

    for i in range(nA):
        a1, a2 = A[i], A[(i + 1) % nA]
        for j in range(nB):
            b1, b2 = B[j], B[(j + 1) % nB]
            hit = _seg_intersect(a1, a2, b1, b2)
            if not hit:
                continue
            ta, tb, ix, iy = hit
            # Cross > 0 significa que A entra al interior de B (ambos CCW)
            cross = (a2[0] - a1[0]) * (b2[1] - b1[1]) - (a2[1] - a1[1]) * (b2[0] - b1[0])
            nid = len(nodes)
            nodes.append({
                'id': nid, 'pt': (ix, iy),
                'entering': cross < 0,  # en CCW izq interior: a x b < 0 => cruza de fuera hacia dentro de B
                'visited': False,
            })
            inter_A[i].append((ta, nid))
            inter_B[j].append((tb, nid))

    if not nodes:
        cA = poly_centroid(A)
        if point_in_poly(cA[0], cA[1], B):
            return [A]
        cB = poly_centroid(B)
        if point_in_poly(cB[0], cB[1], A):
            return [B]
        return []

    # Construir listas circulares de vértices + nodos de cruce
    listA = []
    posA = {}
    for i in range(nA):
        listA.append(('v', A[i]))
        for _, nid in sorted(inter_A[i]):
            posA[nid] = len(listA)
            listA.append(('i', nid))

    listB = []
    posB = {}
    for j in range(nB):
        listB.append(('v', B[j]))
        for _, nid in sorted(inter_B[j]):
            posB[nid] = len(listB)
            listB.append(('i', nid))

    # Recalcular bandera entering usando punto inmediatamente después sobre arista de A respecto a B
    for nid, node in enumerate(nodes):
        idx = posA[nid]
        nxt_item = listA[(idx + 1) % len(listA)]
        px, py = nxt_item[1] if nxt_item[0] == 'v' else nodes[nxt_item[1]]['pt']
        mx = node['pt'][0] + 0.05 * (px - node['pt'][0])
        my = node['pt'][1] + 0.05 * (py - node['pt'][1])
        node['entering'] = point_in_poly(mx, my, B)

    # Confirmar paridad alterna antes de caminar
    out_polys = []
    for start_node in nodes:
        if not start_node['entering'] or start_node['visited']:
            continue
        ring = []
        cur_id = start_node['id']
        on_A = True
        guard = 0
        max_steps = len(listA) + len(listB) + 5
        while guard < max_steps:
            guard += 1
            nodes[cur_id]['visited'] = True
            ring.append(nodes[cur_id]['pt'])
            if on_A:
                idx = posA[cur_id]
                while True:
                    idx = (idx + 1) % len(listA)
                    kind, val = listA[idx]
                    if kind == 'v':
                        ring.append(val)
                    else:
                        cur_id = val
                        on_A = False
                        break
                    guard += 1
                    if guard >= max_steps:
                        break
            else:
                idx = posB[cur_id]
                while True:
                    idx = (idx + 1) % len(listB)
                    kind, val = listB[idx]
                    if kind == 'v':
                        ring.append(val)
                    else:
                        cur_id = val
                        on_A = True
                        break
                    guard += 1
                    if guard >= max_steps:
                        break
            if cur_id == start_node['id'] and on_A:
                break
        ring = ensure_ccw(ring)
        if len(ring) >= 3 and area_m2(ring) >= 5.0:
            out_polys.append(ring)
    return out_polys


def clip_convex_to_halfplane(pts, a, b):
    """Recorta `pts` al semiplano izquierdo de arista dirigida `a -> b` (Sutherland-Hodgman)."""
    if not pts:
        return []
    def inside(p):
        return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= -1e-9
    def inter(p1, p2):
        dx1, dy1 = p2[0] - p1[0], p2[1] - p1[1]
        dx2, dy2 = b[0] - a[0], b[1] - a[1]
        denom = dx1 * dy2 - dy1 * dx2
        if abs(denom) < 1e-12:
            return p1
        t = ((a[0] - p1[0]) * dy2 - (a[1] - p1[1]) * dx2) / denom
        return (p1[0] + t * dx1, p1[1] + t * dy1)
    out = []
    prev = pts[-1]
    prev_in = inside(prev)
    for cur in pts:
        cur_in = inside(cur)
        if cur_in:
            if not prev_in:
                out.append(inter(prev, cur))
            out.append(cur)
        elif prev_in:
            out.append(inter(prev, cur))
        prev, prev_in = cur, cur_in
    return out


def inset_poly_m(pts_m, dist_m):
    """Desplaza hacia el interior un polígono CCW en metros (con límite de inglete)."""
    pts = ensure_ccw(pts_m)
    n = len(pts)
    if n < 3 or dist_m <= 0:
        return pts
    area0 = area_m2(pts)
    for d in (dist_m, dist_m * 0.65, dist_m * 0.35):
        shifted = []
        for i in range(n):
            x1, y1 = pts[i]
            x2, y2 = pts[(i + 1) % n]
            vx, vy = x2 - x1, y2 - y1
            L = math.hypot(vx, vy)
            if L < 1e-6:
                continue
            nx, ny = -vy / L, vx / L  # normal interior izquierda en CCW
            shifted.append(((x1 + nx * d, y1 + ny * d), (x2 + nx * d, y2 + ny * d)))
        m = len(shifted)
        res = []
        ok = m >= 3
        for i in range(m):
            a1, a2 = shifted[(i - 1) % m]
            b1, b2 = shifted[i]
            dx1, dy1 = a2[0] - a1[0], a2[1] - a1[1]
            dx2, dy2 = b2[0] - b1[0], b2[1] - b1[1]
            den = dx1 * dy2 - dy1 * dx2
            if abs(den) < 1e-9:
                res.append(b1)
            else:
                t = ((b1[0] - a1[0]) * dy2 - (b1[1] - a1[1]) * dx2) / den
                ix, iy = a1[0] + t * dx1, a1[1] + t * dy1
                if math.hypot(ix - b1[0], iy - b1[1]) > d * 3.2:
                    res.append(a2)
                    res.append(b1)
                else:
                    res.append((ix, iy))
        res = clean_collinear(res)
        if ok and len(res) >= 3 and signed_area(res) > area0 * 0.15:
            cx, cy = poly_centroid(res)
            if point_in_poly(cx, cy, pts) and all(point_in_poly(p[0], p[1], pts) for p in res):
                return ensure_ccw(res)
    # Fallback seguro: escala ligera hacia el centroide
    cx, cy = poly_centroid(pts)
    diam = max(math.sqrt(area0), 10.0)
    k = max(0.75, 1.0 - (2.0 * dist_m) / diam)
    return [(cx + k * (x - cx), cy + k * (y - cy)) for x, y in pts]


def principal_angle(pts_m):
    """Ángulo dominante (en radianes) de las aristas largas del polígono."""
    bins = {}
    n = len(pts_m)
    for i in range(n):
        x1, y1 = pts_m[i]
        x2, y2 = pts_m[(i + 1) % n]
        L = math.hypot(x2 - x1, y2 - y1)
        if L < 5.0:
            continue
        ang = math.atan2(y2 - y1, x2 - x1) % (math.pi / 2)
        key = round(ang, 2)
        bins[key] = bins.get(key, 0.0) + L
    if not bins:
        return 0.0
    return max(bins.items(), key=lambda kv: kv[1])[0]


def generate_block_lots(block_ring_m, osm_obstacles_m, pac_m, base_heights, seed=0):
    """Subdivide una manzana ya recortada al PAC en lotes perimetrales con patio interior."""
    inset = inset_poly_m(block_ring_m, 2.4)
    if area_m2(inset) < 120.0:
        return []
    theta = principal_angle(inset)
    ct, st = math.cos(-theta), math.sin(-theta)
    ict, ist = math.cos(theta), math.sin(theta)
    rot = [(x * ct - y * st, x * st + y * ct) for x, y in inset]
    rxs = [p[0] for p in rot]; rys = [p[1] for p in rot]
    xmin, xmax = min(rxs), max(rxs)
    ymin, ymax = min(rys), max(rys)
    W, H = xmax - xmin, ymax - ymin

    # Elegir tamaños de crujía/lote realistas (~14-20 m) con junta de 1.2 m y patio interior en manzanas grandes
    lot_w = 15.5 if W < 65 else 17.5
    lot_h = 16.5 if H < 65 else 18.5
    nx = max(1, min(8, round(W / lot_w)))
    ny = max(1, min(8, round(H / lot_h)))
    dx = W / nx
    dy = H / ny
    gap = 0.7

    candidates = []
    idx = 0
    for ix in range(nx):
        for iy in range(ny):
            # Dejar patio/corazón abierto en manzanas >= 3x3 (~centro de manzana histórica de Hermosillo)
            is_inner = (nx >= 3 and ny >= 3 and 0 < ix < nx - 1 and 0 < iy < ny - 1)
            if is_inner and ((ix + iy + seed) % 2 == 0 or min(W, H) > 48):
                continue
            lx0 = xmin + ix * dx + (gap if ix > 0 else 0.0)
            lx1 = xmin + (ix + 1) * dx - (gap if ix < nx - 1 else 0.0)
            ly0 = ymin + iy * dy + (gap if iy > 0 else 0.0)
            ly1 = ymin + (iy + 1) * dy - (gap if iy < ny - 1 else 0.0)
            if lx1 - lx0 < 4.0 or ly1 - ly0 < 4.0:
                continue
            box_rot = [(lx0, ly0), (lx1, ly0), (lx1, ly1), (lx0, ly1)]
            box_m = [(u * ict - v * ist, u * ist + v * ict) for u, v in box_rot]

            for piece in clip_poly_weiler(box_m, inset):
                for clipped_pac in clip_poly_weiler(piece, pac_m):
                    a = area_m2(clipped_pac)
                    if a < 36.0:
                        continue
                    # Excluir si se solapa >22% con cualquier huella OSM ya trazada
                    overlap = sum(grid_intersection_area(clipped_pac, ob, step_m=1.0) for ob in osm_obstacles_m)
                    if overlap > 0.22 * a:
                        continue
                    # Verificar altura determinista y variada
                    idx += 1
                    h_min, h_max = base_heights
                    t = ((seed * 37 + idx * 53 + ix * 11 + iy * 19) % 100) / 99.0
                    h = round(h_min + t * (h_max - h_min), 1)
                    candidates.append((clipped_pac, h, ix, iy))
    return candidates
