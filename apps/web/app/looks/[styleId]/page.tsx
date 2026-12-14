import { STYLE_ANCHOR_META, type StyleAnchor } from "../../../../../packages/domain";
import { LookStyleDetailClient } from "./LookStyleDetailClient";

export function generateStaticParams() {
  return (Object.keys(STYLE_ANCHOR_META) as StyleAnchor[]).map((styleId) => ({
    styleId,
  }));
}

export default async function LookStyleDetailPage({
  params,
}: {
  params: Promise<{ styleId: string }> | { styleId: string };
}) {
  const resolved = await params;
  return <LookStyleDetailClient styleId={resolved.styleId as StyleAnchor} />;
}
