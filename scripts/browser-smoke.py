"""Installed Firefox smoke checks via its built-in Marionette protocol.

No packages/browser downloads. Uses a new temporary profile and a dedicated
localhost production server, never the user's profile or real repair records.
Requires an existing build, Firefox and permission to bind localhost ports.
"""
import base64
import json
import os
from pathlib import Path
import socket
import subprocess
import tempfile
import time
import urllib.request

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "test-results" / "phase4"
OUT.mkdir(parents=True, exist_ok=True)
profile = tempfile.mkdtemp(prefix="fieldfold-firefox-")
origin = "http://127.0.0.1:3002"
checks = []
server = None
browser = None
sock = None
seq = 0


def stop(proc):
    if proc and proc.poll() is None:
        proc.terminate()
        try:
            proc.wait(timeout=8)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait()


def receive():
    size = b""
    while not size.endswith(b":"):
        char = sock.recv(1)
        if not char:
            raise RuntimeError("Browser connection closed")
        size += char
    remaining = int(size[:-1])
    body = b""
    while remaining:
        chunk = sock.recv(remaining)
        if not chunk:
            raise RuntimeError("Browser connection closed")
        body += chunk
        remaining -= len(chunk)
    return json.loads(body)


def call(name, params=None):
    global seq
    seq += 1
    body = json.dumps([0, seq, name, params or {}]).encode()
    sock.sendall(str(len(body)).encode() + b":" + body)
    response = receive()
    assert response[1] == seq
    if response[2]:
        raise RuntimeError(name + ": " + str(response[2]))
    value = response[3]
    return value.get("value", value) if isinstance(value, dict) else value


def js(script):
    return call("WebDriver:ExecuteScript", {"script": script, "args": [], "newSandbox": True, "sandbox": None})


def wait(script, timeout=15):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if js("return Boolean(" + script + ");"):
            return
        time.sleep(0.15)
    raise AssertionError("Timed out: " + script)


def passed(name):
    checks.append(name)
    print("PASS", name, flush=True)


def navigate(path):
    call("WebDriver:Navigate", {"url": origin + path})
    wait("document.querySelector('h1')")


def fill(selector, value):
    js("""const el=document.querySelector(%s); if(!el) throw new Error('Missing control');
      const proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:el.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto,'value').set.call(el,%s);
      el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));""" % (json.dumps(selector), json.dumps(value)))
    time.sleep(0.12)


def click(text):
    selector = js("return [...document.querySelectorAll('button')].findIndex(b=>b.textContent.trim()===" + json.dumps(text) + ");")
    assert selector >= 0, "Missing button: " + text
    js("const b=document.querySelectorAll('button')[%d]; if(b.disabled) throw new Error('Disabled button'); b.click();" % selector)


def screenshot(name):
    encoded = call("WebDriver:TakeScreenshot", {"id": None, "full": False, "hash": False})
    (OUT / name).write_bytes(base64.b64decode(encoded))


def start_browser():
    global browser, sock
    browser = subprocess.Popen(["firefox", "--headless", "--no-remote", "--profile", profile, "--marionette"], stdout=open(OUT / "firefox.log", "a"), stderr=subprocess.STDOUT)
    deadline = time.monotonic() + 20
    while time.monotonic() < deadline:
        try:
            sock = socket.create_connection(("127.0.0.1", 2828), timeout=1)
            sock.settimeout(30)
            break
        except OSError:
            time.sleep(0.2)
    else:
        raise RuntimeError("Firefox automation did not start")
    receive()
    call("WebDriver:NewSession", {"capabilities": {"alwaysMatch": {"acceptInsecureCerts": False}}})
    call("WebDriver:SetWindowRect", {"width": 1440, "height": 1000})


