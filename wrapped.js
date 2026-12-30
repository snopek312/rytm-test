// Rytm: Rytm Wrapped (19.12.2026) — the summary of a calendar year as cards that are swiped or tapped through, in the dark,
// with numbers counting up, cards sliding in and confetti for records. Everything is counted on this device from what the
// app already has; nothing is saved and nothing is sent anywhere.
//   swimming      the trainings of the year (Garmin CSV + FIT, as Pływanie → Treningi has them): kilometres, trainings
//   records       every improvement of a record in the year (watch and typed-in results): how many, by how much
//   strongest     the stroke with the most World Aquatics points (the best result of the year in each event)
//   habits        the longest streak of one habit inside the year
//   sleep         the average night of the nights typed into Sen in the year (honest when there are few)
//   school        the predicted average of the current term and the pasek
//   busiest month the month with the most entries (trainings, events, tests, grades, homework, competitions)
//   heat map      each day of the year a square, darker = more active (trainings, habits, competitions)
//   competitions  every competition day of the year (Frekwencja: days marked "Zawody", plus days with results of the kind
//                 "zawody" in Rekordy), each with its results of that day: time, whether it was a record, points
// The year: in December the current one (up to today), from January to November the one before.
(function (g) {
  "use strict";

  /* ================= core (no DOM) ================= */
  const pad = n => String(n).padStart(2, "0");
  const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseDay = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d, 12); };
  const addDays = (k, n) => { const d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d); };
  const isoDow = k => { const w = parseDay(k).getDay(); return w === 0 ? 7 : w; };
  const HM = /^([01]\d|2[0-3]):[0-5]\d$/, DAY = /^\d{4}-\d{2}-\d{2}$/;
  const mins = hm => { const [h, m] = hm.split(":").map(Number); return h * 60 + m; };
  const STROKE_NAME = { free: "kraul", back: "grzbiet", breast: "żabka", fly: "motyl", im: "zmienny" };
  const MONTHS = ["styczeń", "luty", "marzec", "kwiecień", "maj", "czerwiec", "lipiec", "sierpień", "wrzesień", "październik", "listopad", "grudzień"];
  const keyOfTs = ts => dayKey(new Date(ts));
  const num = v => (typeof v === "number" && isFinite(v) ? v : null);

  // which year Wrapped shows on day T: December → this year, January–November → the year before
  function yearFor(T) { const d = parseDay(T); return d.getMonth() === 11 ? d.getFullYear() : d.getFullYear() - 1; }
  // the card on Dziś: from 26 December to 15 January
  function inSeason(T) { const md = T.slice(5); return md >= "12-26" || md <= "01-15"; }

  // src: {trainings:[{date:Date, swim, dist}], records:{key:{stroke, dist, pool, time, history:[{time, date(ms), src, entry, kind}]}},
  //       manual:[{id, date, pool, stroke, dist, time, kind}], points(stroke, dist, pool, time), attendance:{cancelled:{k: reason}},
  //       events:[{date, title, cat}], tests:[{date}], grades:[{date, pct}], homework:[{due}], nights:[{date, bed, wake}],
  //       habits:{list:[{id, name}], on(id, k), done(id, k), dayFrac(k)}, school:{avg, pasek, threshold, term}}
  function compute(src, year, today) {
    const s = src || {}, Y0 = `${year}-01-01`, Y1 = `${year}-12-31`;
    const end = today && today >= Y0 && today < Y1 ? today : Y1;
    const inY = k => typeof k === "string" && k >= Y0 && k <= end;
    const pts = (st, d, p, t) => { try { return s.points ? s.points(st, d, p, t) : null; } catch (e) { return null; } };

    // swimming
    const all = (s.trainings || []).filter(t => t && t.date instanceof Date && !isNaN(t.date) && inY(dayKey(t.date)));
    const sw = all.filter(t => t.swim);
    const meters = sw.reduce((a, t) => a + (num(t.dist) || 0), 0);
    const longest = sw.reduce((b, t) => (num(t.dist) && (!b || t.dist > b.dist) ? t : b), null);
    const swim = { count: sw.length, km: Math.round(meters / 100) / 10, meters, hours: Math.round(sw.reduce((a, t) => a + (num(t.moving) || 0), 0) / 360) / 10,
      longest: longest ? { dist: longest.dist, date: dayKey(longest.date) } : null, days: new Set(sw.map(t => dayKey(t.date))).size };

    // records: improvements inside the year, and the best result of the year in each event
    const improvements = [], best = {}; let firsts = 0;
    for (const [key, r] of Object.entries(s.records || {})) {
      const hist = (r && r.history) || [];
      hist.forEach((h, i) => {
        const k = keyOfTs(h.date); if (!inY(k)) return;
        best[key] = { key, stroke: r.stroke, dist: r.dist, pool: r.pool, time: h.time, date: k, src: h.src };
        if (i === 0) { firsts++; return; }
        const from = hist[i - 1].time;
        improvements.push({ key, stroke: r.stroke, dist: r.dist, pool: r.pool, from, to: h.time, gain: from - h.time, pct: (from - h.time) / from, date: k, src: h.src, kind: h.kind || null });
      });
    }
    improvements.sort((a, b) => b.pct - a.pct);
    const records = { count: improvements.length, events: new Set(improvements.map(x => x.key)).size, firsts,
      gain: Math.round(improvements.reduce((a, x) => a + x.gain, 0) * 100) / 100, top: improvements.slice(0, 3) };

    // the strongest stroke: the most points of any event of that stroke (the best result of the year)
    const byStroke = {};
    for (const b of Object.values(best)) {
      const p = pts(b.stroke, b.dist, b.pool, b.time); if (p == null) continue;
      if (!byStroke[b.stroke] || p > byStroke[b.stroke].pts) byStroke[b.stroke] = Object.assign({ pts: p }, b);
    }
    const strokes = Object.values(byStroke).sort((a, b) => b.pts - a.pts);
    const stroke = strokes.length ? { best: strokes[0], all: strokes } : null;

    // habits: the longest streak of one habit inside the year (a day not planned or skipped does not break it; today not done yet
    // does not break it either)
    let habit = null;
    const H = s.habits;
    if (H && Array.isArray(H.list)) for (const h of H.list) {
      let cur = 0, from = null, bestH = { len: 0, from: null, to: null };
      for (let k = Y0; k <= end; k = addDays(k, 1)) {
        let on = false, done = false; try { on = !!H.on(h.id, k); done = on && !!H.done(h.id, k); } catch (e) {}
        if (!on) continue;
        if (done) { if (!cur) from = k; cur++; if (cur > bestH.len) bestH = { len: cur, from, to: k }; }
        else if (k !== today) cur = 0;
      }
      if (bestH.len && (!habit || bestH.len > habit.len)) habit = { name: h.name, len: bestH.len, from: bestH.from, to: bestH.to };
    }

    // the year in habits and in moods (31.12.2026)
    let habitYear = null, mood = null;
    try { habitYear = H && H.year ? H.year(year, today || Y1) : null; } catch (e) {}
    try { mood = s.mood ? s.mood(Y0, end) : null; } catch (e) {}
    if (mood && !mood.n) mood = null;

    // sleep: the nights that ended in the year
    const nights = (s.nights || []).filter(n => n && inY(n.date) && HM.test(n.bed || "") && HM.test(n.wake || ""))
      .map(n => ({ date: n.date, min: (mins(n.wake) - mins(n.bed) + 1440) % 1440 })).filter(n => n.min >= 120 && n.min <= 960);
    const sleep = { n: nights.length, avg: nights.length ? Math.round(nights.reduce((a, n) => a + n.min, 0) / nights.length) : null,
      longest: nights.length ? nights.reduce((a, n) => (n.min > a.min ? n : a)) : null, enough: nights.length >= 7 };

    // school
    const grades = (s.grades || []).filter(x => x && inY(x.date));
    const sc = s.school || {};
    const school = { grades: grades.length, avgPct: grades.length ? Math.round(grades.reduce((a, x) => a + (num(x.pct) || 0), 0) / grades.length * 10) / 10 : null,
      avg: num(sc.avg), pasek: !!sc.pasek, threshold: num(sc.threshold), term: sc.term || "" };

    // competitions: days marked "Zawody" in Frekwencja and days with results of the kind "zawody"
    const manual = (s.manual || []).filter(e => e && DAY.test(e.date || ""));
    const compDays = new Set();
    for (const [k, v] of Object.entries((s.attendance && s.attendance.cancelled) || {})) if (v === "Zawody" && inY(k)) compDays.add(k);
    for (const e of manual) if (e.kind === "zawody" && inY(e.date)) compDays.add(e.date);
    const histOfEntry = id => { for (const r of Object.values(s.records || {})) { const i = ((r && r.history) || []).findIndex(h => h.entry === id); if (i >= 0) return { r, i }; } return null; };
    const comps = [...compDays].sort().map(k => {
      const results = manual.filter(e => e.date === k).map(e => {
        const h = histOfEntry(e.id), prev = h && h.i > 0 ? h.r.history[h.i - 1].time : null;
        return { stroke: e.stroke, dist: e.dist, pool: e.pool, time: e.time, kind: e.kind, pts: pts(e.stroke, e.dist, e.pool, e.time),
          record: !!h, first: !!h && h.i === 0, gain: prev != null ? Math.round((prev - e.time) * 100) / 100 : null };
      }).sort((a, b) => (b.pts || 0) - (a.pts || 0));
      const ev = (s.events || []).find(x => x && x.date === k && x.cat !== "szkola");
      return { date: k, title: ev ? ev.title : null, results, records: results.filter(x => x.record && !x.first).length, best: results.find(x => x.pts != null) || null };
    });

    // the busiest month
    const months = Array.from({ length: 12 }, (_, m) => ({ m, trainings: 0, events: 0, tests: 0, grades: 0, homework: 0, comps: 0, total: 0 }));
    const bump = (k, what) => { if (!inY(k)) return; const M = months[+k.slice(5, 7) - 1]; M[what]++; M.total++; };
    for (const t of all) bump(dayKey(t.date), "trainings");
    for (const e of s.events || []) if (e) bump(e.date, "events");
    for (const t of s.tests || []) if (t) bump(t.date, "tests");
    for (const x of grades) bump(x.date, "grades");
    for (const x of s.homework || []) if (x) bump(x.due, "homework");
    for (const k of compDays) bump(k, "comps");
    const top = months.slice().sort((a, b) => b.total - a.total || a.m - b.m)[0];
    const month = top && top.total ? Object.assign({ name: MONTHS[top.m] }, top) : null;

    // the heat map: every day of the year, level 0–4 (-1 = still ahead)
    const trainOn = {}; for (const t of all) { const k = dayKey(t.date); trainOn[k] = (trainOn[k] || 0) + 1; }
    const days = []; let active = 0, bestDay = null;
    for (let k = Y0; k <= Y1; k = addDays(k, 1)) {
      if (k > end) { days.push({ k, level: -1, score: 0 }); continue; }
      let frac = 0; try { frac = H && H.dayFrac ? H.dayFrac(k) || 0 : 0; } catch (e) {}
      const score = 2 * Math.min(2, trainOn[k] || 0) + 2 * frac + (compDays.has(k) ? 2 : 0);
      const level = score <= 0 ? 0 : score <= 1 ? 1 : score <= 2 ? 2 : score <= 3.5 ? 3 : 4;
      if (level > 0) active++;
      if (!bestDay || score > bestDay.score) bestDay = { k, score };
      days.push({ k, level, score: Math.round(score * 100) / 100 });
    }
    const heat = { days, active, total: days.filter(d => d.level >= 0).length };

    return { year, end, partial: end < Y1, swim, records, stroke, habit, habitYear, mood, sleep, school, comps, month, months, heat };
  }

  // which cards there are (in order); a card without data is left out
  function cardsOf(W) {
    const out = ["intro"];
    if (W.swim.count) out.push("swim");
    if (W.records.count || W.records.firsts) out.push("records");
    if (W.stroke) out.push("stroke");
    if (W.comps.length) out.push("comps");
    if (W.habitYear) out.push("habits");
    if (W.habit) out.push("habit");
    if (W.mood) out.push("mood");
    if (W.sleep.n) out.push("sleep");
    if (W.school.avg != null || W.school.grades) out.push("school");
    if (W.month) out.push("month");
    out.push("heat", "outro");
    return out;
  }

  const fmtTime = sec => { const c = Math.round(sec * 100), m = Math.floor(c / 6000), s = Math.floor((c % 6000) / 100), d = c % 100; return (m ? m + ":" + pad(s) : String(s)) + "," + pad(d); };
  const fmtNum = (v, dec = 0) => { const s = (Math.round(v * Math.pow(10, dec)) / Math.pow(10, dec)).toFixed(dec).split("."); s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0"); return s.join(","); };
  const fmtDur = m => `${Math.floor(m / 60)} h ${pad(m % 60)} min`;
  const eventName = (stroke, dist) => `${dist} m ${STROKE_NAME[stroke] || stroke}`;

  const core = { STROKE_NAME, MONTHS, yearFor, inSeason, compute, cardsOf, fmtTime, fmtNum, fmtDur, eventName, dayKey, parseDay, addDays, isoDow };

  /* ================= view ================= */
  const doc = g.document;
  if (!doc) { g.RytmWrapped = core; if (typeof module !== "undefined" && module.exports) module.exports = core; return; }
  const $ = id => doc.getElementById(id);
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtLong = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long" });
  const fmtCompDay = new Intl.DateTimeFormat("pl-PL", { weekday: "long", day: "numeric", month: "long" });
  const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return n === 1 ? one : (a >= 2 && a <= 4 && (b < 12 || b > 14)) ? few : many; };
  const reduced = () => { try { return g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  const long = k => fmtLong.format(parseDay(k));
  // the first letters of the months (English when the app is in English)
  const letters = () => (g.RytmI18n && g.RytmI18n.lang === "en" ? "JFMAMJJASOND" : "SLMKMCLSWPLG");

  let P = null, now = () => new Date(), W = null, cards = [], at = 0, raf = 0, confettiRaf = 0, touch = null;
  const today = () => dayKey(now());

  function attach(persist) { P = persist || null; }
  function setClock(fn) { now = fn || (() => new Date()); }
  const sources = () => { try { return P && P.sources ? P.sources() : {}; } catch (e) { return {}; } };

  // a number that counts up from 0 when its card comes in
  const count = (v, dec = 0, cls = "") => `<span class="wr-num${cls ? " " + cls : ""}" data-to="${v}" data-dec="${dec}">${fmtNum(v, dec)}</span>`;
  const line = (d, html, cls = "") => `<div class="wr-in${cls ? " " + cls : ""}" style="--d:${d}">${html}</div>`;

  function cardHtml(id) {
    const Y = W.year, s = W.swim, r = W.records;
    if (id === "intro") return `<div class="wr-c wr-intro" data-tone="a">
        ${line(0, `<p class="wr-k">Rytm Wrapped</p>`)}
        ${line(1, `<p class="wr-huge">${Y}</p>`)}
        ${line(2, `<p class="wr-lead">Twój rok w Rytmie${W.partial ? ` <span class="wr-soft">(do ${esc(long(W.end))})</span>` : ""}</p>`)}
        ${line(4, `<p class="wr-soft">Stuknij albo przesuń palcem, żeby przejść dalej.</p>`)}</div>`;
    if (id === "swim") return `<div class="wr-c" data-tone="b">
        ${line(0, `<p class="wr-k">Pływanie</p>`)}
        ${line(1, `<p class="wr-big">${count(s.km, s.km < 100 ? 1 : 0)}<small> km</small></p>`)}
        ${line(2, `<p class="wr-lead">przepłynąłeś w ${count(s.count)} ${plural(s.count, "treningu", "treningach", "treningach")}</p>`)}
        ${line(3, `<div class="wr-tiles"><span><b>${count(s.hours, 1)}</b> h w wodzie</span><span><b>${count(s.days)}</b> ${plural(s.days, "dzień", "dni", "dni")} na basenie</span>${s.longest ? `<span><b>${count(s.longest.dist)}</b> m najdłuższy trening</span>` : ""}</div>`)}
        ${line(5, `<p class="wr-soft">To ${fmtNum(s.meters / 50)} długości basenu 50 m.</p>`)}</div>`;
    if (id === "records") {
      const top = r.top.map((x, i) => `<li class="wr-in" style="--d:${4 + i}"><b>${esc(eventName(x.stroke, x.dist))}</b> <span class="wr-soft">basen ${x.pool} m</span><span class="wr-gain">−${fmtTime(x.gain)} s</span><small>${fmtTime(x.from)} → ${fmtTime(x.to)}</small></li>`).join("");
      return `<div class="wr-c" data-tone="c" data-confetti="${r.count ? 1 : 0}">
        ${line(0, `<p class="wr-k">Rekordy</p>`)}
        ${r.count ? `${line(1, `<p class="wr-big">${count(r.count)}</p>`)}
          ${line(2, `<p class="wr-lead">${plural(r.count, "raz poprawiłeś rekord", "razy poprawiłeś rekordy", "razy poprawiłeś rekordy")} w ${r.events} ${plural(r.events, "konkurencji", "konkurencjach", "konkurencjach")}</p>`)}
          ${line(3, `<p class="wr-soft">Razem szybciej o ${count(r.gain, 2)} s${r.firsts ? ` · ${r.firsts} ${plural(r.firsts, "pierwszy wynik", "pierwsze wyniki", "pierwszych wyników")} w nowych konkurencjach` : ""}</p>`)}
          <ul class="wr-list">${top}</ul>`
        : `${line(1, `<p class="wr-big">${count(r.firsts)}</p>`)}${line(2, `<p class="wr-lead">${plural(r.firsts, "pierwszy wynik", "pierwsze wyniki", "pierwszych wyników")} na tablicy rekordów</p>`)}${line(3, `<p class="wr-soft">Poprawki przyjdą w przyszłym roku.</p>`)}`}</div>`;
    }
    if (id === "stroke") {
      const b = W.stroke.best, max = W.stroke.all[0].pts || 1;
      return `<div class="wr-c" data-tone="d">
        ${line(0, `<p class="wr-k">Najmocniejszy styl</p>`)}
        ${line(1, `<p class="wr-big wr-word">${esc(STROKE_NAME[b.stroke] || b.stroke)}</p>`)}
        ${line(2, `<p class="wr-lead">${count(b.pts)} pkt World Aquatics · ${esc(eventName(b.stroke, b.dist))}, ${fmtTime(b.time)} (basen ${b.pool} m)</p>`)}
        <div class="wr-bars2">${W.stroke.all.map((x, i) => `<div class="wr-in wr-bar2" style="--d:${3 + i};--w:${Math.max(4, Math.round(x.pts / max * 100))}%"><span>${esc(STROKE_NAME[x.stroke] || x.stroke)}</span><i></i><b>${x.pts}</b></div>`).join("")}</div>
        ${line(8, `<p class="wr-soft">Punkty z najlepszego wyniku roku w każdej konkurencji, tabela World Aquatics dla mężczyzn.</p>`)}</div>`;
    }
    if (id === "comps") {
      const recs = W.comps.reduce((a, c) => a + c.records, 0);
      return `<div class="wr-c wr-scrollc" data-tone="e" data-confetti="${recs ? 1 : 0}">
        ${line(0, `<p class="wr-k">Zawody</p>`)}
        ${line(1, `<p class="wr-big">${count(W.comps.length)}</p>`)}
        ${line(2, `<p class="wr-lead">${plural(W.comps.length, "dzień zawodów", "dni zawodów", "dni zawodów")}${recs ? ` · ${recs} ${plural(recs, "rekord", "rekordy", "rekordów")} ze słupka` : ""}</p>`)}
        <ul class="wr-list wr-scroll">${W.comps.map((c, i) => `<li class="wr-in wr-comp" style="--d:${3 + Math.min(i, 6)}"><p><b>${esc(fmtCompDay.format(parseDay(c.date)))}</b>${c.title ? ` <span class="wr-soft">· ${esc(c.title)}</span>` : ""}</p>
          <p class="wr-csum">${compSummary(c)}</p>
          ${c.results.length ? `<ul class="wr-res">${c.results.map(x => `<li><span>${esc(eventName(x.stroke, x.dist))}</span><b>${fmtTime(x.time)}</b>${x.pts != null || x.record ? `<div class="wr-rmeta">${x.pts != null ? `<small>${x.pts} pkt</small>` : ""}${x.record ? `<em>${x.first ? "pierwszy wynik" : x.gain != null ? `rekord −${fmtTime(x.gain)} s` : "rekord"}</em>` : ""}</div>` : ""}</li>`).join("")}</ul>` : ""}</li>`).join("")}</ul></div>`;
    }
    if (id === "habits") {
      const h = W.habitYear;
      return `<div class="wr-c" data-tone="f">
        ${line(0, `<p class="wr-k">Nawyki</p>`)}
        ${line(1, `<p class="wr-big">${count(Math.round(h.avg * 100))}<small> %</small></p>`)}
        ${line(2, `<p class="wr-lead">tyle średnio robiłeś każdego dnia</p>`)}
        ${line(3, `<div class="wr-tiles"><span><b>${count(h.ticks)}</b> ${plural(h.ticks, "zrobiony nawyk", "zrobione nawyki", "zrobionych nawyków")}</span><span><b>${count(h.full)}</b> ${plural(h.full, "pełny dzień", "pełne dni", "pełnych dni")}</span>${h.badges ? `<span><b>${count(h.badges)}</b> ${plural(h.badges, "odznaka", "odznaki", "odznak")}</span>` : ""}</div>`)}
        ${h.best ? line(5, `<p class="wr-soft"><span>Najlepiej szło:</span> <b>${esc(h.best.name)}</b> (${Math.round(h.best.r * 100)}%)</p>`) : ""}</div>`;
    }
    if (id === "mood") {
      const m = W.mood, t = m.top, good = Math.round((m.share.Y + m.share.G) / m.n * 100);
      return `<div class="wr-c" data-tone="h">
        ${line(0, `<p class="wr-k">Nastrój</p>`)}
        ${line(1, `<p class="wr-big wr-word">${esc(t[0].name)}</p>`)}
        ${line(2, `<p class="wr-lead">${t.length > 1 ? "to uczucie zaznaczałeś najczęściej" : "to uczucie zaznaczyłeś w tym roku"}</p>`)}
        ${line(3, `<div class="wr-tiles"><span><b>${count(m.n)}</b> ${plural(m.n, "wpis", "wpisy", "wpisów")}</span><span><b>${count(m.kinds)}</b> ${plural(m.kinds, "nazwane uczucie", "nazwane uczucia", "nazwanych uczuć")}</span><span><b>${count(good)}</b> % przyjemnych</span></div>`)}
        ${t.length > 1 ? line(5, `<p class="wr-soft"><span>Dalej:</span> ${t.slice(1, 4).map(x => `<span>${esc(x.name)}</span>`).join(", ")}</p>`) : ""}</div>`;
    }
    if (id === "habit") {
      const h = W.habit;
      return `<div class="wr-c" data-tone="f">
        ${line(0, `<p class="wr-k">Najdłuższa seria</p>`)}
        ${line(1, `<p class="wr-big">${count(h.len)}<small> ${plural(h.len, "dzień", "dni", "dni")}</small></p>`)}
        ${line(2, `<p class="wr-lead">${esc(h.name)}</p>`)}
        ${line(3, `<p class="wr-soft">od ${esc(long(h.from))} do ${esc(long(h.to))}, bez przerwy</p>`)}</div>`;
    }
    if (id === "sleep") {
      const sl = W.sleep, h = Math.floor(sl.avg / 60), m = sl.avg % 60;
      return `<div class="wr-c" data-tone="g">
        ${line(0, `<p class="wr-k">Sen</p>`)}
        ${line(1, `<p class="wr-big">${count(h)}<small> h </small>${count(m)}<small> min</small></p>`)}
        ${line(2, `<p class="wr-lead">średnio na noc · ${sl.n} ${plural(sl.n, "zapisana noc", "zapisane noce", "zapisanych nocy")}</p>`)}
        ${line(3, `<p class="wr-soft">${sl.enough ? `Najdłużej: ${fmtDur(sl.longest.min)} (${esc(long(sl.longest.date))}).` : "To tylko kilka nocy, więc średnia jest mało pewna."}</p>`)}</div>`;
    }
    if (id === "school") {
      const c = W.school;
      return `<div class="wr-c" data-tone="h" data-confetti="${c.pasek ? 1 : 0}">
        ${line(0, `<p class="wr-k">Szkoła</p>`)}
        ${c.avg != null ? `${line(1, `<p class="wr-big">${count(c.avg, 2)}</p>`)}
          ${line(2, `<p class="wr-lead">przewidywana średnia${c.term ? ` · ${esc(c.term)}` : ""}</p>`)}
          ${line(3, `<p class="wr-pill${c.pasek ? " ok" : ""}">${c.pasek ? "Pasek na świadectwie ✓" : `Do paska (${fmtNum(c.threshold, 2)}) brakuje ${fmtNum(Math.max(0, c.threshold - c.avg), 2)}`}</p>`)}`
        : line(1, `<p class="wr-lead">Średniej jeszcze nie ma.</p>`)}
        ${c.grades ? line(4, `<p class="wr-soft">${c.grades} ${plural(c.grades, "ocena", "oceny", "ocen")} w ${W.year}${c.avgPct != null ? ` · średnio ${fmtNum(c.avgPct, 1)}%` : ""}</p>`) : ""}</div>`;
    }
    if (id === "month") {
      const M = W.month, max = Math.max(1, ...W.months.map(x => x.total));
      const parts = [[M.trainings, "trening", "treningi", "treningów"], [M.events, "wydarzenie", "wydarzenia", "wydarzeń"], [M.tests, "sprawdzian", "sprawdziany", "sprawdzianów"],
        [M.grades, "ocena", "oceny", "ocen"], [M.homework, "zadanie", "zadania", "zadań"], [M.comps, "dzień zawodów", "dni zawodów", "dni zawodów"]].filter(x => x[0]);
      return `<div class="wr-c" data-tone="i">
        ${line(0, `<p class="wr-k">Najbardziej zapchany miesiąc</p>`)}
        ${line(1, `<p class="wr-big wr-word">${esc(M.name)}</p>`)}
        ${line(2, `<p class="wr-lead">${count(M.total)} ${plural(M.total, "wpis", "wpisy", "wpisów")}</p>`)}
        ${line(3, `<p class="wr-soft wr-parts">${parts.map(x => `<span>${x[0]} ${plural(x[0], x[1], x[2], x[3])}</span>`).join("")}</p>`)}
        <div class="wr-months" aria-hidden="true">${W.months.map((x, i) => `<i class="wr-in${x.m === M.m ? " top" : ""}" style="--d:${3 + i * 0.4};--h:${Math.round(x.total / max * 100)}%"></i>`).join("")}</div>
        <div class="wr-mlab" aria-hidden="true" translate="no">${letters().split("").map(c => `<span>${c}</span>`).join("")}</div></div>`;
    }
    if (id === "heat") return `<div class="wr-c" data-tone="j">
        ${line(0, `<p class="wr-k">Cały rok w kratkach</p>`)}
        ${line(1, `<p class="wr-lead">${count(W.heat.active)} ${plural(W.heat.active, "aktywny dzień", "aktywne dni", "aktywnych dni")} z ${W.heat.total}</p>`)}
        <div class="wr-in wr-heatwrap" style="--d:2">${heatSvg()}</div>
        ${line(4, `<p class="wr-soft wr-legend">mniej <i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> więcej · treningi, nawyki, zawody</p>`)}</div>`;
    // outro
    const bits = [s.count ? [fmtNum(s.km, s.km < 100 ? 1 : 0), "km w wodzie"] : null, r.count ? [r.count, plural(r.count, "rekord", "rekordy", "rekordów")] : null,
      W.comps.length ? [W.comps.length, plural(W.comps.length, "dzień zawodów", "dni zawodów", "dni zawodów")] : null, W.habit ? [W.habit.len, "dni najdłuższej serii"] : null,
      [W.heat.active, "aktywnych dni"]].filter(Boolean);
    return `<div class="wr-c wr-outro" data-tone="a">
        ${line(0, `<p class="wr-k">To był ${W.year}</p>`)}
        <div class="wr-sum">${bits.map((b, i) => `<div class="wr-in" style="--d:${1 + i}"><b>${b[0]}</b><span>${esc(b[1])}</span></div>`).join("")}</div>
        ${line(7, `<p class="wr-lead">Do zobaczenia w ${W.year + 1}.</p>`)}
        ${line(8, `<div class="wr-acts"><button type="button" class="wr-btn" data-wr="restart">Od początku</button><button type="button" class="wr-btn primary" data-wr="close">Zamknij</button></div>`)}</div>`;
  }
  function compSummary(c) {
    if (!c.results.length) return "Wyników z tego dnia nie ma w Rekordach.";
    const bits = [`${c.results.length} ${plural(c.results.length, "start", "starty", "startów")}`];
    if (c.records) bits.push(`${c.records} ${plural(c.records, "rekord", "rekordy", "rekordów")}`);
    if (c.best) bits.push(`najlepiej ${eventName(c.best.stroke, c.best.dist)}: ${c.best.pts} pkt`);
    return esc(bits.join(" · "));
  }
  // the year as squares: a column per week (Monday on top), months above
  function heatSvg() {
    const D = W.heat.days, lead = isoDow(D[0].k) - 1, size = 10, gap = 2, cols = Math.ceil((lead + D.length) / 7);
    const w = cols * (size + gap), h = 7 * (size + gap) + 14;
    let rects = "", labels = "";
    D.forEach((d, i) => {
      const p = lead + i, c = Math.floor(p / 7), r = p % 7;
      if (d.k.slice(8) === "01") labels += `<text x="${c * (size + gap)}" y="9" translate="no">${letters()[+d.k.slice(5, 7) - 1]}</text>`;
      rects += `<rect x="${c * (size + gap)}" y="${14 + r * (size + gap)}" width="${size}" height="${size}" rx="2" class="${d.level < 0 ? "lf" : "l" + d.level}" style="--w:${c}"><title>${esc(long(d.k))}</title></rect>`;
    });
    return `<svg class="wr-heat" viewBox="0 0 ${w} ${h}" role="img" aria-label="Aktywność w ${W.year}: ${W.heat.active} aktywnych dni">${labels}${rects}</svg>`;
  }

  /* ---------- the overlay ---------- */
  function open(year) {
    const T = today();
    W = compute(sources(), year || yearFor(T), T);
    cards = cardsOf(W); at = 0;
    let el = $("wrapped");
    if (!el) { el = doc.createElement("div"); el.id = "wrapped"; doc.body.appendChild(el); bind(el); }
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", `Rytm Wrapped ${W.year}`);
    el.innerHTML = `<div class="wr-top"><div class="wr-prog">${cards.map((_, i) => `<span data-i="${i}"><i></i></span>`).join("")}</div>
        <button type="button" class="wr-x" data-wr="close" aria-label="Zamknij podsumowanie">×</button></div>
      <div class="wr-stage">${cards.map((c, i) => `<section class="wr-card" data-card="${c}" data-i="${i}" aria-hidden="true">${cardHtml(c)}</section>`).join("")}</div>
      <div class="wr-nav"><button type="button" class="wr-arrow" data-wr="prev" aria-label="Poprzednia karta">‹</button><span class="wr-count"></span><button type="button" class="wr-arrow" data-wr="next" aria-label="Następna karta">›</button></div>
      <canvas class="wr-confetti" aria-hidden="true"></canvas>`;
    el.hidden = false; doc.body.classList.add("wr-open");
    show(0);
    const x = el.querySelector(".wr-x"); if (x && x.focus) try { x.focus(); } catch (e) {}
    return W;
  }
  function close() {
    const el = $("wrapped"); if (!el) return;
    stopAnim(); el.hidden = true; el.innerHTML = ""; doc.body.classList.remove("wr-open");
  }
  const isOpen = () => { const el = $("wrapped"); return !!(el && !el.hidden); };
  function show(i) {
    const el = $("wrapped"); if (!el) return;
    at = Math.max(0, Math.min(cards.length - 1, i));
    el.querySelectorAll(".wr-card").forEach(c => { const n = +c.dataset.i; c.classList.toggle("on", n === at); c.classList.toggle("left", n < at); c.setAttribute("aria-hidden", String(n !== at)); });
    el.querySelectorAll(".wr-prog span").forEach(s => { const n = +s.dataset.i; s.classList.toggle("done", n < at); s.classList.toggle("cur", n === at); });
    const cnt = el.querySelector(".wr-count"); if (cnt) cnt.textContent = `${at + 1} / ${cards.length}`;
    const card = el.querySelector(`.wr-card[data-i="${at}"]`);
    countUp(card);
    if (card && card.querySelector('[data-confetti="1"]')) confetti();
  }
  const next = () => { if (at < cards.length - 1) show(at + 1); };
  const prev = () => { if (at > 0) show(at - 1); };

  function stopAnim() { if (raf) g.cancelAnimationFrame(raf); if (confettiRaf) g.cancelAnimationFrame(confettiRaf); raf = confettiRaf = 0; }
  function countUp(card) {
    if (raf) { g.cancelAnimationFrame(raf); raf = 0; }
    if (!card) return;
    const els = [...card.querySelectorAll(".wr-num")];
    if (reduced() || !g.requestAnimationFrame) { els.forEach(e => { e.textContent = fmtNum(+e.dataset.to, +e.dataset.dec); }); return; }
    const t0 = (g.performance && g.performance.now()) || Date.now(), dur = 1100;
    els.forEach(e => { e.textContent = fmtNum(0, +e.dataset.dec); });
    const step = t => {
      const p = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - p, 3);
      els.forEach(e => { const to = +e.dataset.to, dec = +e.dataset.dec; e.textContent = fmtNum(p >= 1 ? to : to * ease, dec); });
      raf = p < 1 ? g.requestAnimationFrame(step) : 0;
    };
    raf = g.requestAnimationFrame(step);
  }
  // a burst of confetti from the top (a canvas over the card; nothing is kept)
  function confetti() {
    const el = $("wrapped"), cv = el && el.querySelector(".wr-confetti");
    if (!cv || reduced() || !g.requestAnimationFrame || !cv.getContext) return;
    const ctx = cv.getContext("2d"); if (!ctx) return;
    const dpr = Math.min(2, g.devicePixelRatio || 1), W0 = cv.clientWidth || g.innerWidth || 375, H0 = cv.clientHeight || g.innerHeight || 700;
    cv.width = W0 * dpr; cv.height = H0 * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = ["#3cc3d9", "#e9b03b", "#f3d36e", "#5cc98f", "#ef8a76", "#9085e9", "#ffffff"];
    const parts = Array.from({ length: 150 }, () => ({ x: W0 * (0.15 + Math.random() * 0.7), y: H0 * 0.25 + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 9, vy: -6 - Math.random() * 8, r: 3 + Math.random() * 4, a: Math.random() * 6.3, va: (Math.random() - 0.5) * 0.3, c: colors[Math.floor(Math.random() * colors.length)] }));
    const t0 = (g.performance && g.performance.now()) || Date.now();
    if (confettiRaf) g.cancelAnimationFrame(confettiRaf);
    const step = t => {
      const life = (t - t0) / 2600; ctx.clearRect(0, 0, W0, H0);
      if (life >= 1) { confettiRaf = 0; return; }
      for (const p of parts) {
        p.vy += 0.28; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va;
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - life * life); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore();
      }
      confettiRaf = g.requestAnimationFrame(step);
    };
    confettiRaf = g.requestAnimationFrame(step);
  }

  function bind(el) {
    el.addEventListener("click", e => {
      const b = e.target.closest("[data-wr]");
      if (b) { const a = b.dataset.wr; if (a === "close") close(); else if (a === "next") next(); else if (a === "prev") prev(); else if (a === "restart") show(0); return; }
      if (e.target.closest(".wr-scroll, a, button")) return;           // a list that scrolls: taps stay there
      if (!e.target.closest(".wr-stage")) return;
      const r = el.getBoundingClientRect(), x = e.clientX - r.left;
      if (x < r.width * 0.3) prev(); else next();
    });
    el.addEventListener("touchstart", e => { const t = e.touches[0]; touch = { x: t.clientX, y: t.clientY }; }, { passive: true });
    el.addEventListener("touchend", e => {
      if (!touch) return; const t = e.changedTouches[0], dx = t.clientX - touch.x, dy = t.clientY - touch.y; touch = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) { if (e.cancelable) e.preventDefault(); if (dx < 0) next(); else prev(); }
    });
    doc.addEventListener("keydown", e => {
      if (!isOpen()) return;
      if (e.key === "Escape") close(); else if (e.key === "ArrowRight") next(); else if (e.key === "ArrowLeft") prev();
    });
  }

  // the tile in "Więcej" and the card on Dziś (26.12–15.01)
  function tileText() { return `Podsumowanie roku ${yearFor(today())}`; }
  function widget(T) {
    if (!inSeason(T)) return "";
    const y = yearFor(T);
    return `<section class="panel wr-teaser"><button type="button" class="wr-teasebtn" data-wropen="${y}"><span class="wr-tk">Rytm Wrapped</span><b>Twój ${y} w kartach</b><span class="wr-tgo" aria-hidden="true">›</span></button></section>`;
  }
  function mount() {
    doc.addEventListener("click", e => { const b = e.target.closest("[data-wropen]"); if (b) open(+b.dataset.wropen || undefined); });
  }

  const api = Object.assign({}, core, { attach, setClock, open, close, isOpen, show, next, prev, widget, tileText, mount, current: () => ({ W, cards, at }) });
  g.RytmWrapped = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
