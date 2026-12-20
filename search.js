// Rytm: one modest search field at the top of "Więcej" (20.12.2026): events, grades, tests, homework and trainings, from this
// device only. Every word typed must be found (Polish letters optional: "zabka" finds "żabką"). A tap opens the place in the app.
// items: [{kind, title, sub, date: "YYYY-MM-DD", text, go()}] — given by the app each time (nothing is kept).
(function (g) {
  "use strict";
  const KINDS = [["ev", "Wydarzenia"], ["test", "Sprawdziany"], ["grade", "Oceny"], ["hw", "Zadania domowe"], ["tr", "Treningi"]];
  const MAP = { ą: "a", ć: "c", ę: "e", ł: "l", ń: "n", ó: "o", ś: "s", ź: "z", ż: "z" };
  const fold = s => String(s == null ? "" : s).toLowerCase().replace(/[ąćęłńóśźż]/g, c => MAP[c]).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  // -> [{kind, name, items:[…], more}] in the order of KINDS; the newest first in each, at most `per` shown
  function find(items, q, per = 6) {
    const words = fold(q).split(/[\s,.;:]+/).filter(w => w.length >= 2 || /\d/.test(w));
    if (!words.length) return [];
    const hit = (items || []).filter(it => { const t = fold([it.title, it.sub, it.text].join(" ")); return words.every(w => t.includes(w)); });
    return KINDS.map(([kind, name]) => { const L = hit.filter(x => x.kind === kind).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
      return { kind, name, items: L.slice(0, per), more: Math.max(0, L.length - per) }; }).filter(x => x.items.length);
  }
  const core = { KINDS, fold, find };
  if (typeof module !== "undefined" && module.exports) module.exports = core;
  const doc = g.document;
  if (!doc) { g.RytmSearch = core; return; }

  const $ = id => doc.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let P = null, shown = [], q = "", all = {};
  function attach(p) { P = p; render(); }
  function render() {
    const root = $("srchRoot"); if (!root) return;
    if (!root.firstChild) root.innerHTML = `<label class="srch-f"><span class="srch-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5" stroke-linecap="round"/></svg></span><input type="search" id="srchIn" placeholder="Szukaj w wydarzeniach, ocenach, testach, zadaniach, treningach" aria-label="Szukaj" autocomplete="off" enterkeyhint="search"></label><div id="srchOut" role="region" aria-live="polite" aria-label="Wyniki wyszukiwania"></div>`;
    results();
  }
  function results() {
    const out = $("srchOut"); if (!out) return;
    if (!q.trim()) { out.innerHTML = ""; shown = []; return; }
    let items = []; try { items = (P && P.items ? P.items() : []) || []; } catch (e) { items = []; }
    const G = find(items, q, all.on ? 50 : 6); shown = [];
    out.innerHTML = G.length ? G.map(gr => `<section class="srch-g"><h3>${esc(gr.name)}</h3><ul>${gr.items.map(it => { shown.push(it);
      return `<li><button type="button" class="srch-it" data-srch="${shown.length - 1}"><span>${esc(it.title)}</span>${it.sub ? `<small>${esc(it.sub)}</small>` : ""}</button></li>`; }).join("")}</ul>${gr.more ? `<button type="button" class="btn link srch-more" data-srchmore="1">Pokaż wszystkie (${gr.more + gr.items.length})</button>` : ""}</section>`).join("")
      : `<p class="meta srch-none">Nic nie znaleziono.</p>`;
  }
  function mount() {
    doc.addEventListener("input", e => { if (e.target && e.target.id === "srchIn") { q = e.target.value; all = {}; results(); } });
    doc.addEventListener("click", e => {
      const b = e.target.closest("[data-srch]"); if (b) { const it = shown[+b.dataset.srch]; if (it && it.go) it.go(); return; }
      if (e.target.closest("[data-srchmore]")) { all = { on: true }; results(); }
    });
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", mount); else mount();
  g.RytmSearch = Object.assign({}, core, { attach, render, clear: () => { q = ""; const i = $("srchIn"); if (i) i.value = ""; results(); } });
})(typeof window !== "undefined" ? window : globalThis);
