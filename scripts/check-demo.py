"""Decode representative frames of the generated WebM in installed Firefox."""
import base64
import importlib.util
import json
from pathlib import Path
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "artifacts/demo"
spec = importlib.util.spec_from_file_location("browser_smoke", ROOT / "scripts/browser-smoke.py")
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)
b.OUT = OUT


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(OUT), **kwargs)

    def log_message(self, *_args):
        pass


(OUT / "review.html").write_text('<video muted preload="auto" src="fieldfold-demo.webm"></video><canvas width="1440" height="1080"></canvas>')
httpd = ThreadingHTTPServer(("127.0.0.1", 3003), Handler)
threading.Thread(target=httpd.serve_forever, daemon=True).start()
try:
    b.start_browser()
    b.call("WebDriver:Navigate", {"url": "http://127.0.0.1:3003/review.html"})
    b.wait("document.querySelector('video').readyState>=2", 20)
    for seconds in [2, 60, 100, 110]:
        b.js(f"const v=document.querySelector('video'); window.frameReady=false; v.onseeked=()=>window.frameReady=true; v.currentTime={seconds};")
        b.wait("window.frameReady&&document.querySelector('video').readyState>=2", 20)
        encoded = b.js("const c=document.querySelector('canvas');c.getContext('2d').drawImage(document.querySelector('video'),0,0);return c.toDataURL('image/png').split(',')[1];")
        (OUT / f"video-frame-{seconds}.png").write_bytes(base64.b64decode(encoded))
        print("Decoded frame at", seconds, "seconds", flush=True)
    data = json.loads((OUT / "video-validation.json").read_text())
    data["decodedFramesSeconds"] = [2, 60, 100, 110]
    (OUT / "video-validation.json").write_text(json.dumps(data, indent=2) + "\n")
finally:
    try:
        b.call("WebDriver:DeleteSession")
        b.sock.close()
    except Exception:
        pass
    b.stop(b.browser)
    httpd.shutdown()
