import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { fileExtension, POLICIES, SHOP_SLUG_PATTERN } from "@/lib/shop";
import type { Product } from "@/payload-types";
import { getPayloadClient } from "./payload-client";

/** The public view of a product. File storage keys are deliberately left out. */
function toPublicProduct(doc: Product) {
  return {
    slug: doc.slug,
    name: doc.name,
    price: doc.price,
    summary: doc.summary,
    description: doc.description || null,
    note: doc.note || null,
    licence: doc.licence || null,
    images: (doc.images ?? []).map((image) => ({ url: image.url, alt: image.alt })),
    files: (doc.files ?? []).map((file) => ({
      label: file.label,
      type: fileExtension(file.fileName || file.key),
      size: file.size ?? null,
    })),
  };
}

export type ShopProduct = ReturnType<typeof toPublicProduct>;

async function fetchProducts() {
  const payload = await getPayloadClient();
  const result = await payload.find({
    collection: "products",
    where: { published: { equals: true } },
    depth: 0,
    limit: 100,
    sort: "-createdAt",
  });
  return result.docs.map(toPublicProduct);
}

const getCachedProducts = unstable_cache(fetchProducts, [`${CACHE_TAGS.shop}-products`], {
  tags: [CACHE_TAGS.shop],
});

/** Every published product; empty if the database cannot be read. */
export async function getProducts(): Promise<ShopProduct[]> {
  try {
    return await getCachedProducts();
  } catch (error) {
    console.error("[cms] Failed to load products from Payload", error);
    return [];
  }
}

/** A published product, or null. Database errors are thrown so they are not mistaken for a 404. */
export async function getProduct(slug: string): Promise<ShopProduct | null> {
  if (!SHOP_SLUG_PATTERN.test(slug)) return null;
  const products = await getCachedProducts();
  return products.find((product) => product.slug === slug) ?? null;
}

async function fetchPolicies() {
  const payload = await getPayloadClient();
  const doc = await payload.findGlobal({ slug: "shop-policies", depth: 0 });
  return POLICIES.flatMap((policy) => {
    const text = doc[policy.field]?.trim();
    return text ? [{ slug: policy.slug, title: policy.title, text }] : [];
  });
}

const getCachedPolicies = unstable_cache(fetchPolicies, [`${CACHE_TAGS.shop}-policies`], {
  tags: [CACHE_TAGS.shop],
});

/** The policy pages that have text. */
export async function getPolicies() {
  try {
    return await getCachedPolicies();
  } catch (error) {
    console.error("[cms] Failed to load shop policies from Payload", error);
    return [];
  }
}
