/* STOP FIRE — card interactions (no dependencies) */
(() => {
  "use strict";
  const cfg = window.SF || {};
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  /* ---------- Tilting business card ----------
     Idle: slow sway. Pointer (desktop) or device tilt (phones) take over.
     Rotation capped at ~10° and smoothed, so it feels physical, not gimmicky. */
  const card = $("#bcard");
  if (card && !reduce) {
    const MAX = 10;
    let tx = 0, ty = 0, rx = 0, ry = 0, input = 0, t0 = performance.now(), running = true;
    const setTarget = (x, y) => { tx = Math.max(-1, Math.min(1, x)); ty = Math.max(-1, Math.min(1, y)); input = performance.now(); };

    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = card.getBoundingClientRect();
      setTarget((e.clientX - (r.left + r.width / 2)) / (r.width / 1.2), (e.clientY - (r.top + r.height / 2)) / (r.height * 1.4));
    }, { passive: true });

    const onTilt = (e) => {
      if (e.beta == null) return;
      // phone held upright ≈ beta 45–60°
      setTarget((e.gamma || 0) / 25, ((e.beta || 50) - 50) / 25);
    };
    const enableGyro = () => {
      const D = window.DeviceOrientationEvent;
      if (!D) return;
      if (typeof D.requestPermission === "function") {
        D.requestPermission().then((s) => { if (s === "granted") addEventListener("deviceorientation", onTilt); }).catch(() => {});
      } else addEventListener("deviceorientation", onTilt);
    };
    // Android: works straight away. iOS: needs a tap (on the card).
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== "function") enableGyro();
    card.addEventListener("click", () => { enableGyro(); flip(); });

    // little "flip" pulse on tap
    let kick = 0;
    const flip = () => { kick = 1; };

    const frame = (now) => {
      if (!running) return;
      const idle = now - input > 2500;
      const t = (now - t0) / 1000;
      const gx = idle ? Math.sin(t * 0.6) * 0.55 : tx;
      const gy = idle ? Math.cos(t * 0.45) * 0.35 : ty;
      rx += ((-gy * MAX) - rx) * 0.08;
      ry += ((gx * MAX) - ry) * 0.08;
      kick *= 0.92;
      card.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
      card.style.setProperty("--ry", `${(ry + Math.sin(kick * Math.PI) * 14).toFixed(2)}deg`);
      card.style.setProperty("--gx", `${(50 + ry * 4).toFixed(1)}%`);
      card.style.setProperty("--gy", `${(40 - rx * 4).toFixed(1)}%`);
      card.style.setProperty("--sheen", `${(45 + ry * 3.5).toFixed(1)}%`);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    const io = new IntersectionObserver(([e]) => { running = e.isIntersecting; if (running) requestAnimationFrame(frame); });
    io.observe(card);
  }

  /* ---------- Embers (few, slow, faint) ---------- */
  const cv = $("#embers");
  if (cv && !reduce) {
    const ctx = cv.getContext("2d");
    let W, H, on = true, last = 0;
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2), r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
    size();
    const R = (a, b) => a + Math.random() * (b - a);
    const mk = (init) => ({ x: R(0, W), y: init ? R(0, H) : H + 5, r: R(.6, 1.6), v: R(10, 26), s: R(0, 6.3), l: 0, m: R(5, 11) });
    const ps = Array.from({ length: 26 }, () => mk(true));
    const tick = (t) => {
      if (!on) return;
      const dt = Math.min((t - last) / 1000 || .016, .05); last = t;
      ctx.clearRect(0, 0, W, H);
      for (const p of ps) {
        p.l += dt; p.s += dt * .8; p.y -= p.v * dt; p.x += Math.sin(p.s) * 6 * dt;
        const k = p.l / p.m; if (k >= 1) { Object.assign(p, mk(false)); continue; }
        const a = Math.sin(Math.PI * k) * .7;
        ctx.beginPath(); ctx.fillStyle = `rgba(255,${120 + (p.r * 50) | 0},70,${a})`;
        ctx.shadowColor = "rgba(255,80,30,.9)"; ctx.shadowBlur = 8;
        ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) { last = performance.now(); requestAnimationFrame(tick); } }).observe(cv);
    let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(size, 150); });
  }

  /* ---------- Toast ---------- */
  const toast = $("#toast"); let tt;
  const say = (m) => { toast.textContent = m; toast.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove("show"), 2200); };

  /* ---------- Save / share ---------- */
  $$('a[href="/stopfire.vcf"]').forEach((a) => a.addEventListener("click", () => { if (navigator.vibrate) navigator.vibrate(10); say("Ouverture de la fiche contact…"); }));
  const share = async () => {
    const data = { title: "STOP FIRE", text: "STOP FIRE — Protection & prévention incendie", url: location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(location.href); say("Lien copié"); }
    } catch (_) { /* cancelled */ }
  };
  $$("[data-share], #share2").forEach((b) => b.addEventListener("click", share));
  $$("[data-todo]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); say("Lien bientôt disponible"); }));

  /* ---------- Sticky save bar ---------- */
  const save = $("#save"), dock = $("#dock");
  if (save && dock) {
    new IntersectionObserver(([e]) => {
      const show = !e.isIntersecting && e.boundingClientRect.top < 0;
      dock.classList.toggle("show", show);
      dock.setAttribute("aria-hidden", String(!show));
      dock.querySelectorAll("a,button").forEach((el) => (el.tabIndex = show ? 0 : -1));
    }).observe(save);
  }

  /* ---------- Open / closed (Tunis time) ---------- */
  const state = $("#openState");
  if (state && cfg.hours) {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Tunis", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t)?.value;
    const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    const now = (+get("hour") % 24) * 60 + +get("minute");
    const m = (s) => { const [h, mm] = s.split(":").map(Number); return h * 60 + mm; };
    const slot = cfg.hours.find((h) => h.days.includes(day) && now >= m(h.open) && now < m(h.close));
    state.textContent = slot ? `Ouvert · jusqu’à ${slot.close}` : "Fermé";
    state.className = "status" + (slot ? " is-open" : "");
    state.hidden = false;
    const dt = document.querySelector(`.hours dt[data-days*="${day}"]`);
    if (dt) { dt.classList.add("today"); dt.nextElementSibling?.classList.add("today"); }
  }

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .1 });
  $$(".rv").forEach((el) => io.observe(el));
})();
