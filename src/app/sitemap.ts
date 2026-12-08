import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "",
    "/courses",
    "/roadmaps",
    "/practice",
    "/interview-preparation",
    "/ai-mentor",
    "/pricing",
    "/about",
    "/contact",
  ];
  return routes.map((route) => ({
    url: `https://alphaintern.onrender.com${route}`,
    lastModified: new Date(),
  }));
}
