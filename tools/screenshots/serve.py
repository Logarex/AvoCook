"""Serve the demo data and acknowledge screenshot navigation on localhost."""
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).parent / ".out"


class Handler(SimpleHTTPRequestHandler):
    state = {}

    def do_GET(self):
        if self.path.split("?")[0] == "/capture-state":
            body = json.dumps(type(self).state).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(body)
        else:
            super().do_GET()

    def do_POST(self):
        if self.path != "/capture-state":
            self.send_error(404)
            return
        length = int(self.headers.get("Content-Length", 0))
        if not 0 < length <= 4096:
            self.send_error(400)
            return
        try:
            value = json.loads(self.rfile.read(length))
            if not isinstance(value, dict):
                raise ValueError()
        except (ValueError, json.JSONDecodeError):
            self.send_error(400)
            return
        type(self).state = value
        self.send_response(204)
        self.end_headers()


if __name__ == "__main__":
    ROOT.mkdir(exist_ok=True)
    ThreadingHTTPServer(("127.0.0.1", 8765), partial(Handler, directory=str(ROOT))).serve_forever()
