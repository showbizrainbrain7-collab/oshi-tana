import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "特定商取引法に基づく表記 — 推し棚" };

// ※ テンプレートです。【要記入】をすべて埋めてから公開してください。
// 無料のサービスで物品・有料プランを販売しない間は、この表記が必須でない場合もあります。
const ROWS: [string, string][] = [
  ["販売事業者", "【要記入：氏名または法人名】"],
  ["運営統括責任者", "【要記入】"],
  ["所在地", "【要記入】（個人の場合、請求があれば遅滞なく開示します）"],
  ["電話番号", "【要記入】（請求があれば遅滞なく開示します）"],
  ["メールアドレス", "【要記入】"],
  ["販売価格", "各プランの申込ページに表示します（現在は無料で提供しています）"],
  ["商品代金以外の必要料金", "インターネット接続にかかる通信料はお客様のご負担となります"],
  ["支払方法", "【要記入：有料プラン開始時に記載】"],
  ["支払時期", "【要記入：有料プラン開始時に記載】"],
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
