import type { ReactNode } from "react";
import { BRAND_VISUALS } from "../lib/assets";
import { buildPageMetadata } from "../lib/seo";

export const metadata = buildPageMetadata({
  path: "/shade-lab",
  title: "平替实验室：CIELAB ΔE 双色差实时比对",
  description:
    "输入任意彩妆色号即时计算跨品牌 CIELAB ΔE76 色差、相似度百分比、中美官旗价差以及双单品并排明度/红黄轴偏移对比。",
  keywords: ["化妆品平替对比", "CIELAB ΔE 计算", "中美价格对比", "色号相似度实验室"],
  image: BRAND_VISUALS.heroSwatches,
  imageAlt: "Velvety cosmetic swatches on warm porcelain",
});

export default function ShadeLabLayout({ children }: { children: ReactNode }) {
  return children;
}
