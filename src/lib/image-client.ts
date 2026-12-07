// ブラウザ側の画像処理（縮小・背景切り抜き・余白トリミング）。
// 切り抜きは @imgly/background-removal をブラウザ内で動かすので、画像はサーバーや外部 AI に送られない。
// （AI モデルのファイルだけは初回に IMG.LY の配信サーバーから読み込み、以降はブラウザにキャッシュされる）

const MAX_SIDE = 1200;

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("画像の変換に失敗しました"))), type, quality),
  );
}

/** 大きすぎる写真（スマホのカメラは 4000px 超）を縮小する。向き（EXIF）も補正される */
export async function resizeImage(file: Blob): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  // 透過を残せるよう PNG ではなく WebP（透過対応・軽い）で保存
  return canvasToBlob(canvas, "image/webp", 0.9);
}

export type BgProgress = { phase: "download" | "process"; percent: number };

/** 背景を透明にした画像を返す */
export async function removeBackgroundInBrowser(
  image: Blob,
  onProgress?: (p: BgProgress) => void,
): Promise<Blob> {
  const { removeBackground } = await import("@imgly/background-removal");
  const out = await removeBackground(image, {
    model: "isnet_fp16",
    output: { format: "image/png" },
    progress: (key, current, total) => {
      const percent = total ? Math.round((current / total) * 100) : 0;
      onProgress?.({ phase: key.startsWith("fetch") ? "download" : "process", percent });
    },
  });
  return trimTransparent(out);
}

/** 透明な余白を切り落とす（棚に置いたとき、物が棚板にちゃんと乗って見えるように） */
async function trimTransparent(blob: Blob): Promise<Blob> {
  const bmp = await createImageBitmap(blob);
  const { width: w, height: h } = bmp;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0);
  bmp.close();
  const data = ctx.getImageData(0, 0, w, h).data;
  let top = h, left = w, right = -1, bottom = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 12) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  if (right < 0) return blob; // 全部透明だったときはそのまま
  const pad = 4;
  left = Math.max(0, left - pad);
  top = Math.max(0, top - pad);
  const cw = Math.min(w, right + pad + 1) - left;
  const ch = Math.min(h, bottom + pad + 1) - top;
  const out = document.createElement("canvas");
  out.width = cw;
  out.height = ch;
  out.getContext("2d")!.drawImage(canvas, left, top, cw, ch, 0, 0, cw, ch);
  return canvasToBlob(out, "image/webp", 0.92);
}
