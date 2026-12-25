"""Serve game/ and capture the screens listed in shots.json with headless Chromium (Playwright)."""
import http.server, socketserver, threading, os, sys, time, json, functools
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else r"C:\Users\princ\makefun-race\openworld\game")
OUT = os.path.abspath(sys.argv[2] if len(sys.argv) > 2 else r"C:\Users\princ\makefun-race\openworld\screenshots")
SHOTS_JSON = sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(OUT), "shots.json")
os.makedirs(OUT, exist_ok=True)
shots = json.load(open(SHOTS_JSON, encoding="utf-8"))


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Handler, directory=ROOT))
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
        "--ignore-gpu-blocklist", "--enable-webgl", "--disable-gpu-sandbox"]
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=CHROME, args=ARGS)
    ctx = browser.new_context(viewport={"width": 1280, "height": 720}, device_scale_factor=1)
    for s in shots:
        name = s["name"]
        query = s.get("query", "")
        page = ctx.new_page()
        logs = []
        page.on("console", lambda m, logs=logs: logs.append(f"{m.type}: {m.text[:200]}"))
        page.on("pageerror", lambda e, logs=logs: logs.append(f"PAGEERROR: {str(e)[:400]}"))
        url = f"http://127.0.0.1:{port}/index.html?{query}"
        page.goto(url, wait_until="load", timeout=60000)
        try:
            page.wait_for_function("() => window.__shotReady === true", timeout=30000)
        except Exception as e:
            logs.append(f"WAIT ERROR: {str(e)[:200]}")
        time.sleep(0.4)
        out = os.path.join(OUT, name)
        if name.lower().endswith((".jpg", ".jpeg")):
            page.screenshot(path=out, type="jpeg", quality=86)
        else:
            page.screenshot(path=out, type="png")
        print(f"== {name}: {os.path.getsize(out)} bytes")
        for l in logs[:12]:
            print("   ", l)
        page.close()
    browser.close()
srv.shutdown()
