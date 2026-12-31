#!/usr/bin/python3
"""Keep a GitHub build available at the existing localhost save origin."""
import fcntl
import os
import shutil
import subprocess
import sys
import tempfile
import time
import zipfile
from http.client import HTTPException
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path, PurePosixPath
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

APP_URL = "http://127.0.0.1:8726/?manhattan=1"
CHROME_EXECUTABLE = "Google Chrome.app/Contents/MacOS/Google Chrome"
GAME_DIR = Path(__file__).resolve().parent.parent / "Resources" / "game"


GITHUB_BUILD = "https://codeload.github.com/DJAWESOME9/nyc-free-roam-upgrade/zip/refs/heads/main"
BUILD_CACHE = Path.home() / "Library" / "Application Support" / "NYC Free Roam" / "GitHub"
CURRENT_BUILD = BUILD_CACHE / "current"


def active_game_dir():
    cached = CURRENT_BUILD.resolve() / "game"
    return cached if (cached / "index.html").is_file() else GAME_DIR


def unpack_game(archive, destination):
    with zipfile.ZipFile(archive) as snapshot:
        for member in snapshot.infolist():
            path = PurePosixPath(member.filename)
            if member.is_dir() or path.parts[1:2] != ("game",):
                continue
            relative = path.relative_to(path.parts[0])
            if path.is_absolute() or ".." in relative.parts:
                raise ValueError("Invalid game file path in the GitHub archive.")
            target = destination / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            with snapshot.open(member) as source, target.open("wb") as output:
                shutil.copyfileobj(source, output)
    if not all((destination / "game" / name).is_file() for name in ("index.html", "game.js", "three.min.js")):
        raise ValueError("The GitHub archive is missing the game entry point.")


def update_game():
    BUILD_CACHE.mkdir(parents=True, exist_ok=True)
    with (BUILD_CACHE / "update.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        previous = CURRENT_BUILD.resolve()
        headers = {"Accept": "application/zip"}
        if active_game_dir() != GAME_DIR and (previous / "etag").is_file():
            headers["If-None-Match"] = (previous / "etag").read_text()
        try:
            response = urlopen(Request(GITHUB_BUILD, headers=headers), timeout=5)
        except HTTPError as error:
            if error.code == 304:
                return
            raise
        with response, tempfile.TemporaryDirectory(prefix="download-", dir=BUILD_CACHE) as work:
            work = Path(work)
            archive = work / "main.zip"
            build = work / "build"
            with archive.open("wb") as output:
                shutil.copyfileobj(response, output)
            unpack_game(archive, build)
            (build / "etag").write_text(response.headers.get("ETag", ""))
            installed = BUILD_CACHE / ("build-" + work.name.removeprefix("download-"))
            build.rename(installed)
            link = work / "current"
            link.symlink_to(installed)
            link.replace(CURRENT_BUILD)
        for old in BUILD_CACHE.glob("build-*"):
            if old not in (installed, previous):
                shutil.rmtree(old, ignore_errors=True)


class GameHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(active_game_dir()), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


def serve():
    with ThreadingHTTPServer(("127.0.0.1", 8726), GameHandler) as server:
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
    try:
        update_game()
    except (OSError, ValueError, zipfile.BadZipFile, HTTPException):
        pass  # The last complete download or the packaged copy can still play.
    if not (active_game_dir() / "index.html").is_file():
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
    elif sys.argv[1:] == ["--update"]:
        update_game()
        print(active_game_dir())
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
