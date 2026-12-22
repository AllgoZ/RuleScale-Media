import { WHATSAPP_ICON_PATH, WHATSAPP_URL } from "@/lib/contact";

/** Helpers for the demo sites served at /demo-sites/<slug>. */

export const DEMO_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** The server fetches the stored HTML, so only our own file host is accepted. */
export function isCloudinaryUrl(value: string) {
  return value.startsWith("https://res.cloudinary.com/");
}

/** Keeps demos out of search results. */
export const DEMO_ROBOTS = "noindex, nofollow, noarchive";

/** Applied to the uploaded HTML. Without `allow-same-origin` its scripts run in an isolated
 * origin and cannot use an admin's session; without `allow-forms` nothing can be submitted. */
export const DEMO_SANDBOX = "allow-scripts allow-popups allow-popups-to-escape-sandbox";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

/** The page around a demo. The demo fills the screen; the only additions are a small
 * Website / Wireframe toggle at the top edge, a loading screen and a WhatsApp button. */
export function renderDemoShell({
  name,
  slug,
  wireframeUrl,
  view,
}: {
  name: string;
  slug: string;
  wireframeUrl: string | null;
  view: "website" | "wireframe";
}) {
  const safeName = escapeHtml(name);
  const base = `/demo-sites/${slug}`;
  const showWireframe = view === "wireframe" && wireframeUrl !== null;
  const whatsappUrl = `${WHATSAPP_URL}?text=${encodeURIComponent(
    `Hi RuleScale Media, I saw the website concept for ${name}.`
  )}`;

  const tab = (href: string, label: string, active: boolean) =>
    `<a href="${href}"${active ? ' aria-current="page"' : ""}>${label}</a>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="${DEMO_ROBOTS}">
<title>${safeName}: concept by RuleScale Media</title>
<link rel="icon" href="/logo.png">
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;overflow:hidden}
body{background:#fff;color:#201e1d;font:600 12px/1 Archivo,system-ui,sans-serif}
a{color:inherit;text-decoration:none}
a:focus-visible{outline:2px solid #ec3013;outline-offset:2px}
main{position:fixed;inset:0;overflow:auto}
iframe{display:block;width:100%;height:100%;border:0}
main>img{display:block;max-width:100%;height:auto;margin:0 auto}
nav{position:fixed;z-index:3;top:0;left:50%;transform:translateX(-50%);display:flex;gap:2px;padding:2px 4px 4px;border-radius:0 0 16px 16px;background:rgba(32,30,29,.85);color:#fff}
nav a{display:flex;align-items:center;height:26px;padding:0 10px;border-radius:999px}
nav a[aria-current]{background:#d1260b}
/* Phones: one small switch to the other view, beside a demo's menu button. */
@media (max-width:600px){nav{top:22px;left:auto;right:66px;transform:none;padding:0;border-radius:999px}nav a{height:30px;padding:0 10px}nav a[aria-current]{display:none}}
.loader{position:fixed;inset:0;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;background:#fff;font-size:14px;text-align:center;animation:give-up 0s linear 20s forwards}
.loader::before{content:"";width:36px;height:36px;border:3px solid #eae8e6;border-top-color:#201e1d;border-radius:50%;animation:spin .8s linear infinite}
.ready .loader{opacity:0;visibility:hidden;transition:opacity .3s,visibility .3s}
.wa{position:fixed;z-index:3;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:50%;background:#25d366;color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.25)}
/* Lifted on small screens so it clears a demo's own bottom action bar. */
@media (max-width:900px){.wa{bottom:calc(84px + env(safe-area-inset-bottom))}}
@keyframes spin{to{transform:rotate(1turn)}}
@keyframes give-up{to{opacity:0;visibility:hidden}}
@media (prefers-reduced-motion:reduce){.loader::before{animation:none}}
</style>
</head>
<body>
${wireframeUrl ? `<nav aria-label="Demo view">${tab(base, "Website", !showWireframe)}${tab(`${base}?view=wireframe`, "Wireframe", showWireframe)}</nav>` : ""}
<main>
${
  showWireframe
    ? `<img src="${escapeHtml(wireframeUrl)}" alt="Wireframe of the proposed ${safeName} website">`
    : `<div class="loader" role="status">Loading ${safeName}</div>
<iframe src="${base}/site" sandbox="${DEMO_SANDBOX}" title="Proposed website for ${safeName}" onload="document.body.classList.add('ready')"></iframe>`
}
</main>
<a class="wa" href="${escapeHtml(whatsappUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Message RuleScale Media on WhatsApp"><svg viewBox="0 0 32 32" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="${WHATSAPP_ICON_PATH}"/></svg></a>
</body>
</html>`;
}
