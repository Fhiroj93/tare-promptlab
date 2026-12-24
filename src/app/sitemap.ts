import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { smallPages, tabs } from "@/config/tools";

export default function sitemap(): MetadataRoute.Sitemap {
  return [...tabs.map((tab) => tab.href), ...smallPages].map((path) => ({ url: new URL(path, site.url).href }));
}
