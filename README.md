<div align="center">

# Veylumi

**先教适合你五官的化妆手法与博主合辑，再用 5 区本地分析和化妆包优先清单把预算降到最低**

*Teaching-first makeup coach: curated beauty creator playlists & local facial-zone placement lessons first -> 5-zone Canvas diagnosis & look feel -> Vanity-first verified shades and CIELAB ΔE dupes with zero-upload privacy.*

<p>
  <a href="https://github.com/Liyuk/veylumi/actions/workflows/ci.yml">
    <img src="https://github.com/Liyuk/veylumi/actions/workflows/ci.yml/badge.svg" alt="CI" />
  </a>
  <a href="https://github.com/Liyuk/veylumi/actions/workflows/pages.yml">
    <img src="https://github.com/Liyuk/veylumi/actions/workflows/pages.yml/badge.svg" alt="Deploy static demo to GitHub Pages" />
  </a>
  <a href="https://github.com/Liyuk/veylumi/releases/tag/v2.4.0">
    <img src="https://img.shields.io/badge/version-v2.5.0-d97c98" alt="Version v2.5.0" />
  </a>
  <img src="https://img.shields.io/badge/node-%3E%3D22.13-339933" alt="Node >= 22.13" />
  <img src="https://img.shields.io/badge/tutorials-8%20lessons%20%2F%2032%20clips-d97c98" alt="8 Lessons / 32 Clips" />
  <img src="https://img.shields.io/badge/catalog-213%20SPUs%20%2F%20477%20Shades-e59ab2" alt="213 SPUs / 477 Shades" />
  <img src="https://img.shields.io/badge/static%20routes-394-6c7a96" alt="394 Static Routes" />
  <img src="https://img.shields.io/badge/tests-78%20passing-4c9a70" alt="78 Tests Passing" />
</p>

<p>
  <a href="https://liyuk.github.io/veylumi/"><b>🌐 在线体验 (GitHub Pages)</b></a>
  &nbsp;·&nbsp;
  <a href="https://liyuk.github.io/veylumi/tutorials"><b>🎓 8 节分区化妆教程 &amp; 博主合辑</b></a>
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

<img src="docs/screenshots/v2-01-home-hero.png" alt="Veylumi v2.5 L1 官网首页实拍" width="880" />

</div>

---

## 核心闭环：化妆教程（AI 分区分析 + 博主合辑）→ 局部匹配 → 商品推荐

Veylumi 最初源于学化妆时最真实的痛点——新手画脏、卡粉、显黄，绝大多数时候不是手边的化妆品不够贵，而是没分清自己的眼型、中庭、对比度以及每一笔究竟该落在哪。`v2.5.0` 将全站用户动线彻底摆回 **「先学手法 → 再认清自己面部局部结构 → 最后用化妆包既有单品或克制平替收口」**：

| 阶段 | 核心能力与设计落地 |
| --- | --- |
| **01 · 分区教程 + 核心博主合辑（`/tutorials` & `/tutorials/[lessonId]`）** | 构建 **8 节结构化课程**（底妆打底、遮瑕提亮、眉部结构、眼部消肿、眼线细节、腮红修容、唇妆氛围、早八 5 分钟通勤）与 **12 位核心美妆博主 32 条分类切片**（毛戈平、程十安、唐毅、春楠、深夜徐老师、Jung Saem Mool、PONY、Risabae、Dear Peachie、Haley Kim、Lisa Eldridge、Ali Andreea，覆盖 B站/小红书/YouTube），拆出 **25 个精准用量步骤**、**16 条翻车即救** 与 **24 条眼脸适配规则**。 |
| **02 · 5 区本地 Canvas 分析 + 局部匹配引擎（`teaching-engine.ts`）** | 浏览器本地对上传人像采样 **额头 T 区 / 两颊苹果肌 / 眼下三角区 / 下颌边缘 / 唇周** 5 个区域 CIELAB 坐标，自动算出 `contrastLevel`（低/中/高对比淡浓颜）、眼下明度差 `underEyeDeltaL` 与两颊红度 `cheekRednessDeltaA`；结合用户的 `eyeType`（内双/单眼皮/窄内双/双眼皮）、脸型中庭与眉唇密度动态排序最优先要练的课与对应博主视频；练后复盘触发即给出具体手法救场卡片。 |
| **03 · 妆风体感对比（`/looks/[styleId]`）** | 在给出 8 步商品单之前，先呈现该妆风的对比度、全脸核心发力点、适配局部特征与搭配博主演示，结合 **7 色上衣领口与 20% MECE 面周五区配饰** 感受完整妆容调性。 |
| **04 · 化妆包优先（Vanity-First）& 68 品牌 477 色号底座** | 学会手法后才落到产品：AI 妆造台与每节课程底部优先置顶你化妆包里已有的色号并算出「还需补买 ¥/\$ 差额」，缺件再由 **68 品牌 / 213 SPU（157 彩妆 + 56 面周配饰）/ 477 SKU** 的实时双区官网库与 CIELAB $\Delta E_{76}$ 实验室（`#FFFFFF` 纯白防偏色）补位，支持 PAO 开封保质期管理与零上传 Canvas 试色取色器。 |

