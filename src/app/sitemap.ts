import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

const publicPaths = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/map", changeFrequency: "daily", priority: 0.8 },
  { path: "/report", changeFrequency: "monthly", priority: 0.7 },
  { path: "/simulation", changeFrequency: "monthly", priority: 0.7 },
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return publicPaths.map(({ path, changeFrequency, priority }) => ({
    url: new URL(path, SITE_URL).toString(),
    changeFrequency,
    priority,
  }));
}
