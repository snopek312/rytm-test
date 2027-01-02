// Rytm: the day (Dziś) — one place for everything: today's lessons (from the timetable), habits, announced tests
// (Szkoła — added here or there, it is the same list), competitions (Frekwencja), steps of goals (Cele) and the user's
// own events in his own categories (a name, a colour, in the legend or not); the next 7 days; a month calendar; the
// timetable editor with the bell times, and a timetable code that can be pasted in (and copied out).
// Trainings are not shown here on purpose: they have their own place (Pływanie).
// Saved state (one record in meta "plan"):
//   {v:1, bells:[{n, from, to}], lessons:{"1":[{n, subject, room}], ..., "5":[...]}, events:[{id, title, date, time, end, place, cat, note}],
//    cats:[{id, name, color, legend, builtin}]}
// An event's time is optional; "end" (4.12.2026) is the hour it ends — only with a start, later than it, the same day; "place"
// (4.12.2026) is where (free text). A place gets a link that opens the Maps app — only when tapped: nothing is sent by itself.
// "cancel" (19.12.2026): {from, to} = lessons from..to (numbers of the timetable) that do not take place that day because of
// the event (e.g. a school trip), or null; only offered for events in the category "Szkoła". Those lessons are shown struck
// out, "Teraz / Następna lekcja" skips them and so does the default day of homework. An older version of the app drops
// this field when it loads a backup (as with "end"/"place").
// "free" (2.01.2027): [{id, title, from, to}] = days off school typed in (both ends count); "noHol": [day] = public holidays with
// lessons anyway. Both kept only when there are any. Days off: these, the winter break and the summer from the dates of the school
// year, and the public holidays (counted here, no internet). On such a day there are no lessons; trainings and habits do not change.
(function (g) {
  "use strict";

  /* ================= core (no DOM) ================= */
  const DAY = /^\d{4}-\d{2}-\d{2}$/, HM = /^([01]\d|2[0-3]):[0-5]\d$/, CAT_ID = /^[a-z0-9-]{1,24}$/;
  // colours = theme tokens, so they also work in the dark theme
  const COLORS = [["accent", "morski"], ["h0", "niebieski"], ["h5", "fioletowy"], ["h4", "różowy"], ["bad", "czerwony"], ["h1", "pomarańczowy"],
    ["h3", "bursztynowy"], ["rope", "złoty"], ["good", "zielony"], ["h2", "miętowy"], ["muted", "szary"]].map(([k, name]) => ({ k, name }));
  // the categories of what is added by itself (from Szkoła, Frekwencja, Cele, Urodziny): the colour and the legend can change, they cannot be deleted
  const BUILTIN = [{ id: "test", name: "Testy", color: "h0" }, { id: "zaw", name: "Zawody", color: "rope" }, { id: "cel", name: "Kroki celów", color: "h5" }, { id: "ur", name: "Urodziny", color: "h4" }, { id: "wolne", name: "Wolne od szkoły", color: "good" }];
  const DEFAULT_CATS = [{ id: "szkola", name: "Szkoła", color: "h1" }, { id: "sport", name: "Sport", color: "h2" }, { id: "wymiana", name: "Wymiana", color: "h3" },
    { id: "rodzina", name: "Rodzina i znajomi", color: "bad" }, { id: "inne", name: "Inne", color: "accent" }];
  // the kinds of tests that can be added from the calendar (ids of Szkoła's categories)
  const TEST_KINDS = ["pk", "spr", "kart", "odp", "prez", "proj", "inne"];
  const BELLS = [["07:10", "07:55"], ["08:00", "08:45"], ["08:55", "09:40"], ["09:50", "10:35"], ["10:55", "11:40"], ["11:50", "12:35"], ["12:45", "13:30"],
    ["13:35", "14:20"], ["14:25", "15:10"], ["15:15", "16:00"], ["16:05", "16:50"]];
  const MAXN = BELLS.length - 1;
  const EXTRA_SUBJECTS = ["Religia", "Etyka", "Godzina z wychowawcą", "Zajęcia dodatkowe", "Okienko"];
  const KIND_ORDER = ["wolne", "zawody", "urodziny", "test", "cel", "wydarzenie"];
  const CODE_DOW = ["PN", "WT", "SR", "CZ", "PT", "SO", "ND"];
  const DOW_OF = { PN: 1, PON: 1, WT: 2, SR: 3, "ŚR": 3, CZ: 4, CZW: 4, PT: 5, SO: 6, SB: 6, ND: 7, NDZ: 7 };
  const DOW = ["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"];
  const pad = n => String(n).padStart(2, "0");
  const has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseDay = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d, 12); };
  const addDays = (k, n) => { const d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d); };
  const daysBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 864e5);
  const isoDow = k => { const w = parseDay(k).getDay(); return w === 0 ? 7 : w; };
  const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function defaultCats() { return BUILTIN.concat(DEFAULT_CATS).map(c => ({ id: c.id, name: c.name, color: c.color, legend: true, builtin: BUILTIN.some(b => b.id === c.id) })); }
  function normCats(list) {
    if (!Array.isArray(list)) return defaultCats();
    const ids = new Set(), names = new Set(), out = [];
    for (const c of list) {
      if (!c || typeof c.id !== "string" || !CAT_ID.test(c.id) || ids.has(c.id)) continue;
      const b = BUILTIN.find(x => x.id === c.id), name = str(c.name, 24) || (b ? b.name : "");
      if (!name || names.has(name.toLowerCase())) continue;
      ids.add(c.id); names.add(name.toLowerCase());
      out.push({ id: c.id, name, color: COLORS.some(x => x.k === c.color) ? c.color : b ? b.color : "accent", legend: c.legend !== false, builtin: !!b });
    }
    BUILTIN.forEach((b, i) => { if (!ids.has(b.id)) out.splice(Math.min(i, out.length), 0, { id: b.id, name: b.name, color: b.color, legend: true, builtin: true }); });
    return out;
  }
  function defaults() { return { v: 1, bells: BELLS.map(([from, to], n) => ({ n, from, to })), lessons: {}, events: [], cats: defaultCats() }; }
  function normLessons(list) {
    const seen = new Set();
    return (Array.isArray(list) ? list : []).filter(l => l && Number.isInteger(l.n) && l.n >= 0 && l.n <= MAXN && str(l.subject, 40) && !seen.has(l.n) && seen.add(l.n))
      .map(l => ({ n: l.n, subject: str(l.subject, 40), room: str(l.room, 12) })).sort((a, b) => a.n - b.n);
  }
  // lessons cancelled by an event: whole numbers of the timetable, from ≤ to (turned round when typed the other way)
  function normCancel(c) {
    if (!c || typeof c !== "object") return null;
    const ok = v => Number.isInteger(v) && v >= 0 && v <= MAXN;
    let from = ok(c.from) ? c.from : null, to = ok(c.to) ? c.to : null;
    if (from == null && to == null) return null;
    if (from == null) from = to; if (to == null) to = from;
    return from <= to ? { from, to } : { from: to, to: from };
  }
  // the numbers of the lessons cancelled on day k, each with the event that cancels it: Map n -> title
  function cancelledOn(state, k) {
    const m = new Map();
    for (const e of state.events) if (e.date === k && e.cancel) for (let n = e.cancel.from; n <= e.cancel.to; n++) if (!m.has(n)) m.set(n, e.title);
    return m;
  }
  function normalize(raw) {
    const o = raw && typeof raw === "object" ? raw : null;
    if (!o) return defaults();
    const D = defaults();
    const bells = D.bells.map(b => { const x = Array.isArray(o.bells) ? o.bells.find(y => y && y.n === b.n) : null; return x && HM.test(x.from || "") && HM.test(x.to || "") && x.to > x.from ? { n: b.n, from: x.from, to: x.to } : b; });
    const lessons = {};
    for (let d = 1; d <= 7; d++) { const ok = normLessons(o.lessons && o.lessons[d]); if (ok.length) lessons[d] = ok; }
    const ids = new Set();
    // an event keeps its category id even when that category was deleted (then it shows as "bez kategorii"; undo brings it back)
    const events = (Array.isArray(o.events) ? o.events : []).filter(e => e && typeof e.id === "string" && e.id && !ids.has(e.id) && str(e.title, 80) && DAY.test(e.date || "") && ids.add(e.id))
      .map(e => { const time = HM.test(e.time || "") ? e.time : null;
        return { id: e.id, title: str(e.title, 80), date: e.date, time, end: time && HM.test(e.end || "") && e.end > time ? e.end : null, place: str(e.place, 120),
          cat: typeof e.cat === "string" && CAT_ID.test(e.cat) ? e.cat : "inne", note: str(e.note, 200), cancel: normCancel(e.cancel) }; });
    const out = { v: 1, bells, lessons, events, cats: normCats(o.cats) };
    // the reminder of the calendar export (.ics, 20.12.2026); kept only once chosen
    // the dates of the school year typed in (20.12.2026); kept only once typed
    if (o.year && typeof o.year === "object") { const y = {}; for (const k of ["start", "ferieFrom", "ferieTo", "end"]) if (DAY.test(o.year[k] || "")) y[k] = o.year[k]; if (y.ferieFrom && y.ferieTo && y.ferieTo < y.ferieFrom) delete y.ferieTo; out.year = y; }
    const free = normFree(o.free), noHol = [...new Set((Array.isArray(o.noHol) ? o.noHol : []).filter(k => typeof k === "string" && DAY.test(k)))].sort();
    if (free.length) out.free = free; if (noHol.length) out.noHol = noHol;
    if (o.ics && typeof o.ics === "object") out.ics = { alarm: ["day", "hour", "none"].includes(o.ics.alarm) ? o.ics.alarm : "day", at: HM.test(o.ics.at || "") ? o.ics.at : "18:00" };
    return out;
  }
  // what goes to the calendar file: tests not written yet, events and competitions from day `from` on (each with a stable uid)
  function icsItems(state, src, from) {
    const s = src || {}, sc = s.school, out = [];
    const subj = id => (((sc && sc.subjects) || []).find(x => x.id === id) || { name: "?" }).name, kind = id => ((s.schoolCats || []).find(c => c.id === id) || { name: "Test" }).name.toLowerCase();
    for (const t of (sc && sc.tests) || []) if (t.date >= from && !t.gid) out.push({ uid: `rytm-test-${t.id}@rytm`, title: `${subj(t.sid)}${t.retake ? " (poprawa)" : ""} — ${kind(t.cat)}`, date: t.date, note: t.topic || "" });
    for (const e of state.events) if (e.date >= from) out.push({ uid: `rytm-ev-${e.id}@rytm`, title: e.title, date: e.date, time: e.time, end: e.end, place: e.place, note: e.note });
    for (const m of s.meets || []) if (m.date >= from) out.push({ uid: `rytm-meet-${m.id}@rytm`, title: `Zawody: ${m.name}`, date: m.date, time: (m.starts || []).map(x => x.at).filter(Boolean).sort()[0] || null,
      note: (m.starts || []).map(x => `${x.dist} m ${({ free: "kraulem", back: "grzbietem", breast: "żabką", fly: "motylkiem", im: "zmiennym" })[x.stroke] || ""}${x.at ? " " + x.at : ""}`).join(", ") });
    return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }
  /* ---------- days off school ---------- */
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), q = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - q + 15) % 30,
      i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    return `${y}-${pad(Math.floor(n / 31))}-${pad(n % 31 + 1)}`;
  }
  // the public holidays of a year: day -> name (Wigilia since 2025)
  const HOLS = {};
  function holidays(y) {
    if (HOLS[y]) return HOLS[y];
    const E = easter(y), o = { [`${y}-01-01`]: "Nowy Rok", [`${y}-01-06`]: "Trzech Króli", [E]: "Wielkanoc", [addDays(E, 1)]: "Poniedziałek Wielkanocny", [`${y}-05-01`]: "Święto Pracy", [`${y}-05-03`]: "Święto Konstytucji 3 Maja",
      [addDays(E, 49)]: "Zielone Świątki", [addDays(E, 60)]: "Boże Ciało", [`${y}-08-15`]: "Wniebowzięcie NMP", [`${y}-11-01`]: "Wszystkich Świętych", [`${y}-11-11`]: "Święto Niepodległości", [`${y}-12-25`]: "Boże Narodzenie", [`${y}-12-26`]: "Drugi dzień świąt" };
    if (y >= 2025) o[`${y}-12-24`] = "Wigilia";
    return (HOLS[y] = o);
  }
  const FREE_MAX = 120;
  function normFree(list) {
    const ids = new Set();
    return (Array.isArray(list) ? list : []).filter(f => f && typeof f.id === "string" && f.id && !ids.has(f.id) && str(f.title, 60) && DAY.test(f.from || "") && DAY.test(f.to || "") && f.from <= f.to && daysBetween(f.from, f.to) < FREE_MAX && ids.add(f.id))
      .map(f => ({ id: f.id, title: str(f.title, 60), from: f.from, to: f.to })).sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
  }
  // why there is no school on day k: [{kind: wolne | ferie | wakacje | swieto, title, from, to, id?}], the user's own first; [] = nothing special
  function freesOn(state, k) {
    const out = (state.free || []).filter(f => f.from <= k && k <= f.to).map(f => ({ kind: "wolne", id: f.id, title: f.title, from: f.from, to: f.to })), Y = yearDates(state, k);
    if (Y.ferieFrom && Y.ferieTo && Y.ferieFrom <= k && k <= Y.ferieTo) out.push({ kind: "ferie", title: "Ferie zimowe", from: Y.ferieFrom, to: Y.ferieTo });
    if (k > Y.end) out.push({ kind: "wakacje", title: "Wakacje", from: addDays(Y.end, 1), to: addDays(yearDates(state, `${Y.y0 + 1}-09-01`).start, -1) });
    else if (k < Y.start) out.push({ kind: "wakacje", title: "Wakacje", from: addDays(yearDates(state, `${Y.y0}-07-01`).end, 1), to: addDays(Y.start, -1) });
    const h = holidays(+k.slice(0, 4))[k];
    if (h && !(state.noHol || []).includes(k)) out.push({ kind: "swieto", title: h, from: k, to: k });
    return out;
  }
  // a day that has lessons in an ordinary week (without a timetable: Monday to Friday)
  const usualDay = (state, k) => (Object.values(state.lessons).some(l => l.length) ? (state.lessons[isoDow(k)] || []).length > 0 : isoDow(k) <= 5);
  const isSchoolDay = (state, k) => usualDay(state, k) && !freesOn(state, k).length;
  // the whole time off around day k, weekends next to it included: {title, from, back: the first school day, days: left with k}.
  // null on a school day and on an ordinary weekend
  function freeRun(state, k) {
    if (isSchoolDay(state, k)) return null;
    const names = {}, look = d => { const f = freesOn(state, d)[0]; if (f && usualDay(state, d)) names[f.title] = (names[f.title] || 0) + 1; };
    let from = k, back = addDays(k, 1), i = 0; look(k);
    while (i++ < FREE_MAX && !isSchoolDay(state, back)) { look(back); back = addDays(back, 1); }
    if (i > FREE_MAX) return null;
    for (i = 0; i < FREE_MAX; i++) { const d = addDays(from, -1); if (isSchoolDay(state, d)) break; look(d); from = d; }
    const top = Object.keys(names).sort((a, b) => names[b] - names[a])[0]; if (!top) return null;
    const mine = freesOn(state, k)[0];
    return { title: mine ? mine.title : top, from, back, days: daysBetween(k, back) };
  }
  // the next public holiday that takes a school day away and is not inside another break
  function nextHoliday(state, T, days = 90) {
    for (let i = 1; i <= days; i++) { const k = addDays(T, i), f = freesOn(state, k); if (f.length === 1 && f[0].kind === "swieto" && usualDay(state, k)) return f[0]; }
    return null;
  }

  const NO_CAT = { id: "", name: "Bez kategorii", color: "muted", legend: false, builtin: false, missing: true };
  const catOf = (state, id) => state.cats.find(c => c.id === id) || NO_CAT;
  // "14:15–18:00", "14:15" or ""
  const timeText = e => (e.time ? e.time + (e.end ? "–" + e.end : "") : "");
  // the link that opens the place in the Maps app (on the iPhone: Apple Maps); used only when the user taps it
  const mapUrl = place => "https://maps.apple.com/?q=" + encodeURIComponent(String(place || "").trim());
  // the lessons of a day (none on a day off school) with their bell times; a lesson cancelled by an event has cancelled: true and why (the event's title)
  function lessonsOn(state, k) {
    if (!(state.lessons[isoDow(k)] || []).length || freesOn(state, k).length) return [];
    const off = cancelledOn(state, k);
    return (state.lessons[isoDow(k)] || []).map(l => { const b = state.bells.find(x => x.n === l.n), o = { n: l.n, subject: l.subject, room: l.room, from: b.from, to: b.to };
      if (off.has(l.n)) { o.cancelled = true; o.why = off.get(l.n); } return o; });
  }
  // Countdowns (20.12.2026). The year 2026/27 in warmińsko-mazurskie (MEN): classes from 1.09.2026 to 25.06.2027, winter break
  // 15–28.02.2027. Other years: 1 September (a weekend → the Monday after) to the Friday between 20 and 26 June; the winter break
  // only when typed in (it differs by region and year). Everything can be changed in "Daty roku szkolnego".
  const KNOWN_YEARS = { 2026: { start: "2026-09-01", ferieFrom: "2027-02-15", ferieTo: "2027-02-28", end: "2027-06-25" } };
  function yearOf(k) { const [y, m] = k.split("-").map(Number); return m >= 8 ? y : y - 1; }   // from August: the coming year
  function defaultYear(y0) {
    if (KNOWN_YEARS[y0]) return Object.assign({}, KNOWN_YEARS[y0]);
    let st = `${y0}-09-01`; while ([5, 6, 7].includes(isoDow(st))) st = addDays(st, 1);
    let en = `${y0 + 1}-06-20`; while (isoDow(en) !== 5) en = addDays(en, 1);
    return { start: st, end: en };
  }
  // the dates in force on day T: typed in (when they are about this year) over the defaults
  function yearDates(state, T) {
    const y0 = yearOf(T), D = defaultYear(y0), typed = state.year || {};
    const mine = typed.start ? yearOf(typed.start) === y0 : typed.end ? yearOf(addDays(typed.end, -30)) === y0 : false;
    return Object.assign(D, mine ? typed : {}, { y0, typed: mine });
  }
  // -> {rows:[{id, label, from, to, days, during}], progress:{pct, done, total}|null}
  function countdowns(state, T, o = {}) {
    const Y = yearDates(state, T), rows = [];
    const add = (id, label, from, to) => { if (!from) return; const end = to || from; if (end < T) return; rows.push({ id, label, from, to: to || null, days: daysBetween(T, from), during: from <= T && !!to && T <= to, left: to ? daysBetween(T, to) : null }); };
    add("ferie", "Ferie zimowe", Y.ferieFrom, Y.ferieTo);
    if (o.free) {
      for (const f of (state.free || []).filter(f => f.to >= T).slice(0, 3)) add("wolne-" + f.id, f.title, f.from, f.to);
      const h = nextHoliday(state, T); if (h) add("swieto", h.title, h.from);
    }
    if (o.semEnd) { const sem = `${Y.y0 + 1}-${o.semEnd}`; if (sem >= Y.start) add("sem", "Koniec semestru", sem); }
    if (Y.end) add("wakacje", "Wakacje", addDays(Y.end, 1));
    const comp = (o.meets || []).filter(m => m.date >= T).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
    const att = Object.keys(o.cancelled || {}).filter(k => o.cancelled[k] === "Zawody" && k >= T).sort()[0];
    if (comp && (!att || comp.date <= att)) add("zawody", `Zawody: ${comp.name}`, comp.date); else if (att) add("zawody", "Zawody", att);
    rows.sort((a, b) => a.days - b.days);
    const total = daysBetween(Y.start, Y.end), done = Math.max(0, Math.min(total, daysBetween(Y.start, T)));
    return { rows, progress: T >= Y.start && T <= Y.end && total > 0 ? { pct: Math.round(done / total * 100), done, total } : null, year: Y };
  }
  // Dziś as a timeline (20.12.2026): the lessons and the events with an hour in the order of the day, where the "teraz" line goes
  // (after every row that has started), and the things without an hour (tests, birthdays…) apart. -> {allDay, rows, nowAt}
  function dayTimeline(lessons, items, hmNow) {
    const rows = (lessons || []).map(l => ({ kind: "lesson", from: l.from, to: l.to, l }))
      .concat((items || []).filter(i => i.time).map(i => ({ kind: "item", from: i.time, to: i.end || null, i })))
      .sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : a.kind === "lesson" ? -1 : 1));
    const nowAt = hmNow == null ? -1 : rows.filter(r => r.from <= hmNow).length;
    return { allDay: (items || []).filter(i => !i.time), rows, nowAt };
  }
  // the lesson going on at hh:mm, and the next one (cancelled lessons are skipped)
  function nowLesson(list, hm) { const on = list.filter(l => !l.cancelled); return { current: on.find(l => l.from <= hm && hm < l.to) || null, next: on.find(l => l.from > hm) || null }; }

  // everything on day k except the lessons, in a fixed order (timed events first, by their time)
  // src: {school:{tests, subjects}, schoolCats, attendance:{cancelled}, goalsDue(from, to), birthdaysOn(k)}
  function agenda(state, src, k) {
    const out = [], s = src || {}, att = s.attendance;
    if (att && has(att.cancelled, k) && att.cancelled[k] === "Zawody") out.push({ kind: "zawody", title: "Zawody", cat: "zaw" });
    for (const x of (s.birthdaysOn ? s.birthdaysOn(k) : [])) out.push({ kind: "urodziny", title: x.p.name, sub: x.age != null ? `kończy ${x.age}` : "", cat: "ur", bid: x.p.id });
    // a day off is written on its first day only
    for (const x of freesOn(state, k)) if (x.from === k) out.push({ kind: "wolne", title: x.title, sub: rangeText(x), cat: "wolne", fid: x.id || null });
    const sc = s.school, subj = id => ((sc && sc.subjects) || []).find(x => x.id === id), kindName = id => ((s.schoolCats || []).find(c => c.id === id) || { name: "Test" }).name;
    for (const t of (sc && sc.tests) || []) if (t.date === k)
      out.push({ kind: "test", title: `${subj(t.sid) ? subj(t.sid).name : "?"}${t.retake ? " (poprawa)" : ""}`, sub: t.topic || "", tag: kindName(t.cat).toLowerCase(), cat: "test", tid: t.id, done: !!t.gid });
    for (const x of (s.goalsDue ? s.goalsDue(k, k) : [])) out.push({ kind: "cel", title: x.step.title, sub: x.goal.title, cat: "cel", gid: x.goal.id });
    for (const e of state.events) if (e.date === k) out.push({ kind: "wydarzenie", title: e.title, sub: e.note, time: e.time, end: e.end, place: e.place, cat: e.cat, id: e.id, cancel: e.cancel });
    return out.sort((a, b) => (a.time && b.time ? (a.time < b.time ? -1 : a.time > b.time ? 1 : 0) : a.time ? -1 : b.time ? 1 : KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind)));
  }
  const dm = k => { const d = parseDay(k); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`; };
  const rangeText = x => (x.from === x.to ? "" : `${dm(x.from)}–${dm(x.to)}`);
  // the days of a month view: whole weeks from Monday; each with the categories on it (for the dots)
  function monthGrid(state, src, y, m) {
    const first = `${y}-${pad(m + 1)}-01`, last = dayKey(new Date(y, m + 1, 0, 12)), out = [];
    for (let k = addDays(first, 1 - isoDow(first)), end = addDays(last, 7 - isoDow(last)); k <= end; k = addDays(k, 1)) {
      const items = agenda(state, src, k);
      out.push({ k, inMonth: k >= first && k <= last, lessons: lessonsOn(state, k).length, free: freesOn(state, k).map(x => x.title), cats: [...new Set(items.map(i => i.cat))], count: items.length });
    }
    return out;
  }

  // the timetable as text: one line for the bells, one per day ("PN 1 Fizyka @36 | 2 Język angielski @24")
  function codeOf(state) {
    const lines = ["RYTM PLAN LEKCJI", "DZWONKI " + state.bells.map(b => `${b.n} ${b.from}-${b.to}`).join(" | ")];
    for (let d = 1; d <= 7; d++) { const l = state.lessons[d]; if (l && l.length) lines.push(`${CODE_DOW[d - 1]} ` + l.map(x => `${x.n} ${x.subject}${x.room ? " @" + x.room : ""}`).join(" | ")); }
    return lines.join("\n");
  }
  const hhmm = (h, m) => `${pad(+h)}:${m}`;
  // the code back: {bells: [{n, from, to}] | null, lessons: {dow: [...]}, days, count, errors: [text]}
  function parseCode(text) {
    const res = { bells: null, lessons: {}, days: 0, count: 0, errors: [] };
    const lines = String(text || "").split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    lines.forEach((line, li) => {
      const m = /^([^\s:]+):?\s*(.*)$/.exec(line), head = m[1].toUpperCase(), parts = m[2].split("|").map(x => x.trim()).filter(Boolean);
      if (head === "RYTM") return;
      if (head === "DZWONKI") {
        const bells = [], seen = new Set();
        for (const p of parts) {
          const b = /^(\d{1,2})[.)]?\s+(\d{1,2}):([0-5]\d)\s*[-–]\s*(\d{1,2}):([0-5]\d)$/.exec(p);
          const from = b && hhmm(b[2], b[3]), to = b && hhmm(b[4], b[5]);
          if (!b || +b[1] > MAXN || seen.has(+b[1]) || !HM.test(from) || !HM.test(to) || to <= from) { res.errors.push(`Dzwonki: nie rozumiem „${p}”.`); continue; }
          seen.add(+b[1]); bells.push({ n: +b[1], from, to });
        }
        res.bells = bells;
        return;
      }
      const d = DOW_OF[head];
      if (!d) { res.errors.push(`Linia ${li + 1}: nie wiem, co znaczy „${m[1]}” (na początku linii ma być dzień: PN, WT, SR, CZ, PT).`); return; }
      const list = [], seen = new Set();
      for (const p of parts) {
        const x = /^(\d{1,2})[.)]?\s+([^@]+?)(?:\s*@\s*(.+))?$/.exec(p);
        if (!x || +x[1] > MAXN || seen.has(+x[1])) { res.errors.push(`${DOW[d - 1]}: nie rozumiem „${p}”.`); continue; }
        seen.add(+x[1]); list.push({ n: +x[1], subject: x[2].trim().slice(0, 40), room: (x[3] || "").trim().slice(0, 12) });
      }
      if (!has(res.lessons, d)) res.days++;
      res.lessons[d] = list.sort((a, b) => a.n - b.n);
    });
    res.count = Object.values(res.lessons).reduce((a, l) => a + l.length, 0);
    return res;
  }
  // a parsed code put into the state: the bells it has and the days it has (the other days stay)
  function applyCode(state, code) {
    const next = JSON.parse(JSON.stringify(state));
    for (const b of code.bells || []) { const x = next.bells.find(y => y.n === b.n); if (x) { x.from = b.from; x.to = b.to; } }
    for (const d of Object.keys(code.lessons)) next.lessons[d] = code.lessons[d].map(l => Object.assign({}, l));
    return normalize(next);
  }

  // the heading of a day ahead (19.12.2026, as in Szkoła → Sprawdziany): "Dziś", "Jutro", "czwartek (24.12)"
  const WEEKDAYS = ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"];
  function dayLabel(T, k) {
    const n = daysBetween(T, k), d = parseDay(k);
    return n === 0 ? "Dziś" : n === 1 ? "Jutro" : `${WEEKDAYS[d.getDay()]} (${pad(d.getDate())}.${pad(d.getMonth() + 1)})`;
  }

  const core = { easter, holidays, freesOn, isSchoolDay, freeRun, nextHoliday, KNOWN_YEARS, yearOf, defaultYear, yearDates, countdowns, dayTimeline, icsItems, dayLabel, normCancel, cancelledOn, COLORS, BUILTIN, DEFAULT_CATS, TEST_KINDS, BELLS, EXTRA_SUBJECTS, defaults, normalize, catOf, timeText, mapUrl, lessonsOn, nowLesson, agenda, monthGrid, codeOf, parseCode, applyCode, isoDow, dayKey, parseDay, addDays, daysBetween };

  /* ================= view ================= */
  const doc = g.document;
  if (!doc) { g.RytmPlan = core; if (typeof module !== "undefined" && module.exports) module.exports = core; return; }
  const $ = id => doc.getElementById(id);
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtDay = new Intl.DateTimeFormat("pl-PL", { weekday: "long", day: "numeric", month: "long" });
  const fmtShortDay = new Intl.DateTimeFormat("pl-PL", { weekday: "short", day: "numeric", month: "short" });
  const fmtMonth = new Intl.DateTimeFormat("pl-PL", { month: "long", year: "numeric" });
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return n === 1 ? one : (a >= 2 && a <= 4 && (b < 12 || b > 14)) ? few : many; };
  const when = n => (n === 0 ? "dziś" : n === 1 ? "jutro" : n === 2 ? "pojutrze" : n > 0 ? `za ${n} ${plural(n, "dzień", "dni", "dni")}` : n === -1 ? "wczoraj" : `${-n} ${plural(-n, "dzień", "dni", "dni")} temu`);
  const say = () => (g.Rytm && g.Rytm.notify) || { info() {}, error() {} };
  const dot = (color, extra) => `<i class="pl-dot${extra ? " " + extra : ""}" style="--c:var(--${esc(color)})" aria-hidden="true"></i>`;

  let S = defaults(), P = null, now = () => new Date();
  const ui = { tab: "dzis", y: null, m: null, sel: null, dow: 1, sheet: null, copy: false, code: null };
  const today = () => dayKey(now());
  const hm = () => { const d = now(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const canWrite = () => !!(P && P.writable && P.writable());
  const src = () => { try { return P && P.sources ? P.sources() : {}; } catch (e) { return {}; } };
  // tests go to Szkoła's list (the same one as "Sprawdziany" there)
  const testsOk = s => !!(P && P.saveTest && s.school && (s.school.subjects || []).length);
  const userCats = () => S.cats.filter(c => !c.builtin);

  function attach(persist) { P = persist || null; S = normalize(P && P.load ? P.load() : null); ui.sheet = null; ui.code = null; render(); }
  function exportState() { return JSON.parse(JSON.stringify(S)); }
  // quiet: typing in the timetable — the screen is not redrawn, so the cursor can move on to the next field
  function save(next, okText, undoTo, quiet) {
    if (!P || !P.save) return false;
    const prev = S;
    S = normalize(next);
    let res;
    try { res = { ok: true, saved: P.save(exportState()) }; }
    catch (e) { S = normalize(P.load ? P.load() : prev); render(); return false; }
    if (!quiet) render();
    if (okText && P.whenSaved) P.whenSaved(res, () => say().info(okText, undoTo ? { action: { label: "Cofnij", fn: () => save(undoTo, "Cofnięto.") } } : undefined));
    return true;
  }

  const item = i => {
    const c = catOf(S, i.cat);
    const tag = i.kind === "test" ? i.tag : i.kind === "zawody" ? "zawody" : i.kind === "urodziny" ? "urodziny" : i.kind === "cel" ? "krok celu" : i.kind === "wolne" ? "wolne" : c.name.toLowerCase();
    const inner = `${dot(c.color, i.late ? "late" : "")}<span class="pl-it">${i.time ? `<b class="pl-time">${esc(timeText(i))}</b> ` : ""}${esc(i.title)}${i.done ? " ✓" : ""}${i.place ? `<small class="pl-place">📍 ${esc(i.place)}</small>` : ""}${i.cancel ? `<small class="pl-cancelled">${cancelText(i.cancel)}</small>` : ""}${i.sub ? `<small>${esc(i.sub)}</small>` : ""}</span><span class="pl-k">${esc(tag)}</span>`;
    const dis = canWrite() ? "" : "disabled";
    if (i.kind === "wydarzenie") return `<li${i.place ? ` class="pl-evm"` : ""}><button type="button" class="pl-item" data-plact="editEv" data-id="${esc(i.id)}" ${dis}>${inner}</button>${i.place ? mapLink(i.place, "pl-map", "Mapa ↗") : ""}</li>`;
    if (i.kind === "wolne" && i.fid) return `<li><button type="button" class="pl-item" data-plact="editFree" data-id="${esc(i.fid)}" ${dis}>${inner}</button></li>`;
    if (i.kind === "test") return `<li><button type="button" class="pl-item" data-plact="editTest" data-id="${esc(i.tid)}" ${dis}>${inner}</button></li>`;
    if (i.kind === "cel") return `<li><button type="button" class="pl-item" data-plact="go" data-v="goals" data-arg="${esc(i.gid)}">${inner}</button></li>`;
    if (i.kind === "zawody") return `<li><button type="button" class="pl-item" data-plact="go" data-v="swim">${inner}</button></li>`;
    if (i.kind === "urodziny") return `<li><button type="button" class="pl-item" data-plact="go" data-v="birthdays" data-arg="${esc(i.bid)}">${inner}</button></li>`;
    return `<li><div class="pl-item">${inner}</div></li>`;
  };
  const cancelText = c => (c.from === c.to ? `odwołana lekcja ${c.from}` : `odwołane lekcje ${c.from}–${c.to}`);
  // a plain link: the Maps app opens only after a tap (target _blank: the app stays where it was)
  const mapLink = (place, cls, label) => `<a class="${cls}" href="${esc(mapUrl(place))}" target="_blank" rel="noopener noreferrer" aria-label="${esc("Pokaż na mapie: " + place)}">${label}</a>`;
  const addButtons = (k, s, label) => `<div class="actions"><button type="button" class="btn primary" data-plact="addEv" data-v="${esc(k)}" ${canWrite() ? "" : "disabled"}>+ ${label}</button>${testsOk(s) ? `<button type="button" class="btn" data-plact="addTest" data-v="${esc(k)}" ${canWrite() ? "" : "disabled"}>+ Test</button>` : ""}<button type="button" class="btn" data-plact="addFree" data-v="${esc(k)}" ${canWrite() ? "" : "disabled"}>+ Wolne</button></div>`;
  // no lessons: a day off says so above, an empty weekday offers the timetable
  const noPlan = k => (isoDow(k) <= 5 && !freesOn(S, k).length ? `<p class="meta">Brak planu lekcji na ten dzień. <button type="button" class="btn link" data-plact="tab" data-v="lekcje">Ułóż plan lekcji</button></p>` : "");
  const BACK = ["w poniedziałek", "we wtorek", "w środę", "w czwartek", "w piątek", "w sobotę", "w niedzielę"];
  // on Dziś: how long the time off lasts
  function freeBanner(T) {
    const r = freeRun(S, T); if (!r) return "";
    return `<div class="pl-free"><b>${esc(r.title)}</b><p><span>${r.days === 1 ? "Ostatni dzień wolnego" : `Wolne jeszcze ${r.days} dni, licząc dziś`}</span> · <span>${r.days === 1 ? "jutro do szkoły" : `do szkoły ${BACK[isoDow(r.back) - 1]} (${dm(r.back)})`}</span></p></div>`;
  }
  // in the calendar: why the chosen day is off
  function freeBlock(k) {
    return freesOn(S, k).map(x => `<div class="pl-free"><b>${esc(x.title)}</b><p><span>Nie ma lekcji</span>${x.from !== x.to ? ` · <span>${rangeText(x)}</span>` : ""}</p>${x.kind === "wolne" ? `<button type="button" class="btn link" data-plact="editFree" data-id="${esc(x.id)}" ${canWrite() ? "" : "disabled"}>Zmień</button>` : ""}</div>`).join("");
  }
  // in the calendar: everything off until the end of the school year; a public holiday can be switched off
  function freePanel(T) {
    const Y = yearDates(S, T), dis = canWrite() ? "" : "disabled", rows = [];
    for (const f of S.free || []) if (f.to >= T) rows.push({ k: f.from, h: `<button type="button" class="pl-item" data-plact="editFree" data-id="${esc(f.id)}" ${dis}><span class="pl-it">${esc(f.title)}<small>${rangeText(f) || dm(f.from)}</small></span><span class="pl-k">zmień</span></button>` });
    if (Y.ferieFrom && Y.ferieTo && Y.ferieTo >= T) rows.push({ k: Y.ferieFrom, h: `<div class="pl-item"><span class="pl-it">Ferie zimowe<small>${dm(Y.ferieFrom)}–${dm(Y.ferieTo)}</small></span><span class="pl-k">z dat roku</span></div>` });
    for (const y of [Y.y0, Y.y0 + 1]) for (const [k, name] of Object.entries(holidays(y))) if (k >= T && k >= Y.start && k <= Y.end && isoDow(k) <= 5) { const on = !(S.noHol || []).includes(k);
      rows.push({ k, h: `<div class="pl-item"><span class="pl-it">${esc(name)}<small>${esc(fmtShortDay.format(parseDay(k)))}</small></span><button type="button" class="chip" data-plact="hol" data-v="${k}" aria-pressed="${on}" ${dis}>${on ? "wolne" : "są lekcje"}</button></div>` }); }
    rows.sort((a, b) => (a.k < b.k ? -1 : 1));
    return `<details class="panel pl-frees"${ui.frees ? " open" : ""}><summary><h2>Dni wolne od szkoły</h2></summary>
        <p class="hint">Święta dodają się same. Stuknij „wolne”, jeśli masz wtedy lekcje. Ferie i wakacje ustawisz w „Daty roku szkolnego” na ekranie Dziś.</p>
        ${rows.length ? `<ul class="pl-items">${rows.map(r => `<li>${r.h}</li>`).join("")}</ul>` : `<p class="meta">Nic do końca roku szkolnego.</p>`}
        <div class="actions"><button type="button" class="btn" data-plact="addFree" data-v="${esc(T)}" ${dis}>+ Wolne</button></div></details>`;
  }
  function lessonsBlock(k, isToday) {
    const list = lessonsOn(S, k);
    if (!list.length) return noPlan(k);
    const t = hm(), nl = isToday ? nowLesson(list, t) : { current: null, next: null }, on = list.filter(l => !l.cancelled), off = list.length - on.length;
    return `${isToday && (nl.current || nl.next) ? `<p class="pl-now">${nl.current ? `Teraz: <b>${esc(nl.current.subject)}</b> do ${esc(nl.current.to)}${nl.next ? ` · potem ${esc(nl.next.subject)} (${esc(nl.next.from)})` : " · ostatnia lekcja"}` : `Następna lekcja: <b>${esc(nl.next.subject)}</b> o ${esc(nl.next.from)}`}</p>` : ""}
      <ol class="pl-lessons">${list.map(l => `<li class="${isToday && t >= l.to ? "past" : ""}${nl.current && nl.current.n === l.n ? " now" : ""}${l.cancelled ? " cancelled" : ""}"${l.cancelled ? ` title="${esc("odwołana: " + l.why)}"` : ""}><span class="pl-t">${esc(l.from)}</span><span class="pl-n">${l.n}.</span><span>${l.cancelled ? `<s>${esc(l.subject)}</s> <small class="pl-off">odwołana</small>` : esc(l.subject)}</span><span class="meta">${l.room && !l.cancelled ? "s. " + esc(l.room) : ""}</span></li>`).join("")}</ol>
      <p class="meta">${on.length ? `${on.length} ${plural(on.length, "lekcja", "lekcje", "lekcji")}, ${esc(on[0].from)}–${esc(on[on.length - 1].to)}` : "Wszystkie lekcje odwołane"}${off ? ` · odwołane: ${off}` : ""}</p>`;
  }

  // the timeline of today; tick() redraws only it (and the "Teraz" line) every minute, so nothing typed elsewhere is lost
  function nowLine(list, t) {
    const nl = nowLesson(list, t);
    return nl.current || nl.next ? `${nl.current ? `Teraz: <b>${esc(nl.current.subject)}</b> do ${esc(nl.current.to)}${nl.next ? ` · potem ${esc(nl.next.subject)} (${esc(nl.next.from)})` : " · ostatnia lekcja"}` : `Następna lekcja: <b>${esc(nl.next.subject)}</b> o ${esc(nl.next.from)}`}` : "";
  }
  function timelineRows(T, items) {
    const list = lessonsOn(S, T), t = hm(), TL = dayTimeline(list, items, t), nl = nowLesson(list, t);
    const row = r => {
      const past = r.to ? r.to <= t : r.from < t;
      if (r.kind === "lesson") { const l = r.l;
        return `<li class="pl-tl-l${past ? " past" : ""}${nl.current && nl.current.n === l.n ? " now" : ""}${l.cancelled ? " cancelled" : ""}"${l.cancelled ? ` title="${esc("odwołana: " + l.why)}"` : ""}><span class="pl-t">${esc(l.from)}</span><span class="pl-n">${l.n}.</span><span>${l.cancelled ? `<s>${esc(l.subject)}</s> <small class="pl-off">odwołana</small>` : esc(l.subject)}</span><span class="meta">${l.room && !l.cancelled ? "s. " + esc(l.room) : ""}</span></li>`; }
      return `<li class="pl-tl-ev${past ? " past" : ""}"><span class="pl-t">${esc(r.from)}${r.to && r.to !== r.from ? `<small>${esc(r.to)}</small>` : ""}</span><ul class="pl-items">${item(r.i)}</ul></li>`;
    };
    const out = TL.rows.map(row);
    // the line only during the day of the timeline: from an hour before the first row to the end of the last one
    const mn = x => +x.slice(0, 2) * 60 + +x.slice(3, 5);
    if (TL.rows.length && mn(t) >= mn(TL.rows[0].from) - 60 && mn(t) <= Math.max(...TL.rows.map(r => mn(r.to || r.from))))
      out.splice(TL.nowAt, 0, `<li class="pl-tl-now" aria-label="teraz ${esc(t)}"><span class="pl-t">${esc(t)}</span><span class="pl-tl-line" aria-hidden="true"></span></li>`);
    return { html: out.join(""), TL, list };
  }
  function timelineBlock(T, items) {
    const R = timelineRows(T, items), list = R.list;
    if (!R.TL.rows.length) return `${lessonsBlock(T, true)}<h3>Dziś</h3>${items.length ? `<ul class="pl-items">${items.map(item).join("")}</ul>` : `<p class="meta">Nic więcej na dziś.</p>`}`;
    const on = list.filter(l => !l.cancelled), off = list.length - on.length, nw = nowLine(list, hm());
    return `<p class="pl-now"${nw ? "" : " hidden"}>${nw}</p>
      ${R.TL.allDay.length ? `<ul class="pl-items pl-allday">${R.TL.allDay.map(item).join("")}</ul>` : ""}
      ${list.length ? "" : noPlan(T)}
      <ol class="pl-lessons pl-tl" id="plTl">${R.html}</ol>
      ${list.length ? `<p class="meta">${on.length ? `${on.length} ${plural(on.length, "lekcja", "lekcje", "lekcji")}, ${esc(on[0].from)}–${esc(on[on.length - 1].to)}` : "Wszystkie lekcje odwołane"}${off ? ` · odwołane: ${off}` : ""}</p>` : ""}`;
  }
  function tick() {
    const ol = $("plTl"); if (!ol || ui.tab !== "dzis") return;
    const T = today(), R = timelineRows(T, agenda(S, src(), T)); ol.innerHTML = R.html;
    const p = ol.parentNode.querySelector(".pl-now"); if (p) { const nw = nowLine(R.list, hm()); p.innerHTML = nw; p.hidden = !nw; }
  }
  function countPanel(T, s) {
    const C = countdowns(S, T, { semEnd: s.school && s.school.settings ? s.school.settings.semEnd : null, meets: s.meets, cancelled: s.attendance && s.attendance.cancelled, free: true }), Y = C.year;
    const dd = dm, dis = canWrite() ? "" : "disabled";
    const line = r => `<li class="pl-cd${r.during ? " on" : ""}"><span>${esc(r.label)}</span><b>${r.during ? (r.left === 0 ? "ostatni dzień" : r.id === "ferie" ? `trwają, jeszcze ${r.left} ${plural(r.left, "dzień", "dni", "dni")}` : `trwa, jeszcze ${r.left} ${plural(r.left, "dzień", "dni", "dni")}`) : r.days === 0 ? "dziś" : r.days === 1 ? "jutro" : `za ${r.days} dni`}</b><small class="meta">${r.during ? `do ${dd(r.to)}` : dd(r.from)}</small></li>`;
    return `<section class="panel pl-count"><h2>Odliczanie</h2>
        ${C.rows.length ? `<ul class="pl-cds">${C.rows.map(line).join("")}</ul>` : `<p class="meta">Nic do odliczania.</p>`}
        ${Y.ferieFrom ? "" : `<p class="meta">Wpisz termin ferii zimowych w „Daty roku szkolnego”.</p>`}
        ${C.progress ? `<div class="pl-yr"><div class="pl-yrbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${C.progress.pct}" aria-label="Rok szkolny"><i style="width:${C.progress.pct}%"></i></div>
          <p class="meta">Rok szkolny: ${C.progress.pct}% · minęło ${C.progress.done} z ${C.progress.total} dni</p></div>` : ""}
        <details class="pl-yrset"${ui.yr ? " open" : ""}><summary>Daty roku szkolnego</summary>
          <form class="pl-yrform" data-plform="year" novalidate><div class="lf-2col">
            <label class="sc-field"><span class="k">Początek roku</span><input type="date" name="start" value="${esc(Y.start || "")}" ${dis}></label>
            <label class="sc-field"><span class="k">Koniec zajęć</span><input type="date" name="end" value="${esc(Y.end || "")}" ${dis}></label>
            <label class="sc-field"><span class="k">Ferie od</span><input type="date" name="ferieFrom" value="${esc(Y.ferieFrom || "")}" ${dis}></label>
            <label class="sc-field"><span class="k">Ferie do</span><input type="date" name="ferieTo" value="${esc(Y.ferieTo || "")}" ${dis}></label></div>
            <p class="hint">Domyślnie terminy MEN dla województwa warmińsko-mazurskiego. Koniec semestru ustawisz w Szkoła → Analiza.</p>
            <p class="sc-err" role="alert">${esc(ui.yrErr || "")}</p>
            <div class="actions"><button type="submit" class="btn" ${dis}>Zapisz daty</button></div></form></details>
      </section>`;
  }
  function todayView() {
    const T = today(), s = src(), items = agenda(S, s, T).filter(i => i.kind !== "wolne");
    const safe = (f, d) => { try { return f(); } catch (e) { return d; } };
    const hab = safe(() => (s.habitsOn ? s.habitsOn(T) : null), null);
    const late = safe(() => (s.goalsOverdue ? s.goalsOverdue() : []), []);
    // panels of the other sections (sleep, homework, birthdays), each drawn by its own module
    const widgets = safe(() => (s.widgets ? s.widgets(T) : []), []);
    const days = [];
    for (let i = 1; i <= 7; i++) { const k = addDays(T, i), it = agenda(S, s, k); if (it.length) days.push({ k, it }); }
    // announced tests further ahead (up to 5 weeks): under "Później", after the days
    const later = (((s.school && s.school.tests) || []).filter(t => !t.gid && t.date > addDays(T, 7) && t.date <= addDays(T, 35)))
      .sort((a, b) => (a.date < b.date ? -1 : 1)).map(t => { const i = agenda(S, { school: s.school, schoolCats: s.schoolCats }, t.date).find(x => x.tid === t.id);
        return i && Object.assign({}, i, { sub: [cap(fmtShortDay.format(parseDay(t.date))), i.sub].filter(Boolean).join(" · ") }); }).filter(Boolean);
    const tests = days.reduce((a, d) => a + d.it.filter(x => x.kind === "test").length, 0);
    const chips = [hab && hab.total ? `<button type="button" class="chip" data-plact="go" data-v="habits">Nawyki: ${hab.done} z ${hab.total}${hab.done === hab.total ? " ✓" : ""}</button>` : "",
      tests ? `<button type="button" class="chip" data-plact="tab" data-v="kalendarz">${tests} ${plural(tests, "test", "testy", "testów")} w 7 dni</button>` : ""].join("");
    return `<section class="panel pl-today">
        <h2>${esc(cap(fmtDay.format(parseDay(T))))}</h2>
        ${chips ? `<div class="lf-chips">${chips}</div>` : ""}
        ${freeBanner(T)}
        ${timelineBlock(T, items)}
        ${addButtons(T, s, "Wydarzenie")}
      </section>
      ${widgets.join("")}
      ${late.length ? `<section class="panel gl-late"><h2>Zaległe kroki celów</h2><ul class="pl-items">${late.slice(0, 6).map(x => item({ kind: "cel", title: x.step.title, sub: `${x.goal.title} · ${when(daysBetween(T, x.step.date))}`, cat: "cel", late: true, gid: x.goal.id })).join("")}</ul></section>` : ""}
      <section class="panel"><h2>Najbliższe 7 dni</h2>
        ${days.length ? days.map(d => `<div class="pl-day"><p class="pl-dh">${esc(dayLabel(T, d.k))}${daysBetween(T, d.k) > 1 ? ` <span class="meta">· ${esc(when(daysBetween(T, d.k)))}</span>` : ""}</p><ul class="pl-items">${d.it.map(item).join("")}</ul></div>`).join("")
          : `<p class="meta">W tym tygodniu nie ma testów, zawodów, kroków celów ani wydarzeń.</p>`}
        ${later.length ? `<div class="pl-day pl-later"><p class="pl-dh">Później <span class="meta">· ${later.length} ${plural(later.length, "test", "testy", "testów")}</span></p><ul class="pl-items">${later.map(item).join("")}</ul></div>` : ""}
      </section>
      ${countPanel(T, s)}`;
  }

  function legend() {
    const shown = S.cats.filter(c => c.legend);
    return `<div class="pl-legend">${shown.map(c => `<span>${dot(c.color)}${esc(c.name)}</span>`).join("")}${shown.length ? "" : `<span class="meta">Legenda jest pusta.</span>`}
      <button type="button" class="btn link" data-plact="cats" ${canWrite() ? "" : "disabled"}>Kategorie i legenda</button></div>`;
  }
  function calendarView() {
    const T = today();
    if (ui.y == null) { const d = parseDay(T); ui.y = d.getFullYear(); ui.m = d.getMonth(); }
    if (!ui.sel) ui.sel = T;
    const s = src(), grid = monthGrid(S, s, ui.y, ui.m), sel = ui.sel, items = agenda(S, s, sel).filter(i => i.kind !== "wolne");
    return `<section class="panel pl-cal">
        <div class="row pl-mhead"><button type="button" class="icon-btn" data-plact="month" data-v="-1" aria-label="Poprzedni miesiąc">‹</button><h2>${esc(cap(fmtMonth.format(new Date(ui.y, ui.m, 1))))}</h2><button type="button" class="icon-btn" data-plact="month" data-v="1" aria-label="Następny miesiąc">›</button></div>
        <div class="pl-grid" role="grid">${DOW.map(d => `<span class="pl-dow" role="columnheader">${d}</span>`).join("")}
          ${grid.map(c => `<button type="button" class="pl-cell${c.inMonth ? "" : " out"}${c.k === T ? " today" : ""}${c.k === sel ? " sel" : ""}${c.free.length ? " free" : ""}" data-plact="sel" data-v="${c.k}" aria-pressed="${c.k === sel}" aria-label="${esc(fmtShortDay.format(parseDay(c.k)))}${c.count ? `: ${c.count} ${plural(c.count, "wpis", "wpisy", "wpisów")}` : ""}${c.free.length ? `, wolne: ${esc(c.free[0])}` : ""}">
            <span>${parseDay(c.k).getDate()}</span><span class="pl-dots">${c.cats.slice(0, 4).map(id => dot(catOf(S, id).color)).join("")}</span></button>`).join("")}</div>
        ${legend()}
      </section>
      <section class="panel"><h2>${esc(cap(fmtDay.format(parseDay(sel))))}</h2>
        ${freeBlock(sel)}
        ${lessonsBlock(sel, sel === T)}
        ${items.length ? `<ul class="pl-items">${items.map(item).join("")}</ul>` : `<p class="meta">Nic nie jest zaplanowane.</p>`}
        ${addButtons(sel, s, "Wydarzenie w tym dniu")}
      </section>
      ${freePanel(T)}
      ${icsBlock()}`;
  }
  // export to the phone's calendar (.ics): tests, events and competitions from today on, with a reminder
  function icsBlock() {
    const I = g.RytmIcs; if (!I) return "";
    const p = I.normPrefs(S.ics), n = icsItems(S, src(), today()).length, dis = canWrite() ? "" : "disabled";
    return `<details class="panel pl-ics"${ui.ics ? " open" : ""}><summary><h2>Eksport do kalendarza</h2></summary>
        <p class="hint">Plik .ics z testami, wydarzeniami i zawodami od dziś (${n} ${plural(n, "pozycja", "pozycje", "pozycji")}). Otwórz go na telefonie, a trafią do kalendarza. Ponowny eksport zaktualizuje te same wpisy.</p>
        <div class="lf-2col"><label class="sc-field"><span class="k">Przypomnienie</span><select data-plics="alarm" ${dis}>
          <option value="day"${p.alarm === "day" ? " selected" : ""}>Dzień wcześniej</option><option value="hour"${p.alarm === "hour" ? " selected" : ""}>Godzinę przed (gdy jest godzina)</option><option value="none"${p.alarm === "none" ? " selected" : ""}>Bez przypomnienia</option></select></label>
          ${p.alarm !== "none" ? `<label class="sc-field"><span class="k">${p.alarm === "hour" ? "Bez godziny: dzień wcześniej o" : "O godzinie"}</span><input type="time" data-plics="at" value="${esc(p.at)}" ${dis}></label>` : ""}</div>
        <div class="actions"><button type="button" class="btn primary" data-plact="icsSave" ${n ? "" : "disabled"}>Zapisz plik .ics</button></div>
      </details>`;
  }

  function codeBlock(dis) {
    const c = ui.code, r = c && c.parsed;
    return `<details class="panel pl-code"${c ? " open" : ""}><summary><h2>Wklej plan z kodu</h2></summary>
        <p class="hint">Cały plan naraz: jedna linia na dzień, lekcje rozdzielone „|”, sala po „@”. Na przykład:<br><code>PN 1 Fizyka @36 | 2 Język angielski @24</code><br>Linia „DZWONKI 0 07:10-07:55 | 1 08:00-08:45 …” zmienia godziny lekcji. Dni, których nie ma w kodzie, zostają bez zmian.</p>
        <textarea class="pl-codein" rows="6" spellcheck="false" autocomplete="off" aria-label="Kod planu lekcji" placeholder="RYTM PLAN LEKCJI&#10;PN 1 Fizyka @36 | 2 Język angielski @24&#10;WT …" ${dis}>${esc(c ? c.text : "")}</textarea>
        <div class="actions"><button type="button" class="btn" data-plact="codeCheck" ${dis}>Sprawdź</button><button type="button" class="btn link" data-plact="codeMine">Pokaż kod mojego planu</button></div>
        ${r ? `<div class="pl-codeprev">
          ${r.count || (r.bells && r.bells.length) ? `<p><b>${r.days} ${plural(r.days, "dzień", "dni", "dni")}, ${r.count} ${plural(r.count, "lekcja", "lekcje", "lekcji")}</b>${r.bells && r.bells.length ? ` i ${r.bells.length} ${plural(r.bells.length, "dzwonek", "dzwonki", "dzwonków")}` : ""}:</p>
            <ul class="pl-codedays">${Object.keys(r.lessons).map(d => `<li><b>${DOW[d - 1]}</b> ${r.lessons[d].map(l => `${l.n}. ${esc(l.subject)}`).join(", ") || "—"}</li>`).join("")}</ul>` : `<p class="meta">Nie ma tu żadnej lekcji.</p>`}
          ${r.errors.length ? `<ul class="sc-err pl-codeerr">${r.errors.slice(0, 8).map(e => `<li>${esc(e)}</li>`).join("")}</ul>` : ""}
          ${r.count || (r.bells && r.bells.length) ? `<div class="actions"><button type="button" class="btn primary" data-plact="codeApply" ${dis}>Zastąp plan${r.days ? ` (${r.days} ${plural(r.days, "dzień", "dni", "dni")})` : ""}</button></div>` : ""}</div>` : ""}
      </details>`;
  }
  function lessonsView() {
    const dis = canWrite() ? "" : "disabled", s = src();
    const subjects = [...new Set([...(((s.school && s.school.subjects) || []).map(x => x.name)), ...EXTRA_SUBJECTS])];
    const day = S.lessons[ui.dow] || [];
    return `<section class="panel">
        <h2>Plan lekcji</h2>
        <p class="hint">Wybierz dzień i wpisz przedmioty przy numerach lekcji. Plan pokaże się na ekranie Dziś i w kalendarzu. Zapisuje się od razu.</p>
        <div class="seg small pl-dows" role="group" aria-label="Dzień">${DOW.slice(0, 5).map((d, i) => `<button type="button" class="seg-b" data-plact="dow" data-v="${i + 1}" aria-pressed="${ui.dow === i + 1}">${d}${(S.lessons[i + 1] || []).length ? ` <small>${S.lessons[i + 1].length}</small>` : ""}</button>`).join("")}</div>
        <datalist id="plSubj">${subjects.map(x => `<option value="${esc(x)}"></option>`).join("")}</datalist>
        <ol class="pl-edit">${S.bells.map(b => { const l = day.find(x => x.n === b.n) || { subject: "", room: "" };
          return `<li><span class="pl-n">${b.n}.</span><span class="pl-t" title="${esc(b.from)}–${esc(b.to)}">${esc(b.from)}</span>
            <input type="text" list="plSubj" maxlength="40" placeholder="—" value="${esc(l.subject)}" data-plles="${b.n}" aria-label="Lekcja ${b.n}: przedmiot" ${dis}>
            <input type="text" maxlength="12" placeholder="sala" value="${esc(l.room)}" data-plroom="${b.n}" aria-label="Lekcja ${b.n}: sala" class="pl-room" ${dis}></li>`; }).join("")}</ol>
        <div class="actions"><button type="button" class="btn" data-plact="copyDay" ${dis}>Skopiuj ten dzień na…</button>${ui.copy ? DOW.slice(0, 5).map((d, i) => i + 1 === ui.dow ? "" : `<button type="button" class="chip" data-plact="copyTo" data-v="${i + 1}" ${dis}>${d}</button>`).join("") : ""}</div>
      </section>
      ${codeBlock(dis)}
      <details class="panel pl-bells"><summary><h2>Dzwonki</h2></summary>
        <p class="hint">Godziny lekcji w twojej szkole. Zmień, jeśli są inne.</p>
        <ol class="pl-edit">${S.bells.map(b => `<li><span class="pl-n">${b.n}.</span><input type="time" value="${esc(b.from)}" data-plbell="${b.n}" data-e="from" aria-label="Lekcja ${b.n}: początek" ${dis}><span>–</span><input type="time" value="${esc(b.to)}" data-plbell="${b.n}" data-e="to" aria-label="Lekcja ${b.n}: koniec" ${dis}></li>`).join("")}</ol>
      </details>`;
  }

  function render() {
    const root = $("plRoot"); if (!root) return;
    for (const t of ["dzis", "kalendarz", "lekcje"]) { const b = $("plt-" + t); if (b) b.setAttribute("aria-selected", String(ui.tab === t)); }
    root.innerHTML = ui.tab === "kalendarz" ? calendarView() : ui.tab === "lekcje" ? lessonsView() : todayView();
    renderSheet();
  }

  /* ---------- the sheet: an event, a test, the categories ---------- */
  // ui.sheet = {mode: "ev" | "test" | "cats" | "cat", ev, test, cat, back}; back = where "Gotowe" in the categories goes
  function evForm(d) {
    const cats = userCats();
    return `<label class="sc-field"><span class="k">Co</span><input name="title" type="text" maxlength="80" placeholder="np. Urodziny, dentysta, termin zgłoszenia" value="${esc(d.title)}"></label>
      <label class="sc-field"><span class="k">Dzień</span><input name="date" type="date" value="${esc(d.date)}"></label>
      <div class="lf-2col"><label class="sc-field"><span class="k">Od godziny (opcjonalnie)</span><input name="time" type="time" value="${esc(d.time || "")}"></label>
        <label class="sc-field"><span class="k">Do godziny (opcjonalnie)</span><input name="end" type="time" value="${esc(d.end || "")}"></label></div>
      <label class="sc-field"><span class="k">📍 Miejsce (opcjonalnie)</span><input name="place" type="text" maxlength="120" autocomplete="off" placeholder="np. basen, sala 12, ratusz, adres" value="${esc(d.place || "")}"></label>
      <p class="pl-maprow"${(d.place || "").trim() ? "" : " hidden"}>${mapLink(d.place || "", "btn link pl-maplink", "Pokaż na mapie ↗")} <span class="meta">— otwiera Mapy dopiero po stuknięciu</span></p>
      <div class="sc-field"><span class="k">Kategoria</span><div class="sc-cats">${cats.map(c => `<button type="button" class="chip pl-catchip" data-plform="cat" data-v="${esc(c.id)}" aria-pressed="${d.cat === c.id}">${dot(c.color)}${esc(c.name)}</button>`).join("")}
        <button type="button" class="chip" data-plform="cats">✎ Kategorie</button></div></div>
      ${d.cat === "szkola" ? cancelField(d) : ""}
      <label class="sc-field"><span class="k">Notatka</span><input name="note" type="text" maxlength="200" value="${esc(d.note)}"></label>`;
  }
  // "Odwołane lekcje: od lekcji [nr] do lekcji [nr]" — the numbers of that day's timetable (only for "Szkoła")
  const cancelOpts = (k, v) => `<option value="">—</option>` + (DAY.test(k || "") ? S.lessons[isoDow(k)] || [] : []).map(l => `<option value="${l.n}"${String(v) === String(l.n) ? " selected" : ""}>${l.n}. ${esc(l.subject)}</option>`).join("");
  function cancelField(d) {
    const none = !(DAY.test(d.date || "") && (S.lessons[isoDow(d.date)] || []).length);
    return `<div class="sc-field pl-cancel"><span class="k">Odwołane lekcje (opcjonalnie)</span>
      <div class="pl-cancelrow"${none ? " hidden" : ""}><label>od lekcji <select name="cfrom" aria-label="Odwołane od lekcji">${cancelOpts(d.date, d.cfrom)}</select></label>
        <label>do lekcji <select name="cto" aria-label="Odwołane do lekcji">${cancelOpts(d.date, d.cto)}</select></label></div>
      <p class="meta pl-cancelnone"${none ? "" : " hidden"}>W planie lekcji nie ma lekcji tego dnia.</p></div>`;
  }
  function freeForm(d) {
    return `<label class="sc-field"><span class="k">Nazwa</span><input name="title" type="text" maxlength="60" placeholder="np. Przerwa świąteczna, dzień dyrektorski" value="${esc(d.title)}"></label>
      <div class="pl-freerow"><label class="sc-field"><span class="k">Pierwszy dzień wolnego</span><input name="from" type="date" value="${esc(d.from)}"></label>
        <label class="sc-field"><span class="k">Ostatni dzień wolnego</span><input name="to" type="date" value="${esc(d.to)}"></label></div>
      <p class="pl-freeback" id="plFreeBack">${freeBack(d)}</p>
      <p class="meta">W te dni nie ma lekcji, a zadania domowe przechodzą na pierwszą lekcję po wolnym. Treningi i nawyki zostają bez zmian.</p>`;
  }
  // "Do szkoły w poniedziałek (11.01)" for the days typed in the form
  function freeBack(d) {
    if (!DAY.test(d.from || "") || !DAY.test(d.to || "") || d.to < d.from) return "";
    const st = Object.assign({}, S, { free: (S.free || []).filter(f => f.id !== d.id).concat([{ id: "nowe", title: "x", from: d.from, to: d.to }]) });
    let k = addDays(d.to, 1), i = 0; while (i++ < FREE_MAX && !isSchoolDay(st, k)) k = addDays(k, 1);
    return i > FREE_MAX ? "" : `Do szkoły ${BACK[isoDow(k) - 1]} (${dm(k)})`;
  }
  function testForm(d, s) {
    const subs = (s.school && s.school.subjects) || [], names = s.schoolCats || [];
    const kinds = TEST_KINDS.concat(d.kind && !TEST_KINDS.includes(d.kind) ? [d.kind] : []).filter(id => names.some(c => c.id === id));
    return `<label class="sc-field"><span class="k">Przedmiot</span><select name="sid">${subs.map(x => `<option value="${esc(x.id)}"${x.id === d.sid ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>
      <div class="sc-field"><span class="k">Rodzaj</span><div class="sc-cats">${kinds.map(id => `<button type="button" class="chip" data-plform="kind" data-v="${esc(id)}" aria-pressed="${d.kind === id}">${esc(names.find(c => c.id === id).name)}</button>`).join("")}</div></div>
      <label class="sc-field"><span class="k">Dzień</span><input name="date" type="date" value="${esc(d.date)}"></label>
      <label class="sc-field"><span class="k">Temat</span><input name="topic" type="text" maxlength="200" placeholder="np. Kinematyka" value="${esc(d.topic)}"></label>
      <div class="sc-field"><span class="k">Poprawa?</span><div class="sc-cats"><button type="button" class="chip" data-plform="retake" aria-pressed="${!!d.retake}">To poprawa</button></div></div>
      <p class="meta">Test zapisze się też w Szkole, w „Sprawdzianach”.</p>`;
  }
  function renderSheet() {
    const el = $("plSheet"); if (!el) return;
    const sh = ui.sheet;
    if (!sh) { el.hidden = true; el.innerHTML = ""; if (!doc.querySelector(".sc-sheet:not([hidden])")) doc.body.classList.remove("sc-sheet-open"); return; }
    el.hidden = false; doc.body.classList.add("sc-sheet-open");
    const s = src();
    let title, body, actions;
    if (["ev", "test", "free"].includes(sh.mode)) {
      const isNew = sh.mode === "ev" ? !sh.ev.id : sh.mode === "free" ? !sh.free.id : !sh.test.tid;
      title = sh.mode === "free" ? (isNew ? "Wolne od szkoły" : "Edytuj wolne") : sh.mode === "ev" ? (isNew ? "Nowe wydarzenie" : "Edytuj wydarzenie") : (isNew ? "Nowy test" : "Edytuj test");
      const seg = isNew ? `<div class="seg small pl-mode" role="group" aria-label="Co dodajesz"><button type="button" class="seg-b" data-plform="mode" data-v="ev" aria-pressed="${sh.mode === "ev"}">Wydarzenie</button>${testsOk(s) ? `<button type="button" class="seg-b" data-plform="mode" data-v="test" aria-pressed="${sh.mode === "test"}">Test</button>` : ""}<button type="button" class="seg-b" data-plform="mode" data-v="free" aria-pressed="${sh.mode === "free"}">Wolne</button></div>` : "";
      body = seg + (sh.mode === "ev" ? evForm(sh.ev) : sh.mode === "free" ? freeForm(sh.free) : testForm(sh.test, s));
      actions = `<button type="submit" class="btn primary">Zapisz</button><button type="button" class="btn" data-plform="close">Anuluj</button>${isNew ? "" : `<button type="button" class="btn danger" data-plform="del">Usuń</button>`}`;
    } else if (sh.mode === "cats") {
      title = "Kategorie i legenda";
      const used = id => S.events.filter(e => e.cat === id).length;
      body = `<p class="hint">Kolory wpisów w kalendarzu. „W legendzie” — czy kategoria jest opisana pod kalendarzem. Testy, zawody i kroki celów dodają się same: możesz zmienić ich nazwę, kolor i legendę.</p>
        <ul class="pl-cats">${S.cats.map(c => { const n = used(c.id); return `<li>${dot(c.color)}<span class="pl-cn">${esc(c.name)}<small>${c.builtin ? "dodaje się sama" : n ? `${n} ${plural(n, "wydarzenie", "wydarzenia", "wydarzeń")}` : "bez wydarzeń"}</small></span>
          <button type="button" class="chip" data-plform="legend" data-v="${esc(c.id)}" aria-pressed="${c.legend}">W legendzie</button>
          <button type="button" class="icon-btn" data-plform="editCat" data-v="${esc(c.id)}" aria-label="Edytuj kategorię: ${esc(c.name)}">✎</button></li>`; }).join("")}</ul>
        <div class="actions"><button type="button" class="btn" data-plform="newCat">+ Nowa kategoria</button></div>`;
      actions = `<button type="submit" class="btn primary">Gotowe</button>`;
    } else {
      const d = sh.cat, c = d.id ? S.cats.find(x => x.id === d.id) : null;
      title = d.id ? "Edytuj kategorię" : "Nowa kategoria";
      body = `<label class="sc-field"><span class="k">Nazwa</span><input name="name" type="text" maxlength="24" placeholder="np. Basen, Korepetycje, Urodziny" value="${esc(d.name)}"></label>
        <div class="sc-field"><span class="k">Kolor</span><div class="pl-swatches" role="group" aria-label="Kolor">${COLORS.map(x => `<button type="button" class="pl-sw" data-plform="color" data-v="${x.k}" style="--c:var(--${x.k})" aria-pressed="${d.color === x.k}" aria-label="${x.name}" title="${x.name}"></button>`).join("")}</div></div>
        <div class="sc-field"><span class="k">Legenda</span><div class="sc-cats"><button type="button" class="chip" data-plform="catLegend" aria-pressed="${d.legend}">Pokazuj w legendzie</button></div></div>
        <p class="pl-catprev">${dot(d.color)}<b>${esc(d.name || "Nazwa")}</b></p>`;
      actions = `<button type="submit" class="btn primary">Zapisz</button><button type="button" class="btn" data-plform="back">Wróć</button>${c && !c.builtin ? `<button type="button" class="btn danger" data-plform="delCat">Usuń kategorię</button>` : ""}`;
    }
    el.innerHTML = `<div class="sc-backdrop" data-plform="close"></div><form class="panel sc-form" id="plForm" role="dialog" aria-modal="true" aria-labelledby="plTitle" novalidate>
      <h2 id="plTitle">${title}</h2>${body}
      <p class="sc-err" id="plErr" role="alert"></p>
      <div class="actions">${actions}</div></form>`;
  }
  function openSheet(mode, k, extra) {
    const date = k || today(), first = userCats().find(c => c.id === "inne") || userCats()[0];
    const s = src(), subs = (s.school && s.school.subjects) || [];
    ui.sheet = Object.assign({ mode, back: null,
      ev: { id: null, title: "", date, time: "", end: "", place: "", cat: first ? first.id : "inne", note: "", cfrom: "", cto: "" },
      test: { tid: null, sid: subs[0] ? subs[0].id : "", date, kind: "kart", topic: "", retake: false },
      free: { id: null, title: "", from: date, to: date },
      cat: null }, extra || {});
    renderSheet();
    const f = doc.querySelector('#plForm input[name="title"], #plForm input[name="topic"], #plForm input[name="name"]'); if (f && f.focus) try { f.focus(); } catch (e) {}
  }
  function closeSheet() { ui.sheet = null; renderSheet(); }
  function readForm() {
    const f = $("plForm"), sh = ui.sheet; if (!f || !sh) return sh;
    const d = sh.mode === "ev" ? sh.ev : sh.mode === "test" ? sh.test : sh.mode === "free" ? sh.free : sh.mode === "cat" ? sh.cat : null;
    if (d) for (const n of ["from", "to", "title", "date", "time", "end", "place", "note", "sid", "topic", "name", "cfrom", "cto"]) { const el = f.querySelector(`[name="${n}"]`); if (el) d[n] = el.value; }
    return sh;
  }
  const err = m => { const e = $("plErr"); if (e) e.textContent = m; return false; };
  function submitSheet() {
    const sh = readForm(); if (!sh) return false;
    if (sh.mode === "ev") {
      const d = sh.ev, title = (d.title || "").trim();
      if (!title) return err("Wpisz, co to za wydarzenie.");
      if (!DAY.test(d.date || "")) return err("Wybierz dzień.");
      if ((d.time && !HM.test(d.time)) || (d.end && !HM.test(d.end))) return err("Godzina w formacie gg:mm.");
      if (d.end && !d.time) return err("Wpisz też, od której godziny.");
      if (d.end && d.end <= d.time) return err("Koniec musi być później niż początek (tego samego dnia).");
      const prev = exportState(), next = exportState();
      const cf = d.cfrom === "" || d.cfrom == null ? null : +d.cfrom, ct = d.cto === "" || d.cto == null ? null : +d.cto;
      const cancel = d.cat === "szkola" ? normCancel({ from: cf, to: ct }) : null;
      const rec = { id: d.id || newId("e"), title, date: d.date, time: d.time || null, end: d.end || null, place: (d.place || "").trim().slice(0, 120), cat: d.cat || "inne", note: (d.note || "").trim(), cancel };
      const old = d.id && next.events.find(x => x.id === d.id);
      if (old) Object.assign(old, rec); else next.events.push(rec);
      closeSheet();
      return save(next, `${old ? "Zapisano" : "Dodano"}: ${title}, ${fmtShortDay.format(parseDay(rec.date))}${rec.time ? " " + timeText(rec) : ""}${cancel ? ` · ${cancelText(cancel)}` : ""}.`, prev);
    }
    if (sh.mode === "free") {
      const d = sh.free, title = (d.title || "").trim() || "Wolne od szkoły";
      if (!DAY.test(d.from || "") || !DAY.test(d.to || "")) return err("Wybierz pierwszy i ostatni dzień.");
      if (d.to < d.from) return err("Ostatni dzień nie może być przed pierwszym.");
      if (daysBetween(d.from, d.to) >= FREE_MAX) return err("Wolne może trwać najwyżej 120 dni.");
      const prev = exportState(), next = exportState(), rec = { id: d.id || newId("w"), title, from: d.from, to: d.to }, old = (next.free || []).some(f => f.id === rec.id);
      next.free = (next.free || []).filter(f => f.id !== rec.id).concat([rec]);
      closeSheet();
      return save(next, `${old ? "Zapisano" : "Dodano"} wolne: ${title}, ${rangeText(rec) || dm(rec.from)}.`, prev);
    }
    if (sh.mode === "test") {
      const d = sh.test;
      if (!d.sid) return err("Wybierz przedmiot.");
      if (!d.kind) return err("Wybierz rodzaj testu.");
      if (!DAY.test(d.date || "")) return err("Wybierz dzień.");
      const ok = P && P.saveTest ? P.saveTest({ id: d.tid || undefined, sid: d.sid, date: d.date, cat: d.kind, topic: (d.topic || "").trim(), retake: !!d.retake }) : false;
      if (!ok) return err("Nie udało się zapisać testu. Spróbuj jeszcze raz.");
      closeSheet(); render();
      return true;
    }
    if (sh.mode === "cats") { if (sh.back) { sh.mode = sh.back; sh.back = null; renderSheet(); } else closeSheet(); return true; }
    const d = sh.cat, name = (d.name || "").trim();
    if (!name) return err("Wpisz nazwę kategorii.");
    if (S.cats.some(c => c.id !== d.id && c.name.toLowerCase() === name.toLowerCase())) return err("Jest już kategoria o tej nazwie.");
    const prev = exportState(), next = exportState(), old = d.id && next.cats.find(c => c.id === d.id);
    const id = old ? old.id : newId("k");
    if (old) Object.assign(old, { name, color: d.color, legend: !!d.legend }); else next.cats.push({ id, name, color: d.color, legend: !!d.legend });
    if (!old && sh.ev && sh.back === "ev") sh.ev.cat = id;     // a category made while adding an event: chosen for it
    sh.mode = "cats"; sh.cat = null;
    return save(next, `${old ? "Zapisano" : "Dodano"} kategorię: ${name}.`, prev);
  }
  function onSheetClick(e) {
    const b = e.target.closest("[data-plform]"); if (!b || !ui.sheet) return;
    const a = b.dataset.plform, sh = readForm(), v = b.dataset.v;
    if (a === "close") closeSheet();
    else if (a === "mode") {
      const k = sh.mode === "free" ? sh.free.from : sh.mode === "ev" ? sh.ev.date : sh.test.date;
      if (v === "free") { sh.free.from = k; if (!(sh.free.to >= k)) sh.free.to = k; } else (v === "test" ? sh.test : sh.ev).date = k;
      if (sh.mode !== "test" && v !== "test") { const a2 = sh.mode === "free" ? sh.free : sh.ev, b2 = v === "free" ? sh.free : sh.ev; if (a2 !== b2 && !b2.title) b2.title = a2.title; }   // a name typed before changing the kind stays
      sh.mode = ["test", "free"].includes(v) ? v : "ev"; renderSheet();
    }
    else if (a === "cat") { sh.ev.cat = v; renderSheet(); }
    else if (a === "kind") { sh.test.kind = v; renderSheet(); }
    else if (a === "retake") { sh.test.retake = !sh.test.retake; renderSheet(); }
    else if (a === "cats") { sh.back = sh.mode === "ev" || sh.mode === "test" ? sh.mode : sh.back; sh.mode = "cats"; renderSheet(); }
    else if (a === "newCat") { sh.cat = { id: null, name: "", color: COLORS[(S.cats.length + 3) % COLORS.length].k, legend: true }; sh.mode = "cat"; renderSheet(); const f = doc.querySelector('#plForm input[name="name"]'); if (f && f.focus) try { f.focus(); } catch (x) {} }
    else if (a === "editCat") { const c = S.cats.find(x => x.id === v); if (c) { sh.cat = { id: c.id, name: c.name, color: c.color, legend: c.legend }; sh.mode = "cat"; renderSheet(); } }
    else if (a === "color") { sh.cat.color = v; renderSheet(); }
    else if (a === "catLegend") { sh.cat.legend = !sh.cat.legend; renderSheet(); }
    else if (a === "back") { sh.mode = "cats"; sh.cat = null; renderSheet(); }
    else if (a === "legend") {
      const next = exportState(), c = next.cats.find(x => x.id === v); if (!c) return;
      c.legend = !c.legend;
      save(next);
    }
    else if (a === "delCat") {
      const c = S.cats.find(x => x.id === sh.cat.id); if (!c || c.builtin) return;
      const prev = exportState(), next = exportState(), n = S.events.filter(x => x.cat === c.id).length;
      next.cats = next.cats.filter(x => x.id !== c.id);
      if (sh.ev && sh.ev.cat === c.id) { const f = next.cats.find(x => !x.builtin); sh.ev.cat = f ? f.id : "inne"; }
      sh.mode = "cats"; sh.cat = null;
      save(next, `Usunięto kategorię: ${c.name}.${n ? ` ${n} ${plural(n, "wydarzenie zostaje", "wydarzenia zostają", "wydarzeń zostaje")} bez kategorii.` : ""}`, prev);
    }
    else if (a === "del") {
      if (sh.mode === "test") { const ok = P && P.deleteTest ? P.deleteTest(sh.test.tid) : false; if (!ok) return err("Nie udało się usunąć testu."); closeSheet(); render(); return; }
      if (sh.mode === "free") { const prev = exportState(), next = exportState(), f = (next.free || []).find(y => y.id === sh.free.id); next.free = (next.free || []).filter(y => y.id !== sh.free.id); closeSheet(); save(next, `Usunięto wolne: ${f ? f.title : ""}.`, prev); return; }
      const prev = exportState(), next = exportState(), x = next.events.find(y => y.id === sh.ev.id);
      next.events = next.events.filter(y => y.id !== sh.ev.id); closeSheet(); save(next, `Usunięto: ${x ? x.title : ""}.`, prev);
    }
  }

  // the map link under the place follows what is typed (hidden while the field is empty)
  function onSheetInput(e) {
    if (e.target && ["from", "to"].includes(e.target.name) && ui.sheet && ui.sheet.mode === "free") {
      const d = readForm().free, to = doc.querySelector('#plForm [name="to"]');
      if (e.target.name === "from" && DAY.test(d.from || "") && !(d.to >= d.from)) { d.to = d.from; to.value = d.to; }   // the last day is never before the first one
      $("plFreeBack").textContent = freeBack(d); return;
    }
    // another day: the lesson numbers under "Odwołane lekcje" follow that day's timetable
    if (e.target && e.target.name === "date" && ui.sheet && ui.sheet.mode === "ev") {
      const box = doc.querySelector("#plForm .pl-cancel"); if (!box) return;
      const k = e.target.value, has = DAY.test(k || "") && (S.lessons[isoDow(k)] || []).length;
      for (const n of ["cfrom", "cto"]) { const sel = box.querySelector(`[name="${n}"]`); if (sel) sel.innerHTML = cancelOpts(k, ""); }
      box.querySelector(".pl-cancelrow").hidden = !has; box.querySelector(".pl-cancelnone").hidden = !!has;
      return;
    }
    if (!e.target || e.target.name !== "place") return;
    const row = doc.querySelector("#plForm .pl-maprow"), a = row && row.querySelector("a"), v = e.target.value.trim();
    if (!row || !a) return;
    row.hidden = !v; a.setAttribute("href", mapUrl(v)); a.setAttribute("aria-label", "Pokaż na mapie: " + v);
  }

  /* ---------- events on the screen ---------- */
  function onClick(e) {
    const b = e.target.closest("[data-plact]"); if (!b || b.disabled) return;
    const a = b.dataset.plact;
    if (a === "go") { if (P && P.go) P.go(b.dataset.v, b.dataset.arg); }
    else if (a === "tab") showTab(b.dataset.v);
    else if (a === "month") { ui.m += +b.dataset.v; if (ui.m < 0) { ui.m = 11; ui.y--; } if (ui.m > 11) { ui.m = 0; ui.y++; } render(); }
    else if (a === "sel") { ui.sel = b.dataset.v; const d = parseDay(ui.sel); if (d.getMonth() !== ui.m) { ui.y = d.getFullYear(); ui.m = d.getMonth(); } render(); }
    else if (a === "icsSave") {
      const I = g.RytmIcs; if (!I || !P || !P.saveFile) return;
      const T = today(), out = I.build(icsItems(S, src(), T), S.ics, now());
      Promise.resolve(P.saveFile(`rytm-kalendarz-${T}.ics`, out.text, "text/calendar")).then(r => {
        if (r && r.ok) say().info(r.unsure ? `Zapisuję plik z ${out.count} ${plural(out.count, "pozycją", "pozycjami", "pozycjami")}. Jeśli się nie pojawił, spróbuj jeszcze raz.` : `Zapisano plik kalendarza: ${out.count} ${plural(out.count, "pozycja", "pozycje", "pozycji")}.`);
        else if (!(r && r.declined)) say().error("Nie udało się zapisać pliku kalendarza", ["Spróbuj jeszcze raz."]);
      });
    }
    else if (a === "dow") { ui.dow = +b.dataset.v; ui.copy = false; render(); }
    else if (a === "copyDay") { ui.copy = !ui.copy; render(); }
    else if (a === "copyTo") {
      if (!canWrite()) return;
      const prev = exportState(), next = exportState(), to = +b.dataset.v;
      next.lessons[to] = JSON.parse(JSON.stringify(next.lessons[ui.dow] || []));
      ui.copy = false;
      save(next, `Skopiowano plan z ${DOW[ui.dow - 1]} na ${DOW[to - 1]}.`, prev);
    }
    else if (a === "addEv") { if (canWrite()) openSheet("ev", b.dataset.v); }
    else if (a === "addTest") { if (canWrite()) openSheet("test", b.dataset.v); }
    else if (a === "addFree") { if (canWrite()) openSheet("free", b.dataset.v); }
    else if (a === "editFree") { const x = (S.free || []).find(y => y.id === b.dataset.id); if (x && canWrite()) openSheet("free", x.from, { free: Object.assign({}, x) }); }
    else if (a === "hol") {
      if (!canWrite()) return;
      const prev = exportState(), next = exportState(), k = b.dataset.v, off = (next.noHol || []).includes(k), name = holidays(+k.slice(0, 4))[k];
      next.noHol = off ? next.noHol.filter(x => x !== k) : (next.noHol || []).concat([k]); ui.frees = true;
      save(next, off ? `${name}: wolne.` : `${name}: są lekcje.`, prev);
    }
    else if (a === "cats") { if (canWrite()) openSheet("cats", today()); }
    else if (a === "editEv") { const x = S.events.find(y => y.id === b.dataset.id); if (x && canWrite()) { openSheet("ev", x.date); ui.sheet.ev = Object.assign({}, x, { time: x.time || "", end: x.end || "", place: x.place || "", cfrom: x.cancel ? String(x.cancel.from) : "", cto: x.cancel ? String(x.cancel.to) : "" }); renderSheet(); } }
    else if (a === "editTest") {
      const s = src(), t = ((s.school && s.school.tests) || []).find(y => y.id === b.dataset.id);
      if (t && canWrite()) { openSheet("test", t.date); ui.sheet.test = { tid: t.id, sid: t.sid, date: t.date, kind: t.cat, topic: t.topic || "", retake: !!t.retake }; renderSheet(); }
    }
    else if (a === "codeCheck" || a === "codeMine") {
      const ta = doc.querySelector("#plRoot .pl-codein"), text = a === "codeMine" ? codeOf(S) : ta ? ta.value : "";
      ui.code = { text, parsed: a === "codeMine" ? null : parseCode(text) };
      render();
      const t2 = doc.querySelector("#plRoot .pl-codein"); if (a === "codeMine" && t2 && t2.select) try { t2.focus(); t2.select(); } catch (x) {}
    }
    else if (a === "codeApply") {
      const r = ui.code && ui.code.parsed; if (!r || !canWrite()) return;
      const prev = exportState(), next = applyCode(S, r);
      ui.code = null;
      save(next, `Wczytano plan: ${r.days} ${plural(r.days, "dzień", "dni", "dni")}, ${r.count} ${plural(r.count, "lekcja", "lekcje", "lekcji")}${r.bells && r.bells.length ? `, ${r.bells.length} ${plural(r.bells.length, "dzwonek", "dzwonki", "dzwonków")}` : ""}.`, prev);
    }
  }
  function onChange(e) {
    const el = e.target; if (!canWrite()) return;
    if (el.dataset.plics) {
      const next = exportState(), p = Object.assign({ alarm: "day", at: "18:00" }, next.ics || {});
      if (el.dataset.plics === "at" && !HM.test(el.value)) { render(); return; }
      p[el.dataset.plics] = el.value; next.ics = p; ui.ics = true;
      save(next, "Zapisano ustawienie przypomnienia.");
      return;
    }
    if (el.dataset.plles != null || el.dataset.plroom != null) {
      const n = +(el.dataset.plles != null ? el.dataset.plles : el.dataset.plroom), next = exportState();
      const list = (next.lessons[ui.dow] || []).filter(x => x.n !== n), cur = (S.lessons[ui.dow] || []).find(x => x.n === n) || { subject: "", room: "" };
      const subject = el.dataset.plles != null ? el.value.trim() : cur.subject, room = el.dataset.plroom != null ? el.value.trim() : cur.room;
      if (subject) list.push({ n, subject, room });
      next.lessons[ui.dow] = list;
      save(next, null, null, true);
    } else if (el.dataset.plbell != null) {
      const n = +el.dataset.plbell, next = exportState(), b = next.bells.find(x => x.n === n);
      if (!b || !HM.test(el.value)) { render(); return; }
      b[el.dataset.e] = el.value;
      if (b.to <= b.from) { say().info("Koniec lekcji musi być po jej początku."); render(); return; }
      save(next, null, null, true);
    }
  }
  // the dates of the school year (Odliczanie on Dziś)
  function onSubmit(e) {
    const f = e.target.closest('[data-plform="year"]'); if (!f) return;
    e.preventDefault(); if (!canWrite()) return;
    const v = n => f.querySelector(`[name="${n}"]`).value, y = { start: v("start"), end: v("end"), ferieFrom: v("ferieFrom"), ferieTo: v("ferieTo") };
    const err = m => { ui.yrErr = m; ui.yr = true; render(); };
    if (!DAY.test(y.start) || !DAY.test(y.end) || y.end <= y.start) return err("Początek i koniec roku: koniec musi być po początku.");
    if (!!y.ferieFrom !== !!y.ferieTo || (y.ferieFrom && (y.ferieTo < y.ferieFrom || y.ferieFrom < y.start || y.ferieTo > y.end))) return err("Ferie: podaj oba dni, w środku roku szkolnego.");
    const prev = exportState(), next = exportState(); next.year = {}; for (const k of Object.keys(y)) if (y[k]) next.year[k] = y[k];
    ui.yrErr = ""; ui.yr = false;
    save(next, "Zapisano daty roku szkolnego.", prev);
  }
  function showTab(t) { ui.tab = ["dzis", "kalendarz", "lekcje"].includes(t) ? t : "dzis"; ui.copy = false; render(); }
  function mount() {
    const root = $("plRoot"); if (root) { root.addEventListener("click", onClick); root.addEventListener("change", onChange); root.addEventListener("submit", onSubmit); root.addEventListener("toggle", e => { if (e.target.classList && e.target.classList.contains("pl-yrset")) ui.yr = e.target.open; if (e.target.classList && e.target.classList.contains("pl-frees")) ui.frees = e.target.open; }, true); }
    for (const t of ["dzis", "kalendarz", "lekcje"]) { const b = $("plt-" + t); if (b) b.addEventListener("click", () => showTab(t)); }
    const sh = $("plSheet"); if (sh) { sh.addEventListener("click", onSheetClick); sh.addEventListener("submit", e => { e.preventDefault(); submitSheet(); }); sh.addEventListener("input", onSheetInput); }
    doc.addEventListener("keydown", e => { if (e.key === "Escape" && ui.sheet) closeSheet(); });
  }
  function setClock(fn) { now = fn || (() => new Date()); ui.y = null; ui.sel = null; }

  const api = Object.assign({}, core, { tick, attach, render, mount, exportState, setClock, showTab, ui, canWrite });
  Object.defineProperty(api, "state", { get: exportState, enumerable: true });
  g.RytmPlan = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
