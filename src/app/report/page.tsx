import { Suspense } from "react";
import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import ReportForm from "@/components/ReportForm";

export const metadata: Metadata = { title: "不適切なコンテンツの報告 — 推し棚" };

export default function ReportPage() {
  return (
    <LegalPage
      title="不適切なコンテンツの報告"
      lead="利用規約に違反していると思われる棚を見つけた場合は、このフォームからお知らせください。内容を確認し、必要に応じて非公開・削除などの対応を行います。個別の対応結果はお知らせできない場合があります。"
    >
      <Suspense>
        <ReportForm />
      </Suspense>
    </LegalPage>
  );
}
