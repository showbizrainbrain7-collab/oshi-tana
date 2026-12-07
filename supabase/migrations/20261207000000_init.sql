-- 推し棚：初期スキーマ
-- 方針：書き込みの権限チェックは RLS（行レベルセキュリティ）で DB 自身に持たせる。
--       アプリのサーバーはログイン中の本人の権限で DB を触る（管理者キーは使わない）。

-- =========================================================
-- 棚（1ユーザー1つ。owner_id が null の棚は見本で、誰も編集できない）
-- =========================================================
create table public.shelves (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid unique references auth.users (id) on delete cascade,
  username     text not null unique check (username ~ '^[a-z0-9_-]{3,30}$'),
  display_name text not null check (char_length(display_name) between 1 and 40),
  bio          text not null default '' check (char_length(bio) <= 120),
  theme        text not null default 'wood' check (theme in ('wood', 'glass', 'dark')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- URL に使えない予約語（アプリ側の RESERVED_USERNAMES と同じ）
alter table public.shelves add constraint shelves_username_not_reserved check (
  username not in ('editor','api','uploads','terms','legal','guide','report','admin','login','signup',
                   'logout','account','settings','about','help','auth','forgot','reset-password')
);

-- =========================================================
-- アイテム（公開してよい項目だけ。価格メモは別テーブル）
-- =========================================================
create table public.items (
  id             uuid primary key default gen_random_uuid(),
  shelf_id       uuid not null references public.shelves (id) on delete cascade,
  name           text not null check (char_length(name) between 1 and 60),
  category       text not null default '' check (char_length(category) <= 30),
  tags           text[] not null default '{}' check (cardinality(tags) <= 8),
  image_path     text,          -- Storage の item-images バケット内のパス
  emoji          text,          -- 見本の棚用
  review         text not null default '' check (char_length(review) <= 2000),
  affiliate_type text check (affiliate_type in ('amazon', 'rakuten', 'other')),
  affiliate_url  text check (affiliate_url ~ '^https?://' and char_length(affiliate_url) <= 2000),
  created_at     timestamptz not null default now(),
  check ((affiliate_url is null) = (affiliate_type is null))
);
create index items_shelf_id_idx on public.items (shelf_id, created_at);

-- =========================================================
-- 価格メモ（本人だけが読める。公開ページからは絶対に読めない）
-- =========================================================
create table public.item_private (
  item_id    uuid primary key references public.items (id) on delete cascade,
  owner_id   uuid not null references auth.users (id) on delete cascade,
  price_memo integer check (price_memo between 0 and 100000000)
);

-- =========================================================
-- 不適切コンテンツの報告（誰でも送れるが、読めるのは運営だけ）
-- =========================================================
create table public.reports (
  id         uuid primary key default gen_random_uuid(),
  target     text not null check (char_length(target) between 1 and 200),
  reason     text not null check (reason in ('copyright','adult','illegal','stealth','harassment','dangerous-link','other')),
  detail     text not null default '' check (char_length(detail) <= 2000),
  email      text check (char_length(email) <= 200),
  status     text not null default 'open' check (status in ('open', 'resolved', 'rejected')),
  created_at timestamptz not null default now()
);

-- =========================================================
-- 安全設計①②を DB でも強制する
-- アプリの検査をすり抜けても、条件を満たさないリンクは保存できない
-- =========================================================
create or replace function public.enforce_affiliate_rules() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  item_count integer;
  review_chars integer;
begin
  if new.affiliate_url is null then
    return new;
  end if;
  select count(*) into item_count from public.items where shelf_id = new.shelf_id and id <> new.id;
  if tg_op = 'UPDATE' then
    item_count := item_count + 1; -- 編集中のアイテム自身も数える
  end if;
  if item_count < 5 then
    raise exception 'affiliate locked: need 5 items (now %)', item_count using errcode = 'P0001';
  end if;
  review_chars := char_length(regexp_replace(new.review, '\s', '', 'g'));
  if review_chars < 100 then
    raise exception 'affiliate locked: review needs 100 chars (now %)', review_chars using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger items_enforce_affiliate_rules
  before insert or update on public.items
  for each row execute function public.enforce_affiliate_rules();

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger shelves_touch before update on public.shelves for each row execute function public.touch_updated_at();

-- =========================================================
-- 新規登録と同時に棚を作る（ユーザー名が使用済みなら登録ごと失敗させる）
-- =========================================================
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  uname text := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
begin
  insert into public.shelves (owner_id, username, display_name)
  values (new.id, uname, uname || 'の棚');
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 登録前のユーザー名チェック用（使用済みなら true）。ログイン前でも呼べる
create or replace function public.username_taken(uname text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.shelves where username = lower(uname));
$$;

-- 退会：本人のアカウントを消す（棚・アイテム・価格メモは cascade で消える）
-- 画像ファイルはアプリ側で先に Storage から消しておく
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
revoke all on function public.username_taken(text) from public;
grant execute on function public.username_taken(text) to anon, authenticated;
revoke all on function public.enforce_affiliate_rules() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- =========================================================
-- RLS
-- =========================================================
alter table public.shelves enable row level security;
alter table public.items enable row level security;
alter table public.item_private enable row level security;
alter table public.reports enable row level security;

-- 棚：誰でも読める（公開ページ）。書けるのは本人だけ
create policy "shelves are public" on public.shelves for select using (true);
create policy "owner updates shelf" on public.shelves for update
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
-- 作成は登録時のトリガーだけ、削除は退会（cascade）だけなので insert/delete のポリシーは作らない

-- アイテム：誰でも読める。書けるのは棚の持ち主だけ
create policy "items are public" on public.items for select using (true);
create policy "owner inserts items" on public.items for insert
  with check (exists (select 1 from public.shelves s where s.id = shelf_id and s.owner_id = (select auth.uid())));
create policy "owner updates items" on public.items for update
  using (exists (select 1 from public.shelves s where s.id = shelf_id and s.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.shelves s where s.id = shelf_id and s.owner_id = (select auth.uid())));
create policy "owner deletes items" on public.items for delete
  using (exists (select 1 from public.shelves s where s.id = shelf_id and s.owner_id = (select auth.uid())));

-- 価格メモ：本人だけが読み書きできる
create policy "owner reads price" on public.item_private for select using (owner_id = (select auth.uid()));
create policy "owner writes price" on public.item_private for insert
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.items i join public.shelves s on s.id = i.shelf_id
                where i.id = item_id and s.owner_id = (select auth.uid()))
  );
create policy "owner updates price" on public.item_private for update
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "owner deletes price" on public.item_private for delete using (owner_id = (select auth.uid()));

-- 報告：誰でも送れる。読む・変えるのは運営（管理画面 or service role）だけ
create policy "anyone can report" on public.reports for insert to anon, authenticated with check (status = 'open');

-- 列単位でも絞る（報告の status などを送信者が勝手に決められないように）
revoke insert, update on public.reports from anon, authenticated;
grant insert (target, reason, detail, email) on public.reports to anon, authenticated;
revoke insert on public.shelves from anon, authenticated;
revoke update on public.shelves from anon, authenticated;
grant update (username, display_name, bio, theme) on public.shelves to authenticated;

-- =========================================================
-- 画像置き場（公開読み取り。アップロードは自分のフォルダにだけ）
-- パスは「<ユーザーID>/<ファイル名>」
-- =========================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('item-images', 'item-images', true, 8 * 1024 * 1024, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy "users upload own images" on storage.objects for insert to authenticated
  with check (bucket_id = 'item-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "users delete own images" on storage.objects for delete to authenticated
  using (bucket_id = 'item-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "users list own images" on storage.objects for select to authenticated
  using (bucket_id = 'item-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
