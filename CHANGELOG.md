# Changelog · Veylumi 更新日志（V1 → V2 博客对比版）

> **线上体验**：[https://liyuk.github.io/veylumi/](https://liyuk.github.io/veylumi/)  
> **版本跨度**：[`v1.0.0`](https://github.com/Liyuk/veylumi/releases/tag/v1.0.0) → [`v2.0.0`](https://github.com/Liyuk/veylumi/releases/tag/v2.0.0) → [`v2.1.0`](https://github.com/Liyuk/veylumi/releases/tag/v2.1.0) → [`v2.2.0`](https://github.com/Liyuk/veylumi/releases/tag/v2.2.0) → [`v2.3.0`](https://github.com/Liyuk/veylumi/releases/tag/v2.3.0) → [`v2.4.0`](https://github.com/Liyuk/veylumi/releases/tag/v2.4.0) → `v2.5.0`

本文档记录 Veylumi 从 V1 到 `v2.5.0` 的演进与改动摘要，供仓库协作与个人博客参考。

---

## v2.5.0（2026-12-14 · 回归初心：化妆教程（AI 分区分析 + 博主合辑）→ 局部匹配 → 商品推荐）

针对 `v2.0`–`v2.4` 期间逐步偏向商品库与平替评测的跑偏问题，`v2.5.0`（对应 [Issue #2](https://github.com/Liyuk/veylumi/issues/2)）将全站信息架构与真实用户动线回归到 **「先教会怎么画、看清局部特征与妆容体感，最后再用化妆包已有彩妆或克制平替落地到商品」**：

### 1. `/tutorials` 教程中心 & 12 位核心美妆博主分类视频合辑（[scripts/tutorials/](scripts/tutorials/)）
- **双语结构化课程库（`packages/catalog/tutorials-curriculum.json`）**：覆盖 **8 节分区结构课**（底妆打底、遮瑕提亮、眉部结构、眼部消肿、眼线细节、腮红修容、唇妆氛围、早八 5 分钟通勤），累计 **25 个动作与用量拆解步骤**、**16 条翻车即救方案**、**24 条眼脸局部适配法则**。
- **12 位核心博主 32 条切片合辑（`creators.mjs` / `curriculum.mjs`）**：围绕毛戈平、程十安、唐毅、春楠、深夜徐老师、PONY、Jung Saem Mool、Risabae、Dear Peachie、Haley Kim、Lisa Eldridge、Ali Andreea 等 B站 / 小红书 / YouTube 实操教学，逐条标定关键分钟点、适用眼脸特征、核心结论与核验直链（`npm run tutorials:fetch -- --dry-run` 44/44 链路可达）。
- **独立 L2 / L3 教程页面**：上线 [`/tutorials`](apps/web/app/tutorials/page.tsx) 与 8 个静态预渲染 [`/tutorials/[lessonId]`](apps/web/app/tutorials/[lessonId]/page.tsx) 详情页（含交互局部适配 SVG 图、博主演示与课后 Vanity-First 关联单品，注入 `HowTo`、`ItemList`、`FAQPage` 与 `BreadcrumbList` Schema）。

### 2. 纯领域局部特征教学引擎与 5 区浏览器 Canvas 诊断
- **5 区分区 CIELAB 采样（[`canvas-color.ts`](apps/web/app/lib/canvas-color.ts)）**：将 `estimateSkinToneFromImage` 从单点面颊采样升级为 **额头 T 区 / 两颊苹果肌 / 眼下三角区 / 下颌边缘线 / 唇周** 5 区采样，计算 `contrastLevel`（低/中/高对比淡浓颜）、眼下明度差 `underEyeDeltaL`、两颊红度 `cheekRednessDeltaA` 与可执行减法结论，同时保持零上传、即采即弃及 `sampleCanvasPatchHex` 试色兼容。
- **局部特征匹配引擎（[`packages/domain/teaching-engine.ts`](packages/domain/teaching-engine.ts)）**：引入 `LocalFeatureProfile`（眼型 `hooded / monolid / inner-double / double`、脸型比例 `round-short / oval / long-midface / square-jaw`、眉量、唇形、对比度），提供 `matchLocalTechniques` 动态重排课程和博主视频，并将 `getPracticeTroubleshooting` 接入 1 秒练后复盘：勾选 `eye-tricky`、`base-cakey`、`shade-off` 不再只微调评分，而是直接输出根因、3 条救场手法和对应博主急救视频。
- **BYOK Vision 观察增强（[`openai-vision-provider.mjs`](services/api/server/openai-vision-provider.mjs)）**：提示词同步输出眼窝折痕、眉量、中庭与泛红观察要点，仍严格禁止幻觉生成虚构 SKU。

### 3. 全站导航与 Look Studio 动线重构
- **顶栏导航重排（[`SiteHeader.tsx`](apps/web/app/components/SiteHeader.tsx)）**：调整为 **首页 → 化妆教程 → 妆风灵感 → 一图上手 → 产品库 → 平替实验室 → 平替全库 → 隐私白皮书**；官网首页新增交互 `[data-home-tutorials]` 模块；`/looks/[styleId]` 新增 `[data-look-feel-compare]` 妆风对比度与博主演示模块。
- **Look Studio 三段式动线（[`LookStudioView.tsx`](apps/web/app/features/studio/LookStudioView.tsx)）**：在配置区提供 `[data-studio-feature-bar]` 局部特征微调，出卡结果明确拆为 **01 · 5 区本地分析 & 妆容风格体感（`[data-zone-analysis-card]`）→ 02 · 你的局部特征教学与博主实战合辑（`[data-studio-teaching-plan]`）→ 03 · 化妆包优先复用与单品清单 + 练后救场处方（`[data-checkin-rescue]`）**。

### 4. 工程、SEO 与端到端验证
- 双语语义词条增至 **527 条**，公开 `sitemap.xml` 扩充至 **390 URLs**，静态预渲染路由达 **394 页**；新增 `tutorials-curriculum.test.mjs` 与 `teaching-engine.test.mjs`，全仓 **78 项** `node --test` 单元/SSR/API 测试与 `tests/e2e/app.spec.ts`（桌面 `1440×900` + 手机 `390×844` 真机静态流全链路回归）全部通过。

---

## v2.4.0（2026-12-14 · MECE 面周五区配饰体系 & 超全 68 品牌 477 色号双轨商品库）

`v2.4.0` 在不改变已有历史 SKU ID `1..191` 深链的前提下，完成了 **超全双轨彩妆+面周配饰大扩容**，并将原先混杂的配饰分类彻底重构为 **MECE 五大面周空间区域**：

### 1. MECE 面周配饰五区架构（`earring / necklace / hairwear / eyewear / bag`）
- **5 空间区 / 13 正交子类（[`packages/domain/v2.ts`](packages/domain/v2.ts)）**：正式以互不重叠、完全穷尽（MECE）的面周空间区取代混合的 `jewelry` 类目——**耳廓区 `earring`**（`ear-stud` 耳钉 / `ear-hoop` 耳圈 / `ear-drop` 耳坠）、**颈部锁骨区 `necklace`**（`collarbone-chain` / `pendant-necklace` / `choker-collar`）、**颅顶额际发饰 `hairwear`**（`headband` 发箍 / `hair-clip` 发夹鲨鱼夹 / `hair-tie` 发圈发绳）、**眉眼镜框区 `eyewear`**（`optical-frame` / `sunglasses`）与 **随身包袋 `bag`**（`tote-bag` / `shoulder-bag`）；历史 9 款饰品与包袋 SPU 无缝重标且保留原 Variant ID 顺序。
- **Look Engine 四槽位面周联动 + PAO / 定妆隔离（[`look-engine.ts`](packages/domain/look-engine.ts) & [`pao.ts`](packages/domain/pao.ts)）**：`generateCompleteLook` 升级输出 **`earring / necklace / hairwear / bag` 四槽位** 联动推荐；同时细分 `powder` 平替组（`setting-spray` 定妆喷雾仅匹配定妆喷雾、`loose-powder` 仅匹配散粉）并赋予 `tinted-moisturizer`、`setting-spray`、`lip-balm` 精确 `12M` 开封卫生期。
- **全品类二级细分胶囊（[`CatalogView.tsx`](apps/web/app/features/catalog/CatalogView.tsx)）**：打通粉底、定妆、修容、眉部、眼妆、腮红、唇妆与五大面周配饰全部 `subCategory` 胶囊即时筛选。

### 2. 超全双轨真实商品库（34 → 68 品牌 / 75 → 213 SPU / 191 → 477 SKU）
- **Track 1（Shopify Storefront 增量扩编）**：拆分为 [`seeds-v24-beauty.mjs`](scripts/catalog/seeds-v24-beauty.mjs) 与 [`seeds-v24-accents.mjs`](scripts/catalog/seeds-v24-accents.mjs)，新增涵盖 `SAIE`、`REFY`、`Makeup by Mario`、`ILIA`、`Milk Makeup`、`Haus Labs`、`Westman Atelier`、`Patrick Ta`、`Merit`、`Kosas`、`Summer Fridays`、`Fenty Beauty`、`rhode`、`Tarte`、`Girlcult`、`Flortte`、`Missoma`、`gorjana`、`Lele Sadoughi`、`Jennifer Behr`、`BaubleBar`、`En Route`、`Emi Jay`、`Chunks`、`Slip`、`Kitsch`、`MACHETE`、`JINS`、`Le Specs`、`Vehla` 等直播验证官方门店商品。
- **Track 2（Curated Official 专柜图标补充）**：新增 `Estée Lauder Double Wear`、`Giorgio Armani Luminous Silk`、`NARS 大白饼`、`Urban Decay All Nighter 定妆喷雾`、`Charlotte Tilbury` 柔焦粉饼与枕边话唇膏、`Dior 唤醒腮红`、`YSL 银管水光唇膏` 共 **8 个专柜顶流系列**；补齐此前空缺的 `tinted-moisturizer`、`loose-powder`、`setting-spray`、`lip-balm` 与全量 MECE 配饰子类。
- **全库核验实测**：总计 **68 个品牌 / 213 个 SPU（157 彩妆 + 56 面周配饰）/ 477 个真实 SKU（410 彩妆 + 67 配饰；欧美 295 / 日韩 102 / 国货 80）/ 16 篇教程**；官网实拍图 **477 / 477（100%）**，US 官方直购 **477 / 477**、CN 官方直营 **224 个**（全量含跨境参考）。

### 3. 工程、SEO / GEO / AEO 与测试验证
- 全仓同步升级至 **466 条** 中英双语词条（含 14 类目与全套 `subCategory`）、**381 条** 纯净公开 `sitemap.xml` URL（157 个 `/dupes/[spuId]` 程序化对比矩阵页 + 213 个 `/catalog/[spuId]` 单品页）、**385 个** 静态预渲染路由（0 跳过，`769` 文件重写 `/veylumi` 前缀）、**21 组 74 项** 单元/SSR/API 测试全部通过，`lint`、`typecheck` 与隐私零泄漏审计零异常。

---

## v2.3.0（2026-12-14 · 双轨 191 色号商品库、PAO 保质期体检与本地 Canvas 试色取色器）

`v2.3.0` 进一步补全高频日常妆容空白品类与个人化妆台全生命周期管理，同时坚持 **零上传隐私与严格官库对齐**：

### 1. 双轨真实商品库扩充（53 → 75 SPUs / 133 → 191 SKUs）
- **Track 1（Shopify Storefront 增量直采 + 汇率规范化）**：新增 `Tom Ford`、`Bobbi Brown`、`M·A·C`、`Anastasia Beverly Hills`、`Kiss Me Heroine Make`、`ETUDE`、`3CE`（含韩元定价基准 `priceScale` 规范化）、`CANMAKE` 眼线胶笔/睫毛定型打底/生巧高光、`CLIO` 极细眼线胶笔共 **16 个实时 SPU**，并严格追尾编号保留原有 ID `1..133` 兼容深链。
- **Track 2（Curated Official Verified 专柜官库补充）**：新增 `Dior 魅惑丰唇蜜`、`Chanel 可可小姐炫光唇膏`、`Urban Decay 牛郎单色碎钻`、`Lancôme 持妆全能遮瑕液`、`Giorgio Armani 权力丝绒水光腮红液`、`SUQQU 晶采三色立体眉粉盘` 共 **6 个官方核验 SPU**（全量 `21` SKU 含官网实拍图与双区 Offer）。
- **眼妆与修容细分化（`subCategory`）**：为全部 `174` 个彩妆色号补齐 `subCategory`，补全 `eyeliner`（`8`）、`mascara`（`3`）、`lash-primer`（`4`）、`single-glitter`（`5`）、`highlighter`（`7`）与 `brow-powder`（`3`）；同步升级 [`findShadeAlternatives`](packages/domain/look-engine.ts) 与 [`scripts/seo/generate.mjs`](scripts/seo/generate.mjs) 的跨品牌平替分组逻辑（眼线仅匹配眼线、高光仅匹配高光、单色碎钻仅匹配单色碎钻，且保留兜底保障无空矩阵）；[`CatalogView.tsx`](apps/web/app/features/catalog/CatalogView.tsx) 新增眼妆/修容细分胶囊筛选。
- **全库核验覆盖率**：总计 **34 个品牌 / 75 个 SPU（66 彩妆 + 9 面周配饰）/ 191 个真实 SKU / 14 篇教程**；官网实拍图覆盖 **191 / 191（100%）**，CN 本土官旗现货 **106 个**、US 本土官网直购 **191 / 191**。

### 2. 化妆包 PAO 开封保质期体检 + 自定义单品支持
- **卫生期智能评估（[`packages/domain/pao.ts`](packages/domain/pao.ts)）**：引入 `getDefaultPaoMonths` 与 `evaluatePaoStatus`，按品类与质地自动区分建议开封期限——眼周湿品（睫毛膏/眼线/打底）严格设为 `6M`，底妆/遮瑕/液体腮红/唇蜜 `12M`，固体唇膏 `18M`，干粉类（眼影盘/粉饼/眉粉）`24M`。
- **「我的化妆包」升级（[`MySpaceView.tsx`](apps/web/app/features/my-space/MySpaceView.tsx)）**：上线健康概览条（总单品 / 衬肤适合 / 到期临期预警）、`全部 / 适合常用 / 临期过期预警 / 自定义入包` 过滤胶囊、逐条 `YYYY-MM` 开封月份设置、`适配 / 待观察 / 需淘汰` 状态标记，以及临期/不适单品的 **一键「找平替 / 补货」** 直达与 `/dupes/[spuId]` 跳转。
- **库外自定义单品闭环**：新增 `vanityMeta` 与 `customVanityItems`（支持 `setVanityMeta`、`upsertCustomVanityItem`、`deleteCustomVanityItem` 原子操作与 `clearAllData` 一键抹除），并在 [`LookStudioView.tsx`](apps/web/app/features/studio/LookStudioView.tsx) 各步骤给出同类自备单品复用提示。

### 3. 零上传本地 Canvas 试色取色器（`SwatchEyedropper`）
- **纯本地像素取样（[`SwatchEyedropper.tsx`](apps/web/app/components/SwatchEyedropper.tsx) + [`canvas-color.ts`](apps/web/app/lib/canvas-color.ts)）**：在「我的化妆包」与 `/shade-lab` 均可直接选用本地手臂试色照，在浏览器内存 `<canvas>` 内以 7×7 邻域均值 `sampleCanvasPatchHex` 点击取色并记录多点 Pin，绘入 Canvas 后立即 `URL.revokeObjectURL` 释放并在清空/卸载时清零画布，原图永不上传服务端或写入 `localStorage`。
- **CIELAB $\Delta E_{76}$ 跨库匹配与归档**：基于 `findClosestSkusByHex` 与 `inferSwatchUndertone` 即时匹配官网库中最接近的可购色号，支持一键加入官方化妆包或补全品牌、品名、色号、质地与 PAO 月数后保存为自定义化妆包单品。

### 工程与测试验证
- 全仓升级至 **435 条** 中英双语语义词条、**152 条** 纯净公开 `sitemap.xml` URL、**156 个** 静态预渲染路由（0 跳过，`311` 文件重写 `/veylumi` 前缀）、**21 组 74 项** 单元/集成测试全部通过，`lint` 与 `typecheck` 零错误。

---

## v2.2.0（2026-12-14 · SEO / GEO / AEO 全站基建与 44 个程序化平替矩阵页）

在 `v2.1.0` 打磨好个人化闭环后，`v2.2.0` 重点打通 **传统搜索引擎（SEO）、AI 答案引擎（AEO）与大模型知识引用（GEO）** 链路，并为全部 44 款在售彩妆系列上线独立的程序化平替对比矩阵页：

### P0 · 全站技术 SEO + 结构化 Schema + LLMs 知识底座
- **逐路由精准 `Metadata`（Zero-Conflict RSC 架构）**：引入 [`apps/web/app/lib/seo.ts`](apps/web/app/lib/seo.ts)，为全部 L1/L2/L3 路由生成独立 `title`、`description`、`keywords`、`alternates.canonical`、OpenGraph、Twitter Card 与大模型抓取指令；把原 `"use client"` `/catalog` 页拆分为 Server 入口 + [`CatalogPageClient.tsx`](apps/web/app/catalog/CatalogPageClient.tsx) 避免布局覆盖；对 `/admin`、`/workspace`、`/studio` 显式标为 `noindex, nofollow`。
- **8 类确定性 JSON-LD Schema 图谱**：封装 [`JsonLd.tsx`](apps/web/app/components/JsonLd.tsx)，在首页注入 `Organization` + `WebSite`（含站内 `SearchAction`）+ `SoftwareApplication` + `FAQPage`；在 53 个 SPU 单品页注入 `ProductGroup` + 变体 `Product`（附 CN `CNY` / US `USD` 双区 `Offer`）+ `FAQPage` + `BreadcrumbList`；在 5 个妆风页注入完整 `HowTo`（含 `HowToSupply` 与 `HowToStep`）+ `FAQPage`；在专题页注入 `CollectionPage` + `BreadcrumbList`。
- **可见 AEO 问答区块（`[data-aeo-faq]`）**：在官网首页、53 个单品详情页与 5 个妆风详情页下方加入与 `FAQPage` Schema 一致的可交互折叠问答区（支持中文 / EN 实时切换）。
- **构建期静态爬虫与 AI 知识协议（[`scripts/seo/generate.mjs`](scripts/seo/generate.mjs)）**：接入 `npm run seo:generate`（并绑定进 `npm run build:static`），自动产出 `apps/web/public/robots.txt`（显式欢迎 `OAI-SearchBot`、`GPTBot`、`ClaudeBot`、`PerplexityBot`、`Google-Extended` 并屏蔽私有路径）、`sitemap.xml`（**108 条纯净公开 URL**，彻底剔除 `/admin`/`/workspace`/`/studio`）、`llms.txt` 与包含全量 53 SPU / 133 SKU 及 ΔE 平替摘要的完整版 `llms-full.txt`。

### P1 · 程序化跨品牌平替全库（`/dupes` + 44 个 `/dupes/[spuId]`）
- **44 款彩妆平替总览中心（[`/dupes`](apps/web/app/dupes/page.tsx)）**：按 9 大彩妆品类（腮红、唇釉、粉底、眼影、定妆、遮瑕、修容、眉妆、妆前）实时筛选与关键词搜索，展示各 SPU 最佳跨品牌平替相似度、ΔE76 与本国官旗省钱比例。
- **44 个独立静态平替矩阵页（`/dupes/[spuId]`）**：
  - 顶部 **[data-aeo-summary]「直接结论」卡片**，2 句话直出最接近跨品牌替代色号、ΔE 数值、相似度百分比与参考价对比，方便搜索引擎精选摘要与 AI 直接引用；
  - 同系列在售色号切换按钮 + 「仅看本区官方直购（CN / US）」实时筛选；
  - 语义化 `<table>` 对比矩阵展示色号质地、$\Delta E_{76}$、相似度、本区官旗价与省钱比例、肤质适度评分及双色对比直达；
  - 绑定 `ItemList` + `BreadcrumbList` + `FAQPage` Schema，与产品页、`/shade-lab` 形成互相回链的内部权重闭环。
- **工程与测试验证**：扩充至 **389 条** 双语语义词条、**112 个** 静态预渲染路由（0 跳过）、**71 项** 单元/集成测试（新增 `tests/seo-geo-aeo.test.mjs`），并通过全端 Chromium SEO/AEO/移动端零溢出巡检。

---

## v2.1.0（2026-12-14 · 4 角色用户模拟巡检与实用性迭代）

在 `v2.0.0` 上线后，我们在无头 Chromium 中构造了 4 类典型用户画像（**中国新手 / 日韩控 / US 海外英文用户 / 老用户切换语言**）做全路由实机模拟，定位了 5 类体验问题并全部修复：

### 模拟发现的问题
1. **美国 + 英文视角（US + EN）混中与误显人民币估价**：切换 `US $` + `EN` 后，`ProductCard`、`ProductDetailDrawer` 与 SPU 详情页仍在 `$20` 旁错误显示 `· 约 ¥145`、`brandOrigin`（欧美/日韩/国货）、双语品牌后缀及中文 `tone`/`finish`/`retailer`；同时在中文下生成过妆容后再切英文时，`/studio` 复用历史妆卡导致 69 行英文泄露中文，且目录中两款 `"Default Title"` 商品（Milk Makeup、Dasique）`.shade` 回退为了中文。
2. **二级页重复标题与筛选数量口径模糊**：`/catalog` 与 `/shade-lab` 既有页面顶部 Hero `<h1>`，内部 `CatalogView` 又渲染第二个 `.v2-page-header` `<h1>`；数量统计只显示 SPU 款数（`44`），用户以为只录入了 44 个色号。
3. **深链参数与默认领口割裂**：打开 `/shade-lab?left=99` 时下方拼色框左侧已切换为 fwee，但上方 ΔE 平替基准下拉仍停留在 `#1` 且未滚到拼色区；`/looks/korean-soft` 初始默认上衣领口仍是燕麦白而非更契合清冷粉雾感的「柔雾藕粉」。
4. **认证弹窗动态文案僵硬**：在 `AuthModal` 输入自定义昵称（如「老婆的妆台」）时，确认按钮仍静态写着 `以 Yuki 进入工作台`。
5. **日韩真实用户「已有化妆包复用」闭环断层**：10 秒冷启动与 15 秒快速勾选缺少 `fwee`、`rom&nd`、`CANMAKE 卧蚕盘`、`Dasique`、`TIRTIR`；「我的化妆包」缺少对全库 133 个在售色号的即时搜索；AI 妆造台缺少「优先用化妆包已有单品」切换及「已有几件 · 仅需补购约多少钱」预算拆分。

### v2.1.0 落地改进
- **全端 US / EN 零泄漏体验**：补充 `formatBrandName`、`formatBrandOrigin`、`formatRetailerLabel`、`formatSkuFinish`、`formatSkuToneSummary` 与教程标签格式化器；在 `MarketPriceTag` 与 `formatMarketPrice` 守卫人民币换算显示（仅 CN 跨境通道显示，EN 下转为 `~¥`）；补齐 Milk Makeup & Dasique `shadeEn` 数据源字段并重构 `catalog.json`；在 `WorkbenchClient` 中基于当前 `locale` 与 `market` 对历史妆卡做无损动态重投影，彻底消除切换语言后的中文残留。
- **L2 页面语义与计数清晰化**：新增 `hideHeader` 消除 `/catalog`、`/shade-lab` 重复 `<h1>`；筛选统计同步输出 SPU 款数与真实匹配色号总数（如 `共 44 款单品（116 个色号）` / `44 products (116 shades)`）。
- **深链与领口体验对齐**：`/shade-lab?left=99` 自动联动上方基准参照框并平滑定位至 `[data-split-compare]`；`LookStyleDetailClient` 按妆风预设起始领口（`korean-soft` 默认「柔雾藕粉」）；`AuthModal` 提交按钮实时插入输入昵称。
- **化妆包全库搜索 + 优先复用算法（Vanity-First）**：
  - 将冷启动与快速勾选更新为 8 品牌热门日韩/口碑入门色号（`fwee`、`rom&nd`、`CANMAKE`、`Dasique`、`TIRTIR`、`Rare Beauty`、`Judydoll`、`Florasis`）；
  - 在「我的化妆包」上线全量 **133 SKU** 即时搜索栏（`[data-vanity-search]`）；
  - `packages/domain/look-engine.ts` 支持 `prioritizeVanity`（对 `holy-grail` / `owned` 已有单品加权 `+180` / `+150` 且保持负反馈避雷）；妆造台增加「优先用化妆包已有单品」开关、每步卡片「化妆包已有 · 直接用」徽标与「已有 N 件 · 仅需补购 ¥/\$X」实时差额计算。
- **工程与测试验证**：扩充至 **357 条** 双语语义词条、**69 项** 单元/集成测试，并新增 4 角色全路由 + `390px` 移动端 Playwright 自动化巡检（0 报错、0 横向溢出、0 英文泄漏）。

---

## 一眼看懂：V1 vs V2 核心差异对照

| 维度 | V1（`v1.0.0` 基线） | V2（`v2.0.0` 全新版本） |
| --- | --- | --- |
| **产品定位** | 通用三端 AI 颜值分析 MVP；后续 V2 预留全身穿搭/体型建模 | 收敛为 **80% 硬核美妆实用 + 20% 面周协调**，围绕选色号、找平替、化妆包复用与日常跟练 |
| **形态与端覆盖** | Monorepo 含 Web + iOS (SwiftUI) + Android (Compose) 骨架 | **Web-first 聚焦**：正式退役 iOS / Android 原型，打磨 `1440px` 桌面 + `390px` 手机自适应 Web |
| **信息架构** | 单页应用（Login → For You / Analyze / Me 三标签），登录后才能体验核心能力 | **L1 / L2 / L3 多级公开品牌站点 + 登录态个人工作台**：免登录即可逛首页、一图指南、双区色号库与全量单品页；按需一键进入个人画室 |
| **视觉体系** | 暖米底 + 陶土红单色点缀的控制台卡片 | **风格 2 · 韩系清透水光风（K-Beauty Dewy Sheer）**：冰白瓷底 + 微樱粉 + 雾面玻璃卡 + 4 张日韩水光 AI 主视觉；平替实验室比对区内部垫纯白内衬防偏色 |
| **商品与色号库** | 内置静态精选列表 | 接入真实 Shopify 官网 JSON 抓取管线：**53 个 SPU / 133 个实时在售 SKU**（21 个品牌条目、9 大彩妆 + 2 大配饰类），含真实官方图、Variant ID、CIELAB `colorLab` 坐标与每日核验时间戳 |
| **日韩妆容基因** | 欧美通用妆容为主，日韩 SKU 仅 3 品牌 | 补齐 **fwee、rom&nd、CANMAKE、Dasique、TIRTIR** 13 款热门单品，并将 **清冷韩系柔雾（`korean-soft`）** 设为默认体验 |
| **地区与定价** | 单一价格文本与基础区域筛选 | **CN ¥ / US $ 实时双区视角**：区分「本国官方在售（`local-official`）」与「跨境参考（`cross-border`）」，支持 1 键寻找本国可买 $\Delta E$ 平替 |
| **算法与交互** | 仅看 AI 单次报告结果 | **Findation 级闭环**：10 秒肤色/已有彩妆冷启动 + 7 色上衣领口实时布片调色 + 极速 3 步/完整 8 步切换 + 单槽位换款实时算价 + 负反馈标签（`too-yellow` 等）+ 练后 1 秒打卡 |
| **双语与工程化** | 266 个 i18n key（存在 Web 语言切换失效 `A.1` 缺陷）；17 组单测 | **348 个中英语义 key**（修复并发覆盖竞态，顶栏 `中文 / EN` 与 `CN ¥ / US $` 全端稳定）；**20 组单测 / 68 项测试** + **67 个静态预渲染路由** + 移动端实机视觉巡检 |

---

## v2.0.0（2026-12-14）具体多了哪些东西？

### 1. 全新官网级 L1 / L2 / L3 多级架构与访客浏览流
相比 V1「一打开直接进工具工作台」的形态，V2 完整重构了面向新访客的官网路径：
- **L1 官网首页（`/`）**：日光水光 Editorial Hero 首屏、**「1 张自然光照如何工作」三步交互演示**、80% 美妆 + 20% 面周功能 Bento 矩阵、五大日常妆风横向画廊、双区精选色号卡片与清晰的 **访客预览 ↔ 登录工作台** 入口。
- **L2 专题页**：
  - **一图上手指南（`/how-it-works`）**：拍照光线正反例清单 + 3 位内置不同肤色模特的实时采样预览对比。
  - **双区产品库（`/catalog`）**：按美妆 9 大类 / 面周配饰 2 大类、品牌产地、肤质、预算与「仅看当前国家官方在售」多维筛选。
  - **CIELAB 平替实验室（`/shade-lab`）**：按色差 $\Delta E$ 自动检索跨品牌、可优先本国官旗购买的平替色号，并提供 **零缝隙拼色比对框**。
  - **隐私与反幻觉白皮书（`/privacy`）**：透明解释原图零落盘采样机制、可选 3 天缩略图清理与零虚构色号原则。
  - **个人工作台（`/workspace` / `/studio`）**：承接今日画室、AI 妆造台、化妆包管理（Vanity）、手账历史与隐私审计日志。
- **L3 全量静态预渲染详情页**：
  - 为全部 **53 个 SPU** 预渲染独立单品页（`/catalog/[spuId]`），可切换同款所有在售色号、对比 CN/US 渠道价、打标签（`真爱空瓶` / `上脸偏黄` / `容易卡粉`）或一键送入双色比对。
  - 为全部 **5 套日常妆风** 预渲染攻略页（`/looks/[styleId]`），支持现场切换 7 种上衣领口颜色看妆面冷暖微调与 8 步清单。

### 2. 「风格 2 · 韩系清透水光风」全站视觉统一
- **统一视觉令牌**：废弃 V1 偏沉稳的暖米陶土配色，重构 [`packages/design-tokens/tokens.json`](packages/design-tokens/tokens.json) 为 **冰瓷白画布 `#f8f9fc` + 清冷微樱粉 `#d97c98` + 淡粉冰雾蓝光晕**，全站营销页（`marketing.css`）与工作台（`v2.css`）共用同一套磨砂玻璃质感、现代无衬线字体与轻盈胶囊交互。
- **零偏色防护原则**：虽然全站卡片采用通透浅粉蓝氛围，但平替实验室与双色拼色框（`.v2-lab-card`、`.v2-dupe-card`）内部强制垫上 **纯中性白 `#ffffff`** 与无高光纯平色块，防止背景色诱发人眼视觉偏差。
- **全新 4 张日韩水光 AI 主视觉**：替换全站品牌展示用图，覆盖首屏清透玻璃肌人像、晨光亚克力试色台、平替膏体特写与产品静物。

### 3. 日韩热门单品扩容与双区真实 SKU 抓取引擎
- **真实数据管线（`scripts/catalog/`）**：不再手写假价格或失效图片，通过 `fetch.mjs` + `build.mjs` + `verify.mjs` 直接同步官方 Shopify 商店真实变体，自动计算 $\text{sRGB} \rightarrow \text{CIELAB}$ 坐标，并在构筑时校验全部图片与 `https://` 官网直链。
- **新增 13 款日韩高口碑 SPU（+35 个真实色号 SKU）**：
  - **fwee**：唇颊两用布丁膏（4 色）、玻璃糖果水光果冻膏（3 色）、柔融双色微醺腮红（3 色）、3D 透明玻璃丰盈唇釉（3 色）
  - **rom&nd**：果汁持久镜面唇釉（3 色）、玻璃水光融唇棒（3 色）、水光镜面彩色唇蜜（3 色）、果汁滚珠清透腮红（3 色）
  - **CANMAKE**：泪袋卧蚕四格盘（3 色）、水光清凉融唇膏（3 色）
  - **Dasique**：丝绒柔纱芭蕾系列腮红（2 色）
  - **TIRTIR**：红蛋持妆气垫 & 清透水光护肤气垫
- **教程配套升级**：新增「日系清透卧蚕与眼下膨膨腮红画法」与「韩系水光镜面唇釉叠涂与唇周晕染技巧」，教程库扩展至 **14 篇**。

### 4. 更适合「天天拿起来用 / 给另一半化妆」的工作台闭环
- **10 秒化妆台冷启动 + 已有彩妆优先复用**：用 `AuthModal` 记录肤色底调与手边 1–2 个「已知好用或用着偏黄的单品」，后续生成整套妆容时优先编排梳妆台已有单品，并温和提示「你手边已有相似色，可先试不买」。
- **7 色领口布片（20% Face-Framing Harmony）**：换一件米白、正黑、藏青、焦糖、藕粉、雾霾蓝或橄榄绿上衣时，即时重算唇颊饱和度调整建议与 `18K 金 / 冷银 / 珍珠混合` 耳饰配对。
- **极速 3 步 ↔ 完整 8 步 & 单槽位实时换款算价**：赶时间选 3 步重点，周末或重要场合看完整 8 步 + 手法用量避雷；任何一步都能点「换一个平替/手边款」并实时刷新整套清单预估花费。
- **1080×1350 PNG 妆卡与 Markdown 导出**：生成可保存分享的完整高清妆卡。
- **1 秒练后打卡与负反馈学习**：勾选 `刚好顺手`、`眼影总晕开`、`粉底略卡` 等状态，下一次生成自动修正手法与推荐权重。

### 5. 静态站点零后端化、隐私增强与 V1 已知缺陷修复
- **纯浏览器 Canvas 采样**：在 GitHub Pages 静态模式下，无需部署服务端即可直接在浏览器内存中采样人像自然光照区域的肤色与明暗坐标，原图即采即弃。
- **BYOK 仅留存当前标签页**：可选接入自备视觉 AI Key，仅存于 `window.sessionStorage`，关闭标签即刻销毁。
- **修复 V1 `A.1` 语言切换失效 BUG**：彻底重写状态同步链路（移除触发回滚的效应竞争），顶栏常驻 `中文 / EN` 与 `CN ¥ / US $` 开关即时生效、刷新与页面跳转后完全持久化。
- **明确收敛（相比 V1 删减与不做的部分）**：
  - 删除 `apps/ios` 与 `apps/android` 原生工程骨架，集中维护一套高质量响应式 Web；
  - 冻结全身尺码、体型、繁琐衣橱录入表单；
  - 移除「先强制注册登录才能看产品/教程」的前置门槛；
  - 继续将 `/admin` 数据巡检台从所有用户导航中完全隔离。
