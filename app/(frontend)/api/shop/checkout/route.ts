import { NextResponse } from "next/server";
import { getPayloadClient } from "@/lib/cms/payload-client";
import { createRazorpayOrder, getRazorpayConfig, sellingEnabled } from "@/lib/razorpay";
import { isOwnJsonRequest, normalizePhone } from "@/lib/shop";
import {
  clientIp,
  deviceEntry,
  isLimited,
  newAccessId,
  newDeviceToken,
  readDeviceToken,
  recordAttempt,
  setDeviceCookie,
} from "@/lib/shop-access";

const TEN_MINUTES = 10 * 60 * 1000;
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Creates the Razorpay order and our unpaid order. The price always comes from the database. */
export async function POST(request: Request) {
  if (!isOwnJsonRequest(request)) return fail("Request not allowed.", 403);
  const config = getRazorpayConfig();
  if (!config || !sellingEnabled()) return fail("Online payment is not available yet.", 503);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const slug = typeof body?.slug === "string" ? body.slug : "";
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 80) : "";
  const phone = normalizePhone(typeof body?.phone === "string" ? body.phone : "");
  if (name.length < 2) return fail("Enter your name.", 400);
  if (!phone) return fail("Enter a 10-digit mobile number.", 400);

  try {
    const phoneKey = `checkout:phone:${phone}`;
    const ipKey = `checkout:ip:${clientIp(request)}`;
    if ((await isLimited(phoneKey, 8, TEN_MINUTES)) || (await isLimited(ipKey, 30, TEN_MINUTES))) {
      return fail("Too many attempts. Try again in a few minutes.", 429);
    }

    const payload = await getPayloadClient();
    const result = await payload.find({
      collection: "products",
      where: { and: [{ slug: { equals: slug } }, { published: { equals: true } }] },
      depth: 0,
      limit: 1,
    });
    const product = result.docs[0];
    if (!product || !product.files?.length) return fail("This item is not on sale.", 404);

    await recordAttempt([phoneKey, ipKey]);

    const accessId = newAccessId();
    const razorpayOrder = await createRazorpayOrder(product.price * 100, accessId);
    // The cookie is set before paying, so the purchase is remembered even if the browser closes
    // during payment.
    const token = (await readDeviceToken()) ?? newDeviceToken();
    await payload.create({
      collection: "orders",
      data: {
        accessId,
        name,
        phone,
        product: product.id,
        productName: product.name,
        price: product.price,
        status: "pending",
        mode: config.mode,
        razorpayOrderId: razorpayOrder.id,
        devices: [deviceEntry(token)],
      },
    });

    const response = NextResponse.json({
      keyId: config.keyId,
      razorpayOrderId: razorpayOrder.id,
      amount: product.price * 100,
      productName: product.name,
      name,
      phone,
    });
    setDeviceCookie(response, token);
    return response;
  } catch (error) {
    console.error("[shop] Checkout failed", error);
    return fail("Could not start the payment. Please try again.", 500);
  }
}
