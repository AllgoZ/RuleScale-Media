import type { GlobalConfig } from "payload";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { POLICIES } from "@/lib/shop";
import { isAdmin } from "../access";
import { expireTagSafely } from "../hooks/revalidate";

/** The policy pages at /policies/<name>. A page exists only once its text is filled in. */
export const ShopPolicies: GlobalConfig = {
  slug: "shop-policies",
  label: "Shop Policies",
  admin: {
    description:
      "Each box becomes a page linked in the footer. Leave an empty line between paragraphs; start a line with ## for a heading. Empty boxes are not shown.",
  },
  access: { read: () => true, update: isAdmin },
  hooks: { afterChange: [() => expireTagSafely(CACHE_TAGS.shop)] },
  fields: POLICIES.map((policy) => ({
    name: policy.field,
    label: policy.title,
    type: "textarea",
    admin: { rows: 14 },
  })),
};
