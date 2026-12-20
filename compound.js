// Rytm: a compound-interest calculator in Oszczędzanie (20.12.2026) — monthly deposit, years, yearly rate → how the money grows,
// what is deposited and what is interest, on a chart. Only a calculation for learning: nothing is saved, it needs no PIN, it is not
// advice. Interest is added every month (the rate / 12), the deposit at the end of each month; optional 19% tax on the gain at the end.
(function (g) {
  "use strict";
  // -> {rows:[{year, deposited, value, interest}], final:{deposited, value, interest, tax, net}}
  function compound(o) {
    const start = Math.max(0, +o.start || 0), monthly = Math.max(0, +o.monthly || 0), years = Math.max(1, Math.min(50, Math.round(+o.years || 1))), rate = Math.max(-5, Math.min(30, +o.rate || 0)) / 100;
    const r = rate / 12, rows = [];
    let value = start, dep = start;
    for (let y = 1; y <= years; y++) {
      for (let m = 0; m < 12; m++) { value = value * (1 + r) + monthly; dep += monthly; }
      rows.push({ year: y, deposited: Math.round(dep * 100) / 100, value: Math.round(value * 100) / 100, interest: Math.round((value - dep) * 100) / 100 });
    }
    const f = rows[rows.length - 1], tax = o.tax && f.interest > 0 ? Math.round(f.interest * 0.19 * 100) / 100 : 0;
    return { rows, final: { deposited: f.deposited, value: f.value, interest: f.interest, tax, net: Math.round((f.value - tax) * 100) / 100 } };
  }
  // the number of years until the money doubles (rule of 72 next to the exact value), only for a positive rate
  const doubling = rate => (rate > 0 ? { exact: Math.round(Math.log(2) / (12 * Math.log(1 + rate / 1200)) * 10) / 10, rule72: Math.round(72 / rate * 10) / 10 } : null);
  const core = { compound, doubling };
  if (typeof module !== "undefined" && module.exports) module.exports = core;
  const doc = g.document;
  if (!doc) { g.RytmCompound = core; return; }

  const $ = id => doc.getElementById(id);
  const money = x => new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 0 }).format(Math.round(x)) + " zł";
  const ui = { start: 0, monthly: 100, years: 10, rate: 5, tax: true, open: false };
  const num = v => { const x = parseFloat(String(v).replace(",", ".").replace(/\s/g, "")); return Number.isFinite(x) ? x : null; };
  function chart(rows) {
    const W = 320, H = 150, pl = 4, pb = 18, max = Math.max(...rows.map(r => r.value), 1), bw = (W - pl * 2) / rows.length;
    const y = v => H - pb - v / max * (H - pb - 8);
    const bars = rows.map((r, i) => { const x = pl + i * bw + bw * 0.15, w = bw * 0.7;
      return `<rect class="ci-dep" x="${x.toFixed(1)}" y="${y(r.deposited).toFixed(1)}" width="${w.toFixed(1)}" height="${(H - pb - y(r.deposited)).toFixed(1)}"/>`
        + (r.interest > 0 ? `<rect class="ci-int" x="${x.toFixed(1)}" y="${y(r.value).toFixed(1)}" width="${w.toFixed(1)}" height="${(y(r.deposited) - y(r.value)).toFixed(1)}"/>` : ""); }).join("");
    const step = rows.length > 20 ? 10 : rows.length > 10 ? 5 : rows.length > 5 ? 2 : 1;
    const ticks = rows.filter(r => r.year % step === 0 || r.year === 1).map(r => `<text x="${(pl + (r.year - 0.5) * bw).toFixed(1)}" y="${H - 4}" text-anchor="middle">${r.year}</text>`).join("");
    return `<svg class="ci-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Wykres: wpłaty i odsetki rok po roku">${bars}${ticks}</svg>`;
  }
  const sumHtml = F => `<ul class="ci-sum"><li><span>Wpłacisz</span><b>${money(F.deposited)}</b></li><li><span>Odsetki</span><b>${money(F.interest)}</b></li>${F.tax ? `<li><span>Podatek</span><b>−${money(F.tax)}</b></li>` : ""}<li class="tot"><span>Po ${ui.years} ${ui.years === 1 ? "roku" : "latach"}</span><b>${money(F.net)}</b></li></ul>`;
  const legHtml = d => `<p class="ci-leg meta"><i class="ci-dep"></i> wpłaty <i class="ci-int"></i> odsetki${d ? ` · podwojenie po ok. ${String(d.exact).replace(".", ",")} latach (reguła 72: ${String(d.rule72).replace(".", ",")})` : ""}</p>`;
  function render() {
    const root = $("ciRoot"); if (!root) return;
    const C = compound(ui), F = C.final, d = doubling(ui.rate);
    root.innerHTML = `<details class="panel ci"${ui.open ? " open" : ""}><summary><h2>Procent składany</h2><span class="meta">kalkulator</span></summary>
      <form class="ci-form" data-ciform novalidate><div class="lf-2col">
        <label class="sc-field"><span class="k">Co miesiąc (zł)</span><input name="monthly" inputmode="decimal" value="${ui.monthly}"></label>
        <label class="sc-field"><span class="k">Na start (zł)</span><input name="start" inputmode="decimal" value="${ui.start}"></label>
        <label class="sc-field"><span class="k">Lata</span><input name="years" type="number" min="1" max="50" inputmode="numeric" value="${ui.years}"></label>
        <label class="sc-field"><span class="k">Oprocentowanie (% rocznie)</span><input name="rate" inputmode="decimal" value="${String(ui.rate).replace(".", ",")}"></label></div>
        <label class="set-sw"><input type="checkbox" name="tax" ${ui.tax ? "checked" : ""}><span>Podatek od zysku 19% na końcu</span></label></form>
      ${sumHtml(F)}
      ${chart(C.rows)}
      ${legHtml(d)}
      <p class="hint">To tylko rachunek do nauki, nie porada finansowa. Prawdziwe oprocentowanie i inflacja się zmieniają, a odsetki dopisuje się co miesiąc.</p></details>`;
  }
  function onInput(e) {
    const f = e.target.closest("[data-ciform]"); if (!f) return;
    const v = n => f.querySelector(`[name="${n}"]`);
    const m = num(v("monthly").value), s = num(v("start").value), y = num(v("years").value), r = num(v("rate").value);
    if (m != null && m >= 0 && m <= 1e7) ui.monthly = m; if (s != null && s >= 0 && s <= 1e9) ui.start = s;
    if (y != null && y >= 1 && y <= 50) ui.years = Math.round(y); if (r != null && r >= -5 && r <= 30) ui.rate = r;
    ui.tax = v("tax").checked;
    const C = compound(ui), root = $("ciRoot");
    // only the results change while typing (the field keeps its focus)
    root.querySelector(".ci-sum").outerHTML = sumHtml(C.final);
    root.querySelector(".ci-chart").outerHTML = chart(C.rows);
    root.querySelector(".ci-leg").outerHTML = legHtml(doubling(ui.rate));
  }
  function mount() { const r = $("ciRoot"); if (r) { r.addEventListener("input", onInput); r.addEventListener("change", onInput); r.addEventListener("toggle", e => { if (e.target.classList && e.target.classList.contains("ci")) ui.open = e.target.open; }, true); } render(); }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", mount); else mount();
  g.RytmCompound = Object.assign({}, core, { render, ui });
})(typeof window !== "undefined" ? window : globalThis);
