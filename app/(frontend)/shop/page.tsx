import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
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
        <div className="max-w-3xl">
          <h1 className="text-editorial text-balance">{SHOP_COPY.title}</h1>
          <p className="text-lead mt-6 max-w-xl">{SHOP_COPY.lead}</p>
          <Link href="/shop/access" className="mt-4 flex min-h-11 items-center text-sm font-semibold text-accent-deep">
            {SHOP_COPY.owned}
          </Link>
        </div>

        {products.length ? (
          <ul className="mt-12 flex flex-col gap-16 md:mt-16 md:gap-24">
            {products.map((product, index) => (
              <li key={product.slug}>
                <Link href={`/shop/${product.slug}`} className="group grid gap-6 lg:grid-cols-12 lg:gap-x-8">
                  <span
                    className={`relative block aspect-[4/3] overflow-hidden rounded-md bg-surface lg:row-start-1 lg:col-span-8 ${index % 2 ? "lg:col-start-5" : "lg:col-start-1"}`}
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
                    className={`block self-end lg:row-start-1 lg:col-span-4 ${index % 2 ? "lg:col-start-1" : "lg:col-start-9"}`}
                  >
                    <span className="text-section block text-balance">{product.name}</span>
                    <span className="mt-4 block text-ink-soft">{product.summary}</span>
                    <span className="mt-6 block font-heading text-2xl font-extrabold">
                      {formatPrice(product.price)}
                    </span>
                    <span className="mt-2 flex min-h-11 items-center text-sm font-semibold text-accent-deep">
                      {SHOP_COPY.view}
                    </span>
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
