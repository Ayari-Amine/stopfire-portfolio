#!/usr/bin/env node
// Build the static card: site.config.json + src/template.html -> public/index.html + public/stopfire.vcf
// Usage: node tools/build.mjs     (no dependencies)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cfg = JSON.parse(readFileSync(join(root, "site.config.json"), "utf8"));
const tpl = readFileSync(join(root, "src/template.html"), "utf8");
const i18n = JSON.parse(readFileSync(join(root, "src/i18n.json"), "utf8"));

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const has = (v) => typeof v === "string" && v.trim() !== "";
const isTodo = (v) => v === "#todo";

/* ---------- one icon family (Lucide-style, 24×24, 1.75 stroke) ---------- */
const svg = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const PHONE = "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z";
const I = {
  phone: svg(`<path d="${PHONE}"/>`),
  mobile: svg('<rect x="5" y="2" width="14" height="20" rx="2.5"/><path d="M12 18h.01"/>'),
  whatsapp: svg(`<path d="M3.5 20.5 4.8 16A8.5 8.5 0 1 1 8 19.2z"/><path d="${PHONE}" transform="translate(7.6 7.4) scale(.38)" vector-effect="non-scaling-stroke" stroke-width="1.5"/>`),
  email: svg('<rect x="2" y="4" width="20" height="16" rx="2.5"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>'),
  maps: svg('<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>'),
  website: svg('<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"/>'),
  share: svg('<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4M12 2v13"/>'),
  userPlus: svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>'),
  chev: '<svg class="i chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
  arrow: svg('<path d="M7 17 17 7M7 7h10v10"/>'),
  clock: svg('<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'),
  rotate: svg('<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>'),
  nfc: svg('<path d="M6 8.32a7.43 7.43 0 0 1 0 7.36M9.46 6.21a11.76 11.76 0 0 1 0 11.58M12.91 4.1a15.91 15.91 0 0 1 .01 15.8M16.37 2a20.16 20.16 0 0 1 0 20"/>'),
  linkedin: svg('<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>'),
  facebook: svg('<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>'),
  instagram: svg('<rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37zM17.5 6.5h.01"/>'),
  tiktok: svg('<path d="M9 12a4 4 0 1 0 4 4V2a5 5 0 0 0 5 5"/>'),
  youtube: svg('<path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3z"/>'),
};

