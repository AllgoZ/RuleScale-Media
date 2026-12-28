export const CACHE_TAGS = {
  homepage: "homepage",
  navigation: "navigation",
  footer: "footer",
  siteSettings: "site-settings",
  seoSettings: "seo-settings",
  /** Any post-*list*-shaped read: index, search, pagination, category/tag/author
   * archives, RSS, sitemap, related posts, prev/next. */
  posts: "posts",
  /** The single full article read for one post. */
  postBySlug: (slug: string) => `post-${slug}`,
  /** Categories + tags + authors list/detail reads, shared since these are small,
   * rarely-edited collections — per-type tags would be needless granularity. */
  taxonomy: "taxonomy",
  /** The homepage reels list. */
  reels: "reels",
  /** Demo site lookups. */
  demoSites: "demo-sites",
  /** Shop products and policy pages. */
  shop: "shop",
  /** Any portfolio *list*-shaped read: featured homepage items, the video gallery,
   * related work. */
  portfolio: "portfolio",
  /** The single full item read for one portfolio slug. */
  portfolioBySlug: (slug: string) => `portfolio-${slug}`,
} as const;
