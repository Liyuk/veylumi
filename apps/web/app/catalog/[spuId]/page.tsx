import { spus } from "../../catalog-data";
import { SpuDetailClient } from "./SpuDetailClient";

export function generateStaticParams() {
  return spus.map((spu) => ({ spuId: spu.spuId }));
}

export default async function SpuDetailPage({
  params,
}: {
  params: Promise<{ spuId: string }> | { spuId: string };
}) {
  const resolved = await params;
  return <SpuDetailClient spuId={resolved.spuId} />;
}
