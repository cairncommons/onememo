"""Loopback-only, stateless Streamable HTTP demo with an ephemeral store."""
import argparse
import json
from contextlib import closing
from http.server import BaseHTTPRequestHandler
from socketserver import TCPServer

from onememo import handle, open_db

VERSIONS = ("2025-03-26", "2025-06-18", "2025-11-25")
MAX_BODY = 1024 * 1024


class Handler(BaseHTTPRequestHandler):
    timeout = 5

    def log_message(self, *args):
        pass

    def reply(self, status, data=None):
        body = b"" if data is None else json.dumps(data).encode()
        self.send_response(status)
        if status == 405:
            self.send_header("Allow", "POST")
        if body:
            self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def rpc_error(self, code, message):
        self.reply(400, dict(jsonrpc="2.0", id=None, error=dict(code=code, message=message)))

    def valid_origin(self):
        host = "127.0.0.1:%d" % self.server.server_address[1]
        return (self.headers.get_all("Host") == [host] and
                self.headers.get_all("Origin", []) in ([], ["http://" + host]))

    def do_POST(self):
        if not self.valid_origin():
            return self.reply(403)
        if self.path != "/mcp":
            return self.reply(404)
        if self.command != "POST":
            return self.reply(405)
        if self.headers.get("MCP-Protocol-Version", "2025-03-26") not in VERSIONS:
            return self.reply(400)
        if self.headers.get_content_type() != "application/json":
            return self.reply(415)
        accepts = {item.split(";")[0].strip().lower()
                   for line in self.headers.get_all("Accept", []) for item in line.split(",")}
        if not accepts.intersection({"application/json", "application/*", "*/*"}):
            return self.reply(406)
        lengths = self.headers.get_all("Content-Length", [])
        if "Transfer-Encoding" in self.headers or len(lengths) != 1:
            return self.reply(400)
        try:
            length = int(lengths[0])
        except ValueError:
            return self.reply(400)
        if not 0 < length <= MAX_BODY:
            return self.reply(413 if length > MAX_BODY else 400)
        try:
            raw = self.rfile.read(length)
            if len(raw) != length:
                return self.reply(400)
            req = json.loads(raw.decode("utf-8"))
        except (ValueError, RecursionError):
            return self.rpc_error(-32700, "Parse error")
        if not isinstance(req, dict) or req.get("jsonrpc") != "2.0":
            return self.rpc_error(-32600, "Invalid Request")
        if "id" in req and type(req["id"]) not in (int, str):
            return self.rpc_error(-32600, "Invalid ID")
        if "method" not in req and "id" in req and (("result" in req) != ("error" in req)):
            return self.reply(202)
        method = req.get("method")
        if not isinstance(method, str) or ("id" not in req and not method.startswith("notifications/")):
            return self.rpc_error(-32600, "Invalid Request")
        if method == "initialize" and isinstance(req.get("params"), dict):
            if req["params"].get("protocolVersion") not in VERSIONS:
                req["params"]["protocolVersion"] = VERSIONS[-1]
        response = handle(self.server.db, req)
        self.reply(202 if response is None else 200, response)

    do_GET = do_DELETE = do_OPTIONS = do_POST


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8765)
    port = parser.parse_args().port
    with TCPServer(("127.0.0.1", port), Handler) as server, closing(open_db(":memory:")) as db:
        server.db = db
        print(f"http://127.0.0.1:{server.server_address[1]}/mcp", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
