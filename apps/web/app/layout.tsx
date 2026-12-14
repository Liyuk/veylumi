import "@radix-ui/themes/styles.css";
import "./brand.css";
import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Veylumi — Personal Beauty & Shade Intelligence",
  description:
    "Personal AI makeup lookbook, CIELAB ΔE shade dupe matching, and dual-market (CN/US) cosmetic curation.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
