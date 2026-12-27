#!/bin/zsh
cd "$(dirname "$0")/game" || exit 1
exec /usr/bin/python3 - <<'PY'
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import webbrowser
from urllib.request import urlopen
url='http://127.0.0.1:8726/?manhattan=1'
try:
    server=ThreadingHTTPServer(('127.0.0.1',8726), SimpleHTTPRequestHandler)
except OSError:
    with urlopen(url,timeout=2) as response:
        if b'<title>NYC Free Roam</title>' not in response.read(600):
            raise
    webbrowser.open(url)
else:
    print('Keep this window open while playing. Press Control+C to stop.')
    webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()
PY
