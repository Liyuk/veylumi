# Veylumi v2.0.0 项目全貌文档

> 面向中国与美国用户的 **轻盈个人美妆决策与色号智能站点** —— 以「80% 硬核美妆实用 + 20% 面周协调」为核心，1 张自然光照片或手边已知彩妆起步，打通选色号、算平替、妆容跟练与化妆台复用的闭环。

> **📌 线上体验站（桌面 + 手机直连）**：[https://liyuk.github.io/veylumi/](https://liyuk.github.io/veylumi/)  
> 全站导出为零后端静态站点（67 个预渲染路由，包含 L1 官网首页、L2 专题页与 58 个 L3 详情页），数据保存在浏览器本地，无需配置服务器或 Key 即可完整试用；若需服务端 API 持久化、SSE 任务队列与自备视觉大模型（BYOK Vision），可两条命令在本地运行完整版。

---

## 目录

1. [V2 为什么重写：从「泛颜值工具」聚焦到「真实美妆工作台」](#1-v2-为什么重写从泛颜值工具聚焦到真实美妆工作台)
2. [快速上手：线上体验与本地开发运行](#2-快速上手线上体验与本地开发运行)
3. [L1 / L2 / L3 多级架构与实机界面导览（含实拍截图）](#3-l1--l2--l3-多级架构与实机界面导览含实拍截图)
4. [双区真实商品库与 CIELAB ΔE 算法引擎](#4-双区真实商品库与-cielab-δe-算法引擎)
5. [外观与设计系统：风格 2「韩系清透水光风」](#5-外观与设计系统风格-2韩系清透水光风)
6. [AI 采样链路、零存储隐私与反幻觉机制](#6-ai-采样链路零存储隐私与反幻觉机制)
7. [仓库结构、Web-First 端收敛与后端契约](#7-仓库结构web-first-端收敛与后端契约)
8. [测试矩阵、静态构建与发布体系](#8-测试矩阵静态构建与发布体系)
9. [V1 已知缺陷回溯（含 A.1 修复说明）与后续路线图](#9-v1-已知缺陷回溯含-a1-修复说明与后续路线图)

---

## 1. V2 为什么重写：从「泛颜值工具」聚焦到「真实美妆工作台」

在 V1 阶段，我们把目标定得很大（三端客户端、全身穿搭预留、单一 AI 报告页），结果发现两个真实痛点：
1. **对新手与日常使用门槛高**：打开页面直接就是一个需要登录的工作台，缺少清晰的一图上手指引和能自由逛的产品色号库；
2. **穿搭与彩妆混杂导致认知臃肿**：用户打开美妆工具最核心的问题其实是「底色冷暖怎么选」「手边那几支唇釉腮红能搭吗」「今天穿这件衣服嘴唇该涂浓还是淡」「怎么几分钟跟画出来」——而不是填写身高体重腰围和全身衣橱。

因此，**Veylumi V2** 确立了清晰的产品收敛原则：
- **80% 硬核美妆实用**：真实可用色号库、Findation 式已知彩妆锚点推导、CIELAB $\Delta E$ 同系平替与零缝隙比色、极速 3 步 / 完整 8 步可勾选跟练教程、避雷反选（记下哪些粉底发黄、哪些眼影卡粉）。
- **20% 面周协调（Face-Framing Harmony）**：只抓离脸最近的「上衣领口颜色、金属耳饰冷暖与随身包袋色块」，一句话联动唇颊明暗度调整。
- **日韩清透妆容优先**：无论是自己帮伴侣日常画清透日韩妆，还是女生清晨出门挑色，全站视觉和默认预设围绕 **「清冷韩系柔雾（`korean-soft`）」** 与中美高可达性的日韩/欧美/国货单品构建。

---

## 2. 快速上手：线上体验与本地开发运行

### 方式 A：直接访问 GitHub Pages 线上版（推荐，手机即点即用）

- **L1 官网首页**：https://liyuk.github.io/veylumi/
- **L2 核心工具页**：
  - 一图上手指南：https://liyuk.github.io/veylumi/how-it-works
  - 双区真实产品库：https://liyuk.github.io/veylumi/catalog
  - CIELAB 平替实验室：https://liyuk.github.io/veylumi/shade-lab
  - 个人画室与 AI 妆造台：https://liyuk.github.io/veylumi/workspace 、https://liyuk.github.io/veylumi/studio
- **L3 单品与妆风示例**：
  - fwee 唇颊两用布丁膏：https://liyuk.github.io/veylumi/catalog/spu-fwee-pudding-pot
  - rom&nd 果汁镜面唇釉：https://liyuk.github.io/veylumi/catalog/spu-romand-juicy-tint
  - 清冷韩系柔雾妆风攻略：https://liyuk.github.io/veylumi/looks/korean-soft

### 方式 B：本地全栈运行（Node.js ≥ 22.13）

```bash
npm ci

# 终端 1：启动本地 Node API（状态持久化、SSE 任务队列与推荐网关）
npm run api:local

# 终端 2：启动 Web 前端开发服务（默认 http://localhost:3000）
npm run dev
```

常用工程脚本速查：

```bash
npm run catalog:verify      # 校验 53 SPUs / 133 SKUs 双区价格、图片与链接格式
npm run tokens:generate     # 从 packages/design-tokens/tokens.json 重新生成 CSS Token
npm run i18n:generate       # 验证 348 条中英语义词条并导出资源
npm run typecheck           # 全仓 TypeScript 类型校验
npm run lint                # ESLint 检查
npm test                    # 契约生成 + Next/Vinext 构建 + 20 组共 68 条单测与集成测试
npm run build:static        # 构建静态导出产物并重写 /veylumi 基础路径与目录兜底
```

---

## 3. L1 / L2 / L3 多级架构与实机界面导览（含实拍截图）

V2 将「公开官网科普与选品体验」与「登录态个人画室」清晰分层，所有页面均经过 `1440×900` 桌面端与 `390×844` 手机端实测。

### 3.1 L1 官网首页 `/`

首屏直接呈现水光透亮的人像主视觉、清晰的三按钮行动路径、悬浮的当期日韩试色卡预览，以及下方互动式「1 张照片三步工作原理」模块、Bento 能力矩阵、5 套妆风横滑展廊与访客/会员切换入口。

![V2 官网首页 L1](screenshots/v2-01-home-hero.png)

### 3.2 L2 一图上手指南 `/how-it-works`

用图文对照说明什么样的自然光照照片最准（面向窗边自然散射光、避开霓虹与重美颜），并支持点击 3 位不同底调的内置模特（Yuki 暖中性 / Sora 冷粉调 / Claire 中性橄榄）实时预览算法输出差异。

![一图上手指南 L2](screenshots/v2-02-how-it-works.png)

### 3.3 L2 双区产品与平替库 `/catalog`

支持按 **9 大彩妆品类**（妆前、遮瑕、底妆、定妆、修容、眉部、眼妆、腮红、唇妆）与 **2 大配饰品类**（耳饰、包袋）切换，并按 `日韩 / 欧美 / 国货` 产地、肤质适配、价位带及「仅看当前国家官方在售」实时过滤；同一 SPU 卡片上可直接点圆点切换 sibling 色号预览。

![双区产品库 L2](screenshots/v2-03-catalog.png)

### 3.4 L2 CIELAB 平替实验室 `/shade-lab`

针对某款心仪色号（如全球断货或海淘较贵单品），计算 **CIELAB $\Delta E_{76}$ 色差**、明度差与红黄偏暖偏冷差，优先筛选当前国家（中国大陆 / 美国海外）本地官方通道可买到的跨品牌平替；下方提供 **零缝隙双色拼接比色面板**，纯白内衬下零干扰肉眼比对。

![平替实验室 L2](screenshots/v2-04-shade-lab.png)

### 3.5 L3 全量静态单品页 `/catalog/[spuId]`（共 53 个 SPU 页）

每个系列均生成独立静态详情页：展示官网实拍大图、系列下全量在售色号胶囊选择器、CN ¥ 与 US $ 双区通道对比卡片与直达官网链接、个人化妆台反馈标签（`真爱空瓶` / `日常在用` / `上脸偏黄` / `容易卡粉` / `颜色过深`）、跨品牌 $\Delta E$ 平替列表与手法跟练视频。

![fwee 布丁膏单品详情页 L3](screenshots/v2-05-pdp-fwee.png)

### 3.6 L3 五大日常妆风攻略页 `/looks/[styleId]`

覆盖 `清冷韩系柔雾`、`松弛编辑通勤`、`智性新中式清雅`、`温柔法式轻复古`、`美式极简 Clean Girl` 5 套静态妆风页；页内可直接切换 7 种上衣领口颜色，观察领口变化对唇颊彩度与五金耳饰的实时调整建议，并展开完整 8 步 SKU 清单。

![清冷韩系柔雾妆风页 L3](screenshots/v2-06-look-korean.png)

### 3.7 登录态个人画室与 AI 妆造台 `/workspace` & `/studio`

访客点击「登录 / 进入工作台」即可一键无密体验（或用 10 秒完成 Findation 肤色与已知单品冷启动），进入个人画室与 AI 妆造台：
- **今日画室**：显示肤色通行证、**7 色上衣领口互动条** 与当前最顺手 4 件核心单品情绪板；
- **AI 妆造台**：支持 **无图直出 / 3 套示例模特照 / 上传正面自然光照** 三种入口，自由切换 **极速 3 步 ↔ 完整 8 步**、单槽位换款实时重算总价，一键导出 `1080×1350` 高清 PNG 妆卡与 Markdown 清单。

![个人画室 Workspace](screenshots/v2-07-workspace.png)

![AI 妆造台 Look Studio](screenshots/v2-08-studio.png)

### 3.8 移动端适配（`390×844` 实测）

公开站点在窄屏下采用轻盈顶部汉堡抽屉、不重叠的双栏切换控件与流式单栏卡片；进入 `/workspace` 工作台后切换为 **四标签底部导航栏 + 底部弹出式详情抽屉（Bottom Sheet）**，全站保证零水平溢出。

<p>
  <img src="screenshots/v2-09-mobile-home.png" alt="手机端 L1 首页" width="320" />
  &nbsp;&nbsp;&nbsp;
  <img src="screenshots/v2-10-mobile-workspace.png" alt="手机端工作台" width="320" />
</p>

---

## 4. 双区真实商品库与 CIELAB $\Delta E$ 算法引擎

### 4.1 SPU / SKU 层级与真实商店抓取

与 V1 写死单条测试数据不同，V2 在 `scripts/catalog/` 建立了一套可复现的数据工坊：
1. [`sources.mjs`](../scripts/catalog/sources.mjs) 定义 **21 个品牌 manifest 字段条目** 与 **53 组 SPU 种子**；
2. [`fetch.mjs`](../scripts/catalog/fetch.mjs) 直接请求各品牌官方 Shopify `/products.json`（支持 `--only-missing` 增量拉取以稳定保留历史 SKU ID），提取真实 `externalVariantId`、`externalSku`、美元售价、库存与 Variant 官图写入 `packages/catalog/raw-snapshot.json`；
3. [`build.mjs`](../scripts/catalog/build.mjs) 结合 [`color-science.mjs`](../scripts/catalog/color-science.mjs) 为每条 SKU 算出精确 **CIELAB ($L^*, a^*, b^*$)** 三维色彩坐标，生成 **CN ¥ / US $** 双通道 Offer 并绑定 **14 篇跟练教程**；
4. [`verify.mjs`](../scripts/catalog/verify.mjs) 强制校验 schema、品类非空、色值合法、双区货币及全量 133 个官图与官网 URL 格式（可选 `--check-links` 探测线上 HTTP 状态）。

### 4.2 当前库容分布（实测 `health-report.json`）

- **总规模**：**53 个 SPU / 133 个在售 SKU / 14 篇教程**
- **两大领域**：美妆 9 类共 **116 个 SKU**；面周配饰 2 类（耳饰 `7` + 包袋 `10`）共 **17 个 SKU**
- **日韩清透专区亮点**：在原有 `CANMAKE`、`CLIO · Peripera`、`Dasique` 基础上，新增 **13 款实采热门 SPU（35 个变体色号）**：
  - `fwee`：唇颊两用布丁膏、玻璃糖果水光果冻膏、柔融双色微醺腮红、3D 透明玻璃丰盈唇釉
  - `rom&nd`：果汁持久镜面唇釉、玻璃水光融唇棒、水光镜面彩色唇蜜、果汁滚珠清透腮红
  - `CANMAKE`：泪袋卧蚕四格盘、水光清凉融唇膏
  - `Dasique`：丝绒柔纱芭蕾系列腮红
  - `TIRTIR`：红蛋持妆气垫、清透水光护肤气垫
- **双区可达性**：CN 报价 **133 / 133**（其中本国官方渠道 **60**、其余标明跨境参考），US 官方本地直购 **133 / 133**，官方商品图片覆盖 **133 / 133 (100%)**。

### 4.3 个性化推荐与评分机制（[`packages/domain`](../packages/domain)）

- **单品适配评分（`evaluateSkuSuitability`）**：综合考量当前国家购买便利度、底色（冷/暖/中性）与深浅协调、肤质兼容度（干皮避雾面控油、油皮优持妆）、化妆台已有同系相似色提醒、以及用户历史标注的负面排雷（如标注某款 `too-yellow` 将自动降权同温差高黄调色号）。
- **整套妆容生成引擎（`generateCompleteLook`）**：围绕「底色 + 肤质 + 场合 + 季节 + 妆风 + 领口颜色 + 预算带」一次输出完整 8 步计划，标注每步核心 3 步标记、手法用量避雷、每步主选与备选单品及面周配饰五金冷暖方案。

---

## 5. 外观与设计系统：风格 2「韩系清透水光风」

V2.0.0 将全站从原本偏厚重/偏暖大地色调的试错方案，彻底统一升级为 **「风格 2 · 韩系清透水光风（冰白微樱粉、清冷透亮不甜腻）」**：

| 设计层面 | 具体规范 |
| --- | --- |
| **核心画布与微光** | 冰瓷白 `#f8f9fc` 叠加极淡左上樱雾 `rgba(246, 224, 236)` 与右上冰雾蓝 `rgba(220, 236, 252)` 轻盈渐层 |
| **核心强调与文字** | 清透冷玫瑰樱 `#d97c98`（Hover `#c36381`）作为主行动渐变色；冷灰炭黑 `#232630` 正文；次要文字 `#626878` |
| **材质与表面** | 磨砂玻璃通透卡片 `rgba(255, 255, 255, 0.86)` + `backdrop-filter: blur(14px)` + 冷灰细线边框 `#e5e9f2` |
| **防偏色特别护栏** | 平替实验室与双色拼色比对框（`.v2-lab-card`、`.v2-dupe-card`、`.v2-swatch-block`）内部强制采用 **#ffffff 纯中性白底与纯平色块**，规避环境粉调引发的视觉误差 |
| **Radix 底座配置** | 统一 `<Theme appearance="light" accentColor="pink" grayColor="slate" radius="large">` 与跨端 Token [`packages/design-tokens/tokens.json`](../packages/design-tokens/tokens.json) |

---

## 6. AI 采样链路、零存储隐私与反幻觉机制

1. **静态模式本地 Canvas 采样**：在 GitHub Pages 零后端模式下，上传正面自然光照照片后仅在当前浏览器内存的 Canvas 中对脸颊、额头、下颌高光/避阴影采样出 sRGB 均值并转入 CIELAB 计算底调与深浅分档；**原图字节流采样完毕立即释放，不写入持久存储也不发往远程服务器**。
2. **可选 3 天本地缩略图保留**：仅当用户主动开启对比保留时，才在浏览器 `localStorage` 保存一张最大 `360px` 压缩缩略图，并在我的空间隐私审计账本提供倒计时清理与 1 键全面抹除（`clearAllData`）。
3. **仅存标签页内存的 BYOK**：用户在本地设置填入自备 OpenAI 兼容视觉 API Key 时，仅保留在 `window.sessionStorage` 中，关闭当前标签页自动销毁，服务端日志亦绝不打印或留存明文凭证。
4. **严格 AI 反幻觉护栏**：无论采用本地 Canvas、Codex CLI 还是 BYOK Vision，视觉分析层只产出光影/肌理/色调观察；页面最终渲染的**所有品牌名、色号、Hex 值、价格与官网直链，100% 确定性地索引自 verified 目录 `packages/catalog/catalog.json`**，杜绝模型凭空捏造不存在的色号。

---

## 7. 仓库结构、Web-First 端收敛与后端契约

V2 为保证单兵/双人高频迭代效率，正式移除历史遗留的 `apps/ios` 与 `apps/android` 原生原型，专注于一套高质量桌面 + 手机 Web 应用及周边契约服务：

```text
veylumi/
├── apps/web/                     # Next.js App Router + Vinext (Vite 8) SSG/SSR 前端
│   ├── app/
│   │   ├── page.tsx              # L1 品牌官网首页
│   │   ├── how-it-works/         # L2 一图上手指南
│   │   ├── catalog/              # L2 产品库 + L3 [spuId] 53 套全量 SPU 静态页
│   │   ├── looks/                # L3 [styleId] 5 套妆风静态攻略页
│   │   ├── shade-lab/            # L2 CIELAB ΔE 平替与零缝隙拼色实验室
│   │   ├── privacy/              # L2 零存储与反幻觉白皮书
│   │   ├── workspace/ & studio/  # 登录态个人画室与 AI 妆造工作台 (WorkbenchClient)
│   │   └── admin/                # 完全孤立的目录健康巡检台（无用户导航链接）
│   └── public/brand/             # 4 张韩系清透水光风格主视觉大图
├── packages/
│   ├── catalog/                  # 唯一商品数据 truth (catalog.json, raw-snapshot.json, health-report.json)
│   ├── domain/                   # color-science.ts, look-engine.ts, suitability.ts, v2.ts
│   ├── i18n/                     # 348 条中英双语语义 key（zh-CN / en-US 100% 一致性校验）
│   ├── design-tokens/            # tokens.json → CSS 主题变量生成器
│   ├── api-contract/             # OpenAPI spec 与生成的 TypeScript 接口类型
│   └── client-contract/ & recommendation-contract/
├── services/
│   ├── api/                      # 本地 Node REST + SSE Server API（If-Match 乐观锁并发）
│   └── recommendation/           # 独立 rules-v2 排序评分微服务（支持中美通道优先权）
├── scripts/catalog/              # Shopify 真实变体采集与 CIELAB 构筑验证脚本
├── build/static-rewrite.mjs      # 为 GitHub Pages 子路径 /veylumi 改写前缀并补全目录 index 兜底
├── docs/                         # 本项目说明、设计文档与 10 张 V2 实拍截图 (v2-01~v2-10)
└── tests/                        # 20 组共 68 项 node --test + Playwright E2E
```

---

## 8. 测试矩阵、静态构建与发布体系

- **单元测试与集成测试（`tests/*.test.mjs`，共 20 个文件 / 68 项断言全部通过）**：
  - `catalog-sku.test.mjs`：验证 `53 SPU / 133 SKU / 11 品类 / 100% 官方图与 CIELAB 坐标`；
  - `i18n.test.mjs`：扫描全站 L1/L2/L3 页面与组件内所有 `t("...")` 调用，确保 **348 个语义 key** 零缺失、设计令牌一致且用户侧全路径无 `/admin` 链接；
  - `rendered-html.test.mjs`：实测 Vinext SSR 产物对 `/`、所有 L2 路由、典型 L3 静态详情路由及隔离 `/admin` 的 HTML 渲染输出；
  - `v2-api-operations.test.mjs` & `v2-look-engine.test.mjs`：覆盖完整妆容生成、`rules-v2` 中美权重、`setAuthenticated`、乐观锁更新与负反馈避雷。
- **静态构建与浏览器 E2E 审计**：
  - `npm run build:static` 通过 Vinext SSG 导出 **67 个静态路由（0 skipped）**，经 [`build/static-rewrite.mjs`](../build/static-rewrite.mjs) 重写 `132` 个文本文件的 `/veylumi` 子路径并自动补全 `/catalog/index.html` 与 `/looks/index.html`；
  - 使用真实 Chrome 对静态导出产物进行桌面（`1440×900`）+ 手机（`390×844`）全流程自动化验证：0 console error、0 page error、0 本地 4xx/5xx、手机端 0 横向溢出。
- **GitHub Actions 双工作流**：
  - `.github/workflows/ci.yml`：自动执行 `lint`、`typecheck`、`npm test`；
  - `.github/workflows/pages.yml`：每次推送到 `main` 自动构建静态包并发布至 GitHub Pages。

---

## 9. V1 已知缺陷回溯（含 A.1 修复说明）与后续路线图

### 9.1 已彻底解决的 V1 遗留缺陷

- **V1 附录 `A.1 Web 端语言切换失效` 已根除**：V1 时期语言按钮曾被全局 CSS 隐藏且设置弹窗保存后会遭旧 `fetchDb` 轮询覆盖。V2 将 `中文 / EN` 与 `CN ¥ / US $` 置顶为常驻可见控件（桌面端 + 手机端同步展示），并重构 `useVeylumiStore` 本地与服务端操作序列表，经浏览器自动化实测切换并等待异步同步后 **不再回弹**。

### 9.2 后续实用迭代路线

- **日常化妆台实战深化**：支持自定义补录尚未在目录里的私藏口红/底妆色号（输入色号与大概偏差后参与拼色与避雷计算）；
- **日韩与国内新锐小众品牌持续增补**：按需一键 `--only-missing` 从官方门店增量同步更多热门平价与专柜单品；
- **轻量化社区打卡与妆容分享**：在现有 `PNG` 妆卡导出基础上，继续沉淀妆容笔记模板，方便给身边人按图索骥复刻日常清透妆面。
