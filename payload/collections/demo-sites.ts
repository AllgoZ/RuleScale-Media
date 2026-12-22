import type { CollectionConfig } from "payload";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { DEMO_SLUG_PATTERN, isCloudinaryUrl } from "@/lib/demo-sites";
import { isAdmin, isAdminOrEditor } from "../access";
import { expireTagSafely } from "../hooks/revalidate";

/** Redesign concepts shown to prospective clients at /demo-sites/<slug>. */
export const DemoSites: CollectionConfig = {
  slug: "demo-sites",
  labels: { singular: "Demo Site", plural: "Demo Sites" },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "slug", "published", "updatedAt"],
    description:
      "Redesign concepts for prospects. Each opens at www.rulescale.in/demo-sites/<link name>. Hidden from search engines, but anyone with the link can open it.",
  },
  access: {
    read: isAdminOrEditor,
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdmin,
  },
  hooks: {
    afterChange: [() => expireTagSafely(CACHE_TAGS.demoSites)],
    afterDelete: [() => expireTagSafely(CACHE_TAGS.demoSites)],
  },
  fields: [
    {
      name: "name",
      label: "Business name",
      type: "text",
      required: true,
    },
    {
      name: "slug",
      label: "Link name",
      type: "text",
      required: true,
      unique: true,
      index: true,
      validate: (value: string | null | undefined) =>
        value && DEMO_SLUG_PATTERN.test(value)
          ? true
          : "Use lowercase letters, numbers and hyphens only, for example acme-interiors.",
      admin: { description: "The last part of the link: /demo-sites/acme-interiors" },
    },
    {
      name: "htmlUrl",
      type: "text",
      required: true,
      validate: (value: string | null | undefined) =>
        value && isCloudinaryUrl(value) ? true : "Upload the website HTML file.",
      admin: {
        components: { Field: "@/payload/admin-views/demo-upload-fields#DemoHtmlUploadField" },
      },
    },
    {
      name: "wireframeUrl",
      type: "text",
      validate: (value: string | null | undefined) =>
        !value || isCloudinaryUrl(value) ? true : "Upload the wireframe image.",
      admin: {
        components: { Field: "@/payload/admin-views/demo-upload-fields#DemoWireframeUploadField" },
      },
    },
    {
      name: "published",
      type: "checkbox",
      defaultValue: true,
      admin: { position: "sidebar", description: "Untick to take the link offline." },
    },
  ],
};
