import { BRAND_VISUALS } from "../lib/assets";
import { BEAUTY_SPUS, buildPageMetadata } from "../lib/seo";
import { DupesHubClient } from "./DupesHubClient";

export const metadata = buildPageMetadata({
  path: "/dupes",
  title: `${BEAUTY_SPUS.length} 个彩妆系列平替全库（CIELAB ΔE 跨品牌对照与中美渠道价）`,
  description: `按底妆、腮红、唇釉、眼影、定妆与修容浏览 ${BEAUTY_SPUS.length} 个官方彩妆 SPU 的独立平替矩阵，查看 CIELAB ΔE76 色差、相似度与中美官方渠道省钱比例。`,
  keywords: ["化妆品平替汇总", "CIELAB ΔE 平替榜", "中美官网价差", "fwee 平替", "Rare Beauty 平替"],
  image: BRAND_VISUALS.heroSwatches,
  imageAlt: `Veylumi ${BEAUTY_SPUS.length} beauty dupe benchmark swatches`,
});

export default function DupesHubPage() {
  return <DupesHubClient />;
}
