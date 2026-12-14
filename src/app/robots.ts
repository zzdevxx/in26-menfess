import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/menfess",
      disallow: ["/menfess/admin/", "/menfess/api/"],
    },
    sitemap: "https://ukkunnes.my.id/menfess/sitemap.xml",
    host: "https://ukkunnes.my.id",
  };
}
