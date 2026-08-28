"""Small local web server for Boilermaker Kart.

Run it from the project folder:

    python server.py      (Windows)
    python3 server.py     (WSL, Linux, macOS)

Then open http://localhost:8000 in Chrome, Firefox, or Edge.

Running this inside WSL works. WSL forwards localhost, so a browser
on Windows can reach the server.

This file is only for local development. The deployed game on
GitHub Pages is static and does not need Python.
"""

import http.server
import os
import socketserver
import webbrowser

PORT = 8000


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    """Serves the project folder and tells the browser not to cache."""

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def log_message(self, fmt, *args):
        print("%s - %s" % (self.address_string(), fmt % args))


def main():
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", PORT), NoCacheHandler) as httpd:
        url = "http://localhost:%d/" % PORT
        # flush so the message shows even when output is piped or in WSL
        print("Boilermaker Kart is running at %s" % url, flush=True)
        print("Press Ctrl+C to stop.", flush=True)
        try:
            webbrowser.open(url)
        except Exception:
            pass
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")


if __name__ == "__main__":
    main()
