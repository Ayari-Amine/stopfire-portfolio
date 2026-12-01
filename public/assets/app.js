/* STOP FIRE — card interactions (no dependencies) */
(() => {
  "use strict";
  const cfg = window.SF || {};
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s) => document.querySelector(s);

  /* ---------- Cover: a few slow, faint embers ---------- */
  const canvas = $("#fx");
  if (canvas && !reduce) {
    const ctx = canvas.getContext("2d");
    let W = 0, H = 0, running = true, last = 0;
    const resize = () => {
      const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const rnd = (a, b) => a + Math.random() * (b - a);
    const make = (init) => ({
      x: rnd(W * 0.1, W * 0.9), y: init ? rnd(H * 0.2, H) : H + 4,
      r: rnd(0.6, 1.5), vy: rnd(8, 20), sway: rnd(0, 6.28), life: 0, max: rnd(5, 10)
    });
    resize();
    const ps = Array.from({ length: 18 }, () => make(true));
    const frame = (t) => {
      if (!running) return;
      const dt = Math.min((t - last) / 1000 || 0.016, 0.05); last = t;
      ctx.clearRect(0, 0, W, H);
      for (const p of ps) {
        p.life += dt; p.sway += dt; p.y -= p.vy * dt; p.x += Math.sin(p.sway) * 4 * dt;
        const k = p.life / p.max;
        if (k >= 1) { Object.assign(p, make(false)); continue; }
        const a = Math.sin(Math.PI * k) * 0.55;
        ctx.fillStyle = `rgba(255,${130 + (p.r * 40) | 0},80,${a})`;
        ctx.shadowColor = "rgba(255,90,40,.8)"; ctx.shadowBlur = 6;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      }
      requestAnimationFrame(frame);
    };
    const start = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
    const stop = () => { running = false; };
    requestAnimationFrame(frame);
    new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(canvas);
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
    let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(resize, 150); });
  }

  /* ---------- Toast ---------- */
  const toast = $("#toast"); let tt;
  const say = (m) => { toast.textContent = m; toast.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove("show"), 2400); };

  $("#save")?.addEventListener("click", () => say("Ouverture de la fiche contact…"));

  $("#share")?.addEventListener("click", async () => {
    const data = { title: "STOP FIRE", text: "STOP FIRE — Protection & prévention incendie", url: location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(location.href); say("Lien copié"); }
    } catch (_) { /* cancelled */ }
  });

  document.querySelectorAll("[data-todo]").forEach((a) =>
    a.addEventListener("click", (e) => { e.preventDefault(); say("Lien bientôt disponible"); }));

  /* ---------- Open / closed (Tunis time) ---------- */
  const state = $("#openState");
  if (state && cfg.hours) {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Tunis", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t)?.value;
    const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    const now = (+get("hour") % 24) * 60 + +get("minute");
    const m = (s) => { const [h, mm] = s.split(":").map(Number); return h * 60 + mm; };
    const slot = cfg.hours.find((h) => h.days.includes(day) && now >= m(h.open) && now < m(h.close));
    state.textContent = slot ? `Ouvert · ferme à ${slot.close}` : "Fermé actuellement";
    state.className = "status" + (slot ? " is-open" : "");
    state.hidden = false;
    const dt = document.querySelector(`.hours dt[data-days*="${day}"]`);
    if (dt) { dt.classList.add("today"); dt.nextElementSibling?.classList.add("today"); }
  }
})();
