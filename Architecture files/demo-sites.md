# Demo sites (`/demo-sites/<slug>`)

Redesign concepts shown to prospective clients. Added 2026-12-22.

## Using it
Admin → **Demo Sites** → Business name, Link name, website HTML file, optional wireframe image → Save.
The link is `https://www.rulescale.in/demo-sites/<slug>`. Untick **Published** to take it offline.

The HTML must be one self-contained file (up to 10 MB), with images as `https://` links. Relative
asset paths do not work.

## How it works
- Collection `demo-sites` (`payload/collections/demo-sites.ts`), migration `add_demo_sites`.
- Files go straight from the browser to Cloudinary (`/api/demo-sites/sign`), so the serverless
  request limit does not apply. The database holds only their URLs.
- `app/(frontend)/demo-sites/[slug]/route.ts` returns a full-screen frame with a small Website / Wireframe toggle,
  a loading screen and RuleScale's WhatsApp button;
  `.../site/route.ts` streams the uploaded HTML. Both are route handlers: no site layout, no GTM.

## Protections (keep them)
- The HTML is served with a CSP `sandbox` **without** `allow-same-origin` (so it cannot use an admin's
  session) and **without** `allow-forms`. As a result, cookies and `localStorage` are unavailable to
  demo scripts.
- `noindex` on every response, and not in the sitemap. Links are not password protected.

## Caution
The migration also sets the `site_settings.contact_email` column default to the current Gmail address
(drift from an earlier change). Because `next build` / `next start` run pending migrations against
whatever `DATABASE_URL` points at, a local production build before deployment applies this migration
to the shared database.

## Templates page
`/demo-sites` (menu: **Templates**) lists every published demo as a folder, so publishing a demo also
lists it publicly. The page and demos stay `noindex`.
