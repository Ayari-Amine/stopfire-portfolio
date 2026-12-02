# STOP FIRE — NFC digital business card

A one-page "digital business card" opened by our NFC cards. People who scan the card see our contact buttons (call, WhatsApp, e-mail, website, maps, socials) and can save STOP FIRE to their phone's contacts in one tap (`stopfire.vcf`, including the logo as the contact photo).

Plain static HTML/CSS/JS with no framework and no build step on the server. The whole page is about 100 KB.

## Structure

```
public/                 ← the website (this folder is what gets deployed)
  index.html            ← generated, do not edit by hand
  stopfire.vcf          ← generated contact card ("Enregistrer le contact")
  _headers              ← Cloudflare headers (vCard MIME type, caching)
  assets/               ← style.css, app.js, logo, icons, social preview
  assets/card-*.webp    ← the 3D card faces: front from the print PDF (tools/card-from-pdf.py),
                          back re-rendered with larger type (src/card-back.html + tools/render-card-back.mjs)
  assets/hero/          ← Protéger / Prévenir / Contrôler banner images (from our posters)
  assets/clients/       ← client logos (from our "Ils nous font confiance" poster)
site.config.json        ← contact data: phones, links, address, clients…
src/i18n.json           ← all page texts in French (/) and English (/en/)
src/template.html       ← page template
tools/build.mjs         ← builds index.html + stopfire.vcf from the config
tools/make-images.py    ← regenerates favicon / contact photo / og image from logo.png
```

## Change a phone number, link, etc.

1. Edit `site.config.json` (an empty `""` hides a button; `"#todo"` shows it with a "bientôt disponible" message).
   Texts (French + English) live in `src/i18n.json`.
2. Run `node tools/build.mjs`.
3. Commit & push. Cloudflare redeploys automatically.

## Deploy on Cloudflare

The repo contains `wrangler.jsonc`, which tells Cloudflare to serve the `public/` folder as-is (no build step).

1. Cloudflare dashboard → **Workers & Pages** → **Create application** → **Import a repository** → pick `stopfire-portfolio`.
2. Project name: `stopfire-portfolio` (must match `name` in `wrangler.jsonc`). Build command: *(empty)*. Deploy command: `npx wrangler deploy` (default).
3. Deploy, then in the project: **Settings → Domains & Routes → Add → Custom domain** → `card.stop-fire.tn`.
4. Write `https://card.stop-fire.tn` on the NFC cards (any NFC writer app, record type "URL").

Manual deploy (from the project folder, after `git pull`): `npx wrangler deploy` (first time: `npx wrangler login`).
The domain `card.stop-fire.tn` is declared in `wrangler.jsonc`. If the final domain is not `card.stop-fire.tn`, update `siteUrl` in `site.config.json` and rebuild (used for link previews).

## Preview locally

```
cd public && python3 -m http.server 8080   # then open http://localhost:8080
```
