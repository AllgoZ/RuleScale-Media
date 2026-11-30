/**
 * Cloudinary delivery URLs for homepage reels. The same transformation strings are used to
 * pre-generate renditions (on save) and to request them, because Cloudinary only reuses a
 * derived file when the strings match exactly.
 */
const PREVIEW_SECONDS = 12;
const FULL = "c_limit,w_1280,h_1280,q_auto,vc_h264";
const preview = (start: number) =>
  `so_${start},du_${PREVIEW_SECONDS},c_fill,g_center,ar_9:16,w_540,q_auto,vc_h264,ac_none`;
const poster = (start: number) => `so_${start},c_fill,g_center,ar_9:16,w_720,q_auto`;

const CLOUDINARY_VIDEO =
  /^(https:\/\/res\.cloudinary\.com\/[^/]+\/video\/upload\/)(v\d+\/[^?#]+)\.[a-z0-9]+$/i;

/** Eager-transformation list and public id for an uploaded Cloudinary video, else null. */
export function reelRenditions(videoUrl: string, coverSecond: number) {
  const match = videoUrl.match(CLOUDINARY_VIDEO);
  if (!match) return null;
  return {
    publicId: match[2].replace(/^v\d+\//, ""),
    eager: [`${preview(coverSecond)}/mp4`, `${FULL}/mp4`, `${poster(coverSecond)}/jpg`],
  };
}

/** A non-Cloudinary URL (e.g. a pasted direct MP4) is used as-is, without a poster. */
export function reelSources(videoUrl: string, coverSecond: number) {
  const match = videoUrl.match(CLOUDINARY_VIDEO);
  if (!match) return { previewUrl: videoUrl, fullUrl: videoUrl, posterUrl: null };
  const [, base, asset] = match;
  return {
    previewUrl: `${base}${preview(coverSecond)}/${asset}.mp4`,
    fullUrl: `${base}${FULL}/${asset}.mp4`,
    posterUrl: `${base}${poster(coverSecond)}/${asset}.jpg`,
  };
}

/** 296400 -> "296K", 1250000 -> "1.3M". */
export function formatViews(views: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: views >= 10_000 && views < 1_000_000 ? 0 : 1,
  }).format(views);
}
