import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // プレビュー（非公開議案）と API は検索に載せない
      disallow: ["/preview/", "/api/"],
    },
    sitemap: new URL("/sitemap.xml", env.webUrl).toString(),
  };
}
