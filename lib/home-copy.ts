/**
 * Layout-owned homepage copy: the headline and section framing that belong to
 * the redesigned composition. Services, process steps, stats, testimonials,
 * FAQ, manifesto, problem statements and the closing CTA are NOT here: those
 * still come from the Payload `homepage` global (with lib/constants.ts as the
 * fallback), so editors keep control of them.
 *
 * Only claims that are true of the business and its published work belong
 * here. Keep it that way: no invented clients, metrics or locations.
 */
export const HERO_COPY = {
  kicker: "Digital marketing agency",
  headline: "Creative that gets noticed. Marketing that gets results.",
  lead: "Websites, SEO, social, video and performance campaigns, planned, built and measured by one team.",
  primaryCta: { label: "Start a project", href: "/contact" },
  secondaryCta: { label: "See our work", href: "/#case-studies" },
} as const;

export const CLIENTS_COPY = {
  label: "Brands we've built for",
} as const;

export const WORK_COPY = {
  eyebrow: "Selected work",
  heading: "Websites and brands we've shipped.",
  cta: { label: "Talk about your project", href: "/contact" },
} as const;

export const REELS_COPY = {
  eyebrow: "Reels",
  heading: "Reels made for the scroll.",
  lead: "Vertical video for brands, built for social feeds and ads.",
} as const;

export const VIDEO_COPY = {
  eyebrow: "Video",
  heading: "Content made for the scroll.",
  lead: "Short-form video and campaign content, built for social and ads.",
  allLabel: "See all video work",
} as const;

/** The Templates page (/demo-sites). */
export const TEMPLATES_COPY = {
  title: "Website templates",
  lead: "Website concepts we have designed. Open a folder to see the site.",
  open: "Open site",
  empty: "No templates published yet.",
};

/** The /shop page. */
export const SHOP_COPY = {
  title: "Shop",
  lead: "Designs from our studio, ready to download and make.",
  view: "View and buy",
  kind: "Digital download",
  back: "All products",
  empty: "Nothing on the shelf yet. Check back soon.",
  enquire: "Ask to buy on WhatsApp",
  included: "What you get",
  buy: "Buy and download",
  pay: "Continue to payment",
  payNote: "Secure payment by Razorpay. Your number lets you reopen your files.",
  payTrouble: "Payment not working?",
  payOnWhatsApp: "Buy on WhatsApp",
  download: "Download your files",
  accessTitle: "Your downloads",
  owned: "Already bought? Open your files",
  licence: "Licence",
} as const;
