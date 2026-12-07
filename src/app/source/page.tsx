import type { ReactNode } from "react";
import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "ソースコードとライセンス — 推し棚",
  description: "推し棚のソースコードは GNU AGPL v3 で公開しています。",
};

// AGPL 第13条：ネット越しに使ってもらうソフトは、利用者がソースを手に入れられるようにする。
// 公開リポジトリの URL は環境変数 SOURCE_URL に入れる（例: https://github.com/<アカウント>/oshi-tana）
const SOURCE_URL = process.env.SOURCE_URL ?? "";
const fileUrl = (name: string) => (SOURCE_URL ? `${SOURCE_URL.replace(/\/$/, "")}/blob/main/${name}` : "");

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="font-bold">
      {children}
    </a>
  );
}

export default function SourcePage() {
  return (
    <LegalPage
      title="ソースコードとライセンス"
      lead="推し棚はオープンソースのソフトウェアです。どなたでもソースコードを読んだり、ライセンスの条件の範囲で改変・再配布したりできます。"
    >
      <h2>ソースコード</h2>
      {SOURCE_URL ? (
        <p>
          このサイトで動いているプログラムのソースコードは、次の場所で公開しています。
          <br />
          <Ext href={SOURCE_URL}>{SOURCE_URL}</Ext>
        </p>
      ) : (
        <p>ソースコードの公開場所を準備中です。</p>
      )}

      <h2>ライセンス</h2>
      <p>
        推し棚のプログラムは <strong>GNU Affero General Public License バージョン3</strong>（またはそれ以降のバージョン）で公開しています。
        改変したものをネット上のサービスとして提供する場合は、その利用者にも改変後のソースコードを公開する必要があります。
      </p>
      <p>
        {SOURCE_URL ? <Ext href={fileUrl("LICENSE.md")}>ライセンスの全文</Ext> : null}
        {SOURCE_URL ? "／" : null}
        <Ext href="https://www.gnu.org/licenses/agpl-3.0.html">GNU AGPL v3（gnu.org）</Ext>
      </p>
      <p>このプログラムは役に立つことを願って公開していますが、ライセンスに定めるとおり無保証です。</p>
      <p className="text-xs text-muted">
        ライセンスの対象はプログラムだけです。利用者が投稿した写真・文章の権利は投稿した方にあり、「推し棚」の名前やロゴの扱いは利用規約に従います。
      </p>

      <h2>使っている主な部品</h2>
      <ul>
        <li>背景の切り抜き：@imgly/background-removal（AGPL-3.0）。切り抜きの処理は利用者の端末の中で行い、写真をそのために外部へ送ることはありません（切り抜き用の AI モデルは IMG.LY の配信サーバーから読み込みます）。</li>
        <li>画面の部品：Next.js・React（MIT）、lucide-react（ISC）ほか</li>
        <li>データの保存・ログイン：Supabase（クライアントは MIT）</li>
        <li>シェア画像の作成：html-to-image（MIT）、sharp（Apache-2.0）</li>
      </ul>
      <p>
        すべての部品とライセンスの一覧は
        {SOURCE_URL ? <Ext href={fileUrl("THIRD_PARTY_LICENSES.md")}> THIRD_PARTY_LICENSES.md </Ext> : " ソースコード内の THIRD_PARTY_LICENSES.md "}
        にあります。
      </p>
    </LegalPage>
  );
}
