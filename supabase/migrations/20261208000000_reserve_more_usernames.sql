-- URL に使うページが増えたので、ユーザー名の予約語を足す（アプリ側の RESERVED_USERNAMES と同じ）
--   /source（ソースコードとライセンス）、/opengraph-image（SNS 用の画像）など
alter table public.shelves drop constraint shelves_username_not_reserved;
alter table public.shelves add constraint shelves_username_not_reserved check (
  username not in ('editor','api','uploads','terms','legal','guide','report','admin','login','signup',
                   'logout','account','settings','about','help','auth','forgot','reset-password',
                   'source','licenses','opengraph-image','twitter-image')
);
