/* STOP FIRE — card interactions (no dependencies) */
(() => {
  "use strict";
  const cfg = window.SF || {};
  const T = cfg.t || {};

  /* ---------- Language: remember the visitor's choice; first visit follows the phone's language ---------- */
  try {
    const KEY = "sf-lang", saved = localStorage.getItem(KEY);
    document.querySelectorAll("a.lang").forEach((a) => a.addEventListener("click", () => { try { localStorage.setItem(KEY, a.dataset.lang); } catch (_) {} }));
    const langs = (navigator.languages || [navigator.language || ""]).join(",");
    if (!saved && cfg.lang === "fr" && /^en/i.test(navigator.language || "") && !/(^|,)(fr|ar)/i.test(langs)) {
      localStorage.setItem(KEY, "en"); location.replace("/en/" + location.search);
    } else if (saved && saved !== cfg.lang) {
      location.replace((saved === "en" ? "/en/" : "/") + location.search);
    }
  } catch (_) { /* storage blocked: stay on this page */ }
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  /* ---------- 3D business card ----------
     Drag sideways to spin it (with momentum), tap to flip it over.
     It settles on the front or the back, then sways gently when left alone.
     Mouse can also tilt it up/down; phones add a little gyroscope tilt. */
  const card = $("#bcard"), stage = $("#stage"), shadow = $("#cardShadow"), hint = $("#hint");
  if (card && stage) {
    // Real WebGL model when available (crisp at any angle); the CSS card is the fallback
    let gl3d = null;
    const cv = document.createElement("canvas");
    cv.className = "card3d"; cv.setAttribute("aria-hidden", "true");
    if (window.SFCard3D) {
      ($("#bbox") || stage).appendChild(cv);
      window.SFCard3D(cv, (cfg.card && cfg.card.front) || "/assets/card-front-hd.webp", (cfg.card && cfg.card.back) || "/assets/card-back-hd.webp").then((r) => {
        if (!r) { cv.remove(); return; }
        gl3d = r; stage.classList.add("is-3d");
        let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => gl3d.resize(), 120); });
      }).catch(() => cv.remove());
    }
    let ry = 0, rx = 0, vy = 0, target = 0, dragging = false, inertia = false;
    let lastX = 0, lastY = 0, lastT = 0, moved = 0, touched = performance.now() - 4000, t0 = performance.now();
    let gx = 0, gy = 0;                                    // gyroscope offsets
    const nearestFace = (a) => Math.round(a / 180) * 180;
    const hideHint = () => hint && hint.classList.add("gone");

    stage.addEventListener("pointerdown", (e) => {
      dragging = true; inertia = false; moved = 0; vy = 0;
      lastX = e.clientX; lastY = e.clientY; lastT = performance.now(); touched = lastT;
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const now = performance.now(), dx = e.clientX - lastX, dy = e.clientY - lastY, dt = Math.max(now - lastT, 1);
      ry += dx * 0.55;
      if (e.pointerType === "mouse") rx = Math.max(-35, Math.min(35, rx - dy * 0.4));
      vy = vy * 0.6 + (dx * 0.55 / dt) * 16 * 0.4;          // deg per frame, smoothed
      moved += Math.abs(dx) + Math.abs(dy);
      lastX = e.clientX; lastY = e.clientY; lastT = now; touched = now;
      if (moved > 8) hideHint();
    });
    const release = () => {
      if (!dragging) return;
      dragging = false; touched = performance.now();
      if (moved < 8) { target = nearestFace(ry) + 180; inertia = false; hideHint(); flipEnableGyro(); }
      else if (Math.abs(vy) > 1.2) inertia = true;
      else target = nearestFace(ry);
    };
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointercancel", release);

    // mouse hover tilt (desktop) when not dragging
    let hx = 0, hy = 0;
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || dragging) return;
      const r = card.getBoundingClientRect();
      hx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / r.width));
      hy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / r.height));
    }, { passive: true });

    // gyroscope (Android: immediate, iOS: after the first tap)
    const onTilt = (e) => { if (e.beta == null) return; gx = Math.max(-1, Math.min(1, (e.gamma || 0) / 30)); gy = Math.max(-1, Math.min(1, ((e.beta || 50) - 50) / 30)); };
    let gyroOn = false;
    const flipEnableGyro = () => {
      if (gyroOn || !window.DeviceOrientationEvent) return;
      if (typeof DeviceOrientationEvent.requestPermission === "function")
        DeviceOrientationEvent.requestPermission().then((r) => { if (r === "granted") { gyroOn = true; addEventListener("deviceorientation", onTilt); } }).catch(() => {});
      else { gyroOn = true; addEventListener("deviceorientation", onTilt); }
    };
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== "function") flipEnableGyro();

    let running = true;
    const frame = (now) => {
      if (!running) return;
      if (!dragging) {
        if (inertia) {
          ry += vy; vy *= 0.955;
          if (Math.abs(vy) < 0.9) { inertia = false; target = nearestFace(ry + vy * 12); }
        } else {
          ry += (target - ry) * 0.075;                       // spring to the resting face
        }
        rx += (0 - rx) * 0.06;
      }
      // ambient life: gentle sway when idle + hover/gyro tilt
      const idle = reduce ? 0 : Math.min(1, Math.max(0, (now - touched - 2500) / 1500));
      const t = (now - t0) / 1000;
      const swayY = idle * Math.sin(t * 0.6) * 9, swayX = idle * Math.cos(t * 0.45) * 4;
      const ex = rx - (hy * 8) - gy * 9 + swayX;
      const ey = ry + (hx * 10) + gx * 12 + swayY;
      const rad = (ey * Math.PI) / 180;
      if (gl3d) { gl3d.render(-ex, ey); if (shadow) shadow.style.setProperty("--sw", (0.35 + 0.65 * Math.abs(Math.cos(rad))).toFixed(3)); requestAnimationFrame(frame); return; }
      card.style.setProperty("--rx", `${ex.toFixed(2)}deg`);
      card.style.setProperty("--ry", `${ey.toFixed(2)}deg`);
      card.style.setProperty("--gx", `${(50 + Math.sin(rad) * 45).toFixed(1)}%`);
      card.style.setProperty("--gy", `${(35 - ex * 2).toFixed(1)}%`);
      card.style.setProperty("--sheen", `${(45 + Math.sin(rad) * 40).toFixed(1)}%`);
      if (shadow) shadow.style.setProperty("--sw", (0.35 + 0.65 * Math.abs(Math.cos(rad))).toFixed(3));
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    new IntersectionObserver(([e]) => { running = e.isIntersecting; if (running) requestAnimationFrame(frame); }).observe(card);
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
  $$('a[href$=".vcf"]').forEach((a) => a.addEventListener("click", () => { if (navigator.vibrate) navigator.vibrate(10); say(T.toastSave); }));
  const share = async () => {
    const data = { title: "STOP FIRE", text: T.shareText, url: location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(location.href); say(T.toastCopied); }
    } catch (_) { /* cancelled */ }
  };
  $$("[data-share], #share2").forEach((b) => b.addEventListener("click", share));
  $$("[data-todo]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); say(T.toastSoon); }));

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
    state.textContent = slot ? `${T.openUntil} ${slot.close}` : T.closed;
    state.className = "status" + (slot ? " is-open" : "");
    state.hidden = false;
    const dt = document.querySelector(`.hours dt[data-days*="${day}"]`);
    if (dt) { dt.classList.add("today"); dt.nextElementSibling?.classList.add("today"); }
  }

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .1 });
  $$(".rv").forEach((el) => io.observe(el));
})();
