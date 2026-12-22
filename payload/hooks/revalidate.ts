import { revalidateTag } from "next/cache";

export function revalidateTagSafely(tag: string) {
  try {
    revalidateTag(tag, "max");
  } catch (error) {
    console.error(`[payload] Failed to revalidate cache tag "${tag}"`, error);
  }
}

/** Like `revalidateTagSafely`, but the next request waits for fresh data instead of being served
 * the stale copy once. */
export function expireTagSafely(tag: string) {
  try {
    revalidateTag(tag, { expire: 0 });
  } catch (error) {
    console.error(`[payload] Failed to expire cache tag "${tag}"`, error);
  }
}
