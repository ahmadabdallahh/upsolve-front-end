import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SharedReportView } from "@/features/report/components/shared-report-view";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const t = await getTranslations("SharedReport");
  const { token } = await params;
  const title = t("eyebrow");
  const description = t("description");
  const image = `/shared/${token}/opengraph-image`;
  return {
    title,
    description,
    robots: { index: false },
    openGraph: {
      title,
      description,
      type: "article",
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function SharedReportPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <SharedReportView token={token} />;
}