---

## 界面实拍导览

全站采用 **「风格 2 · 韩系清透水光风（冰瓷白 `#f8f9fc` + 清冷微樱粉 `#d97c98`）」**，所有页面均经过 `1440×900` 桌面端与 `390×844` 移动端实机检验。

<table>
  <tr>
    <td width="50%" align="center">
      <a href="https://liyuk.github.io/veylumi/tutorials">
        <img src="docs/screenshots/v2-12-tutorials-hub.png" alt="化妆教程中心与局部特征匹配器 (/tutorials)" />
      </a>
      <br />
      <b>化妆教程中心（/tutorials）</b> · 五官特征匹配器 + 8 节分区课 + 32 条博主合辑
    </td>
    <td width="50%" align="center">
      <a href="https://liyuk.github.io/veylumi/tutorials/eye-shaping">
        <img src="docs/screenshots/v2-13-tutorial-lesson.png" alt="眼部消肿单课拆解 (/tutorials/eye-shaping)" />
      </a>
      <br />
      <b>L3 单课拆解页（8 课）</b> · 用量动作 + 交互眼脸 SVG 适配 + 翻车即救
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="https://liyuk.github.io/veylumi/studio">
        <img src="docs/screenshots/v2-08-studio.png" alt="AI 妆造台 5 区采样与教学前置 (/studio)" />
      </a>
      <br />
      <b>AI 妆造台（Look Studio）</b> · 01 5 区本地采样 → 02 局部教学 → 03 化妆包复用
    </td>
    <td width="50%" align="center">
      <a href="https://liyuk.github.io/veylumi/dupes/spu-fwee-pudding-pot">
        <img src="docs/screenshots/v2-11-dupes-fwee.png" alt="157 款平替对比矩阵页 (/dupes/spu-fwee-pudding-pot)" />
      </a>
      <br />
      <b>程序化平替对比矩阵</b> · AEO 直接结论 + ΔE<sub>76</sub> 对比表
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="https://liyuk.github.io/veylumi/shade-lab">
        <img src="docs/screenshots/v2-04-shade-lab.png" alt="CIELAB 平替实验室 (/shade-lab)" />
      </a>
      <br />
      <b>CIELAB 平替实验室</b> · 纯白内衬零缝隙双色比色
    </td>
    <td width="50%" align="center">
      <a href="https://liyuk.github.io/veylumi/workspace">
        <img src="docs/screenshots/v2-07-workspace.png" alt="个人画室 (/workspace)" />
      </a>
      <br />
      <b>个人画室（Workspace）</b> · 7 色领口实时呼应与单品情绪板
    </td>
  </tr>
</table>

<details>
<summary>展开查看更多页面与移动端（390×844）实拍截图</summary>
<br />

