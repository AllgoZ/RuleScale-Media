import { createHash, randomBytes, randomInt } from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { getPayloadClient } from "@/lib/cms/payload-client";
import { fetchRazorpayOrder, getRazorpayConfig } from "@/lib/razorpay";
import { ACCESS_ID_ALPHABET, fileExtension, type LibraryOrder } from "@/lib/shop";
import type { Order } from "@/payload-types";

/** Purchases, the remembered device and attempt limits. Used by the /api/shop routes only. */

const COOKIE = "rs_shop";
/** The longest a browser will keep a cookie. */
const COOKIE_SECONDS = 400 * 24 * 60 * 60;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function readDeviceToken() {
  const value = (await cookies()).get(COOKIE)?.value;
  return value && /^[a-f0-9]{64}$/.test(value) ? value : null;
}

export const newDeviceToken = () => randomBytes(32).toString("hex");

export function setDeviceCookie(response: NextResponse, token: string) {
  response.cookies.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_SECONDS,
  });
}

export const deviceEntry = (token: string) => ({ tokenHash: hashToken(token) });

export function newAccessId() {
  const part = () =>
    Array.from({ length: 4 }, () => ACCESS_ID_ALPHABET[randomInt(ACCESS_ID_ALPHABET.length)]).join("");
  return `RS-${part()}-${part()}`;
}

export function clientIp(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

export async function isLimited(key: string, max: number, windowMs: number) {
  const payload = await getPayloadClient();
  const { totalDocs } = await payload.count({
    collection: "shop-attempts",
    where: {
      and: [{ key: { equals: key } }, { createdAt: { greater_than: new Date(Date.now() - windowMs).toISOString() } }],
    },
  });
  return totalDocs >= max;
}

export async function recordAttempt(keys: string[]) {
  const payload = await getPayloadClient();
  for (const key of keys) await payload.create({ collection: "shop-attempts", data: { key } });
  await payload.delete({
    collection: "shop-attempts",
    where: { createdAt: { less_than: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() } },
  });
}

export async function findByRazorpayOrder(razorpayOrderId: string) {
  const payload = await getPayloadClient();
  const result = await payload.find({
    collection: "orders",
    where: { razorpayOrderId: { equals: razorpayOrderId } },
    depth: 0,
    limit: 1,
  });
  return result.docs[0] ?? null;
}

/** Safe to call more than once; a refunded order stays refunded. */
export async function markPaid(order: Order, paymentId?: string) {
  if (order.status !== "pending") return order;
  const payload = await getPayloadClient();
  return payload.update({
    collection: "orders",
    id: order.id,
    depth: 0,
    data: { status: "paid", paidAt: new Date().toISOString(), razorpayPaymentId: paymentId },
  });
}

/** Lets this browser open the order from now on. */
export async function rememberDevice(order: Order, token: string) {
  const entry = deviceEntry(token);
  const devices = order.devices ?? [];
  if (devices.some((device) => device.tokenHash === entry.tokenHash)) return;
  const payload = await getPayloadClient();
  await payload.update({
    collection: "orders",
    id: order.id,
    depth: 0,
    data: { devices: [...devices, entry] },
  });
}

/** Paid orders this browser may open. A payment the browser never reported (for example a UPI app
 * that did not return to the page) is checked with Razorpay here. */
export async function ordersForDevice(token: string): Promise<Order[]> {
  const config = getRazorpayConfig();
  if (!config) return [];
  const payload = await getPayloadClient();
  const result = await payload.find({
    collection: "orders",
    where: { and: [{ "devices.tokenHash": { equals: hashToken(token) } }, { mode: { equals: config.mode } }] },
    depth: 0,
    limit: 50,
    sort: "-createdAt",
  });

  const recent = Date.now() - 24 * 60 * 60 * 1000;
  let checks = 0;
  const orders: Order[] = [];
  for (let order of result.docs) {
    if (order.status === "pending" && Date.parse(order.createdAt) > recent && checks < 3) {
      checks += 1;
      try {
        const remote = await fetchRazorpayOrder(order.razorpayOrderId);
        if (remote.status === "paid") order = await markPaid(order);
      } catch (error) {
        console.error("[shop] Could not check an order with Razorpay", error);
      }
    }
    if (order.status === "paid") orders.push(order);
  }
  return orders;
}

export async function productForOrder(order: Order) {
  const id = typeof order.product === "object" ? order.product?.id : order.product;
  if (!id) return null;
  const payload = await getPayloadClient();
  return payload.findByID({ collection: "products", id, depth: 0, disableErrors: true });
}

export async function toLibraryOrder(order: Order): Promise<LibraryOrder> {
  const product = await productForOrder(order);
  return {
    accessId: order.accessId,
    productName: order.productName,
    productSlug: product?.slug ?? null,
    files: (product?.files ?? []).map((file) => ({
      id: String(file.id),
      label: file.label,
      type: fileExtension(file.fileName || file.key),
      size: file.size ?? null,
    })),
  };
}