/* ---------- custom STOP FIRE duotone icons (red + soft orange) ---------- */
const PHONE_F = "M21.2 16.6v2.9a2 2 0 0 1-2.2 2A19.6 19.6 0 0 1 2.5 5 2 2 0 0 1 4.5 2.8h2.9a2 2 0 0 1 2 1.7c.13.95.36 1.88.69 2.77a2 2 0 0 1-.45 2.1L8.4 10.6a16 16 0 0 0 5 5l1.23-1.23a2 2 0 0 1 2.1-.45c.89.33 1.82.56 2.77.69a2 2 0 0 1 1.7 2z";
const duoSvg = (d) => `<svg class="duo" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const D = {
  phone: duoSvg(`<path class="d1" d="${PHONE_F}"/><path class="s2" d="M15 3.2a6 6 0 0 1 5.8 5.8M15 6.4a3 3 0 0 1 2.6 2.6"/>`),
  mobile: duoSvg('<rect class="d2" x="6" y="1.8" width="12" height="20.4" rx="3"/><rect class="w" x="7.9" y="4.4" width="8.2" height="13.2" rx="1.2" opacity=".7"/><rect class="s1" x="6" y="1.8" width="12" height="20.4" rx="3" style="stroke-width:1.8"/><circle class="d1" cx="12" cy="19.6" r="1"/>'),
  email: duoSvg('<rect class="d2" x="2" y="4.5" width="20" height="15" rx="3"/><path class="d1" d="M2.6 6.6 12 13.2l9.4-6.6A3 3 0 0 0 19 4.5H5a3 3 0 0 0-2.4 2.1z"/>'),
  clock: duoSvg('<circle class="d2" cx="12" cy="12" r="10"/><circle class="w" cx="12" cy="12" r="7.2" opacity=".55"/><path class="s1" d="M12 6.5V12l3.6 2.2" style="stroke-width:2.2"/>'),
  share: duoSvg('<path class="d2" d="M4 13v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6z"/><path class="s1" d="M12 15V3.5M7.5 8 12 3.5 16.5 8" style="stroke-width:2.2"/>'),
};

/* ---------- real brand icons, in their own colours ---------- */
let uid = 0;
const WA_GLYPH = "M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.42.25-.69.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35m-5.42 7.4h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.81 11.81 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9a11.82 11.82 0 0 0-3.48-8.41z";
const B = {
  whatsapp: () => `<svg class="ib" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#25D366"/><path fill="#fff" transform="translate(4.6 4.6) scale(.62)" d="${WA_GLYPH}"/></svg>`,
  maps: () => {
    const id = `gm${uid++}`;
    return `<svg class="ib" viewBox="0 0 24 24" aria-hidden="true"><defs><clipPath id="${id}"><path d="M12 1c-4.4 0-8 3.5-8 7.85C8 14.6 12 23 12 23s8-8.4 8-14.15C20 4.5 16.4 1 12 1z"/></clipPath></defs><g clip-path="url(#${id})"><rect width="24" height="24" fill="#34A853"/><path fill="#FBBC04" d="M0 10.5 12 8.6 24 12v3L0 21z"/><path fill="#4285F4" d="M0 0h9.2L12 8.6 0 10.5z"/><path fill="#EA4335" d="M9.2 0H24v12L12 8.6z"/></g><circle cx="12" cy="8.85" r="2.9" fill="#fff"/></svg>`;
  },
  linkedin: () => `<svg class="ib" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="4" fill="#0A66C2"/><path fill="#fff" d="M7.1 9.6H4.4V19h2.7zM5.75 5a1.55 1.55 0 1 0 0 3.1 1.55 1.55 0 0 0 0-3.1zM19.6 13.8c0-2.6-.55-4.4-3.5-4.4-1.4 0-2.35.77-2.74 1.5h-.04V9.6h-2.6V19h2.7v-4.65c0-1.23.23-2.42 1.75-2.42 1.5 0 1.52 1.4 1.52 2.5V19h2.7z"/></svg>`,
  facebook: () => `<svg class="ib" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1877F2"/><path fill="#fff" d="M16.67 15.47 17.2 12h-3.33V9.75c0-.95.47-1.88 1.96-1.88h1.51V4.92s-1.37-.23-2.68-.23c-2.74 0-4.53 1.66-4.53 4.66V12H7.08v3.47h3.05V24h3.75v-8.53z"/></svg>`,
  instagram: () => {
    const id = `ig${uid++}`;
    return `<svg class="ib" viewBox="0 0 24 24" aria-hidden="true"><defs><radialGradient id="${id}" cx="30%" cy="107%" r="150%"><stop offset="0" stop-color="#fdf497"/><stop offset=".05" stop-color="#fdf497"/><stop offset=".45" stop-color="#fd5949"/><stop offset=".6" stop-color="#d6249f"/><stop offset=".9" stop-color="#285AEB"/></radialGradient></defs><rect width="24" height="24" rx="6" fill="url(#${id})"/><rect x="5" y="5" width="14" height="14" rx="4" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12" r="3.3" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="16.3" cy="7.7" r="1" fill="#fff"/></svg>`;
  },
};
const icon = (k) => (B[k] ? B[k]() : D[k] || I[k]);

const a = cfg.address;
const addressLine = `${a.street}, ${a.postcode} ${a.city}`;
const websiteHost = has(cfg.website) ? new URL(cfg.website).host.replace(/^www\./, "") : "";
const ext = (href) => (/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : "");
const link = (href) => (isTodo(href) ? 'href="#" data-todo' : `href="${esc(href)}"${ext(href)}`);
const DAY_CODES = ["1,2,3,4,5", "6", "0"];       // order of hoursRows
const socialDef = [["linkedin", "LinkedIn"], ["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"], ["youtube", "YouTube"]].filter(([k]) => has(cfg[k]));

/* language switch globe (duotone) */
const GLOBE = duoSvg('<circle class="d2" cx="12" cy="12" r="10"/><path class="s1" d="M2.5 12h19M12 2.2c2.6 2.7 3.9 6 3.9 9.8s-1.3 7.1-3.9 9.8c-2.6-2.7-3.9-6-3.9-9.8S9.4 4.9 12 2.2z" style="stroke-width:1.6"/>');

/* logos and jsonld are the same in both languages */
const logos = cfg.clients.map(([name, file, h]) =>
  `<li tabindex="0"><img class="mono" src="/assets/clients-mono/${file}.webp" alt="${esc(name)}" style="height:${h}px" loading="lazy" decoding="async"><img class="color" src="/assets/clients/${file}.webp" alt="" aria-hidden="true" style="height:${h}px" loading="lazy" decoding="async"></li>`).join("\n      ");
