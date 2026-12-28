import type { CollectionConfig } from "payload";

/** Recent checkout and wrong-ID attempts, used to limit guessing and spam. Server only. */
export const ShopAttempts: CollectionConfig = {
  slug: "shop-attempts",
  admin: { hidden: true },
  access: { read: () => false, create: () => false, update: () => false, delete: () => false },
  fields: [{ name: "key", type: "text", required: true, index: true }],
};
