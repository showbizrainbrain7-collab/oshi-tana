/**
 * 安全設計④：ステマ規制対応の PR 表記。
 * 棚に有効なアフィリエイトリンクが 1 つでもあれば、公開ページの最上部に必ず表示する。
 * 閉じるボタンは付けない（消せない仕様）。上部に貼り付いてスクロールしても隠れない。
 */
export default function PrBanner() {
  return (
    <div
      role="note"
      aria-label="広告表記"
      className="sticky top-0 z-40 border-b border-amber-300 bg-amber-100 px-4 py-2 text-center text-[13px] font-bold leading-5 text-amber-950 shadow-sm sm:text-sm"
    >
      <span className="mr-1.5 inline-block rounded bg-amber-950 px-1.5 py-px text-xs text-amber-50">PR</span>
      本ページにはアフィリエイト広告が含まれています
    </div>
  );
}
