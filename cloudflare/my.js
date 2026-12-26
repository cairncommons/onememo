// Opened only through a one-time link from an agent. The browser keeps a pass for this page, never the API key.
const $ = id => document.getElementById(id), store = "onememo-page";
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
// Two-tone drawings: paper, shade, ink. Constant markup only, memo text never goes through innerHTML.
const P = "#fff", S = "rgba(0,0,0,.17)", I = "#161210";
const art = {
  tent: `<path d="M50 14 96 86H4z" fill="${P}"/><path d="M50 14 96 86H50z" fill="${S}"/><path d="M50 46 67 86H33z" fill="${I}"/>`,
  food: `<path d="M62 46 90 6M72 48 98 14" stroke="${I}" stroke-width="5" stroke-linecap="round"/><path d="M8 46h84a42 38 0 0 1-84 0z" fill="${P}"/><path d="M50 46h42a42 38 0 0 1-42 38z" fill="${S}"/><path d="M34 82h32v9H34z" fill="${I}"/>`,
  film: `<path d="M10 38h80v50H10z" fill="${P}"/><path d="M50 38h40v50H50z" fill="${S}"/><g transform="rotate(-9 10 36)"><path d="M10 20h80v15H10z" fill="${I}"/><path d="M22 20h12l-8 15H14zM46 20h12l-8 15H38zM70 20h12l-8 15H62z" fill="${P}"/></g><path d="M42 50v26l22-13z" fill="${I}"/>`,
  book: `<path d="M50 26C38 15 20 14 6 18v62c14-4 32-3 44 8 12-11 30-12 44-8V18c-14-4-32-3-44 8z" fill="${P}"/><path d="M50 26v62c12-11 30-12 44-8V18c-14-4-32-3-44 8z" fill="${S}"/><path d="M50 26v62M17 34c8-1 15 0 22 4M17 48c8-1 15 0 22 4" stroke="${I}" stroke-width="4" stroke-linecap="round" fill="none"/>`,
  pin: `<path d="M50 6a34 34 0 0 1 34 34c0 25-34 54-34 54S16 65 16 40A34 34 0 0 1 50 6z" fill="${P}"/><path d="M50 6a34 34 0 0 1 34 34c0 25-34 54-34 54z" fill="${S}"/><circle cx="50" cy="40" r="13" fill="${I}"/>`,
  bag: `<path d="M34 46V28a16 16 0 0 1 32 0v18" fill="none" stroke="${I}" stroke-width="6" stroke-linecap="round"/><path d="M18 36h64l8 56H10z" fill="${P}"/><path d="M50 36h32l8 56H50z" fill="${S}"/><circle cx="34" cy="48" r="4" fill="${I}"/><circle cx="66" cy="48" r="4" fill="${I}"/>`,
  note: `<path d="M22 8h56v84L50 72 22 92z" fill="${P}"/><path d="M50 8h28v84L50 72z" fill="${S}"/><path d="M34 28h32M34 42h20" stroke="${I}" stroke-width="5" stroke-linecap="round"/>`
};
// Folder names are in the owner's language, so the words cover all of ours.
const kinds = [["tent", /キャンプ|登山|山|アウトドア|釣|旅支度|\bcamp|hik(e|ing)|outdoor|露营|露營|登山|캠핑|등산|acamp|randonn|zelt|wander/i],
  ["food", /食|ごはん|レシピ|飲|グルメ|カフェ|喫茶|\beat|food|recipe|cook|drink|caf[eé]|restaurant|吃|餐|咖啡|먹|음식|요리|맛집|카페|com(er|ida)|recet|receit|cuisin|manger|essen|rezept|koch/i],
  ["film", /映画|見たい|観たい|ドラマ|動画|アニメ|movie|film|watch|\bseries|电影|電影|剧|劇|영화|드라마|pel[ií]cula|regarder/i],
  ["book", /(?<!日)本|読|漫画|マンガ|勉強|book|\bread|manga|书|書|读|讀|책|읽|libro|livro|livre|\bleer|\bler\b|\blire|buch|bücher|lesen/i],
  ["pin", /行|旅|場所|お店|訪|宿|観光|出張|visit|places?\b|\bgo\b|travel|trip|去|地方|여행|장소|가고|곳|viaj|viag|lugar|voyage|lieu|reise|\borte?\b|besuch/i],
  ["bag", /買|欲|ほしい|服|道具|用品|ギフト|\bbuy|shopping|wish|gift|买|購|购|想要|사고|쇼핑|선물|compr|regal|achet|achat|cadeau|kauf|geschenk|presente/i]];
