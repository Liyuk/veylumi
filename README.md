# Veylumi v2.1.0 — 个人美妆决策与双区色号智能站点

[![CI](https://github.com/Liyuk/veylumi/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/veylumi/actions/workflows/ci.yml)
[![Deploy static demo to GitHub Pages](https://github.com/Liyuk/veylumi/actions/workflows/pages.yml/badge.svg)](https://github.com/Liyuk/veylumi/actions/workflows/pages.yml)

- **在线体验（桌面 + 手机直连）**：[https://liyuk.github.io/veylumi/](https://liyuk.github.io/veylumi/)
- **详细项目说明（含 10 张 V2 实拍截图）**：[docs/PROJECT.md](docs/PROJECT.md)
- **完整更新日志（V1 → V2 → v2.1.0）**：[CHANGELOG.md](CHANGELOG.md)

**Veylumi V2** 是一套围绕 **「80% 硬核美妆实用 + 20% 面周协调（上衣领口与耳饰冷暖）」** 打造的轻盈 Web 应用，全站采用 **「风格 2 · 韩系清透水光风（冰白微樱粉）」** 视觉体系，默认内置 **清冷韩系柔雾（`korean-soft`）** 日常妆风并深度覆盖日韩、欧美与国货在售单品。

---

## 核心亮点

- **L1 / L2 / L3 清晰架构与访客/登录分离**：免登录即可浏览官网首页、一图上手指南（`/how-it-works`）、双区真实色号库（`/catalog`）、$\Delta E$ 平替实验室（`/shade-lab`）、隐私白皮书（`/privacy`）与全部 L3 单品/妆风页；按需一键登录解锁 `/workspace` 与 `/studio` 个人化妆台、历史手账与练后打卡。
- **真实双区商品库（53 SPUs / 133 SKUs / 14 教程）**：直接从官方 Shopify storefront 拉取真实变体与官网图（覆盖 `fwee`、`rom&nd`、`CANMAKE`、`CLIO · Peripera`、`Dasique`、`TIRTIR`、`Rare Beauty`、`Glossier`、`Tower 28`、`Florasis 花西子`、`Judydoll 橘朵` 等），支持 `CN ¥` 本国官方渠道优先与 `US $` 原价实时切换。
- **CIELAB $\Delta E$ 平替实验室与零缝隙比色**：用纯中性白内衬消除环境偏色，跨品牌精准寻找本国官方在售平替，支持 URL 深链联动并同框比对明度差与红黄偏暖差。
- **日常可执行的妆造工作台（Vanity-First 优先复用）**：支持无图冷启动 / 3 位内置模特 / 本地上传自然光照片；「我的化妆包」支持全部 133 SKU 即时搜索入包，妆造台一键「优先用化妆包已有单品」并核算「已有几件 + 仅需补购金额」，配合 7 色领口布片调色、极速 3 步 ↔ 完整 8 步切换与 `1080×1350` PNG 妆卡导出。
- **强隐私与零虚构（Anti-Hallucination）**：静态模式图片仅经过浏览器 Canvas 内存采样后即丢弃原图；BYOK 视觉 Key 仅存于 `sessionStorage`；所有色号、价格和官网直链 100% 源自已校验目录。

---

## 仓库目录与工程命令

```text
apps/web/              Next.js App Router + Vinext (Vite 8) 响应式前端与 SSG 静态导出
packages/domain/       color-science、look-engine、suitability、V2 领域模型
packages/catalog/      53 SPU / 133 SKU / 14 教程唯一数据源
packages/i18n/         357 条中英双语语义词条 (zh-CN / en-US)
packages/design-tokens/ 风格 2（冰白微樱粉）跨端设计令牌与 CSS 生成器
services/api/          本地 Node Server API（状态乐观锁合并、SSE 分析队列、会话级 BYOK）
services/recommendation/ 独立 rules-v2 双区排名推荐微服务
scripts/catalog/       Shopify 增量采集、CIELAB 计算与链接校验管线
```

```bash
npm ci
npm run catalog:verify     # 校验 53 SPU / 133 SKU / 14 教程
npm run tokens:generate    # 生成设计变量 CSS
npm run i18n:generate      # 验证 357 条双语词条
npm run typecheck          # TypeScript 检查
npm run lint               # ESLint 检查
npm test                   # 构建并运行全部 20 组 69 项单测
npm run build:static       # 构建 GitHub Pages 静态导出产物 (67 个静态路由)
```

*(原 V1 阶段 `apps/ios` 与 `apps/android` 原生原型已于 V2 正式退役，专注打造 Web-first 桌面及手机一体体验。)*
