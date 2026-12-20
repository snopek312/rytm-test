// Rytm: Pianino (Pasje, 20.12.2026) — listens through the microphone while a scale is played on a real piano and checks the notes and
// the tempo. The microphone is opened only after a tap (getUserMedia) and closed with "Zakończ" or on leaving the view; nothing is
// recorded or sent, only the heard pitch is worked out on the phone (Web Audio, autocorrelation). The app never makes a sound here.
// Saved state (part "passions", key piano): {sessions:[{id, date:"YYYY-MM-DD", scale, dir, ok, total, wrong, bpm|null, target, even|null}]}
(function (g) {
  "use strict";
  /* ================= the pure part (tests use it without a page) ================= */
  const PL = ["C", "Cis", "D", "Dis", "E", "F", "Fis", "G", "Gis", "A", "B", "H"], EN = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "B♭", "B"];
  const noteName = (midi, lang) => (lang === "en" ? EN : PL)[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
  const pcName = (pc, lang) => (lang === "en" ? EN : PL)[((pc % 12) + 12) % 12];
  const freqToMidi = f => 69 + 12 * Math.log2(f / 440);
  const midiToFreq = m => 440 * Math.pow(2, (m - 69) / 12);
  // the pitch of a short piece of sound (Float32 samples): normalised autocorrelation, the first strong peak, refined with a parabola.
  // -> {freq, clarity} or null (silence or noise). Range 60–2000 Hz (a piano from H1 to H6 is enough for scales)
  function detectPitch(buf, rate, o = {}) {
    const n = buf.length; let rms = 0; for (let i = 0; i < n; i++) rms += buf[i] * buf[i]; rms = Math.sqrt(rms / n);
    if (rms < (o.gate || 0.01)) return null;
    const minLag = Math.floor(rate / 2000), maxLag = Math.min(Math.floor(rate / 60), n >> 1), W = n - maxLag;
    const nsdf = new Float32Array(maxLag + 2);
    for (let lag = minLag; lag <= maxLag + 1 && lag < n; lag++) {
      let ac = 0, e = 0; for (let i = 0; i < W; i++) { ac += buf[i] * buf[i + lag]; e += buf[i] * buf[i] + buf[i + lag] * buf[i + lag]; }
      nsdf[lag] = e ? 2 * ac / e : 0;
    }
    let best = -1, bestV = 0;
    for (let lag = minLag + 1; lag <= maxLag; lag++) if (nsdf[lag] > bestV) { bestV = nsdf[lag]; best = lag; }
    if (best < 0 || bestV < 0.5) return null;
    // the first peak that reaches 90% of the best (avoids an octave too low)
    for (let lag = minLag + 1; lag <= maxLag; lag++) if (nsdf[lag] >= 0.9 * bestV && nsdf[lag] >= nsdf[lag - 1] && nsdf[lag] >= nsdf[lag + 1]) { best = lag; break; }
    const a = nsdf[best - 1], b = nsdf[best], c = nsdf[best + 1], d = a - 2 * b + c, shift = d ? 0.5 * (a - c) / d : 0;
    return { freq: rate / (best + shift), clarity: b };
  }
  // notes from a stream of frames: a note counts once it is the same for `hold` frames in a row; a pause ends it
  function tracker(o = {}) {
    const hold = o.hold || 3, events = []; let cand = null, cnt = 0, cur = null;
    return {
      events,
      push(midi, t) {
        if (midi == null) { cand = null; cnt = 0; cur = null; return null; }
        if (midi === cand) cnt++; else { cand = midi; cnt = 1; }
        if (cnt === hold && midi !== cur) { cur = midi; const e = { midi, t }; events.push(e); return e; }
        return null;
      },
    };
  }
  // scales: major and natural minor, one octave up (and down)
  const KEYS = [["C", 0, "maj"], ["G", 7, "maj"], ["D", 2, "maj"], ["A", 9, "maj"], ["F", 5, "maj"], ["B", 10, "maj"], ["a", 9, "min"], ["e", 4, "min"], ["d", 2, "min"], ["g", 7, "min"]];
  const STEPS = { maj: [0, 2, 4, 5, 7, 9, 11, 12], min: [0, 2, 3, 5, 7, 8, 10, 12] };
  const scaleId = k => k[0] + (k[2] === "maj" ? "-dur" : "-moll");
  const SCALES = KEYS.map(k => ({ id: scaleId(k), root: k[1], kind: k[2] }));
  function scaleName(id, lang) {
    const s = SCALES.find(x => x.id === id); if (!s) return id;
    if (lang === "en") return `${pcName(s.root, "en")} ${s.kind === "maj" ? "major" : "minor"}`;
    const n = pcName(s.root, "pl"); return s.kind === "maj" ? `${n}-dur` : `${n.toLowerCase()}-moll`;
  }
  // -> pitch classes to play (dir "up" or "updown")
  function scaleNotes(id, dir) {
    const s = SCALES.find(x => x.id === id); if (!s) return [];
    const up = STEPS[s.kind].map(x => (s.root + x) % 12);
    return dir === "updown" ? up.concat(up.slice(0, -1).reverse()) : up;
  }
  // played notes against the scale (octave does not matter): a wrong key is counted, a skipped one too
  function checkScale(expected, played) {
    let i = 0; const ok = [], wrong = [], missed = [];
    for (const p of played) {
      if (i >= expected.length) break;
      const pc = ((p.midi % 12) + 12) % 12;
      if (pc === expected[i]) { ok.push(p); i++; }
      else if (i + 1 < expected.length && pc === expected[i + 1] && !(i > 0 && pc === expected[i - 1])) { missed.push(i); ok.push(p); i += 2; }
      else if (i > 0 && pc === expected[i - 1]) continue; // the same key again (held, repeated): not a mistake
      else wrong.push({ at: i, want: expected[i], got: pc });
    }
    return { ok: ok.length, total: expected.length, wrong: wrong.length, missed: missed.length, done: i >= expected.length, next: i < expected.length ? expected[i] : null, hits: ok, wrongs: wrong };
  }
  // the tempo of the right notes: one note a beat -> bpm from the median gap; evenness from the spread of the gaps
  function tempo(hits) {
    if (!hits || hits.length < 4) return null;
    const gaps = []; for (let i = 1; i < hits.length; i++) gaps.push(hits[i].t - hits[i - 1].t);
    const s = gaps.slice().sort((a, b) => a - b), med = s[s.length >> 1];
    if (!(med > 0)) return null;
    const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length, sd = Math.sqrt(gaps.reduce((a, b) => a + (b - mean) * (b - mean), 0) / gaps.length);
    const cv = sd / mean;
    return { bpm: Math.round(60000 / med), cv: Math.round(cv * 100) / 100, even: cv < 0.12 ? "even" : cv < 0.25 ? "bit" : "uneven" };
  }
  const EVEN = { even: "równo", bit: "trochę nierówno", uneven: "nierówno" };
  const DAY = /^\d{4}-\d{2}-\d{2}$/;
  function normalize(o) {
    const src = o && typeof o === "object" && Array.isArray(o.sessions) ? o.sessions : [];
    const ids = new Set();
    const sessions = src.filter(x => x && typeof x.id === "string" && !ids.has(x.id) && DAY.test(x.date || "") && SCALES.some(s => s.id === x.scale) && ids.add(x.id))
      .map(x => ({ id: x.id, date: x.date, scale: x.scale, dir: x.dir === "up" ? "up" : "updown", ok: Math.max(0, x.ok | 0), total: Math.max(1, x.total | 0), wrong: Math.max(0, x.wrong | 0),
        bpm: Number.isFinite(x.bpm) && x.bpm > 0 ? Math.round(x.bpm) : null, target: Number.isFinite(x.target) && x.target >= 30 && x.target <= 240 ? Math.round(x.target) : 60,
        even: ["even", "bit", "uneven"].includes(x.even) ? x.even : null }));
    return { sessions: sessions.slice(-200) };
  }
  const core = { PL, EN, noteName, pcName, freqToMidi, midiToFreq, detectPitch, tracker, SCALES, scaleName, scaleNotes, checkScale, tempo, EVEN, normalize };
  if (typeof module !== "undefined" && module.exports) module.exports = core;
  const doc = g.document;
  if (!doc) { g.RytmPiano = core; return; }

  /* ================= the screen ================= */
  const $ = id => doc.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const say = () => (g.Rytm && g.Rytm.notify) || { info() {}, error() {} };
  const lang = () => (g.RytmSettings && g.RytmSettings.lang) || "pl";
  const pad = n => String(n).padStart(2, "0");
  let P = null, S = normalize(null), now = () => new Date();
  const ui = { scale: "C-dur", dir: "updown", target: 60, live: null, result: null, err: "" };
  const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const canWrite = () => !P || !P.writable || P.writable();
  function attach(p) { P = p || null; S = normalize(P && P.load ? P.load() : null); render(); }
  function setClock(fn) { now = fn || (() => new Date()); }
  const exportState = () => JSON.parse(JSON.stringify(S));
  function save(next, okText, undoTo) {
    if (!P || !P.save) return false;
    const prev = S; S = normalize(next); let res;
    try { res = { ok: true, saved: P.save(exportState()) }; }
    catch (e) { S = prev; render(); return false; }
    render(); if (P.onChange) try { P.onChange(); } catch (e) {}
    if (okText && P.whenSaved) P.whenSaved(res, () => say().info(okText, undoTo ? { action: { label: "Cofnij", fn: () => save(undoTo, "Cofnięto.") } } : undefined));
    return true;
  }

  // the keyboard: two octaves from C4; the heard key filled, the next key of the scale outlined
  function keyboard(heard, next) {
    const W = 14, whites = [], blacks = [];
    let x = 0;
    for (let m = 60; m < 84; m++) {
      const pc = m % 12, black = [1, 3, 6, 8, 10].includes(pc);
      const cls = `${m === heard ? " on" : ""}${next != null && pc === next ? " next" : ""}`;
      if (black) blacks.push(`<rect class="pk-b${cls}" x="${x * W - 4.5}" y="0" width="9" height="34" rx="1.5"/>`);
      else { whites.push(`<rect class="pk-w${cls}" x="${x * W}" y="0" width="${W}" height="56" rx="2"/>`); x++; }
    }
    return `<svg class="pk-kb" viewBox="-1 -1 ${x * W + 2} 58" role="img" aria-label="Klawiatura">${whites.join("")}${blacks.join("")}</svg>`;
  }
  function render() {
    const root = $("piRoot"); if (!root) return;
    const L = ui.live, R = ui.result, exp = scaleNotes(ui.scale, ui.dir);
    const chk = L ? checkScale(exp, L.tr.events) : null;
    const heard = L && L.note != null ? L.note : null;
    const opts = SCALES.map(s => `<option value="${s.id}"${s.id === ui.scale ? " selected" : ""}>${esc(scaleName(s.id, "pl"))}</option>`).join("");
    const dis = L ? "disabled" : "";
    const live = L ? `<div class="pk-live" aria-live="polite"><p class="pk-note" translate="no">${heard != null ? esc(noteName(heard, lang())) : "—"}</p>
        <p class="meta pk-cents">${heard != null && L.cents != null ? `${L.cents > 0 ? "+" : ""}${L.cents} centów` : "Zagraj pierwszą nutę."}</p>
        <p class="pk-prog">Nuty: <b>${chk.ok}</b> z ${chk.total}${chk.wrong ? ` · pomyłki: ${chk.wrong}` : ""}${chk.next != null ? ` · następna: <b translate="no">${esc(pcName(chk.next, lang()))}</b>` : " · koniec gamy"}</p></div>` : "";
    root.innerHTML = `<section class="panel pk-card">
        <div class="lf-2col"><label class="sc-field"><span class="k">Gama</span><select name="scale" data-pk="scale" ${dis}>${opts}</select></label>
          <label class="sc-field"><span class="k">Tempo (uderzeń/min)</span><input type="number" name="target" data-pk="target" min="30" max="240" inputmode="numeric" value="${ui.target}" ${dis}></label></div>
        <div class="seg small" role="group" aria-label="Kierunek"><button type="button" class="seg-b" data-pkact="dir" data-v="up" aria-pressed="${ui.dir === "up"}" ${dis}>W górę</button><button type="button" class="seg-b" data-pkact="dir" data-v="updown" aria-pressed="${ui.dir === "updown"}" ${dis}>W górę i w dół</button></div>
        <p class="meta pk-seq" translate="no">${exp.map((pc, i) => `<span class="${chk && i < chk.ok + chk.missed ? "done" : ""}">${esc(pcName(pc, lang()))}</span>`).join(" ")}</p>
        ${keyboard(heard, chk ? chk.next : exp[0])}
        ${live}
        <div class="actions">${L ? `<button type="button" class="btn primary" data-pkact="stop">Zakończ</button>` : `<button type="button" class="btn primary" data-pkact="start" ${canWrite() ? "" : "disabled"}>🎤 Zacznij słuchać</button>`}</div>
        <p class="sc-err" role="alert">${esc(ui.err)}</p>
        <p class="hint">Mikrofon włącza się dopiero po stuknięciu i tylko na czas ćwiczenia. Nic nie jest nagrywane ani wysyłane — telefon tylko rozpoznaje wysokość dźwięku. Aplikacja sama nic nie gra. Najlepiej grać pojedyncze nuty, jedna na uderzenie.</p>
      </section>
      ${R ? resultPanel(R) : ""}
      ${history()}`;
  }
  function resultPanel(R) {
    const tm = R.tempo;
    const diff = tm ? Math.round((tm.bpm - R.target) / R.target * 100) : null;
    return `<section class="panel pk-res" aria-labelledby="pkResT"><h2 id="pkResT">Wynik: ${esc(scaleName(R.scale, "pl"))}</h2>
      <ul class="pk-rl"><li><span>Dobre nuty</span><b>${R.ok} z ${R.total}</b></li><li><span>Pomyłki</span><b>${R.wrong}</b></li>${R.missed ? `<li><span>Pominięte</span><b>${R.missed}</b></li>` : ""}
      <li><span>Tempo</span><b>${tm ? `${tm.bpm}/min` : "—"}</b></li>${tm ? `<li><span>Równość</span><b>${EVEN[tm.even]}</b></li>` : ""}</ul>
      <p class="meta">${tm ? (Math.abs(diff) <= 8 ? `Tempo zgodne z ${R.target}/min.` : diff > 0 ? `O ${diff}% szybciej niż ${R.target}/min.` : `O ${-diff}% wolniej niż ${R.target}/min.`) : "Za mało dobrych nut, żeby policzyć tempo (potrzeba 4)."}</p></section>`;
  }
  function history() {
    const L = S.sessions.slice(-8).reverse();
    if (!L.length) return "";
    const dd = k => `${+k.slice(8)}.${k.slice(5, 7)}`;
    return `<section class="panel" aria-labelledby="pkHT"><h2 id="pkHT">Ostatnie ćwiczenia</h2><ul class="pk-hist">${L.map(s => `<li><span>${esc(dd(s.date))}</span><span>${esc(scaleName(s.scale, "pl"))}</span><b>${s.ok}/${s.total}</b><span class="meta">${s.bpm ? `${s.bpm}/min` : "—"}${s.even ? ` · ${EVEN[s.even]}` : ""}</span><button type="button" class="btn link" data-pkact="del" data-id="${esc(s.id)}" aria-label="Usuń ćwiczenie">×</button></li>`).join("")}</ul></section>`;
  }

  /* the microphone */
  async function start() {
    ui.err = ""; ui.result = null;
    const md = g.navigator && g.navigator.mediaDevices;
    if (!md || !md.getUserMedia || !(g.AudioContext || g.webkitAudioContext)) { ui.err = "Ta przeglądarka nie daje dostępu do mikrofonu."; return render(); }
    let stream;
    try { stream = await md.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
    catch (e) { ui.err = e && e.name === "NotAllowedError" ? "Brak zgody na mikrofon. Możesz ją dać w ustawieniach przeglądarki." : "Nie udało się włączyć mikrofonu."; return render(); }
    const AC = g.AudioContext || g.webkitAudioContext, ctx = new AC(), src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser();
    an.fftSize = 2048; src.connect(an); // never connected to ctx.destination: nothing is played
    const buf = new Float32Array(an.fftSize), t0 = performance.now();
    ui.live = { stream, ctx, an, buf, tr: tracker(), note: null, cents: null, raf: 0, t0, last: 0 };
    render();
    const loop = () => {
      const L = ui.live; if (!L) return;
      L.an.getFloatTimeDomainData(L.buf);
      const p = detectPitch(L.buf, L.ctx.sampleRate), t = performance.now() - L.t0;
      const m = p ? freqToMidi(p.freq) : null, mi = m == null ? null : Math.round(m);
      const ev = L.tr.push(mi, t);
      const note = mi, cents = m == null ? null : Math.round((m - mi) * 100);
      if (ev || note !== L.note || t - L.last > 250) { L.note = note; L.cents = cents; L.last = t; render(); }
      const chk = checkScale(scaleNotes(ui.scale, ui.dir), L.tr.events);
      if (chk.done) return stop();
      L.raf = g.requestAnimationFrame(loop);
    };
    ui.live.raf = g.requestAnimationFrame(loop);
  }
  function close() {
    const L = ui.live; if (!L) return; ui.live = null;
    try { g.cancelAnimationFrame(L.raf); } catch (e) {}
    try { L.stream.getTracks().forEach(t => t.stop()); } catch (e) {}
    try { L.ctx.close(); } catch (e) {}
    return L;
  }
  function stop() {
    const L = close(); if (!L) return;
    finish(L.tr.events);
  }
  // the end of an exercise (also used by tests with made-up notes): the result on screen and in the history
  function finish(events) {
    const c = checkScale(scaleNotes(ui.scale, ui.dir), events), tm = tempo(c.hits);
    ui.result = { scale: ui.scale, target: ui.target, ok: c.ok, total: c.total, wrong: c.wrong, missed: c.missed, tempo: tm };
    if (!c.ok) { render(); return; }
    const prev = exportState(), next = exportState();
    next.sessions.push({ id: "pk" + Date.now().toString(36), date: dayKey(now()), scale: ui.scale, dir: ui.dir, ok: c.ok, total: c.total, wrong: c.wrong, bpm: tm ? tm.bpm : null, target: ui.target, even: tm ? tm.even : null });
    save(next, `Zapisano ćwiczenie: ${scaleName(ui.scale, "pl")}, ${c.ok} z ${c.total} nut.`, prev);
  }
  function onClick(e) {
    const b = e.target.closest("[data-pkact]"); if (!b || b.disabled) return;
    const a = b.dataset.pkact;
    if (a === "start") start();
    else if (a === "stop") stop();
    else if (a === "dir") { ui.dir = b.dataset.v === "up" ? "up" : "updown"; render(); }
    else if (a === "del") { const prev = exportState(), next = exportState(); next.sessions = next.sessions.filter(s => s.id !== b.dataset.id); save(next, "Usunięto ćwiczenie.", prev); }
  }
  function onChange(e) {
    const el = e.target; if (!el.dataset || !el.dataset.pk) return;
    if (el.dataset.pk === "scale" && SCALES.some(s => s.id === el.value)) ui.scale = el.value;
    if (el.dataset.pk === "target") { const v = Math.round(+el.value); ui.target = v >= 30 && v <= 240 ? v : 60; }
    ui.result = null; render();
  }
  function mount() { const r = $("piRoot"); if (r) { r.addEventListener("click", onClick); r.addEventListener("change", onChange); } doc.addEventListener("visibilitychange", () => { if (doc.hidden) stop(); }); }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", mount); else mount();
  const summary = () => { const n = S.sessions.length; return n ? `${n} ${n === 1 ? "ćwiczenie" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "ćwiczenia" : "ćwiczeń"}` : "Gamy przez mikrofon"; };
  g.RytmPiano = Object.assign({}, core, { attach, render, setClock, exportState, finish, stop, summary, ui, leave: stop });
})(typeof window !== "undefined" ? window : globalThis);
