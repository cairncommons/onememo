const $ = id => document.getElementById(id), fill = (s, x) => s.replace("{0}", () => x);
const ai = document.body.dataset.ai, asked = location.search.slice(1);
const post = (path, token, body) => fetch("/onememo/" + path, {method: "POST", credentials: "omit", headers: {"Content-Type": "application/json", ...(token ? {Authorization: "Bearer " + token} : {})}, body: JSON.stringify(body)}).catch(() => null);
const say = text => { $("say").textContent = text; if (text) $("say").scrollIntoView({block: "center"}); };
const lock = on => document.querySelectorAll("main button").forEach(b => b.disabled = on || b.id === "use" && !typed());
// The whole message for Muse may be pasted: only the key in it is used.
const typed = () => /om_[0-9a-f]{64}(?![0-9a-f])/i.exec($("key").value)?.[0].toLowerCase();
let pass = null;
async function connect(token, wrong, extra = {}) {
  lock(true); say("");
  const r = await post("authorize", token, {query: asked, ...extra});
  if (r?.ok) { say(fill(T.lgoing, ai)); location.replace((await r.json()).url); return; }
  lock(false);
  if (r?.status === 401) wrong(); else say(r?.status === 429 ? T.e429 : T.fail);
}
function choose() { $("known").hidden = true; $("have").hidden = $("new").hidden = false; }
$("go").onclick = () => connect(pass, () => { choose(); say(T.fail); });
$("other").onclick = choose;
$("key").oninput = () => { $("use").disabled = !typed(); say($("key").value.length > 66 && !typed() ? T.lbadkey : ""); };
$("key").onkeydown = e => { if (e.key === "Enter" && typed()) $("use").click(); };
$("use").onclick = () => connect(typed(), () => say(T.lbadkey));
$("make").onclick = async () => {
  lock(true); say("");
  let r = null;
  try { r = await fetch("/onememo/issue", {method: "POST", credentials: "omit"}); } catch {}
  const key = r?.ok ? (await r.json()).key : null;
  lock(false);
  if (!key) return say(r?.status === 429 ? T.e429 : r?.status === 503 ? T.e503 : T.eissue);
  $("fresh").textContent = key; $("made").hidden = false; $("make").hidden = $("have").hidden = true;
  $("start").onclick = () => connect(key, () => say(T.fail));
};
$("copy").onclick = async () => { try { await navigator.clipboard.writeText($("fresh").textContent); $("copy").textContent = T.okcopy; } catch { getSelection().selectAllChildren($("fresh")); } };
$("cancel").onclick = () => connect(null, () => say(T.fail), {deny: true});
document.querySelectorAll(".langs a").forEach(a => { const q = new URLSearchParams(asked); q.set("lang", a.hreflang); a.href = "?" + q; });
(async () => {
  if (document.body.dataset.mode !== "ask") { $("bad").hidden = false; return; }
  $("hello").hidden = $("ways").hidden = false;
  // My Page, if it was opened in this browser, already knows whose notes these are.
  try { pass = localStorage.getItem("onememo-page"); } catch {}
  const r = pass && await post("my/data", pass, {});
  if (!r?.ok) return choose();
  $("mine").textContent = fill(T.lknown, (await r.json()).folders.reduce((n, f) => n + f.memo_count, 0));
  $("known").hidden = false;
})();
