import { createHmac, timingSafeEqual } from "node:crypto";
import { r2Configured } from "@/lib/r2";

/** Razorpay server helpers. Server only: they read the secret keys. */

export function getRazorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  const mode: "test" | "live" = keyId.startsWith("rzp_test_") ? "test" : "live";
  return { keyId, keySecret, mode, webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || null };
}

/** Whether the shop can take money and hand over files. The live website never sells with test
 * keys, because a test card would get the files for free. */
export function sellingEnabled() {
  const config = getRazorpayConfig();
  if (!config || !r2Configured()) return false;
  return !(config.mode === "test" && process.env.VERCEL_ENV === "production");
}

function matches(secret: string, message: string, signature: string) {
  const expected = Buffer.from(createHmac("sha256", secret).update(message).digest("hex"));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export function verifyCheckoutSignature(secret: string, orderId: string, paymentId: string, signature: string) {
  return matches(secret, `${orderId}|${paymentId}`, signature);
}

export function verifyWebhookSignature(secret: string, rawBody: string, signature: string) {
  return matches(secret, rawBody, signature);
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const config = getRazorpayConfig();
  if (!config) throw new Error("Razorpay is not configured");
  const response = await fetch(`https://api.razorpay.com/v1${path}`, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
    headers: {
      Authorization: `Basic ${Buffer.from(`${config.keyId}:${config.keySecret}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
  });
  if (!response.ok) throw new Error(`Razorpay ${path} returned ${response.status}`);
  return (await response.json()) as T;
}

export function createRazorpayOrder(amountPaise: number, receipt: string) {
  return call<{ id: string }>("/orders", {
    method: "POST",
    body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt }),
  });
}

export function fetchRazorpayOrder(orderId: string) {
  return call<{ status: string }>(`/orders/${encodeURIComponent(orderId)}`);
}
