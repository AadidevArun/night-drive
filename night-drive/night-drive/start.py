"""Starts Night Drive: python start.py"""
import functools, http.server, os, webbrowser


class Handler(http.server.SimpleHTTPRequestHandler):
    # Windows can report .js with the wrong type, which stops the game loading
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")  # upgrades show on refresh
        super().end_headers()

    def log_message(self, *args):
        pass


class Server(http.server.ThreadingHTTPServer):
    allow_reuse_address = os.name != "nt"


handler = functools.partial(Handler, directory=os.path.dirname(os.path.abspath(__file__)))
try:
    server = Server(("127.0.0.1", 8000), handler)
except OSError:
    server = Server(("127.0.0.1", 0), handler)  # 8000 is busy, take any free port

url = f"http://localhost:{server.server_port}"
print(f"Night Drive is running at {url}  (Ctrl+C to stop)")
webbrowser.open(url)
try:
    server.serve_forever()
except KeyboardInterrupt:
    print("\nStopped.")
