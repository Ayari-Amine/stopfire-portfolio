#!/usr/bin/env node
// Renders the back of the 3D business card (src/card-back.html, details from site.config.json)
// to public/assets/card-back-{hd,700,1040,1400}.webp. Needs Playwright + Python Pillow.
// Usage: node tools/render-card-back.mjs
import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { chromium } = createRequire(import.meta.url)("playwright");
const cfg = JSON.parse(readFileSync(join(root, "site.config.json"), "utf8"));
const a = cfg.address;
const vars = {
  email: cfg.email, phoneDisplay: cfg.phoneDisplay, mobileDisplay: cfg.mobileDisplay,
  websiteHostWww: new URL(cfg.website).host,
  cardPerson: cfg.card?.person || cfg.company, cardRole: cfg.card?.role || "",
  cardAddress1: `${a.street.replace(/^(\d+) Lot/, "$1 lot")},`, cardAddress2: `${a.postcode} ${a.city}, ${a.country}`,
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const tmp = join(root, "src/.card-back.rendered.html"), png = join(root, "src/.card-back.png");
writeFileSync(tmp, readFileSync(join(root, "src/card-back.html"), "utf8").replace(/\{\{(\w+)\}\}/g, (_, k) => esc(vars[k] ?? "")));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2100, height: 1400 }, deviceScaleFactor: 1 });
await page.goto("file://" + tmp, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
await page.locator("#back").screenshot({ path: png });
await browser.close();

execFileSync("python3", ["-c", `
from PIL import Image
im = Image.open(r"${png}").convert("RGB")
im.save(r"${join(root, "public/assets/card-back-hd.webp")}", "WEBP", quality=92, method=6)
for w in (700, 1040, 1400):
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(r"${join(root, "public/assets")}/card-back-%d.webp" % w, "WEBP", quality=90, method=6)
`]);
rmSync(tmp); rmSync(png);
console.log("Rendered card-back-{hd,700,1040,1400}.webp");
