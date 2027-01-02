// Rytm: mood (Nawyki → Nastrój, 31.12.2026). A big palette of 144 named feelings on a map (across: unpleasant → pleasant, up: more
// energy, like the circumplex model of Russell); a few can be joined in one entry. After saving there is a comment for this very mix:
// what the mix may mean (a text for every pair of the 18 families of feelings) + a tip + a question, from moodtexts.js.
// The comments are general psychology (naming feelings, savouring, reappraisal, self-compassion…), never a diagnosis. For very heavy feelings,
// or many hard days in a row, the helpline 116 111 is shown. Everything stays on this device.
// Saved part "mood": {v:1, items:[{id, date, time, f:[names of feelings], note, tip:[family, i], q:[family, i]}]}
(function (g) {
  "use strict";
  const X = g.RytmMoodTexts || (typeof require === "function" ? require("./moodtexts.js") : null);
  const DAY = /^\d{4}-\d{2}-\d{2}$/, HM = /^([01]\d|2[0-3]):[0-5]\d$/, MAX = 6, NOTE_MAX = 300;
  const FAMS = Object.keys(X.fam), QS = ["R", "Y", "B", "G"], HEAVY = ["rozpacz", "beznadzieja", "pustka"];
  const pad = n => String(n).padStart(2, "0");
  const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseDay = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d, 12); };
  const addDays = (k, n) => { const d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d); };

  /* ================= core (no DOM) ================= */
  // name -> {name, q, fam, def, x, y}: x −1…1 (unpleasant → pleasant), y −1…1 (little → much energy)
  const F = {};
  for (const q of QS) X.feel[q].forEach(([name, fam, def], i) => {
    const c = i % 6, r = Math.floor(i / 6), right = q === "Y" || q === "G", top = q === "Y" || q === "R";
    F[name] = { name, q, fam, def, c: c + (right ? 6 : 0), r: r + (top ? 0 : 6), x: right ? (c + 0.5) / 6 : -(1 - (c + 0.5) / 6), y: top ? 1 - (r + 0.5) / 6 : -(r + 0.5) / 6 };
  });
  const okRef = (r, what) => Array.isArray(r) && X.fam[r[0]] && Number.isInteger(r[1]) && r[1] >= 0 && r[1] < X.fam[r[0]][what].length;
  function normalize(o) {
    const seen = new Set();
    const items = (o && Array.isArray(o.items) ? o.items : []).filter(e => e && typeof e.id === "string" && DAY.test(e.date || "") && Array.isArray(e.f)).map(e => {
      const f = [...new Set(e.f.filter(n => F[n]))].slice(0, MAX); if (!f.length) return null;
      let id = e.id, i = 2; while (seen.has(id)) id = e.id + "-" + i++;   // two entries with one id: both stay
      seen.add(id);
      const out = { id, date: e.date, time: HM.test(e.time || "") ? e.time : "12:00", f, note: typeof e.note === "string" ? e.note.slice(0, NOTE_MAX) : "" };
      if (okRef(e.tip, "t")) out.tip = [e.tip[0], e.tip[1]];
      if (okRef(e.q, "q")) out.q = [e.q[0], e.q[1]];
      return out;
    }).filter(Boolean).sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : a.date + a.time > b.date + b.time ? 1 : 0));
    return { v: 1, items };
  }
  const famsOf = f => [...new Set(f.map(n => F[n].fam))];
  const pairKey = (a, b) => (FAMS.indexOf(a) < FAMS.indexOf(b) ? `${a}-${b}` : `${b}-${a}`);
  const mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const valence = f => mean(f.map(n => F[n].x));
  const NEG = new Set(["zlo", "lek", "str", "wst", "zaz", "smu", "sam", "zme", "nud", "bez", "zag"]);
  // the main colour of a mix: the quarter of its middle point
  function quarter(f) { const x = valence(f), y = mean(f.map(n => F[n].y)); return y >= 0 ? (x >= 0 ? "Y" : "R") : (x >= 0 ? "G" : "B"); }
  // chooses the tip and the question for a new entry: hard feelings first, not the ones shown lately
  function choose(f, items, rnd = Math.random) {
    const fams = famsOf(f), hard = fams.filter(x => NEG.has(x)), src = hard.length ? hard : fams, last = items.slice(-10);
    const pick = (what, list, used) => {
      const all = list.flatMap(a => X.fam[a][what].map((_, i) => [a, i])), free = all.filter(r => !used.includes(r.join())), from = free.length ? free : all;
      return from[Math.min(from.length - 1, Math.floor(rnd() * from.length))];
    };
    return { tip: pick("t", src, last.map(e => (e.tip || []).join())), q: pick("q", fams, last.map(e => (e.q || []).join())) };
  }
  // what is shown for an entry: {main:[texts], tip, q}
  function comment(e) {
    const fams = famsOf(e.f), main = [];
    if (fams.length === 1) main.push(X.fam[fams[0]].s);
    else {
      main.push(X.pair[pairKey(fams[0], fams[1])]);
      // three and more kinds of feelings: also the pair that joins the most distant one
      if (fams.length > 2) main.push(X.pair[pairKey(fams[fams.length - 1], fams[0])]);
    }
    const tip = okRef(e.tip, "t") ? e.tip : [fams[0], 0], q = okRef(e.q, "q") ? e.q : [fams[0], 0];
    return { main, tip: X.fam[tip[0]].t[tip[1]], q: X.fam[q[0]].q[q[1]] };
  }
  // how many different comments two kinds of feelings (or one) can give: text × tip × question
  function countComments() {
    let n = 0;
    const tq = fams => { const hard = fams.filter(x => NEG.has(x)), t = (hard.length ? hard : fams).reduce((a, x) => a + X.fam[x].t.length, 0); return t * fams.reduce((a, x) => a + X.fam[x].q.length, 0); };
    FAMS.forEach((a, i) => { n += tq([a]); for (const b of FAMS.slice(i + 1)) n += tq([a, b]); });
    return n;
  }
  // the pleasantness of each day (the mean of its entries): {day: −1…1}
  function byDay(items) {
    const o = {}; for (const e of items) (o[e.date] = o[e.date] || []).push(valence(e.f));
    return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, mean(v)]));
  }
  // show the helpline: a very heavy feeling in this entry, or at least 4 hard days (mean ≤ −0,4) among the days written down in the last 7
  function needsCare(e, items) {
    if (e.f.some(n => HEAVY.includes(n))) return true;
    const from = addDays(e.date, -6), d = byDay(items.filter(x => x.date >= from && x.date <= e.date));
    return Object.values(d).filter(v => v <= -0.4).length >= 4;
  }
  function stats(items, from, to) {
    const list = items.filter(e => e.date >= from && e.date <= to), cnt = {}, share = { Y: 0, G: 0, R: 0, B: 0 };
    for (const e of list) { share[quarter(e.f)]++; for (const n of e.f) cnt[n] = (cnt[n] || 0) + 1; }
    const top = Object.entries(cnt).map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n || (a.name < b.name ? -1 : 1));
    return { n: list.length, days: new Set(list.map(e => e.date)).size, top, kinds: top.length, share };
  }
  const core = { F, FAMS, MAX, HEAVY, normalize, famsOf, pairKey, valence, quarter, choose, comment, countComments, byDay, needsCare, stats, addDays };
  if (typeof module !== "undefined" && module.exports) module.exports = core;
  const doc = g.document;
  if (!doc) { g.RytmMood = core; return; }

  /* ================= view ================= */
  const say = () => (g.Rytm && g.Rytm.notify) || { info() {}, error() {} };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = id => doc.getElementById(id);
  const QN = { Y: "dużo energii, przyjemnie", G: "spokojnie i przyjemnie", R: "dużo energii, trudno", B: "mało energii, trudno" };
  const fmtDay = new Intl.DateTimeFormat("pl-PL", { weekday: "long", day: "numeric", month: "long" }), fmtShort = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "short" });
  let P = null, S = normalize(null), now = () => new Date(), shown = 5;
  const today = () => dayKey(now());
  const exportState = () => JSON.parse(JSON.stringify(S));
  const canWrite = () => !!(P && P.save && (!P.writable || P.writable()));
  function attach(p) { P = p || null; S = normalize(P && P.load ? P.load() : null); closePal(); }
  const changed = () => { if (P && P.onChange) P.onChange(); };
  function save(next, okText, undoTo) {
    if (!canWrite()) return false;
    const prev = S; S = normalize(next); let res;
    try { res = { ok: true, saved: P.save(exportState()) }; }
    catch (e) { S = prev; say().error("Nie udało się zapisać nastroju", [String(e && e.message || e)]); changed(); return false; }
    changed();
    if (okText && P.whenSaved) P.whenSaved(res, () => say().info(okText, undoTo ? { action: { label: "Cofnij", fn: () => save(undoTo, "Cofnięto.") } } : undefined));
    return true;
  }
  const chip = n => `<span class="md-chip q${F[n].q}">${esc(n)}</span>`;

  /* ---------- the palette: a map to move around, over the whole screen ---------- */
  let sel = [], palDay = null, palTime = null, lastTap = null;      // palTime: only for a past day (today = now)
  const PAST_TIME = "20:00";
  // for which day the mood is written: today, yesterday or any earlier one with an hour
  function when() {
    const T = today(), past = palDay !== T, h = $("mdTitle"), el = $("mdWhen"); if (!el) return;
    h.textContent = past ? "Jakie uczucia były tego dnia?" : "Co teraz czujesz?";
    el.innerHTML = `${[[T, "Dziś"], [addDays(T, -1), "Wczoraj"]].map(([k, l]) => `<button type="button" class="chip" data-mdact="day" data-k="${k}" aria-pressed="${palDay === k}">${l}</button>`).join("")}
      <input type="date" id="mdDate" value="${palDay}" max="${T}" aria-label="Dzień nastroju">${past ? `<input type="time" id="mdTime" value="${palTime}" aria-label="Godzina nastroju">` : ""}`;
  }
  function onWhen(e) {
    const v = e.target.value;
    if (e.target.id === "mdDate") { if (DAY.test(v) && v <= today()) palDay = v; else if (v) say().info("Wybierz dzień nie późniejszy niż dziś."); when(); }
    if (e.target.id === "mdTime") { if (HM.test(v)) palTime = v; else when(); }
  }
  function open(day) {
    if (!canWrite()) return;
    sel = []; lastTap = null; palDay = day && day <= today() ? day : today(); palTime = PAST_TIME;
    let el = $("moodPal");
    if (!el) { el = doc.createElement("div"); el.id = "moodPal"; doc.body.appendChild(el); el.addEventListener("click", onPal); el.addEventListener("input", e => { if (e.target.id === "mdFind") find(e.target.value); }); el.addEventListener("change", onWhen); }
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Paleta uczuć");
    const cells = Object.values(F).sort((a, b) => a.r - b.r || a.c - b.c).map(x => `<button type="button" class="md-b q${x.q}" data-md="${esc(x.name)}" aria-pressed="false" style="grid-column:${x.c + 1};grid-row:${x.r + 1}"><span>${esc(x.name)}</span></button>`).join("");
    el.innerHTML = `<div class="md-top"><div class="md-head"><button type="button" class="btn link" data-mdact="close">Anuluj</button><h2 id="mdTitle"></h2></div>
        <div class="md-when" id="mdWhen" role="group" aria-label="Którego dnia"></div>
        <input type="search" id="mdFind" placeholder="Szukaj uczucia…" aria-label="Szukaj uczucia" autocomplete="off">
        <div class="md-jump">${QS.map(q => `<button type="button" class="md-j q${q}" data-mdact="jump" data-q="${q}">${QN[q]}</button>`).join("")}</div></div>
      <div class="md-map" id="mdMap" tabindex="0" aria-label="Mapa uczuć: w prawo przyjemniej, w górę więcej energii"><div class="md-grid">${cells}</div></div>
      <div class="md-foot" id="mdFoot"></div>`;
    el.hidden = false; doc.body.classList.add("md-open");
    when(); foot(); const m = $("mdMap"); m.scrollLeft = (m.scrollWidth - m.clientWidth) / 2; m.scrollTop = (m.scrollHeight - m.clientHeight) / 2;
  }
  function closePal() { const el = $("moodPal"); if (el) { el.hidden = true; el.innerHTML = ""; } if (doc.body) doc.body.classList.remove("md-open"); }
  function foot() {
    const el = $("mdFoot"); if (!el) return;
    const note = $("mdNote") ? $("mdNote").value : "";
    el.innerHTML = `${lastTap ? `<p class="md-def"><b>${esc(lastTap)}</b>: <span>${esc(F[lastTap].def)}</span></p>` : `<p class="md-def meta">Przesuwaj mapę i stuknij uczucia. Możesz połączyć do ${MAX}.</p>`}
      ${sel.length ? `<div class="md-sel">${sel.map(n => `<button type="button" class="md-chip q${F[n].q}" data-md="${esc(n)}"><span>${esc(n)}</span><i aria-hidden="true">×</i></button>`).join("")}</div>
        <input type="text" id="mdNote" maxlength="${NOTE_MAX}" value="${esc(note)}" placeholder="Co się wydarzyło? (nie musisz)" aria-label="Notatka do nastroju" autocomplete="off">` : ""}
      <button type="button" class="btn primary md-save" data-mdact="save" ${sel.length ? "" : "disabled"}>Zapisz nastrój</button>`;
  }
  const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l");
  const label = n => (g.RytmI18n && g.RytmI18n.lang === "en" && g.RytmI18nEN && g.RytmI18nEN[n]) || n;
  const centre = b => { const m = $("mdMap"); if (b && m) { m.scrollLeft = b.offsetLeft - (m.clientWidth - b.offsetWidth) / 2; m.scrollTop = b.offsetTop - (m.clientHeight - b.offsetHeight) / 2; } };
  function find(txt) {
    const t = norm(txt.trim()); let first = null;
    $("moodPal").querySelectorAll(".md-b").forEach(b => { const hit = !t || norm(b.dataset.md).includes(t) || norm(label(b.dataset.md)).includes(t); b.classList.toggle("dim", !hit); if (t && hit && (!first || norm(label(b.dataset.md)).startsWith(t) && !norm(label(first.dataset.md)).startsWith(t))) first = b; });
    if (first) centre(first);
  }
  function onPal(e) {
    const b = e.target.closest("[data-md],[data-mdact]"); if (!b) return;
    if (b.dataset.md) {
      const n = b.dataset.md, i = sel.indexOf(n);
      if (i >= 0) { sel.splice(i, 1); lastTap = sel[sel.length - 1] || null; }
      else if (sel.length >= MAX) { say().info(`Najwyżej ${MAX} uczuć naraz.`); return; }
      else { sel.push(n); lastTap = n; }
      $("moodPal").querySelectorAll(".md-b").forEach(x => x.setAttribute("aria-pressed", String(sel.includes(x.dataset.md))));
      foot(); return;
    }
    const a = b.dataset.mdact;
    if (a === "close") closePal();
    else if (a === "day") { palDay = b.dataset.k; when(); }
    else if (a === "jump") { const q = b.dataset.q; centre([...$("moodPal").querySelectorAll(".md-b")].find(x => { const f = F[x.dataset.md]; return f.q === q && f.c % 6 === (f.c < 6 ? 3 : 2) && f.r % 6 === 2; })); }
    else if (a === "save" && sel.length) {
      const d = now(), prev = exportState(), next = exportState();
      const e2 = Object.assign({ id: "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), date: palDay, time: palDay === today() ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : palTime, f: sel.slice(), note: $("mdNote") ? $("mdNote").value.trim() : "" }, choose(sel, S.items));
      next.items.push(e2);
      if (save(next, "Zapisano nastrój.", prev)) {
        // an older day is further down the list: unfold it that far, so the comment can be seen
        shown = Math.max(shown, S.items.length - S.items.findIndex(x => x.id === e2.id));
        closePal(); if (P.saved) P.saved(e2);
      }
    }
  }

  /* ---------- what the Nawyki screen shows ---------- */
  function entryHtml(e, full) {
    const c = comment(e), care = needsCare(e, S.items);
    return `<article class="md-entry q${quarter(e.f)}"><div class="row"><span class="meta">${full ? `<span>${esc(fmtDay.format(parseDay(e.date)))}</span> ` : ""}<span>${esc(e.time)}</span></span><button type="button" class="icon-btn" data-mood="del" data-id="${esc(e.id)}" aria-label="Usuń wpis nastroju" ${canWrite() ? "" : "disabled"}>×</button></div>
      <div class="md-sel">${e.f.map(chip).join("")}</div>${e.note ? `<p class="md-note" translate="no">${esc(e.note)}</p>` : ""}
      ${c.main.map(t => `<p class="md-main">${esc(t)}</p>`).join("")}
      <p class="md-tip"><b>Spróbuj:</b> <span>${esc(c.tip)}</span></p><p class="md-q"><b>Pytanie do ciebie:</b> <span>${esc(c.q)}</span></p>
      ${care ? `<div class="md-care"><p>To brzmi jak ciężki czas. Powiedz dziś o tym komuś, komu ufasz. Nie musisz mieć gotowych słów.</p><p><a href="tel:116111">116 111</a> <span>telefon zaufania dla dzieci i młodzieży, bezpłatny, całą dobę</span></p><p><a href="tel:112">112</a> <span>gdy ty albo ktoś inny jest w niebezpieczeństwie</span></p></div>` : ""}</article>`;
  }
  // the card on the day view
  function dayCard(k) {
    const list = S.items.filter(e => e.date === k), dis = canWrite() ? "" : "disabled";
    return `<section class="md-day"><div class="row"><strong>Nastrój</strong><button type="button" class="btn${list.length ? "" : " primary"}" data-mood="open" data-k="${k}" ${dis}>${list.length ? "+ Dodaj kolejny" : "Wybierz z palety"}</button></div>
      ${list.length ? list.map(e => `<button type="button" class="md-line" data-mood="tab"><span class="meta">${esc(e.time)}</span>${e.f.map(chip).join("")}</button>`).join("") : `<p class="meta">Zaznacz, co czujesz, i zobacz komentarz do tej mieszanki.</p>`}</section>`;
  }
  function view() {
    const T = today(), y0 = T.slice(0, 4) + "-01-01", st = stats(S.items, y0, T), list = S.items.slice().reverse(), dis = canWrite() ? "" : "disabled";
    const start = addDays(T, -((parseDay(T).getDay() + 6) % 7) - 77), on = {}; for (const e of S.items) (on[e.date] = on[e.date] || []).push(...e.f);
    let cells = ""; for (let i = 0; i < 84; i++) { const k = addDays(start, i); cells += `<i class="${k > T ? "fut" : on[k] ? "q" + quarter(on[k]) : "none"}" style="grid-column:${Math.floor(i / 7) + 1};grid-row:${i % 7 + 1}" title="${esc(fmtShort.format(parseDay(k)))}"></i>`; }
    return `<section class="panel md-start"><h2>Jak się czujesz?</h2><p class="meta">Nazwanie uczuć pomaga je zrozumieć i trochę osłabia te trudne. Możesz wpisać nastrój kilka razy dziennie.</p><button type="button" class="btn primary" data-mood="open" data-k="${T}" ${dis}>Otwórz paletę uczuć</button> <button type="button" class="btn" data-mood="open" data-k="${addDays(T, -1)}" ${dis}>Uzupełnij wcześniejszy dzień</button></section>
      ${list.length ? `<section class="md-list">${list.slice(0, shown).map(e => entryHtml(e, true)).join("")}${list.length > shown ? `<button type="button" class="btn" data-mood="more">Pokaż starsze</button>` : ""}</section>
      <section class="panel"><h3>Kolory ostatnich 12 tygodni</h3><div class="h-cal-wrap md-cal"><div class="h-cal-dows">${["pn", "wt", "śr", "cz", "pt", "sb", "nd"].map(d => `<span>${d}</span>`).join("")}</div><div class="h-cal">${cells}</div></div>
        <div class="h-legend">${QS.map(q => `<span><i class="q${q}"></i>${QN[q]}</span>`).join("")}</div></section>
      ${st.n ? `<section class="panel"><h3>Ten rok</h3><p class="meta">Wpisy: ${st.n} · różne uczucia: ${st.kinds}</p><div class="md-share" role="img" aria-label="Udział czterech rodzajów nastroju">${QS.filter(q => st.share[q]).map(q => `<i class="q${q}" style="flex:${st.share[q]}">${Math.round(st.share[q] / st.n * 100)}%</i>`).join("")}</div>
        <div class="md-sel">${st.top.slice(0, 8).map(x => `<span class="md-chip q${F[x.name].q}"><span>${esc(x.name)}</span> <b>${x.n}×</b></span>`).join("")}</div></section>` : ""}` : ""}
      <p class="note">Komentarze opierają się na ogólnej wiedzy z psychologii. To podpowiedzi, a nie diagnoza. Wpisy zostają na tym urządzeniu i w twojej kopii.</p>`;
  }
  // clicks inside the Nawyki screen; returns true when the click was for this module
  function onClick(e) {
    const b = e.target.closest("[data-mood]"); if (!b || b.disabled) return false;
    const a = b.dataset.mood;
    if (a === "open") open(b.dataset.k);
    else if (a === "more") { shown += 10; changed(); }
    else if (a === "tab") { if (P && P.saved) P.saved(null); }
    else if (a === "del") { const prev = exportState(), next = exportState(); next.items = next.items.filter(x => x.id !== b.dataset.id); save(next, "Usunięto wpis nastroju.", prev); }
    return true;
  }
  doc.addEventListener("keydown", e => { const el = $("moodPal"); if (e.key === "Escape" && el && !el.hidden) closePal(); });
  g.RytmMood = Object.assign({}, core, { attach, exportState, open, close: closePal, dayCard, view, onClick, canWrite, setClock: fn => { now = fn || (() => new Date()); } });
  if (typeof module !== "undefined" && module.exports) module.exports = g.RytmMood;
})(typeof window !== "undefined" ? window : globalThis);
