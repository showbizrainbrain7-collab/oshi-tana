"use client";

/**
 * 画面の一部を PNG にして、スマホは共有シート（写真に保存・X などに直接投稿）、
 * PC はダウンロードで渡す。棚全体の画像とアイテム1個の画像の両方で使う。
 */
export async function saveNodeAsImage(
  node: HTMLElement,
  { fileName, title, backgroundColor }: { fileName: string; title: string; backgroundColor?: string },
): Promise<void> {
  const { toBlob } = await import("html-to-image");
  const blob = await toBlob(node, { pixelRatio: 2, backgroundColor, cacheBust: false });
  if (!blob) throw new Error("画像を作れませんでした");
  const file = new File([blob], fileName, { type: "image/png" });

  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  if (isTouch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return;
    } catch (e) {
      if ((e as Error).name === "AbortError") return; // 利用者が閉じた
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** X（旧 Twitter）の投稿画面を開く URL。本文と、カード画像が出るアイテムのページ URL を入れる */
export function xPostUrl(text: string, url: string): string {
  const q = new URLSearchParams({ text, url });
  return `https://x.com/intent/post?${q.toString()}`;
}
