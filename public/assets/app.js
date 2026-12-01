/* STOP FIRE — card interactions (no dependencies) */
(() => {
  "use strict";
  const cfg = window.SF || {};
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  /* ---------- Hero slideshow, synced with the claim (Protéger / Prévenir / Contrôler) ---------- */
  const imgs = $$(".hero__slides img"), claims = $$("#claim p"), bars = $$(".hero__bars span");
  const DUR = 4500;
  let i = 0, timer = null;
  const show = (n) => {
    imgs.forEach((im, k) => im.classList.toggle("on", k === n));
    claims.forEach((c, k) => { c.classList.toggle("out", k === i && k !== n); c.classList.toggle("on", k === n); });
    bars.forEach((b, k) => { b.classList.remove("on", "done"); void b.offsetWidth; if (k < n) b.classList.add("done"); if (k === n) b.classList.add("on"); });
    i = n;
    // lazy-load the next image just in time
    const nx = imgs[(n + 1) % imgs.length]; if (nx && nx.dataset.src) { nx.src = nx.dataset.src; delete nx.dataset.src; }
  };
  const next = () => show((i + 1) % imgs.length);
  const play = () => { if (!reduce && imgs.length > 1) { clearInterval(timer); timer = setInterval(next, DUR); } };
  const pause = () => clearInterval(timer);
  if (imgs.length) {
    document.documentElement.style.setProperty("--dur", DUR + "ms");
    show(0); play();
    // tap the hero: left third = previous, otherwise next
    $("#hero").addEventListener("click", (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      show(e.clientX - r.left < r.width / 3 ? (i - 1 + imgs.length) % imgs.length : (i + 1) % imgs.length); play();
    });
    document.addEventListener("visibilitychange", () => (document.hidden ? pause() : play()));
  }

  /* ---------- Toast ---------- */
  const toast = $("#toast"); let tt;
  const say = (m) => { toast.textContent = m; toast.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove("show"), 2400); };

  $("#save")?.addEventListener("click", () => { if (navigator.vibrate) navigator.vibrate(10); say("Ouverture de la fiche contact…"); });

  $("#share")?.addEventListener("click", async () => {
    const data = { title: "STOP FIRE", text: "STOP FIRE — Protection & prévention incendie", url: location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(location.href); say("Lien copié"); }
    } catch (_) { /* cancelled */ }
  });

  $$("[data-todo]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); say("Lien bientôt disponible"); }));

  /* ---------- Open / closed (Tunis time) ---------- */
  const state = $("#openState");
  if (state && cfg.hours) {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Tunis", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t)?.value;
    const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    const now = (+get("hour") % 24) * 60 + +get("minute");
    const m = (s) => { const [h, mm] = s.split(":").map(Number); return h * 60 + mm; };
    const slot = cfg.hours.find((h) => h.days.includes(day) && now >= m(h.open) && now < m(h.close));
    state.textContent = slot ? `Ouvert · jusqu’à ${slot.close}` : "Fermé actuellement";
    state.className = "status " + (slot ? "is-open" : "is-closed");
    state.hidden = false;
    const dt = document.querySelector(`.hours dt[data-days*="${day}"]`);
    if (dt) { dt.classList.add("today"); dt.nextElementSibling?.classList.add("today"); }
  }

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
  $$(".rv").forEach((el) => io.observe(el));
})();
