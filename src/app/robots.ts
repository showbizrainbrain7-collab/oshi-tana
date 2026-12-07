import type { MetadataRoute } from "next";

const SITE = process.env.SITE_URL ?? "http://localhost:8250";

// 検索エンジンに載せない場所（本人だけの画面・API・認証の通り道）
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/editor", "/admin", "/api/", "/auth/", "/login", "/signup", "/forgot", "/reset-password"],
    },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
