import { getDemoSite } from "@/lib/cms/demo-sites";
import { DEMO_ROBOTS, renderDemoShell } from "@/lib/demo-sites";

/** A route handler rather than a page, so the demo carries none of the site's header, footer
 * or analytics. */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const demo = await getDemoSite(slug);
  if (!demo) {
    return new Response("Demo not found.", { status: 404, headers: { "X-Robots-Tag": DEMO_ROBOTS } });
  }

  const view = new URL(request.url).searchParams.get("view") === "wireframe" ? "wireframe" : "website";

  return new Response(renderDemoShell({ ...demo, slug, view }), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": DEMO_ROBOTS,
    },
  });
}
