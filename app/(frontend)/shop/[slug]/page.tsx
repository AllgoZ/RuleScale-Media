import type { Metadata } from "next";
import { ArrowLeft, FileDown } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuyBox } from "@/components/shop/buy-box";
import { ProductNote } from "@/components/shop/product-note";
import { Container } from "@/components/ui/container";
import { transformImage } from "@/lib/cloudinary";
import { getProduct, getProducts } from "@/lib/cms/shop";
import { SITE_URL } from "@/lib/constants";
import { WHATSAPP_URL } from "@/lib/contact";
import { SHOP_COPY } from "@/lib/home-copy";
import { sellingEnabled } from "@/lib/razorpay";
import { formatBytes, formatPrice } from "@/lib/shop";

export const revalidate = 900;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return {};
  const url = `${SITE_URL}/shop/${product.slug}`;
  const image = product.images[0];
  return {
    title: product.name,
    description: product.summary,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title: product.name,
      description: product.summary,
      images: image ? [{ url: transformImage(image.url, { width: 1200, height: 630 }), alt: image.alt }] : undefined,
    },
  };
}

const paragraphs = (text: string) => text.split(/\n\s*\n/).filter((block) => block.trim());

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const enquiry = `${WHATSAPP_URL}?text=${encodeURIComponent(`Hi RuleScale Media, I would like to buy ${product.name}.`)}`;

  return (
    <main className="section">
      <Container>
        <Link href="/shop" className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent-deep">
          <ArrowLeft size={16} aria-hidden="true" />
          {SHOP_COPY.back}
        </Link>
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-x-8">
          <div className="flex flex-col gap-4 lg:col-span-7 lg:col-start-1 lg:row-start-1">
            {product.images.map((image, index) => (
              <Image
                key={image.url}
                src={transformImage(image.url, { width: 1400, height: 1050 })}
                alt={image.alt}
                width={1400}
                height={1050}
                priority={index === 0}
                sizes="(min-width: 1024px) 700px, 100vw"
                className="h-auto w-full rounded-md bg-surface"
              />
            ))}
          </div>

          <div className="lg:col-span-5 lg:col-start-8 lg:row-start-1">
            <div className="rounded-md bg-white p-6 md:p-8 lg:sticky lg:top-28">
              <span className="inline-block rounded-full bg-paper px-3 py-1 text-xs font-semibold">{SHOP_COPY.kind}</span>
              <h1 className="text-section mt-4 text-balance">{product.name}</h1>
              <p className="text-lead mt-3">{product.summary}</p>
              <p className="mt-6 font-heading text-4xl font-extrabold tracking-tight">{formatPrice(product.price)}</p>
              {product.note ? (
                <p className="mt-3">
                  <ProductNote>{product.note}</ProductNote>
                </p>
              ) : null}
              <BuyBox slug={product.slug} canBuy={sellingEnabled() && product.files.length > 0} enquiryUrl={enquiry} />

              {product.files.length ? (
                <>
                  <h2 className="mt-8 font-heading text-lg font-bold">{SHOP_COPY.included}</h2>
                  <ul className="mt-3 flex flex-col gap-2">
                    {product.files.map((file, index) => (
                      <li key={index} className="flex items-center gap-3 rounded-md bg-paper px-4 py-3">
                        <FileDown size={18} aria-hidden="true" className="shrink-0 text-accent-deep" />
                        <span className="min-w-0 flex-1 break-words">{file.label}</span>
                        <span className="shrink-0 text-sm text-ink-soft">
                          {file.type}
                          {file.size ? `, ${formatBytes(file.size)}` : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          </div>
        </div>

        {product.description || product.licence ? (
          <div className="mt-16 max-w-2xl md:mt-24">
            {product.description
              ? paragraphs(product.description).map((block, index) => (
                  <p key={index} className="mt-4 whitespace-pre-line first:mt-0">
                    {block}
                  </p>
                ))
              : null}
            {product.licence ? (
              <>
                <h2 className="mt-10 font-heading text-lg font-bold">{SHOP_COPY.licence}</h2>
                <p className="mt-3 whitespace-pre-line text-ink-soft">{product.licence}</p>
              </>
            ) : null}
          </div>
        ) : null}
      </Container>
    </main>
  );
}
