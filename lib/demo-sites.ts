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

/** The page around a demo. The demo fills the screen; the only additions are a loading
 * screen and small controls: RuleScale home link, Website / Wireframe toggle and WhatsApp. On phones
 * the controls collapse into a single RuleScale button. */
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

  const whatsapp = (className: string, size: number) =>
    `<a class="${className}" href="${escapeHtml(whatsappUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Message RuleScale Media on WhatsApp"><svg viewBox="0 0 32 32" width="${size}" height="${size}" fill="currentColor" aria-hidden="true"><path d="${WHATSAPP_ICON_PATH}"/></svg></a>`;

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
nav{position:fixed;z-index:4;top:0;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:2px;padding:2px 4px 4px;border-radius:0 0 16px 16px;background:rgba(32,30,29,.9);color:#fff;white-space:nowrap}
.menu{display:flex;align-items:center;gap:2px}
.toggle,.scrim,nav .wa-item,nav .home svg{display:none}
.toggle:focus-visible{outline:2px solid #ec3013;outline-offset:2px}
.scrim{position:fixed;inset:0;z-index:3}
nav a{display:flex;align-items:center;justify-content:center;height:26px;padding:0 10px;border-radius:999px}
nav a[aria-current]{background:#d1260b}
nav .home{width:28px;padding:0}
nav .home img{width:18px;height:18px;border-radius:4px}
nav .rule{width:1px;height:14px;margin:0 4px;background:rgba(255,255,255,.24)}
.loader{position:fixed;inset:0;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;background:#fff;font-size:14px;text-align:center;animation:give-up 0s linear 20s forwards}
.loader::before{content:"";width:36px;height:36px;border:3px solid #eae8e6;border-top-color:#201e1d;border-radius:50%;animation:spin .8s linear infinite}
.ready .loader{opacity:0;visibility:hidden;transition:opacity .3s,visibility .3s}
.wa{position:fixed;z-index:3;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:50%;background:#25d366;color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.25)}
/* Phones and tablets: everything collapses into one RuleScale button, opened on tap. */
@media (max-width:900px){
.wa{display:none}
nav{top:auto;left:auto;right:12px;bottom:calc(78px + env(safe-area-inset-bottom));transform:none;padding:0;gap:8px;background:none}
nav .menu{display:none;padding:4px;border-radius:999px;background:rgba(32,30,29,.94);box-shadow:0 4px 14px rgba(0,0,0,.25)}
nav.open .menu{display:flex}
nav a{height:36px;padding:0 11px}
nav .rule{display:none}
nav .home{width:36px;padding:0}
nav .home img{display:none}
nav .home svg{display:block}
nav .wa-item{display:flex;width:36px;padding:0;background:#25d366}
nav .toggle{display:block;position:relative;width:44px;height:44px;padding:0;border:0;border-radius:50%;overflow:hidden;background:none;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer;opacity:.85}
nav.open .toggle{opacity:1}
nav .toggle img{display:block;width:100%;height:100%;transform:scale(1.08)}
nav.open~.scrim{display:block}
main>img{padding-bottom:136px}
}
@keyframes spin{to{transform:rotate(1turn)}}
@keyframes give-up{to{opacity:0;visibility:hidden}}
@media (prefers-reduced-motion:reduce){.loader::before{animation:none}}
</style>
</head>
<body>
<nav aria-label="Demo controls"><div class="menu" id="demo-menu"><a class="home" href="/" aria-label="Go to rulescale.in" title="rulescale.in"><img src="/logo.png" alt="" width="22" height="22"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/></svg></a>${
  wireframeUrl
    ? `<span class="rule" aria-hidden="true"></span>${tab(base, "Website", !showWireframe)}${tab(`${base}?view=wireframe`, "Wireframe", showWireframe)}`
    : ""
}${whatsapp("wa-item", 20)}</div><button class="toggle" type="button" aria-label="RuleScale menu" aria-expanded="false" aria-controls="demo-menu"><img src="/logo.png" alt="" width="44" height="44"></button></nav>
<div class="scrim" aria-hidden="true"></div>
<main>
${
  showWireframe
    ? `<img src="${escapeHtml(wireframeUrl)}" alt="Wireframe of the proposed ${safeName} website">`
    : `<div class="loader" role="status">Loading ${safeName}</div>
<iframe src="${base}/site" sandbox="${DEMO_SANDBOX}" title="Proposed website for ${safeName}" onload="document.body.classList.add('ready')"></iframe>`
}
</main>
${whatsapp("wa", 26)}
<script>
(function(){
var nav=document.querySelector("nav"),button=nav.querySelector(".toggle");
function set(open){nav.classList.toggle("open",open);button.setAttribute("aria-expanded",String(open))}
button.addEventListener("click",function(){set(!nav.classList.contains("open"))});
document.querySelector(".scrim").addEventListener("click",function(){set(false)});
nav.querySelector(".menu").addEventListener("click",function(){set(false)});
document.addEventListener("keydown",function(e){if(e.key==="Escape")set(false)});
})();
</script>
</body>
</html>`;
}
