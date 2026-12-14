import type { Metadata } from "next";
import { spus } from "../../catalog-data";
import { buildPageMetadata, buildSpuSeoBundle } from "../../lib/seo";
import { SpuDetailClient } from "./SpuDetailClient";

export function generateStaticParams() {
  return spus.map((spu) => ({ spuId: spu.spuId }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ spuId: string }> | { spuId: string };
}): Promise<Metadata> {
  const resolved = await params;
  const bundle = buildSpuSeoBundle(resolved.spuId);
  if (!bundle) {
    return buildPageMetadata({
      path: `/catalog/${resolved.spuId}`,
      title: "Product Shade Guide",
      description: "Verified Veylumi beauty shade and dual-market pricing.",
    });
  }
  return buildPageMetadata({
    path: `/catalog/${bundle.spu.spuId}`,
    title: bundle.title,
    description: bundle.description,
    keywords: bundle.keywords,
    image: bundle.image,
    imageAlt: `${bundle.spu.brand} ${bundle.spu.name}`,
  });
}

export default async function SpuDetailPage({
  params,
}: {
  params: Promise<{ spuId: string }> | { spuId: string };
}) {
  const resolved = await params;
  return <SpuDetailClient spuId={resolved.spuId} />;
}
