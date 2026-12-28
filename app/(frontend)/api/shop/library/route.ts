import { NextResponse } from "next/server";
import { ordersForDevice, readDeviceToken, setDeviceCookie, toLibraryOrder } from "@/lib/shop-access";

/** What this browser has bought. Visitors without the cookie cause no database work. */
export async function GET() {
  const token = await readDeviceToken();
  if (!token) return NextResponse.json({ orders: [] });

  try {
    const orders = await Promise.all((await ordersForDevice(token)).map(toLibraryOrder));
    const response = NextResponse.json({ orders }, { headers: { "Cache-Control": "no-store" } });
    setDeviceCookie(response, token); // Renews the 400 days.
    return response;
  } catch (error) {
    console.error("[shop] Could not load purchases", error);
    return NextResponse.json({ error: "Could not load your purchases." }, { status: 500 });
  }
}
