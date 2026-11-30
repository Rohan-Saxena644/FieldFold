"""Create a silent, captioned WebM walkthrough from real browser captures.

Uses the configured local development app and an isolated Firefox profile.
The cloud comparison is approved through the app and must succeed to record.
"""
import importlib.util
import json
from pathlib import Path
import shutil
import socket
import subprocess
import threading
import time
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "artifacts" / "demo"
OUT.mkdir(parents=True, exist_ok=True)
spec = importlib.util.spec_from_file_location("browser_smoke", ROOT / "scripts/browser-smoke.py")
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)
b.OUT = OUT
b.origin = "http://localhost:3001"
b.profile = "/tmp/fieldfold-appcheck-profile"
slides = []


def capture(section, caption, seconds=7, selector=None):
    if selector:
        b.js("document.querySelector(%s).scrollIntoView({block:'center',behavior:'instant'});" % json.dumps(selector))
    time.sleep(0.35)
    image = f"scene-{len(slides)+1:02}.png"
    b.screenshot(image)
    slides.append({"section": section, "caption": caption, "seconds": seconds, "image": image})
    print("CAPTURED", section, flush=True)


def srt_time(seconds):
    return f"00:{seconds//60:02}:{seconds%60:02},000"


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(OUT), **kwargs)

    def log_message(self, *_args):
        pass

    def do_POST(self):
        size = int(self.headers.get("Content-Length", "0"))
        if self.path != "/video" or not 0 < size < 100_000_000:
            self.send_error(400)
            return
        (OUT / "fieldfold-demo.webm").write_bytes(self.rfile.read(size))
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"saved")


