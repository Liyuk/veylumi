<div align="center">

# Veylumi

**个人美妆决策、双区色号库与 CIELAB ΔE 平替智能站点**

*Personal beauty shade matching, CIELAB ΔE cross-brand dupes, and 3/8-step editorial lookbooks — 80% real beauty utility + 20% face-framing harmony, zero-upload privacy.*

<p>
  <a href="https://github.com/Liyuk/veylumi/actions/workflows/ci.yml">
    <img src="https://github.com/Liyuk/veylumi/actions/workflows/ci.yml/badge.svg" alt="CI" />
  </a>
  <a href="https://github.com/Liyuk/veylumi/actions/workflows/pages.yml">
    <img src="https://github.com/Liyuk/veylumi/actions/workflows/pages.yml/badge.svg" alt="Deploy static demo to GitHub Pages" />
  </a>
  <a href="https://github.com/Liyuk/veylumi/releases/tag/v2.4.0">
    <img src="https://img.shields.io/badge/release-v2.4.0-d97c98" alt="Release v2.4.0" />
  </a>
  <img src="https://img.shields.io/badge/node-%3E%3D22.13-339933" alt="Node >= 22.13" />
  <img src="https://img.shields.io/badge/catalog-213%20SPUs%20%2F%20477%20Shades-e59ab2" alt="213 SPUs / 477 Shades" />
  <img src="https://img.shields.io/badge/static%20routes-385-6c7a96" alt="385 Static Routes" />
  <img src="https://img.shields.io/badge/tests-74%20passing-4c9a70" alt="74 Tests Passing" />
</p>

<p>
  <a href="https://liyuk.github.io/veylumi/"><b>🌐 在线体验 (GitHub Pages)</b></a>
  &nbsp;·&nbsp;
  <a href="https://liyuk.github.io/veylumi/dupes"><b>✨ 157 款平替全库</b></a>
  &nbsp;·&nbsp;
  <a href="docs/PROJECT.md"><b>📖 项目全貌文档</b></a>
  &nbsp;·&nbsp;
  <a href="CHANGELOG.md"><b>📝 更新日志</b></a>
  &nbsp;·&nbsp;
  <a href="https://liyuk.github.io/veylumi/llms.txt"><b>🤖 llms.txt</b></a>
</p>

<br />

<img src="docs/screenshots/v2-01-home-hero.png" alt="Veylumi V2 L1 官网首页实拍" width="880" />

</div>

---

## 核心能力 · 80% 美妆实用 + 20% 面周协调

Veylumi 聚焦用户每天真正纠结的美妆决策：**选准底色与色号、找到本地买得到的平替、管理开封保质期并复用手边现有化妆品，并在几分钟内跟练完成与上衣领口、耳饰/项链/发饰/镜框/包袋色彩冷暖和谐的清透妆面**——而非填不完的全身穿搭尺码表单。

