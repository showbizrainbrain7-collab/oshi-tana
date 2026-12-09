import type { CSSProperties, ReactNode } from "react";
import type { PublicItem, ThemeId } from "@/lib/types";
import { themeDef } from "@/lib/themes";
import type { Combo, StandPiece } from "@/lib/compose";

/**
 * アイテム1個だけを大きく飾ったカード（縦 4:5）。
 * - combo なし … 棚のテーマの台・ニッチに飾る
 * - combo あり … 好きな背景と展示台を組み合わせて飾る
 * X に1個だけ投稿するとき用の画像と、アイテムのページの見出しに使う。
 * 大きさはすべて cqw（カードの幅に対する割合）なので、画面でも画像保存（幅 540px）でも同じ見た目になる。
 * html-to-image で撮るため、::before / ::after は使わず普通の要素で描く。
 */
export default function ItemStage({
  item,
  theme,
  username,
  pr,
  combo,
}: {
  item: PublicItem;
  theme: ThemeId;
  username: string;
  /** 有効な広告リンクがあるアイテムは PR 表記を入れる */
  pr: boolean;
  combo?: Combo | null;
}) {
  const stand = themeDef(theme).stand;

  const visual = item.imageUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={item.imageUrl} alt={item.name} className="item-stage-img" />
  ) : (
    <span className="item-stage-emoji" aria-hidden>
      {item.emoji ?? "📦"}
    </span>
  );

  const mark = (
    <>
      <span className="item-stage-mark">@{username} ・ 推し棚</span>
      {pr ? <span className="item-stage-pr">PR</span> : null}
    </>
  );

  const heading = (
    <div className="item-stage-heading">
      <p className="shelf-sub item-stage-cat">{item.category}</p>
      <p className="shelf-title item-stage-name">{item.name}</p>
    </div>
  );

  // ---- 背景 × 展示台の組み合わせ
  if (combo) {
    const { backdrop } = combo;
    return (
      <div className={`item-stage kind-combo${backdrop.dark ? " is-dark" : ""}`}>
        <div className="item-stage-photo item-stage-backdrop" style={{ backgroundImage: `url(${backdrop.src})` }} />
        {backdrop.floor ? null : <div className="item-stage-floorshade" />}
        {combo.stand ? (
          <PedestalScene piece={combo.stand} visual={visual} />
        ) : (
          <>
            <div className="item-stage-contact" style={{ bottom: "12cqw", width: "54cqw" }} />
            <div className="item-stage-box" style={{ bottom: "13cqw", height: "60cqw", left: "12cqw", right: "12cqw" }}>
              {visual}
            </div>
          </>
        )}
        {heading}
        {mark}
      </div>
    );
  }

  // ---- ニッチ・ケース：写真を全面に敷き、くぼみの床にアイテムを置く
  if (stand?.kind === "tile") {
    // 写真（480×540）をカード（4:5）の高さに合わせて敷くので、左右が少しはみ出る
    const photoW = 125 * (480 / 540); // cqw
    const offX = (100 - photoW) / 2;
    const { l, t, r, b } = stand.box;
    const box: CSSProperties = {
      left: `${offX + l * photoW}cqw`,
      width: `${(r - l) * photoW}cqw`,
      top: `${t * 125}cqw`,
      height: `${(b - t) * 125}cqw`,
    };
    return (
      <div className={`item-stage theme-${theme} kind-tile`}>
        <div className="item-stage-photo" style={{ backgroundImage: `url(${stand.src})` }} />
        <div className="item-stage-box" style={box}>
          {visual}
        </div>
        {stand.glass ? <div className="item-stage-photo item-stage-glass" style={{ backgroundImage: `url(${stand.src})` }} /> : null}
        <span className="item-stage-plate">{item.name}</span>
        {mark}
      </div>
    );
  }

  // ---- 台座のテーマ：壁と床を描き、台座の天板の中心にアイテムを載せる
  if (stand?.kind === "pedestal") {
    return (
      <div className={`item-stage theme-${theme} kind-pedestal light-${stand.light}`}>
        <div className="item-stage-wall" />
        <div className="item-stage-floor" />
        <PedestalScene piece={{ id: theme, label: "", ...stand }} visual={visual} />
        {heading}
        {mark}
      </div>
    );
  }

  // ---- 元からある3テーマ（ウッド・ガラス・ダーク）：棚板1枚にアイテムを載せる
  return (
    <div className={`item-stage shelf theme-${theme} kind-classic`}>
      <div className="item-stage-box" style={{ bottom: "27cqw", height: "56cqw", left: "14cqw", right: "14cqw" }}>
        {visual}
      </div>
      <div className="shelf-board item-stage-board" />
      {heading}
      {mark}
    </div>
  );
}

/** 台座と、その影と、天板に載せたアイテム */
function PedestalScene({ piece, visual }: { piece: StandPiece; visual: ReactNode }) {
  const size = 50; // 台座の画像の幅（cqw）
  const bottom = 13; // 台座の足元（カードの下端から, cqw）
  const rest = bottom + size * (1 - piece.top); // アイテムの底の高さ
  // 見出しの下（上端から 27cqw）までをアイテムに使う。低い台ほどアイテムを大きく見せられる
  const height = Math.min(56, 125 - 27 - rest);
  const width = Math.min(78, Math.max(size * piece.width * 0.92, height * 0.8));
  const right = piece.light === "right";
  return (
    <>
      <div
        className="item-stage-cast"
        style={{
          bottom: `${bottom - 0.5}cqw`,
          [right ? "right" : "left"]: "50%",
          transform: `skewX(${right ? 60 : -60}deg)`,
          transformOrigin: right ? "bottom right" : "bottom left",
          background: `linear-gradient(${right ? 270 : 90}deg, rgba(50,36,22,.55), rgba(50,36,22,.25) 50%, transparent)`,
        }}
      />
      <div className="item-stage-contact" style={{ bottom: `${bottom - 1.5}cqw` }} />
      <div
        className="item-stage-pedestal"
        style={{ width: `${size}cqw`, height: `${size}cqw`, bottom: `${bottom}cqw`, backgroundImage: `url(${piece.src})` }}
      />
      <div
        className="item-stage-box"
        style={{ bottom: `${rest}cqw`, height: `${height}cqw`, left: "50%", width: `${width}cqw`, transform: "translateX(-50%)" }}
      >
        {visual}
      </div>
    </>
  );
}