def main():
    global server, browser, sock
    try:
        # Refuse to attach to someone else's existing automation server.
        probe = socket.socket()
        probe.bind(("127.0.0.1", 2828))
        probe.close()
        server = subprocess.Popen(["node", "node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "3002"], cwd=ROOT, stdout=open(OUT / "server.log", "w"), stderr=subprocess.STDOUT)
        for _ in range(60):
            try:
                urllib.request.urlopen(origin, timeout=1).close()
                break
            except OSError:
                if server.poll() is not None:
                    raise RuntimeError("Test server failed; see server.log")
                time.sleep(0.2)
        start_browser()
        navigate("/evidence")
        wait("navigator.serviceWorker.controller", 30)
        passed("Production service worker installed and controls the page")
        assert js("return document.body.innerText.includes('No records for this category');")
        fill("select", "keyboard")
        wait("document.querySelectorAll('.evidence-card').length===5")
        fill(".public-fields label:nth-of-type(2) select", "intermittent operation")
        wait("document.querySelector('.evidence-card').id==='restart_9379'")
        passed("Real catalog renders, category filters and deterministic ranking work")
        js("document.querySelector('.evidence-card input').click();")
        wait("document.querySelector('.payload-preview pre')")
        assert "restart_9379" in js("return document.querySelector('.payload-preview pre').textContent;")
        js("document.querySelector('.approval input').click();")
        fill(".public-fields label:nth-of-type(3) select", "other controls work normally")
        wait("!document.querySelector('.approval input')")
        passed("Changing the reviewed request clears evidence selection and approval")
        screenshot("evidence-desktop.png")
        call("WebDriver:SetWindowRect", {"width": 390, "height": 844})
        assert js("return document.documentElement.scrollWidth<=window.innerWidth;"), "Mobile evidence overflow"
        screenshot("evidence-mobile.png")
        passed("Evidence layout has no horizontal document overflow at narrow viewport")
        call("WebDriver:SetWindowRect", {"width": 1440, "height": 1000})
        navigate("/repairs/new")
        wait("document.querySelector('#repair-title')&&!document.querySelector('#repair-title').matches(':disabled')")
        fill("#repair-title", "TEST FIXTURE — keyboard")
        fill("#repair-category", "keyboard")
        fill("#repair-symptoms", "TEST FIXTURE: intermittent spacebar.")
        fill("#repair-notes", "TEST-PRIVATE-CANARY-982")
        element = call("WebDriver:FindElement", {"using": "css selector", "value": "#capture-photo"})
        element_id = element["element-6066-11e4-a52e-4f735466cecf"]
        call("WebDriver:ElementSendKeys", {"id": element_id, "text": str(ROOT / "public/icons/icon-192.png"), "value": [str(ROOT / "public/icons/icon-192.png")]})
        wait("document.querySelector('.capture-grid img')")
        wait("document.body.innerText.includes('Draft saved on this device')")
        call("WebDriver:Refresh")
        wait("document.querySelector('#repair-title')?.value==='TEST FIXTURE — keyboard'")
        wait("document.querySelector('.capture-grid img')?.naturalWidth>0")
        passed("Capture draft and private notes survive browser refresh")
        passed("Uploaded PNG survives draft recovery with a rendered local preview")
        click("Create repair passport")
        wait("location.pathname==='/repairs/workspace'&&document.querySelector('#new-observation')")
        workspace = js("return location.pathname+location.hash;")
        fill("#new-observation", "TEST FIXTURE: no visible exterior damage.")
        click("Add observation")
        wait("document.querySelector('.observation-row')")
        fill("#repair-outcome", "repaired")
        click("Save outcome")
        wait("document.body.innerText.includes('Saved on this device.')")
        call("WebDriver:Refresh")
        wait("document.querySelector('#repair-outcome')?.value==='repaired'")
        assert js("return document.querySelector('#repair-notes').value==='TEST-PRIVATE-CANARY-982';")
        wait("document.querySelector('.repair-photo')?.naturalWidth>0")
        passed("Passport creation, observation and outcome persist in real IndexedDB")
        assert js("return [...document.querySelectorAll('input:not([type=hidden]),select,textarea')].every(e=>e.labels?.length||e.getAttribute('aria-label')||e.getAttribute('aria-labelledby'));"), "Unlabelled form control"
        passed("Workspace form controls have programmatically associated labels")
        assert not js("return document.body.innerText.includes('Optional community contribution');")
        passed("Contribution controls are hidden by default")
        screenshot("workspace-desktop.png")
        call("WebDriver:SetWindowRect", {"width": 390, "height": 844})
        assert js("return document.documentElement.scrollWidth<=window.innerWidth;"), "Mobile workspace overflow"
        screenshot("workspace-mobile.png")
        passed("Workspace layout has no horizontal document overflow at narrow viewport")
        navigate("/observatory")
        wait("[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Refresh')?.disabled===false")
        assert "TEST-PRIVATE-CANARY-982" not in js("return document.body.innerText;")
        passed("Observatory starts honestly empty and does not expose private record content")
        navigate("/lab")
        click("Check readiness")
        wait("document.body.innerText.includes('not exposed')||document.body.innerText.includes('does not expose')||document.querySelector('.state-tag')?.textContent==='unsupported'")
        passed("Unsupported local AI fails gracefully in Firefox without a model download")
        # Terminate only our own test server; no browser settings or network config changes.
        stop(server)
        call("WebDriver:DeleteSession")
        sock.close()
        stop(browser)
        start_browser()
        navigate("/evidence")
        fill("select", "headphones")
        wait("document.querySelectorAll('.evidence-card').length===5")
        navigate(workspace)
        wait("document.querySelector('#repair-title')?.value==='TEST FIXTURE — keyboard'")
        wait("document.querySelector('.repair-photo')?.naturalWidth>0")
        passed("Cold browser restart with origin server stopped restores evidence and saved passport")
        print("RESULT", len(checks), "browser checks passed; no AI/provider inference performed.", flush=True)
    finally:
        if sock:
            try:
                call("WebDriver:DeleteSession")
                sock.close()
            except Exception:
                pass
        stop(browser)
        stop(server)
        (OUT / "report.json").write_text(json.dumps({"browser": "installed Firefox", "checks": checks, "profile": profile, "aiInference": "not tested", "scope": "Synthetic fixtures in an isolated test profile; not genuine repair activity."}, indent=2) + "\n")


if __name__ == "__main__":
    main()