| 维度 | 核心设计亮点 |
| --- | --- |
| **L1/L2/L3 访客与工作台分离** | 免登录即可浏览官网首页、一图上手指南、双区真实色号库、157 个平替矩阵、隐私白皮书与全量单品/妆风页；按需一键免密进入 `/workspace` 与 `/studio` 保存个人化妆包、自定义单品与妆容手账 |
| **MECE 面周配饰五区架构** | 20% 面周配饰采用正交空间分区：**耳廓区 `earring`（耳钉/耳圈/耳坠）· 颈部 `necklace`（锁骨链/吊坠/choker）· 颅顶发饰 `hairwear`（发箍/发夹/发圈）· 眉眼 `eyewear`（光学镜框/墨镜）· 随身包袋 `bag`（托特/腋下包）**；Look Studio 自动生成 4 槽位面周联动推荐 |
| **双轨超全中美双区商品目录** | 融合官方 Shopify storefront 增量直采（434 SKUs）与官网专柜核验条目（43 SKUs），覆盖 **68 个品牌 / 213 SPUs（157 彩妆 + 56 面周配饰）/ 477 真实色号（410 彩妆 + 67 配饰）/ 16 篇跟练教程 / 100% 官网实拍图**（新增 `Estée Lauder DW`、`Giorgio Armani`、`NARS`、`CT`、`Dior`、`YSL`、`SAIE`、`REFY`、`Makeup by Mario`、`ILIA`、`Fenty Beauty`、`Gorjana`、`Missoma`、`Lele Sadoughi`、`Jennifer Behr`、`Emi Jay`、`Slip`、`JINS`、`Le Specs` 等），补齐素颜霜、散粉、定妆喷雾、护唇膏与五大配饰全区，支持 `CN ¥`（224 本地官旗）与 `US $`（477 本地官方）切换 |
| **CIELAB ΔE<sub>76</sub> 平替实验室与 157 个对比页** | 为 410 个彩妆色号标定 CIELAB（`L*, a*, b*`）与 `subCategory` 细分分组，在 **#FFFFFF 纯中性白内衬** 下做零缝隙拼色与同细分平替（定妆喷雾仅匹配定妆喷雾、散粉匹配散粉、眼线匹配眼线）；157 个彩妆系列均拥有专属 `/dupes/[spuId]` 程序化对比矩阵页与 `[data-aeo-summary]` 直接结论 |
| **PAO 保质期体检 & Canvas 本地试色取色** | 「我的化妆包」支持全部 **477 SKU** 即时搜索、按 `6M/12M/18M/24M` 评估开封剩余寿命并一键直达平替补货；内置 **零上传 Canvas 试色取色器**（即时释放 `blob:` URL，绝不传图上云），可对本地试色照点选抓色、反查官方平替或保存库外自定义单品 |
| **SEO / GEO / AEO & 零存储隐私** | 逐路由独立 Canonical、8 类 JSON-LD Schema 与双语可见 FAQ；构建期自动产出 `robots.txt`、`sitemap.xml`（381 URL）、`llms.txt` 与 `llms-full.txt`；人像光色与试色采样全程留在浏览器 Canvas 内存并即时丢弃原图 |

---

## 界面实拍导览

全站采用 **「风格 2 · 韩系清透水光风（冰瓷白 `#f8f9fc` + 清冷微樱粉 `#d97c98`）」**，所有页面均经过 `1440×900` 桌面端与 `390×844` 移动端实机检验。

<table>
  <tr>
    <td width="50%" align="center">
      <a href="https://liyuk.github.io/veylumi/dupes/spu-fwee-pudding-pot">
        <img src="docs/screenshots/v2-11-dupes-fwee.png" alt="157 款平替对比矩阵页 (/dupes/spu-fwee-pudding-pot)" />
      </a>
      <br />
      <b>程序化平替对比矩阵</b> · AEO 直接结论 + ΔE<sub>76</sub> 对比表
    </td>
    <td width="50%" align="center">
      <a href="https://liyuk.github.io/veylumi/shade-lab">
        <img src="docs/screenshots/v2-04-shade-lab.png" alt="CIELAB 平替实验室 (/shade-lab)" />
      </a>
      <br />
      <b>CIELAB 平替实验室</b> · 纯白内衬零缝隙双色比色
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="https://liyuk.github.io/veylumi/catalog">
        <img src="docs/screenshots/v2-03-catalog.png" alt="中美双区真实色号库 (/catalog)" />
      </a>
      <br />
      <b>双区真实色号库</b> · 9 彩妆 + 5 MECE 配饰区 · 同卡试色预览
    </td>
    <td width="50%" align="center">
      <a href="https://liyuk.github.io/veylumi/catalog/spu-fwee-pudding-pot">
        <img src="docs/screenshots/v2-05-pdp-fwee.png" alt="fwee 唇颊两用布丁膏单品页 (/catalog/spu-fwee-pudding-pot)" />
      </a>
      <br />
      <b>L3 单品详情页（213 SPU）</b> · 双区官旗比价 &amp; 化妆包打标
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="https://liyuk.github.io/veylumi/workspace">
        <img src="docs/screenshots/v2-07-workspace.png" alt="个人画室 (/workspace)" />
      </a>
      <br />
      <b>个人画室（Workspace）</b> · 7 色领口实时呼应与单品情绪板
    </td>
    <td width="50%" align="center">
      <a href="https://liyuk.github.io/veylumi/studio">
        <img src="docs/screenshots/v2-08-studio.png" alt="AI 妆造台 (/studio)" />
      </a>
      <br />
      <b>AI 妆造台（Look Studio）</b> · Vanity 复用 · 3/8 步 · PNG 导出
    </td>
  </tr>
