// Rytm: a short burst of confetti (20.12.2026) for a new record and for all habits of the day done. Drawn on a canvas over the
// page for about 1,6 s, never blocks a tap, skipped with "reduce motion" and while the page is hidden. Nothing else.
(function (g) {
  "use strict";
  const doc = g.document;
  let busy = false;
  const COLORS = () => { const cs = g.getComputedStyle ? g.getComputedStyle(doc.documentElement) : null, v = n => (cs && cs.getPropertyValue(n).trim()) || null;
    return [v("--accent") || "#3cc3d9", v("--rope") || "#e9b03b", v("--good") || "#5cc98f", v("--h4") || "#d55181", v("--h5") || "#9085e9"]; };
  // -> true when it was shown
  function burst(o = {}) {
    if (!doc || busy || doc.hidden) return false;
    if (g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    const cv = doc.createElement("canvas"), ctx = cv.getContext && cv.getContext("2d");
    if (!ctx || !g.requestAnimationFrame) return false;
    busy = true;
    const W = g.innerWidth || 390, H = g.innerHeight || 800, dpr = Math.min(2, g.devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; cv.className = "confetti"; cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2000";
    doc.body.appendChild(cv); ctx.scale(dpr, dpr);
    const cols = COLORS(), n = o.n || 90, ps = [];
    for (let i = 0; i < n; i++) ps.push({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .32, vx: (Math.random() - .5) * 9, vy: -Math.random() * 10 - 4,
      w: 5 + Math.random() * 5, h: 3 + Math.random() * 4, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[i % cols.length] });
    const t0 = performance.now(), dur = 1600;
    const step = now => {
      const t = now - t0; ctx.clearRect(0, 0, W, H);
      for (const p of ps) { p.vy += .32; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - t / dur); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore(); }
      if (t < dur) g.requestAnimationFrame(step); else { cv.remove(); busy = false; }
    };
    g.requestAnimationFrame(step);
    return true;
  }
  g.RytmConfetti = { burst };
})(typeof window !== "undefined" ? window : globalThis);
