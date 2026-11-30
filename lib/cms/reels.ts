import { unstable_cache } from "next/cache";
import { cache } from "react";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { reelSources } from "@/lib/reels";
import { getPayloadClient } from "./payload-client";

export type ReelData = {
  id: number;
  title: string;
  brand: string;
  views: number | null;
  videoUrl: string;
  previewUrl: string;
  fullUrl: string;
  posterUrl: string | null;
};

async function fetchReels(): Promise<ReelData[]> {
  const payload = await getPayloadClient();
  const result = await payload.find({
    collection: "reels",
    where: { visible: { equals: true } },
    depth: 0,
    limit: 30,
    sort: "sortOrder",
  });
  return result.docs.map((doc) => ({
    id: doc.id,
    title: doc.title,
    brand: doc.brand,
    views: doc.views ?? null,
    videoUrl: doc.videoUrl,
    ...reelSources(doc.videoUrl, doc.coverSecond ?? 0),
  }));
}

const getCachedReels = unstable_cache(fetchReels, [CACHE_TAGS.reels], {
  tags: [CACHE_TAGS.reels],
});

export const getReels = cache(async (): Promise<ReelData[]> => {
  try {
    return await getCachedReels();
  } catch (error) {
    console.error("[cms] Failed to load reels from Payload", error);
    return [];
  }
});
