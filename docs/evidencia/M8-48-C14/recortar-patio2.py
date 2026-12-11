"""Genera patio2-r2.json en ejes locales del recorrido. Requiere Shapely 2 y Pillow."""
import argparse
import hashlib
import json
from pathlib import Path
import runpy

from shapely.geometry import Polygon, mapping
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[3]
PROJECT_ABOVE = runpy.run_path(str(ROOT / "scripts/auditar-geometria-c14.py"))["project_above"]
# Colores y nombres del módulo original, contrastados con las alturas en la exportación.
# Una cara común a techo, pretil y muro se cuenta una sola vez en este orden.
CLASSES = {"e6e2d6": "cubierta", "ddd5c2": "pretil", "d6ccb4": "muro"}


def save_polygon(geom):
    polygon = geom.simplify(0).normalize()
    if polygon.geom_type != "Polygon" or not polygon.is_valid:
        raise ValueError("El resultado no es un polígono válido")
    return {"area_m2": polygon.area, "anillos_xz": mapping(polygon)["coordinates"]}


def calculate(data):
    unit = next(b for b in data["buildings"] if b["id"] == "D2-20")
    inventory = json.loads((ROOT/"public/levantamiento/ajuste-visual/cuadras.json").read_text())
    patio = Polygon(next(b["holes"][1] for b in inventory["planCorrections"] if b["id"] == "D2-20"))
    assert patio.equals(Polygon(unit["holes"][1]))
    projected = {name: [] for name in CLASSES.values()}
    for mesh in unit["meshes"]:
        for tri in mesh["triangles"]:
            cut = PROJECT_ABOVE(tri, 1).intersection(patio)
            if cut.area > 0:
                if tri[9] not in CLASSES:
                    raise ValueError(f"Material nuevo en el cruce: {tri[9]}")
                projected[CLASSES[tri[9]]].append(cut)
    classes = {name: unary_union(pieces) for name, pieces in projected.items()}
    # La auditoría R1 une los triángulos antes de intersectar con H. Repetir la misma
    # operación para conservar numéricamente las aristas que coinciden con el patio.
    all_projection = unary_union([PROJECT_ABOVE(t, 1) for m in unit["meshes"] for t in m["triangles"]])
    cut = patio.intersection(all_projection)
    alternative = patio.difference(all_projection)
    sections = {s["part"]: Polygon(s["points"]) for s in unit["sections"]}
    result = []
    for piece in sorted(cut.geoms, key=lambda p: -p.area):
        name = max(sections, key=lambda k: sections[k].intersection(piece).area)
        extra = {}
        assigned = Polygon()
        for material, area in classes.items():
            extra[material] = area.intersection(piece).difference(assigned).area
            assigned = assigned.union(area)
        if abs(sum(extra.values()) - piece.area) > 1e-8:
            raise ValueError("Una porción de malla no quedó atribuida.")
        result.append({"seccion": name, **save_polygon(piece), "fuente_seccion_m2":
                       patio.intersection(sections[name]).area, "incrementos_exclusivos_m2": extra})
    if abs(alternative.area + cut.area - patio.area) > 1e-8 or alternative.intersection(cut).area > 1e-8:
        raise ValueError("El recorte no conserva el área original.")
    if len(result) != 2 or round(cut.area, 7) != 34.4839146:
        raise ValueError("Revisar el cambio respecto al recorte M8-48 R1.")
    return {"cuadra": "C14", "unidad": "D2-20", "patio": 2, "base": "b4d43be",
            "ejes": "metros locales; x hacia el este, z hacia el sur; anillo exterior primero y huecos interiores a continuación; primer punto repetido al cierre",
            "cota_inferior_m": 1.0,
            "metodo": "Intersección del patio con la unión XZ de triángulos de D2-20 recortados a y >= 1 m. La alternativa conserva la diferencia. Áreas por pieza atribuidas sin duplicación, en orden cubierta, pretil y muro.",
            "inventario_original": save_polygon(patio), "area_recorte_m2":cut.area,
            "piezas_retiradas": result, "alternativa_abierta":save_polygon(alternative)}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mallas", type=Path)
    parser.add_argument("salida", type=Path)
    args = parser.parse_args()
    raw = args.mallas.read_bytes()
    records = calculate(json.loads(raw))
    records["sha256_exportacion"] = hashlib.sha256(raw).hexdigest()
    args.salida.write_text(json.dumps(records, ensure_ascii=False, indent=2, allow_nan=False)+"\n")
