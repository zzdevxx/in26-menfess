import type { MetadataRoute } from "next";

const BASE_URL = "https://ukkunnes.my.id/menfess";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    {
      url: BASE_URL,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${BASE_URL}/send`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/presentation`,
      lastModified,
      changeFrequency: "hourly",
      priority: 0.3,
    },
  ];
}
