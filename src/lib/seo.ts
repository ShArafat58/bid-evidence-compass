/** Page head for a content route: unique title and description plus share tags. */
export function seo(title: string, description: string) {
  const full = title.includes("BidReady") ? title : `${title} | BidReady`;
  return {
    meta: [
      { title: full },
      { name: "description", content: description },
      { property: "og:title", content: full },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
