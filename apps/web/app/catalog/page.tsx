import { healthReport } from "../catalog-data";
import { BRAND_VISUALS } from "../lib/assets";
import { buildPageMetadata } from "../lib/seo";
import { CatalogPageClient } from "./CatalogPageClient";

export const metadata = buildPageMetadata({
  path: "/catalog",
  title: `真实中美双区在售色号库（${healthReport.totalSpus} 款 / ${healthReport.totalSkus} 色号）`,
  description: `按底妆、腮红、唇釉、眼影与耳饰浏览 ${healthReport.totalSpus} 个官方核验系列与 ${healthReport.totalSkus} 个在售色号，查看 CIELAB 坐标、CN/US 官方渠道价与平替直达。`,
  keywords: ["Veylumi 产品库", "中美双区化妆品色号", "CIELAB 色号库", "官网在售清单"],
  image: BRAND_VISUALS.heroStillLife,
  imageAlt: "Curated sunlit beauty flatlay",
});

export default function CatalogPage() {
  return <CatalogPageClient />;
}
