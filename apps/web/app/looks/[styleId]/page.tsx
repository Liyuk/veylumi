import type { Metadata } from "next";
import { STYLE_ANCHOR_META, type StyleAnchor } from "../../../../../packages/domain";
import { buildPageMetadata, buildStyleLookSeoBundle } from "../../lib/seo";
import { LookStyleDetailClient } from "./LookStyleDetailClient";

export function generateStaticParams() {
  return (Object.keys(STYLE_ANCHOR_META) as StyleAnchor[]).map((styleId) => ({
    styleId,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ styleId: string }> | { styleId: string };
}): Promise<Metadata> {
  const resolved = await params;
  const bundle = buildStyleLookSeoBundle(resolved.styleId as StyleAnchor);
  return buildPageMetadata({
    path: `/looks/${bundle.styleAnchor}`,
    title: bundle.title,
    description: bundle.description,
    keywords: bundle.keywords,
    image: bundle.image,
    imageAlt: bundle.meta.nameEn,
  });
}

export default async function LookStyleDetailPage({
  params,
}: {
  params: Promise<{ styleId: string }> | { styleId: string };
}) {
  const resolved = await params;
  return <LookStyleDetailClient styleId={resolved.styleId as StyleAnchor} />;
}
