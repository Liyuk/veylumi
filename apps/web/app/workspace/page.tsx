import { WorkbenchClient } from "../components/WorkbenchClient";
import { buildPageMetadata } from "../lib/seo";

export const metadata = buildPageMetadata({
  path: "/workspace",
  title: "我的个人画室（Atelier）",
  description: "个人化妆包（Vanity）、历史妆容手账与隐私设置空间。",
  noIndex: true,
});

export default function WorkspacePage() {
  return <WorkbenchClient defaultTab="atelier" />;
}
