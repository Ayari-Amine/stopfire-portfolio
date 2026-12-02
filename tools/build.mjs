#!/usr/bin/env node
// Build the static card: site.config.json + src/template.html -> public/index.html + public/stopfire.vcf
// Usage: node tools/build.mjs     (no dependencies)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cfg = JSON.parse(readFileSync(join(root, "site.config.json"), "utf8"));
const tpl = readFileSync(join(root, "src/template.html"), "utf8");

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
const icon = (k) => (B[k] ? B[k]() : I[k]);

const a = cfg.address;
const addressLine = `${a.street}, ${a.postcode} ${a.city}`;
const wa = has(cfg.whatsapp) ? `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(cfg.whatsappMessage || "")}` : "";
const websiteHost = has(cfg.website) ? new URL(cfg.website).host.replace(/^www\./, "") : "";
const ext = (href) => (/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : "");
const link = (href) => (isTodo(href) ? 'href="#" data-todo' : `href="${esc(href)}"${ext(href)}`);

/* quick actions: call · WhatsApp · directions · share */
const quick = [
  ["phone", "Appeler", has(cfg.phone) ? `tel:${cfg.phone}` : ""],
  ["whatsapp", "WhatsApp", wa],
  ["maps", "Itinéraire", cfg.mapsUrl],
].filter(([, , h]) => has(h))
  .map(([k, label, h]) => `<a ${link(h)}>${icon(k)}<span>${label}</span></a>`)
  .concat(`<button type="button" data-share>${I.share}<span>Partager</span></button>`)
  .join("\n      ");

/* contact rows (information, not repeated elsewhere) */
const rowsDef = [
  ["phone", "Téléphone fixe", cfg.phoneDisplay, has(cfg.phone) ? `tel:${cfg.phone}` : ""],
  ["mobile", "Mobile · WhatsApp", cfg.mobileDisplay, has(cfg.mobile) ? `tel:${cfg.mobile}` : ""],
  ["email", "E-mail", cfg.email, has(cfg.email) ? `mailto:${cfg.email}` : ""],
  ["maps", "Adresse", addressLine, cfg.mapsUrl],
].filter(([, , v, h]) => has(v) && has(h));
const rows = rowsDef.map(([k, label, val, h]) =>
  `<li><a ${link(h)}><span class="row__ic">${k === "maps" ? icon(k) : I[k]}</span><span class="row__tx"><small>${esc(label)}</small><b>${esc(val)}</b></span>${I.chev}</a></li>`
).join("\n      ");

/* socials */
const socialDef = [["linkedin", "LinkedIn"], ["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"], ["youtube", "YouTube"]].filter(([k]) => has(cfg[k]));
const socials = socialDef.length
  ? `<div class="socials" style="--n:${socialDef.length}">${socialDef.map(([k, label]) => `<a ${link(cfg[k])} aria-label="${label}">${icon(k)}<span>${label}</span></a>`).join("")}</div>`
  : "";

const services = cfg.services.map(([t, s]) => `<li><b>${esc(t)}</b><small>${esc(s)}</small></li>`).join("\n      ");
const dayMap = { "Lundi – Vendredi": "1,2,3,4,5", "Samedi": "6", "Dimanche": "0" };
const hours = cfg.hoursRows.map(([d, h]) => `<dt data-days="${dayMap[d] ?? ""}">${esc(d)}</dt><dd>${esc(h)}</dd>`).join("\n        ");

/* client logos — heights pre-computed for equal optical weight */
const logos = cfg.clients.map(([name, file, h]) =>
  `<li tabindex="0"><img class="mono" src="/assets/clients-mono/${file}.webp" alt="${esc(name)}" style="height:${h}px" loading="lazy" decoding="async"><img class="color" src="/assets/clients/${file}.webp" alt="" aria-hidden="true" style="height:${h}px" loading="lazy" decoding="async"></li>`).join("\n      ");
const countryLine = `Présents en ${cfg.countries.join(", ").replace(/, ([^,]*)$/, " et $1")}.`;
const websiteLabel = websiteHost;

const sameAs = [cfg.website, cfg.linkedin, cfg.facebook, cfg.instagram, cfg.tiktok, cfg.youtube].filter((u) => has(u) && !isTodo(u));
const jsonld = JSON.stringify({
  "@context": "https://schema.org", "@type": "LocalBusiness",
  name: cfg.company, slogan: cfg.tagline, description: cfg.jobTitle, url: cfg.siteUrl,
  image: `${cfg.siteUrl}/assets/contact-photo.jpg`, logo: `${cfg.siteUrl}/assets/logo.png`,
  telephone: cfg.phone, email: cfg.email, foundingDate: cfg.since,
  address: { "@type": "PostalAddress", streetAddress: a.street, addressLocality: a.city, postalCode: a.postcode, addressCountry: "TN" },
  sameAs,
}).replace(/</g, "\\u003c");

