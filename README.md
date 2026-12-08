# 推し棚（oshi-tana）

好きなアイテムの写真を切り抜いて「デジタル棚」に並べ、専用URLで公開できる Web アプリ（MVP）。

- アプリ: Next.js 16（App Router）/ TypeScript / Tailwind
- データ・ログイン・画像: Supabase（Postgres + Auth + Storage）

## ローカルでの起動

Docker Desktop を起動しておいてから（ローカルの PowerShell で）:

```powershell
npm.cmd run db:start
```

```powershell
npm.cmd run dev
```

http://localhost:8250 で開きます。止めるときは `npm.cmd run db:stop`。

| 用途 | URL |
| --- | --- |
| アプリ | http://localhost:8250 |
| Supabase API | http://127.0.0.1:55321 |
| Supabase Studio（DB の中身を見る） | http://127.0.0.1:55323 |
| Mailpit（送られたメールを見る） | http://127.0.0.1:55324 |

ローカルではメールは外に送られず、すべて Mailpit に届きます。新規登録の確認メールやパスワード再設定メールはここで開いてください。

DB をまっさら（見本の `/demo` 棚だけ）に戻すとき: `npm.cmd run db:reset`

### 環境変数（`.env.local`）

`.env.example` をコピーして作ります。ローカルの値は `npx supabase@3.5.0 status` で確認できます。

- `SUPABASE_URL` … Supabase の URL
- `SUPABASE_PUBLISHABLE_KEY` … 公開用キー（publishable / anon）。**service_role キーは使いません**
- `SITE_URL` … このアプリの URL（メールのリンク先に使う）

## データの持ち方

- `supabase/migrations/` … テーブル・権限（RLS）・ルール
  - `shelves`（棚。1ユーザー1つ）/ `items`（アイテム）/ `item_private`（価格メモ。本人しか読めない）/ `reports`（通報。管理者だけが読める）
  - アフィリエイトの条件（5個以上・レビュー100字以上）は DB のトリガーでも強制
  - 登録時に棚を自動で作るトリガー、退会用の `delete_my_account()`
- `supabase/seed.sql` … 見本の `/demo` 棚
- `admins` 表に入っている人が管理者（`/admin` で通報の確認・棚の非公開ができる）。非公開の棚は持ち主と管理者以外からは見えない
- 画像は Storage の `item-images` バケット（`<ユーザーID>/` フォルダに本人だけが置ける。8MB・PNG/JPEG/WebP）
- メール文面は `supabase/templates/`

## 公開まわり

- SNS で棚の URL を貼ると、棚の絵（`/<ユーザー名>/opengraph-image`、1200×630）と棚の名前が出ます。画像の中の文字は英数字だけ（日本語フォントを積まないため）。棚の名前は og:title 側に出ます
- 非公開・存在しない棚は、推し棚の共通の絵になります
- `robots.txt` でエディタ・管理画面・API などを検索対象から外し、`sitemap.xml` には運営のページと `/demo` だけを載せています（利用者の棚は一覧として配らない）
- 全ページに安全用のヘッダー（iframe 埋め込み禁止など）を付けています（`next.config.ts`）
- 本番では `SITE_URL` を本番の URL にしてください（OGP 画像・サイトマップの URL に使われます）

## 管理者（通報の確認・棚の非公開）

管理者はアプリの画面からは増やせません。Studio の SQL Editor で、登録済みのアカウントを指定して追加します。

```sql
insert into public.admins (user_id)
select id from auth.users where email = '運営のメールアドレス';
```

ログインするとヘッダーに「管理」が出て、`/admin` で通報を見られます。管理者以外が開くと「ページが見つかりません」になります。

- 棚を非公開にすると、公開ページは「見つかりません」になり、持ち主のエディタに理由が表示されます（持ち主は編集はできるが、自分で公開には戻せない）
- 画像ファイルの URL は非公開中も残ります。権利侵害などで完全に消す必要があるときは、Studio の Storage から該当ファイルを削除してください

## 本番の Supabase に載せるとき

1. Supabase でプロジェクトを作り、`npx supabase@3.5.0 link` → `npx supabase@3.5.0 db push` でテーブルを作る
2. Authentication → URL Configuration の Site URL と Redirect URLs に本番の URL を入れる
3. Authentication → Email Templates に `supabase/templates/` の2通（確認・再設定）を貼る（リンクは `{{ .SiteURL }}/auth/confirm?token_hash=...` 形式のまま）
4. 本番用のメール送信（SMTP）を設定する（標準の送信は回数がかなり少ないため）
5. ホスティング側に 3 つの環境変数を設定する
6. 運営のアカウントで登録してから、上の SQL で管理者に追加する

## 開発用テストアカウント

ローカル確認用のアカウント（一般ユーザー tester・管理者 moderator）の情報は、公開しないファイル `LOCAL_ACCOUNTS.local.md` に書いてあります（git に入りません）。
ローカルの Supabase にだけあり、`db:reset` すると消えます。

## ライセンス

推し棚は [GNU AGPL v3](LICENSE.md)（またはそれ以降のバージョン）で公開しています。
改変したものをネット上のサービスとして動かす場合は、その利用者にも改変後のソースコードを公開する必要があります。
サイトの「ソースコード」ページ（`/source`）に公開場所を出すため、環境変数 `SOURCE_URL` に公開リポジトリの URL を入れてください。（このページはビルド時に作られるので、値を変えたらビルドし直す）

Copyright (C) 2026 showbizrainbrain7-collab

使っている部品のライセンスは [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md) にまとめています（部品を変えたら `npm run licenses` で作り直す）。
