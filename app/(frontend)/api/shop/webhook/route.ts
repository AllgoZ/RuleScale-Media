import { NextResponse } from "next/server";
import { getPayloadClient } from "@/lib/cms/payload-client";
import { getRazorpayConfig, verifyWebhookSignature } from "@/lib/razorpay";
import { findByRazorpayOrder, markPaid } from "@/lib/shop-access";

type Event = {
  event?: string;
  payload?: {
    order?: { entity?: { id?: string } };
    payment?: { entity?: { id?: string; order_id?: string; amount?: number; amount_refunded?: number } };
  };
};

/** Razorpay's own report of payments and refunds. Errors return 500 so Razorpay retries. */
export async function POST(request: Request) {
  const secret = getRazorpayConfig()?.webhookSecret;
  const raw = await request.text();
  if (!secret || !verifyWebhookSignature(secret, raw, request.headers.get("x-razorpay-signature") ?? "")) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  try {
    const event = JSON.parse(raw) as Event;
    const payment = event.payload?.payment?.entity;

    if (event.event === "order.paid") {
      const order = await findByRazorpayOrder(event.payload?.order?.entity?.id ?? "");
      if (order) await markPaid(order, payment?.id);
    } else if (event.event === "refund.processed" && payment?.order_id) {
      // A partial refund leaves access in place.
      const fullyRefunded = (payment.amount_refunded ?? 0) >= (payment.amount ?? Infinity);
      const order = fullyRefunded ? await findByRazorpayOrder(payment.order_id) : null;
      if (order) {
        const payload = await getPayloadClient();
        await payload.update({ collection: "orders", id: order.id, data: { status: "refunded" } });
      }
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[shop] Webhook failed", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
