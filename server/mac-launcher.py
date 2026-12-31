#!/usr/bin/python3
"""Launch the packaged localhost build in the existing Chrome profile."""
import os
import subprocess
import sys
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import URLError
from urllib.request import urlopen

APP_URL = "http://127.0.0.1:8726/?manhattan=1"
CHROME_EXECUTABLE = "Google Chrome.app/Contents/MacOS/Google Chrome"
GAME_DIR = Path(__file__).resolve().parent.parent / "Resources" / "game"


def serve():
    handler = partial(SimpleHTTPRequestHandler, directory=str(GAME_DIR))
    with ThreadingHTTPServer(("127.0.0.1", 8726), handler) as server:
        server.serve_forever()


def game_ready():
    try:
        with urlopen(APP_URL, timeout=0.5) as response:
            if b"<title>NYC Free Roam</title>" in response.read(1024):
                return True
    except (URLError, TimeoutError):
        return False
    raise RuntimeError("Port 8726 is serving a different site. Free that port to open your saved city.")


def ensure_server():
    if game_ready():
        return
    child = subprocess.Popen(
        [sys.executable, __file__, "--serve"],
        stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        start_new_session=True,
    )
    for _ in range(60):
        if game_ready():
            return
        if child.poll() is not None:
            break
        time.sleep(0.1)
    raise RuntimeError("The local game server could not start on port 8726.")


def launch():
    if not (GAME_DIR / "index.html").is_file():
        raise RuntimeError("The game files are missing from this app. Rebuild the app to restore them.")
    chrome = next((
        path for folder in (Path("/Applications"), Path.home() / "Applications")
        if (path := folder / CHROME_EXECUTABLE).is_file()
    ), None)
    if not chrome:
        raise RuntimeError("Google Chrome is required to open the game with your existing Chrome saves.")
    ensure_server()
    subprocess.Popen(
        [str(chrome), f"--app={APP_URL}"],
        stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        start_new_session=True,
    )


if __name__ == "__main__":
    if sys.argv[1:] == ["--serve"]:
        serve()
    elif sys.argv[1:] == ["--check-server"]:
        ensure_server()
    else:
        try:
            launch()
        except (RuntimeError, OSError) as error:
            subprocess.run([
                "/usr/bin/osascript", "-e", 'on run argv',
                "-e", 'display alert "NYC Free Roam" message (item 1 of argv) as warning',
                "-e", "end run", str(error),
            ], check=False)
            sys.exit(os.EX_UNAVAILABLE)
