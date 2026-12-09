import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "特定商取引法に基づく表記 — 推し棚" };

// 事業者情報は CLEMIRO の会社サイト（clemiro-site/tokushoho.html）・ZUMIQ と同じ内容にそろえています。
// 有料プランを始めるときは、価格・支払方法・支払時期を書き足してください。
const ROWS: [string, string][] = [
  ["販売事業者", "CLEMIRO"],
  ["運営統括責任者", "請求があった場合には、遅滞なく開示します。"],
  ["所在地", "〒810-0001 福岡県福岡市中央区天神4-6-28 いちご天神ノースビル7階"],
  ["電話番号", "請求があった場合には、遅滞なく開示します。"],
  ["メールアドレス", "xj7zd3@bma.biglobe.ne.jp（お問い合わせはメールでお願いします）"],
  ["販売価格", "各プランの申込ページに表示します（現在は無料で提供しています）"],
  ["商品代金以外の必要料金", "インターネット接続にかかる通信料はお客様のご負担となります"],
  ["支払方法", "現在は無料のため、該当はありません"],
  ["支払時期", "現在は無料のため、該当はありません"],
  ["サービスの提供時期", "お申込み手続き完了後、ただちにご利用いただけます"],
  ["返品・キャンセル", "デジタルサービスの性質上、提供開始後の返金には応じられません。解約はいつでも可能です"],
  ["動作環境", "最新版の Chrome / Safari / Edge / Firefox"],
];

export default function LegalNoticePage() {
  return (
    <LegalPage title="特定商取引法に基づく表記">
      <table>
        <tbody>
          {ROWS.map(([k, v]) => (
            <tr key={k}>
              <th scope="row">{k}</th>
              <td>
                {v.split(/(【要記入[^】]*】)/).map((part, i) =>
                  part.startsWith("【要記入") ? (
                    <span key={i} className="todo">{part}</span>
                  ) : (
                    <span key={i}>{part}</span>
                  ),
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </LegalPage>
  );
}