</table>

<details>
<summary>展开查看更多页面与移动端（390×844）实拍截图</summary>
<br />

<table>
  <tr>
    <td width="50%" align="center">
      <a href="https://liyuk.github.io/veylumi/how-it-works">
        <img src="docs/screenshots/v2-02-how-it-works.png" alt="一图上手指南 (/how-it-works)" />
      </a>
      <br />
      <b>一图上手指南</b> · 光线正反例与 3 位底调示例模特实时对比
    </td>
    <td width="50%" align="center">
      <a href="https://liyuk.github.io/veylumi/looks/korean-soft">
        <img src="docs/screenshots/v2-06-look-korean.png" alt="清冷韩系柔雾妆风攻略页 (/looks/korean-soft)" />
      </a>
      <br />
      <b>L3 妆风攻略页（5 套）</b> · 领口布片调色与完整 8 步清单
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/v2-09-mobile-home.png" alt="手机端 L1 首页 (390×844)" width="280" />
      <br />
      <b>手机端首页 (390×844)</b> · 零横向溢出自适应排版
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/v2-10-mobile-workspace.png" alt="手机端工作台 (390×844)" width="280" />
      <br />
      <b>手机端工作台</b> · 四标签底部导航 + Bottom Sheet 抽屉
    </td>
  </tr>
</table>

</details>

---

## 全站路由与 SEO / GEO 入口矩阵