const sameAs = [cfg.website, cfg.linkedin, cfg.facebook, cfg.instagram, cfg.tiktok, cfg.youtube].filter((u) => has(u) && !isTodo(u));

/* ---------- vCard 3.0 (best iOS + Android compatibility) ---------- */
const v = (s) => String(s).replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\;").replace(/\n/g, "\\n");
const fold = (line) => { const out = []; let s = line; while (s.length > 75) { out.push(s.slice(0, 75)); s = " " + s.slice(75); } out.push(s); return out.join("\r\n"); };
const photo = join(root, "public/assets/contact-photo.jpg");
const vcard = (t) => {
  const L = ["BEGIN:VCARD", "VERSION:3.0", `N:;${v(cfg.company)};;;`, `FN:${v(cfg.company)}`, `ORG:${v(cfg.company)}`, `TITLE:${v(t.jobTitle)}`, "X-ABShowAs:COMPANY"];
  if (has(cfg.mobile)) L.push(`TEL;TYPE=CELL,VOICE,pref:${cfg.mobile}`);
  if (has(cfg.phone)) L.push(`TEL;TYPE=WORK,VOICE:${cfg.phone}`);
  if (has(cfg.whatsapp) && `+${cfg.whatsapp}` !== cfg.mobile) L.push(`item9.TEL:+${cfg.whatsapp}`, "item9.X-ABLabel:WhatsApp");
  if (has(cfg.email)) L.push(`EMAIL;TYPE=INTERNET,WORK,pref:${cfg.email}`);
  if (has(cfg.website)) L.push(`URL;TYPE=WORK:${cfg.website}`);
  let n = 1;
  for (const [key, label] of socialDef) if (!isTodo(cfg[key])) { L.push(`item${n}.URL:${cfg[key]}`, `item${n}.X-ABLabel:${label}`); n++; }
  if (has(cfg.whatsapp)) { L.push(`item${n}.URL:https://wa.me/${cfg.whatsapp}`, `item${n}.X-ABLabel:WhatsApp`); n++; }
  L.push(`ADR;TYPE=WORK:;;${v(a.street)};${v(a.city)};;${v(a.postcode)};${v(t.country)}`);
  L.push(`NOTE:${v(`${t.jobTitle} — ${t.services.map((s) => s[0]).join(", ")}. ${t.notePrefix} : ${t.hoursRows.map((r) => r.join(" ")).join(" / ")}.`)}`);
  if (existsSync(photo)) L.push(`PHOTO;ENCODING=b;TYPE=JPEG:${readFileSync(photo).toString("base64")}`);
  L.push(`REV:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "")}`, "END:VCARD");
  return L.map(fold).join("\r\n") + "\r\n";
};

/* content fingerprints: a changed image gets a new URL, so phones never show a cached old version */
const fp = (...files) => createHash("sha1").update(files.map((f) => readFileSync(join(root, "public", f))).reduce((a, b) => Buffer.concat([a, b]))).digest("hex").slice(0, 10);
const cardFrontV = fp("assets/card-front-hd.webp", "assets/card-front-700.webp", "assets/card-front-1040.webp", "assets/card-front-1400.webp");
const cardBackV = fp("assets/card-back-hd.webp", "assets/card-back-700.webp", "assets/card-back-1040.webp", "assets/card-back-1400.webp");

/* ---------- one page per language ---------- */
const version = Date.now().toString(36);
const raw = new Set(["quick", "rows", "socials", "services", "hours", "logos", "jsonld", "clientConfig", "hreflang",
  "iconNfc", "iconUserPlus", "iconClock", "iconArrow", "iconShare", "iconRotate", "iconGlobe"]);

