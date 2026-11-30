import { v2 as cloudinary } from "cloudinary";
import { getCloudinaryConfig } from "@/lib/env";
import { reelRenditions } from "@/lib/reels";

/**
 * Asks Cloudinary to build the preview, full and poster files now, so the first visitor
 * does not wait for them. Never blocks a save: failures are only logged.
 */
export async function prepareReelRenditions(videoUrl: string, coverSecond: number) {
  const config = getCloudinaryConfig();
  const renditions = reelRenditions(videoUrl, coverSecond);
  if (!config || !renditions) return;
  try {
    await cloudinary.uploader.explicit(renditions.publicId, {
      type: "upload",
      resource_type: "video",
      eager: renditions.eager,
      eager_async: true,
      cloud_name: config.cloudName,
      api_key: config.apiKey,
      api_secret: config.apiSecret,
    });
  } catch (error) {
    console.error("[reels] Could not pre-generate video renditions", error);
  }
}