httpd = None
try:
    probe = socket.socket()
    probe.bind(("127.0.0.1", 2828))
    probe.close()
    b.server = subprocess.Popen(["node", "node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "3001"], cwd=ROOT, stdout=open(OUT / "server.log", "w"), stderr=subprocess.STDOUT)
    for _ in range(60):
        try:
            urllib.request.urlopen(b.origin, timeout=1).close()
            break
        except OSError:
            if b.server.poll() is not None:
                raise RuntimeError("Production demo server could not start")
            time.sleep(0.2)
    b.start_browser()
    b.call("WebDriver:SetWindowRect", {"width": 1440, "height": 920})
    b.navigate("/privacy")
    b.wait("navigator.serviceWorker.controller", 30)
    b.fill("#delete-repairs", "DELETE")
    b.click("Delete local repair records")
    b.wait("document.body.innerText.includes('Repair records and photographs deleted from this browser.')")
    b.navigate("/observatory")
    b.wait("[...document.querySelectorAll('button')].some(b=>b.textContent.includes('Clear inference history')&&!b.disabled)")
    b.js("window.confirm=()=>true; [...document.querySelectorAll('button')].find(b=>b.textContent.includes('Clear inference history')).click()")
    b.wait("document.body.innerText.includes('No saved attempts in this view')")
    b.navigate("/")
    capture("01 / FieldFold", "A private repair notebook that connects reported symptoms, observations, attempts, and outcomes.", 8)
    b.navigate("/repairs/new")
    b.wait("document.querySelector('#repair-title')&&!document.querySelector('#repair-title').matches(':disabled')")
    capture("02 / Start a repair", "A sample repair starts with device details, reported symptoms, and unknowns.", 6)
    b.fill("#repair-title", "Demo keyboard — intermittent spacebar")
    b.fill("#repair-category", "keyboard")
    b.fill("#repair-symptoms", "Demo observation: the spacebar sometimes misses a press. Other keys respond normally.")
    b.fill("#repair-unknowns", "The cause is unknown. No internal inspection has been performed.")
    b.fill("#repair-notes", "Demo-only private note. Keep this on the device.")
    b.wait("document.body.innerText.includes('Draft saved on this device')")
    capture("03 / Private capture", "Notes save in this browser as you type. Private notes are not sent to the cloud.", 7, ".capture-grid")
    b.call("WebDriver:Refresh")
    b.wait("document.querySelector('#repair-title')?.value==='Demo keyboard — intermittent spacebar'")
    capture("04 / Recover your draft", "Refresh the page: the unfinished draft is recovered from local storage.", 6)
    b.click("Create repair passport")
    b.wait("location.pathname==='/repairs/workspace'&&document.querySelector('#new-observation')")
    workspace = b.js("return location.pathname+location.hash;")
    capture("05 / Keep a repair passport", "One passport keeps the device, symptoms, observations and outcome together.", 7)
    b.fill("#new-observation", "Demo observation: no visible damage on the outside of the keyboard.")
    b.click("Add observation")
    b.wait("document.querySelector('.observation-row')")
    capture("06 / Separate evidence from guesses", "Reported symptoms and direct observations stay distinct.", 7, ".observation-row")
    b.fill("#attempt-action", "Demo check: compared the response of the external keys using normal controls.")
    b.fill("#attempt-result", "Demo result: the intermittent behavior remains. No repair was attempted.")
    b.click("Record attempt")
    b.wait("document.querySelector('#attempt-action').value===''")
    capture("07 / Record attempts", "Each attempt preserves its action and reported result.", 8, "#attempt-action")
    b.fill("#repair-outcome", "unrepaired")
    b.fill("#outcome-notes", "Demo outcome: unresolved. More observation is needed before deciding what to do next.")
    b.click("Save outcome")
    b.wait("document.body.innerText.includes('Saved on this device.')")
    capture("08 / Report the outcome", "This example remains unresolved; its outcome is user-reported.", 7, "#repair-outcome")
    b.js("""window.__demoExport=null;
      const oldURL=URL.createObjectURL.bind(URL);
      URL.createObjectURL=blob=>{if(blob.type==='application/json') blob.text().then(text=>window.__demoExport=text); return oldURL(blob);};
      const oldClick=HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click=function(){if(this.href.startsWith('blob:')) return; return oldClick.call(this);};""")
    b.click("JSON")
    b.wait("window.__demoExport")
    export = json.loads(b.js("return window.__demoExport;"))
    assert export["passport"]["details"]["privateNotes"] == ""
    (OUT / "sample-passport-export.json").write_text(json.dumps(export, indent=2) + "\n")
    capture("09 / Portable export", "A portable JSON copy preserves the passport while excluding private notes by default.", 8, ".export-buttons")
    b.navigate("/repairs")
    b.wait("document.body.innerText.includes('Demo keyboard')")
    capture("10 / Return to unfinished work", "The local repair library helps you find the record and continue later.", 6)
    b.navigate("/evidence")
    b.fill("select", "keyboard")
    b.fill(".public-fields label:nth-of-type(2) select", "intermittent operation")
    b.wait("document.querySelector('.evidence-card')?.id==='restart_9379'")
    capture("11 / Historical reports", "On-device search ranks 15 attributed reports for the selected category and symptom.", 8, ".public-fields")
    capture("12 / Inspect the evidence", "Each report retains its source ID and reported outcome; rank is not probability.", 8, ".evidence-card")
    b.js("document.querySelector('.evidence-card input').click();")
    b.wait("document.querySelector('.approval input')")
    capture("13 / Review the request", "The request preview contains fixed choices and selected public reports, not private notes or photos.", 8, ".payload-preview")
    b.js("document.querySelector('.approval input').click();")
    b.wait("[...document.querySelectorAll('button')].some(b=>b.textContent.includes('Compare selected evidence')&&!b.disabled)")
    b.click("Compare selected evidence")
    b.wait("document.querySelector('.structured-result')", 120)
    result = b.js("return document.querySelector('.structured-result').innerText")
    if "Unverified hypotheses" not in result:
        raise RuntimeError("Firebase AI comparison did not return a validated result")
    inference = b.js("return document.querySelector('.structured-result p.mono').innerText")
    capture("14 / Firebase AI comparison", "Firebase AI Logic returns unverified hypotheses, known unknowns, and cautious external observations.", 10, ".structured-result")
    (OUT / "ai-runtime-evidence.txt").write_text(inference + "\nSuccessful structured comparison; output validated by the app.\n")
    b.navigate("/observatory")
    b.wait("[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Refresh')?.disabled===false")
    capture("15 / Privacy observatory", "The saved trace shows the SDK source and measured duration, without prompts or provider messages.", 8, "#saved-inference-attempts")
    b.navigate("/")
    capture("16 / Give broken things a second life", "Private by default. Useful offline. More knowledgeable when connected.", 8)
    manifest = {"title": "FieldFold — silent workflow demonstration", "slides": slides,
      "capture": "Real Firefox browser captures in an isolated profile. The repair record is a clearly labeled example.",
      "ai": "One user-approved Firebase AI Logic cloud request returned a validated structured comparison.",
      "aiTrace": inference,
      "attribution": "Historical records: Open Repair Alliance / The Restart Project, CC BY-SA 4.0."}
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    (OUT / "youtube-description.txt").write_text(
        "FieldFold — Give broken things a second life.\n\n"
        "A silent walkthrough of a private repair notebook: local repair records, a portable export, attributed historical evidence, and a user-approved Firebase AI comparison. The repair shown is an example. AI hypotheses are unverified and citations refer to the selected public reports.\n\n"
        "Historical evidence: Open Repair Alliance / The Restart Project, CC BY-SA 4.0.\n"
    )
    lines, elapsed = [], 0
    for index, slide in enumerate(slides, 1):
        lines.append(f"{index}\n{srt_time(elapsed)} --> {srt_time(elapsed + slide['seconds'])}\n{slide['caption']}\n")
        elapsed += slide["seconds"]
    assert elapsed <= 175
    (OUT / "fieldfold-demo.srt").write_text("\n".join(lines))
    shutil.copyfile(ROOT / "scripts/demo-player.html", OUT / "index.html")
    httpd = ThreadingHTTPServer(("127.0.0.1", 3003), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    b.call("WebDriver:Navigate", {"url": "http://127.0.0.1:3003/"})
    b.js("window.renderDemo().catch(e=>window.renderError=String(e));")
    deadline = time.monotonic() + elapsed + 45
    while time.monotonic() < deadline:
        result = b.js("return window.renderResult||null;")
        error = b.js("return window.renderError||null;")
        if error:
            raise RuntimeError(error)
        if result:
            (OUT / "video-validation.json").write_text(json.dumps(result, indent=2) + "\n")
            assert result["width"] == 1440 and result["height"] == 1080
            assert result["bytes"] > 100_000 and result["audioTracks"] == 0
            print("VIDEO READY", result, flush=True)
            break
        print("RENDER", b.js("return window.renderProgress||null;"), flush=True)
        time.sleep(5)
    else:
        raise RuntimeError("Video rendering did not finish")
finally:
    if httpd:
        httpd.shutdown()
    if b.sock:
        try:
            b.call("WebDriver:DeleteSession")
            b.sock.close()
        except Exception:
            pass
    b.stop(b.browser)
    b.stop(b.server)