for (const t of Object.values(i18n)) {
  const wa = has(cfg.whatsapp) ? `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(t.whatsappMessage)}` : "";

  const quick = [
    ["phone", t.call, has(cfg.mobile) ? `tel:${cfg.mobile}` : has(cfg.phone) ? `tel:${cfg.phone}` : ""],   // main number
    ["whatsapp", "WhatsApp", wa],
    ["maps", t.directions, cfg.mapsUrl],
  ].filter(([, , h]) => has(h))
    .map(([k, label, h]) => `<a ${link(h)}>${icon(k)}<span>${esc(label)}</span></a>`)
    .concat(`<button type="button" data-share>${D.share}<span>${esc(t.share)}</span></button>`)
    .join("\n      ");

  const rowsDef = [
    ["mobile", t.mobile, cfg.mobileDisplay, has(cfg.mobile) ? `tel:${cfg.mobile}` : ""],          // main number
    ["phone", t.phoneFixed, cfg.phoneDisplay, has(cfg.phone) ? `tel:${cfg.phone}` : ""],         // secondary
    ["email", t.email, cfg.email, has(cfg.email) ? `mailto:${cfg.email}` : ""],
    ["maps", t.address, addressLine, cfg.mapsUrl],
  ].filter(([, , val, h]) => has(val) && has(h));
  const rows = rowsDef.map(([k, label, val, h]) =>
    `<li><a ${link(h)}><span class="row__ic">${icon(k)}</span><span class="row__tx"><small>${esc(label)}</small><b>${esc(val)}</b></span>${I.chev}</a></li>`
  ).join("\n      ");

  const socials = socialDef.length
    ? `<div class="socials" style="--n:${socialDef.length}">${socialDef.map(([k, label]) => `<a ${link(cfg[k])} aria-label="${label}">${icon(k)}<span>${label}</span></a>`).join("")}</div>`
    : "";
  const services = t.services.map(([n, s]) => `<li><b>${esc(n)}</b><small>${esc(s)}</small></li>`).join("\n      ");
  const hours = t.hoursRows.map(([d, h], i) => `<dt data-days="${DAY_CODES[i] ?? ""}">${esc(d)}</dt><dd>${esc(h)}</dd>`).join("\n        ");
  const countryLine = `${t.presentIn} ${t.countries.join(", ").replace(/, ([^,]*)$/, ` ${t.and} $1`)}.`;
  const pageUrl = `${cfg.siteUrl}${t.path}`;
  const hreflang = Object.values(i18n).map((o) => `<link rel="alternate" hreflang="${o.lang}" href="${cfg.siteUrl}${o.path}">`).join("\n") +
    `\n<link rel="alternate" hreflang="x-default" href="${cfg.siteUrl}/">`;
  const jsonld = JSON.stringify({
    "@context": "https://schema.org", "@type": "LocalBusiness", inLanguage: t.lang,
    name: cfg.company, slogan: t.tagline, description: t.jobTitle, url: pageUrl,
    image: `${cfg.siteUrl}/assets/contact-photo.jpg`, logo: `${cfg.siteUrl}/assets/logo.png`,
    telephone: cfg.phone, email: cfg.email, foundingDate: cfg.since,
    address: { "@type": "PostalAddress", streetAddress: a.street, addressLocality: a.city, postalCode: a.postcode, addressCountry: "TN" },
    sameAs,
  }).replace(/</g, "\\u003c");

  const vars = {
    ...cfg, ...Object.fromEntries(Object.entries(t).filter(([, x]) => typeof x === "string").map(([k, x]) => [`t_${k}`, x])),
    tagline: t.tagline, jobTitle: t.jobTitle, city: `${a.city}, ${t.country}`,
    quick, rows, socials, services, hours, logos, countryLine, websiteHost, websiteLabel: websiteHost, jsonld, hreflang, pageUrl,
    iconNfc: I.nfc, iconUserPlus: I.userPlus, iconClock: D.clock, iconArrow: I.arrow, iconShare: D.share, iconRotate: I.rotate, iconGlobe: GLOBE,
    year: String(new Date().getFullYear()), version,
    cardFrontV, cardBackV,
    clientConfig: JSON.stringify({ lang: t.lang, hours: cfg.hours, card: { front: `/assets/card-front-hd.webp?v=${cardFrontV}`, back: `/assets/card-back-hd.webp?v=${cardBackV}` }, t: { openUntil: t.openUntil, closed: t.closed, toastSave: t.toastSave, toastCopied: t.toastCopied, toastSoon: t.toastSoon, shareText: t.shareText } }).replace(/</g, "\\u003c"),
  };
  const html = tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => {
    if (!(k in vars)) throw new Error(`Unknown placeholder {{${k}}}`);
    return raw.has(k) ? vars[k] : esc(vars[k]);
  });
  const dir = join(root, "public", t.path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html);
  writeFileSync(join(root, "public", t.vcf), vcard(t));
  console.log(`Built ${t.path}index.html + ${t.vcf} (${rowsDef.length} contact rows, ${socialDef.length} socials, ${cfg.clients.length} logos)`);
}
