import json
import subprocess
import sys
import tempfile
import unittest
from contextlib import contextmanager
from pathlib import Path


@contextmanager
def agent(path):
    with subprocess.Popen([sys.executable, str(Path(__file__).with_name("onememo.py")), "--db", path],
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True) as p:
        seq = 0

        def rpc(method, params, notify=False):
            nonlocal seq
            seq += 1
            msg = dict(jsonrpc="2.0", method=method, params=params)
            if not notify:
                msg["id"] = seq
            print(json.dumps(msg), file=p.stdin, flush=True)
            if not notify:
                reply = json.loads(p.stdout.readline())
                if reply["id"] != seq:
                    raise AssertionError(reply)
                return reply["result"]

        def call(name, /, fail=False, **kwargs):
            result = rpc("tools/call", dict(name=name, arguments=kwargs))
            if result.get("isError", False) != fail:
                raise AssertionError(result)
            text = result["content"][0]["text"]
            return text if fail else json.loads(text)

        rpc("initialize", dict(protocolVersion="2025-06-18", capabilities={},
                               clientInfo=dict(name="test", version="1")))
        rpc("notifications/initialized", {}, True)
        call.names = {t["name"] for t in rpc("tools/list", {})["tools"]}
        yield call


class TestMemo(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = str(Path(tmp.name) / "test.db")

    def test_workflow(self):
        with agent(self.path) as a, agent(self.path) as b:
            self.assertEqual(a.names, set("list_folders create_folder create_memo read_memo update_memo list_memos search_memos".split()))
            m = a("create_memo", title="折りたたみ傘", text="軽量\n候補A", context="出張用", urls=["https://example.org/rain"])
            self.assertEqual(b("list_memos", folder_id=0)["items"][0]["id"], m["id"])
            self.assertEqual(len(b("list_folders")), 1)
            parent = b("create_folder", name="買い物")["id"]
            child = b("create_folder", name="旅行", parent_id=parent)["id"]
            key = dict(id=m["id"], revision=1)
            moved = b("update_memo", **key, folder_id=child)
            self.assertEqual(a("list_memos", folder_id=0)["items"], [])
            for q in ("傘", "候補", "出張", "RAIN"):
                self.assertEqual(a("search_memos", query=q, folder_id=child)["items"][0]["id"], m["id"])
            self.assertIn("conflict", a("update_memo", **key, text="旧版", fail=True))
            edited = a("update_memo", id=m["id"], revision=moved["revision"], text="候補B")
            self.assertEqual(edited["context"], m["context"])
            self.assertEqual(edited["urls"], m["urls"])
        with agent(self.path) as c:
            self.assertEqual(c("read_memo", id=m["id"]), edited)
            self.assertEqual(c("list_folders")[-1]["parent_id"], parent)
            self.assertEqual(c("search_memos", query="候補B")["items"][0]["folder_id"], child)

    def test_invalid(self):
        with agent(self.path) as a:
            for args in [dict(title=" "), dict(title="a", urls=["data:image/png;base64,AA"]),
                         dict(title="a", folder_id=999), dict(title="a", image="x")]:
                a("create_memo", fail=True, **args)
            self.assertEqual(a("list_memos")["items"], [])

    def test_page(self):
        with agent(self.path) as a:
            for title in ("A", "B"):
                a("create_memo", title=title)
            page = a("list_memos", limit=1)
            self.assertEqual(page["next_offset"], 1)
            self.assertEqual(a("list_memos", offset=1)["items"][0]["title"], "A")
