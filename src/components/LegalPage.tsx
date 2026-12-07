import type { ReactNode } from "react";

/** 規約・ガイドなど文章ページの共通レイアウト */
export default function LegalPage({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">{title}</h1>
      {lead ? <div className="mt-3 text-sm leading-7 text-muted">{lead}</div> : null}
      <div className="legal mt-8">{children}</div>
    </article>
  );
}
