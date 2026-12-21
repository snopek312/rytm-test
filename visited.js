// Rytm: "Byłem tu" (Pasje) — a map of the whole world to fill in (21.12.2026). A tap fills a country; the USA and Poland open up:
// a tap zooms into them and their states / voivodeships are marked one by one. Pinch or the buttons zoom, a finger moves the map.
// Statistics: countries of the world (of 195, with %), by continent, states of the USA (of 50), voivodeships (of 16).
// The shapes come from mapdata.js, made once from Natural Earth (public domain) by build/tools/mapdata.py and kept in the app:
// nothing is loaded from a server. All three maps share one set of coordinates, so the states lie exactly on the world.
// Saved state (part "visited"): {world:[ids], us:[ids], pl:[ids]} (+ "eu" kept as it was from 20.12.2026; it also counts in world).
(function (g) {
  "use strict";
  const CONTINENTS = [["eu", "Europa"], ["as", "Azja"], ["af", "Afryka"], ["na", "Ameryka Północna"], ["sa", "Ameryka Południowa"], ["oc", "Oceania"]];
  const REGIONS = { us: { parent: "US", of: "stanów", name: "USA" }, pl: { parent: "PL", of: "województw", name: "Polska" } };
  const list = (v, ok) => [...new Set((Array.isArray(v) ? v : []).filter(x => typeof x === "string" && x.length <= 12 && (!ok || ok.has(x))))].sort();
  function normalize(o, data) {
    const ids = k => (data && data[k] ? new Set(data[k].shapes.map(s => s.id)) : null);
    const src = o && typeof o === "object" ? o : {};
    const out = { world: list([].concat(src.world || [], src.eu || []), ids("world")), us: list(src.us, ids("us")), pl: list(src.pl, ids("pl")) };
    if (Array.isArray(src.eu)) out.eu = list(src.eu);   // the old Europe map: kept untouched
    return out;
  }
  // a country is visited when it is marked, or (USA, Poland) when one of its states / voivodeships is
  const visitedCountry = (S, id) => S.world.includes(id) || Object.entries(REGIONS).some(([k, r]) => r.parent === id && S[k].length > 0);
  // -> {world:{n, of, pct, territories}, continents:[{id, name, n, of}], us:{n, of}, pl:{n, of}}
  function stats(S, data) {
    const W = data && data.world ? data.world.shapes : [], counted = W.filter(s => !s.t);
    const n = counted.filter(s => visitedCountry(S, s.id)).length;
    const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
    const reg = k => { const of = data && data[k] ? data[k].shapes.length : 0, m = S[k].length; return { n: m, of, pct: pct(m, of) }; };
    return { world: { n, of: counted.length, pct: pct(n, counted.length), territories: W.filter(s => s.t && visitedCountry(S, s.id)).length },
      continents: CONTINENTS.map(([id, name]) => { const L = counted.filter(s => s.c === id); return { id, name, n: L.filter(s => visitedCountry(S, s.id)).length, of: L.length }; }),
      us: reg("us"), pl: reg("pl") };
  }
  // zoom: a view box {x, y, w, h} scaled by k around a point, kept inside the world and between full size and 1/60 of it
  function zoomAt(v, k, px, py, full) {
    const w = Math.max(full.w / 60, Math.min(full.w, v.w / k)), h = w * full.h / full.w;
    return clamp({ x: px - (px - v.x) * (w / v.w), y: py - (py - v.y) * (h / v.h), w, h }, full);
  }
  function clamp(v, full) {
    const x = Math.max(full.x - v.w * 0.25, Math.min(full.x + full.w - v.w * 0.75, v.x)), y = Math.max(full.y - v.h * 0.25, Math.min(full.y + full.h - v.h * 0.75, v.y));
    return { x, y, w: v.w, h: v.h };
  }
  // the view box around a bounding box [x0, y0, x1, y1] with a margin, in the shape of the full map
  function fitBox(b, full, margin = 0.12) {
    let w = (b[2] - b[0]) * (1 + 2 * margin), h = (b[3] - b[1]) * (1 + 2 * margin); const r = full.w / full.h;
    if (w / h < r) w = h * r; else h = w / r;
    return { x: (b[0] + b[2]) / 2 - w / 2, y: (b[1] + b[3]) / 2 - h / 2, w, h };
  }
  const core = { CONTINENTS, REGIONS, normalize, stats, visitedCountry, zoomAt, clamp, fitBox };
  if (typeof module !== "undefined" && module.exports) module.exports = core;
  const doc = g.document;
  if (!doc) { g.RytmVisited = core; return; }

  const $ = id => doc.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const say = () => (g.Rytm && g.Rytm.notify) || { info() {}, error() {} };
  const lang = () => (g.RytmSettings && g.RytmSettings.lang) || "pl";
  const data = () => g.RytmMapData || null;
  const still = () => g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let P = null, S = normalize(null, null), vb = null, anim = 0;
  const ui = { region: null };
  const canWrite = () => !P || !P.writable || P.writable();
  const fullBox = () => { const v = data().world.viewBox.split(" ").map(Number); return { x: v[0], y: v[1], w: v[2], h: v[3] }; };
  function attach(p) { P = p || null; S = normalize(P && P.load ? P.load() : null, data()); render(); }
  const exportState = () => JSON.parse(JSON.stringify(S));
  function save(next, okText, undoTo) {
    if (!P || !P.save) return false;
    const prev = S; S = normalize(next, data()); let res;
    try { res = { ok: true, saved: P.save(exportState()) }; }
    catch (e) { S = prev; render(); return false; }
    render(true); if (P.onChange) try { P.onChange(); } catch (e) {}
    if (okText && P.whenSaved) P.whenSaved(res, () => say().info(okText, undoTo ? { action: { label: "Cofnij", fn: () => save(undoTo, "Cofnięto.") } } : undefined));
    return true;
  }
  const nameOf = s => (lang() === "en" ? s.en : s.pl) || s.pl || s.en || s.id;
  const sortByName = L => L.slice().sort((a, b) => nameOf(a).localeCompare(nameOf(b), lang() === "en" ? "en" : "pl"));
  function setVb(v) { vb = v; const m = doc.querySelector("#vtRoot .vt-map"); if (m) m.setAttribute("viewBox", `${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.w.toFixed(1)} ${v.h.toFixed(1)}`); }
  function flyTo(to) {
    cancelAnimationFrame(anim);
    if (still() || !vb || !g.requestAnimationFrame) return setVb(to);
    const from = vb, t0 = performance.now(), D = 380;
    const step = t => { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3), m = (a, b) => a + (b - a) * e;
      setVb({ x: m(from.x, to.x), y: m(from.y, to.y), w: m(from.w, to.w), h: m(from.h, to.h) }); if (k < 1) anim = g.requestAnimationFrame(step); };
    anim = g.requestAnimationFrame(step);
  }
  const regionBox = k => { const L = data()[k].shapes, b = [1e9, 1e9, -1e9, -1e9];
    for (const s of k === "us" ? L.filter(x => x.id !== "AK" && x.id !== "HI") : L) { b[0] = Math.min(b[0], s.b[0]); b[1] = Math.min(b[1], s.b[1]); b[2] = Math.max(b[2], s.b[2]); b[3] = Math.max(b[3], s.b[3]); }
    return fitBox(b, fullBox(), 0.08); };
  function openRegion(k) { ui.region = k; render(); flyTo(regionBox(k)); }
  function closeRegion() { ui.region = null; render(); flyTo(fullBox()); }

  function render(keepView) {
    const root = $("vtRoot"); if (!root) return;
    const D = data();
    if (!D || !D.world) { root.innerHTML = `<section class="panel"><p class="meta">Brak danych mapy w tej wersji aplikacji.</p></section>`; return; }
    if (!vb) vb = fullBox();
    const st = stats(S, D), R = ui.region, dis = canWrite() ? "" : "disabled";
    const on = id => visitedCountry(S, id);
    const world = D.world.shapes.map(s => `<path class="vt-s${on(s.id) ? " on" : ""}${s.t ? " t" : ""}${REGIONS[s.id.toLowerCase()] ? " reg" : ""}" d="${s.d}" data-vt="${esc(s.id)}"><title translate="no">${esc(nameOf(s))}</title></path>`).join("");
    const sub = R ? `<g class="vt-sub">${D[R].shapes.map(s => `<path class="vt-s${S[R].includes(s.id) ? " on" : ""}" d="${s.d}" data-vtr="${esc(s.id)}"><title translate="no">${esc(nameOf(s))}</title></path>`).join("")}</g>` : "";
    const ofTxt = k => `${st[k].n} z ${st[k].of} ${REGIONS[k].of}`;
    const head = R ? `<div class="vt-bar"><button type="button" class="btn" data-vtact="world">‹ Świat</button><p class="vt-pct"><b>${st[R].pct}%</b> <span class="meta">${ofTxt(R)}</span></p></div>`
      : `<p class="vt-pct"><b>${st.world.pct}%</b> <span class="meta">${st.world.n} z ${st.world.of} krajów świata${st.world.territories ? ` · +${st.world.territories} ${st.world.territories === 1 ? "terytorium" : "terytoria"}` : ""}</span></p>`;
    const listItems = R ? sortByName(D[R].shapes).map(s => `<li><label><input type="checkbox" data-vtr="${esc(s.id)}" ${S[R].includes(s.id) ? "checked" : ""} ${dis}> <span translate="no">${esc(nameOf(s))}</span></label></li>`).join("")
      : CONTINENTS.map(([c, n]) => `<li class="vt-lh">${n}</li>` + sortByName(D.world.shapes.filter(s => s.c === c)).map(s => REGIONS[s.id.toLowerCase()]
        ? `<li><button type="button" class="btn link" data-vtact="region" data-v="${s.id.toLowerCase()}"><span translate="no">${esc(nameOf(s))}</span> ›</button></li>`
        : `<li><label><input type="checkbox" data-vt="${esc(s.id)}" ${on(s.id) ? "checked" : ""} ${dis}> <span translate="no">${esc(nameOf(s))}</span></label></li>`).join("")).join("");
    root.innerHTML = `<section class="panel vt-card">
        ${head}
        <div class="vt-wrap"><svg class="vt-map${R ? " zoomed" : ""}" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" role="group" aria-label="${R ? `Mapa: ${REGIONS[R].name}` : "Mapa świata"}">${world}${sub}</svg>
          <div class="vt-zoom"><button type="button" class="icon-btn" data-vtact="in" aria-label="Przybliż">+</button><button type="button" class="icon-btn" data-vtact="out" aria-label="Oddal">−</button><button type="button" class="icon-btn" data-vtact="home" aria-label="Cała mapa">⤢</button></div></div>
        <p class="hint">${R ? `Stuknij ${R === "us" ? "stan" : "województwo"}, żeby ${R === "us" ? "go" : "je"} zaznaczyć, i jeszcze raz, żeby odznaczyć.` : "Stuknij kraj, żeby go zaznaczyć, i jeszcze raz, żeby odznaczyć. USA i Polska otwierają się na stany i województwa. Dwa palce przybliżają, jeden przesuwa mapę."}</p>
      </section>
      <section class="panel vt-stats" aria-labelledby="vtStT"><h2 id="vtStT">Statystyki</h2>
        <ul class="vt-st"><li><span>Kraje świata</span><b>${st.world.n} z ${st.world.of}</b><small>${st.world.pct}%</small></li>
          ${st.continents.map(c => `<li><span>${c.name}</span><b>${c.n} z ${c.of}</b><i style="--p:${c.of ? Math.round(c.n / c.of * 100) : 0}%"></i></li>`).join("")}
          <li><button type="button" class="btn link" data-vtact="region" data-v="us">Stany USA ›</button><b>${st.us.n} z ${st.us.of}</b><small>${st.us.pct}%</small></li>
          <li><button type="button" class="btn link" data-vtact="region" data-v="pl">Województwa ›</button><b>${st.pl.n} z ${st.pl.of}</b><small>${st.pl.pct}%</small></li></ul>
        <details class="vt-list"><summary>Lista${R ? `: ${REGIONS[R].name}` : " krajów"}</summary><ul>${listItems}</ul></details></section>
      <p class="meta vt-src">Granice: Natural Earth (domena publiczna), uproszczone. Liczone są 195 państw; terytoria zależne są na mapie, ale się nie liczą.</p>`;
    if (!keepView) setVb(vb);
  }
  function toggle(kind, id) {
    const D = data(); if (!D || !canWrite()) return;
    const k = kind === "world" ? "world" : ui.region, s = D[k] && D[k].shapes.find(x => x.id === id); if (!s) return;
    const prev = exportState(), next = exportState(), L = next[k], i = L.indexOf(id);
    if (i >= 0) L.splice(i, 1); else L.push(id);
    if (k === "world" && i >= 0 && Array.isArray(next.eu)) next.eu = next.eu.filter(x => x !== id);   // unmarking also clears the old Europe list
    const nm = lang() === "en" ? (s.en || s.pl) : s.pl;
    save(next, lang() === "en" ? `${i >= 0 ? "Unmarked" : "Marked"}: ${nm}.` : `${i >= 0 ? "Odznaczono" : "Zaznaczono"}: ${nm}.`, prev);
  }
  // a tap on the map (not a drag): a country, a state, or the USA / Poland which open up
  function tapAt(target) {
    const r = target.closest && target.closest("path[data-vtr]"); if (r && ui.region) return toggle("region", r.dataset.vtr);
    const p = target.closest && target.closest("path[data-vt]"); if (!p) return;
    const reg = p.dataset.vt.toLowerCase();
    if (REGIONS[reg] && data()[reg]) return openRegion(reg);
    if (!ui.region) toggle("world", p.dataset.vt);
  }
  function onClick(e) {
    const t = e.target.closest("[data-vtact]"); if (!t) return;
    const a = t.dataset.vtact, F = fullBox();
    if (a === "region") { openRegion(t.dataset.v); try { doc.querySelector("#vtRoot .vt-card").scrollIntoView({ block: "start" }); } catch (x) {} }
    else if (a === "world") closeRegion();
    else if (a === "home") { if (ui.region) flyTo(regionBox(ui.region)); else flyTo(F); }
    else if (a === "in" || a === "out") flyTo(zoomAt(vb, a === "in" ? 2 : 0.5, vb.x + vb.w / 2, vb.y + vb.h / 2, F));
  }
  function onChange(e) {
    const el = e.target; if (!el.matches) return;
    if (el.matches('input[type="checkbox"][data-vt]')) toggle("world", el.dataset.vt);
    if (el.matches('input[type="checkbox"][data-vtr]')) toggle("region", el.dataset.vtr);
  }
  // fingers: one moves the map, two zoom it; a touch that hardly moved is a tap
  const ptrs = new Map(); let gest = null;
  const toMap = (svg, cx, cy) => { const r = svg.getBoundingClientRect(); return { x: vb.x + (cx - r.left) / (r.width || 1) * vb.w, y: vb.y + (cy - r.top) / (r.height || 1) * vb.h, r }; };
  function onDown(e) {
    const svg = e.target.closest && e.target.closest(".vt-map"); if (!svg) return;
    cancelAnimationFrame(anim);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { svg.setPointerCapture(e.pointerId); } catch (x) {}
    gest = { svg, start: new Map(ptrs), vb0: vb, moved: ptrs.size > 1, target: e.target };
  }
  function onMove(e) {
    if (!gest || !ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...ptrs.values()], st = [...gest.start.values()], F = fullBox();
    if (pts.length === 1 && st.length === 1) {
      const dx = pts[0].x - st[0].x, dy = pts[0].y - st[0].y; if (Math.hypot(dx, dy) > 6) gest.moved = true; if (!gest.moved) return;
      const r = gest.svg.getBoundingClientRect(), k = gest.vb0.w / (r.width || 1);
      setVb(clamp({ x: gest.vb0.x - dx * k, y: gest.vb0.y - dy * k, w: gest.vb0.w, h: gest.vb0.h }, F));
    } else if (pts.length >= 2 && st.length >= 2) {
      gest.moved = true;
      const d0 = Math.hypot(st[0].x - st[1].x, st[0].y - st[1].y) || 1, d1 = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
      const m0 = toMapFrom(gest.svg, gest.vb0, (st[0].x + st[1].x) / 2, (st[0].y + st[1].y) / 2);
      const z = zoomAt(gest.vb0, d1 / d0, m0.x, m0.y, F), r = gest.svg.getBoundingClientRect(), k = z.w / (r.width || 1);
      const mx = (pts[0].x + pts[1].x) / 2 - (st[0].x + st[1].x) / 2, my = (pts[0].y + pts[1].y) / 2 - (st[0].y + st[1].y) / 2;
      setVb(clamp({ x: z.x - mx * k, y: z.y - my * k, w: z.w, h: z.h }, F));
    }
    e.preventDefault();
  }
  const toMapFrom = (svg, v, cx, cy) => { const r = svg.getBoundingClientRect(); return { x: v.x + (cx - r.left) / (r.width || 1) * v.w, y: v.y + (cy - r.top) / (r.height || 1) * v.h }; };
  function onUp(e) {
    if (!gest || !ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size === 0) { const G = gest; gest = null; if (!G.moved) tapAt(G.target); }
    else gest = { svg: gest.svg, start: new Map(ptrs), vb0: vb, moved: true, target: gest.target };
  }
  function onWheel(e) {
    const svg = e.target.closest && e.target.closest(".vt-map"); if (!svg || !vb) return;
    e.preventDefault(); const m = toMap(svg, e.clientX, e.clientY);
    setVb(zoomAt(vb, Math.exp(-e.deltaY / 300), m.x, m.y, fullBox()));
  }
  function mount() {
    const r = $("vtRoot"); if (!r) return;
    r.addEventListener("click", onClick); r.addEventListener("change", onChange);
    r.addEventListener("pointerdown", onDown); r.addEventListener("pointermove", onMove); r.addEventListener("pointerup", onUp); r.addEventListener("pointercancel", onUp);
    r.addEventListener("wheel", onWheel, { passive: false });
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", mount); else mount();
  const summary = () => { const D = data(); if (!D || !D.world) return "Mapa odwiedzonych miejsc"; const st = stats(S, D); return `${st.world.n} z ${st.world.of} krajów · ${st.world.pct}%`; };
  g.RytmVisited = Object.assign({}, core, { attach, render, exportState, summary, ui, tap: tapAt, openRegion, closeRegion, view: () => vb });
})(typeof window !== "undefined" ? window : globalThis);
