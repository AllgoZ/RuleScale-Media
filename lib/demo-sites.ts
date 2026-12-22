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

/** The page around a demo: a bar with the label and the Website / Wireframe switch. */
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

  const tab = (href: string, label: string, active: boolean) =>
    `<a href="${href}"${active ? ' aria-current="page"' : ""}>${label}</a>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="${DEMO_ROBOTS}">
<title>${safeName}: concept by RuleScale Media</title>
<link rel="icon" href="/logo.png">
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%}
body{display:flex;flex-direction:column;background:#f3f2f2;font:600 14px/1.3 Archivo,system-ui,sans-serif}
header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 16px;padding:6px 12px;background:#201e1d;color:#fff}
a{color:inherit;text-decoration:none}
a:focus-visible{outline:2px solid #ec3013;outline-offset:2px}
.brand{display:flex;align-items:center;gap:8px;min-height:44px}
nav{display:flex;gap:4px}
nav a{display:flex;align-items:center;min-height:44px;padding:0 16px;border-radius:999px}
nav a[aria-current]{background:#d1260b}
main{flex:1;min-height:0;overflow:auto}
iframe{display:block;width:100%;height:100%;border:0;background:#fff}
img{display:block;max-width:100%;height:auto;margin:0 auto}
</style>
</head>
<body>
<header>
<a class="brand" href="/"><img src="/logo.png" alt="" width="28" height="28">Concept by RuleScale Media</a>
${wireframeUrl ? `<nav aria-label="Demo view">${tab(base, "Website", !showWireframe)}${tab(`${base}?view=wireframe`, "Wireframe", showWireframe)}</nav>` : ""}
</header>
<main>
${
  showWireframe
    ? `<img src="${escapeHtml(wireframeUrl)}" alt="Wireframe of the proposed ${safeName} website">`
    : `<iframe src="${base}/site" sandbox="${DEMO_SANDBOX}" title="Proposed website for ${safeName}"></iframe>`
}
</main>
</body>
</html>`;
}