<table>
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
      <b>L3 妆风攻略页（5 套）</b> · 氛围对比度与博主先导 + 8 步清单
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
| **L1** | [官网首页 `/` ](https://liyuk.github.io/veylumi/) | Teaching-First Hero、局部特征互动选课、1 图三步流、5 大妆风、精选色号与常见问答 |
| **L2** | [化妆教程中心 `/tutorials`](https://liyuk.github.io/veylumi/tutorials) | 五官局部特征实时匹配器、8 节分区课、12 位博主 32 条平台分类合辑与化妆包衔接 |
| **L3** | [`/tutorials/eye-shaping`（共 8 页）](https://liyuk.github.io/veylumi/tutorials/eye-shaping) | 单课用具清单、精准用量步骤、交互局部适配 SVG、翻车即救、`HowTo` & `FAQPage` Schema |
| **L3** | [`/looks/korean-soft`（共 5 页）](https://liyuk.github.io/veylumi/looks/korean-soft) | 妆风体感对比度、博主先导演示、7 色领口调色与 8 步清单 |
| **L2** | [一图上手指南 `/how-it-works`](https://liyuk.github.io/veylumi/how-it-works) | 5 区光影采样原理、自然光拍照避坑与 3 位不同底调示例模特实时对比 |
| **L2** | [双区真实产品库 `/catalog`](https://liyuk.github.io/veylumi/catalog) | 9 大彩妆 + 5 大 MECE 面周配饰区、13 类子品与彩妆全细分胶囊、产地、肤质、预算与官旗过滤 |
| **L2** | [CIELAB 平替实验室 `/shade-lab`](https://liyuk.github.io/veylumi/shade-lab) | 跨品牌 ΔE<sub>76</sub> 细分检索、零缝隙双色拼接面板 & 零上传本地 Canvas 试色取色器 |
| **L2** | [157 款平替全库 `/dupes`](https://liyuk.github.io/veylumi/dupes) | 覆盖全部 157 款在售彩妆 SPUs 的平替索引中心与最省价对比 |
| **L3** | [`/dupes/spu-fwee-pudding-pot`（共 157 页）](https://liyuk.github.io/veylumi/dupes/spu-fwee-pudding-pot) | 单系列程序化平替对比矩阵、AEO 直接结论卡、`ItemList` & `FAQPage` Schema |
| **L3** | [`/catalog/spu-fwee-pudding-pot`（共 213 页）](https://liyuk.github.io/veylumi/catalog/spu-fwee-pudding-pot) | 单品官方大图、全色号切换、CN/US 双区通道与 `ProductGroup` Schema |
| **L2** | [隐私与反幻觉白皮书 `/privacy`](https://liyuk.github.io/veylumi/privacy) | Canvas 内存采样、3 天缩略图清理审计与一键抹除控制 |
| **App** | [我的画室 `/workspace`](https://liyuk.github.io/veylumi/workspace) · [AI 妆造台 `/studio`](https://liyuk.github.io/veylumi/studio) | 5 区照片分析、三段式教学与单品出卡、练后手法救场处方、477 SKU 化妆包与 PAO 保质期管理（均标 `noindex`） |
| **SEO / GEO** | [`sitemap.xml`](https://liyuk.github.io/veylumi/sitemap.xml) · [`robots.txt`](https://liyuk.github.io/veylumi/robots.txt) · [`llms.txt`](https://liyuk.github.io/veylumi/llms.txt) · [`llms-full.txt`](https://liyuk.github.io/veylumi/llms-full.txt) | **390** 条纯净公开 URL、AI 爬虫授权声明与课程 + 全库 477 SKU Markdown 知识快照 |

---

## 系统架构数据流

```mermaid
flowchart LR
  T["scripts/tutorials/ (8 Lessons / 12 Creators / 32 Clips)"] --> CUR["packages/catalog/tutorials-curriculum.json"]
  S["Dual-Track Official Catalog (68 Brands)"] --> C["scripts/catalog/ (Fetch & CIELAB Build)"]
  C --> DB["packages/catalog (213 SPUs / 477 SKUs / 16 Tutorials)"]
  CUR --> D["packages/domain (teaching-engine & 5-Zone & Delta E76 Engine)"]
  DB --> D
  CUR --> SEO["scripts/seo/generate.mjs (sitemap 390 URLs & llms.txt)"]
  DB --> SEO
  D --> WEB["apps/web (Next.js 16 + Vinext SSG -> 394 Routes)"]
  SEO --> WEB
  WEB --> GHP["GitHub Pages Static Site (5-Zone Canvas Sampling & localStorage)"]
  WEB -. "Local Full-Stack Mode" .-> API["services/api & services/recommendation"]
```

---

## 隐私与 AI 反幻觉机制

1. **原图与试色照永不落盘**：静态模式下，5 区光照采样与臂试色取色器均在浏览器内存 Canvas 完成，绘入后立即 `revokeObjectURL` 释放并在清空/卸载时清零画布，原图永不传往服务端或写入 `localStorage`。
2. **可选 3 天本地缩略图**：仅当主动勾选对比保留时，才在浏览器 `localStorage` 保存一张最大 `360px` 压缩缩略图并在 72 小时后自动过期销毁，支持审计页面一键全部抹除。
3. **标签页级 BYOK Key**：本地全栈模式下可选接入自备 OpenAI 兼容视觉模型 Key，仅暂存于 `window.sessionStorage`，关闭标签页即销毁。
4. **严格防虚构护栏**：AI 分析与提示词层仅产出眼脸结构、光影对比与色阶描述；页面推荐的所有品牌、色号、Hex 值、渠道价与官网链接 **100% 确定性索引自 `catalog.json`**，教学视频均索引自核验博主合辑 `tutorials-curriculum.json`。

---

## 快速运行与工程命令

### 方式 A：零配置线上体验

直接打开 [https://liyuk.github.io/veylumi/](https://liyuk.github.io/veylumi/)，无需注册即可从「化妆教程」与「妆风灵感」出发探索全部页面、平替矩阵与 5 区示例模特；点击右上角 **「登录 / 进入工作台」** 即可体验本地持久化化妆台与 PAO 保质期体检。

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
├── apps/web/               Next.js App Router + Vinext (Vite 8) 前端与 394 路由静态导出
│   ├── app/                L1 首页、/tutorials 中心 & 8 课详情、213 SPU 单品页、157 平替页、工作台
│   └── public/             brand/ 主视觉图及生成的 robots.txt / sitemap.xml / llms*.txt
├── packages/
│   ├── catalog/            213 SPU / 477 SKU (catalog.json) & 8 课 32 视频合辑 (tutorials-curriculum.json)
│   ├── domain/             teaching-engine、color-science、look-engine (MECE 4槽位/PAO/Hex)、pao
│   ├── i18n/               527 条中英双语语义词条 (zh-CN / en-US)
│   └── design-tokens/      风格 2（冰白微樱粉）跨端设计令牌与 CSS 生成器
├── services/               本地 Node API (SSE / 乐观锁) & 独立 rules-v2 推荐微服务
├── scripts/                tutorials/ (8 课 × 12 博主管线)、catalog/ (双轨构筑) & seo/ 生成
├── docs/                   项目全貌文档、设计规范与 13 张全端实拍截图
└── tests/                  23 组 78 项 node --test 测试 + Playwright 桌面/手机 E2E 回归
```

### 常用校验与构建命令

| 命令 | 说明 |
| --- | --- |
| `npm run tutorials:build` / `verify` | 从 12 位核心博主与 8 节分区课源码构建并校验 `tutorials-curriculum.json`（可选 `--dry-run` 探活 44 链路） |
| `npm run catalog:verify` | 校验 213 SPUs / 477 SKUs / 16 教程（14 MECE 类目）及双区价格图片完整性 |
| `npm run seo:generate` | 生成 `robots.txt`、`sitemap.xml`（390 URL）、`llms.txt` 与 `llms-full.txt` |
| `npm run tokens:generate` | 从设计令牌生成主题 CSS 变量 |
| `npm run i18n:generate` | 校验 527 条中英双语语义 key 并输出资源 |
| `npm run typecheck` | 全仓 TypeScript 类型校验 |
| `npm run lint` | ESLint 静态检查 |
| `npm test` | 生成契约、构建产物并运行全部 **23 组 78 项** 单元/集成测试 |
| `npm run build:static` | 执行 `seo:generate`、导出 **394 个静态路由** 并完成 `/veylumi` 前缀重写与目录兜底 |
| `npm run e2e` | 运行桌面 `1440×900` + 手机 `390×844` Playwright E2E 端到端动线回归 |

---

## 文档与版本演进

- **完整系统文档（含架构与全量截图）**：[`docs/PROJECT.md`](docs/PROJECT.md)
- **更新日志（V1 → v2.0.0 → v2.1.0 → v2.2.0 → v2.3.0 → v2.4.0 → v2.5.0）**：[`CHANGELOG.md`](CHANGELOG.md)
- **本地开发说明**：[`DEVELOPMENT.md`](DEVELOPMENT.md)
- **讨论规划**：[Veylumi V3 AI 能力讨论（Issue #1）](https://github.com/Liyuk/veylumi/issues/1) · [v2.5.0 架构回归（Issue #2）](https://github.com/Liyuk/veylumi/issues/2)

*(原 V1 阶段 `apps/ios` 与 `apps/android` 原生原型已于 V2 正式退役，专注打造 Web-first 桌面及手机一体体验。)*
