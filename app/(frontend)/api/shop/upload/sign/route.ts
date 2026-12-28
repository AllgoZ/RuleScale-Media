import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import type { PayloadRequest } from "payload";
import { NextResponse } from "next/server";
import { getPayloadClient } from "@/lib/cms/payload-client";
import { getCloudinaryConfig } from "@/lib/env";
import { presignShopFile } from "@/lib/r2";
import { SHOP_FILE_PREFIX } from "@/lib/shop";

/** Signs one direct browser upload for a logged-in admin or editor: product photos go to
 * Cloudinary (public), paid files to the private R2 bucket. */
export async function POST(request: Request) {
  const payload = await getPayloadClient();

  let user;
  try {
    ({ user } = await payload.auth({
      req: request as unknown as PayloadRequest,
      headers: request.headers,
    }));
  } catch (error) {
    console.error("[shop-sign] Failed to verify session", error);
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!user || (user.role !== "admin" && user.role !== "editor")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { kind?: string; fileName?: string } | null;

  if (body?.kind === "file") {
    const safeName = (body.fileName ?? "").replace(/[^A-Za-z0-9._-]+/g, "-").slice(-100) || "file";
    const key = `${SHOP_FILE_PREFIX}${randomUUID()}/${safeName}`;
    const uploadUrl = presignShopFile("PUT", key, 60 * 60);
    if (!uploadUrl) {
      return NextResponse.json({ error: "Cloudflare R2 is not configured." }, { status: 400 });
    }
    return NextResponse.json({ uploadUrl, key });
  }

  const config = getCloudinaryConfig();
  if (!config) {
    return NextResponse.json({ error: "Cloudinary is not configured." }, { status: 400 });
  }
  const signed = {
    folder: "rulescale-shop",
    timestamp: String(Math.round(Date.now() / 1000)),
    allowed_formats: "jpg,jpeg,png,webp",
  };
  return NextResponse.json({
    uploadUrl: `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
    fields: {
      ...signed,
      api_key: config.apiKey,
      signature: cloudinary.utils.api_sign_request(signed, config.apiSecret),
    },
  });
}
