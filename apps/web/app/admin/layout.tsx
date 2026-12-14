import type { ReactNode } from "react";
import { buildPageMetadata } from "../lib/seo";

export const metadata = buildPageMetadata({
  path: "/admin",
  title: "Catalog Health & Telemetry (Internal)",
  description: "Internal catalog health and telemetry inspection route.",
  noIndex: true,
});

export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
