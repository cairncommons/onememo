import http.client
import json
from pathlib import Path
import subprocess
import sys
import unittest
from urllib.parse import urlsplit


class TestHTTP(unittest.TestCase):
    script = "onememo_http.py"
    extra_headers = {}

    def setUp(self):
        p = subprocess.Popen([sys.executable, str(Path(__file__).with_name(self.script)),
                              "--port", "0"], stdout=subprocess.PIPE, text=True)
        self.addCleanup(p.stdout.close)
        self.addCleanup(p.wait, timeout=5)
        self.addCleanup(p.terminate)
        self.port = urlsplit(p.stdout.readline().strip()).port
        self.assertIsNotNone(self.port)

    def send(self, data, status=200, method="POST", path="/mcp", **headers):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=3)
        self.addCleanup(conn.close)
        base = {"Accept": "application/json, text/event-stream", "Content-Type": "application/json"}
        conn.request(method, path, data if isinstance(data, bytes) else json.dumps(data), base | self.extra_headers | headers)
        res = conn.getresponse()
        body = res.read()
        self.assertEqual(res.status, status, body)
        if status == 401:
            self.assertTrue(res.getheader("WWW-Authenticate").startswith("Bearer "))
            self.assertEqual(body, b"")
        if status == 202:
            self.assertEqual(body, b"")
        if body:
            self.assertEqual(res.getheader("Content-Type"), "application/json")
            return json.loads(body)

    def rpc(self, method, **params):
        headers = {} if method == "initialize" else {"MCP-Protocol-Version": "2025-06-18"}
        response = self.send(dict(jsonrpc="2.0", id="test", method=method, params=params), **headers)
        self.assertEqual(response["id"], "test")
        return response["result"]

    def tool(self, tool, **args):
        result = self.rpc("tools/call", name=tool, arguments=args)
        self.assertFalse(result.get("isError"), result)
        return json.loads(result["content"][0]["text"])

    def test_http_workflow(self):
        info = self.rpc("initialize", protocolVersion="2025-06-18", capabilities={},
                        clientInfo=dict(name="dummy", version="1"))
        self.assertEqual(info["protocolVersion"], "2025-06-18")
        self.send(dict(jsonrpc="2.0", method="notifications/initialized"), 202)
        self.assertEqual(len(self.rpc("tools/list")["tools"]), 7)
        self.assertEqual(len(self.tool("list_folders")), 1)
        m = self.tool("create_memo", title="試験", context="引き継ぎ", urls=["https://example.invalid/"])
        f = self.tool("create_folder", name="テスト")
        edited = self.tool("update_memo", id=m["id"], revision=1, folder_id=f["id"], text="編集済")
        self.assertEqual(self.tool("list_memos", folder_id=0)["items"], [])
        hit = self.tool("search_memos", query="引き継ぎ", folder_id=f["id"])["items"][0]
        self.assertEqual(self.tool("read_memo", id=hit["id"]), edited)
        self.assertEqual(edited["urls"], m["urls"])
        self.assertEqual(edited["text"], "編集済")

    def test_boundaries(self):
        msg = dict(jsonrpc="2.0", method="tools/call", id=1,
                   params=dict(name="create_memo", arguments=dict(title="blocked")))
        self.send(msg, 403, Origin="https://example.invalid")
        self.send(msg, 403, Host="example.invalid")
        self.send(msg, 400, **{"MCP-Protocol-Version": "unknown"})
        self.send(msg, 415, **{"Content-Type": "text/plain"})
        self.send(msg, 406, Accept="text/event-stream")
        self.send(msg, 404, path="/")
        for method in ("GET", "DELETE"):
            self.send(b"", 405, method=method)
        self.assertEqual(self.send(b"{", 400)["error"]["code"], -32700)
        self.assertEqual(self.tool("list_memos")["items"], [])
