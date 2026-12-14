import { WorkbenchClient } from "../components/WorkbenchClient";
import { buildPageMetadata } from "../lib/seo";

export const metadata = buildPageMetadata({
  path: "/studio",
  title: "AI 妆造台（Look Studio）",
  description: "交互式 1 图采样、3/8 步生成与领口搭配工作台。",
  noIndex: true,
});

export default function StudioPage() {
  return <WorkbenchClient defaultTab="studio" />;
}
