/* STOP FIRE — card interactions (no dependencies) */
(() => {
  "use strict";
  const cfg = window.SF || {};
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s) => document.querySelector(s);

  /* ---------- Hero FX: rising embers + drifting extinguisher mist ---------- */
  const canvas = $("#fx");
  if (canvas && !reduce) {
    const ctx = canvas.getContext("2d");
    let W = 0, H = 0, dpr = 1, running = true, last = 0;
    const embers = [], mist = [];

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const rnd = (a, b) => a + Math.random() * (b - a);
    const ember = (init) => ({
      x: rnd(0, W), y: init ? rnd(H * 0.3, H) : H + 6,
      r: rnd(0.8, 2.6), vy: rnd(18, 46), vx: rnd(-8, 8),
      life: 0, max: rnd(3, 6.5), wob: rnd(0, 6.28), hue: rnd(8, 42)
    });
    const puff = (init) => ({
      x: init ? rnd(-40, W) : -60, y: rnd(10, H * 0.55),
      r: rnd(22, 54), vx: rnd(6, 16), a: rnd(0.25, 0.55), wob: rnd(0, 6.28)
    });

    resize();
    const N_EMBERS = W < 380 ? 34 : 46, N_MIST = 9;
    for (let i = 0; i < N_EMBERS; i++) embers.push(ember(true));
    for (let i = 0; i < N_MIST; i++) mist.push(puff(true));

    const frame = (t) => {
      if (!running) return;
      const dt = Math.min((t - last) / 1000 || 0.016, 0.05); last = t;
      ctx.clearRect(0, 0, W, H);

      // mist (soft white foam clouds)
      ctx.globalCompositeOperation = "source-over";
      for (const p of mist) {
        p.x += p.vx * dt; p.wob += dt * 0.6;
        const y = p.y + Math.sin(p.wob) * 4;
        if (p.x - p.r > W) Object.assign(p, puff(false));
        const g = ctx.createRadialGradient(p.x, y, 0, p.x, y, p.r);
        g.addColorStop(0, `rgba(255,255,255,${p.a})`);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, y, p.r, 0, 6.283); ctx.fill();
      }

      // embers (additive glow)
      ctx.globalCompositeOperation = "lighter";
      for (const e of embers) {
        e.life += dt; e.wob += dt * 3;
        e.y -= e.vy * dt; e.x += (e.vx + Math.sin(e.wob) * 10) * dt;
        const k = e.life / e.max;
        if (k >= 1 || e.y < -10) { Object.assign(e, ember(false)); continue; }
        const alpha = Math.sin(Math.PI * k) * 0.95;
        const R = e.r * (1 + (1 - k) * 0.6);
        const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, R * 4);
        g.addColorStop(0, `hsla(${e.hue + 20},100%,70%,${alpha})`);
        g.addColorStop(0.35, `hsla(${e.hue},100%,55%,${alpha * 0.55})`);
        g.addColorStop(1, `hsla(${e.hue},100%,50%,0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(e.x, e.y, R * 4, 0, 6.283); ctx.fill();
      }
      requestAnimationFrame(frame);
    };
    const start = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
    const stop = () => { running = false; };
    requestAnimationFrame(frame);

    // Only animate while visible -> saves battery
    new IntersectionObserver(([en]) => (en.isIntersecting ? start() : stop())).observe(canvas);
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
    let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(resize, 150); });

    // gentle parallax on the extinguishers (pointer + scroll)
    const exts = document.querySelectorAll(".ext");
    const par = (x, y) => exts.forEach((el, i) => {
      const d = (i + 1) * 4;
      el.style.translate = `${x * d}px ${y * d}px`;
    });
    addEventListener("pointermove", (e) => par(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5), { passive: true });
    addEventListener("scroll", () => par(0, Math.min(scrollY / 200, 1.5)), { passive: true });
  }

  /* ---------- Toast ---------- */
  const toast = $("#toast"); let tt;
  const say = (msg) => {
    toast.textContent = msg; toast.classList.add("show");
    clearTimeout(tt); tt = setTimeout(() => toast.classList.remove("show"), 2600);
  };

  /* ---------- "Extinguisher spray" burst ---------- */
  const burst = (el) => {
    if (reduce) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let i = 0; i < 18; i++) {
      const m = document.createElement("span");
      m.className = "mist";
      const s = 14 + Math.random() * 34;
      m.style.cssText = `width:${s}px;height:${s}px;left:${cx - s / 2}px;top:${cy - s / 2}px`;
      document.body.appendChild(m);
      const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 110;
      m.animate([
        { transform: "translate(0,0) scale(.3)", opacity: 1 },
        { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 30}px) scale(1.6)`, opacity: 0 }
      ], { duration: 900 + Math.random() * 500, easing: "cubic-bezier(.2,.8,.2,1)" }).onfinish = () => m.remove();
    }
  };

  /* ---------- Save contact ---------- */
  const save = $("#save");
  save && save.addEventListener("click", () => {
    burst(save);
    if (navigator.vibrate) navigator.vibrate(12);
    say("Ouverture de la fiche contact…");
  });

  /* ---------- Share ---------- */
  const share = $("#share");
  share && share.addEventListener("click", async () => {
    burst(share);
    const data = { title: "STOP FIRE", text: "STOP FIRE — Protection & prévention incendie", url: location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(location.href); say("Lien copié ✓"); }
    } catch (_) { /* user cancelled */ }
  });

  /* ---------- Not-yet-configured links ---------- */
  document.querySelectorAll(".tile.is-todo").forEach((t) =>
    t.addEventListener("click", (e) => { e.preventDefault(); say("Lien bientôt disponible"); }));

  /* ---------- Open / closed (Tunis time) ---------- */
  const state = $("#openState");
  if (state && cfg.hours) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Tunis", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t)?.value;
    const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    const mins = (+get("hour") % 24) * 60 + +get("minute");
    const toM = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
    const open = cfg.hours.some((h) => h.days.includes(day) && mins >= toM(h.open) && mins < toM(h.close));
    state.textContent = open ? "Ouvert maintenant" : "Fermé";
    state.className = "open-state " + (open ? "is-open" : "is-closed");
    state.hidden = false;
    const row = document.querySelector(`.hours [data-days*="${day}"]`);
    row && row.classList.add("today");
    row && row.nextElementSibling && row.nextElementSibling.classList.add("today");
  }

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
  }), { threshold: 0.15 });
  document.querySelectorAll(".reveal-on-scroll").forEach((el) => io.observe(el));
})();
