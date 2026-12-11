"""Comprueba la respuesta binaria de la vista ligera local en Chromium a 440×956.

Uso desde la raíz: python scripts/verificar-movil-ligero-c18.py directorio-salida
Requiere Playwright para Python y Chromium.
"""
import argparse
import base64
import functools
import hashlib
import json
import os
import shutil
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


class Static(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def capture(page, out, name):
    panel = page.locator("#building-panel")
    if panel.evaluate("(e) => e.open"):
        panel.locator(":scope > summary").click()
    page.locator("#model").scroll_into_view_if_needed()
    page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
    png = page.locator("#model").evaluate("canvas => canvas.toDataURL('image/png').split(',')[1]")
    (out / (name + ".png")).write_bytes(base64.b64decode(png))
    panel.locator(":scope > summary").click()


def verify(public, out):
    server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Static, directory=str(public)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_address[1]}"
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM") or shutil.which("chromium"),
                                                  args=["--disable-dev-shm-usage", "--no-sandbox", "--use-gl=angle",
                                                        "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--in-process-gpu",
                                                        "--no-zygote", "--single-process", "--disable-accelerated-2d-canvas",
                                                        "--js-flags=--max-old-space-size=240 --max-semi-space-size=2"])
            page = browser.new_page(viewport={"width": 440, "height": 956}, device_scale_factor=1,
                                    is_mobile=True, has_touch=True)
            page.set_default_timeout(60000)
            responses, errors = [], []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("response", lambda res: responses.append(res) if "/modelo-ligero-movil.bin?" in res.url else None)
            page.goto(base + "/modelo-completo.html?cuadra=C18&identificar=1")
            page.wait_for_function("Number(document.querySelector('#model').dataset.faces) > 0")
            assert len(responses) == 1, len(responses)
            res = responses[0]
            metadata = json.loads((public / "levantamiento/modelo-ligero.json").read_text())
            mobile = metadata["mobile"]
            assert mobile["format"] == "delta-caras-v1"
            published = (public / mobile["url"].split("?", 1)[0]).read_bytes()
            canonical = (public / "levantamiento/modelo-ligero.bin").read_bytes()
            assert res.ok and res.body() == published and res.url == base + "/" + mobile["url"]
            assert hashlib.sha256(published).hexdigest() == mobile["sha256"]
            assert hashlib.sha256(canonical).hexdigest().startswith(metadata["version"])
            assert int(page.locator("#model").get_attribute("data-faces")) == metadata["triangles"]
            block = page.locator('[data-block="C18"]')
            block.locator(".identify-focus").click()
            page.locator("#iso").click()
            capture(page, out, "ligero-C18")
            rows = []
            for btn in block.locator("button[data-building]").all():
                key = btn.get_attribute("data-building")
                row = {"id": key, "numero": btn.text_content().split(" · ")[0],
                       "activo": btn.is_enabled()}
                rows.append(row)
                if not row["activo"]:
                    continue
                btn.click()
                page.wait_for_function("(id) => document.querySelector('#model').dataset.focusLabel === id",
                                       arg=key)
                row["seleccion"] = page.locator("#building").input_value()
                assert row["seleccion"] == key
                if key in ("C3-04", "C3-09", "D3-11"):
                    capture(page, out, "ligero-" + key)
            assert len(rows) == 21 and not errors, (rows, errors)
            report = {"versionChromium": browser.version, "viewportCSS": page.viewport_size,
                      "dispositivo": "Chromium emulado; DPR 1; táctil", "http": res.status,
                      "ruta": mobile["url"], "formato": mobile["format"], "contentEncoding": res.headers.get("content-encoding", "identity"),
                      "bytesHTTPDescodificados": len(published), "sha256HTTP": hashlib.sha256(res.body()).hexdigest(),
                      "sha256Canonico": hashlib.sha256(canonical).hexdigest(),
                      "triangulosCargados": metadata["triangles"], "erroresJS": errors, "edificios": rows}
            (out / "c18-ligero-440x956.json").write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
            assert all(row["activo"] for row in rows), "Hay fichas sin identificación habilitada"
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("salida", type=Path)
    args = parser.parse_args()
    args.salida.mkdir(parents=True, exist_ok=True)
    verify(Path("public").resolve(), args.salida)
