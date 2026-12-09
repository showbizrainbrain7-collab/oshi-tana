// データ型の定義。
// 後で Supabase(PostgreSQL) に移すとき、このまま 1 テーブル = 1 型 で対応させる想定。

export type ThemeId =
  | "wood"
  | "glass"
  | "dark"
  | "pedestal"
  | "hex"
  | "cube"
  | "cylinder"
  | "arch"
  | "whitebox"
  | "led"
  | "acrylic";

export type LinkType = "amazon" | "rakuten" | "other";

export type AffiliateLink = {
  type: LinkType;
  url: string;
};

/** 保存用（本人だけが見るデータ。priceMemo を含む） */
export type Item = {
  id: string;
  name: string;
  category: string;
  tags: string[];
  /** 切り抜き済み画像の URL。無ければ emoji を表示 */
  imageUrl?: string | null;
  /** 画像の保存場所（Storage 内のパス。差し替え・削除用） */
  imagePath?: string | null;
  /** 画像が無いダミー用の絵文字 */
  emoji?: string | null;
  /** お気に入りポイント・使用感レビュー */
  review: string;
  /** 購入価格メモ（非公開。公開ページには絶対に出さない） */
  priceMemo?: number | null;
  affiliate?: AffiliateLink | null;
  createdAt: string;
};

export type Shelf = {
  /** 棚の ID（Supabase の行 ID。見本データでは省略） */
  id?: string;
  /** 持ち主のユーザー ID。見本の棚（/demo）は null で、誰も編集できない */
  ownerId: string | null;
  username: string;
  displayName: string;
  bio: string;
  theme: ThemeId;
  items: Item[];
  /** 運営が非公開にした棚（持ち主と管理者だけが見られる） */
  hidden?: boolean;
  hiddenReason?: string;
};

/** 公開用（priceMemo を型レベルで持たない） */
export type PublicItem = Omit<Item, "priceMemo" | "imagePath">;

export type PublicShelf = Omit<Shelf, "items" | "ownerId" | "id" | "hidden" | "hiddenReason"> & { items: PublicItem[] };

/** ログインしている本人の情報（パスワード関連は含めない） */
export type SessionUser = { id: string; email: string };
