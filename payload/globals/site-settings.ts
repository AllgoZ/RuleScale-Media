import type { GlobalConfig } from "payload";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { isAdmin } from "../access";
import { expireTagSafely } from "../hooks/revalidate";

export const SiteSettings: GlobalConfig = {
  slug: "siteSettings",
  access: {
    read: () => true,
    update: isAdmin,
  },
  hooks: {
    afterChange: [
      () => {
        expireTagSafely(CACHE_TAGS.siteSettings);
      },
    ],
  },
  fields: [
    {
      name: "siteName",
      type: "text",
      defaultValue: "RuleScale Media",
    },
    {
      name: "tagline",
      type: "text",
      defaultValue: "We grow brands people remember.",
    },
    {
      name: "description",
      type: "textarea",
      defaultValue:
        "RuleScale Media is a full-service marketing agency for website design & development, SEO, social, influencer, video, and performance advertising — built to turn attention into revenue.",
    },
    {
      name: "url",
      type: "text",
      defaultValue: "https://www.rulescale.in",
    },
    {
      name: "contactEmail",
      type: "email",
      defaultValue: "rulescalemedia@gmail.com",
    },
    {
      name: "showWhatsAppButton",
      label: "Show the floating WhatsApp icon",
      type: "checkbox",
      defaultValue: true,
      admin: { description: "The round icon at the bottom right of every page. Demo sites keep their own." },
    },
    {
      name: "sameAs",
      type: "array",
      defaultValue: [{ url: "https://www.instagram.com/rulescalemedia?lqvp=MXhocXAweWJ0cDJ2aw==" }],
      fields: [{ name: "url", type: "text", required: true }],
    },
  ],
};
