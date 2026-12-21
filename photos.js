// Rytm: photos of marked tests (Paczka 5, 21.12.2026). A grade can have photos of the corrected work; each subject has a
// gallery. Photos stay on this device (IndexedDB, part "photos") and go into the backup (my decision 21.12.2026, about
// 0,2 MB a photo). A photo is made smaller before it is kept: at most 1280 px on the longer side, JPEG at 72%.
// Nothing is sent anywhere. Saved part "photos": {v:1, items:[{id, gid, sid, date, data:"data:image/jpeg;base64,...", w, h}]}
(function (g) {
  "use strict";
  const DAY = /^\d{4}-\d{2}-\d{2}$/, MAX_CHARS = 3e6, MAX_SIDE = 1280, QUALITY = 0.72;
  const ok = x => x && typeof x.id === "string" && typeof x.gid === "string" && typeof x.sid === "string" && DAY.test(x.date || "")
    && typeof x.data === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(x.data) && x.data.length <= MAX_CHARS;
  function normalize(o) {
    const seen = new Set();
    const items = (o && Array.isArray(o.items) ? o.items : []).filter(x => ok(x) && !seen.has(x.id) && seen.add(x.id))
      .map(x => ({ id: x.id, gid: x.gid, sid: x.sid, date: x.date, data: x.data, w: Number.isInteger(x.w) ? x.w : 0, h: Number.isInteger(x.h) ? x.h : 0 }));
    return { v: 1, items };
  }
  // the size of a picture made to fit in max × max, keeping its shape (never made bigger)
  function fit(w, h, max = MAX_SIDE) { const k = Math.min(1, max / Math.max(w, h)); return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) }; }
  const bytes = data => Math.round((data.length - data.indexOf(",") - 1) * 3 / 4);
  const core = { normalize, fit, bytes, MAX_SIDE, QUALITY };
  if (typeof module !== "undefined" && module.exports) module.exports = core;
  const doc = g.document;
  if (!doc) { g.RytmPhotos = core; return; }

  const say = () => (g.Rytm && g.Rytm.notify) || { info() {}, error() {} };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let P = null, S = normalize(null), onChange = null;
  function attach(p, changed) { P = p || null; onChange = changed || null; S = normalize(P && P.load ? P.load() : null); }
  const exportState = () => JSON.parse(JSON.stringify(S));
  const canWrite = () => !!(P && P.save && (!P.writable || P.writable()));
  const forGrade = gid => S.items.filter(x => x.gid === gid);
  const forSubject = sid => S.items.filter(x => x.sid === sid).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  function save(next, okText, undoTo) {
    if (!canWrite()) return false;
    const prev = S; S = normalize(next); let res;
    try { res = { ok: true, saved: P.save(exportState()) }; }
    catch (e) { S = prev; say().error("Nie udało się zapisać zdjęcia", [String(e && e.message || e)]); if (onChange) onChange(); return false; }
    if (onChange) onChange();
    if (okText && P.whenSaved) P.whenSaved(res, () => say().info(okText, undoTo ? { action: { label: "Cofnij", fn: () => save(undoTo, "Cofnięto.") } } : undefined));
    return true;
  }
  // a file from the camera or the photo library -> a smaller JPEG (data URL)
  function compress(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        try {
          const { w, h } = fit(img.naturalWidth || img.width, img.naturalHeight || img.height), c = doc.createElement("canvas");
          c.width = w; c.height = h; const ctx = c.getContext("2d"); ctx.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url); resolve({ data: c.toDataURL("image/jpeg", QUALITY), w, h });
        } catch (e) { URL.revokeObjectURL(url); reject(e); }
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("To nie jest zdjęcie, które da się otworzyć.")); };
      img.src = url;
    });
  }
  async function addFiles(files, meta) {
    if (!canWrite()) return false;
    const got = [];
    for (const f of [...(files || [])].slice(0, 6)) {
      try { got.push(Object.assign({ id: "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), gid: meta.gid, sid: meta.sid, date: meta.date }, await compress(f))); }
      catch (e) { say().error("Nie udało się dodać zdjęcia", [String(e && e.message || e)]); }
    }
    if (!got.length) return false;
    const big = got.find(x => x.data.length > MAX_CHARS); if (big) { say().error("Zdjęcie jest za duże", ["Nawet po zmniejszeniu ma ponad 2 MB."]); return false; }
    const prev = exportState(), next = exportState(); next.items.push(...got);
    const kb = Math.round(got.reduce((a, x) => a + bytes(x.data), 0) / 1024);
    return save(next, `Dodano ${got.length === 1 ? "zdjęcie" : got.length + " zdjęcia"} (${kb} KB).`, prev);
  }
  function remove(id) { const prev = exportState(), next = exportState(); next.items = next.items.filter(x => x.id !== id); return save(next, "Usunięto zdjęcie.", prev); }
  // a photo stays in its subject's gallery even when its grade is deleted (it is removed only by "Usuń zdjęcie")
  function thumbs(list, o = {}) {
    return `<div class="ph-row">${list.map(x => `<button type="button" class="ph-th" data-phopen="${esc(x.id)}" aria-label="Pokaż zdjęcie"><img src="${x.data}" alt="" loading="lazy"></button>`).join("")}
      ${o.add ? `<label class="ph-add${canWrite() ? "" : " off"}"><input type="file" accept="image/*" multiple data-phadd="${esc(o.add.gid)}" data-sid="${esc(o.add.sid)}" data-date="${esc(o.add.date)}" ${canWrite() ? "" : "disabled"} hidden><span aria-hidden="true">＋</span><span>Zdjęcie</span></label>` : ""}</div>`;
  }
  // the viewer: one photo over the screen; a tap outside or "Zamknij" closes it
  function open(id) {
    const x = S.items.find(y => y.id === id); if (!x) return;
    let el = doc.getElementById("phView"); if (!el) { el = doc.createElement("div"); el.id = "phView"; el.className = "ph-view"; doc.body.appendChild(el); el.addEventListener("click", onView); }
    el.hidden = false;
    el.innerHTML = `<div class="ph-box" role="dialog" aria-modal="true" aria-label="Zdjęcie pracy"><img src="${x.data}" alt="Zdjęcie poprawionej pracy">
      <p class="meta">${esc(x.date.split("-").reverse().join("."))} · ${Math.round(bytes(x.data) / 1024)} KB</p>
      <div class="actions"><button type="button" class="btn" data-phclose>Zamknij</button><button type="button" class="btn danger" data-phdel="${esc(x.id)}" ${canWrite() ? "" : "disabled"}>Usuń zdjęcie</button></div></div>`;
  }
  function close() { const el = doc.getElementById("phView"); if (el) { el.hidden = true; el.innerHTML = ""; } }
  function onView(e) {
    if (e.target.id === "phView" || e.target.closest("[data-phclose]")) return close();
    const d = e.target.closest("[data-phdel]"); if (d) { close(); remove(d.dataset.phdel); }
  }
  // events from any screen that shows thumbnails (Szkoła): open a photo, add photos
  doc.addEventListener("click", e => { const t = e.target.closest && e.target.closest("[data-phopen]"); if (t) open(t.dataset.phopen); });
  doc.addEventListener("change", e => { const t = e.target; if (t && t.dataset && t.dataset.phadd != null && t.files && t.files.length) { addFiles(t.files, { gid: t.dataset.phadd, sid: t.dataset.sid, date: t.dataset.date }); t.value = ""; } });
  doc.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
  g.RytmPhotos = Object.assign({}, core, { attach, exportState, forGrade, forSubject, addFiles, remove, thumbs, open, close, canWrite, compress, count: () => S.items.length });
})(typeof window !== "undefined" ? window : globalThis);
