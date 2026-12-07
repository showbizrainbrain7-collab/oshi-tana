import { OG_SIZE, renderShelfCard } from "@/lib/og/shelf-card";

export const alt = "推し棚 — 好きなものを並べるデジタル棚";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderShelfCard(null);
}
