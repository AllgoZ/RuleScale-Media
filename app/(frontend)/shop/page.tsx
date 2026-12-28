import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ProductNote } from "@/components/shop/product-note";
import { Container } from "@/components/ui/container";
import { transformImage } from "@/lib/cloudinary";
import { getProducts } from "@/lib/cms/shop";
import { SITE_URL } from "@/lib/constants";
import { SHOP_COPY } from "@/lib/home-copy";
import { formatPrice } from "@/lib/shop";

export const metadata: Metadata = {
  title: SHOP_COPY.title,
  description: SHOP_COPY.lead,
  alternates: { canonical: `${SITE_URL}/shop` },
};

export default async function ShopPage() {
  const products = await getProducts();

  return (
    <main className="section min-h-[70vh]">
      <Container>
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-x-8">
          <h1 className="text-editorial text-balance lg:col-span-6 lg:col-start-1 lg:row-start-1">{SHOP_COPY.title}</h1>
          <div className="lg:col-span-4 lg:col-start-9 lg:row-start-1">
            <p className="text-lead">{SHOP_COPY.lead}</p>
            <Link href="/shop/access" className="mt-2 flex min-h-11 items-center text-sm font-semibold text-accent-deep">
              {SHOP_COPY.owned}
            </Link>
          </div>
        </div>

        {products.length ? (
          <ul className="mt-10 flex flex-col gap-8 md:mt-12">
            {products.map((product, index) => (
              <li key={product.slug}>
                <Link
                  href={`/shop/${product.slug}`}
                  className="group grid overflow-hidden rounded-md bg-white lg:grid-cols-12"
                >
                  <span
                    className={`relative block aspect-[4/3] overflow-hidden bg-surface lg:col-span-8 lg:row-start-1 ${index % 2 ? "lg:col-start-5" : "lg:col-start-1"}`}
                  >
                    {product.images[0] ? (
                      <Image
                        src={transformImage(product.images[0].url, { width: 1600, height: 1200 })}
                        alt={product.images[0].alt}
                        fill
                        priority={index === 0}
                        sizes="(min-width: 1024px) 810px, 100vw"
                        className="object-cover transition-[scale] duration-700 ease-[var(--ease-out)] group-hover:scale-[1.03] motion-reduce:transition-none"
                      />
                    ) : null}
                  </span>
                  <span
                    className={`flex flex-col justify-center p-6 md:p-10 lg:col-span-4 lg:row-start-1 ${index % 2 ? "lg:col-start-1" : "lg:col-start-9"}`}
                  >
                    <span className="self-start rounded-full bg-paper px-3 py-1 text-xs font-semibold">{SHOP_COPY.kind}</span>
                    <span className="text-section mt-4 block text-balance">{product.name}</span>
                    <span className="mt-3 block text-ink-soft">{product.summary}</span>
                    <span className="mt-6 block font-heading text-3xl font-extrabold tracking-tight">
                      {formatPrice(product.price)}
                    </span>
                    <span className="mt-5 flex h-12 items-center justify-center rounded-full bg-accent-deep px-6 font-heading text-[15px] font-semibold text-white transition-colors group-hover:bg-ink">
                      {SHOP_COPY.view}
                    </span>
                    {product.note ? (
                      <span className="mt-4 block">
                        <ProductNote>{product.note}</ProductNote>
                      </span>
                    ) : null}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-12 text-ink-soft md:mt-16">{SHOP_COPY.empty}</p>
        )}
      </Container>
    </main>
  );
}