const pic = kind => `<svg viewBox="0 0 100 100" fill="none" aria-hidden="true">${art[kind] || art.note}</svg>`, draw = name => pic(kinds.find(([, test]) => test.test(name))?.[0]);
const out = `<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12 12 2M4 2h8v8"/></svg>`;
const paints = [["#ff5a36", "#1c0702"], ["#2446ff", "#fff"], ["#ffc91f", "#1d1600"], ["#ff8fc4", "#2d0719"], ["#19c48d", "#03241a"], ["#5cc6ff", "#04202e"], ["#c0a5ff", "#190a38"]];
const plain = ["#dcdce2", "#17171a"];
const local = (japanese, other) => LANG === "ja" ? japanese : other, dot = local("・", " · ");
const sites = [[/(^|\.)amazon\./, "Amazon"], [/(^|\.)rakuten\.co\.jp$/, local("楽天", "Rakuten")], [/^goo\.gl$|^maps\./, local("Google マップ", "Google Maps")], [/(^|\.)tabelog\.com$/, local("食べログ", "Tabelog")],
  [/(^|\.)netflix\.com$/, "Netflix"], [/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube"], [/(^|\.)shopping\.yahoo\.co\.jp$/, local("Yahoo!ショッピング", "Yahoo! Shopping")], [/(^|\.)instagram\.com$/, "Instagram"]];
const site = url => {
  const u = new URL(url), host = u.hostname.replace(/^www\./, "");
  return /(^|\.)google\./.test(host) && u.pathname.startsWith("/maps") ? local("Google マップ", "Google Maps") : sites.find(([test]) => test.test(host))?.[1] || host;
};
// The check says what the folder is for.
const verbs = [[/買|欲|ほしい|ギフト|\bbuy|shopping|wish|gift|买|購|购|想要|사고|쇼핑|선물|compr|regal|achet|achat|cadeau|kauf|geschenk|presente/i, T.vbuy],
  [/行|旅|店|場所|宿|観光|visit|places?\b|\bgo\b|travel|trip|restaurant|caf[eé]|去|地方|餐厅|餐廳|여행|장소|가고|곳|맛집|카페|viaj|viag|lugar|voyage|lieu|reise|\borte?\b|besuch/i, T.vgo],
  [/食|飲|ごはん|レシピ|グルメ|\beat|food|recipe|cook|drink|吃|먹|음식|요리|com(er|ida)|recet|receit|cuisin|manger|essen|rezept|koch/i, T.veat],
  [/読|(?<!日)本|漫画|マンガ|book|\bread|manga|书|書|读|讀|책|읽|libro|livro|livre|\bleer|\bler\b|\blire|buch|bücher|lesen/i, T.vread],
  [/映画|見|観|ドラマ|アニメ|動画|movie|film|watch|\bseries|看|电影|電影|剧|劇|영화|드라마|보고|pel[ií]cula|\bver\b|regarder|sehen|assistir/i, T.vsee],
  [/やってみたい|体験|\btry|learn|尝试|嘗試|想做|해 ?보|하고|hacer|probar|essayer|faire|ausprobier|machen|fazer|experimentar/i, T.vtry]];
const verb = name => verbs.find(([test]) => test.test(name))?.[1] || T.vend;
const fill = (s, ...a) => s.replace(/\{(\d)\}/g, (_, i) => a[i]);
const ring = on => `<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13" cy="13" r="10.500"${on ? ' fill="#19c48d" stroke="#19c48d"' : ""}/>${on ? '<path d="M8.500 13.500l3 3 6-6.500" stroke="#03241a"/>' : ""}</svg>`;
const link = (url, cls) => { const a = el("a", cls); a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; };
const ago = iso => {
  const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 864e5);
  const [n, unit] = days < 14 ? [Math.max(days, 0), "day"] : days < 60 ? [Math.floor(days / 7), "week"] : days < 365 ? [Math.floor(days / 30), "month"] : [Math.floor(days / 365), "year"];
  return new Intl.RelativeTimeFormat(LANG, {numeric: "auto"}).format(-n, unit).replace(/(\d) (?=[^\x00-\u02ff])/, "$1");
};
let pass, folder = 0, direct = false, kind = "memo", next = 0, turn = 0, info = new Map(), spots = [], at = 0;
const about = id => info.get(id) || {path: T.unsorted, name: "", paint: plain};
const paint = (e, [c, on]) => { e.style.setProperty("--c", c); e.style.setProperty("--on", on); return e; };
const buttons = m => m.urls.map(u => { const a = link(u); a.title = u; a.append(fill(T.at, site(u))); a.insertAdjacentHTML("beforeend", out); return a; });
const tag = (m, label) => { const t = el("div", "tag"), s = paint(el("span"), about(m.folder_id).paint); s.innerHTML = draw(about(m.folder_id).path); t.append(s); if (label) t.append(label); return t; };
const ask = (path, token, body = {}) => fetch("/onememo/my/" + path, {method: "POST", credentials: "omit", headers: {"Content-Type": "application/json", Authorization: "Bearer " + token}, body: JSON.stringify(body)});

function closed(reason) {
  pass = null; turn++;
  try { localStorage.removeItem(store); } catch {}
  for (const id of ["list", "folders", "go"]) $(id).replaceChildren();
  $("fresh").hidden = true; $("people").hidden = true; $("people").replaceChildren();
  for (const id of ["title", "why", "when", "name", "newkey"]) $(id).textContent = "";
  if (reason) $("reason").textContent = reason;
  $("app").hidden = true; $("closed").hidden = false;
}
function drawFolders(rows) {
  const kids = new Map(), tiles = [];
  rows.forEach(f => kids.set(f.parent_id, [...(kids.get(f.parent_id) || []), f]));
  const root = rows.find(f => f.id === 0);
  info = new Map();
  const walk = (f, path, color) => {
    const spot = tiles.length;
    if (f.id) { info.set(f.id, {path, name: f.name, paint: color}); tiles.push(null); }
    const count = f.memo_count + (kids.get(f.id) || []).reduce((n, k, i) => n + walk(k, f.id ? path + " / " + k.name : k.name, f.id ? color : paints[i % paints.length]), 0);
    if (f.id) tiles[spot] = [f.name, count, f.id, false, color, path];
    return count;
  };
  const all = walk(root, "", null);
  if (root.memo_count && tiles.length) tiles.push([T.unsorted, root.memo_count, 0, true, plain, ""]);
  const every = [[T.all, all, 0, false, ["var(--ink)", "var(--bg)"], ""], ...tiles.filter(([, count, id]) => count || id && id === folder)];
  $("folders").replaceChildren(...every.map(([name, count, id, only, color, path], i) => {
    const b = paint(el("button"), color);
    if (i) b.innerHTML = draw(path);
    b.append(el("b", "", name), el("i", "", String(count)));
    b.setAttribute("aria-label", fill(T.count, path || name, count)); b.setAttribute("aria-pressed", id === folder && only === direct);
    b.onclick = () => { folder = id; direct = only; load(); $("shelf").scrollIntoView(); };
    return b;
  }));
}
function recall(move) {
  const m = spots[at], box = $("recall");
  $("again").hidden = spots.length < 2;
  paint(box, m ? about(m.folder_id).paint : paints[0]);
  $("art").innerHTML = draw(m ? about(m.folder_id).path : "");
  $("when").textContent = m ? `${fill(T.from, ago(m.created_at))}${dot}${about(m.folder_id).path}` : "";
  $("did").hidden = !m;
  if (m) { $("did").innerHTML = ring(false); $("did").append(verb(about(m.folder_id).path)); $("did").onclick = () => mark(m, "done"); }
  $("title").textContent = m ? m.title : T.first;
  $("title").className = m && m.title.length > 22 ? "long" : "";
  $("why").textContent = m ? m.context || m.text : T.first2;
  $("go").replaceChildren(...(m ? buttons(m) : []));
  if (move) { box.classList.remove("swap"); void box.offsetWidth; box.classList.add("swap"); }
}
function card(m) {
  const c = el("article", "card");
  c.append(tag(m, about(m.folder_id).path), el("h3", "", m.title));
  if (m.context) c.append(el("p", "why", m.context));
  if (m.text) c.append(el("p", "", m.text));
  if (m.urls.length) { const box = el("div", "links"); box.append(...buttons(m)); c.append(box); }
  const open = m.state === "open", done = m.state === "done", word = verb(about(m.folder_id).path), box = el("div", "do"), first = el("button"), last = el("button");
  if (done) c.classList.add("done");
  first.type = last.type = "button";
  if (m.state === "unwanted") {
    first.textContent = T.restore; first.onclick = () => mark(m, "open", c);
    last.textContent = T.erase;
    last.onclick = () => { if (last.className) return erase(m, c); last.className = "sure"; last.textContent = T.erasesure; };
    last.onblur = () => { last.className = ""; last.textContent = T.erase; };
  } else {
    first.innerHTML = ring(done); first.append(word); first.setAttribute("aria-pressed", done); first.onclick = () => mark(m, open ? "done" : "open", c);
    last.textContent = T.remove; last.onclick = () => mark(m, "unwanted", c);
  }
  box.append(first, last); c.append(box);
  const t = el("time", "", done ? fill(T.on, ago(m.state_at), word) : fill(T.from, ago(m.created_at))); t.dateTime = m.created_at; t.title = new Date(m.created_at).toLocaleDateString(LANG); c.append(t);
  return c;
}
const rows = m => m.urls.map(u => {
  const a = link(u, "card"), d = el("div");
  d.append(el("h3", "", m.title), el("p", "", site(u) + dot + about(m.folder_id).path));
  a.append(tag(m), d); a.insertAdjacentHTML("beforeend", out); return a;
});
let away;
function toast(text, undo) {
  clearTimeout(away);
  $("toast").hidden = false; $("toast").firstChild.textContent = text;
  const b = $("toast").lastChild; b.hidden = !undo; b.onclick = () => { $("toast").hidden = true; undo?.(); };
  $("toast").style.paddingRight = undo ? "" : "22px"; $("toast").style.minHeight = "52px";
  away = setTimeout(() => $("toast").hidden = true, 7000);
}
async function send(path, body) {
  let r;
  try { r = await ask(path, pass, body); } catch {}
  if (r?.status === 401) closed(T.reopen);
  else if (!r?.ok) toast(T.fail);
  return r?.ok ? r : null;
}
const gone = c => { if (!c?.isConnected) return; c.remove(); if (next) next--; if (!$("list").childElementCount) load(); };
async function mark(m, state, c) {
  const before = m.state, r = await send("mark", {id: m.id, state});
  if (!r) return;
  drawFolders((await r.json()).folders);
  m.state = state;
  const i = spots.findIndex(s => s.id === m.id);
  if (i >= 0 && state !== "open") { spots.splice(i, 1); if (i < at) at--; at = spots.length ? at % spots.length : 0; recall(true); }
  if (c) gone(c); else load();
  toast(state === "done" ? fill(T.marked, m.title.slice(0, 14) + (m.title.length > 14 ? "…" : ""), verb(about(m.folder_id).path)) : state === "open" ? T.back : T.removed,
    async () => { if (await send("mark", {id: m.id, state: before})) { if (before === "open" && !spots.some(s => s.id === m.id)) { spots.splice(at, 0, {...m, state: before}); recall(true); } load(); } });
}
async function erase(m, c) { if (await send("delete", {id: m.id})) { gone(c); toast(T.erased); } }
async function load({more = false, first = false, memo_id = 0} = {}) {
  const mine = ++turn, query = $("query").value.trim();
  if (!more) next = 0;
  let r, d;
  try {
    r = await ask("data", pass, {folder_id: folder, direct, links: kind === "link", state: ["done", "unwanted"].includes(kind) ? kind : "open", query, offset: next, spots: first, memo_id});
    if (r.ok) d = await r.json();
  } catch {}
  if (mine !== turn) return;
  if (r?.status === 401) return closed(T.reopen);
  $("closed").hidden = true; $("app").hidden = false;
  document.body.classList.toggle("searching", !!query);
  document.querySelectorAll("#kinds button").forEach(b => b.setAttribute("aria-pressed", b.dataset.kind === kind));
  if (!d) { $("note").textContent = T.eload; return; }
  drawFolders(d.folders);
  document.querySelector(".own").hidden = !d.guest;
  if (d.apps) $("apps").replaceChildren(...d.apps.map(app => {
    const b = el("button", "", fill(T.unlink, app.name));
    twice(b, fill(T.unlinksure, app.name), async () => { if (await send("unlink", {id: app.id})) { b.remove(); toast(fill(T.unlinked, app.name)); } });
    return b;
  }));
  if (first && !d.guest) people();
  if (d.spots) { spots = d.spots; at = 0; recall(); }
  $("name").textContent = query ? fill(T.quote, query) : direct ? T.unsorted : folder ? about(folder).path : T.all;
  if (!more) $("list").replaceChildren();
  $("list").append(...d.memos.flatMap(m => kind === "link" ? rows(m) : [card(m)]));
  next = d.next_offset; $("more").hidden = next === null;
  $("note").textContent = $("list").childElementCount ? "" : query ? T.nofound : kind === "link" ? T.nolinks : kind === "done" ? T.nodone : kind === "unwanted" ? T.nounwanted : T.none;
}
// Only the owner of this site gets an answer here. Numbers and dates, never what is in a memo.
const agents = {claude: "Claude Duet", chatgpt: "dots", muse: "Muse", grok: "Grok Bot", unknown: local("不明", "Unknown")};
const sorts = {pin: [local("行きたい場所", "Places"), 5], bag: [local("買いたいもの", "To buy"), 0], book: [local("本", "Books"), 2], film: [local("映画・動画", "Films"), 6], food: [local("食べもの", "Food"), 3], tent: [local("アウトドア", "Outdoors"), 4]};
const sort = kind => sorts[kind]?.[0] || local("その他", "Other"), agent = id => agents[id] || id;
const land = code => { try { return code === "T1" ? "Tor" : code ? new Intl.DisplayNames(LANG, {type: "region"}).of(code) : agents.unknown; } catch { return code; } };
const badge = (kind, label) => { const t = el("div", "tag"), s = paint(el("span"), sorts[kind] ? paints[sorts[kind][1]] : plain); s.innerHTML = pic(kind); t.append(s, label); return t; };
async function people() {
  let d;
  try { const r = await ask("people", pass); if (r.ok) d = await r.json(); } catch {}
  const box = $("people"); box.hidden = !d;
  if (!d) return;
  const sums = el("div", "grid"), list = el("div", "grid");
  for (const [name, rows, label] of [[local("国", "Countries"), d.countries, land], [local("使っている AI", "AI apps"), d.agents, agent], [local("メモの種類", "Kinds of memos"), d.kinds, sort]]) {
    if (!rows.length) continue;
    const c = el("div", "card"), dl = el("dl");
    rows.forEach(x => { const row = el("div"); row.append(el("dt", "", label(x.name)), el("dd", "", String(x.n))); dl.append(row); });
    c.append(el("h3", "", name), dl); sums.append(c);
  }
  list.append(...d.list.map(u => {
    const c = el("article", "card"), h = el("h3", "", land(u.country)), tags = el("div", "sorts");
    h.append(el("small", "", "ID " + u.id));
    tags.append(...Object.entries(u.counts).sort((a, b) => b[1] - a[1]).map(([kind, n]) => badge(kind, `${sort(kind)} ${n}`)));
    c.append(h, el("p", "why", u.agents.map(agent).join(local("、", ", ")) || local("まだ AI をつないでいません", "No AI connected yet")), tags,
      el("time", "", u.last_day ? local("最後に使った日 ", "Last used ") + u.last_day : local("登録 ", "Joined ") + new Date(u.created_at).toLocaleDateString(LANG)));
    return c;
  }));
  box.replaceChildren(el("h2", "", local(`利用者 ${d.people}人`, `People: ${d.people}`)), ...(d.people ? [] : [el("p", "", local("あなた以外の利用者は、まだいません。", "Nobody but you yet."))]), sums, list);
}
async function start() {
  const ticket = /^#([0-9a-f]{64})$/.exec(location.hash)?.[1];
  if (location.hash) history.replaceState(null, "", location.pathname);
  let memo_id = 0, late = false;
  try { localStorage.removeItem("onememo-key"); pass = localStorage.getItem(store); } catch {}
  if (ticket) {
    try {
      const r = await ask("open", ticket);
      if (r.ok) {
        const d = await r.json();
        pass = d.pass; memo_id = d.memo_id || 0; folder = d.folder_id || 0; direct = false;
        try { localStorage.setItem(store, pass); } catch {}
      } else late = true;
    } catch { late = true; }
  }
  if (!pass) return closed(late ? T.used : "");
  await load({first: true, memo_id});
  if (folder && !$("app").hidden) $("shelf").scrollIntoView();
}
let timer;
$("query").oninput = () => { clearTimeout(timer); timer = setTimeout(() => { if ($("query").value.trim()) { folder = 0; direct = false; } load(); }, 250); };
$("again").onclick = () => { at = (at + 1) % spots.length; recall(true); };
$("more").onclick = () => load({more: true});
$("leave").onclick = () => { ask("close", pass).catch(() => {}); closed(T.bye); };
// Two presses for anything that cannot be undone.
const twice = (b, ask, act) => { const label = b.textContent; b.onclick = () => { if (b.className) { b.className = ""; b.textContent = label; act(); } else { b.className = "sure"; b.textContent = ask; } }; b.onblur = () => { b.className = ""; b.textContent = label; }; };
twice($("rekey"), T.rekeysure, async () => {
  const r = await send("key", {});
  if (!r) return;
  $("newkey").textContent = (await r.json()).key; $("fresh").hidden = false; $("fresh").scrollIntoView();
});
twice($("wipe"), T.wipesure, async () => { if (await send("leave", {})) closed(T.wiped); });
$("copykey").onclick = async () => {
  try { await navigator.clipboard.writeText($("newkey").textContent); toast(T.okcopy); } catch { getSelection().selectAllChildren($("newkey")); }
};
$("copy").onclick = async () => {
  try { await navigator.clipboard.writeText($("say").textContent); $("copy").textContent = T.okcopy; }
  catch { getSelection().selectAllChildren($("say")); }
};
document.querySelectorAll("#kinds button").forEach(b => b.onclick = () => { kind = b.dataset.kind; load(); });
$("closed").insertAdjacentHTML("afterbegin", draw(""));
addEventListener("hashchange", start);
start();
