# Veylumi v2.5.0 项目全貌文档

> **线上访问**：[https://liyuk.github.io/veylumi/](https://liyuk.github.io/veylumi/)  
> **代码仓库**：[Liyuk/veylumi](https://github.com/Liyuk/veylumi)  
> **版本**：`v2.5.0`（覆盖 8 节分区课 × 12 位核心博主 32 条视频合辑 · 5 区本地 Canvas 采样 · 68 品牌 213 SPU / 477 SKU 双区库 · 394 静态导出路由）  
> **相关讨论**：[Issue #1（V3 AI 能力讨论）](https://github.com/Liyuk/veylumi/issues/1) · [Issue #2（v2.5.0 架构与动线回归）](https://github.com/Liyuk/veylumi/issues/2)

---

## 目录

- [1. 为什么从 V1 重写到 v2.5.0：从商品评测拉回「化妆教学 → 局部匹配 → 商品」](#1-为什么从-v1-重写到-v250从商品评测拉回化妆教学--局部匹配--商品)
- [2. 快速上手：线上体验与本地开发运行](#2-快速上手线上体验与本地开发运行)
- [3. L1 / L2 / L3 多级架构与实机界面导览（13 张实拍截图）](#3-l1--l2--l3-多级架构与实机界面导览13-张实拍截图)
- [4. 核心引擎：局部特征教学、`5 区采样`、双轨商品库与 CIELAB ΔE](#4-核心引擎局部特征教学5-区采样双轨商品库与-cielab-δe)
- [5. 外观与设计系统：风格 2「韩系清透水光风」](#5-外观与设计系统风格-2韩系清透水光风)
- [6. AI 采样链路、零存储隐私与反幻觉机制](#6-ai-采样链路零存储隐私与反幻觉机制)
- [7. SEO / GEO / AEO 架构与程序化内容底座](#7-seo--geo--aeo-架构与程序化内容底座)
- [8. 仓库结构与后端契约](#8-仓库结构与后端契约)
- [9. 测试矩阵、静态构建与发布体系](#9-测试矩阵静态构建与发布体系)
- [10. 已知问题回溯与 V3 演进路线](#10-已知问题回溯与-v3-演进路线)

---

## 1. 为什么从 V1 重写到 v2.5.0：从商品评测拉回「化妆教学 → 局部匹配 → 商品」

1. **V1 阶段（v1.0.0）**：早期做成了“登录后才能看报告的单页应用”，Web / iOS / Android 多端分叉，缺少真实色号库、语言切换状态不同步，也无法回答“今天具体化哪几步、手边已有单品能不能用”。
2. **v2.0–v2.4 重建底座**：V2 退役了原生工程骨架，专注 Web-first（`1440×900` 与 `390×844`），用真实 Shopify + 官网专柜数据建起了 **68 品牌 / 213 SPU / 477 SKU** 双区库、CIELAB $\Delta E_{76}$ 平替实验室、PAO 保质期管理与 157 个程序化平替页。
3. **发现跑偏与 v2.5.0 回归**：`v2.4.0` 完成后复盘发现，产品重心过度滑向了“大商品库 + 平替排行”，偏离了最初学化妆的初心——用户更需要的是一套 **详尽的分区化妆教程、不同妆风的直观体感、核心美妆博主的精选合辑，先学会针对自己眼型/脸型的手法，最后才落到化妆包复用与精简补货**。因此在 [Issue #2](https://github.com/Liyuk/veylumi/issues/2) 中完成了 `v2.5.0` 全链路回归：

   > **化妆教程（AI 5 区分析 + 核心博主视频合辑） → 局部特征匹配 & 妆容体感 → 化妆包优先复用 & 真实商品推荐**

---

## 2. 快速上手：线上体验与本地开发运行

### 方式 A：直接访问 GitHub Pages 线上版（纯静态 · 零配置）

访问 [https://liyuk.github.io/veylumi/](https://liyuk.github.io/veylumi/)，无需注册即可从首页进入 **化妆教程中心（`/tutorials`）**、**妆风体感对比（`/looks/[styleId]`）** 与 **产品/平替实验室（`/catalog`、`/shade-lab`、`/dupes`）**；点击右上角 **「登录 / 进入工作台」** 即在本地 `localStorage` 保存个人五官档案、化妆包与练后复盘记录。

### 方式 B：本地全栈运行（Node.js ≥ 22.13）

```bash
git clone https://github.com/Liyuk/veylumi.git
cd veylumi
npm ci

# 终端 1：启动本地 Node API（状态持久化、SSE 分析队列与推荐网关）
npm run api:local

# 终端 2：启动 Web 前端开发服务（http://localhost:3000）
npm run dev
```

---

## 3. L1 / L2 / L3 多级架构与实机界面导览（13 张实拍截图）

全站顶栏导航严格遵循学习顺序：**首页 → 化妆教程 → 妆风灵感 → 一图上手 → 产品库 → 平替实验室 → 平替全库 → 隐私白皮书**；`/workspace` 与 `/studio` 为交互工作台（标为 `noindex`），`/admin` 数据巡检台从全站用户导航彻底隔离。

### 3.1 L1 官网首页 `/`

以“先学适合自己五官的化妆手法，再配出今天最衬你的轻盈妆面”开篇，紧接交互式 **眼型选课卡片区（`[data-home-tutorials]`）**、三步流程说明、5 大日常妆风画廊、精选色号与 AEO 问答。

![Veylumi 官网首页](screenshots/v2-01-home-hero.png)

### 3.2 L2 化妆教程中心 `/tutorials`（`v2.5.0` 新增主入口）

- **交互式局部特征匹配器（`[data-feature-matcher]`）**：勾选眼型（内双/肿眼泡/单眼皮/窄内双/开扇双眼皮）、脸型中庭比例、眉部浓淡、唇部厚薄与浓淡颜对比度，实时同步到 `StyleDNA.featureProfile` 并重排 8 节分区课优先级。
- **核心博主视频合辑（`[data-creator-collection]`）**：收录 **12 位博主 / 32 条切片**（毛戈平、程十安、唐毅、春楠、深夜徐老师、Jung Saem Mool、PONY、Risabae、Dear Peachie、Haley Kim、Lisa Eldridge、Ali Andreea），支持按平台（B站 / 小红书 / YouTube）与博主过滤，直达关键时间点。

![化妆教程中心](screenshots/v2-12-tutorials-hub.png)

### 3.3 L3 分区单课拆解 `/tutorials/[lessonId]`（共 8 节预渲染课程）

涵盖 `base-prep`、`concealer-brighten`、`brow-architecture`、`eye-shaping`、`eye-detail-liner`、`cheek-contour`、`lip-layering`、`quick-commute-finish`。每课包含工具极简清单、准确用量的步骤拆解、**交互眼脸局部适配切换 + 示意 SVG（`[data-zone-adaptations]`）**、翻车与立即可救手法、本课精选博主演示，以及底部按 **Vanity-First** 排序的关联真实色号。

![眼部消肿单课拆解页](screenshots/v2-13-tutorial-lesson.png)

### 3.4 L3 五大日常妆风对比与体感页 `/looks/[styleId]`（共 5 页）

在展示 8 步商品单之前，优先呈现该妆风的光感对比度、全脸发力重心、适配五官特征与搭配博主演示（`[data-look-feel-compare]`），随后可实时切换 7 种上衣领口色调看冷暖微调与 4 槽位面周配饰。

![清冷韩系柔雾妆风攻略页](screenshots/v2-06-look-korean.png)

### 3.5 L2 一图上手指南 `/how-it-works`

解释正面自然光照拍摄原则、5 区 Canvas 结构采样原理，并提供 3 位不同底调示例模特实时切换对比。

![一图上手指南](screenshots/v2-02-how-it-works.png)

### 3.6 登录态个人画室 `/workspace` 与 AI 妆造台 `/studio`（三段式输出 + 练后救场）

`LookStudioView` 在 `v2.5.0` 重构为 **01 5 区本地采样与妆风体感（`[data-zone-analysis-card]`）→ 02 局部特征教学与博主合辑（`[data-studio-teaching-plan]`）→ 03 化妆包优先复用与单品替换（3/8 步切换 + 实时补购差额）**；下方「1 秒练后复盘」勾选 `eye-tricky`、`base-cakey` 或 `shade-off` 后，直接弹出根因、3 步急救手法与对应博主救场视频（`[data-checkin-rescue]`）。

![个人画室 Workspace](screenshots/v2-07-workspace.png)

![AI 妆造台 Look Studio](screenshots/v2-08-studio.png)

### 3.7 L2/L3 产品库、平替实验室与 157 个平替矩阵 `/catalog` · `/shade-lab` · `/dupes`

保持 `v2.4.0` 完整实力：双区真实 SKU 过滤（9 彩妆 + 5 MECE 面周配饰）、`#FFFFFF` 纯白内衬零缝隙双色对比与零上传 Canvas 试色取色器、157 个 `/dupes/[spuId]` 程序化矩阵页与 213 个 `/catalog/[spuId]` 单品页。

![双区真实色号库](screenshots/v2-03-catalog.png)

![CIELAB 平替实验室](screenshots/v2-04-shade-lab.png)

![fwee 单品详情页](screenshots/v2-05-pdp-fwee.png)

![fwee 平替对比矩阵页](screenshots/v2-11-dupes-fwee.png)

### 3.8 移动端自适应（`390×844` 实测零溢出）

所有公开落地页、`/tutorials`、`/tutorials/[lessonId]` 与工作台均通过 Playwright `390×844` 零横向溢出检查。

| 移动端首页 (`v2-09-mobile-home.png`) | 移动端工作台 (`v2-10-mobile-workspace.png`) |
| --- | --- |
| <img src="screenshots/v2-09-mobile-home.png" width="320" alt="手机端首页" /> | <img src="screenshots/v2-10-mobile-workspace.png" width="320" alt="手机端工作台" /> |

---

## 4. 核心引擎：局部特征教学、`5 区采样`、双轨商品库与 CIELAB ΔE

### 4.1 结构化教程与博主管线（`scripts/tutorials/` + `packages/domain/teaching-engine.ts`）

- 数据生成与校验：`scripts/tutorials/creators.mjs`、`curriculum.mjs`、`build.mjs`、`verify.mjs` 生成 `packages/catalog/tutorials-curriculum.json`，并经 `npm run tutorials:fetch -- --dry-run` 验证 44 条创作者/合辑入口可达。
- 纯函数推荐与急救引擎：[`teaching-engine.ts`](../packages/domain/teaching-engine.ts) 提供 `normalizeFeatureProfile`、`matchLocalTechniques`（结合 `StyleDNA.featureProfile`、`StyleAnchor` 与最近一次 `PracticeCheckIn` 动态评分排序 8 课与 32 视频）以及 `getPracticeTroubleshooting`（返回对应课程、根因、具体手法和救场视频）。

### 4.2 5 区浏览器 Canvas 采样（`apps/web/app/lib/canvas-color.ts`）

`estimateSkinToneFromImage` 从单一面中矩形采样升级为 **额头 T 区 (`forehead`)、两颊苹果肌 (`cheeks`)、眼下三角区 (`underEye`)、下颌边缘线 (`jawline`)、唇周明暗区 (`lipArea`)** 5 个区域各自统计 RGB → CIELAB，输出 `contrastLevel`、`underEyeDeltaL`（判断黑眼圈/泪沟深浅）、`cheekRednessDeltaA`（判断两颊红度起伏）与双语可执行建议，并安全透传到 `BeautyObservation.zoneAnalysis` 与 `StyleDNA.featureProfile`。

### 4.3 双轨商品库 & CIELAB ΔE / PAO（`v2.4.0` 基线全保留）

- **库容**：68 品牌（欧美 295 / 日韩 102 / 国货 80 SKUs）、213 SPUs（157 彩妆 + 56 MECE 面周配饰）、477 SKUs（410 彩妆 + 67 配饰）、US 477/477 本地直购、CN 224/477 本地官旗现货。
- **平替隔离 & PAO**：同 `subCategory` 内计算 $\Delta E_{76}$，`6M/12M/18M/24M` PAO 过期状态与自定义化妆包单品全部照常运转。

---

## 5. 外观与设计系统：风格 2「韩系清透水光风」

[`packages/design-tokens/tokens.json`](../packages/design-tokens/tokens.json) 定义全局冰瓷白 `#f8f9fc`、清冷微樱粉 `#d97c98` 与浅粉蓝呼吸感卡片；但比色区 `.v2-lab-card`、`.v2-dupe-card` 等维持中性白 `#ffffff` 内衬防人眼色偏。

---

## 6. AI 采样链路、零存储隐私与反幻觉机制

1. 静态模式下 5 区照片分析与臂试色取色全程停留在浏览器内存 `<canvas>`，绘入即 `revokeObjectURL`，原图永不上云或落盘。
2. 本地全栈 BYOK 模式下，OpenAI 兼容 Vision 提示词（[`openai-vision-provider.mjs`](../services/api/server/openai-vision-provider.mjs)）要求观察眼窝折痕、眉量、中庭与眼下红黄落差，同时保留 **严禁幻觉生成品牌/SKU** 的系统护栏。

---

## 7. SEO / GEO / AEO 架构与程序化内容底座

- **静态预渲染（394 路由）**：覆盖 `/`、`/tutorials`、8 课 `/tutorials/[lessonId]`、`/how-it-works`、`/catalog`、213 个 `/catalog/[spuId]`、`/shade-lab`、`/dupes`、157 个 `/dupes/[spuId]`、5 个 `/looks/[styleId]`、`/privacy` 及工作台壳层（工作台均标记 `noindex`）。
- **结构化数据**：`HowTo`（8 课教程 + 5 套妆风）、`ProductGroup`/`Product`、`ItemList`（157 平替 + 教程列表）、`CollectionPage`、`FAQPage`、`BreadcrumbList`、`Organization`、`WebSite`。
- **爬虫与 GEO 产物**：`scripts/seo/generate.mjs` 生成 **390** 条纯净 URL 的 `sitemap.xml`、授权 AI 搜索爬虫的 `robots.txt`，以及收录课程纲要与全量 477 SKU 坐标的 `llms.txt` / `llms-full.txt`。

---

## 8. 仓库结构与后端契约

```text
veylumi/
├── apps/web/               Next.js App Router + Vinext SSG 前端（394 静态路由）
├── packages/
│   ├── catalog/            catalog.json (477 SKU) + tutorials-curriculum.json (8 课/32 视频)
│   ├── domain/             teaching-engine、look-engine、color-science、pao、v2
│   ├── i18n/               zh-CN.json / en-US.json（527 条语义词条）
│   └── api-contract/       OpenAPI 3.1 + 生成 TypeScript 客户端契约
├── services/               本地 Node API（乐观锁状态合并、SSE 队列）& rules-v2 推荐微服务
├── scripts/                tutorials/ + catalog/ + seo/
├── docs/                   PROJECT.md + 13 张全端截图
└── tests/                  23 组 78 项单测/集成测试 + Playwright 桌面/手机 E2E
```

---

## 9. 测试矩阵、静态构建与发布体系

- **静态校验**：`npm run tutorials:verify`、`npm run catalog:verify`、`npm run i18n:generate`（527 keys）、`npm run lint`、`npm run typecheck`。
- **单元/集成/SSR/SEO 测试**：`npm test` 运行 23 组共 **78 项** 测试（含 `tutorials-curriculum.test.mjs`、`teaching-engine.test.mjs`、`rendered-html.test.mjs`、`seo-geo-aeo.test.mjs`、`i18n.test.mjs`、`v2-domain.test.mjs`）。
- **静态构建与端到端回归**：`npm run build:static`（394 路由 0 跳过），以及在 `apps/web/dist/client` 静态站上实测通过的 Playwright 端到端动线 `tests/e2e/app.spec.ts`（桌面 `1440×900` + 手机 `390×844`）。

---

## 10. 已知问题回溯与 V3 演进路线

- **V1 → V2 已解决**：语言切换同步竞态 `A.1`、原生双端维护包袱、无真实官网 SKU、缺少化妆包 PAO 与复用闭环，以及 `v2.5.0` 彻底修正的“重商品库、轻化妆教学”路径跑偏。
- **V3 讨论重点（见 [Issue #1](https://github.com/Liyuk/veylumi/issues/1)）**：引入更精细的多端真实人脸骨骼/五官关键点分析、动态分步骤妆效可视化预览，以及自动化高质美妆创作者视频知识图谱增量更新。
