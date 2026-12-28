import type { Metadata } from "next";
import { AccessPanel } from "@/components/shop/access-panel";
import { Container } from "@/components/ui/container";
import { SHOP_COPY } from "@/lib/home-copy";

export const metadata: Metadata = {
  title: SHOP_COPY.accessTitle,
  robots: { index: false, follow: false },
};

export default function ShopAccessPage() {
  return (
    <main className="section min-h-[70vh]">
      <Container>
        <h1 className="text-section text-balance">{SHOP_COPY.accessTitle}</h1>
        <AccessPanel />
      </Container>
    </main>
  );
}
