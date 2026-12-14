import type { ReactNode } from "react";
import { BRAND_VISUALS } from "../lib/assets";
import { buildPageMetadata } from "../lib/seo";

export const metadata = buildPageMetadata({
  path: "/how-it-works",
  title: "一图上手：1 张自然光照采样 & Findation 色号逻辑",
  description:
    "了解如何拍摄窗边自然光参考照，以及浏览器本地 Canvas 如何用 80% 实测彩妆匹配 + 20% 面周领口与五金协调生成专属妆容方案。",
  keywords: ["自然光自拍采样", "CIELAB 肤色识别", "Findation 平替逻辑", "面周领口色调"],
  image: BRAND_VISUALS.guideOnePhoto,
  imageAlt: "One sunlit natural-light photo vanity setup",
});

export default function HowItWorksLayout({ children }: { children: ReactNode }) {
  return children;
}
