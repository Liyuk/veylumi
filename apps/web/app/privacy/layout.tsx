import type { ReactNode } from "react";
import { BRAND_VISUALS } from "../lib/assets";
import { buildPageMetadata } from "../lib/seo";

export const metadata = buildPageMetadata({
  path: "/privacy",
  title: "隐私白皮书：本地计算、3 天自动销毁与 AI 反幻觉",
  description:
    "详细透明说明 Veylumi 如何将人脸样本保留在浏览器 Canvas 内存中并即时丢弃原图、3 天本地缩略图自动清理以及 100% 目录防虚构承诺。",
  keywords: ["Veylumi 隐私白皮书", "零上传肤色测试", "BYOK 会话销毁", "AI 反幻觉"],
  image: BRAND_VISUALS.heroPortrait,
  imageAlt: "Veylumi zero-storage privacy whitepaper",
});

export default function PrivacyLayout({ children }: { children: ReactNode }) {
  return children;
}
