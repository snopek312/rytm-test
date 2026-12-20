// Rytm: Dzień zawodów (20.12.2026). The list of starts of a competition (event, heat, lane, time, goal); after a start the time typed
// in shows at once: a record or not, how far from the goal, the class and the place in the year of birth (swimpeers.js), the points.
// Under each start a modest race plan, hidden until opened: the goal split into 25/50 m parts; after the race the splits typed in
// show where the time was lost. No packing list.
// Saved part "meets" (one record in meta): {v:1, meets:[{id, name, date, pool, starts:[{id, stroke, dist, heat, lane, at, goal, result, step, splits:[s]}]}]}
// A message comes only after the store confirmed the save.
(function (g) {
  "use strict";
  const DAY = /^\d{4}-\d{2}-\d{2}$/, HM = /^([01]\d|2[0-3]):[0-5]\d$/;
  const STROKES = ["free", "back", "breast", "fly", "im"];
  const DISTS = { free: [50, 100, 200, 400, 800, 1500], back: [50, 100, 200], breast: [50, 100, 200], fly: [50, 100, 200], im: [100, 200, 400] };
  const INST = { free: "kraulem", back: "grzbietem", breast: "żabką", fly: "motylkiem", im: "zmiennym" };
  const NOM = { free: "Kraul", back: "Grzbiet", breast: "Żabka", fly: "Motyl", im: "Zmienny" };
  const pad = n => String(n).padStart(2, "0");
  const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseDay = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d, 12); };
  const addDays = (k, n) => { const d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d); };
  const num = v => (typeof v === "number" && isFinite(v) ? v : null);
  const r2 = t => Math.round(t * 100) / 100;

  function defaults() { return { v: 1, meets: [] }; }
  function normStart(s) {
    if (!s || typeof s !== "object" || typeof s.id !== "string") return null;
    const stroke = STROKES.includes(s.stroke) ? s.stroke : "free", dist = DISTS[stroke].includes(+s.dist) ? +s.dist : DISTS[stroke][0];
    const goal = num(s.goal) > 0 ? s.goal : null, result = num(s.result) > 0 ? s.result : null;
    return { id: s.id, stroke, dist, heat: s.heat == null || s.heat === "" ? null : String(s.heat).slice(0, 6), lane: s.lane == null || s.lane === "" ? null : String(s.lane).slice(0, 4),
      at: HM.test(s.at || "") ? s.at : null, goal, result, step: s.step === 25 ? 25 : 50, splits: Array.isArray(s.splits) ? s.splits.map(x => (num(x) > 0 ? x : null)) : [] };
  }
  function normalize(o) {
    if (!o || typeof o !== "object" || !Array.isArray(o.meets)) return defaults();
    const meets = o.meets.filter(m => m && typeof m.id === "string" && DAY.test(m.date || "")).map(m => ({
      id: m.id, name: String(m.name || "Zawody").slice(0, 80), date: m.date, pool: m.pool === 50 ? 50 : 25,
      starts: (Array.isArray(m.starts) ? m.starts : []).map(normStart).filter(Boolean) }));
    return { v: 1, meets };
  }
  // "1:05,32", "65,32", "65.3", "1.05,32" -> seconds (null when it is not a time)
  function parseTime(s) {
    s = String(s == null ? "" : s).trim().replace(/\s+/g, "");
    if (!s) return null;
    let m = s.match(/^(\d{1,2})[:.](\d{1,2})[,.](\d{1,2})$/);
    if (m) { const sec = +m[2]; if (sec >= 60) return null; return r2(+m[1] * 60 + sec + +(m[3].length === 1 ? m[3] + "0" : m[3]) / 100); }
    m = s.match(/^(\d{1,2}):(\d{1,2})$/);
    if (m) { if (+m[2] >= 60) return null; return +m[1] * 60 + +m[2]; }
    m = s.match(/^(\d{1,4})(?:[,.](\d{1,2}))?$/);
    if (m) { const v = +m[1] + (m[2] ? +(m[2].length === 1 ? m[2] + "0" : m[2]) / 100 : 0); return v > 0 ? r2(v) : null; }
    return null;
  }
  function fmt(t) { if (t == null || !isFinite(t)) return "–"; const c = Math.round(t * 100), m = Math.floor(c / 6000), x = (c % 6000) / 100; return (m ? m + ":" + (x < 10 ? "0" : "") : "") + x.toFixed(2).replace(".", ","); }
  const fmtGap = d => (Math.abs(d) < 60 ? Math.abs(d).toFixed(2).replace(".", ",") + " s" : fmt(Math.abs(d)));

  // the race plan: the goal split evenly, the first part faster by the dive (about 0,8 s per 25 m part, 1,2 s per 50 m part)
  function planSplits(goal, dist, step) {
    step = step === 25 ? 25 : 50; if (step > dist) step = dist;
    const n = Math.round(dist / step); if (!(goal > 0) || n < 1) return [];
    if (n === 1) return [r2(goal)];
    const dive = step === 25 ? 0.8 : 1.2, avg = goal / n, first = avg - dive * (n - 1) / n, rest = avg + dive / n;
    const out = [r2(first)]; for (let i = 1; i < n; i++) out.push(r2(rest));
    out[n - 1] = r2(goal - out.slice(0, n - 1).reduce((a, b) => a + b, 0));          // the parts add up to the goal exactly
    return out;
  }
  // where the time was lost: each part against the plan; {rows:[{i, from, to, plan, real, d}], worst, total, complete}
  function compareSplits(plan, real, step) {
    const rows = plan.map((p, i) => ({ i, from: i * step, to: (i + 1) * step, plan: p, real: num(real[i]), d: num(real[i]) != null ? r2(real[i] - p) : null }));
    const done = rows.filter(r => r.d != null), worst = done.length ? done.reduce((a, b) => (b.d > a.d ? b : a)) : null;
    return { rows, worst: worst && worst.d > 0.05 ? worst : null, total: done.length ? r2(done.reduce((a, r) => a + r.d, 0)) : null, complete: done.length === rows.length && rows.length > 0 };
  }
  // what a result means: record, the goal, the class and place in the year of birth, the points
  // recs: the records now (Records.merge), born: year of birth or null
  function verdict(meet, s, recs, born) {
    if (!(s.result > 0)) return null;
    const key = `${meet.pool}|${s.stroke}|${s.dist}`, rec = recs && recs[key], t = s.result, out = { key };
    if (!rec) out.rec = { kind: "first" };
    else if (t < rec.time - 0.004) out.rec = { kind: "new", by: r2(rec.time - t), old: rec.time };
    else if (Math.abs(t - rec.time) < 0.005 && dayKey(new Date(rec.date)) === meet.date) out.rec = { kind: "saved" };
    else out.rec = { kind: "no", rec: rec.time, gap: r2(t - rec.time) };
    if (s.goal > 0) out.goal = { goal: s.goal, d: r2(t - s.goal) };
    const ST = g.RytmSwimStats, PE = g.RytmSwimPeers;
    out.pts = ST ? ST.points(s.stroke, s.dist, meet.pool, t) : null;
    if (PE && born) {
      const year = +meet.date.slice(0, 4), age = PE.ageIn(born, year), c = PE.classOf(t, meet.pool, s.stroke, s.dist, age), row = PE.rankRow(born, meet.pool, s.stroke, s.dist);
      out.peers = { born, cls: c, place: row ? PE.placeOf(t, row) : undefined, last: row ? row[5] : null };
    } else out.peers = born ? null : { noBorn: true };
    return out;
  }
  // the competition of a day, or the next one within `ahead` days
  function meetOn(S, T) { return S.meets.find(m => m.date === T) || null; }
  function nextMeet(S, T, ahead = 1) { return S.meets.filter(m => m.date >= T && m.date <= addDays(T, ahead)).sort((a, b) => (a.date < b.date ? -1 : 1))[0] || null; }
  const sortStarts = list => list.slice().sort((a, b) => (a.at && b.at ? (a.at < b.at ? -1 : a.at > b.at ? 1 : 0) : a.at ? -1 : b.at ? 1 : 0));

  const core = { DAY, STROKES, DISTS, INST, NOM, defaults, normalize, parseTime, fmt, planSplits, compareSplits, verdict, meetOn, nextMeet, sortStarts, addDays, dayKey };
  if (typeof module !== "undefined" && module.exports) module.exports = core;
  const doc = g.document;
  if (!doc) { g.RytmMeets = core; return; }

  /* ================= view ================= */
  const $ = id => doc.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const say = () => (g.Rytm && g.Rytm.notify) || { info() {}, error() {} };
  const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return n === 1 ? one : (a >= 2 && a <= 4 && (b < 12 || b > 14)) ? few : many; };
  const longDay = new Intl.DateTimeFormat("pl-PL", { weekday: "long", day: "numeric", month: "long" });
  let S = defaults(), P = null, now = () => new Date();
  const ui = { mid: null, form: null, err: {}, open: {} };
  const today = () => dayKey(now());
  const canWrite = () => !!(P && P.writable && P.writable());
  const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const exportState = () => JSON.parse(JSON.stringify(S));
  const meet = id => S.meets.find(m => m.id === id) || null;

  function attach(persist) { P = persist || null; S = normalize(P && P.load ? P.load() : null); render(); }
  function setClock(fn) { now = fn || (() => new Date()); }
  function save(next, okText, undoTo, party) {
    if (!P || !P.save) return false;
    const prev = S; S = normalize(next);
    let res;
    try { res = { ok: true, saved: P.save(exportState()) }; }
    catch (e) { S = normalize(P.load ? P.load() : prev); render(); return false; }
    render(); if (P.onChange) try { P.onChange(); } catch (e) {}
    if (okText && P.whenSaved) P.whenSaved(res, () => { say().info(okText, undoTo ? { action: { label: "Cofnij", fn: () => save(undoTo, "Cofnięto.") } } : undefined); if (party && g.RytmConfetti) g.RytmConfetti.burst(); });
    return true;
  }
  const recs = () => { try { return (P && P.records && P.records()) || {}; } catch (e) { return {}; } };
  const born = () => (P && P.born ? P.born() : null);

  // the meet shown: the chosen one, else today's, else the next one, else the last one
  function current() {
    const T = today();
    if (ui.mid && meet(ui.mid)) return meet(ui.mid);
    return meetOn(S, T) || S.meets.filter(m => m.date >= T).sort((a, b) => (a.date < b.date ? -1 : 1))[0] || S.meets.slice().sort((a, b) => (a.date < b.date ? 1 : -1))[0] || null;
  }
  function verdictHtml(m, s) {
    const V = verdict(m, s, recs(), born()); if (!V) return "";
    const L = [];
    const R = V.rec;
    L.push(R.kind === "first" ? `<li class="up">Pierwszy wynik na tym dystansie — to twój rekord.</li>`
      : R.kind === "new" ? `<li class="up"><b>Nowy rekord!</b> Lepiej o ${fmtGap(R.by)} (było ${fmt(R.old)}).</li>`
      : R.kind === "saved" ? `<li class="up">Rekord — zapisany w Rekordach.</li>`
      : `<li>Rekord to ${fmt(R.rec)} — wolniej o ${fmtGap(R.gap)}.</li>`);
    if (V.goal) L.push(V.goal.d <= 0 ? `<li class="up">Cel ${fmt(V.goal.goal)} osiągnięty${V.goal.d < 0 ? ` (o ${fmtGap(V.goal.d)} szybciej)` : ""}.</li>` : `<li>Do celu ${fmt(V.goal.goal)} brakuje ${fmtGap(V.goal.d)}.</li>`);
    if (V.peers && V.peers.noBorn) L.push(`<li class="meta">Wpisz swój rocznik w Pływanie → Analiza, a zobaczysz klasę i miejsce w roczniku.</li>`);
    else if (V.peers) {
      const c = V.peers.cls;
      // the class names (II/14…) are not translated: their numbers would break the English templates
      const kl = x => `<b class="mt-kl" translate="no">${esc(x)}</b>`;
      if (c) L.push(c.got ? `<li class="up">Klasa ${kl(c.got.label)} ✓${c.next ? ` · do klasy ${kl(c.next.label)} brakuje ${fmtGap(c.next.gap)}` : ""}</li>` : c.next ? `<li>Do klasy ${kl(c.next.label)} (${fmt(c.next.time)}) brakuje ${fmtGap(c.next.gap)}.</li>` : "");
      if (V.peers.place !== undefined) L.push(V.peers.place != null ? `<li>Ok. ${V.peers.place}. miejsce w roczniku ${V.peers.born}.</li>` : `<li>Poza setką rocznika ${V.peers.born} (100. miejsce: ${fmt(V.peers.last)}).</li>`);
    }
    if (V.pts != null) L.push(`<li><b>${V.pts}</b> pkt World Aquatics</li>`);
    const inRec = R.kind === "saved" || !!(P && P.hasEntry && P.hasEntry({ pool: m.pool, stroke: s.stroke, dist: s.dist, time: s.result, date: m.date }));
    if (inRec && R.kind !== "saved") L.push(`<li class="meta">Zapisany w Rekordach.</li>`);
    const canRec = canWrite() && P && P.addRecord && !inRec && m.date <= today();
    return `<ul class="mt-verdict">${L.join("")}</ul>${canRec ? `<div class="actions"><button type="button" class="btn small" data-mtact="toRec" data-sid="${esc(s.id)}">Zapisz w Rekordach</button></div>` : ""}`;
  }
  function planHtml(m, s) {
    const dis = canWrite() ? "" : "disabled";
    if (!(s.goal > 0)) return `<p class="meta">Wpisz cel, a plan rozpisze go na odcinki.</p>`;
    const step = Math.min(s.step, s.dist), plan = planSplits(s.goal, s.dist, step), C = compareSplits(plan, s.splits || [], step);
    let cum = 0;
    return `<div class="mt-step"><span class="meta">Odcinki co</span>${[25, 50].filter(x => x <= s.dist).map(x => `<button type="button" class="chip" data-mtact="step" data-sid="${esc(s.id)}" data-v="${x}" aria-pressed="${step === x}" ${dis}>${x} m</button>`).join("")}</div>
      <form class="mt-splits" data-mtform="splits" data-sid="${esc(s.id)}" novalidate><table><thead><tr><th>Odcinek</th><th>Plan</th><th>Razem</th><th>Twój</th><th></th></tr></thead><tbody>
      ${C.rows.map(r => { cum += r.plan; return `<tr><th scope="row">${r.from}–${r.to} m</th><td class="num">${fmt(r.plan)}</td><td class="num meta">${fmt(cum)}</td>
        <td><input name="s${r.i}" type="text" inputmode="decimal" maxlength="7" value="${r.real != null ? esc(fmt(r.real)) : ""}" aria-label="Twój czas odcinka ${r.from}–${r.to} m" ${dis}></td>
        <td class="num ${r.d == null ? "" : r.d > 0.05 ? "down" : r.d < -0.05 ? "up" : ""}">${r.d == null ? "" : (r.d > 0 ? "+" : r.d < 0 ? "−" : "±") + Math.abs(r.d).toFixed(2).replace(".", ",")}</td></tr>`; }).join("")}
      </tbody></table><button type="submit" class="btn small" ${dis}>Zapisz odcinki</button></form>
      ${C.worst ? `<p class="mt-lost">Najwięcej straciłeś na ${C.worst.from}–${C.worst.to} m: +${C.worst.d.toFixed(2).replace(".", ",")} s względem planu.</p>` : C.total != null && C.complete ? `<p class="mt-lost up">Wszystkie odcinki zgodnie z planem albo szybciej.</p>` : ""}
      <p class="meta">Plan: równe tempo, pierwszy odcinek szybszy o skok startowy. Po starcie wpisz czasy odcinków (nie narastająco) z tablicy wyników.</p>`;
  }
  function startHtml(m, s) {
    const dis = canWrite() ? "" : "disabled";
    const where = [s.heat ? `seria ${esc(s.heat)}` : "", s.lane ? `tor ${esc(s.lane)}` : "", s.at ? esc(s.at) : ""].filter(Boolean).join(" · ");
    return `<li class="mt-start${s.result ? " done" : ""}" data-sid="${esc(s.id)}">
      <div class="mt-shead"><div><b>${s.dist} m ${INST[s.stroke]}</b>${where ? ` <span class="meta">${where}</span>` : ""}${s.goal ? `<small>cel ${fmt(s.goal)}</small>` : ""}</div>
        <button type="button" class="btn link" data-mtact="editStart" data-sid="${esc(s.id)}" ${dis}>Edytuj</button></div>
      <form class="mt-res" data-mtform="result" data-sid="${esc(s.id)}" novalidate><label class="sc-field"><span class="k">Czas</span><input name="t" type="text" inputmode="decimal" maxlength="9" placeholder="1:05,32" value="${s.result ? esc(fmt(s.result)) : ""}" ${dis}></label><button type="submit" class="btn${s.result ? "" : " primary"}" ${dis}>${s.result ? "Zmień" : "Zapisz"}</button></form>
      <p class="sc-err" role="alert">${esc(ui.err["r" + s.id] || "")}</p>
      ${verdictHtml(m, s)}
      <details class="mt-plan" data-sid="${esc(s.id)}"${ui.open[s.id] ? " open" : ""}><summary>Plan wyścigu</summary>${planHtml(m, s)}</details>
    </li>`;
  }
  function formHtml() {
    const f = ui.form; if (!f) return "";
    const dis = canWrite() ? "" : "disabled";
    if (f.kind === "meet") {
      const d = f.data;
      return `<form class="panel an-form mt-form" data-mtform="meet" novalidate><h2>${d.id ? "Zmień zawody" : "Nowe zawody"}</h2>
        <label class="sc-field wide"><span class="k">Nazwa</span><input name="name" type="text" maxlength="80" value="${esc(d.name || "")}" placeholder="np. zawody okręgowe" ${dis}></label>
        <label class="sc-field"><span class="k">Dzień</span><input name="date" type="date" value="${esc(d.date || today())}" ${dis}></label>
        <label class="sc-field"><span class="k">Basen</span><select name="pool" ${dis}><option value="25"${d.pool !== 50 ? " selected" : ""}>25 m</option><option value="50"${d.pool === 50 ? " selected" : ""}>50 m</option></select></label>
        <p class="sc-err" role="alert">${esc(ui.err.form || "")}</p>
        <div class="actions"><button type="submit" class="btn primary" ${dis}>Zapisz</button><button type="button" class="btn" data-mtact="cancel">Anuluj</button>${d.id ? `<button type="button" class="btn danger" data-mtact="delMeet" data-id="${esc(d.id)}" ${dis}>Usuń zawody</button>` : ""}</div></form>`;
    }
    const d = f.data, st = d.stroke || "free";
    return `<form class="panel an-form mt-form" data-mtform="start" novalidate><h2>${d.id ? "Zmień start" : "Nowy start"}</h2>
      <label class="sc-field"><span class="k">Styl</span><select name="stroke" ${dis}>${STROKES.map(s => `<option value="${s}"${st === s ? " selected" : ""}>${NOM[s]}</option>`).join("")}</select></label>
      <label class="sc-field"><span class="k">Dystans</span><select name="dist" ${dis}>${DISTS[st].map(x => `<option value="${x}"${+d.dist === x ? " selected" : ""}>${x} m</option>`).join("")}</select></label>
      <label class="sc-field"><span class="k">Seria</span><input name="heat" type="text" inputmode="numeric" maxlength="6" value="${esc(d.heat || "")}" ${dis}></label>
      <label class="sc-field"><span class="k">Tor</span><input name="lane" type="text" inputmode="numeric" maxlength="4" value="${esc(d.lane || "")}" ${dis}></label>
      <label class="sc-field"><span class="k">Godzina (opcjonalnie)</span><input name="at" type="time" value="${esc(d.at || "")}" ${dis}></label>
      <label class="sc-field"><span class="k">Cel (opcjonalnie)</span><input name="goal" type="text" inputmode="decimal" maxlength="9" placeholder="1:05,00" value="${d.goal ? esc(fmt(d.goal)) : ""}" ${dis}></label>
      <p class="sc-err" role="alert">${esc(ui.err.form || "")}</p>
      <div class="actions"><button type="submit" class="btn primary" ${dis}>Zapisz</button><button type="button" class="btn" data-mtact="cancel">Anuluj</button>${d.id ? `<button type="button" class="btn danger" data-mtact="delStart" data-sid="${esc(d.id)}" ${dis}>Usuń start</button>` : ""}</div></form>`;
  }
  function view() {
    const dis = canWrite() ? "" : "disabled", m = current(), T = today();
    const others = S.meets.filter(x => !m || x.id !== m.id).sort((a, b) => (a.date < b.date ? 1 : -1));
    let h = "";
    if (!m) h += `<section class="panel"><h2>Dzień zawodów</h2><p class="meta">Dodaj zawody i swoje starty: seria, tor, godzina i cel. Po starcie wpisz czas — od razu zobaczysz, czy to rekord, ile do celu, jak wypadasz w roczniku i ile to punktów.</p>
      <div class="actions"><button type="button" class="btn primary" data-mtact="newMeet" ${dis}>+ Dodaj zawody</button></div></section>`;
    else {
      const starts = sortStarts(m.starts), done = starts.filter(s => s.result).length;
      const when = m.date === T ? "dziś" : m.date === addDays(T, 1) ? "jutro" : longDay.format(parseDay(m.date));
      h += `<section class="panel mt-meet"><div class="row"><div><h2>${esc(m.name)}</h2><p class="meta">${esc(when)} · basen ${m.pool} m${starts.length ? ` · ${done}/${starts.length} ${plural(starts.length, "start", "starty", "startów")}` : ""}</p></div>
        <button type="button" class="btn link" data-mtact="editMeet" data-id="${esc(m.id)}" ${dis}>Edytuj</button></div>
        ${starts.length ? `<ol class="mt-starts">${starts.map(s => startHtml(m, s)).join("")}</ol>` : `<p class="meta">Brak startów. Dodaj pierwszy.</p>`}
        <div class="actions"><button type="button" class="btn" data-mtact="newStart" ${dis}>+ Dodaj start</button></div></section>`;
    }
    h += formHtml();
    if (m || others.length) h += `<section class="panel mt-list"><div class="row"><h2>Wszystkie zawody</h2>${m ? `<button type="button" class="btn small" data-mtact="newMeet" ${dis}>+ Dodaj zawody</button>` : ""}</div>
      ${others.length ? `<ul class="mt-others">${others.map(x => `<li><button type="button" class="btn link" data-mtact="pick" data-id="${esc(x.id)}">${esc(x.name)}</button> <span class="meta">${esc(longDay.format(parseDay(x.date)))} · ${x.starts.length} ${plural(x.starts.length, "start", "starty", "startów")}</span></li>`).join("")}</ul>` : `<p class="meta">Tylko te zawody.</p>`}</section>`;
    return h;
  }
  function render() { const root = $("mtRoot"); if (!root || (P && P.visible && !P.visible())) return; root.innerHTML = view(); }

  // Dziś: on the day of a competition (and the day before) a line with the next start
  function widget(T) {
    T = T || today();
    const m = nextMeet(S, T, 1); if (!m) return "";
    const starts = sortStarts(m.starts), next = starts.find(s => !s.result);
    const what = m.date === T ? (next ? `Następny start: <b>${next.dist} m ${INST[next.stroke]}</b>${next.at ? ` o ${esc(next.at)}` : ""}${next.heat ? ` · seria ${esc(next.heat)}` : ""}${next.lane ? `, tor ${esc(next.lane)}` : ""}` : starts.length ? "Wszystkie starty wpisane." : "Dodaj swoje starty.")
      : `Jutro: ${starts.length} ${plural(starts.length, "start", "starty", "startów")}`;
    return `<section class="panel mt-today"><p class="mt-line"><span class="mt-ic" aria-hidden="true">◷</span> ${m.date === T ? "Dzień zawodów" : "Zawody"} — ${esc(m.name)}. ${what} <button type="button" class="btn link" data-mtact="go" data-id="${esc(m.id)}">Starty ›</button></p></section>`;
  }

  /* ---------- actions ---------- */
  function readForm(form) { const o = {}; for (const el of form.querySelectorAll("input,select")) o[el.name] = el.value; return o; }
  function submit(form) {
    const kind = form.dataset.mtform, o = readForm(form), err = (k, t) => { ui.err[k] = t; render(); return false; };
    const prev = exportState(), next = exportState();
    // what was typed stays in the form when there is an error
    if (ui.form && (kind === "meet" || kind === "start")) Object.assign(ui.form.data, o, kind === "start" ? { goal: o.goal ? parseTime(o.goal) || null : null, dist: +o.dist } : { pool: +o.pool });
    if (kind === "meet") {
      if (!DAY.test(o.date || "")) return err("form", "Wybierz dzień.");
      const d = ui.form.data, rec = { name: (o.name || "").trim() || "Zawody", date: o.date, pool: +o.pool === 50 ? 50 : 25 };
      let id = d.id;
      if (id) Object.assign(next.meets.find(x => x.id === id), rec); else { id = newId("m"); next.meets.push(Object.assign({ id, starts: [] }, rec)); }
      ui.form = null; ui.err = {}; ui.mid = id;
      return save(next, d.id ? "Zapisano zmiany zawodów." : `Dodano zawody: ${rec.name}.`, d.id ? prev : null);
    }
    if (kind === "start") {
      const goal = o.goal ? parseTime(o.goal) : null;
      if (o.goal && !goal) return err("form", "Cel wpisz jako minuty:sekundy,setne, np. 1:05,00.");
      const m = next.meets.find(x => x.id === ui.mid) || next.meets.find(x => x.id === (current() || {}).id); if (!m) return false;
      const d = ui.form.data, rec = { stroke: o.stroke, dist: +o.dist, heat: o.heat.trim() || null, lane: o.lane.trim() || null, at: o.at || null, goal };
      if (!DISTS[rec.stroke].includes(rec.dist)) rec.dist = DISTS[rec.stroke][0];
      if (d.id) Object.assign(m.starts.find(x => x.id === d.id), rec); else m.starts.push(Object.assign({ id: newId("s"), result: null, step: 50, splits: [] }, rec));
      ui.form = null; ui.err = {}; ui.mid = m.id;
      return save(next, d.id ? "Zapisano zmiany startu." : `Dodano start: ${rec.dist} m ${INST[rec.stroke]}.`, d.id ? prev : null);
    }
    const m = next.meets.find(x => x.starts.some(s => s.id === form.dataset.sid)); if (!m) return false;
    const s = m.starts.find(x => x.id === form.dataset.sid);
    if (kind === "result") {
      const t = o.t ? parseTime(o.t) : null;
      if (o.t && !t) return err("r" + s.id, "Wpisz czas jako minuty:sekundy,setne, np. 1:05,32.");
      if (t && g.RytmRecords && g.RytmRecords.tooFast && g.RytmRecords.tooFast(s.dist, t)) return err("r" + s.id, `${fmt(t)} na ${s.dist} m to szybciej niż rekord świata. Sprawdź czas.`);
      s.result = t; delete ui.err["r" + s.id]; ui.mid = m.id;
      const V = t ? verdict(m, s, recs(), null) : null, rec = V && (V.rec.kind === "new" || V.rec.kind === "first");
      return save(next, t ? `Zapisano wynik: ${s.dist} m ${INST[s.stroke]} — ${fmt(t)}.${rec ? " Nowy rekord!" : ""}` : "Usunięto wynik.", prev, rec);
    }
    if (kind === "splits") {
      const n = Math.round(s.dist / Math.min(s.step, s.dist)), sp = [];
      for (let i = 0; i < n; i++) { const v = o["s" + i]; sp.push(v ? parseTime(v) : null); }
      s.splits = sp; ui.open[s.id] = true; ui.mid = m.id;
      return save(next, "Zapisano odcinki.");
    }
    return false;
  }
  function act(b) {
    const a = b.dataset.mtact, m = current();
    if (a === "go") { ui.mid = b.dataset.id || null; if (P && P.go) P.go(); return; }
    if (a === "pick") { ui.mid = b.dataset.id; ui.form = null; render(); try { g.scrollTo({ top: 0 }); } catch (e) {} return; }
    if (a === "newMeet") { ui.form = { kind: "meet", data: { pool: 25, date: today() } }; ui.err = {}; render(); return; }
    if (a === "editMeet") { const x = meet(b.dataset.id); if (x) { ui.form = { kind: "meet", data: Object.assign({}, x) }; ui.err = {}; render(); } return; }
    if (a === "newStart") { ui.form = { kind: "start", data: { stroke: "free", dist: 100 } }; ui.err = {}; render(); return; }
    if (a === "editStart") { const s = m && m.starts.find(x => x.id === b.dataset.sid); if (s) { ui.form = { kind: "start", data: Object.assign({}, s) }; ui.err = {}; render(); } return; }
    if (a === "cancel") { ui.form = null; ui.err = {}; render(); return; }
    if (a === "delMeet") { const prev = exportState(), next = exportState(), x = meet(b.dataset.id); next.meets = next.meets.filter(y => y.id !== b.dataset.id); ui.form = null; ui.mid = null; save(next, `Usunięto zawody: ${x ? x.name : ""}.`, prev); return; }
    if (a === "delStart") { const prev = exportState(), next = exportState(), mm = next.meets.find(y => y.starts.some(s => s.id === b.dataset.sid)); if (mm) mm.starts = mm.starts.filter(s => s.id !== b.dataset.sid); ui.form = null; save(next, "Usunięto start.", prev); return; }
    if (a === "step") { const prev = exportState(), next = exportState(), mm = next.meets.find(y => y.starts.some(s => s.id === b.dataset.sid)), s = mm && mm.starts.find(x => x.id === b.dataset.sid); if (!s) return; s.step = +b.dataset.v === 25 ? 25 : 50; s.splits = []; ui.open[s.id] = true; save(next, null, prev); return; }
    if (a === "toRec") { const s = m && m.starts.find(x => x.id === b.dataset.sid); if (s && P && P.addRecord) P.addRecord({ pool: m.pool, stroke: s.stroke, dist: s.dist, time: s.result, date: m.date, kind: "zawody", note: m.name }); return; }
  }
  function mount() {
    doc.addEventListener("click", e => { const b = e.target.closest("[data-mtact]"); if (b && !b.disabled) { e.preventDefault(); act(b); } });
    doc.addEventListener("submit", e => { const f = e.target.closest("[data-mtform]"); if (f) { e.preventDefault(); submit(f); } });
    doc.addEventListener("change", e => {
      const sel = e.target.closest('[data-mtform="start"] select[name="stroke"]');
      if (sel && ui.form) { Object.assign(ui.form.data, readForm(sel.form), { goal: parseTime(sel.form.querySelector('[name="goal"]').value) }); ui.form.data.dist = DISTS[sel.value].includes(+ui.form.data.dist) ? +ui.form.data.dist : DISTS[sel.value][0]; render(); }
    });
    doc.addEventListener("toggle", e => { const d = e.target; if (d && d.classList && d.classList.contains("mt-plan")) ui.open[d.dataset.sid] = d.open; }, true);
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", mount); else mount();
  const exportsAll = () => exportState();

  g.RytmMeets = Object.assign({}, core, { attach, setClock, render, widget, exportState: exportsAll, ui, canWrite });
})(typeof window !== "undefined" ? window : globalThis);
