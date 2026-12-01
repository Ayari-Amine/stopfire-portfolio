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

/* ---------- icons (24×24, monochrome, currentColor) ---------- */
const S = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const F = (d) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`;
const I = {
  phone: S('<path d="M21 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 1.1 4.2 2 2 0 0 1 3.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L7 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>'),
  mobile: S('<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>'),
  whatsapp: F("M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.42.25-.69.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35m-5.42 7.4h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.81 11.81 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9a11.82 11.82 0 0 0-3.48-8.41z"),
  email: S('<rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/>'),
  website: S('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.7 5.5 3.7 9s-1.2 6.5-3.7 9c-2.5-2.5-3.7-5.5-3.7-9S9.5 5.5 12 3z"/>'),
  maps: S('<path d="M12 21.5s7-6.2 7-11.8a7 7 0 1 0-14 0c0 5.6 7 11.8 7 11.8z"/><circle cx="12" cy="9.7" r="2.5"/>'),
  chev: S('<path d="m9 6 6 6-6 6"/>'),
  linkedin: F("M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45z"),
  facebook: F("M15.12 5.32H17V2.14A26.1 26.1 0 0 0 14.26 2c-2.72 0-4.58 1.66-4.58 4.7v2.62H6.61v3.56h3.07V22h3.68v-9.12h3.06l.46-3.56h-3.52V7.05c0-1.03.28-1.73 1.76-1.73z"),
  instagram: S('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".6" fill="currentColor"/>'),
  tiktok: F("M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.59 2.59 0 0 1 0-5.18c.27 0 .53.04.77.12V9.68a5.7 5.7 0 0 0-.77-.05A5.73 5.73 0 1 0 15.6 15.4V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.3 4.3 0 0 1-3.3-1.48z"),
  youtube: F("M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"),
};

const a = cfg.address;
const addressLine = `${a.street}, ${a.postcode} ${a.city}`;
const wa = has(cfg.whatsapp) ? `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(cfg.whatsappMessage || "")}` : "";
const websiteHost = has(cfg.website) ? new URL(cfg.website).host.replace(/^www\./, "") : "";
const ext = (href) => (/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : "");
const link = (href) => (isTodo(href) ? 'href="#" data-todo' : `href="${esc(href)}"${ext(href)}`);

/* service icons */
const SV = {
  detect: S('<circle cx="12" cy="13" r="7"/><circle cx="12" cy="13" r="2"/><path d="M5.5 6.5A9 9 0 0 1 12 4a9 9 0 0 1 6.5 2.5"/>'),
  sprinkler: S('<path d="M8 3h8M12 3v5M7 8h10l-2 3H9z"/><path d="M8 15v1M12 15v3M16 15v1M10 20v1M14 20v1"/>'),
  smoke: S('<path d="M4 9h11a3 3 0 1 0-3-3"/><path d="M3 13h15a3 3 0 1 1-3 3"/><path d="M5 17h6"/>'),
  extinguisher: S('<path d="M9 9h6v11a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 9 20z"/><path d="M12 9V6M10 6h4M14 6l4-2M12 6c-3 0-5 1-6 3"/>'),
  atex: S('<path d="M12 3.5 2.8 19.5h18.4z"/><path d="M12 10v4M12 17h.01"/>'),
  thermo: S('<path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M12 9v7"/>'),
};

/* quick actions (4) */
const quick = [
  ["phone", "Appeler", has(cfg.phone) ? `tel:${cfg.phone}` : ""],
  ["whatsapp", "WhatsApp", wa],
  ["email", "E-mail", has(cfg.email) ? `mailto:${cfg.email}` : ""],
  ["maps", "Itinéraire", cfg.mapsUrl],
].filter(([, , h]) => has(h))
  .map(([k, label, h]) => `<a ${link(h)}><span class="ico c-${k}">${I[k]}</span><span>${label}</span></a>`).join("\n      ");

/* detail rows */
const rowsDef = [
  ["phone", "Téléphone", cfg.phoneDisplay, has(cfg.phone) ? `tel:${cfg.phone}` : ""],
  ["mobile", "Mobile · WhatsApp", cfg.mobileDisplay, has(cfg.mobile) ? `tel:${cfg.mobile}` : ""],
  ["email", "E-mail", cfg.email, has(cfg.email) ? `mailto:${cfg.email}` : ""],
  ["website", "Site officiel", websiteHost, cfg.website],
  ["maps", "Adresse", addressLine, cfg.mapsUrl],
].filter(([, , v, h]) => has(v) && has(h));
const rows = rowsDef.map(([k, label, val, h]) =>
  `<li><a ${link(h)}><span class="ico c-${k}">${I[k]}</span><span class="tx"><small>${esc(label)}</small><b>${esc(val)}</b></span>${I.chev.replace("<svg", '<svg class="chev"')}</a></li>`
).join("\n      ");

/* socials */
const socialDef = [["linkedin", "LinkedIn"], ["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"], ["youtube", "YouTube"]]
  .filter(([k]) => has(cfg[k]));
const socials = socialDef.length
  ? `<div class="socials">${socialDef.map(([k, label]) => `<a class="s-${k}" ${link(cfg[k])} aria-label="${label}">${I[k]}<span>${label}</span></a>`).join("")}</div>`
  : "";

const services = cfg.services.map(([t, s, ic]) =>
  `<li><span class="ico">${SV[ic] || SV.detect}</span><b>${esc(t)}</b><span class="tag">${esc(s)}</span></li>`).join("\n      ");
const dayMap = { "Lundi – Vendredi": "1,2,3,4,5", "Samedi": "6", "Dimanche": "0" };
const hours = cfg.hoursRows.map(([d, h]) => `<dt data-days="${dayMap[d] ?? ""}">${esc(d)}</dt><dd>${esc(h)}</dd>`).join("\n      ");

/* client logos: two rows, each duplicated in the template for a seamless loop */
const tall = new Set(["ge", "steg", "delice", "novotel", "radisson"]);
const logo = ([name, file]) => `<span><img class="${tall.has(file) ? "tall" : ""}" src="/assets/clients/${file}.webp" alt="${esc(name)}" loading="lazy" decoding="async"></span>`;
const half = Math.ceil(cfg.clients.length / 2);
const logosA = cfg.clients.slice(0, half).map(logo).join("");
const logosB = cfg.clients.slice(half).map(logo).join("");
const countryLine = `Présents en ${cfg.countries.join(" · ")}`;

/* hero slides + claims */
const slideImages = cfg.slides.map((s, k) =>
  `<img ${k < 1 ? `src="${s.image}"` : `data-src="${s.image}"`} alt="" style="object-position:${s.pos}"${k === 0 ? ' fetchpriority="high"' : ""}>`).join("\n      ");
const slideBars = cfg.slides.map(() => "<span><i></i></span>").join("");
const claims = cfg.slides.map((s) => `<p><b>${esc(s.word)}.</b><span>${esc(s.line)} <em>${esc(s.accent)}</em></span></p>`).join("\n      ");
const firstSlide = cfg.slides[0].image;

const phoneIc = I.phone;
const footPhones = [[cfg.phone, cfg.phoneDisplay], [cfg.mobile, cfg.mobileDisplay]].filter(([p]) => has(p))
  .map(([p, d]) => `<a href="tel:${p}">${phoneIc}${esc(d)}</a>`).join("");
const websiteLabel = has(cfg.website) ? new URL(cfg.website).host : "";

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
  ...cfg, city: `${a.city}, ${a.country}`, quick, rows, socials, services, hours, logosA, logosB, countryLine, websiteHost, websiteLabel, jsonld,
  slideImages, slideBars, claims, firstSlide, footPhones,
  year: String(new Date().getFullYear()), version: Date.now().toString(36),
  clientConfig: JSON.stringify({ hours: cfg.hours }),
};
const raw = new Set(["quick", "rows", "socials", "services", "hours", "logosA", "logosB", "slideImages", "slideBars", "claims", "footPhones", "jsonld", "clientConfig"]);
const html = tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => {
  if (!(k in vars)) throw new Error(`Unknown placeholder {{${k}}}`);
  return raw.has(k) ? vars[k] : esc(vars[k]);
});
writeFileSync(join(root, "public/index.html"), html);

/* ---------- vCard 3.0 (best iOS + Android compatibility) ---------- */
const v = (s) => String(s).replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\n/g, "\\n");
const fold = (line) => { // RFC 6350: lines ≤ 75 octets, continuation starts with a space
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

console.log(`Built public/index.html (${rowsDef.length} contact rows, ${socialDef.length} socials) and public/stopfire.vcf`);
