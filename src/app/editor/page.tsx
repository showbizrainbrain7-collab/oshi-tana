import type { Metadata } from "next";
import EditorApp from "@/components/editor/EditorApp";

export const metadata: Metadata = {
  title: "マイ棚エディタ — 推し棚",
  robots: { index: false },
};

export default function EditorPage() {
  return <EditorApp />;
}
