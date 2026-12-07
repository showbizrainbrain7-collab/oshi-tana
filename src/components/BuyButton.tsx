import { ExternalLink } from "lucide-react";
import type { AffiliateLink } from "@/lib/types";

const LABELS: Record<AffiliateLink["type"], string> = {
  amazon: "🛒 Amazonで最新価格を見る",
  rakuten: "🛒 楽天市場でチェック",
  other: "🛒 公式サイトを見る",
};

const COLORS: Record<AffiliateLink["type"], string> = {
  amazon: "bg-[#ffd814] text-[#0f1111] hover:bg-[#f7ca00]",
  rakuten: "bg-[#bf0000] text-white hover:bg-[#a00000]",
  other: "bg-foreground text-background hover:opacity-90",
};

/**
 * 安全設計③：価格は表示せず、販売ページで最新価格を見てもらうボタン。
 * rel="nofollow sponsored"（広告リンクであることを検索エンジンに伝える）＋別タブで開く。
 */
export default function BuyButton({ link }: { link: AffiliateLink }) {
  return (
    <a
      href={link.url}
      target="_blank"
      rel="nofollow sponsored noopener noreferrer"
      className={`flex w-full items-center justify-center gap-1.5 rounded-full px-5 py-3 text-sm font-bold transition-colors ${COLORS[link.type]}`}
    >
      {LABELS[link.type]}
      <ExternalLink size={14} aria-hidden />
    </a>
  );
}
