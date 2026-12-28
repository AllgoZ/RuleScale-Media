import type { CollectionConfig } from "payload";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { isCloudinaryUrl } from "@/lib/demo-sites";
import { SHOP_FILE_PREFIX, SHOP_SLUG_PATTERN } from "@/lib/shop";
import { isAdmin, isAdminOrEditor } from "../access";
import { expireTagSafely } from "../hooks/revalidate";

/** Items sold at /shop. Public pages read them through lib/cms/shop.ts, which never exposes
 * the storage keys of the paid files. */
export const Products: CollectionConfig = {
  slug: "products",
  labels: { singular: "Product", plural: "Products" },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "price", "published", "updatedAt"],
    description: "Items in the shop. Each published product opens at www.rulescale.in/shop/<link name>.",
  },
  access: {
    read: isAdminOrEditor,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdmin,
  },
  hooks: {
    afterChange: [() => expireTagSafely(CACHE_TAGS.shop)],
    afterDelete: [() => expireTagSafely(CACHE_TAGS.shop)],
  },
  fields: [
    { name: "name", type: "text", required: true },
    {
      name: "slug",
      label: "Link name",
      type: "text",
      required: true,
      unique: true,
      index: true,
      validate: (value: string | null | undefined) =>
        value && SHOP_SLUG_PATTERN.test(value) && value !== "access"
          ? true
          : "Use lowercase letters, numbers and hyphens only, for example wall-lamp. \"access\" is taken.",
    },
    {
      name: "type",
      type: "select",
      required: true,
      defaultValue: "digital",
      // Physical products need address and shipping steps that are not built yet.
      options: [{ label: "Digital download", value: "digital" }],
    },
    {
      name: "price",
      label: "Price (₹)",
      type: "number",
      required: true,
      min: 1,
      validate: (value: number | number[] | null | undefined) =>
        typeof value === "number" && Number.isInteger(value) && value >= 1
          ? true
          : "Enter a price in whole rupees.",
    },
    {
      name: "summary",
      type: "textarea",
      required: true,
      maxLength: 200,
      admin: { description: "One or two sentences, shown under the name and in search results." },
    },
    {
      name: "note",
      label: "Note by the price",
      type: "text",
      maxLength: 160,
      defaultValue: "This is not a physical product. You get digital files to download.",
      admin: { description: "Small text shown to buyers. Clear it to hide the note." },
    },
    {
      name: "description",
      type: "textarea",
      admin: { description: "Leave an empty line between paragraphs." },
    },
    {
      name: "images",
      label: "Photos",
      type: "array",
      minRows: 1,
      required: true,
      admin: { description: "The first photo is the main one." },
      fields: [
        {
          name: "url",
          type: "text",
          required: true,
          validate: (value: string | null | undefined) =>
            value && isCloudinaryUrl(value) ? true : "Upload the photo.",
          admin: { components: { Field: "@/payload/admin-views/shop-upload-fields#ShopImageUploadField" } },
        },
        { name: "alt", label: "What the photo shows", type: "text", required: true },
      ],
    },
    {
      name: "files",
      label: "Files the buyer gets",
      type: "array",
      admin: { description: "Stored privately. Add a ZIP of everything if you want a Download all." },
      fields: [
        { name: "label", type: "text", required: true, admin: { description: "For example Assembly guide." } },
        {
          name: "key",
          type: "text",
          required: true,
          validate: (value: string | null | undefined) =>
            value?.startsWith(SHOP_FILE_PREFIX) ? true : "Upload the file.",
          admin: { components: { Field: "@/payload/admin-views/shop-upload-fields#ShopFileUploadField" } },
        },
        { name: "fileName", type: "text", admin: { readOnly: true } },
        { name: "size", label: "Size in bytes", type: "number", admin: { readOnly: true } },
      ],
    },
    {
      name: "licence",
      label: "Licence terms",
      type: "textarea",
      admin: { description: "What the buyer may and may not do with the files." },
    },
    {
      name: "published",
      type: "checkbox",
      defaultValue: false,
      admin: { position: "sidebar", description: "Tick to show it in the shop." },
    },
  ],
};
