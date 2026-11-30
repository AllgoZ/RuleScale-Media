import type { CollectionConfig } from "payload";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { prepareReelRenditions } from "@/lib/reels-cloudinary";
import { isAdmin, isAdminOrEditor } from "../access";
import { revalidateTagSafely } from "../hooks/revalidate";

/** Vertical videos for the homepage Reels section. Independent of the Portfolio collection. */
export const Reels: CollectionConfig = {
  slug: "reels",
  labels: { singular: "Reel", plural: "Reels" },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "brand", "views", "sortOrder", "visible"],
    description:
      "Videos in the homepage Reels section (between Work and Services). Lower sort order shows first.",
  },
  defaultSort: "sortOrder",
  access: {
    read: ({ req }) => (req.user ? true : { visible: { equals: true } }),
    create: isAdminOrEditor,
    update: isAdminOrEditor,
    delete: isAdmin,
  },
  hooks: {
    afterChange: [
      async ({ doc }) => {
        revalidateTagSafely(CACHE_TAGS.reels);
        await prepareReelRenditions(doc.videoUrl, doc.coverSecond ?? 0);
      },
    ],
    afterDelete: [
      () => {
        revalidateTagSafely(CACHE_TAGS.reels);
      },
    ],
  },
  fields: [
    {
      name: "title",
      type: "text",
      required: true,
    },
    {
      name: "brand",
      type: "text",
      required: true,
      admin: { description: "Client or brand name shown on the card." },
    },
    {
      name: "videoUrl",
      type: "text",
      required: true,
      validate: (value: string | null | undefined) =>
        value?.startsWith("https://") ? true : "Upload a video, or paste an https:// video URL.",
      admin: {
        components: {
          Field: "@/payload/admin-views/reel-video-upload-field#ReelVideoUploadField",
        },
      },
    },
    {
      name: "views",
      type: "number",
      min: 0,
      admin: {
        description:
          "Shown on the card (284000 appears as 284K). Use the real figure from the platform; leave empty to hide it.",
      },
    },
    {
      name: "coverSecond",
      label: "Cover / preview start (seconds)",
      type: "number",
      min: 0,
      defaultValue: 1,
      admin: {
        description: "The frame used as the cover. The silent card preview starts here.",
      },
    },
    {
      name: "sortOrder",
      type: "number",
      defaultValue: 0,
      admin: { position: "sidebar", description: "Lower numbers show first." },
    },
    {
      name: "visible",
      type: "checkbox",
      defaultValue: true,
      admin: { position: "sidebar", description: "Untick to hide this reel from the site." },
    },
  ],
};