const vars = {
  ...cfg, city: `${a.city}, ${a.country}`, cityShort: a.city,
  cardPerson: cfg.card?.person || cfg.company, cardRole: cfg.card?.role || "",
  cardAddress1: `${a.street},`, cardAddress2: `${a.postcode} ${a.city}, ${a.country}`,
  websiteHostWww: has(cfg.website) ? new URL(cfg.website).host : "", iconRotate: I.rotate,
  quick, rows, socials, services, hours, logos, countryLine, websiteHost, websiteLabel, jsonld,
  iconNfc: I.nfc, iconUserPlus: I.userPlus, iconClock: I.clock, iconArrow: I.arrow, iconShare: I.share,
  year: String(new Date().getFullYear()), version: Date.now().toString(36),
  clientConfig: JSON.stringify({ hours: cfg.hours }),
};
const raw = new Set(["quick", "rows", "socials", "services", "hours", "logos", "jsonld", "clientConfig", "iconNfc", "iconUserPlus", "iconClock", "iconArrow", "iconShare", "iconRotate"]);
const html = tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => {
  if (!(k in vars)) throw new Error(`Unknown placeholder {{${k}}}`);
  return raw.has(k) ? vars[k] : esc(vars[k]);
});
writeFileSync(join(root, "public/index.html"), html);

/* ---------- vCard 3.0 (best iOS + Android compatibility) ---------- */
const v = (s) => String(s).replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\n/g, "\\n");
const fold = (line) => { // lines ≤ 75 chars, continuation starts with a space
  const out = []; let s = line;
  while (s.length > 75) { out.push(s.slice(0, 75)); s = " " + s.slice(75); }
  out.push(s); return out.join("\r\n");
};
const L = [
  "BEGIN:VCARD", "VERSION:3.0",
  `N:;${v(cfg.company)};;;`, `FN:${v(cfg.company)}`, `ORG:${v(cfg.company)}`,
  `TITLE:${v(cfg.jobTitle)}`, "X-ABShowAs:COMPANY",
];
if (has(cfg.phone)) L.push(`TEL;TYPE=WORK,VOICE,pref:${cfg.phone}`);
if (has(cfg.mobile)) L.push(`TEL;TYPE=CELL,VOICE:${cfg.mobile}`);
if (has(cfg.whatsapp) && `+${cfg.whatsapp}` !== cfg.mobile) L.push(`item9.TEL:+${cfg.whatsapp}`, "item9.X-ABLabel:WhatsApp");
if (has(cfg.email)) L.push(`EMAIL;TYPE=INTERNET,WORK,pref:${cfg.email}`);
if (has(cfg.website)) L.push(`URL;TYPE=WORK:${cfg.website}`);
let n = 1;
for (const [key, label] of [["linkedin", "LinkedIn"], ["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"], ["youtube", "YouTube"]]) {
  if (has(cfg[key]) && !isTodo(cfg[key])) { L.push(`item${n}.URL:${cfg[key]}`, `item${n}.X-ABLabel:${label}`); n++; }
}
if (has(wa)) { L.push(`item${n}.URL:https://wa.me/${cfg.whatsapp}`, `item${n}.X-ABLabel:WhatsApp`); n++; }
L.push(`ADR;TYPE=WORK:;;${v(a.street)};${v(a.city)};;${v(a.postcode)};${v(a.country)}`);
L.push(`NOTE:${v(`${cfg.jobTitle} — ${cfg.services.map((s) => s[0]).join(", ")}. Horaires : ${cfg.hoursRows.map((r) => r.join(" ")).join(" / ")}.`)}`);
const photo = join(root, "public/assets/contact-photo.jpg");
if (existsSync(photo)) L.push(`PHOTO;ENCODING=b;TYPE=JPEG:${readFileSync(photo).toString("base64")}`);
L.push(`REV:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "")}`, "END:VCARD");
writeFileSync(join(root, "public/stopfire.vcf"), L.map(fold).join("\r\n") + "\r\n");

console.log(`Built public/index.html (${rowsDef.length} contact rows, ${socialDef.length} socials, ${cfg.clients.length} logos) and public/stopfire.vcf`);
