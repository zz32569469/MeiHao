import type { MetadataRoute } from "next";
import { LOCATIONS } from "@/lib/locations";
import { PUBLISHED_POSTS, postHref } from "@/lib/posts";
import { BASE_PATH, SITE_URL } from "@/lib/site-config";
import { WORKS } from "@/lib/works";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/map/",
    ...LOCATIONS.map((loc) => `${loc.href}/`),
    ...WORKS.filter((w) => !w.page).map((w) => `/works/${w.slug}/`),
    ...PUBLISHED_POSTS.map((p) => `${postHref(p)}/`),
  ];
  return paths.map((path) => ({
    url: `${SITE_URL}${BASE_PATH}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : 0.7,
  }));
}
