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
  .map(([k, label, h]) => `<a ${link(h)}>${I[k]}<span>${label}</span></a>`)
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
  `<li><a ${link(h)}><span class="row__ic">${I[k]}</span><span class="row__tx"><small>${esc(label)}</small><b>${esc(val)}</b></span>${I.chev}</a></li>`
).join("\n      ");

/* socials */
const socialDef = [["linkedin", "LinkedIn"], ["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"], ["youtube", "YouTube"]].filter(([k]) => has(cfg[k]));
const socials = socialDef.length
  ? `<div class="socials" style="--n:${socialDef.length}">${socialDef.map(([k, label]) => `<a ${link(cfg[k])} aria-label="${label}">${I[k]}<span>${label}</span></a>`).join("")}</div>`
  : "";

const services = cfg.services.map(([t, s]) => `<li><b>${esc(t)}</b><small>${esc(s)}</small></li>`).join("\n      ");
const dayMap = { "Lundi – Vendredi": "1,2,3,4,5", "Samedi": "6", "Dimanche": "0" };
const hours = cfg.hoursRows.map(([d, h]) => `<dt data-days="${dayMap[d] ?? ""}">${esc(d)}</dt><dd>${esc(h)}</dd>`).join("\n        ");

/* client logos — heights pre-computed for equal optical weight */
const logos = cfg.clients.map(([name, file, h]) =>
  `<li><img src="/assets/clients-mono/${file}.webp" alt="${esc(name)}" style="height:${h}px" loading="lazy" decoding="async"></li>`).join("\n      ");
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
