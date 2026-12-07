import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { MIN_ITEMS_FOR_AFFILIATE, MIN_REVIEW_CHARS } from "@/lib/rules";

export const metadata: Metadata = {
  title: "収益化スタートガイド — 推し棚",
  description: "推し棚で好きなものを紹介しながら、アフィリエイトを安全に始めるための手順です。",
};

// ASP の条件は各社の公式ページ（2026-12-07 確認）に書かれている内容だけを載せている。
// 変わることがあるので、利用者にも必ず公式ページで確認するよう案内する。
function OfficialLink({ href }: { href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="font-bold">
      公式サイトを見る →
    </a>
  );
}

export default function GuidePage() {
  return (
    <LegalPage
      title="収益化スタートガイド"
      lead="推し棚は、好きなものを紹介する棚を、アフィリエイトの審査やルールに沿った形で公開できるように作られています。次の順番で進めてみましょう。"
    >
      <h2>ステップ1：アイテムを{MIN_ITEMS_FOR_AFFILIATE}個並べよう</h2>
      <p>
        まずは<Link href="/editor">マイ棚エディタ</Link>で、ふだん使っているものや大切にしているものを{MIN_ITEMS_FOR_AFFILIATE}個以上並べましょう。
        中身の少ないページはASPの審査で不利になりやすいため、推し棚では{MIN_ITEMS_FOR_AFFILIATE}個以上登録するまでリンク機能がロックされています。
      </p>
      <ul>
        <li>写真は<strong>ご自身で撮影したもの</strong>を使いましょう（メーカーやショップの画像の無断使用は禁止です）。</li>
        <li>「背景を自動切り抜きする」をONにすると、棚に置いたように見えます。</li>
      </ul>

      <h2>ステップ2：{MIN_REVIEW_CHARS}文字以上のレビューを書こう</h2>
      <p>
        リンクを設定できるのは、レビューが{MIN_REVIEW_CHARS}文字以上（空白・改行は数えません）のアイテムだけです。
        「どこが気に入っているか」「実際に使ってどうだったか」「気をつけたい点」を、自分の言葉で書きましょう。
        使っていない商品を使ったように書くのは禁止です。
      </p>

      <h2>ステップ3：ASP（アフィリエイトの仲介会社）に登録しよう</h2>
      <p>
        登録の条件や審査は各社で異なり、変わることもあります。<strong>申し込む前に必ず公式サイトで最新の条件を確認してください。</strong>
        また、ASPによっては登録できる「メディア」（ブログ・SNSなど）の種類が決まっています。推し棚の公開ページを登録できるかどうかも、各社の規約で確認しましょう。
      </p>

      <h3>もしもアフィリエイト</h3>
      <ul>
        <li>登録料・年会費は無料です。会員登録のあとに、登録情報の審査があります。</li>
        <li>ブログのほか、Instagram・X（Twitter）・YouTube などのSNSメディアも登録できます。広告は登録したメディアにだけ掲載できます。</li>
        <li>広告を貼る前に、広告主（Amazon・楽天市場など）ごとに提携の申請が必要です。審査の有無はプロモーションごとに異なります。</li>
      </ul>
      <p><OfficialLink href="https://af.moshimo.com/" /></p>

      <h3>楽天アフィリエイト</h3>
      <ul>
        <li>楽天のアフィリエイトサービスです。始め方・審査の有無・報酬の受け取り方は、公式サイトで確認してください。</li>
      </ul>
      <p><OfficialLink href="https://affiliate.rakuten.co.jp/" /></p>

      <h3>Amazonアソシエイト</h3>
      <ul>
        <li>申し込み後、一定の売上が発生した時点で審査が行われます。申し込みから180日以内に一定の売上実績がない場合、申し込みは否認されます。</li>
        <li>商品価格の表示には細かいルールがあります。推し棚は価格を一切表示せず「Amazonで最新価格を見る」ボタンにしているので、価格のずれを心配する必要はありません。</li>
      </ul>
      <p><OfficialLink href="https://affiliate.amazon.co.jp/" /></p>

      <h2>ステップ4：リンクを棚に設定しよう</h2>
      <p>
        ASPで作った商品リンクのURLをコピーし、マイ棚エディタのアイテム編集画面にある「アフィリエイト・購入リンク」に貼り付けます。
        リンクの種類（Amazon／楽天市場／その他公式）を選ぶと、公開ページにそれぞれのボタンが表示されます。
      </p>

      <h2>ステップ5：PR表記について</h2>
      <p>
        2023年（令和5年）10月1日から、広告であることを隠した宣伝（ステルスマーケティング）が景品表示法の規制対象になりました。
        消費者庁は、「広告」「PR」などの表記で広告であることを明瞭に示す方法を例に挙げています。
      </p>
      <ul>
        <li>推し棚では、リンクを1つでも設定した棚の公開ページの最上部に「PR：本ページにはアフィリエイト広告が含まれています」が<strong>自動で表示され、消すことはできません</strong>。</li>
        <li>SNSで棚を紹介するときも、投稿の本文に「#PR」などをはっきり書きましょう。消費者庁のQ&amp;Aでは、本文ではなくリプライ（ツリー）だけに書くのは、通常、明瞭とはいえない場合が多いとされています。</li>
      </ul>
      <p>
        <a href="https://www.caa.go.jp/policies/policy/representation/fair_labeling/stealth_marketing/" target="_blank" rel="noopener noreferrer">
          消費者庁「ステルスマーケティングに関する景品表示法の規制」
        </a>
      </p>

      <h2>ステップ6：公開URLをシェアしよう</h2>
      <p>
        棚の公開URL（例：<code>/あなたのユーザー名</code>）を、SNSのプロフィールに貼りましょう。
        公開ページの「📸 SNSシェア用画像を保存」で、棚の画像も作れます。
      </p>
    </LegalPage>
  );
}
