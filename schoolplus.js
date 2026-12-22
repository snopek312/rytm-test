// Rytm: Szkoła — forecasts and pictures (Paczka 5, 21.12.2026). Pure functions (no DOM, nothing saved) used by school.js:
//  • chances: the rest of the term simulated many times (1000×) from my own grades: the average and spread of each subject
//    (pulled towards a wide spread when there are few grades), the usual number of grades per day so far, the weights I get;
//    -> the chance of each final grade, of the pasek, and a fan of the overall average from the worst to the best runs.
//    Honest: with too few grades it says so instead of giving numbers.
//  • the time machine: the averages on any day of the term, and what each grade changed;
//  • the sandbox: made-up grades added to a copy (never saved);
//  • kinds of grades: results by kind (kartkówka, sprawdzian, ...) and the biggest gaps inside a subject;
//  • heavy weeks: the next weeks with tests and competitions, the busy ones marked;
//  • the certificate forecast, the radar of terms I and II, the heat map subjects × months, the colour of the average,
//    and small SVG pictures (sparkline, ring, radar, fan, heat map) as strings.
(function (g) {
  "use strict";
  const SC = g.RytmSchool || (typeof require === "function" ? require("./school.js") : null);
  const { stats, overview, subjectGrades, inRange, parts, gradeOf, addDays, daysBetween, parseDay, dayKey, yearRange, r1, r2 } = SC;

  /* ---------- random numbers with a seed (the same seed = the same runs, for tests) ---------- */
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    const next = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    let spare = null;
    const normal = () => { if (spare != null) { const s = spare; spare = null; return s; } let u = 0, v = 0; while (u === 0) u = next(); v = next();
      const m = Math.sqrt(-2 * Math.log(u)); spare = m * Math.sin(2 * Math.PI * v); return m * Math.cos(2 * Math.PI * v); };
    const poisson = l => { if (l <= 0) return 0; if (l > 30) return Math.max(0, Math.round(l + Math.sqrt(l) * normal())); const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= next(); } while (p > L); return k - 1; };
    return { next, normal, poisson };
  }
  const PRIOR_SD = 15;   // a typical spread of results in percent, used when a subject has few grades

  // what the simulation starts from, per subject: grades so far, average, spread, grades per day, weights
  function subjectModel(state, s, R, T) {
    const list = subjectGrades(state, s.id, R).filter(x => x.date <= T), st = stats(list, state.settings);
    const pts = []; for (const x of list) for (const [p, w] of parts(x, state.settings.retake, false)) pts.push([p, w]);
    let v = 0; if (st.W) for (const [p, w] of pts) v += w * (p - st.avg) * (p - st.avg); v = st.W ? v / st.W : 0;
    const n = list.length, sd = Math.max(5, Math.sqrt((n * v + 2 * PRIOR_SD * PRIOR_SD) / (n + 2)));
    return { s, list, st, n, sd, weights: list.length ? list.map(x => x.w) : [3] };
  }

  // the simulation. o: {runs=1000, seed=1, checkpoints: true}. -> {enough, why, remaining, perDay, subjects:[...], overall:{...}, fan:[...]}
  function chances(state, R, T, o = {}) {
    const runs = o.runs || 1000, rnd = rng(o.seed == null ? 1 : o.seed), set = state.settings;
    const end = R.end, from = T < R.start ? R.start : T;
    const remaining = Math.max(0, daysBetween(from, end)), elapsed = Math.max(14, daysBetween(R.start, from < end ? from : end) + 1);
    const models = state.subjects.map(s => subjectModel(state, s, R, from));
    const withGrades = models.filter(m => m.n > 0), counted = withGrades.filter(m => m.s.counts);
    const total = withGrades.reduce((a, m) => a + m.n, 0);
    const solid = counted.filter(m => m.n >= 3).length;
    const enough = total >= 8 && solid >= 3;
    const why = enough ? null : total < 8 ? `Za mało ocen (${total}) — szanse liczę od 8 ocen.` : "Za mało przedmiotów z co najmniej 3 ocenami — szanse liczę od 3 takich przedmiotów.";
    // checkpoints for the fan: today, then every 7 days, and the last day of the term
    const cps = []; if (remaining > 0) { for (let d = 0; d < remaining; d += 7) cps.push(addDays(from, d)); cps.push(end); } else cps.push(end);
    const hist = models.map(() => [0, 0, 0, 0, 0, 0, 0]), finals = [], fanVals = cps.map(() => []);
    for (let r = 0; r < runs; r++) {
      const perSub = models.map(m => {
        if (!m.n) return null;
        const lam = m.n / elapsed * remaining, k = rnd.poisson(lam), mu = m.st.avg + rnd.normal() * m.sd / Math.sqrt(m.n + 1);
        const extra = [];
        for (let i = 0; i < k; i++) {
          const pct = Math.max(0, Math.min(100, mu + rnd.normal() * m.sd)), w = m.weights[Math.floor(rnd.next() * m.weights.length)];
          extra.push({ d: Math.floor(rnd.next() * remaining) + 1, pct, w });
        }
        extra.sort((a, b) => a.d - b.d);
        return extra;
      });
      // the overall average at each checkpoint and at the end
      cps.forEach((cp, ci) => {
        const day = daysBetween(from, cp);
        let sum = 0, cnt = 0;
        models.forEach((m, i) => {
          if (!m.n) return;
          let W = m.st.W, S = m.st.sum;
          for (const e of perSub[i]) { if (e.d > day) break; W += e.w; S += e.pct * e.w; }
          const gr = gradeOf(S / W, set.th);
          if (ci === cps.length - 1) hist[i][gr]++;
          if (m.s.counts) { sum += gr; cnt++; }
        });
        const avg = cnt ? r2(sum / cnt) : null;
        fanVals[ci].push(avg);
        if (ci === cps.length - 1) finals.push(avg);
      });
    }
    const q = (arr, p) => { const a = arr.filter(x => x != null).sort((x, y) => x - y); if (!a.length) return null; const i = (a.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return r2(a[lo] + (a[hi] - a[lo]) * (i - lo)); };
    const share = f => Math.round(finals.filter(x => x != null && f(x)).length / runs * 100);
    const subjects = models.map((m, i) => {
      if (!m.n) return { s: m.s, n: 0, few: true, now: null, p: null };
      const p = hist[i].map(c => c / runs), at = gg => Math.round(p.slice(gg).reduce((a, b) => a + b, 0) * 100);
      const target = m.s.target || (m.st.grade < 6 ? m.st.grade + 1 : 6), likely = p.indexOf(Math.max(...p));
      return { s: m.s, n: m.n, few: m.n < 3, now: m.st.grade, avg: m.st.avg, p, target, chance: at(target), keep: at(m.st.grade), likely, expect: r1(m.n / elapsed * remaining) };
    });
    const overall = { pasek: share(x => x >= set.pasek), five: share(x => x >= 5), q05: q(finals, .05), q25: q(finals, .25), q50: q(finals, .5), q75: q(finals, .75), q95: q(finals, .95) };
    const fan = cps.map((d, i) => ({ date: d, q05: q(fanVals[i], .05), q25: q(fanVals[i], .25), q50: q(fanVals[i], .5), q75: q(fanVals[i], .75), q95: q(fanVals[i], .95) }));
    return { enough, why, runs, remaining, total, subjects, overall, fan, now: overview(state, { start: R.start, end: from }).avg };
  }

  /* ---------- the time machine ---------- */
  // the days of the slider: from the start of the term to today (or its end)
  function days(R, T) { const out = [], last = T < R.end ? T : R.end; for (let d = R.start; d <= last; d = addDays(d, 1)) out.push(d); return out; }
  function atDay(state, R, day) { const O = overview(state, { start: R.start, end: day }); return { avg: O.avg, pasek: O.pasek, rows: O.rows.map(r => ({ sid: r.s.id, name: r.s.name, avg: r.st.avg, grade: r.st.grade })) }; }
  // each grade with what it changed: the subject's average (pct) and grade, and the overall average
  function effects(state, R) {
    const list = state.grades.filter(x => inRange(x.date, R)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1));
    const out = [], seen = new Set();
    const ov = () => overview(Object.assign({}, state, { grades: state.grades.filter(x => seen.has(x.id)) }), R);
    let before = ov();
    for (const x of list) {
      const sb = stats(subjectGrades(state, x.sid, R).filter(y => seen.has(y.id)), state.settings);
      seen.add(x.id);
      const sa = stats(subjectGrades(state, x.sid, R).filter(y => seen.has(y.id)), state.settings), after = ov();
      out.push({ g: x, subBefore: sb.avg, subAfter: sa.avg, gradeBefore: sb.grade, gradeAfter: sa.grade, avgBefore: before.avg, avgAfter: after.avg,
        dSub: sb.avg == null ? null : r1(sa.avg - sb.avg), dAvg: before.avg == null || after.avg == null ? null : r2(after.avg - before.avg) });
      before = after;
    }
    return out;
  }

  /* ---------- the sandbox ("co jeśli"): a copy with made-up grades; nothing is saved ---------- */
  function withExtra(state, extras, T) {
    const fake = (extras || []).filter(e => e && state.subjects.some(s => s.id === e.sid) && e.pct >= 0 && e.pct <= 100)
      .map((e, i) => ({ id: "sb" + i, sid: e.sid, pct: r1(e.pct), w: e.w || 1, cat: e.cat || "spr", desc: "", date: T, flag: null, plan: null, retake: null, fake: true }));
    return Object.assign({}, state, { grades: state.grades.concat(fake) });
  }

  /* ---------- kinds of grades ---------- */
  const KIND_GEN = { pk: "prac klasowych", spr: "sprawdzianów", kart: "kartkówek", odp: "odpowiedzi", lek: "prac na lekcji", prez: "prezentacji", proj: "projektów", dom: "prac domowych", akt: "aktywności", inne: "innych ocen" };
  const fromKind = id => (id === "spr" ? "ze " : "z ") + KIND_GEN[id];
  function byKind(state, R) {
    const inR = state.grades.filter(x => inRange(x.date, R)), agg = list => ({ n: list.length, avg: list.length ? r1(list.reduce((a, x) => a + x.pct, 0) / list.length) : null });
    const kinds = SC.CATS.map(c => Object.assign({ id: c.id, name: c.name }, agg(inR.filter(x => x.cat === c.id)))).filter(k => k.n);
    const subjects = [], tips = [];
    for (const s of state.subjects) {
      const L = inR.filter(x => x.sid === s.id); if (!L.length) continue;
      const ks = SC.CATS.map(c => Object.assign({ id: c.id, name: c.name }, agg(L.filter(x => x.cat === c.id)))).filter(k => k.n);
      subjects.push({ s, kinds: ks });
      let best = null;
      for (const a of ks) for (const b of ks) if (a.id !== b.id && a.n >= 2 && b.n >= 2 && a.avg < b.avg && (!best || b.avg - a.avg > best.d)) best = { a, b, d: r1(b.avg - a.avg) };
      if (best && best.d >= 8) tips.push({ s, low: best.a.id, high: best.b.id, d: best.d, text: `${s.name}: ${fromKind(best.a.id)} średnio ${Math.round(best.d)} p.p. mniej niż ${fromKind(best.b.id)}.` });
    }
    tips.sort((x, y) => y.d - x.d);
    return { kinds, subjects, tips };
  }

  /* ---------- heavy weeks ---------- */
  const KIND_LOAD = { pk: 3, spr: 2, kart: 1 };
  const monday = k => { const d = parseDay(k), wd = (d.getDay() + 6) % 7; return addDays(k, -wd); };
  // tests: [{date, cat, gid, sid}], events: [dates of competitions]; -> [{start, end, tests:[...], events:[...], score, level 0..3}]
  function heavyWeeks(tests, events, T, n = 8) {
    const m0 = monday(T), out = [];
    for (let i = 0; i < n; i++) {
      const start = addDays(m0, i * 7), end = addDays(start, 6), inW = k => k >= start && k <= end && k >= T;
      // events: a day of competitions as "YYYY-MM-DD", a school day (olympiad, contest, exam) as {date, kind:"szk"}
      const evs = (events || []).map(e => (typeof e === "string" ? { date: e, kind: "zaw" } : e)).filter(e => e && typeof e.date === "string" && inW(e.date));
      const ts = (tests || []).filter(t => t && !t.gid && inW(t.date)), ev = [...new Set(evs.filter(e => e.kind !== "szk").map(e => e.date))], sch = [...new Set(evs.filter(e => e.kind === "szk").map(e => e.date))];
      const score = ts.reduce((a, t) => a + (KIND_LOAD[t.cat] || 1), 0) + ev.length * 2 + sch.length * 2;
      out.push({ start, end, tests: ts, events: ev, school: sch, score, level: score >= 6 || ts.length >= 3 ? 3 : score >= 3 ? 2 : score > 0 ? 1 : 0 });
    }
    return out;
  }

  /* ---------- the certificate forecast (not the official form: a card in the app's style) ---------- */
  function certificate(state, R, ch) {
    const O = overview(state, R), bySid = {}; if (ch) for (const x of ch.subjects) bySid[x.s.id] = x;
    const rows = O.rows.filter(r => r.st.grade).map(r => { const c = bySid[r.s.id]; const gr = c && c.p && !c.few && ch.enough ? c.likely : r.st.grade; return { s: r.s, grade: gr, now: r.st.grade, counts: r.s.counts }; });
    const cnt = rows.filter(r => r.counts), avg = cnt.length ? r2(cnt.reduce((a, r) => a + r.grade, 0) / cnt.length) : null;
    return { rows, avg, pasek: avg != null && avg >= state.settings.pasek };
  }

  /* ---------- radar (terms I and II) and heat map (subjects × months) ---------- */
  function radar(state, y0) {
    const Y = yearRange(y0, state.settings.semEnd);
    return state.subjects.map(s => ({ s, I: stats(subjectGrades(state, s.id, Y.I), state.settings).avg, II: stats(subjectGrades(state, s.id, Y.II), state.settings).avg }))
      .filter(r => r.I != null || r.II != null);
  }
  const MONTHS = ["wrz", "paź", "lis", "gru", "sty", "lut", "mar", "kwi", "maj", "cze"];
  function heatmap(state, y0) {
    const months = MONTHS.map((name, i) => { const m = (8 + i) % 12, y = i < 4 ? y0 : y0 + 1, mm = String(m + 1).padStart(2, "0"), last = new Date(y, m + 1, 0).getDate();
      return { name, start: `${y}-${mm}-01`, end: `${y}-${mm}-${String(last).padStart(2, "0")}` }; });
    const rows = state.subjects.map(s => ({ s, cells: months.map(M => { const st = stats(subjectGrades(state, s.id, M), state.settings); return st.n ? { avg: r1(st.avg), grade: st.grade, n: st.n } : null; }) }))
      .filter(r => r.cells.some(Boolean));
    return { months, rows };
  }

  /* ---------- the colour that follows the average: orange → turquoise → gold ---------- */
  // orange up to 3,0, turquoise from 4,0 to the pasek (4,75), gold from 5,0; smooth in between
  const STOPS = [[3.0, [240, 149, 79]], [4.0, [60, 195, 217]], [4.75, [60, 195, 217]], [5.0, [233, 176, 59]]];
  function accentFor(avg) {
    if (avg == null) return "#3cc3d9";
    const a = Math.max(STOPS[0][0], Math.min(STOPS[STOPS.length - 1][0], avg));
    let i = 0; while (i < STOPS.length - 2 && a > STOPS[i + 1][0]) i++;
    const [x0, c0] = STOPS[i], [x1, c1] = STOPS[i + 1], t = (a - x0) / (x1 - x0);
    return "#" + c0.map((v, k) => Math.round(v + (c1[k] - v) * t).toString(16).padStart(2, "0")).join("");
  }

  /* ---------- small pictures (SVG strings) ---------- */
  const fx = v => (Math.round(v * 10) / 10).toString();
  function sparkSvg(pcts, w = 84, h = 26) {
    if (!pcts.length) return "";
    const L = pcts.slice(-10), step = L.length > 1 ? (w - 6) / (L.length - 1) : 0, y = p => fx(h - 3 - (p / 100) * (h - 6));
    const pts = L.map((p, i) => `${fx(3 + i * step)},${y(p)}`);
    return `<svg class="sc-spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline class="sc-spl" points="${pts.join(" ")}" pathLength="100"/>${L.map((p, i) => `<circle cx="${fx(3 + i * step)}" cy="${y(p)}" r="2.2" class="sc-spd g${gradeOf(p)}"/>`).join("")}</svg>`;
  }
  function ringSvg(pct, size = 46) {
    const r = size / 2 - 4, c = 2 * Math.PI * r, v = pct == null ? 0 : Math.max(0, Math.min(100, pct));
    return `<svg class="sc-ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><circle class="sc-ring-t" cx="${size / 2}" cy="${size / 2}" r="${fx(r)}"/><circle class="sc-ring-v g${gradeOf(v)}" cx="${size / 2}" cy="${size / 2}" r="${fx(r)}" stroke-dasharray="${fx(c)}" stroke-dashoffset="${fx(c * (1 - v / 100))}" style="--c:${fx(c)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`;
  }
  function radarSvg(rows, size = 300) {
    const n = rows.length; if (n < 3) return "";
    const c = size / 2, R = c - 44, ang = i => -Math.PI / 2 + i * 2 * Math.PI / n, P = (i, v) => [c + Math.cos(ang(i)) * R * v / 100, c + Math.sin(ang(i)) * R * v / 100];
    const ring = v => rows.map((_, i) => P(i, v).map(fx).join(",")).join(" ");
    const poly = k => rows.some(r => r[k] != null) ? `<polygon class="sc-rd-${k}" points="${rows.map((r, i) => P(i, r[k] == null ? 0 : r[k]).map(fx).join(",")).join(" ")}" pathLength="100"/>` : "";
    const lab = rows.map((r, i) => { const [x, y] = P(i, 118), a = Math.abs(x - c) < 6 ? "middle" : x > c ? "start" : "end"; return `<text x="${fx(x)}" y="${fx(y + 4)}" text-anchor="${a}" translate="no">${r.s.name.length > 12 ? r.s.name.slice(0, 11) + "…" : r.s.name}</text>`; }).join("");
    return `<svg class="sc-radar" viewBox="0 0 ${size} ${size}" role="img" aria-label="Radar przedmiotów">${[40, 55, 70, 85, 100].map(v => `<polygon class="sc-rd-grid" points="${ring(v)}"/>`).join("")}${rows.map((_, i) => `<line class="sc-rd-grid" x1="${c}" y1="${c}" x2="${fx(P(i, 100)[0])}" y2="${fx(P(i, 100)[1])}"/>`).join("")}${poly("I")}${poly("II")}${lab}</svg>`;
  }
  // the fan: bands 5–95% and 25–75% of the overall average over the coming weeks, the median as a line
  function fanSvg(fan, now, w = 320, h = 150) {
    const pts = fan.filter(f => f.q50 != null); if (!pts.length) return "";
    const vals = pts.flatMap(f => [f.q05, f.q95]).concat(now == null ? [] : [now]), lo = Math.max(1, Math.floor((Math.min(...vals) - 0.15) * 4) / 4), hi = Math.min(6, Math.ceil((Math.max(...vals) + 0.15) * 4) / 4);
    const X = i => 30 + (pts.length > 1 ? i * (w - 40) / (pts.length - 1) : (w - 40) / 2), Y = v => 8 + (hi - v) / (hi - lo || 1) * (h - 28);
    const band = (a, b) => pts.map((f, i) => `${fx(X(i))},${fx(Y(f[b]))}`).join(" ") + " " + pts.map((f, i) => `${fx(X(i))},${fx(Y(f[a]))}`).reverse().join(" ");
    const ticks = []; for (let v = Math.ceil(lo * 2) / 2; v <= hi + 1e-9; v += 0.5) ticks.push(v);
    return `<svg class="sc-fan" viewBox="0 0 ${w} ${h}" role="img" aria-label="Wachlarz scenariuszy średniej">${ticks.map(v => `<line class="sc-fan-g" x1="30" x2="${w - 10}" y1="${fx(Y(v))}" y2="${fx(Y(v))}"/><text x="24" y="${fx(Y(v) + 3)}" text-anchor="end">${v.toFixed(1).replace(".", ",")}</text>`).join("")}
      <polygon class="sc-fan-out" points="${band("q05", "q95")}"/><polygon class="sc-fan-in" points="${band("q25", "q75")}"/>
      <polyline class="sc-fan-mid" points="${pts.map((f, i) => `${fx(X(i))},${fx(Y(f.q50))}`).join(" ")}" pathLength="100"/></svg>`;
  }

  const core = { rng, chances, days, atDay, effects, withExtra, byKind, KIND_GEN, heavyWeeks, monday, certificate, radar, heatmap, MONTHS, accentFor, sparkSvg, ringSvg, radarSvg, fanSvg };
  g.RytmSchoolPlus = core;
  if (typeof module !== "undefined" && module.exports) module.exports = core;
})(typeof window !== "undefined" ? window : globalThis);
