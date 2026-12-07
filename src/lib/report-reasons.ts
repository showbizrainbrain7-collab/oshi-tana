export const REPORT_REASONS = [
  { id: "copyright", label: "著作権・肖像権などの権利侵害（無断転載の画像など）" },
  { id: "adult", label: "アダルト・わいせつな内容" },
  { id: "illegal", label: "違法な物品・行為に関する内容" },
  { id: "stealth", label: "広告であることを隠している・誤解を招く宣伝" },
  { id: "harassment", label: "誹謗中傷・差別" },
  { id: "dangerous-link", label: "危険なサイトへのリンク" },
  { id: "other", label: "その他" },
] as const;
