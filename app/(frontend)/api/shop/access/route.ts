import { NextResponse } from "next/server";
import { getPayloadClient } from "@/lib/cms/payload-client";
import { getRazorpayConfig } from "@/lib/razorpay";
import { isOwnJsonRequest, normalizeAccessId, normalizePhone } from "@/lib/shop";
import {
  clientIp,
  isLimited,
  newDeviceToken,
  readDeviceToken,
  recordAttempt,
  rememberDevice,
  setDeviceCookie,
} from "@/lib/shop-access";

const WINDOW = 15 * 60 * 1000;
const MAX_TRIES = 5;
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Opens a purchase on a new device with phone number and access ID. */
export async function POST(request: Request) {
  if (!isOwnJsonRequest(request)) return fail("Request not allowed.", 403);
  const config = getRazorpayConfig();
  if (!config) return fail("The shop is not available right now.", 503);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const phone = normalizePhone(typeof body?.phone === "string" ? body.phone : "");
  const accessId = normalizeAccessId(typeof body?.accessId === "string" ? body.accessId : "");
  if (!phone || !accessId) return fail("Enter your mobile number and the ID, like RS-7K4M-9QXD.", 400);

  try {
    const phoneKey = `access:phone:${phone}`;
    const ipKey = `access:ip:${clientIp(request)}`;
    // Counted before checking, so a burst of parallel guesses cannot slip under the limit.
    await recordAttempt([phoneKey, ipKey]);
    if ((await isLimited(phoneKey, MAX_TRIES + 1, WINDOW)) || (await isLimited(ipKey, MAX_TRIES + 1, WINDOW))) {
      return fail("Too many tries. Wait 15 minutes, or message us.", 429);
    }

    const payload = await getPayloadClient();
    const result = await payload.find({
      collection: "orders",
      where: {
        and: [
          { accessId: { equals: accessId } },
          { phone: { equals: phone } },
          { status: { equals: "paid" } },
          { mode: { equals: config.mode } },
        ],
      },
      depth: 0,
      limit: 1,
    });
    const order = result.docs[0];
    if (!order) return fail("That number and ID do not match a paid order.", 404);

    const token = (await readDeviceToken()) ?? newDeviceToken();
    await rememberDevice(order, token);
    const response = NextResponse.json({ ok: true });
    setDeviceCookie(response, token);
    return response;
  } catch (error) {
    console.error("[shop] Access check failed", error);
    return fail("Something went wrong. Please try again.", 500);
  }
}
