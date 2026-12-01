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

/* ---------- icons (24×24) ---------- */
const I = {
  phone: `<svg viewBox="0 0 24 24" fill="#fff"><path d="M6.6 10.8a15.5 15.5 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.12.37 2.33.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>`,
  mobile: `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><rect x="6.5" y="2" width="11" height="20" rx="2.6"/><path d="M10.5 18.2h3"/></svg>`,
  whatsapp: `<svg viewBox="0 0 24 24" fill="#fff"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.42.25-.69.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35m-5.42 7.4h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.81 11.81 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9a11.82 11.82 0 0 0-3.48-8.41z"/></svg>`,
  email: `<svg viewBox="0 0 24 24" fill="none" stroke="#e21d17" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="m3.5 7 8.5 6 8.5-6"/></svg>`,
  website: `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/></svg>`,
  maps: `<svg viewBox="0 0 24 24"><path d="M12 22.5s7.5-6.6 7.5-12.8a7.5 7.5 0 1 0-15 0c0 6.2 7.5 12.8 7.5 12.8z" fill="#e21d17"/><circle cx="12" cy="9.8" r="2.8" fill="#fff"/></svg>`,
  linkedin: `<svg viewBox="0 0 24 24" fill="#fff"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45z"/></svg>`,
  facebook: `<svg viewBox="0 0 24 24" fill="#fff"><path d="M15.12 5.32H17V2.14A26.1 26.1 0 0 0 14.26 2c-2.72 0-4.58 1.66-4.58 4.7v2.62H6.61v3.56h3.07V22h3.68v-9.12h3.06l.46-3.56h-3.52V7.05c0-1.03.28-1.73 1.76-1.73z"/></svg>`,
  instagram: `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5.5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.2" fill="#fff" stroke="none"/></svg>`,
  tiktok: `<svg viewBox="0 0 24 24" fill="#fff"><path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.59 2.59 0 0 1 0-5.18c.27 0 .53.04.77.12V9.68a5.7 5.7 0 0 0-.77-.05A5.73 5.73 0 1 0 15.6 15.4V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.3 4.3 0 0 1-3.3-1.48z"/></svg>`,
  youtube: `<svg viewBox="0 0 24 24" fill="#fff"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>`,
};

/* ---------- tiles ---------- */
const wa = has(cfg.whatsapp) ? `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(cfg.whatsappMessage || "")}` : "";
const tilesDef = [
  ["phone", "Appeler", has(cfg.phone) ? `tel:${cfg.phone}` : ""],
  ["whatsapp", "WhatsApp", wa],
  ["email", "E-mail", has(cfg.email) ? `mailto:${cfg.email}` : ""],
  ["mobile", "Mobile", has(cfg.mobile) ? `tel:${cfg.mobile}` : ""],
  ["website", "Site web", cfg.website],
  ["maps", "Itinéraire", cfg.mapsUrl],
  ["linkedin", "LinkedIn", cfg.linkedin],
  ["facebook", "Facebook", cfg.facebook],
  ["instagram", "Instagram", cfg.instagram],
  ["tiktok", "TikTok", cfg.tiktok],
  ["youtube", "YouTube", cfg.youtube],
].filter(([, , href]) => has(href));

const external = (href) => /^https?:/.test(href);
const tiles = tilesDef.map(([key, label, href], i) => {
  const todo = isTodo(href);
  const attrs = todo ? `href="#" aria-disabled="true"` : `href="${esc(href)}"${external(href) ? ' target="_blank" rel="noopener"' : ""}`;
  return `<a class="tile t-${key}${todo ? " is-todo" : ""}" ${attrs} style="--i:${i}"><span class="tile__icon">${I[key]}</span><span>${label}</span></a>`;
}).join("\n    ");

/* ---------- other blocks ---------- */
const services = cfg.services.map(([t, s], i) => `<li style="--i:${i}"><b>${esc(t)}</b><small>${esc(s)}</small></li>`).join("\n      ");
const dayMap = { "Lundi – Vendredi": "1,2,3,4,5", "Samedi": "6", "Dimanche": "0" };
const hours = cfg.hoursRows.map(([d, h]) => `<dt data-days="${dayMap[d] ?? ""}">${esc(d)}</dt><dd>${esc(h)}</dd>`).join("\n      ");
const clients = cfg.clients.map((c) => `<span>${esc(c)}</span>`).join("");
const countryLine = cfg.countries.join(" · ");
const a = cfg.address;
const addressLine = `${a.street}, ${a.postcode} ${a.city}, ${a.country}`;
const websiteHost = has(cfg.website) ? new URL(cfg.website).host.replace(/^www\./, "") : "";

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
  ...cfg, city: `${a.city}, ${a.country}`, tiles, services, hours, clients, countryLine, addressLine, websiteHost, jsonld,
  year: String(new Date().getFullYear()), version: Date.now().toString(36),
  clientConfig: JSON.stringify({ hours: cfg.hours }),
};
const raw = new Set(["tiles", "services", "hours", "clients", "jsonld", "clientConfig"]);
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

console.log(`Built public/index.html (${tilesDef.length} buttons) and public/stopfire.vcf`);
