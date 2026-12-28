import { NextResponse } from "next/server";
import { getRazorpayConfig, verifyCheckoutSignature } from "@/lib/razorpay";
import { findByRazorpayOrder, markPaid } from "@/lib/shop-access";

/** Confirms a payment. Called with JSON by the checkout popup, and with a form post from
 * Razorpay in in-app browsers, which is then redirected to the downloads page. */
export async function POST(request: Request) {
  const isForm = !request.headers.get("content-type")?.includes("application/json");
  const done = (ok: boolean, status: number) =>
    isForm
      ? NextResponse.redirect(new URL(ok ? "/shop/access" : "/shop/access?payment=unconfirmed", request.url), 303)
      : NextResponse.json({ ok }, { status });

  try {
    const fields: Record<string, unknown> = isForm
      ? Object.fromEntries(await request.formData())
      : await request.json();
    const orderId = String(fields.razorpay_order_id ?? "");
    const paymentId = String(fields.razorpay_payment_id ?? "");
    const signature = String(fields.razorpay_signature ?? "");

    const config = getRazorpayConfig();
    if (!config || !verifyCheckoutSignature(config.keySecret, orderId, paymentId, signature)) {
      return done(false, 400);
    }
    const order = await findByRazorpayOrder(orderId);
    if (!order) return done(false, 404);
    await markPaid(order, paymentId);
    return done(true, 200);
  } catch (error) {
    console.error("[shop] Payment verification failed", error);
    return done(false, 500);
  }
}
