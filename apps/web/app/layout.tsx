import "@radix-ui/themes/styles.css";
import "./brand.css";
import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { BRAND_VISUALS } from "./lib/assets";
import {
  absoluteAssetUrl,
  canonicalUrl,
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE,
  SITE_NAME,
  SITE_URL,
} from "./lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(`${SITE_URL}/`),
  title: {
    default: DEFAULT_TITLE,
    template: "%s | Veylumi",
  },
  description: DEFAULT_DESCRIPTION,
  keywords: [
    "Veylumi",
    "AI 妆容推荐",
    "色号匹配",
    "化妆品平替",
    "CIELAB ΔE",
    "日韩妆容教程",
    "Beauty Shade Dupe Finder",
    "Personal Undertone Calibration",
  ],
  alternates: {
    canonical: canonicalUrl("/"),
  },
  robots: {
    index: true,
    follow: true,
    "max-snippet": -1,
    "max-image-preview": "large",
    "max-video-preview": -1,
  },
  openGraph: {
    type: "website",
    url: canonicalUrl("/"),
    siteName: SITE_NAME,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    locale: "zh_CN",
    alternateLocale: ["en_US"],
    images: [
      {
        url: absoluteAssetUrl(BRAND_VISUALS.heroPortrait),
        alt: DEFAULT_TITLE,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [absoluteAssetUrl(BRAND_VISUALS.heroPortrait)],
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    shortcut: "/favicon.svg",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