| 层级 | 在线访问地址 | 说明 |
| --- | --- | --- |
| **L1** | [官网首页 `/` ](https://liyuk.github.io/veylumi/) | 日光水光 Hero、1 图三步交互演示、5 大妆风展廊、精选色号与 5 组 AEO 常见问答 |
| **L2** | [一图上手指南 `/how-it-works`](https://liyuk.github.io/veylumi/how-it-works) | 自然光拍照避坑清单与 3 位不同底调内置模特（Yuki / Sora / Claire）采样差异对比 |
| **L2** | [双区真实产品库 `/catalog`](https://liyuk.github.io/veylumi/catalog) | 9 大彩妆 + 5 大 MECE 面周配饰区、13 类子品与彩妆全细分胶囊、产地、肤质、预算与官旗过滤 |
| **L2** | [CIELAB 平替实验室 `/shade-lab`](https://liyuk.github.io/veylumi/shade-lab) | 跨品牌 ΔE<sub>76</sub> 细分检索、零缝隙双色拼接面板 & 零上传本地 Canvas 试色取色器 |
| **L2** | [157 款平替全库 `/dupes`](https://liyuk.github.io/veylumi/dupes) | 覆盖全部 157 款在售彩妆 SPUs 的平替索引中心与最省价对比 |
| **L3** | [`/dupes/spu-fwee-pudding-pot`（共 157 页）](https://liyuk.github.io/veylumi/dupes/spu-fwee-pudding-pot) | 单系列程序化平替对比矩阵、AEO 直接结论卡、`ItemList` & `FAQPage` Schema |
| **L3** | [`/catalog/spu-fwee-pudding-pot`（共 213 页）](https://liyuk.github.io/veylumi/catalog/spu-fwee-pudding-pot) | 单品官方大图、全色号切换、CN/US 双区通道与 `ProductGroup` Schema |
| **L3** | [`/looks/korean-soft`（共 5 页）](https://liyuk.github.io/veylumi/looks/korean-soft) | 五大日常妆风 8 步教程、4 槽位面周点睛微调与 `HowTo` 结构化攻略 |
| **L2** | [隐私与反幻觉白皮书 `/privacy`](https://liyuk.github.io/veylumi/privacy) | Canvas 内存采样、3 天缩略图清理审计与一键抹除控制 |
| **App** | [我的画室 `/workspace`](https://liyuk.github.io/veylumi/workspace) · [AI 妆造台 `/studio`](https://liyuk.github.io/veylumi/studio) | 登录态个人工作台、477 SKU 化妆包搜索、PAO 保质期体检、Canvas 试色录入自定义单品、Vanity-First 生成与妆卡导出（均标 `noindex`） |
| **SEO / GEO** | [`sitemap.xml`](https://liyuk.github.io/veylumi/sitemap.xml) · [`robots.txt`](https://liyuk.github.io/veylumi/robots.txt) · [`llms.txt`](https://liyuk.github.io/veylumi/llms.txt) · [`llms-full.txt`](https://liyuk.github.io/veylumi/llms-full.txt) | 381 条纯净公开 URL、AI 爬虫授权声明与全库 477 SKU Markdown 知识快照 |

---

## 系统架构数据流

```mermaid
flowchart LR
  S["Dual-Track Official Catalog (68 Brands)"] --> C["scripts/catalog/ (Fetch & CIELAB Build)"]
  C --> DB["packages/catalog (213 SPUs / 477 SKUs / 16 Tutorials)"]
  DB --> D["packages/domain (MECE 5-Zone & PAO & Delta E76 Engine)"]
  DB --> SEO["scripts/seo/generate.mjs (sitemap 381 URLs & llms.txt)"]
  D --> WEB["apps/web (Next.js 16 + Vinext SSG -> 385 Routes)"]
  SEO --> WEB
  WEB --> GHP["GitHub Pages Static Site (Canvas Sampling & localStorage)"]
  WEB -. "Local Full-Stack Mode" .-> API["services/api & services/recommendation"]
```

---

## 隐私与 AI 反幻觉机制

1. **原图与试色照永不落盘**：静态模式下，正面自然光照采样与臂试色取色器均在浏览器内存 Canvas 完成，绘入后立即 `revokeObjectURL` 释放并在清空/卸载时清零画布，原图永不传往服务端或写入 `localStorage`。
2. **可选 3 天本地缩略图**：仅当主动勾选对比保留时，才在浏览器 `localStorage` 保存一张最大 `360px` 压缩缩略图并在 72 小时后自动过期销毁，支持审计页面一键全部抹除。
3. **标签页级 BYOK Key**：本地全栈模式下可选接入自备 OpenAI 兼容视觉模型 Key，仅暂存于 `window.sessionStorage`，关闭标签页即销毁。
4. **严格防虚构护栏**：AI 分析层仅产出光影与色阶描述；页面推荐的所有品牌、色号、Hex 值、渠道价与官网链接 **100% 确定性索引自 `catalog.json`**，绝不编造不存在的色号（自定义化妆包单品则明确标注为本地用户条目并关联最近似官网对照色）。

---

## 快速运行与工程命令

### 方式 A：零配置线上体验

直接打开 [https://liyuk.github.io/veylumi/](https://liyuk.github.io/veylumi/)，无需注册即可浏览全站所有公开页面、平替矩阵与示例模特；点击右上角 **「登录 / 进入工作台」** 即可体验本地持久化化妆台与 PAO 保质期体检。

### 方式 B：本地全栈运行（Node.js ≥ 22.13）

```bash
git clone https://github.com/Liyuk/veylumi.git
cd veylumi
npm ci

# 终端 1：启动本地 Node API（状态乐观锁合并、SSE 分析队列与推荐网关）
npm run api:local

# 终端 2：启动 Web 开发服务（http://localhost:3000）
npm run dev
```

### 技术栈与仓库结构

- **前端 & 静态导出**：Next.js `16.2.6` · React `19.2.6` · Vinext `0.0.50` / Vite `8.0.13` · Radix UI Themes `3.3.0` · TypeScript `5.9.3` · Playwright `1.62.1`

```text
veylumi/
├── apps/web/               Next.js App Router + Vinext (Vite 8) 前端与 385 路由静态导出
│   ├── app/                L1 首页、L2 专题页（含 SwatchEyedropper）、213 SPU 单品页、157 平替页、工作台
│   └── public/             brand/ 主视觉图及生成的 robots.txt / sitemap.xml / llms*.txt
├── packages/
│   ├── catalog/            213 SPU / 477 SKU / 16 教程唯一数据源 (catalog.json)
│   ├── domain/             color-science、look-engine (MECE 4槽位/PAO/Hex)、pao、suitability
│   ├── i18n/               466 条中英双语语义词条 (zh-CN / en-US)
│   └── design-tokens/      风格 2（冰白微樱粉）跨端设计令牌与 CSS 生成器
├── services/               本地 Node API (SSE / 乐观锁) & 独立 rules-v2 推荐微服务
├── scripts/                catalog/ (Shopify 增量 + Curated Official 双轨构筑) & seo/ 生成
├── docs/                   项目全貌文档、设计规范与 11 张全端实拍截图
└── tests/                  21 组 74 项 node --test 单元/集成测试
```

### 常用校验与构建命令

| 命令 | 说明 |
| --- | --- |
| `npm run catalog:verify` | 校验 213 SPUs / 477 SKUs / 16 教程（14 MECE 类目）及双区价格图片完整性 |
| `npm run seo:generate` | 生成 `robots.txt`、`sitemap.xml`（381 URL）、`llms.txt` 与 `llms-full.txt` |
| `npm run tokens:generate` | 从设计令牌生成主题 CSS 变量 |
| `npm run i18n:generate` | 校验 466 条中英双语语义 key 并输出资源 |
| `npm run typecheck` | 全仓 TypeScript 类型校验 |
| `npm run lint` | ESLint 静态检查 |
| `npm test` | 生成契约、构建产物并运行全部 **21 组 74 项** 单元/集成测试 |
| `npm run build:static` | 执行 `seo:generate`、导出 **385 个静态路由** 并完成 `/veylumi` 前缀重写与目录兜底 |

---

## 文档与版本演进

- **完整系统文档（含架构与全量截图）**：[`docs/PROJECT.md`](docs/PROJECT.md)
- **更新日志（V1 → v2.0.0 → v2.1.0 → v2.2.0 → v2.3.0 → v2.4.0）**：[`CHANGELOG.md`](CHANGELOG.md)
- **本地开发说明**：[`DEVELOPMENT.md`](DEVELOPMENT.md)
- **Releases**：[`v2.4.0`](https://github.com/Liyuk/veylumi/releases/tag/v2.4.0) · [`v2.3.0`](https://github.com/Liyuk/veylumi/releases/tag/v2.3.0) · [`v2.2.0`](https://github.com/Liyuk/veylumi/releases/tag/v2.2.0) · [`v2.1.0`](https://github.com/Liyuk/veylumi/releases/tag/v2.1.0) · [`v2.0.0`](https://github.com/Liyuk/veylumi/releases/tag/v2.0.0) · [`v1.0.0`](https://github.com/Liyuk/veylumi/releases/tag/v1.0.0)

*(原 V1 阶段 `apps/ios` 与 `apps/android` 原生原型已于 V2 正式退役，专注打造 Web-first 桌面及手机一体体验。)*
