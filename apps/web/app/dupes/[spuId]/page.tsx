import type { Metadata } from "next";
import { BEAUTY_SPUS, buildDupePageBundle, buildPageMetadata } from "../../lib/seo";
import { DupeDetailClient } from "./DupeDetailClient";

export function generateStaticParams() {
  return BEAUTY_SPUS.map((spu) => ({ spuId: spu.spuId }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ spuId: string }> | { spuId: string };
}): Promise<Metadata> {
  const resolved = await params;
  const bundle = buildDupePageBundle(resolved.spuId);
  if (!bundle) {
    return buildPageMetadata({
      path: `/dupes/${resolved.spuId}`,
      title: "Shade Dupe Matrix",
      description: "Cross-brand CIELAB ΔE comparison matrix.",
    });
  }
  return buildPageMetadata({
    path: `/dupes/${bundle.spu.spuId}`,
    title: bundle.title,
    description: bundle.description,
    keywords: bundle.keywords,
    image: bundle.image,
    imageAlt: `${bundle.spu.brand} ${bundle.spu.name} Dupe Guide`,
  });
}

export default async function DupeDetailPage({
  params,
}: {
  params: Promise<{ spuId: string }> | { spuId: string };
}) {
  const resolved = await params;
  return <DupeDetailClient spuId={resolved.spuId} />;
}
