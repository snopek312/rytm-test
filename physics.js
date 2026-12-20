// Rytm: pool physics on the page of a swim (20.12.2026) — from the average pace: the speed in m/s, the water drag, the power spent on
// it and the work for one length. A modest line; the formulas and the assumptions (which can be changed) behind a tap. Only a model:
// drag F = ½·ρ·Cd·A·v², power P = F·v, work on a length W = F·d, the body's energy E = W / efficiency. The assumptions stay in
// memory while the app is open (nothing is saved).
(function (g) {
  "use strict";
  const DEF = { rho: 1000, cd: 0.65, area: 0.07, eff: 7 }; // water kg/m³, drag coefficient, frontal area m², gross efficiency %
  // pace: seconds per 100 m -> {v, F, P, W25, W100, E100, kcal100}
  function model(pace, a = DEF) {
    if (!(pace > 0)) return null;
    const v = 100 / pace, F = 0.5 * a.rho * a.cd * a.area * v * v, P = F * v, W25 = F * 25, W100 = F * 100, E100 = W100 / (a.eff / 100);
    const r = (x, n = 1) => Math.round(x * Math.pow(10, n)) / Math.pow(10, n);
    return { v: r(v, 2), F: r(F), P: r(P), W25: r(W25 / 1000, 2), W100: r(W100 / 1000, 2), E100: r(E100 / 1000, 1), kcal100: Math.round(E100 / 4184) };
  }
  // how much faster with less drag: the same power with Cd·A smaller by `pct` % -> the new speed (P = k·v³)
  const lessDrag = (v, pct) => Math.round(v * Math.cbrt(1 / (1 - pct / 100)) * 100) / 100;
  const core = { DEF, model, lessDrag };
  if (typeof module !== "undefined" && module.exports) module.exports = core;
  const doc = g.document;
  if (!doc) { g.RytmPhysics = core; return; }

  const A = Object.assign({}, DEF);
  const n = (x, d = 1) => String(Math.round(x * Math.pow(10, d)) / Math.pow(10, d)).replace(".", ",");
  let open = false;
  function block(pace) {
    const M = model(pace, A); if (!M) return "";
    return `<section class="panel phy" data-phypace="${pace}" aria-labelledby="phyT"><h3 id="phyT">Prędkość, opór i moc</h3>
      <ul class="phy-hud">
        <li><span class="k">Prędkość</span><b>${n(M.v, 2)}</b><small>m/s</small></li>
        <li><span class="k">Opór wody</span><b>${n(M.F, 0)}</b><small>N</small></li>
        <li><span class="k">Moc na opór</span><b>${n(M.P, 0)}</b><small>W</small></li>
        <li><span class="k">Praca na 25 m</span><b>${n(M.W25, 2)}</b><small>kJ</small></li></ul>
      <details class="phy-more"${open ? " open" : ""}><summary>Wzory i założenia</summary>
        <p class="phy-f" translate="no">v = 100 m ÷ ${n(pace, 1)} s = ${n(M.v, 2)} m/s</p>
        <p class="phy-f" translate="no">F = ½ · ρ · C<sub>d</sub> · A · v² = ½ · ${A.rho} · ${n(A.cd, 2)} · ${n(A.area, 3)} · ${n(M.v, 2)}² = ${n(M.F, 1)} N</p>
        <p class="phy-f" translate="no">P = F · v = ${n(M.P, 1)} W</p>
        <p class="phy-f" translate="no">W = F · d → 25 m: ${n(M.W25, 2)} kJ · 100 m: ${n(M.W100, 2)} kJ</p>
        <p class="meta">Mięśnie zamieniają na ruch w wodzie tylko ok. ${n(A.eff, 0)}% energii, więc 100 m kosztuje ciało ok. <b>${n(M.E100, 1)} kJ</b> (${M.kcal100} kcal). Opór rośnie z kwadratem prędkości, a moc z sześcianem: żeby płynąć 10% szybciej, potrzeba ok. 33% więcej mocy. Mniejszy opór o 10% (lepsza pozycja) przy tej samej mocy daje ${n(lessDrag(M.v, 10), 2)} m/s.</p>
        <form class="phy-a lf-2col" data-phyform novalidate>
          <label class="sc-field"><span class="k">Współczynnik oporu C<sub>d</sub></span><input name="cd" inputmode="decimal" value="${n(A.cd, 2)}"></label>
          <label class="sc-field"><span class="k">Pole czołowe A (m²)</span><input name="area" inputmode="decimal" value="${n(A.area, 3)}"></label>
          <label class="sc-field"><span class="k">Gęstość wody ρ (kg/m³)</span><input name="rho" inputmode="numeric" value="${A.rho}"></label>
          <label class="sc-field"><span class="k">Sprawność (%)</span><input name="eff" inputmode="decimal" value="${n(A.eff, 0)}"></label></form>
        <p class="hint">To prosty model z założeniami, nie pomiar. Tempo jest średnie z całego treningu (bez przerw). Założenia zmieniasz tutaj; wracają do domyślnych po zamknięciu aplikacji.</p>
        <button type="button" class="btn link" data-phyact="reset">Przywróć domyślne</button></details>
    </section>`;
  }
  const num = v => { const x = parseFloat(String(v).replace(",", ".")); return Number.isFinite(x) ? x : null; };
  function redraw(sec, keepFocus) {
    const pace = +sec.dataset.phypace, f = keepFocus && doc.activeElement && doc.activeElement.name, pos = f && doc.activeElement.selectionStart;
    const tmp = doc.createElement("div"); tmp.innerHTML = block(pace);
    // the numbers change, the fields stay (no lost focus while typing)
    for (const s of [".phy-hud", ".phy-more > p.phy-f", ".phy-more > p.meta"]) { const a = sec.querySelectorAll(s), b = tmp.querySelectorAll(s); a.forEach((el, i) => { if (b[i]) el.innerHTML = b[i].innerHTML; }); }
    if (!keepFocus) for (const nm of ["cd", "area", "rho", "eff"]) { const el = sec.querySelector(`[name="${nm}"]`), nb = tmp.querySelector(`[name="${nm}"]`); if (el && nb) el.value = nb.value; }
    void pos;
  }
  doc.addEventListener("input", e => {
    const f = e.target.closest && e.target.closest("[data-phyform]"); if (!f) return;
    const v = nm => num(f.querySelector(`[name="${nm}"]`).value);
    const cd = v("cd"), area = v("area"), rho = v("rho"), eff = v("eff");
    if (cd != null && cd > 0 && cd <= 3) A.cd = cd; if (area != null && area > 0 && area <= 1) A.area = area;
    if (rho != null && rho >= 900 && rho <= 1100) A.rho = rho; if (eff != null && eff >= 1 && eff <= 40) A.eff = eff;
    redraw(f.closest(".phy"), true);
  });
  doc.addEventListener("click", e => { const b = e.target.closest && e.target.closest('[data-phyact="reset"]'); if (!b) return; Object.assign(A, DEF); redraw(b.closest(".phy"), false); });
  doc.addEventListener("toggle", e => { if (e.target.classList && e.target.classList.contains("phy-more")) open = e.target.open; }, true);
  g.RytmPhysics = Object.assign({}, core, { block, assumptions: A });
})(typeof window !== "undefined" ? window : globalThis);
