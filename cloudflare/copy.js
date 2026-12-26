const $ = id => document.getElementById(id), fill = (s, x) => s.replace("{0}", () => x);
const blank = $("rule").textContent;
function say(text) { $("status").textContent = text; clearTimeout(say.timer); say.timer = setTimeout(() => $("status").textContent = "", 5000); }
for (const button of document.querySelectorAll("button[data-copy]")) {
  button.onclick = async () => {
    const source = $(button.dataset.copy);
    try {
      await navigator.clipboard.writeText(source.textContent);
      say(fill(T.copied, button.dataset.name));
    } catch {
      getSelection().selectAllChildren(source);
      say(fill(T.selected, button.dataset.name));
    }
  };
}
const use = key => { document.querySelectorAll(".mykey").forEach(e => { e.textContent = key ? (e.dataset.before || "") + key : T.fkey; e.classList.toggle("has", !!key); e.nextElementSibling.hidden = !key; });
  $("rule").textContent = key ? blank.replace(T.token + T.blank, () => T.token + key) : blank; $("send").disabled = !key; };
// A key someone already has only goes into the message on this page. It is not sent or kept.
$("have").onclick = () => { $("have").hidden = true; $("mine").hidden = false; $("typed").focus(); };
$("typed").oninput = () => {
  const key = /om_[0-9a-f]{64}(?![0-9a-f])/i.exec($("typed").value)?.[0].toLowerCase();
  use(key); say(!key && $("typed").value.length > 66 ? T.lbadkey : "");
};
$("issue").onclick = async () => {
  $("issue").disabled = true; $("issue").textContent = T.issuing;
  let r;
  try { r = await fetch("/onememo/issue", {method: "POST", credentials: "omit"}); } catch {}
  const key = r?.ok ? (await r.json()).key : null;
  $("issue").disabled = false;
  if (key) {
    $("key").textContent = key; use(key);
    $("done").hidden = false; $("own").hidden = true;
    $("made").textContent = T.made;
    // The key is shown once, so nothing here can replace it. Another one needs a new visit.
    $("issue").hidden = true; document.querySelector('[data-copy="key"]').focus();
  } else {
    $("issue").textContent = T.issue;
    $("made").textContent = r?.status === 429 ? T.e429 : r?.status === 503 ? T.e503 : T.eissue;
  }
};
function pick(ai) {
  document.querySelectorAll(".pick button").forEach(b => b.setAttribute("aria-pressed", b.dataset.ai === ai));
  document.querySelectorAll("[data-for]").forEach(e => e.hidden = !e.dataset.for.split(" ").includes(ai));
}
document.querySelectorAll(".pick button").forEach(b => b.onclick = () => pick(b.dataset.ai));
const linked = {"#duet": "duet", "#claude": "duet", "#dots": "dots", "#chatgpt": "dots", "#grok": "grok"}[location.hash];
if (linked) { pick(linked); $("link").scrollIntoView(); }
// Nothing of the film is loaded before it is asked for.
const movie = $("movie"), start = () => { $("play").hidden = true; movie.controls = true; movie.play().catch(() => {}); };
$("play").onclick = () => { start(); movie.focus(); };
movie.onclick = () => { if (!movie.controls) start(); };
movie.onended = () => { movie.controls = false; movie.load(); $("play").hidden = false; };
