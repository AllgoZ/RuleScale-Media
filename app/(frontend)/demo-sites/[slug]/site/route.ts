import { getDemoSite } from "@/lib/cms/demo-sites";
import { DEMO_ROBOTS, DEMO_SANDBOX } from "@/lib/demo-sites";

/** The uploaded HTML itself. The sandbox header applies even when this URL is opened directly. */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const demo = await getDemoSite(slug);
  const headers = { "X-Robots-Tag": DEMO_ROBOTS };
  if (!demo) return new Response("Demo not found.", { status: 404, headers });

  const file = await fetch(demo.htmlUrl, { cache: "no-store" });
  if (!file.ok) {
    console.error(`[demo-sites] Could not load the HTML for "${slug}" (${file.status})`);
    return new Response("This demo could not be loaded.", { status: 502, headers });
  }

  // Streamed, so large files are not held in memory.
  return new Response(file.body, {
    headers: {
      ...headers,
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": `sandbox ${DEMO_SANDBOX}`,
      "Cache-Control": "private, no-store",
    },
  });
}
