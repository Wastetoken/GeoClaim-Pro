"""Vercel entry point for the same catalogs as the local launcher."""
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlsplit, parse_qs
import json
from start import results, STATES, PATHS


class handler(BaseHTTPRequestHandler):
    def log_request(self, *args):
        pass  # Avoid logging search terms.

    def do_GET(self):
        params = parse_qs(urlsplit(self.path).query)
        src = params.get('src', [''])[0]
        state = params.get('state', [''])[0]
        query = params.get('q', [''])[0].strip()
        if (src not in PATHS and src not in ('Regional', 'Books')
                or state and state not in STATES or not 2 <= len(query) <= 120):
            return self.send_error(400, 'Invalid archive search')
        try:
            data = json.dumps(results(src, query, state)).encode()
            if len(data) > 4_000_000:
                return self.send_error(502, 'Catalog response too large')
        except Exception:
            return self.send_error(502, 'Catalog unavailable')
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)
