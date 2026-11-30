import { v2 as cloudinary } from "cloudinary";
import type { PayloadRequest } from "payload";
import { NextResponse } from "next/server";
import { getPayloadClient } from "@/lib/cms/payload-client";
import { getCloudinaryConfig } from "@/lib/env";

/** Signs one direct browser-to-Cloudinary video upload for a logged-in admin or editor. */
export async function POST(request: Request) {
  const payload = await getPayloadClient();

  let user;
  try {
    ({ user } = await payload.auth({
      req: request as unknown as PayloadRequest,
      headers: request.headers,
    }));
  } catch (error) {
    console.error("[reels-sign] Failed to verify session", error);
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!user || (user.role !== "admin" && user.role !== "editor")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const config = getCloudinaryConfig();
  if (!config) {
    return NextResponse.json({ error: "Cloudinary is not configured." }, { status: 400 });
  }

  const signed = {
    allowed_formats: "mp4,mov,webm",
    folder: "rulescale-reels",
    timestamp: String(Math.round(Date.now() / 1000)),
  };

  return NextResponse.json({
    uploadUrl: `https://api.cloudinary.com/v1_1/${config.cloudName}/video/upload`,
    fields: {
      ...signed,
      api_key: config.apiKey,
      signature: cloudinary.utils.api_sign_request(signed, config.apiSecret),
    },
  });
}
