// Rytm: "Byłem tu" (Pasje, 20.12.2026) — a map to fill in: the countries of Europe and the voivodeships of Poland (the states of the
// USA ready for later). A tap fills a place, the percentage shows how much is visited. The shapes are drawn from mapdata.js, made once
// from Natural Earth (public domain) by build/tools/mapdata.py and kept in the app: nothing is loaded from a server.
// Saved state (part "visited"): {eu:[ids], pl:[ids], us:[ids]} — ids are the codes of mapdata.js (ISO for countries).
(function (g) {
  "use strict";
  const MAPS = [["eu", "Europa"], ["pl", "Polska"], ["us", "USA"]];
  function normalize(o, data) {
    const out = {};
    for (const [k] of MAPS) {
      const ok = data && data[k] ? new Set(data[k].shapes.map(s => s.id)) : null;
      const L = o && Array.isArray(o[k]) ? o[k].filter(x => typeof x === "string" && x.length <= 12 && (!ok || ok.has(x))) : [];
      out[k] = [...new Set(L)].sort();
    }
    return out;
  }
  // -> {n, of, pct}
  function share(ids, map) { const of = map ? map.shapes.length : 0, n = map ? ids.filter(id => map.shapes.some(s => s.id === id)).length : ids.length; return { n, of, pct: of ? Math.round(n / of * 100) : 0 }; }
  const core = { MAPS, normalize, share };
  if (typeof module !== "undefined" && module.exports) module.exports = core;
  const doc = g.document;
  if (!doc) { g.RytmVisited = core; return; }

  const $ = id => doc.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const say = () => (g.Rytm && g.Rytm.notify) || { info() {}, error() {} };
  const lang = () => (g.RytmSettings && g.RytmSettings.lang) || "pl";
  const data = () => g.RytmMapData || null;
  let P = null, S = normalize(null, null);
  const ui = { map: "eu" };
  const canWrite = () => !P || !P.writable || P.writable();
  function attach(p) { P = p || null; S = normalize(P && P.load ? P.load() : null, data()); render(); }
  const exportState = () => JSON.parse(JSON.stringify(S));
  function save(next, okText, undoTo) {
    if (!P || !P.save) return false;
    const prev = S; S = normalize(next, data()); let res;
    try { res = { ok: true, saved: P.save(exportState()) }; }
    catch (e) { S = prev; render(); return false; }
    render(); if (P.onChange) try { P.onChange(); } catch (e) {}
    if (okText && P.whenSaved) P.whenSaved(res, () => say().info(okText, undoTo ? { action: { label: "Cofnij", fn: () => save(undoTo, "Cofnięto.") } } : undefined));
    return true;
  }
  const nameOf = s => (lang() === "en" ? s.en : s.pl) || s.pl || s.en || s.id;
  function render() {
    const root = $("vtRoot"); if (!root) return;
    const D = data(), M = D && D[ui.map];
    const avail = MAPS.filter(([k]) => D && D[k]);
    const tabs = `<div class="seg" role="tablist" aria-label="Mapa">${(avail.length ? avail : MAPS.slice(0, 2)).map(([k, n]) => `<button type="button" role="tab" class="seg-b" data-vtact="map" data-v="${k}" aria-selected="${ui.map === k}">${n}</button>`).join("")}</div>`;
    if (!M) { root.innerHTML = `${tabs}<section class="panel"><p class="meta">Brak danych tej mapy w tej wersji aplikacji.</p></section>`; return; }
    const on = new Set(S[ui.map]), sh = share(S[ui.map], M), dis = canWrite() ? "" : "disabled";
    const shapes = M.shapes.slice().sort((a, b) => nameOf(a).localeCompare(nameOf(b), lang() === "en" ? "en" : "pl"));
    root.innerHTML = `${tabs}
      <section class="panel vt-card">
        <p class="vt-pct"><b>${sh.pct}%</b> <span class="meta">${sh.n} z ${sh.of} ${ui.map === "pl" ? "województw" : ui.map === "us" ? "stanów" : "krajów"}</span></p>
        <svg class="vt-map" viewBox="${M.viewBox}" role="group" aria-label="Mapa: ${esc(MAPS.find(m => m[0] === ui.map)[1])}">
          ${M.context ? `<path class="vt-ctx" d="${M.context}"/>` : ""}
          ${M.shapes.map(s => `<path class="vt-s${on.has(s.id) ? " on" : ""}" d="${s.d}" data-vt="${esc(s.id)}"><title translate="no">${esc(nameOf(s))}</title></path>`).join("")}
        </svg>
        <p class="hint">Stuknij kraj albo województwo, żeby je zaznaczyć. Stuknij jeszcze raz, żeby odznaczyć. Małe kraje są też na liście poniżej.</p>
        ${on.size ? `<p class="vt-chips">${shapes.filter(s => on.has(s.id)).map(s => `<span class="vt-chip" translate="no">${esc(nameOf(s))}</span>`).join("")}</p>` : ""}
        <details class="vt-list"><summary>Lista (${sh.of})</summary><ul>${shapes.map(s => `<li><label><input type="checkbox" data-vt="${esc(s.id)}" ${on.has(s.id) ? "checked" : ""} ${dis}> <span translate="no">${esc(nameOf(s))}</span></label></li>`).join("")}</ul></details>
      </section>
      <p class="meta vt-src">Granice: Natural Earth (domena publiczna), uproszczone.</p>`;
  }
  function toggle(id) {
    const D = data(), M = D && D[ui.map]; if (!M || !canWrite()) return;
    const s = M.shapes.find(x => x.id === id); if (!s) return;
    const prev = exportState(), next = exportState(), L = next[ui.map], i = L.indexOf(id);
    if (i >= 0) L.splice(i, 1); else L.push(id);
    save(next, lang() === "en" ? `${i >= 0 ? "Unmarked" : "Marked"}: ${s.en || s.pl}.` : `${i >= 0 ? "Odznaczono" : "Zaznaczono"}: ${s.pl}.`, prev);
  }
  function onClick(e) {
    const t = e.target.closest("[data-vtact]");
    if (t) { if (t.dataset.vtact === "map") { ui.map = t.dataset.v; render(); } return; }
    const p = e.target.closest("path[data-vt]"); if (p) toggle(p.dataset.vt);
  }
  function onChange(e) { const el = e.target; if (el.matches && el.matches('input[type="checkbox"][data-vt]')) toggle(el.dataset.vt); }
  function mount() { const r = $("vtRoot"); if (r) { r.addEventListener("click", onClick); r.addEventListener("change", onChange); } }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", mount); else mount();
  const summary = () => { const D = data(); if (!D || !D.eu) return "Mapa odwiedzonych miejsc"; const a = share(S.eu, D.eu); return `Europa ${a.pct}%${D.pl ? ` · Polska ${share(S.pl, D.pl).pct}%` : ""}`; };
  g.RytmVisited = Object.assign({}, core, { attach, render, exportState, summary, ui });
})(typeof window !== "undefined" ? window : globalThis);
