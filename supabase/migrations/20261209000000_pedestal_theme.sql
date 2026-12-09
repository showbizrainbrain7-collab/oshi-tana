-- 棚のテーマに、写真素材を使う台座・ニッチ・ケースのテーマを追加する
alter table public.shelves drop constraint shelves_theme_check;
alter table public.shelves
  add constraint shelves_theme_check check (theme in (
    'wood', 'glass', 'dark',
    'pedestal', 'hex', 'cube', 'cylinder',
    'arch', 'whitebox', 'led', 'acrylic'
  ));
