// Rytm: export of tests and events to a calendar file (.ics, iCalendar RFC 5545), 20.12.2026. Nothing is sent anywhere: the file is
// made on the phone and saved or shared like the backup. Each item has a stable UID, so importing the file again updates the same
// entries in the phone's calendar instead of doubling them. A reminder (VALARM): the day before at a chosen hour (default 18:00),
// an hour before (events with an hour; others the day before), or none.
// items: [{uid, title, date: "YYYY-MM-DD", time: "HH:MM"|null, end: "HH:MM"|null, place, note}]
(function (g) {
  "use strict";
  const DAY = /^\d{4}-\d{2}-\d{2}$/, HM = /^([01]\d|2[0-3]):[0-5]\d$/;
  const ALARMS = ["day", "hour", "none"];
  const pad = n => String(n).padStart(2, "0");
  const ymd = k => k.replace(/-/g, "");
  const nextDay = k => { const [y, m, d] = k.split("-").map(Number), t = new Date(Date.UTC(y, m - 1, d + 1)); return `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}`; };
  const mins = hm => +hm.slice(0, 2) * 60 + +hm.slice(3, 5);
  const esc = s => String(s == null ? "" : s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  function normPrefs(o) { o = o && typeof o === "object" ? o : {}; return { alarm: ALARMS.includes(o.alarm) ? o.alarm : "day", at: HM.test(o.at || "") ? o.at : "18:00" }; }
  // lines longer than 75 bytes are folded (CRLF + space), never inside a UTF-8 character
  function fold(line) {
    const enc = typeof TextEncoder !== "undefined" ? new TextEncoder() : null, len = ch => (enc ? enc.encode(ch).length : Buffer.byteLength(ch));
    let out = "", cur = "", n = 0;
    for (const ch of line) { const b = len(ch); if (n + b > (out ? 74 : 75)) { out += (out ? "\r\n " : "") + cur; cur = ""; n = 0; } cur += ch; n += b; }
    return out ? out + "\r\n " + cur : cur;
  }
  // minutes before the start for the reminder; null = none
  function alarmMinutes(it, prefs) {
    const p = normPrefs(prefs); if (p.alarm === "none") return null;
    if (p.alarm === "hour" && it.time) return 60;
    const start = it.time ? mins(it.time) : 0;
    return start + (1440 - mins(p.at));                       // from the chosen hour of the day before to the start
  }
  const dur = m => `-P${m >= 1440 && m % 1440 === 0 ? `${m / 1440}D` : `T${Math.floor(m / 60) ? Math.floor(m / 60) + "H" : ""}${m % 60 ? (m % 60) + "M" : ""}` || "T0M"}`;
  function build(items, prefs, now) {
    const d = now || new Date(), stamp = `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
    const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rytm//PL", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Rytm"];
    let n = 0;
    for (const it of items || []) {
      if (!it || !DAY.test(it.date || "") || !it.title) continue;
      const time = HM.test(it.time || "") ? it.time : null, end = time && HM.test(it.end || "") && it.end > time ? it.end : null;
      L.push("BEGIN:VEVENT", `UID:${it.uid}`, `DTSTAMP:${stamp}`);
      if (time) { L.push(`DTSTART:${ymd(it.date)}T${time.replace(":", "")}00`); L.push(end ? `DTEND:${ymd(it.date)}T${end.replace(":", "")}00` : "DURATION:PT1H"); }
      else L.push(`DTSTART;VALUE=DATE:${ymd(it.date)}`, `DTEND;VALUE=DATE:${nextDay(it.date)}`, "TRANSP:TRANSPARENT");
      L.push(`SUMMARY:${esc(it.title)}`);
      if (it.place) L.push(`LOCATION:${esc(it.place)}`);
      if (it.note) L.push(`DESCRIPTION:${esc(it.note)}`);
      const a = alarmMinutes(Object.assign({}, it, { time }), prefs);
      if (a != null) L.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(it.title)}`, `TRIGGER:${dur(a)}`, "END:VALARM");
      L.push("END:VEVENT"); n++;
    }
    L.push("END:VCALENDAR");
    return { text: L.map(fold).join("\r\n") + "\r\n", count: n };
  }
  const api = { ALARMS, normPrefs, alarmMinutes, build, fold, esc };
  g.RytmIcs = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
