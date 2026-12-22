import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { DEMO_SLUG_PATTERN } from "@/lib/demo-sites";
import { getPayloadClient } from "./payload-client";

async function fetchDemoSite(slug: string) {
  const payload = await getPayloadClient();
  const result = await payload.find({
    collection: "demo-sites",
    where: { and: [{ slug: { equals: slug } }, { published: { equals: true } }] },
    depth: 0,
    limit: 1,
  });
  const doc = result.docs[0];
  if (!doc) return null;
  return { name: doc.name, htmlUrl: doc.htmlUrl, wireframeUrl: doc.wireframeUrl || null };
}

const getCachedDemoSite = unstable_cache(fetchDemoSite, [CACHE_TAGS.demoSites], {
  tags: [CACHE_TAGS.demoSites],
});

/** A published demo, or null. Database errors are thrown so they are not mistaken for a 404. */
export async function getDemoSite(slug: string) {
  return DEMO_SLUG_PATTERN.test(slug) ? getCachedDemoSite(slug) : null;
}
