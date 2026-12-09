import type { MetadataRoute } from "next";

const SITE = process.env.SITE_URL ?? "http://localhost:8250";

// 運営のページと見本の棚だけを載せる。
// 利用者の棚は、本人が SNS などで広めた URL から見つけてもらう（一覧として配らない）
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/demo", "/guide", "/terms", "/privacy", "/legal", "/report", "/source"].map((path) => ({
    url: `${SITE}${path}`,
    changeFrequency: "monthly",
    priority: path === "" ? 1 : 0.5,
  }));
}
