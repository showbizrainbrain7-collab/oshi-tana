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
            <div className="item-stage-contact" style={{ bottom: "9cqw", width: "64cqw" }} />
            <div className="item-stage-box" style={{ bottom: "10cqw", height: "90cqw", left: "6cqw", right: "6cqw" }}>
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
    // 寄りの構図：写真（480×540）を拡大し、くぼみが横いっぱい・床が下から 13cqw にくるように敷く
    const { l, t, r, b } = stand.box;
    const photoW = 92 / (r - l); // くぼみの幅がカードの 92% になる大きさ（cqw）
    const photoH = photoW * (540 / 480);
    const photoLeft = 50 - ((l + r) / 2) * photoW;
    const photoTop = 125 - 13 - b * photoH;
    const photo: CSSProperties = { left: `${photoLeft}cqw`, top: `${photoTop}cqw`, width: `${photoW}cqw`, height: `${photoH}cqw` };
    const box: CSSProperties = {
      left: `${photoLeft + l * photoW}cqw`,
      width: `${(r - l) * photoW}cqw`,
      top: `${Math.max(photoTop + t * photoH, 4)}cqw`,
      bottom: "13cqw",
    };
    return (
      <div className={`item-stage theme-${theme} kind-tile`}>
        <div className="item-stage-niche" style={{ ...photo, backgroundImage: `url(${stand.src})` }} />
        <div className="item-stage-box" style={box}>
          {visual}
        </div>
        {stand.glass ? <div className="item-stage-niche item-stage-glass" style={{ ...photo, backgroundImage: `url(${stand.src})` }} /> : null}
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
      <div className="item-stage-box" style={{ bottom: "19cqw", height: "82cqw", left: "6cqw", right: "6cqw" }}>
        {visual}
      </div>
      <div className="shelf-board item-stage-board" />
      {heading}
      {mark}
    </div>
  );
}

/**
 * 台座と、その影と、天板に載せたアイテム。
 * アイテムが主役なので「寄り」の構図にする：台座を大きく描き、天板（アイテムの底）がどの台でも
 * 同じ高さ（下から REST cqw）にくるようにそろえる。背の高い台座は下がカードの外にはみ出る。
 */
const REST = 30; // アイテムの底の高さ（カードの下端から, cqw）
const PED_SIZE = 84; // 台座の画像の幅（cqw）

function PedestalScene({ piece, visual }: { piece: StandPiece; visual: ReactNode }) {
  const bottom = REST - PED_SIZE * (1 - piece.top); // 台座の画像の下端（マイナスならカードの外）
  const height = 125 - 23 - REST; // 見出しの下までアイテムに使う
  const width = Math.min(86, Math.max(PED_SIZE * piece.width * 0.95, height * 0.8));
  const right = piece.light === "right";
  const footVisible = bottom > -2; // 足元が見えるときだけ床の影を描く
  return (
    <>
      {footVisible ? (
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
          <div className="item-stage-contact" style={{ bottom: `${bottom - 1.5}cqw`, width: `${PED_SIZE * piece.width}cqw` }} />
        </>
      ) : null}
      <div
        className="item-stage-pedestal"
        style={{ width: `${PED_SIZE}cqw`, height: `${PED_SIZE}cqw`, bottom: `${bottom}cqw`, backgroundImage: `url(${piece.src})` }}
      />
      <div
        className="item-stage-box"
        style={{ bottom: `${REST}cqw`, height: `${height}cqw`, left: "50%", width: `${width}cqw`, transform: "translateX(-50%)" }}
      >
        {visual}
      </div>
    </>
  );
}
