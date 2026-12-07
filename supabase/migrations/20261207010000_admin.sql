-- 推し棚：運営（管理者）向けの仕組み
-- ・管理者は admins 表に登録された人だけ（登録は Studio の SQL などで運営が手で行う）
-- ・管理者は通報を読み、対応状況とメモを書ける
-- ・管理者は問題のある棚を「非公開」にできる（持ち主には見えるが、公開ページは見つからなくなる）

-- =========================================================
-- 管理者
-- =========================================================
create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
-- ポリシーを作らない＝API からは誰も読み書きできない。判定は is_admin() 経由だけ
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public;
-- 公開ページ（未ログイン）の閲覧でも棚の RLS がこの関数を呼ぶので anon にも許可する。
-- 未ログインなら auth.uid() が null なので必ず false になる
grant execute on function public.is_admin() to anon, authenticated;

-- =========================================================
-- 通報：管理者だけが読める・対応状況を変えられる
-- =========================================================
alter table public.reports
  add column admin_note text not null default '' check (char_length(admin_note) <= 1000),
  add column handled_at timestamptz;

create policy "admins read reports" on public.reports for select to authenticated
  using ((select public.is_admin()));
create policy "admins update reports" on public.reports for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
grant select on public.reports to authenticated;
grant update (status, admin_note, handled_at) on public.reports to authenticated;

-- =========================================================
-- 棚の非公開（運営による対応）
-- =========================================================
alter table public.shelves
  add column hidden boolean not null default false,
  add column hidden_reason text not null default '' check (char_length(hidden_reason) <= 200);

-- 非公開の棚は、持ち主と管理者にしか見えない
drop policy "shelves are public" on public.shelves;
create policy "shelves are public unless hidden" on public.shelves for select
  using (not hidden or owner_id = (select auth.uid()) or (select public.is_admin()));

-- アイテムも、棚が見える人にだけ見える（shelves の RLS が中の問い合わせにも効く）
drop policy "items are public" on public.items;
create policy "items visible with shelf" on public.items for select
  using (exists (select 1 from public.shelves s where s.id = shelf_id));

-- 持ち主は hidden を変えられない（列の update 権限は username などだけ）。変えるのはこの関数だけ
create or replace function public.admin_set_shelf_hidden(uname text, hide boolean, reason text default '')
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  update public.shelves
     set hidden = hide,
         hidden_reason = case when hide then left(coalesce(reason, ''), 200) else '' end
   where username = lower(uname);
  if not found then
    raise exception 'shelf not found' using errcode = 'P0002';
  end if;
end $$;
revoke all on function public.admin_set_shelf_hidden(text, boolean, text) from public, anon;
grant execute on function public.admin_set_shelf_hidden(text, boolean, text) to authenticated;
