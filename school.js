// Rytm: school ("Szkoła") — grades in percent, with the limits of a percent-based school:
//   1–39 → 1, 40–54 → 2, 55–69 → 3, 70–84 → 4, 85–94 → 5, 95–100 → 6 (the limits can be changed in the settings).
// Each grade: subject, percent, weight 1–10, kind (praca klasowa, sprawdzian, kartkówka, ...), description, date, and optionally:
// a mark for the analysis ("ok" or "zle" — I do not like it), a planned retake percent (only for "what if") and a
// real retake percent (counted by the school rule: replaces the grade, both count, or the better one counts).
// The average of a subject is the weighted average of the percents; the predicted final grade comes from the same
// limits. The school year runs 1 September – 30 June; the first term ends on a day set in the settings.
// Saved state (one record): {v:1, subjects:[...], grades:[...], tests:[...], settings:{...}}
(function (g) {
  "use strict";

  /* ================= core (no DOM) ================= */
  const DAY = /^\d{4}-\d{2}-\d{2}$/;
  const MD = /^\d{2}-\d{2}$/;
  const SUBJECTS = ["Biologia", "Biznes i zarządzanie", "Chemia", "Edukacja obywatelska", "Edukacja zdrowotna", "Fizyka", "Geografia",
    "Historia", "Informatyka", "Język angielski", "Język hiszpański", "Język polski", "Matematyka", "Wychowanie fizyczne"];
  const EXTENDED = ["Matematyka", "Fizyka", "Informatyka"];
  // the kinds as in the school's e-register (praca klasowa 8 is the heaviest); "inne" must stay last (the fallback)
  const CATS = [{ id: "pk", name: "Praca klasowa", w: 8 }, { id: "spr", name: "Sprawdzian", w: 5 }, { id: "kart", name: "Kartkówka", w: 3 },
    { id: "odp", name: "Odpowiedź", w: 2 }, { id: "lek", name: "Praca na lekcji", w: 2 }, { id: "prez", name: "Prezentacja", w: 3 }, { id: "proj", name: "Projekt", w: 3 },
    { id: "dom", name: "Praca domowa", w: 1 }, { id: "akt", name: "Aktywność", w: 1 }, { id: "inne", name: "Inne", w: 1 }];
  const GRADE_NAMES = ["", "niedostateczny", "dopuszczający", "dostateczny", "dobry", "bardzo dobry", "celujący"];
  const RETAKE = ["replace", "both", "max"];
  const DEFAULT_SETTINGS = { th: [40, 55, 70, 85, 95], retake: "replace", semEnd: "01-31", pasek: 4.75,
    catW: Object.fromEntries(CATS.map(c => [c.id, c.w])) };
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const pad = n => String(n).padStart(2, "0");
  const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseDay = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d, 12); };
  const addDays = (k, n) => { const d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d); };
  const daysBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 864e5);
  const r1 = x => Math.round(x * 10) / 10;
  const r2 = x => Math.round(x * 100) / 100;
  const slug = name => "s-" + String(name).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function defaults() {
    return { v: 1, subjects: SUBJECTS.map(n => ({ id: slug(n), name: n, ext: EXTENDED.includes(n), counts: true, target: null })),
      grades: [], tests: [], settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)) };
  }
  const num = (v, lo, hi) => (typeof v === "number" && isFinite(v) && v >= lo && v <= hi ? v : null);
  const intIn = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null);
  const str = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");
  // anything saved (or loaded from a backup) -> a clean state; missing parts get the defaults
  function normalize(raw) {
    const o = raw && typeof raw === "object" ? raw : null;
    if (!o) return defaults();
    const D = DEFAULT_SETTINGS, si = o.settings && typeof o.settings === "object" ? o.settings : {};
    const th = Array.isArray(si.th) && si.th.length === 5 && si.th.every((x, i, a) => num(x, 1, 100) != null && (i === 0 || x > a[i - 1])) ? si.th.slice() : D.th.slice();
    const catW = {}; for (const c of CATS) catW[c.id] = intIn(si.catW && si.catW[c.id], 1, 10) || D.catW[c.id];
    const settings = { th, retake: RETAKE.includes(si.retake) ? si.retake : D.retake, semEnd: MD.test(si.semEnd || "") ? si.semEnd : D.semEnd,
      pasek: num(si.pasek, 1, 6) || D.pasek, catW };
    const seen = new Set();
    const subjects = (Array.isArray(o.subjects) ? o.subjects : defaults().subjects).filter(s => s && typeof s.id === "string" && typeof s.name === "string" && s.name.trim() && !seen.has(s.id) && seen.add(s.id))
      .map(s => ({ id: s.id, name: s.name.trim().slice(0, 60), ext: !!s.ext, counts: s.counts !== false, target: intIn(s.target, 1, 6) }));
    const ids = new Set(subjects.map(s => s.id)), gids = new Set();
    const grades = (Array.isArray(o.grades) ? o.grades : []).filter(x => x && typeof x.id === "string" && !gids.has(x.id) && ids.has(x.sid) && num(x.pct, 0, 100) != null && DAY.test(x.date || "") && gids.add(x.id))
      .map(x => ({ id: x.id, sid: x.sid, pct: r1(x.pct), w: intIn(x.w, 1, 10) || 1, cat: CATS.some(c => c.id === x.cat) ? x.cat : "inne", desc: str(x.desc, 200), date: x.date,
        flag: x.flag === "ok" || x.flag === "zle" ? x.flag : null, plan: num(x.plan, 0, 100) == null ? null : r1(x.plan), retake: num(x.retake, 0, 100) == null ? null : r1(x.retake) }));
    const tids = new Set();
    const tests = (Array.isArray(o.tests) ? o.tests : []).filter(t => t && typeof t.id === "string" && !tids.has(t.id) && ids.has(t.sid) && DAY.test(t.date || "") && tids.add(t.id))
      .map(t => ({ id: t.id, sid: t.sid, date: t.date, cat: CATS.some(c => c.id === t.cat) ? t.cat : "spr", w: intIn(t.w, 1, 10) || 1, topic: str(t.topic, 200), gid: typeof t.gid === "string" && gids.has(t.gid) ? t.gid : null, retake: t.retake === true }));
    return { v: 1, subjects, grades, tests, settings };
  }

  // percent -> grade 1..6 by the school's limits
  // 0 none, 1 the pasek (≥ 4,75 by default), 2 ≥ 5,0, 3 ≥ 5,2
  const avgTier = (avg, pasek = DEFAULT_SETTINGS.pasek) => (avg == null ? 0 : avg >= 5.2 ? 3 : avg >= 5 ? 2 : avg >= pasek ? 1 : 0);
  function gradeOf(pct, th = DEFAULT_SETTINGS.th) {
    if (pct == null) return null;
    let gr = 1; for (let i = 0; i < th.length; i++) if (pct >= th[i]) gr = i + 2;
    return gr;
  }
  const lowerLimit = (grade, th) => (grade <= 1 ? 0 : th[grade - 2]);

  /* periods: the school year (1.09 – 30.06) and its two terms; July and August belong to the year that just ended */
  function schoolYearOf(k) { const d = parseDay(k), m = d.getMonth() + 1; return m >= 9 ? d.getFullYear() : d.getFullYear() - 1; }
  function yearRange(y0, semEnd = DEFAULT_SETTINGS.semEnd) {
    const end1 = `${y0 + 1}-${semEnd}`;
    return { y0, start: `${y0}-09-01`, end: `${y0 + 1}-06-30`, label: `Rok ${y0}/${String(y0 + 1).slice(2)}`,
      I: { start: `${y0}-09-01`, end: end1 }, II: { start: addDays(end1, 1), end: `${y0 + 1}-06-30` } };
  }
  function range(y0, part, semEnd) { const Y = yearRange(y0, semEnd); return part === "I" ? Y.I : part === "II" ? Y.II : { start: Y.start, end: Y.end }; }
  function termOf(k, semEnd) { const Y = yearRange(schoolYearOf(k), semEnd); return k <= Y.I.end ? "I" : "II"; }
  const inRange = (k, R) => k >= R.start && k <= R.end;

  // what a grade adds to the weighted average: [[percent, weight], ...]; plan = use the planned retake ("what if")
  function parts(gr, rule, plan) {
    const r = plan && gr.plan != null ? gr.plan : gr.retake;
    if (r == null) return [[gr.pct, gr.w]];
    if (rule === "both") return [[gr.pct, gr.w], [r, gr.w]];
    if (rule === "max") return [[Math.max(gr.pct, r), gr.w]];
    return [[r, gr.w]];
  }
  // a subject's grades -> weighted average, predicted grade, how far to the next grade
  function stats(grades, settings, o = {}) {
    const th = settings.th; let W = 0, sum = 0;
    const plan = typeof o.plan === "function" ? o.plan : (o.plan ? () => true : () => false);
    for (const gr of grades) for (const [p, w] of parts(gr, settings.retake, plan(gr))) { W += w; sum += p * w; }
    const avg = W ? sum / W : null, grade = gradeOf(avg, th);
    const next = grade && grade < 6 ? grade + 1 : null;
    return { n: grades.length, W, sum, avg, grade, next, need: next ? lowerLimit(next, th) - avg : null };
  }
  // the percent needed on n more grades of weight w (all equal) to reach the target grade
  function required(st, target, w, settings, n = 1) {
    const T = lowerLimit(target, settings.th);
    const pct = st.W ? (T * (st.W + n * w) - st.sum) / (n * w) : T;
    return { pct, possible: pct <= 100, free: pct <= 0, T };
  }
  // the fewest grades of weight w (at 100% each, up to 10) that still reach the target; null if not even 10
  function gradesNeeded(st, target, w, settings) {
    for (let n = 1; n <= 10; n++) if (required(st, target, w, settings, n).possible) return n;
    return null;
  }
  const subjectGrades = (state, sid, R) => state.grades.filter(x => x.sid === sid && (!R || inRange(x.date, R))).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  // all subjects in a period: stats, and the average of the predicted final grades (subjects that count and have grades)
  function overview(state, R, o = {}) {
    const rows = state.subjects.map(s => ({ s, st: stats(subjectGrades(state, s.id, R), state.settings, o) }));
    const counted = rows.filter(r => r.s.counts && r.st.grade);
    const avg = counted.length ? counted.reduce((a, r) => a + r.st.grade, 0) / counted.length : null;
    return { rows, avg: avg == null ? null : r2(avg), counted: counted.length, pasek: avg != null && r2(avg) >= state.settings.pasek };
  }
  // the grades marked "zle", each with what a retake would give: to its plan, or else to the lower limit of the next grade
  function ranking(state, R) {
    const out = [];
    for (const gr of state.grades) {
      if (gr.flag !== "zle" || (R && !inRange(gr.date, R))) continue;
      const own = gradeOf(gr.pct, state.settings.th);
      const target = gr.plan != null ? gr.plan : own < 6 ? lowerLimit(own + 1, state.settings.th) : null;
      if (target == null) continue;
      const list = subjectGrades(state, gr.sid, R);
      const before = stats(list, state.settings);
      const after = stats(list.map(x => (x.id === gr.id ? Object.assign({}, x, { retake: target }) : x)), state.settings);
      out.push({ g: gr, target, before, after, dAvg: (after.avg || 0) - (before.avg || 0), dGrade: (after.grade || 0) - (before.grade || 0) });
    }
    return out.sort((a, b) => b.dGrade - a.dGrade || b.dAvg - a.dAvg);
  }
  // the average of predicted final grades over time: one point per day with a new grade
  function trend(state, R) {
    const dates = [...new Set(state.grades.filter(x => inRange(x.date, R)).map(x => x.date))].sort();
    return dates.map(d => ({ date: d, avg: overview(state, { start: R.start, end: d }).avg }));
  }
  // announced tests by day (20.12.2026): only today's and later ones, one group per day that has a test:
  // "Dziś", "Jutro", then "wtorek, 22.12". -> [{key, label, date, items}] in date order. recentTests: the last `days` days.
  const WEEKDAYS = ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"];
  function dayLabel(T, k) {
    const n = daysBetween(T, k), d = parseDay(k);
    return n === 0 ? "Dziś" : n === 1 ? "Jutro" : `${WEEKDAYS[d.getDay()]}, ${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
  }
  const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  function testGroups(tests, T) {
    const out = [], at = {};
    for (const t of (tests || []).filter(t => t && !t.gid && daysBetween(T, t.date) >= 0).sort(byDate)) {
      if (!at[t.date]) { at[t.date] = { key: t.date, label: dayLabel(T, t.date), date: t.date, items: [] }; out.push(at[t.date]); }
      at[t.date].items.push(t);
    }
    return out;
  }
  function recentTests(tests, T, days = 7) {
    return (tests || []).filter(t => { const n = t ? daysBetween(T, t.date) : 0; return n < 0 && n >= -days; }).sort((a, b) => -byDate(a, b));
  }
  const core = { WEEKDAYS, dayLabel, testGroups, recentTests, SUBJECTS, EXTENDED, CATS, GRADE_NAMES, DEFAULT_SETTINGS, defaults, normalize, avgTier, gradeOf, lowerLimit, schoolYearOf, yearRange, range, termOf, inRange,
    parts, stats, required, gradesNeeded, subjectGrades, overview, ranking, trend, slug, dayKey, parseDay, addDays, daysBetween, r1, r2, newId };

  /* ================= view ================= */
  const doc = g.document;
  if (!doc) { g.RytmSchool = core; if (typeof module !== "undefined" && module.exports) module.exports = core; return; }
  const $ = id => doc.getElementById(id);
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const f1 = x => (x == null ? "–" : r1(x).toFixed(1).replace(".", ","));
  const f0 = x => (x == null ? "–" : String(Math.round(x)));
  const f2 = x => (x == null ? "–" : x.toFixed(2).replace(".", ","));
  const pctTxt = x => (x == null ? "–" : (Number.isInteger(x) ? String(x) : f1(x)) + "%");
  const fmtDay = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long" });
  const fmtShort = new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "short" });
  const dayTxt = k => fmtDay.format(parseDay(k));
  const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return n === 1 ? one : (a >= 2 && a <= 4 && (b < 12 || b > 14)) ? few : many; };
  const catName = id => (CATS.find(c => c.id === id) || CATS[CATS.length - 1]).name;
  const TERM_NAME = { I: "I półrocze", II: "II półrocze", rok: "cały rok" };
  const RETAKE_NAME = { replace: "poprawa zastępuje ocenę", both: "liczą się obie oceny", max: "liczy się lepsza z dwóch" };
  const when = n => (n === 0 ? "dziś" : n === 1 ? "jutro" : n === 2 ? "pojutrze" : n > 0 ? `za ${n} ${plural(n, "dzień", "dni", "dni")}` : n === -1 ? "wczoraj" : `${-n} ${plural(-n, "dzień", "dni", "dni")} temu`);

  // Paczka 5 (21.12.2026): forecasts (schoolplus.js), photos (photos.js), the new look and short animations
  const SP = () => g.RytmSchoolPlus, PH = () => g.RytmPhotos;
  const still = () => !!(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  let version = 0, memo = {}, entering = false;
  const memoOf = (k, f) => { if (!memo[k] || memo[k].v !== version) memo[k] = { v: version, x: f() }; return memo[k].x; };
  let S = defaults(), P = null, now = () => new Date();
  const tierSeen = {};
  const TABS = ["przedmioty", "analiza", "wykresy", "sprawdziany", "zadania"];
  const ui = { tab: "przedmioty", term: null, y0: null, sid: null, gid: null, sheet: null, chartSid: null, anFilter: "all", setOpen: false,
    sandbox: null, sb: { sid: null, pct: 80, cat: "spr" }, tm: false, tmDay: null, justAdded: null, levelUp: null, enter: false, iconOnce: null };
  let charts = [];
  const today = () => dayKey(now());
  const canWrite = () => !!(P && P.writable && P.writable());
  const sub = id => S.subjects.find(s => s.id === id);
  const gradeById = id => S.grades.find(x => x.id === id);
  function curRange() {
    if (ui.y0 == null) ui.y0 = schoolYearOf(today());
    if (!ui.term) { const Y = yearRange(ui.y0, S.settings.semEnd); ui.term = inRange(today(), Y) ? termOf(today(), S.settings.semEnd) : "rok"; }
    return range(ui.y0, ui.term, S.settings.semEnd);
  }
  const say = () => (g.Rytm && g.Rytm.notify) || { info() {}, error() {} };

  function attach(persist) { P = persist || null; S = normalize(P && P.load ? P.load() : null); render(); }
  function exportState() { return JSON.parse(JSON.stringify(S)); }
  // the whole school record is written at once; the screen shows the change now, the message comes only after the
  // store confirmed the save; if writing is off, the screen goes back to what is stored
  // other screens that show school data (the calendar, Nauka) are told after every change, also after "Cofnij"
  const changed = () => { if (P && P.onChange) try { P.onChange(); } catch (e) {} };
  function save(next, okText, undoTo, onOk) {
    if (!P || !P.save) return false;
    const prev = S; version++;
    S = normalize(next);
    let res;
    try { res = { ok: true, saved: P.save(exportState()) }; }
    catch (e) { S = normalize(P.load ? P.load() : prev); render(); changed(); return false; }
    render(); changed();
    if (okText && P.whenSaved) P.whenSaved(res, () => { say().info(okText, undoTo ? { action: { label: "Cofnij", fn: () => save(undoTo, "Cofnięto.") } } : undefined); if (onOk) onOk(); });
    return true;
  }

  /* ---------- small pieces ---------- */
  // subject icons (Paczka 5): drawn lines; when a subject is opened its icon moves once (an atom turns, a chart draws itself,
  // a cursor blinks…), never in a loop
  const ICONS = {
    atom: '<ellipse cx="12" cy="12" rx="9" ry="3.6"/><g class="ic-a"><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)"/></g><circle cx="12" cy="12" r="1.6" class="ic-f"/>',
    chart: '<path d="M4 20V4M4 20h16"/><polyline class="ic-d" points="6,16 10,11 13,13 19,6" pathLength="100"/>',
    cursor: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10l3 2-3 2"/><path class="ic-b" d="M12 15h5"/>',
    flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><circle class="ic-u" cx="12" cy="16" r="1.3"/>',
    leaf: '<g class="ic-g"><path d="M5 19c0-8 6-14 15-14 0 9-6 15-14 15"/><path d="M5 19l8-8"/></g>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><ellipse class="ic-r" cx="12" cy="12" rx="4" ry="9"/>',
    glass: '<g class="ic-h"><path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/></g>',
    bubble: '<g class="ic-p"><path d="M4 5h16v10H9l-5 4z"/><path d="M8 9h8M8 12h5"/></g>',
    book: '<path d="M12 6c-2-1.5-5-2-8-1.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5c-3-.5-6 0-8 1.5z"/><path class="ic-d" d="M12 6v14" pathLength="100"/>',
    ball: '<g class="ic-j"><circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/></g>',
    heart: '<path class="ic-p" d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
    star: '<path class="ic-p" d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>' };
  function iconKey(name) {
    const n = String(name).toLowerCase();
    return /wychowanie fiz|^wf/.test(n) ? "ball" : /fiz/.test(n) ? "atom" : /inform/.test(n) ? "cursor" : /mat|biznes|ekonom/.test(n) ? "chart" : /chem/.test(n) ? "flask"
      : /bio/.test(n) ? "leaf" : /geo/.test(n) ? "globe" : /hist|wos|obywat/.test(n) ? "glass" : /polski/.test(n) ? "book" : /język|jezyk|angiel|hiszp|niem|franc|ros/.test(n) ? "bubble"
      : /zdrow/.test(n) ? "heart" : "star";
  }
  const icon = (s, anim) => `<svg class="sc-ic ic-${iconKey(s.name)}${anim ? " anim" : ""}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[iconKey(s.name)]}</svg>`;
  // numbers like a car's odometer: when a shown number changes, its digits roll to the new ones (not with "Ogranicz ruch")
  const odoLast = {};
  function odometers(root) {
    const anim = !still() && typeof g.requestAnimationFrame === "function";
    for (const el of root.querySelectorAll("[data-od]")) {
      const k = el.dataset.od, to = el.textContent, from = odoLast[k]; odoLast[k] = to;
      if (!anim || from == null || from === to || from.length !== to.length) continue;
      // the text stays the real number (for reading aloud, copying, translating); the rolling digits are drawn by CSS (::before)
      let col = g.getComputedStyle ? g.getComputedStyle(el).color : ""; if (!col || /rgba\(0, 0, 0, 0\)|transparent/.test(col)) col = "var(--sc-acc)";
      el.style.setProperty("--od-col", col);
      el.innerHTML = [...to].map((ch, i) => (/\d/.test(ch) && /\d/.test(from[i]) && ch !== from[i] ? `<span class="od-c" data-t="${ch}" style="--d:${from[i]}">${ch}</span>` : esc(ch))).join("");
      g.requestAnimationFrame(() => g.requestAnimationFrame(() => { for (const c of el.querySelectorAll(".od-c")) c.style.setProperty("--d", c.dataset.t); }));
      setTimeout(() => { if (el.isConnected && el.querySelector(".od-c") && el.textContent === to) el.textContent = to; }, 800);
    }
  }
  const gcls = gr => `g-${gr || 0}`;
  function chip(x) {
    if (x.fake) { const gr = gradeOf(x.pct, S.settings.th); return `<button type="button" class="sc-chip fake ${gcls(gr)}${ui.justAdded === x.id ? " sc-new" : ""}" data-scact="sbDel" data-i="${x.id.slice(2)}" aria-label="${esc(`Wymyślona ocena ${pctTxt(x.pct)} — usuń`)}"><b>${gr}</b><small>${pctTxt(x.pct)}</small><i class="sc-w" aria-hidden="true">${x.w}</i></button>`; }
    const st = S.settings, eff = parts(x, st.retake, false), shown = x.retake != null ? eff[eff.length - 1][0] : x.pct, gr = gradeOf(shown, st.th);
    const tip = `<span class="sc-tip" role="tooltip"><b>${esc(catName(x.cat))} · waga ${x.w}</b><span>${pctTxt(x.pct)} → ${gradeOf(x.pct, st.th)} (${GRADE_NAMES[gradeOf(x.pct, st.th)]})${x.retake != null ? `<br>poprawa: ${pctTxt(x.retake)} → ${gradeOf(x.retake, st.th)}` : ""}</span><span>${esc(dayTxt(x.date))}</span>${x.desc ? `<span class="sc-tipd">${esc(x.desc)}</span>` : ""}</span>`;
    return `<button type="button" class="sc-chip ${gcls(gr)}${x.flag ? " f-" + x.flag : ""}${x.retake != null ? " has-retake" : ""}${ui.gid === x.id ? " open" : ""}${ui.justAdded === x.id ? " sc-new" : ""}" data-scact="chip" data-gid="${x.id}"
      aria-label="${esc(`${catName(x.cat)}, waga ${x.w}: ${pctTxt(x.pct)}, ocena ${gradeOf(x.pct, st.th)}${x.desc ? ", " + x.desc : ""}`)}" aria-expanded="${ui.gid === x.id}"><b>${gr}</b><small>${pctTxt(shown)}</small><i class="sc-w" aria-hidden="true">${x.w}</i>${tip}</button>`;
  }
  function meter(avg) {
    const th = S.settings.th;
    return `<div class="sc-meter" aria-hidden="true"><div class="sc-fill ${gcls(gradeOf(avg, th))}" style="width:${avg == null ? 0 : Math.max(1, Math.min(100, avg))}%"></div>${th.map((t, i) => `<i style="left:${t}%"><span>${i + 2}</span></i>`).join("")}</div>`;
  }
  function needTxt(st) {
    if (st.avg == null) return "brak ocen";
    return st.next ? `do ${st.next} brakuje ${f1(st.need)} pkt` : "najwyższa ocena";
  }
  function gradeDetail(x) {
    const st = S.settings, dis = canWrite() ? "" : "disabled", g0 = gradeOf(x.pct, st.th);
    return `<div class="sc-gdet" id="scGdet">
      <p><strong class="${gcls(g0)}-t">${pctTxt(x.pct)} → ${g0} (${GRADE_NAMES[g0]})</strong> · waga ${x.w} · ${esc(catName(x.cat))} · ${esc(dayTxt(x.date))}</p>
      ${x.desc ? `<p class="sc-desc">${esc(x.desc)}</p>` : ""}
      ${x.retake != null ? `<p class="meta">Poprawa: ${pctTxt(x.retake)} → ${gradeOf(x.retake, st.th)} (${RETAKE_NAME[st.retake]}).</p>` : ""}
      <div class="actions">
        <button type="button" class="chip sc-flag ok" data-scact="flag" data-f="ok" data-gid="${x.id}" aria-pressed="${x.flag === "ok"}" ${dis}>✓ Okej</button>
        <button type="button" class="chip sc-flag zle" data-scact="flag" data-f="zle" data-gid="${x.id}" aria-pressed="${x.flag === "zle"}" ${dis}>✗ Nie podoba mi się</button>
        <button type="button" class="btn" data-scact="edit" data-gid="${x.id}" ${dis}>Edytuj</button>
        <button type="button" class="btn" data-scact="retake" data-gid="${x.id}" ${dis}>${x.retake != null ? "Zmień poprawę" : "Poprawa"}</button>
      </div>${PH() && PH().thumbs ? `<div class="sc-ph"><span class="k">Zdjęcie pracy</span>${PH().thumbs(PH().forGrade(x.id), { add: { gid: x.id, sid: x.sid, date: x.date } })}</div>` : ""}</div>`;
  }

  /* ---------- the screen ---------- */
  function render() {
    const root = $("scRoot"); if (!root) return;
    charts.forEach(c => { try { c.destroy(); } catch (e) {} }); charts = [];
    const R = curRange(), Y = yearRange(ui.y0, S.settings.semEnd);
    if ($("scSub")) $("scSub").textContent = `${Y.label} · ${TERM_NAME[ui.term]}`;
    for (const t of TABS) { const b = $("sct-" + t); if (b) b.setAttribute("aria-selected", String(ui.tab === t)); }
    if ($("scAdd")) $("scAdd").disabled = !canWrite();
    // "Zadania" (20.12.2026): drawn by homework.js into #hwRoot, through the persist's homework()
    const hw = $("hwRoot"), onHw = ui.tab === "zadania";
    if (hw) hw.hidden = !onHw;
    root.hidden = onHw;
    if (onHw) { root.innerHTML = ""; renderSheet(); if (P && P.homework) try { P.homework(); } catch (e) {} return; }
    const bar = `<div class="sc-bar">
        <div class="sc-year"><button type="button" class="icon-btn" data-scact="yprev" aria-label="Poprzedni rok szkolny">‹</button><strong>${esc(Y.label)}</strong><button type="button" class="icon-btn" data-scact="ynext" aria-label="Następny rok szkolny" ${ui.y0 >= schoolYearOf(today()) ? "disabled" : ""}>›</button></div>
        <span class="seg small sc-terms" role="group" aria-label="Okres">${["I", "II", "rok"].map(t => `<button type="button" class="seg-b" data-scact="term" data-t="${t}" aria-pressed="${ui.term === t}">${t === "rok" ? "Rok" : t + " półr."}</button>`).join("")}</span>
      </div>`;
    entering = ui.enter && !still(); ui.enter = false;
    let body = "";
    if (ui.tab === "przedmioty") body = ui.sid && sub(ui.sid) ? subjectView(sub(ui.sid), R) : subjectsView(R);
    else if (ui.tab === "analiza") body = analysisView(R);
    else if (ui.tab === "wykresy") body = chartsView(R);
    else body = testsView();
    root.innerHTML = (ui.tab === "sprawdziany" ? "" : bar) + body;
    // the colour of the Szkoła tab follows the average (orange → turquoise → gold), the small sticky average at the top
    const shownAvg = overview(ui.sandbox && SP() ? SP().withExtra(S, ui.sandbox, today()) : S, R).avg, vs = $("v-school");
    if (vs && SP()) vs.style.setProperty("--sc-acc", SP().accentFor(shownAvg));
    const mini = $("scMini"); if (mini) mini.innerHTML = `<span>Średnia</span> <b data-od="mini">${shownAvg == null ? "–" : f2(shownAvg)}</b>${shownAvg != null && shownAvg >= S.settings.pasek ? ` <span class="sc-pasek ok">pasek</span>` : ""}${ui.sandbox ? ` <span class="sc-sbtag">co jeśli</span>` : ""}`;
    // entering a tab: the parts come in one after another (cascade)
    root.classList.toggle("sc-enter", entering);
    if (entering) { [...root.children].forEach((el, i) => el.style.setProperty("--i", Math.min(i, 8))); root.querySelectorAll(".sc-list > .sc-sub").forEach((el, i) => el.style.setProperty("--i", Math.min(i + 2, 10))); }
    if (ui.tab === "wykresy") drawCharts(R);
    if (ui.tab === "przedmioty" && ui.sid) drawSubjectChart(R);
    odometers(root); if (mini) odometers(mini);
    ui.justAdded = null; ui.levelUp = null; ui.iconOnce = null;
    movePill();
    renderSheet();
  }
  // the active tab is a "pill" that slides to the new one
  function movePill() {
    const nav = $("sct-przedmioty") && $("sct-przedmioty").parentNode, pill = nav && nav.querySelector(".sc-pill"), b = $("sct-" + ui.tab);
    if (!pill || !b) return;
    nav.classList.toggle("has-pill", b.offsetWidth > 0);
    pill.style.width = b.offsetWidth + "px"; pill.style.transform = `translateX(${b.offsetLeft}px)`;
    if (nav.scrollWidth > nav.clientWidth) { const l = b.offsetLeft - 8, r = b.offsetLeft + b.offsetWidth + 8; if (l < nav.scrollLeft) nav.scrollLeft = l; else if (r > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = r - nav.clientWidth; }
  }

  function subjectsView(R) {
    if (!ui.sandbox || !SP()) return subjectsBody(R);
    const real = S; S = SP().withExtra(real, ui.sandbox, today());
    try { return sandboxView(R, real) + subjectsBody(R); } finally { S = real; }
  }
  function subjectsBody(R) {
    const O = overview(S, R), T = today();
    const inR = S.grades.filter(x => inRange(x.date, R));
    const zle = inR.filter(x => x.flag === "zle").length;
    const next = S.tests.filter(t => !t.gid && t.date >= T).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
    const best = O.rows.filter(r => r.st.avg != null).sort((a, b) => b.st.avg - a.st.avg)[0];
    const pasekGap = O.avg == null ? null : S.settings.pasek - O.avg;
    const tier = avgTier(O.avg, S.settings.pasek), tkey = `${ui.y0}|${ui.term}`, rose = tierSeen[tkey] != null && tier > tierSeen[tkey];
    tierSeen[tkey] = tier;
    const head = `<section class="panel sc-head tier-${tier}${rose ? " celebrate" : ""}${ui.sandbox ? " sandbox" : ""}" aria-label="Podsumowanie">
        ${tier ? `<span class="sc-tier">${["", "Pasek", "Średnia 5,0+", "Średnia 5,2+"][tier]}</span>` : ""}
        <div class="sc-big"><span class="sc-avg ${O.avg == null ? "" : gcls(Math.round(O.avg))}" data-od="avg">${O.avg == null ? "–" : f2(O.avg)}</span>
          <span class="sc-of"><strong>Średnia ocen końcowych</strong><br>przewidywana z ${O.counted} ${plural(O.counted, "przedmiotu", "przedmiotów", "przedmiotów")}
          <br>${O.avg == null ? "" : O.pasek ? `<span class="sc-pasek ok">Pasek na świadectwie ✓</span>` : `<span class="sc-pasek">Do paska (${f2(S.settings.pasek)}) brakuje ${f2(pasekGap)}</span>`}</span></div>
        <div class="tiles sc-tiles">
          <div class="tile"><span class="k">Oceny</span><span class="v">${inR.length}</span><span class="d">${esc(TERM_NAME[ui.term])}</span></div>
          <div class="tile"><span class="k">Nie podobają się</span><span class="v">${zle}</span><span class="d">${zle ? `<button type="button" class="btn link" data-scact="tab" data-t="analiza">przeanalizuj ›</button>` : "zaznacz w Analizie"}</span></div>
          <div class="tile"><span class="k">Najlepszy</span><span class="v sc-small">${best ? esc(best.s.name) : "–"}</span><span class="d">${best ? `${f1(best.st.avg)}% · ${best.st.grade}` : ""}</span></div>
          <div class="tile"><span class="k">Najbliższy sprawdzian</span><span class="v sc-small">${next ? esc(sub(next.sid).name) : "–"}</span><span class="d">${next ? `${esc(catName(next.cat))} · ${when(daysBetween(T, next.date))}` : `<button type="button" class="btn link" data-scact="tab" data-t="sprawdziany">dodaj ›</button>`}</span></div>
        </div>
        ${ui.sandbox || !SP() ? "" : `<div class="sc-tools"><button type="button" class="chip" data-scact="tm" aria-pressed="${ui.tm}">Wehikuł czasu</button><button type="button" class="chip" data-scact="sandbox" aria-pressed="false">Co jeśli?</button></div>`}</section>`;
    const empty = O.rows.filter(r => r.st.avg == null);
    const cards = O.rows.filter(r => r.st.avg != null).map(({ s, st }) => {
      const list = subjectGrades(S, s.id, R);
      const open = list.find(x => x.id === ui.gid), up = ui.levelUp === s.id;
      const real = list.filter(x => !x.fake).map(x => (x.retake != null ? parts(x, S.settings.retake, false).slice(-1)[0][0] : x.pct));
      return `<article class="sc-sub bar-${st.grade || 0}${up ? " sc-levelup" : ""}" data-sid="${s.id}">
        <div class="sc-subhead"><button type="button" class="sc-name" data-scact="openSub" data-sid="${s.id}">${icon(s)}<span>${esc(s.name)}</span>${s.ext ? ` <span class="sc-r" title="rozszerzony">R</span>` : ""}${s.counts ? "" : ` <span class="meta">(nie do średniej)</span>`} <span aria-hidden="true">›</span></button>
          ${st.grade ? `<span class="sc-ringw">${SP() ? SP().ringSvg(st.avg) : ""}<span class="sc-gbig ${gcls(st.grade)}" aria-label="przewidywana ocena ${st.grade}">${st.grade}</span></span>` : ""}
          <button type="button" class="icon-btn sc-plus" data-scact="add" data-sid="${s.id}" aria-label="Dodaj ocenę: ${esc(s.name)}" ${canWrite() ? "" : "disabled"}>+</button></div>
        ${meter(st.avg)}<div class="sc-mid"><p class="sc-line"><b data-od="sub-${s.id}">${f1(st.avg)}%</b> · ${needTxt(st)} · ${st.n} ${plural(st.n, "ocena", "oceny", "ocen")}</p>${SP() && real.length > 1 ? SP().sparkSvg(real) : ""}</div>
        <div class="sc-chips">${list.map(chip).join("")}</div>${open ? gradeDetail(open) : ""}
      </article>`;
    }).join("");
    const emptyBox = empty.length ? `<section class="panel sc-empty"><h3>Bez ocen ${ui.term === "rok" ? "w tym roku" : "w tym półroczu"}</h3>
        <div class="sc-emptyl">${empty.map(({ s }) => `<span class="sc-ep"><button type="button" class="btn link" data-scact="openSub" data-sid="${s.id}">${esc(s.name)}</button>${s.ext ? ` <span class="sc-r">R</span>` : ""}<button type="button" class="icon-btn sc-plus" data-scact="add" data-sid="${s.id}" aria-label="Dodaj ocenę: ${esc(s.name)}" ${canWrite() ? "" : "disabled"}>+</button></span>`).join("")}</div></section>` : "";
    return head + (ui.tm && !ui.sandbox && SP() ? tmView(R) : "") + `<div class="sc-list">${cards}</div>` + emptyBox + (ui.sandbox ? "" : settingsView());
  }

  /* ---------- the time machine: a slider under the term's axis; all averages move to their values on that day ---------- */
  function tmView(R) {
    const D = SP().days(R, today()); if (!D.length) return "";
    if (!ui.tmDay || !D.includes(ui.tmDay)) ui.tmDay = D[D.length - 1];
    const i = D.indexOf(ui.tmDay), withG = new Set(S.grades.filter(x => inRange(x.date, R)).map(x => x.date));
    const marks = D.map((d, k) => (withG.has(d) ? `<i style="left:${D.length > 1 ? (k / (D.length - 1) * 100).toFixed(2) : 50}%"></i>` : "")).join("");
    return `<section class="panel sc-tm" aria-labelledby="scTmT"><div class="row"><h2 id="scTmT">Wehikuł czasu</h2><button type="button" class="btn link" data-scact="tm">Zamknij</button></div>
      <p class="hint">Przesuń suwak po osi okresu — średnie pokażą, ile wynosiły tamtego dnia. Kropki to dni z nowymi ocenami.</p>
      <div class="sc-tm-axis"><div class="sc-tm-marks" aria-hidden="true">${marks}</div><input type="range" min="0" max="${D.length - 1}" step="1" value="${i}" data-sctm aria-label="Dzień okresu">
        <div class="sc-tm-ends"><span>${esc(fmtShort.format(parseDay(D[0])))}</span><span>${esc(fmtShort.format(parseDay(D[D.length - 1])))}</span></div></div>
      <div id="scTmBody">${tmBody(R)}</div></section>`;
  }
  function tmBody(R) {
    const A = SP().atDay(S, R, ui.tmDay), fin = overview(S, R).rows.filter(r => r.st.avg != null).map(r => r.s.id);
    const eff = memoOf("eff" + R.start + R.end, () => SP().effects(S, R)), thatDay = eff.filter(e => e.g.date === ui.tmDay);
    return `<p class="sc-tm-now"><b>${esc(dayTxt(ui.tmDay))}</b> · średnia ocen końcowych <b class="sc-tm-avg" data-od="tm">${A.avg == null ? "–" : f2(A.avg)}</b>${A.pasek ? ` <span class="sc-pasek ok">pasek</span>` : ""}</p>
      <ul class="sc-tm-rows">${A.rows.filter(r => fin.includes(r.sid)).map(r => `<li><span class="n">${esc(r.name)}</span><span class="sc-tm-bar"><i class="${gcls(r.grade)}" style="width:${r.avg == null ? 0 : Math.max(1, r.avg).toFixed(1)}%"></i></span><b data-od="tm-${r.sid}">${r.avg == null ? "–" : f1(r.avg) + "%"}</b></li>`).join("")}</ul>
      <div class="sc-tm-day">${thatDay.length ? `<p class="k">Tego dnia</p><ul>${thatDay.map(e => `<li><span class="sc-dot ${gcls(gradeOf(e.g.pct, S.settings.th))}">${gradeOf(e.g.pct, S.settings.th)}</span> <b>${esc(sub(e.g.sid).name)}</b> · <span>${esc(catName(e.g.cat))}</span> ${pctTxt(e.g.pct)} → <span class="${e.dSub > 0 ? "sc-up" : e.dSub < 0 ? "sc-down" : ""}">${e.dSub == null ? "pierwsza ocena" : `${e.dSub > 0 ? "+" : ""}${f1(e.dSub)} pkt średniej`}</span></li>`).join("")}</ul>` : `<p class="meta">Tego dnia nie było nowych ocen.</p>`}</div>`;
  }

  /* ---------- the sandbox ("co jeśli"): made-up grades, live averages; NOTHING is saved; one tap leaves ---------- */
  function sandboxView(R, real) {
    const B = overview(real, R), A = overview(S, R), sb = ui.sb;
    if (!sb.sid || !sub(sb.sid)) sb.sid = S.subjects[0].id;
    const kinds = CATS.filter(c => ["pk", "spr", "kart", "odp"].includes(c.id));
    return `<section class="panel sc-sb" aria-labelledby="scSbT"><div class="row"><h2 id="scSbT">Co jeśli?</h2><button type="button" class="btn primary" data-scact="sandbox">Wyjdź</button></div>
      <p class="hint">Dorzuć wymyślone oceny — średnie i pasek zmieniają się na żywo. Nic się nie zapisuje.</p>
      <div class="sc-sb-form"><select id="scSbSid" aria-label="Przedmiot">${S.subjects.map(s => `<option value="${s.id}"${s.id === sb.sid ? " selected" : ""}>${esc(s.name)}</option>`).join("")}</select>
        <label class="sc-sb-pct"><input type="range" id="scSbPct" min="0" max="100" step="1" value="${sb.pct}" aria-label="Wynik w procentach"><output id="scSbOut">${pctTxt(sb.pct)} → ${gradeOf(sb.pct, S.settings.th)}</output></label>
        <div class="sc-cats">${kinds.map(c => `<button type="button" class="chip" data-scact="sbCat" data-c="${c.id}" aria-pressed="${sb.cat === c.id}">${esc(c.name)}</button>`).join("")}</div>
        <button type="button" class="btn" data-scact="sbAdd">+ Dorzuć ocenę</button></div>
      <p class="sc-sb-res">Średnia ocen końcowych: <b>${B.avg == null ? "–" : f2(B.avg)}</b> → <b class="sc-sb-new" data-od="sb">${A.avg == null ? "–" : f2(A.avg)}</b>${A.pasek ? ` <span class="sc-pasek ok">pasek ✓</span>` : A.avg != null ? ` <span class="meta">do paska brakuje ${f2(S.settings.pasek - A.avg)}</span>` : ""}</p>
      ${ui.sandbox.length ? `<p class="meta">Wymyślone oceny: ${ui.sandbox.length} · stuknij wymyśloną ocenę w przedmiocie, żeby ją zabrać.</p>` : ""}</section>`;
  }

  function subjectView(s, R) {
    const list = subjectGrades(S, s.id, R), st = stats(list, S.settings), T = today();
    const target = s.target || (st.grade ? Math.min(6, st.grade + 1) : 5);
    const calc = CATS.filter(c => ["pk", "spr", "kart", "odp"].includes(c.id)).map(c => {
      const w = S.settings.catW[c.id], rq = required(st, target, w, S.settings);
      let txt;
      if (rq.free) txt = `wystarczy dowolny wynik — ${target} już masz`;
      else if (rq.possible) txt = `co najmniej <b>${pctTxt(Math.ceil(rq.pct * 10) / 10)}</b>`;
      else { const n = gradesNeeded(st, target, w, S.settings); txt = n ? `jedna nie wystarczy — potrzebujesz ${n} takich ocen na 100% (albo ${n} po ${pctTxt(Math.ceil(required(st, target, w, S.settings, n).pct * 10) / 10)})` : "nawet 10 takich ocen na 100% nie wystarczy"; }
      return `<li><span>${esc(c.name)} (waga ${w})</span><span>${txt}</span></li>`;
    }).join("");
    const tests = S.tests.filter(t => t.sid === s.id && !t.gid && t.date >= T).sort((a, b) => (a.date < b.date ? -1 : 1));
    const open = list.find(x => x.id === ui.gid);
    return `<div class="row"><button type="button" class="btn link" data-scact="back">‹ Wszystkie przedmioty</button></div>
      <section class="panel sc-detail">
        <div class="sc-subhead"><h2>${icon(s, entering)}<span>${esc(s.name)}</span>${s.ext ? ` <span class="sc-r">R</span>` : ""}</h2>${st.grade ? `<span class="sc-ringw">${SP() ? SP().ringSvg(st.avg, 52) : ""}<span class="sc-gbig ${gcls(st.grade)}">${st.grade}</span></span>` : ""}</div>
        ${st.avg == null ? `<p class="meta">Brak ocen w tym okresie.</p>` : `${meter(st.avg)}<p class="sc-line"><b>${f1(st.avg)}%</b> · przewidywana ocena ${st.grade} (${GRADE_NAMES[st.grade]}) · ${needTxt(st)}</p>`}
        <div class="sc-chips">${list.map(chip).join("")}</div>${open ? gradeDetail(open) : ""}
        <div class="actions"><button type="button" class="btn primary" data-scact="add" data-sid="${s.id}" ${canWrite() ? "" : "disabled"}>+ Dodaj ocenę</button></div>
      </section>
      <section class="panel sc-calc">
        <h2>Ile muszę dostać?</h2>
        <div class="sc-targets" role="group" aria-label="Cel na koniec">${[2, 3, 4, 5, 6].map(n => `<button type="button" class="chip" data-scact="target" data-n="${n}" aria-pressed="${target === n}" ${canWrite() ? "" : "disabled"}>${n}</button>`).join("")}</div>
        <p class="hint">Cel: <b>${target}</b> (${GRADE_NAMES[target]}) — średnia co najmniej ${lowerLimit(target, S.settings.th)}%. Żeby to mieć, z następnej oceny potrzebujesz:</p>
        <ul class="sc-calcl">${calc}</ul>
        ${tests.length ? `<p class="meta">Zapowiedziane: ${tests.map(t => `${esc(catName(t.cat))} ${when(daysBetween(T, t.date))}${t.topic ? ` (${esc(t.topic)})` : ""}`).join(", ")}.</p>` : ""}
      </section>
      ${PH() && PH().forSubject && PH().forSubject(s.id).length ? `<section class="panel sc-gal"><h2>Zdjęcia prac</h2><p class="hint">Zdjęcia są tylko w tym telefonie i w kopii zapasowej. Dodasz je w szczegółach oceny.</p>${PH().thumbs(PH().forSubject(s.id))}</section>` : ""}
      ${list.length ? `<section class="panel"><h2>Oceny w czasie</h2><p class="hint">Punkty to oceny (wynik w %), linia to średnia po każdej ocenie. Poziome kreski to progi ocen.</p><div class="chart"><canvas id="scSubChart" aria-label="Wykres ocen z przedmiotu ${esc(s.name)}"></canvas></div></section>
      <section class="panel"><h2>Wszystkie oceny</h2><div class="tablewrap"><table class="sc-table"><thead><tr><th>Data</th><th>Wynik</th><th>Waga</th><th>Rodzaj</th><th>Opis</th></tr></thead><tbody>
        ${list.slice().reverse().map(x => `<tr class="${x.flag ? "f-" + x.flag : ""}"><td>${esc(fmtShort.format(parseDay(x.date)))}</td><td><span class="sc-dot ${gcls(gradeOf(x.pct, S.settings.th))}">${gradeOf(x.pct, S.settings.th)}</span> ${pctTxt(x.pct)}${x.retake != null ? ` → ${pctTxt(x.retake)}` : ""}</td><td>${x.w}</td><td>${esc(catName(x.cat))}</td><td>${esc(x.desc)}</td></tr>`).join("")}
      </tbody></table></div></section>` : ""}`;
  }

  function analysisView(R) {
    const inR = S.grades.filter(x => inRange(x.date, R));
    const nOk = inR.filter(x => x.flag === "ok").length, nZle = inR.filter(x => x.flag === "zle").length, nNone = inR.length - nOk - nZle;
    const O = overview(S, R), OP = overview(S, R, { plan: x => x.flag === "zle" });
    const rank = ranking(S, R), dis = canWrite() ? "" : "disabled";
    const close = overview(S, R).rows.filter(r => r.st.avg != null && r.st.next && r.st.need <= 6).sort((a, b) => a.st.need - b.st.need);
    const planned = inR.filter(x => x.flag === "zle" && x.plan != null).length;
    const filt = { all: () => true, none: x => !x.flag, zle: x => x.flag === "zle", ok: x => x.flag === "ok" }[ui.anFilter] || (() => true);
    const groups = S.subjects.map(s => ({ s, list: subjectGrades(S, s.id, R) })).filter(gp => gp.list.length);
    return forecastView(R) + kindsView(R) + `<section class="panel sc-an-head">
        <h2>Analiza ocen</h2>
        <p class="hint">Przejdź przez oceny i zaznacz: <b>✓ okej</b> albo <b>✗ nie podoba mi się</b>. Przy tych drugich ustaw, na ile chcesz je poprawić — od razu zobaczysz, co to zmieni w średniej i w ocenie na koniec. To tylko plan: prawdziwe oceny się nie zmieniają.</p>
        <div class="tiles sc-tiles">
          <div class="tile"><span class="k">Okej</span><span class="v">${nOk}</span></div>
          <div class="tile"><span class="k">Nie podobają się</span><span class="v">${nZle}</span></div>
          <div class="tile"><span class="k">Nieoznaczone</span><span class="v">${nNone}</span></div>
          <div class="tile"><span class="k">Średnia końcowa</span><span class="v">${f2(O.avg)}</span><span class="d">${planned ? `z planem poprawy: <b>${f2(OP.avg)}</b>` : "bez planów poprawy"}</span></div>
        </div>
        ${planned ? `<p class="sc-sim ${OP.avg > O.avg ? "up" : ""}">Gdybyś poprawił ${planned} ${plural(planned, "ocenę", "oceny", "ocen")} według planu: średnia ocen końcowych <b>${f2(O.avg)} → ${f2(OP.avg)}</b>${OP.pasek && !O.pasek ? " — i jest pasek!" : ""}.</p>` : ""}
      </section>
      <section class="panel"><h2>Co najbardziej się opłaca poprawić</h2>
        ${rank.length ? `<ol class="sc-rank">${rank.slice(0, 6).map(r => `<li>
          <span class="sc-dot ${gcls(gradeOf(r.g.pct, S.settings.th))}">${gradeOf(r.g.pct, S.settings.th)}</span>
          <span><b>${esc(sub(r.g.sid).name)}</b> · ${esc(catName(r.g.cat))} ${esc(fmtShort.format(parseDay(r.g.date)))} · ${pctTxt(r.g.pct)} (waga ${r.g.w})${r.g.desc ? ` · ${esc(r.g.desc)}` : ""}<br>
          <span class="meta">poprawa na ${pctTxt(r.target)}${r.g.plan == null ? " (próg następnej oceny)" : " (twój plan)"}: średnia ${f1(r.before.avg)}% → ${f1(r.after.avg)}%, ocena ${r.before.grade} → <b class="${r.dGrade > 0 ? "sc-up" : ""}">${r.after.grade}</b></span></span></li>`).join("")}</ol>`
          : `<p class="meta">Zaznacz poniżej oceny, które ci się nie podobają (✗) — tu pojawi się lista od tych, których poprawa da najwięcej.</p>`}
      </section>
      ${close.length ? `<section class="panel"><h2>Najbliżej wyższej oceny</h2><ul class="sc-close">${close.map(({ s, st }) => {
          const w = S.settings.catW.spr, rq = required(st, st.next, w, S.settings);
          return `<li><b>${esc(s.name)}</b> ${f1(st.avg)}% — do ${st.next} brakuje ${f1(st.need)} pkt · sprawdzian (waga ${w}) ${rq.possible ? `na co najmniej ${pctTxt(Math.ceil(rq.pct * 10) / 10)}` : "nie wystarczy jeden"}</li>`; }).join("")}</ul></section>` : ""}
      <div class="sc-anfilter seg small" role="group" aria-label="Pokaż">${[["all", "Wszystkie"], ["none", "Nieoznaczone"], ["zle", "✗ Nie podobają"], ["ok", "✓ Okej"]].map(([k, l]) => `<button type="button" class="seg-b" data-scact="anf" data-f="${k}" aria-pressed="${ui.anFilter === k}">${l}</button>`).join("")}</div>
      ${groups.map(({ s, list }) => {
        const shown = list.filter(filt); if (!shown.length) return "";
        const st = stats(list, S.settings), sp = stats(list, S.settings, { plan: x => x.flag === "zle" });
        return `<section class="panel sc-an-sub"><div class="sc-subhead"><h3>${esc(s.name)}</h3><span class="meta">${f1(st.avg)}% · ${st.grade}${sp.avg !== st.avg ? ` → z planem <b>${f1(sp.avg)}% · ${sp.grade}</b>` : ""}</span></div>
          ${shown.map(x => {
            const g0 = gradeOf(x.pct, S.settings.th);
            const one = x.flag === "zle" ? stats(list.map(y => (y.id === x.id ? Object.assign({}, y, { retake: x.plan != null ? x.plan : y.pct }) : y)), S.settings) : null;
            return `<div class="sc-an-row ${x.flag ? "f-" + x.flag : ""}" data-gid="${x.id}">
              <span class="sc-dot ${gcls(g0)}">${g0}</span>
              <span class="sc-an-info"><b>${pctTxt(x.pct)}</b> · waga ${x.w} · ${esc(catName(x.cat))} · ${esc(fmtShort.format(parseDay(x.date)))}${x.desc ? `<br><span class="meta">${esc(x.desc)}</span>` : ""}</span>
              <span class="sc-an-btns"><button type="button" class="chip sc-flag ok" data-scact="flag" data-f="ok" data-gid="${x.id}" aria-pressed="${x.flag === "ok"}" aria-label="Okej" ${dis}>✓</button><button type="button" class="chip sc-flag zle" data-scact="flag" data-f="zle" data-gid="${x.id}" aria-pressed="${x.flag === "zle"}" aria-label="Nie podoba mi się" ${dis}>✗</button></span>
              ${x.flag === "zle" ? `<label class="sc-plan">Poprawię na <input type="range" min="0" max="100" step="1" value="${x.plan != null ? x.plan : x.pct}" data-scplan="${x.id}" ${dis}> <output data-scout="${x.id}">${pctTxt(x.plan != null ? x.plan : x.pct)} → ${gradeOf(x.plan != null ? x.plan : x.pct, S.settings.th)}</output></label>
                <p class="meta sc-plan-res" data-scres="${x.id}">${x.plan != null ? `średnia z przedmiotu: ${f1(st.avg)}% → ${f1(one.avg)}%, ocena ${st.grade} → ${one.grade}` : "Przesuń suwak, żeby zobaczyć, co da poprawa."}</p>` : ""}
            </div>`; }).join("")}
        </section>`; }).join("") || `<p class="meta">Brak ocen w tym okresie.</p>`}`;
  }

  /* ---------- chances (the simulation), the certificate forecast, kinds of grades ---------- */
  function forecastView(R) {
    if (!SP()) return "";
    const T = today(), ch = memoOf("ch" + R.start + R.end + T, () => SP().chances(S, R, T, { runs: 1000, seed: 1 }));
    const certSec = certView(R, ch);
    if (!ch.enough) return `<section class="panel sc-ch"><h2>Szanse na koniec</h2><p class="meta">${esc(ch.why)} Uczciwie: przy tak małej liczbie ocen każdy procent byłby zgadywaniem.</p></section>` + certSec;
    const O = ch.overall, done = ch.remaining === 0;
    const list = ch.subjects.filter(x => x.p).sort((a, b) => a.s.name.localeCompare(b.s.name, "pl")).map(x => `<li${x.few ? ' class="few"' : ""}><span class="n">${esc(x.s.name)}</span>
        <span class="sc-dist" aria-hidden="true">${x.p.map((v, k) => (k && v >= 0.005 ? `<i class="g-${k}" style="flex:${v.toFixed(3)}"></i>` : "")).join("")}</span>
        <span class="v">na ${x.target}: <b data-od="ch-${x.s.id}">${x.chance}%</b>${x.few ? ` <span class="sc-few">mało ocen</span>` : ""}</span></li>`).join("");
    return `<section class="panel sc-ch" aria-labelledby="scChT"><h2 id="scChT">Szanse na koniec</h2>
      <p class="hint">${done ? "Okres się skończył — oceny są już pewne." : `Rytm ${ch.runs} razy przeliczył resztę okresu (${ch.remaining} ${plural(ch.remaining, "dzień", "dni", "dni")}) z twoich wyników: średnich, rozrzutu i tego, ile ocen zwykle wpada do końca.`}</p>
      <div class="tiles sc-tiles"><div class="tile"><span class="k">Szansa na pasek</span><span class="v" data-od="chp">${O.pasek}%</span></div>
        <div class="tile"><span class="k">Szansa na średnią 5,0</span><span class="v" data-od="ch5">${O.five}%</span></div>
        <div class="tile"><span class="k">Najpewniejsza średnia</span><span class="v">${f2(O.q50)}</span><span class="d">połowa scenariuszy: ${f2(O.q25)}–${f2(O.q75)}</span></div></div>
      ${done ? "" : `<div class="sc-fanw">${SP().fanSvg(ch.fan, ch.now)}</div><p class="meta sc-fan-leg"><i class="l-in"></i> połowa scenariuszy <i class="l-out"></i> 9 na 10 <i class="l-mid"></i> środkowy</p>`}
      <h3>Przedmioty</h3><p class="hint">Kolory to szanse na każdą ocenę na koniec (od czerwonej 1 do złotej 6).</p><ul class="sc-chl">${list}</ul></section>` + certSec;
  }
  const certSeen = {};
  function certView(R, ch) {
    const C = SP().certificate(S, R, ch && ch.enough ? ch : null); if (!C.rows.length) return "";
    const key = `${R.start}`, fresh = C.pasek && certSeen[key] === false; certSeen[key] = C.pasek;
    return `<section class="panel sc-cert${C.pasek ? " has-pasek" : ""}${fresh || (C.pasek && entering) ? " draw" : ""}" aria-labelledby="scCertT">
      <h2 id="scCertT">Prognoza świadectwa</h2><p class="hint">Przewidywane oceny na koniec — karta Rytmu, nie wzór świadectwa.</p>
      <ul class="sc-cert-l">${C.rows.map(r => `<li><span class="n">${esc(r.s.name)}</span><span class="g">${GRADE_NAMES[r.grade]}</span><span class="sc-dot ${gcls(r.grade)}">${r.grade}</span></li>`).join("")}</ul>
      <div class="sc-cert-foot"><span>Średnia</span><b data-od="cert">${f2(C.avg)}</b></div>
      ${C.pasek ? `<div class="sc-cert-p"><svg viewBox="0 0 220 26" aria-hidden="true"><rect class="w" x="1" y="1" width="218" height="12" rx="2"/><rect class="r" x="1" y="13" width="218" height="12" rx="2"/></svg><span>Pasek na świadectwie</span></div>` : `<p class="meta">Do paska (${f2(S.settings.pasek)}) brakuje ${f2(S.settings.pasek - C.avg)}.</p>`}</section>`;
  }
  const KIND_FROM = { pk: "z prac klasowych", spr: "ze sprawdzianów", kart: "z kartkówek", odp: "z odpowiedzi", lek: "z prac na lekcji", prez: "z prezentacji", proj: "z projektów", dom: "z prac domowych", akt: "z aktywności", inne: "z innych ocen" };
  function kindsView(R) {
    if (!SP()) return "";
    const K = SP().byKind(S, R); if (!K.kinds.length) return "";
    return `<section class="panel sc-kinds" aria-labelledby="scKT"><h2 id="scKT">Jak mi idą rodzaje ocen</h2><p class="hint">Średni wynik w % według rodzaju (bez wag), ze wszystkich przedmiotów.</p>
      <ul class="sc-kl">${K.kinds.map(k => `<li><span class="n">${esc(k.name)}</span><span class="sc-kbar"><i class="${gcls(gradeOf(k.avg, S.settings.th))}" style="width:${Math.max(1, k.avg)}%"></i></span><b>${pctTxt(k.avg)}</b><small>${k.n}×</small></li>`).join("")}</ul>
      ${K.tips.length ? `<ul class="sc-tips">${K.tips.slice(0, 5).map(t => `<li><b>${esc(t.s.name)}</b>: <span>${KIND_FROM[t.low]}</span> <span>średnio ${Math.round(t.d)} p.p. mniej niż</span> <span>${KIND_FROM[t.high]}</span>.</li>`).join("")}</ul>`
        : `<p class="meta">Porównanie w przedmiocie pojawi się, gdy będą w nim co najmniej 2 oceny z dwóch różnych rodzajów.</p>`}</section>`;
  }

  function chartsView(R) {
    const withGrades = S.subjects.filter(s => subjectGrades(S, s.id, R).length);
    if (!withGrades.length) return `<section class="panel"><h2>Wykresy</h2><p class="meta">Dodaj oceny, a pojawią się tu wykresy.</p></section>`;
    if (!ui.chartSid || !withGrades.some(s => s.id === ui.chartSid)) ui.chartSid = withGrades[0].id;
    const rd = SP() ? SP().radar(S, ui.y0) : [], hm = SP() ? SP().heatmap(S, ui.y0) : null;
    const radarSec = `<section class="panel sc-rad" aria-labelledby="scRadT"><h2 id="scRadT">Radar przedmiotów</h2><p class="hint">Średnia w % z każdego przedmiotu, I i II półrocze nałożone na siebie. Dalej od środka = lepiej.</p>
        ${rd.length >= 3 ? `<div class="sc-radw">${SP().radarSvg(rd)}</div><p class="sc-leg"><i class="l-I"></i> I półrocze <i class="l-II"></i> II półrocze</p>` : `<p class="meta">Radar pojawi się, gdy oceny będą z co najmniej 3 przedmiotów.</p>`}</section>`;
    const heatSec = hm && hm.rows.length ? `<section class="panel sc-heat" aria-labelledby="scHmT"><h2 id="scHmT">Mapa cieplna ocen</h2><p class="hint">Przedmioty × miesiące roku szkolnego; kolor to średnia z miesiąca.</p>
        <div class="tablewrap"><table class="sc-hm"><thead><tr><th></th>${hm.months.map(m => `<th>${m.name}</th>`).join("")}</tr></thead><tbody>
        ${hm.rows.map(r => `<tr><th>${esc(r.s.name)}</th>${r.cells.map((c, i) => c ? `<td class="${gcls(c.grade)}" style="--i:${i}" title="${esc(`${r.s.name}, ${hm.months[i].name}: ${pctTxt(c.avg)} (${c.n})`)}"><span>${c.grade}</span></td>` : `<td class="none"></td>`).join("")}</tr>`).join("")}</tbody></table></div></section>` : "";
    return radarSec + heatSec + `<section class="panel"><h2>Średnia z przedmiotów</h2><p class="hint">Średnia ważona w %, od najlepszej. Pionowe kreski to progi ocen 2–6.</p>
        <div class="chart sc-tall" style="height:${Math.max(160, withGrades.length * 30 + 40)}px"><canvas id="scBars" aria-label="Średnia z przedmiotów"></canvas></div></section>
      <section class="panel"><div class="row"><h2>Oceny w czasie</h2>
        <select id="scChartSid" aria-label="Przedmiot">${withGrades.map(s => `<option value="${s.id}"${s.id === ui.chartSid ? " selected" : ""}>${esc(s.name)}</option>`).join("")}</select></div>
        <p class="hint">Punkty to oceny, linia to średnia po każdej kolejnej ocenie.</p><div class="chart"><canvas id="scLine" aria-label="Oceny w czasie"></canvas></div></section>
      <div class="grid2">
        <section class="panel"><h2>Ile jakich ocen</h2><p class="hint">Wszystkie oceny z tego okresu.</p><div class="chart"><canvas id="scDist" aria-label="Rozkład ocen"></canvas></div></section>
        <section class="panel"><h2>Średnia końcowa w czasie</h2><p class="hint">Przewidywana średnia ocen końcowych po każdym dniu z nową oceną.</p><div class="chart"><canvas id="scTrend" aria-label="Średnia końcowa w czasie"></canvas></div></section>
      </div>`;
  }

  function testsView() {
    const T = today(), dis = canWrite() ? "" : "disabled";
    const groups = testGroups(S.tests, T), recent = recentTests(S.tests, T);
    const need = t => {
      const s = sub(t.sid), st = stats(subjectGrades(S, t.sid, range(schoolYearOf(t.date), termOf(t.date, S.settings.semEnd), S.settings.semEnd)), S.settings);
      const target = s.target || (st.grade ? Math.min(6, st.grade + 1) : 5), rq = required(st, target, t.w, S.settings);
      return `na ${target}: ${rq.free ? `${target} już masz` : rq.possible ? `potrzebujesz co najmniej ${pctTxt(Math.ceil(rq.pct * 10) / 10)}` : (n => n ? `jeden wynik nie wystarczy (potrzeba ${n} takich na 100%)` : "jeden wynik nie wystarczy")(gradesNeeded(st, target, t.w, S.settings))}`;
    };
    const info = t => `<b>${esc(sub(t.sid).name)}</b>${t.retake ? ` <span class="sc-retk">(poprawa)</span>` : ""} · ${esc(catName(t.cat))} (waga ${t.w})${t.topic ? `<br>${esc(t.topic)}` : ""}`;
    const row = t => `<li class="sc-test nodate${daysBetween(T, t.date) <= 1 ? " soon" : ""}">
        <span class="sc-tinfo">${info(t)}<br><span class="meta">${need(t)}</span></span>
        <span class="sc-tbtns"><button type="button" class="btn" data-scact="editTest" data-tid="${t.id}" ${dis}>Edytuj</button></span></li>`;
    const past = t => { const x = t.gid ? gradeById(t.gid) : null, shown = x ? (t.retake && x.retake != null ? x.retake : x.pct) : null;
      return `<li><span class="sc-rwhen">${esc(fmtShort.format(parseDay(t.date)))}</span><span class="sc-rtxt">${info(t).replace("<br>", " · ")}${shown != null ? ` · <span class="sc-dot ${gcls(gradeOf(shown, S.settings.th))}">${gradeOf(shown, S.settings.th)}</span> ${pctTxt(shown)}` : ""}</span></li>`; };
    const ev = P && P.events ? (() => { try { return P.events() || []; } catch (e) { return []; } })() : [];
    const W = SP() ? SP().heavyWeeks(S.tests, ev, T, 8) : [];
    const LV = ["luźno", "trochę", "sporo", "ciężko"];
    const weeks = W.length ? `<section class="panel sc-weeks" aria-labelledby="scWkT"><h2 id="scWkT">Ciężkie tygodnie</h2><p class="hint">Najbliższe 8 tygodni: zapowiedziane sprawdziany i kartkówki, zawody oraz dni „Szkoła” z Frekwencji (olimpiada, konkurs, egzamin). Czerwony = dużo naraz.</p>
        <ol class="sc-wk">${W.map(w => `<li class="lv-${w.level}" title="${esc(LV[w.level])}"><span class="d">${esc(fmtShort.format(parseDay(w.start)))}</span><b>${w.tests.length}</b><small>${w.tests.length ? plural(w.tests.length, "test", "testy", "testów") : "–"}${w.events.length ? ` · zawody${w.events.length > 1 ? ` ×${w.events.length}` : ""}` : ""}${w.school && w.school.length ? ` · szkoła${w.school.length > 1 ? ` ×${w.school.length}` : ""}` : ""}</small></li>`).join("")}</ol>
        ${W.filter(w => w.level === 3).map(w => `<p class="sc-heavy"><span>Od ${esc(fmtShort.format(parseDay(w.start)))}:</span> ${w.tests.map(t => `<span>${esc(sub(t.sid) ? sub(t.sid).name : "?")}</span> (<span>${esc(catName(t.cat).toLowerCase())}</span>)`).join(", ")}${w.events.length ? ", <span>zawody</span>" : ""}${w.school && w.school.length ? ", <span>olimpiada, konkurs albo egzamin</span>" : ""}.</p>`).join("")}</section>` : "";
    return weeks + `<section class="panel"><div class="row"><h2>Zapowiedziane</h2><button type="button" class="btn primary" data-scact="addTest" ${dis}>+ Zapowiedz</button></div>
        ${recent.length ? `<details class="sc-recent"><summary>Ostatnie <span class="meta">· ${recent.length}</span></summary><ul class="sc-done">${recent.map(past).join("")}</ul></details>` : ""}
        ${groups.length ? groups.map(G => `<div class="sc-tgroup"><h3 class="sc-tgh">${esc(G.label)}</h3><ul class="sc-tests">${G.items.map(row).join("")}</ul></div>`).join("") : `<p class="meta">Nic nie jest zapowiedziane. Dodaj sprawdzian albo kartkówkę — zobaczysz, ile musisz dostać na wybraną ocenę.</p>`}</section>`;
  }

  function settingsView() {
    const st = S.settings, dis = canWrite() ? "" : "disabled";
    return `<details class="panel sc-set" id="scSet"${ui.setOpen ? " open" : ""}><summary><h2>Ustawienia szkoły</h2></summary>
      <div class="sc-field"><span class="k">Progi ocen (od ilu %)</span><div class="sc-ths">${[2, 3, 4, 5, 6].map((n, i) => `<label><span>${n}</span><input type="number" min="1" max="100" step="1" inputmode="numeric" value="${st.th[i]}" data-scset="th" data-i="${i}" ${dis}></label>`).join("")}</div></div>
      <div class="sc-field"><span class="k">Poprawa</span><span class="seg small" role="group" aria-label="Jak liczy się poprawa">${[["replace", "Zastępuje"], ["both", "Liczą się obie"], ["max", "Lepsza"]].map(([k, l]) => `<button type="button" class="seg-b" data-scact="rule" data-r="${k}" aria-pressed="${st.retake === k}" ${dis}>${l}</button>`).join("")}</span></div>
      <label class="sc-field"><span class="k">Koniec I półrocza</span><input type="date" value="${ui.y0 + 1}-${st.semEnd}" data-scset="semEnd" ${dis}></label>
      <label class="sc-field"><span class="k">Pasek od średniej</span><input type="number" min="1" max="6" step="0.01" inputmode="decimal" value="${st.pasek}" data-scset="pasek" ${dis}></label>
      <div class="sc-field"><span class="k">Domyślne wagi</span><div class="sc-cws">${CATS.map(c => `<label><span>${esc(c.name)}</span><input type="number" min="1" max="10" step="1" inputmode="numeric" value="${st.catW[c.id]}" data-scset="catW" data-c="${c.id}" ${dis}></label>`).join("")}</div></div>
      <div class="sc-field"><span class="k">Przedmioty</span><ul class="sc-subs">${S.subjects.map(s => { const n = S.grades.filter(x => x.sid === s.id).length;
        return `<li><input type="text" value="${esc(s.name)}" maxlength="60" data-scset="name" data-sid="${s.id}" aria-label="Nazwa przedmiotu" ${dis}>
          <button type="button" class="chip" data-scact="ext" data-sid="${s.id}" aria-pressed="${s.ext}" title="rozszerzony" ${dis}>R</button>
          <button type="button" class="chip" data-scact="counts" data-sid="${s.id}" aria-pressed="${s.counts}" title="liczy się do średniej" ${dis}>do średniej</button>
          <button type="button" class="icon-btn" data-scact="delSub" data-sid="${s.id}" aria-label="Usuń przedmiot ${esc(s.name)}" ${n || !canWrite() ? "disabled" : ""} title="${n ? "ma oceny — nie da się usunąć" : "usuń"}">×</button></li>`; }).join("")}</ul>
        <div class="sc-addsub"><input type="text" id="scNewSub" maxlength="60" placeholder="Nowy przedmiot" ${dis}><button type="button" class="btn" data-scact="addSub" ${dis}>Dodaj</button></div></div>
      <p class="note">Średnia z przedmiotu to średnia ważona wyników w %. Przewidywana ocena końcowa wychodzi z tych samych progów. Średnia ocen końcowych liczy przedmioty oznaczone „do średniej”. Pasek wymaga też zachowania co najmniej bardzo dobrego — tego aplikacja nie liczy.</p>
    </details>`;
  }

  /* ---------- the form (a sheet over the screen) ---------- */
  function renderSheet() {
    const el = $("scSheet"); if (!el) return;
    const sh = ui.sheet;
    if (!sh) { el.hidden = true; el.innerHTML = ""; doc.body.classList.remove("sc-sheet-open"); return; }
    el.hidden = false; doc.body.classList.add("sc-sheet-open");
    const d = sh.data, subjOpts = S.subjects.map(s => `<option value="${s.id}"${s.id === d.sid ? " selected" : ""}>${esc(s.name)}</option>`).join("");
    const catChips = CATS.map(c => `<button type="button" class="chip" data-scform="cat" data-c="${c.id}" aria-pressed="${d.cat === c.id}">${esc(c.name)}</button>`).join("");
    const wChips = Array.from({ length: 10 }, (_, i) => i + 1).map(n => `<button type="button" class="chip" data-scform="w" data-n="${n}" aria-pressed="${d.w === n}">${n}</button>`).join("");
    let inner = "";
    if (sh.mode === "grade") {
      const gr = d.pct === "" || d.pct == null || isNaN(Number(String(d.pct).replace(",", "."))) ? null : gradeOf(Number(String(d.pct).replace(",", ".")), S.settings.th);
      inner = `<h2 id="scSheetTitle">${d.id ? "Edytuj ocenę" : "Nowa ocena"}</h2>
        <label class="sc-field"><span class="k">Przedmiot</span><select name="sid">${subjOpts}</select></label>
        <div class="sc-field"><span class="k">Wynik</span><span class="sc-pctrow"><input name="pct" type="text" inputmode="decimal" autocomplete="off" placeholder="np. 78" value="${esc(d.pct)}" aria-label="Wynik w procentach"><span>%</span>
          <output id="scPrev" class="sc-dot ${gcls(gr)}">${gr || "?"}</output><span class="meta" id="scPrevT">${gr ? GRADE_NAMES[gr] : ""}</span></span></div>
        <div class="sc-field"><span class="k">Rodzaj</span><div class="sc-cats">${catChips}</div></div>
        <div class="sc-field"><span class="k">Waga</span><div class="sc-ws">${wChips}</div></div>
        <label class="sc-field"><span class="k">Opis</span><input name="desc" type="text" maxlength="200" placeholder="np. Funkcja kwadratowa" value="${esc(d.desc)}"></label>
        <label class="sc-field"><span class="k">Data</span><input name="date" type="date" value="${esc(d.date)}" max="${esc(today())}"></label>`;
    } else if (sh.mode === "retakePick") {
      const t = S.tests.find(y => y.id === d.tid), list = S.grades.filter(g => g.sid === d.sid).sort((a, b) => (a.date < b.date ? 1 : -1));
      inner = `<h2 id="scSheetTitle">Wynik poprawy</h2><p class="meta">${esc(sub(d.sid).name)} · ${esc(catName(t ? t.cat : "spr"))}${t && t.topic ? ` · ${esc(t.topic)}` : ""}</p>
        <label class="sc-field"><span class="k">Którą ocenę poprawiasz?</span><select name="gid">${list.map(g => `<option value="${g.id}"${g.id === d.gid ? " selected" : ""}>${esc(catName(g.cat))} ${esc(fmtShort.format(parseDay(g.date)))} · ${pctTxt(g.pct)} → ${gradeOf(g.pct, S.settings.th)}${g.desc ? ` · ${esc(g.desc)}` : ""}</option>`).join("")}</select></label>
        <div class="sc-field"><span class="k">Wynik poprawy</span><span class="sc-pctrow"><input name="pct" type="text" inputmode="decimal" autocomplete="off" placeholder="np. 85" value="${esc(d.pct)}" aria-label="Wynik poprawy w procentach"><span>%</span></span></div>
        <p class="meta">Teraz: ${RETAKE_NAME[S.settings.retake]} (zmienisz w ustawieniach).</p>`;
    } else if (sh.mode === "retake") {
      const x = gradeById(d.gid);
      inner = `<h2 id="scSheetTitle">Poprawa</h2><p class="meta">${esc(sub(x.sid).name)} · ${esc(catName(x.cat))} · ${pctTxt(x.pct)} → ${gradeOf(x.pct, S.settings.th)}. Teraz: ${RETAKE_NAME[S.settings.retake]} (zmienisz w ustawieniach).</p>
        <div class="sc-field"><span class="k">Wynik poprawy</span><span class="sc-pctrow"><input name="pct" type="text" inputmode="decimal" autocomplete="off" placeholder="np. 85" value="${esc(d.pct)}" aria-label="Wynik poprawy w procentach"><span>%</span></span></div>`;
    } else {
      inner = `<h2 id="scSheetTitle">${d.id ? "Edytuj zapowiedź" : "Zapowiedz test"}</h2>
        <label class="sc-field"><span class="k">Przedmiot</span><select name="sid">${subjOpts}</select></label>
        <label class="sc-field"><span class="k">Kiedy</span><input name="date" type="date" value="${esc(d.date)}"></label>
        <div class="sc-field"><span class="k">Rodzaj</span><div class="sc-cats">${catChips}</div></div>
        <div class="sc-field"><span class="k">Waga</span><div class="sc-ws">${wChips}</div></div>
        <label class="sc-field"><span class="k">Temat</span><input name="topic" type="text" maxlength="200" placeholder="np. Dział 2: kinematyka" value="${esc(d.topic)}"></label>
        <div class="sc-field"><span class="k">Poprawa?</span><div class="sc-cats"><button type="button" class="chip" data-scform="retakeFlag" aria-pressed="${!!d.retake}">To poprawa</button></div></div>`;
    }
    const del = sh.mode === "grade" && d.id ? `<button type="button" class="btn danger" data-scform="delGrade">Usuń ocenę</button>`
      : sh.mode === "retake" && gradeById(d.gid).retake != null ? `<button type="button" class="btn danger" data-scform="delRetake">Usuń poprawę</button>`
      : sh.mode === "test" && d.id ? `<button type="button" class="btn danger" data-scform="delTest">Usuń</button>` : "";
    el.innerHTML = `<div class="sc-backdrop" data-scform="close"></div><form class="panel sc-form" id="scForm" role="dialog" aria-modal="true" aria-labelledby="scSheetTitle" novalidate>
      ${inner}<p class="sc-err" id="scErr" role="alert"></p>
      <div class="actions"><button type="submit" class="btn primary">Zapisz</button><button type="button" class="btn" data-scform="close">Anuluj</button>${del}</div></form>`;
  }
  function openSheet(mode, data) { ui.sheet = { mode, data }; renderSheet(); const f = doc.querySelector('#scForm input[name="pct"], #scForm input[name="topic"]'); if (f && f.focus) try { f.focus(); } catch (e) {} }
  function closeSheet() { ui.sheet = null; renderSheet(); }
  function readForm() {
    const f = $("scForm"), d = ui.sheet.data, val = n => (f.querySelector(`[name="${n}"]`) || {}).value;
    if (f.querySelector('[name="sid"]')) d.sid = val("sid");
    if (f.querySelector('[name="pct"]')) d.pct = val("pct");
    if (f.querySelector('[name="desc"]')) d.desc = val("desc");
    if (f.querySelector('[name="date"]')) d.date = val("date");
    if (f.querySelector('[name="topic"]')) d.topic = val("topic");
    if (f.querySelector('select[name="gid"]')) d.gid = val("gid");
    return d;
  }
  const parsePct = v => { const n = Number(String(v == null ? "" : v).trim().replace(",", ".").replace("%", "")); return String(v).trim() !== "" && isFinite(n) && n >= 0 && n <= 100 ? r1(n) : null; };
  function submitSheet() {
    const sh = ui.sheet, d = readForm(), err = m => { const e = $("scErr"); if (e) e.textContent = m; };
    const next = exportState();
    if (sh.mode === "grade") {
      const pct = parsePct(d.pct);
      if (pct == null) return err("Wpisz wynik od 0 do 100%.");
      if (!DAY.test(d.date || "")) return err("Wybierz datę.");
      if (!sub(d.sid)) return err("Wybierz przedmiot.");
      const rec = { id: d.id || newId("g"), sid: d.sid, pct, w: d.w, cat: d.cat, desc: (d.desc || "").trim(), date: d.date, flag: null, plan: null, retake: null };
      const old = d.id && next.grades.find(x => x.id === d.id);
      if (old) Object.assign(old, { sid: rec.sid, pct: rec.pct, w: rec.w, cat: rec.cat, desc: rec.desc, date: rec.date });
      else next.grades.push(rec);
      if (d.tid) { const t = next.tests.find(x => x.id === d.tid); if (t) t.gid = rec.id; }
      const prev = exportState(); closeSheet();
      if (!old) { ui.gid = rec.id; if (!inRange(rec.date, curRange())) { ui.y0 = schoolYearOf(rec.date); ui.term = termOf(rec.date, S.settings.semEnd); } }
      const R0 = curRange(), g0 = stats(subjectGrades(S, rec.sid, R0), S.settings).grade, p0 = overview(S, R0).pasek;
      const g1 = stats(subjectGrades(normalize(next), rec.sid, R0), S.settings).grade;
      if (!old) { ui.justAdded = rec.id; if (g0 && g1 > g0) ui.levelUp = rec.sid; }
      save(next, `${old ? "Zapisano zmiany" : "Dodano ocenę"}: ${sub(rec.sid).name} — ${pctTxt(pct)} → ${gradeOf(pct, S.settings.th)}.`, prev,
        () => { if (!p0 && overview(S, curRange()).pasek && g.RytmConfetti && !still()) try { g.RytmConfetti.burst(); } catch (e) {} });
    } else if (sh.mode === "retakePick") {
      const pct = parsePct(d.pct);
      if (pct == null) return err("Wpisz wynik poprawy od 0 do 100%.");
      const x = next.grades.find(y => y.id === d.gid); if (!x) return err("Wybierz ocenę, którą poprawiasz.");
      x.retake = pct;
      const t = next.tests.find(y => y.id === d.tid); if (t) t.gid = x.id;
      const prev = exportState(); closeSheet();
      save(next, `Zapisano poprawę: ${sub(x.sid).name} — ${pctTxt(pct)} → ${gradeOf(pct, S.settings.th)}.`, prev);
    } else if (sh.mode === "retake") {
      const pct = parsePct(d.pct);
      if (pct == null) return err("Wpisz wynik poprawy od 0 do 100%.");
      const x = next.grades.find(y => y.id === d.gid); x.retake = pct;
      const prev = exportState(); closeSheet();
      save(next, `Zapisano poprawę: ${pctTxt(pct)} → ${gradeOf(pct, S.settings.th)}.`, prev);
    } else {
      if (!DAY.test(d.date || "")) return err("Wybierz datę.");
      if (!sub(d.sid)) return err("Wybierz przedmiot.");
      const rec = { id: d.id || newId("t"), sid: d.sid, date: d.date, cat: d.cat, w: d.w, topic: (d.topic || "").trim(), gid: null, retake: !!d.retake };
      const old = d.id && next.tests.find(t => t.id === d.id);
      if (old) Object.assign(old, { sid: rec.sid, date: rec.date, cat: rec.cat, w: rec.w, topic: rec.topic, retake: rec.retake }); else next.tests.push(rec);
      const prev = exportState(); closeSheet();
      save(next, `${old ? "Zapisano zmiany" : "Zapowiedziano"}: ${sub(rec.sid).name}${rec.retake ? " (poprawa)" : ""} — ${catName(rec.cat).toLowerCase()} ${when(daysBetween(today(), rec.date))}.`, prev);
    }
  }
  function onSheetClick(e) {
    const b = e.target.closest("[data-scform]"); if (!b || !ui.sheet) return;
    const a = b.dataset.scform, d = readForm();
    if (a === "close") closeSheet();
    else if (a === "cat") { d.cat = b.dataset.c; d.w = S.settings.catW[d.cat] || d.w; renderSheet(); }
    else if (a === "w") { d.w = +b.dataset.n; renderSheet(); }
    else if (a === "retakeFlag") { d.retake = !d.retake; renderSheet(); }
    else if (a === "delGrade") {
      const prev = exportState(), next = exportState(), x = next.grades.find(y => y.id === d.id);
      next.grades = next.grades.filter(y => y.id !== d.id); next.tests.forEach(t => { if (t.gid === d.id) t.gid = null; });
      closeSheet(); ui.gid = null;
      save(next, `Usunięto ocenę: ${sub(x.sid).name} — ${pctTxt(x.pct)}.`, prev);
    } else if (a === "delRetake") {
      const prev = exportState(), next = exportState(); next.grades.find(y => y.id === d.gid).retake = null;
      closeSheet(); save(next, "Usunięto poprawę.", prev);
    } else if (a === "delTest") {
      const prev = exportState(), next = exportState(); next.tests = next.tests.filter(t => t.id !== d.id);
      closeSheet(); save(next, "Usunięto zapowiedź.", prev);
    }
  }
  function onSheetInput(e) {
    if (!ui.sheet || ui.sheet.mode !== "grade" || e.target.name !== "pct") return;
    const v = parsePct(e.target.value), gr = v == null ? null : gradeOf(v, S.settings.th), o = $("scPrev"), t = $("scPrevT");
    if (o) { o.className = `sc-dot ${gcls(gr)}`; o.textContent = gr || "?"; }
    if (t) t.textContent = gr ? GRADE_NAMES[gr] : "";
  }

  /* ---------- events on the screen ---------- */
  function newGradeData(sid, extra) {
    const cat = "spr";
    return Object.assign({ id: null, sid: sid || ui.sid || S.subjects[0].id, pct: "", cat, w: S.settings.catW[cat], desc: "", date: today() }, extra || {});
  }
  function onClick(e) {
    const b = e.target.closest("[data-scact]"); if (!b || b.disabled) return;
    const a = b.dataset.scact;
    const setFlag = (gid, f) => {
      const prev = exportState(), next = exportState(), x = next.grades.find(y => y.id === gid);
      x.flag = x.flag === f ? null : f; if (x.flag !== "zle") x.plan = null;
      save(next, null, prev);
    };
    if (a === "chip") { ui.gid = ui.gid === b.dataset.gid ? null : b.dataset.gid; render(); const d = $("scGdet"); if (d && d.scrollIntoView) d.scrollIntoView({ block: "nearest" }); }
    else if (a === "openSub") { ui.sid = b.dataset.sid; ui.gid = null; ui.enter = true; render(); try { g.scrollTo({ top: 0 }); } catch (x) {} }
    else if (a === "back") { ui.sid = null; ui.gid = null; ui.enter = true; render(); }
    else if (a === "add") openSheet("grade", newGradeData(b.dataset.sid));
    else if (a === "edit") { const x = gradeById(b.dataset.gid); openSheet("grade", { id: x.id, sid: x.sid, pct: String(x.pct).replace(".", ","), cat: x.cat, w: x.w, desc: x.desc, date: x.date }); }
    else if (a === "retake") { const x = gradeById(b.dataset.gid); openSheet("retake", { gid: x.id, pct: x.retake == null ? "" : String(x.retake).replace(".", ",") }); }
    else if (a === "flag") setFlag(b.dataset.gid, b.dataset.f);
    else if (a === "term") { ui.term = b.dataset.t; ui.gid = null; render(); }
    else if (a === "yprev" || a === "ynext") { ui.y0 += a === "ynext" ? 1 : -1; ui.gid = null; render(); }
    else if (a === "tab") showTab(b.dataset.t);
    else if (a === "tm") { ui.tm = !ui.tm; ui.tmDay = null; render(); }
    else if (a === "sandbox") { ui.sandbox = ui.sandbox ? null : []; ui.tm = false; ui.gid = null; render(); try { g.scrollTo({ top: 0 }); } catch (x) {} }
    else if (a === "sbCat") { ui.sb.cat = b.dataset.c; render(); }
    else if (a === "sbAdd") { if (!ui.sandbox) return; ui.sandbox = ui.sandbox.concat([{ sid: ui.sb.sid, pct: ui.sb.pct, cat: ui.sb.cat, w: S.settings.catW[ui.sb.cat] }]); ui.justAdded = "sb" + (ui.sandbox.length - 1); render(); }
    else if (a === "sbDel") { if (!ui.sandbox) return; ui.sandbox = ui.sandbox.filter((_, i) => i !== +b.dataset.i); render(); }
    else if (a === "anf") { ui.anFilter = b.dataset.f; render(); }
    else if (a === "target") { const prev = exportState(), next = exportState(), s = next.subjects.find(x => x.id === ui.sid); s.target = +b.dataset.n; save(next, null, prev); }
    else if (a === "addTest") openSheet("test", { id: null, sid: ui.sid || S.subjects[0].id, date: addDays(today(), 7), cat: "spr", w: S.settings.catW.spr, topic: "" });
    else if (a === "editTest") { const t = S.tests.find(x => x.id === b.dataset.tid); openSheet("test", { id: t.id, sid: t.sid, date: t.date, cat: t.cat, w: t.w, topic: t.topic, retake: t.retake }); }
    else if (a === "result") {
      const t = S.tests.find(x => x.id === b.dataset.tid);
      // a retake: which grade it improves (the latest one of the same kind is picked first); otherwise a new grade
      const own = S.grades.filter(g => g.sid === t.sid).sort((a2, b2) => (a2.date < b2.date ? 1 : -1));
      if (t.retake && own.length) openSheet("retakePick", { tid: t.id, sid: t.sid, gid: (own.find(g => g.cat === t.cat && g.retake == null) || own[0]).id, pct: "" });
      else openSheet("grade", newGradeData(t.sid, { cat: t.cat, w: t.w, desc: t.topic, date: t.date <= today() ? t.date : today(), tid: t.id }));
    }
    else if (a === "rule") { ui.setOpen = true; const prev = exportState(), next = exportState(); next.settings.retake = b.dataset.r; save(next, `Poprawa: ${RETAKE_NAME[b.dataset.r]}.`, prev); }
    else if (a === "ext" || a === "counts") { ui.setOpen = true; const prev = exportState(), next = exportState(), s = next.subjects.find(x => x.id === b.dataset.sid); s[a] = !s[a]; save(next, null, prev); }
    else if (a === "delSub") { ui.setOpen = true; const prev = exportState(), next = exportState(), s = next.subjects.find(x => x.id === b.dataset.sid); next.subjects = next.subjects.filter(x => x.id !== s.id); next.tests = next.tests.filter(t => t.sid !== s.id); save(next, `Usunięto przedmiot: ${s.name}.`, prev); }
    else if (a === "addSub") {
      ui.setOpen = true; const inp = $("scNewSub"), name = (inp && inp.value || "").trim(); if (!name) return;
      const prev = exportState(), next = exportState(); let id = slug(name); while (next.subjects.some(s => s.id === id)) id += "-2";
      next.subjects.push({ id, name, ext: false, counts: true, target: null }); save(next, `Dodano przedmiot: ${name}.`, prev);
    }
  }
  function onChange(e) {
    const t = e.target;
    if (t.id === "scChartSid") { ui.chartSid = t.value; render(); return; }
    if (t.id === "scSbSid") { ui.sb.sid = t.value; return; }
    if (t.id === "scSbPct" || t.dataset.sctm != null || t.dataset.phadd != null) return;
    if (t.dataset.scplan) {
      const prev = exportState(), next = exportState(), x = next.grades.find(y => y.id === t.dataset.scplan); x.plan = r1(+t.value);
      save(next, null, prev); return;
    }
    const k = t.dataset.scset; if (!k) return;
    ui.setOpen = true;
    const prev = exportState(), next = exportState(), st = next.settings;
    if (k === "th") { const th = st.th.slice(); th[+t.dataset.i] = +t.value; if (th.every((x, i) => x >= 1 && x <= 100 && (i === 0 || x > th[i - 1]))) st.th = th; else { say().error("Progi muszą rosnąć", ["Każdy próg musi być większy od poprzedniego (od 1 do 100%)."]); render(); return; } }
    else if (k === "semEnd") { if (!DAY.test(t.value)) return; st.semEnd = t.value.slice(5); }
    else if (k === "pasek") { const v = Number(String(t.value).replace(",", ".")); if (!(v >= 1 && v <= 6)) { render(); return; } st.pasek = Math.round(v * 100) / 100; }
    else if (k === "catW") { const v = Math.round(+t.value); if (!(v >= 1 && v <= 10)) { render(); return; } st.catW[t.dataset.c] = v; }
    else if (k === "name") { const v = t.value.trim(); if (!v) { render(); return; } next.subjects.find(x => x.id === t.dataset.sid).name = v.slice(0, 60); }
    save(next, null, prev);
  }
  // the plan slider: the result line follows the finger; the plan is saved when the slider is let go (change)
  function onInput(e) {
    const t = e.target;
    if (t.id === "scSbPct") { ui.sb.pct = +t.value; const o = $("scSbOut"); if (o) o.textContent = `${pctTxt(ui.sb.pct)} → ${gradeOf(ui.sb.pct, S.settings.th)}`; return; }
    if (t.dataset.sctm != null) { const D = SP().days(curRange(), today()); ui.tmDay = D[+t.value] || ui.tmDay; const b = $("scTmBody"); if (b) tmMove(b, curRange()); return; }
    if (!t.dataset.scplan) return;
    const x = gradeById(t.dataset.scplan), v = +t.value, list = subjectGrades(S, x.sid, curRange());
    const st = stats(list, S.settings), one = stats(list.map(y => (y.id === x.id ? Object.assign({}, y, { retake: v }) : y)), S.settings);
    const o = doc.querySelector(`[data-scout="${x.id}"]`), r = doc.querySelector(`[data-scres="${x.id}"]`);
    if (o) o.textContent = `${pctTxt(v)} → ${gradeOf(v, S.settings.th)}`;
    if (r) r.textContent = `średnia z przedmiotu: ${f1(st.avg)}% → ${f1(one.avg)}%, ocena ${st.grade} → ${one.grade}`;
  }
  // the time machine moves in place: the bars glide to their new widths, the numbers roll
  function tmMove(box, R) {
    const fresh = doc.createElement("div"); fresh.innerHTML = tmBody(R);
    const oldBars = box.querySelectorAll(".sc-tm-bar i"), newBars = fresh.querySelectorAll(".sc-tm-bar i");
    if (oldBars.length !== newBars.length || !box.querySelector(".sc-tm-now")) { box.innerHTML = fresh.innerHTML; odometers(box); return; }
    newBars.forEach((n, i) => { oldBars[i].className = n.className; oldBars[i].style.width = n.style.width; });
    box.querySelectorAll("[data-od]").forEach(el => { const n = fresh.querySelector(`[data-od="${el.dataset.od}"]`); if (n && n.textContent !== el.textContent) el.textContent = n.textContent; });
    const nowEl = box.querySelector(".sc-tm-now"), nn = fresh.querySelector(".sc-tm-now");
    nowEl.firstElementChild.textContent = nn.firstElementChild.textContent;
    if (!!nowEl.querySelector(".sc-pasek") !== !!nn.querySelector(".sc-pasek")) { nowEl.innerHTML = nn.innerHTML; }
    box.querySelector(".sc-tm-day").innerHTML = fresh.querySelector(".sc-tm-day").innerHTML;
    odometers(box);
  }
  function showTab(t) { ui.tab = TABS.includes(t) ? t : "przedmioty"; ui.gid = null; ui.enter = true; if (t !== "przedmioty") ui.sid = null; render(); try { g.scrollTo({ top: 0 }); } catch (x) {} }
  // swiping sideways on the content changes the tab (not on sliders, maps, tables or anything that scrolls sideways)
  let swipe = null;
  function swipeStart(e) { const t = e.touches && e.touches[0]; if (!t || e.touches.length > 1 || ui.sheet || (e.target.closest && e.target.closest("input,select,textarea,.tablewrap,.sc-chips,.sc-tm-axis,.ph-row,.sc-fanw,.sctabs"))) { swipe = null; return; } swipe = { x: t.clientX, y: t.clientY, t: Date.now() }; }
  function swipeEnd(e) {
    const t = e.changedTouches && e.changedTouches[0]; if (!swipe || !t) return;
    const dx = t.clientX - swipe.x, dy = t.clientY - swipe.y, quick = Date.now() - swipe.t < 700; swipe = null;
    if (!quick || Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
    const i = TABS.indexOf(ui.tab), j = i + (dx < 0 ? 1 : -1); if (j < 0 || j >= TABS.length) return;
    showTab(TABS[j]); if (P && P.onTab) try { P.onTab(TABS[j]); } catch (x) {}
  }
  // the big average shrinks into the small one in the sticky bar while scrolling down (like Apple's large titles)
  let scrollQueued = false;
  function onScroll() {
    if (scrollQueued) return; scrollQueued = true;
    (g.requestAnimationFrame || (f => setTimeout(f, 16)))(() => {
      scrollQueued = false; const vs = $("v-school"); if (!vs || vs.hidden) return;
      const big = doc.querySelector("#scRoot .sc-big"); if (!big) { vs.style.setProperty("--sc-k", "1"); return; }
      const top = big.getBoundingClientRect().top, k = Math.max(0, Math.min(1, (110 - top) / 110));
      vs.style.setProperty("--sc-k", k.toFixed(3));
    });
  }

  /* ---------- charts (Chart.js, local copy) ---------- */
  const css = n => getComputedStyle(doc.documentElement).getPropertyValue(n).trim();
  // the grade limits as thin dashed lines with their grade (2..6), on the value axis
  const limitsPlugin = horizontal => ({ id: "scLimits", afterDatasetsDraw(c) {
    const ax = horizontal ? c.scales.x : c.scales.y, area = c.chartArea, ctx = c.ctx; if (!ax || !area) return;
    ctx.save(); ctx.setLineDash([3, 4]); ctx.strokeStyle = css("--muted"); ctx.globalAlpha = .55; ctx.lineWidth = 1;
    ctx.fillStyle = css("--muted"); ctx.font = "11px " + (css("--f-body") || "sans-serif");
    S.settings.th.forEach((t, i) => {
      const p = ax.getPixelForValue(t);
      ctx.beginPath(); if (horizontal) { ctx.moveTo(p, area.top); ctx.lineTo(p, area.bottom); } else { ctx.moveTo(area.left, p); ctx.lineTo(area.right, p); } ctx.stroke();
      if (horizontal) ctx.fillText(String(i + 2), p - 3, area.top - 4); else ctx.fillText(String(i + 2), area.left + 4, p - 3);
    });
    ctx.restore(); } });
  function newChart(id, cfg) { const el = $(id); if (!el || !g.Chart) return null; const c = new g.Chart(el, cfg); charts.push(c); return c; }
  const baseOpts = () => ({ responsive: true, maintainAspectRatio: false, animation: entering ? { duration: 700, easing: "easeOutQuart" } : false,
    plugins: { legend: { display: false }, tooltip: { displayColors: false } },
    scales: {} });
  function axis(o) { return Object.assign({ grid: { color: css("--line") }, ticks: { color: css("--muted") }, border: { color: css("--line") } }, o); }
  function lineFor(list) {
    let W = 0, sum = 0; const st = S.settings;
    return list.map(x => { for (const [p, w] of parts(x, st.retake, false)) { W += w; sum += p * w; } return r1(sum / W); });
  }
  function drawSubjectChart(R) { const s = sub(ui.sid); if (!s) return; drawLine("scSubChart", subjectGrades(S, s.id, R)); }
  function drawLine(id, list) {
    if (!list.length) return;
    const labels = list.map(x => fmtShort.format(parseDay(x.date)));
    const o = baseOpts();
    o.scales = { y: axis({ min: 0, max: 100, ticks: { color: css("--muted"), callback: v => v + "%" } }), x: axis({ grid: { display: false } }) };
    o.plugins.legend = { display: true, labels: { color: css("--muted"), usePointStyle: true, boxWidth: 10 } };
    o.plugins.tooltip.callbacks = { label: c => c.datasetIndex === 0 ? `${list[c.dataIndex].desc || catName(list[c.dataIndex].cat)}: ${pctTxt(c.parsed.y)} (waga ${list[c.dataIndex].w})` : `średnia: ${f1(c.parsed.y)}%` };
    newChart(id, { type: "line", data: { labels, datasets: [
      { label: "Oceny (%)", data: list.map(x => x.pct), showLine: false, pointRadius: 5, pointHoverRadius: 7, backgroundColor: css("--accent"), borderColor: css("--accent"), pointBackgroundColor: css("--accent"), pointBorderColor: css("--surface"), pointBorderWidth: 2, pointStyle: "circle" },
      { label: "Średnia", data: lineFor(list), borderColor: css("--trend"), backgroundColor: css("--trend"), borderWidth: 2, pointRadius: 0, pointStyle: "line", tension: 0 }] }, options: o, plugins: [limitsPlugin(false)] });
  }
  function drawCharts(R) {
    const O = overview(S, R), rows = O.rows.filter(r => r.st.avg != null).sort((a, b) => b.st.avg - a.st.avg);
    if (!rows.length) return;
    const ob = baseOpts(); ob.indexAxis = "y"; ob.layout = { padding: { top: 14 } };
    ob.scales = { x: axis({ min: 0, max: 100, ticks: { color: css("--muted"), callback: v => v + "%" } }), y: axis({ grid: { display: false } }) };
    ob.plugins.tooltip.callbacks = { label: c => `${f1(c.parsed.x)}% → ${rows[c.dataIndex].st.grade} (${GRADE_NAMES[rows[c.dataIndex].st.grade]})` };
    newChart("scBars", { type: "bar", data: { labels: rows.map(r => r.s.name), datasets: [{ data: rows.map(r => r1(r.st.avg)), backgroundColor: css("--accent"), borderRadius: 4, barPercentage: .7, categoryPercentage: .9 }] }, options: ob, plugins: [limitsPlugin(true)] });
    drawLine("scLine", subjectGrades(S, ui.chartSid, R));
    const counts = [1, 2, 3, 4, 5, 6].map(n => S.grades.filter(x => inRange(x.date, R) && gradeOf(x.pct, S.settings.th) === n).length);
    const od = baseOpts(); od.scales = { y: axis({ beginAtZero: true, ticks: { color: css("--muted"), precision: 0 } }), x: axis({ grid: { display: false } }) };
    od.plugins.tooltip.callbacks = { title: c => `${c[0].label} — ${GRADE_NAMES[+c[0].label]}`, label: c => `${c.parsed.y} ${plural(c.parsed.y, "ocena", "oceny", "ocen")}` };
    newChart("scDist", { type: "bar", data: { labels: ["1", "2", "3", "4", "5", "6"], datasets: [{ data: counts, backgroundColor: css("--accent"), borderRadius: 4 }] }, options: od });
    const tr = trend(S, R).filter(p => p.avg != null);
    const ot = baseOpts(); ot.scales = { y: axis({ suggestedMin: 1, suggestedMax: 6, ticks: { color: css("--muted") } }), x: axis({ grid: { display: false } }) };
    ot.plugins.tooltip.callbacks = { label: c => `średnia końcowa: ${f2(c.parsed.y)}` };
    newChart("scTrend", { type: "line", data: { labels: tr.map(p => fmtShort.format(parseDay(p.date))), datasets: [{ data: tr.map(p => p.avg), borderColor: css("--accent"), borderWidth: 2, pointRadius: 3, tension: 0 }] }, options: ot });
  }

  function mount() {
    const root = $("scRoot"); if (!root) return;
    root.addEventListener("click", onClick);
    root.addEventListener("change", onChange);
    root.addEventListener("input", onInput);
    // the hover box of a grade must stay on the screen: shift it left or right when the grade is near an edge
    root.addEventListener("mouseover", e => {
      const c = e.target.closest(".sc-chip"); if (!c) return;
      const tip = c.querySelector(".sc-tip"); if (!tip) return;
      tip.style.left = "50%"; tip.style.transform = "translateX(-50%)";
      const r = tip.getBoundingClientRect(), vw = doc.documentElement.clientWidth, m = 8;
      if (!r.width) return;
      const shift = r.left < m ? m - r.left : r.right > vw - m ? vw - m - r.right : 0;
      if (shift) tip.style.transform = `translateX(calc(-50% + ${Math.round(shift)}px))`;
    });
    root.addEventListener("toggle", e => { if (e.target.id === "scSet") ui.setOpen = e.target.open; }, true);
    for (const t of TABS) { const b = $("sct-" + t); if (b) b.addEventListener("click", () => { showTab(t); if (P && P.onTab) try { P.onTab(t); } catch (e) {} }); }
    const nav = $("sct-przedmioty") && $("sct-przedmioty").parentNode;
    if (nav && !nav.querySelector(".sc-pill")) { const pill = doc.createElement("span"); pill.className = "sc-pill"; pill.setAttribute("aria-hidden", "true"); nav.insertBefore(pill, nav.firstChild); }
    const vs = $("v-school");
    if (vs) { vs.addEventListener("touchstart", swipeStart, { passive: true }); vs.addEventListener("touchend", swipeEnd, { passive: true }); }
    g.addEventListener("scroll", onScroll, { passive: true });
    g.addEventListener("resize", movePill);
    if ($("scAdd")) $("scAdd").addEventListener("click", () => { if (canWrite()) openSheet("grade", newGradeData()); });
    const sh = $("scSheet");
    if (sh) {
      sh.addEventListener("click", onSheetClick);
      sh.addEventListener("input", onSheetInput);
      sh.addEventListener("submit", e => { e.preventDefault(); submitSheet(); });
      doc.addEventListener("keydown", e => { if (e.key === "Escape" && ui.sheet) closeSheet(); });
    }
  }
  // the calendar (Dziś) adds and changes announced tests through these: the same list as "Sprawdziany"
  function saveTest(t) {
    if (!canWrite() || !t || !sub(t.sid) || !DAY.test(t.date || "")) return false;
    const prev = exportState(), next = exportState(), cat = CATS.some(c => c.id === t.cat) ? t.cat : "spr";
    const old = t.id && next.tests.find(x => x.id === t.id);
    const rec = { id: (old && old.id) || newId("t"), sid: t.sid, date: t.date, cat, w: old && old.cat === cat ? old.w : S.settings.catW[cat], topic: str(t.topic, 200), gid: old ? old.gid : null, retake: t.retake === true };
    if (old) Object.assign(old, rec); else next.tests.push(rec);
    return save(next, `${old ? "Zapisano" : "Dodano test"}: ${catName(cat)} — ${sub(t.sid).name}${rec.retake ? " (poprawa)" : ""}, ${fmtShort.format(parseDay(t.date))}.`, prev);
  }
  function deleteTest(id) {
    const t = S.tests.find(x => x.id === id); if (!t || !canWrite()) return false;
    const prev = exportState(), next = exportState(); next.tests = next.tests.filter(x => x.id !== id);
    return save(next, `Usunięto test: ${catName(t.cat)} — ${sub(t.sid) ? sub(t.sid).name : ""}.`, prev);
  }
  // tests only: a fixed "now"
  function setClock(fn) { now = fn || (() => new Date()); ui.y0 = null; ui.term = null; }

  const api = Object.assign({}, core, { attach, render, mount, exportState, setClock, showTab, ui, saveTest, deleteTest, canWrite, icon, iconKey, odometers, onScroll });
  Object.defineProperty(api, "state", { get: exportState, enumerable: true });
  g.RytmSchool = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
