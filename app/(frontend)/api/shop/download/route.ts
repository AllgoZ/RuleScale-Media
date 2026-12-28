import { NextResponse } from "next/server";
import { presignShopFile } from "@/lib/r2";
import { ordersForDevice, productForOrder, readDeviceToken } from "@/lib/shop-access";

/** Checks that this browser owns the order, then redirects to a link that lasts ten minutes. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const back = () => NextResponse.redirect(new URL("/shop/access?download=failed", request.url), 303);

  try {
    const token = await readDeviceToken();
    if (!token) return back();
    const order = (await ordersForDevice(token)).find((item) => item.accessId === params.get("order"));
    if (!order) return back();
    const product = await productForOrder(order);
    const file = product?.files?.find((item) => String(item.id) === params.get("file"));
    if (!file) return back();

    const fileName = (file.fileName || file.key.split("/").pop() || "download").replace(/[^\w. -]/g, "-");
    const url = presignShopFile("GET", file.key, 600, {
      "response-content-disposition": `attachment; filename="${fileName}"`,
    });
    if (!url) return back();
    return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[shop] Download failed", error);
    return back();
  }
}
