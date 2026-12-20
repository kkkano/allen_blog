# Allen's Blog

> 写代码，也写下没想明白的事。

Allen Wang 的个人技术博客，聚焦机器学习、AI Agent 工程实践与编程随笔。

- **在线访问**：[https://allenblog.icu](https://allenblog.icu)
- **订阅源**：[RSS Feed](https://allenblog.icu/feed.xml) · [llms.txt](https://allenblog.icu/llms.txt)

---

## 核心特性

### 视觉与阅读体验（Afterglow 设计系统）

- **三套主题**：内置暖调浅色、深色、极光渐变（`gradient`）与跟随系统模式；基于 W3C View Transitions API 实现左下角 → 右上角对角扫屏切换，同步支持减弱动效偏好（`prefers-reduced-motion` 及手动开关）。
- **响应式排版**：桌面端与移动端独立适配，数学公式（KaTeX）、代码块（Prism + 一键复制）、表格与告警引用块均做过细节排版调校。

### 技术写作与双语内容管线

- **全站中英双语 SSG（`/` + `/en/*`）**：中英文全站路由均静态预渲染，配合 `middleware.ts` 按浏览器语言自动分流（并对搜索/社交预览爬虫跳过 307 重定向以保障 SEO）。
- **Contentlayer2 + MDX**：支持 GFM、数学公式（`remark-math` + `rehype-katex`）、代码高亮（`rehype-prism-plus`）、预渲染静态 SVG 架构图（`public/static/diagrams/`，零运行时 Mermaid JS）、GitHub 风格 Alert，以及编译期 `rehypeStatusSymbols` + `StatusSymbolSprite` 内联矢量状态图标。
- **自动翻译 CI**：内置 `scripts/translate-posts.mjs` 与 `.github/workflows/translate-posts.yml`，在中文文章变更时自动同步生成英文 MDX（`data/blog-en/`）。
- **交互式算法可视化**：通过 `<IframeEmbed>` 在文章中嵌入交互式 HTML 实验室，支持视口懒加载与自适应高度。
- **AI & 搜索引擎友好**：构建期自动生成全站与按标签分类的 RSS Feed、双语 Sitemap、`llms.txt` / `llms-full.txt` 以及中英文搜索索引（`public/search.json`、`public/search.en.json`）。

### 片刻与个人工作台

- **片刻（`/moments` · `/en/moments`）**：轻量化日常动态与书影音/链接卡片，支持中英双语字段与双向回退，服务端 ISR 直出（`revalidate = 60`）并在写入时自动 `revalidatePath` 刷新。
- **工作台（`/studio`）**：受 GitHub OAuth 保护的私人后台，支持双语片刻发布/编辑/删除与自建访客访问趋势分析。
- **评论与订阅**：集成 Giscus 评论（接近视口时按需加载）与 Buttondown 邮件订阅。

### 极致性能工程

- **零重型 UI 与冗余依赖**：已移除 `mermaid`、`@headlessui/react`、`@tailwindcss/forms`、`@tailwindcss/typography` 与 `body-scroll-lock`，以轻量无依赖 `MenuPopover` 替代；共享 First Load JS 仅 ~105 KB。
- **前台与后台样式物理隔离**：将工作台样式独立拆分为 `css/studio.css`，博客前台仅加载瘦身后的 `css/afterglow.css`。
- **极细粒度 RSC / Client Island**：首页、列表与文章代码块容器（`Pre`）均为 Server Components，仅对复制按钮（`CopyCodeButton`）、视差头像、搜索弹窗等极小交互岛注入客户端 JS。
- **按需加载与丝滑导航**：`fuse.js` + 双语搜索索引、`@giscus/react`、交互式 `IframeEmbed` 均按需动态加载或进入视口后挂载；内置桌面端悬停预取（`PrefetchLink`，移动端不抢占点击）、文章骨架屏（`PostSkeleton`）与静态 WebP 头像/压缩图片资源。
- **零 Forced Reflow 运行时**：目录滚动高亮采用预缓存坐标 + 二分查找，导航下划线缓存坐标，滚动进度条使用 `rAF` + DOM ref 直接更新，事件监听采用 `passive` 与 `requestIdleCallback` 闲时上报。

---

## 技术栈

| 领域         | 技术选型                                                                      |
| ------------ | ----------------------------------------------------------------------------- |
| 框架与语言   | Next.js 15 (App Router)、React 18、TypeScript                                 |
| 内容与渲染   | Contentlayer2、MDX、KaTeX、Prism、静态 SVG 图表、Unified / Rehype             |
| 样式体系     | 自研 Afterglow CSS 设计系统（前台/Studio 拆分） + Tailwind CSS 3.4            |
| 国际化与翻译 | Next.js 静态 `/en/*` 双语路由、`middleware.ts`、自动翻译脚本与 GitHub Actions |
| 搜索与互动   | Fuse.js、Giscus、Buttondown                                                   |
| 数据与鉴权   | Neon Serverless Postgres (`@neondatabase/serverless`)、GitHub OAuth           |
| 部署与监控   | Vercel、Umami Analytics、Cloudflare Web Analytics                             |

---

## 目录结构

```text
.
├── .github/workflows/   # 自动英文翻译等 CI 工作流
├── app/                 # Next.js App Router 路由、布局与 API Routes
│   ├── blog/            # 中文文章列表、分页与文章详情页
│   ├── en/              # 英文双语全站静态路由（/en/*）
│   ├── moments/         # 片刻动态页（ISR）
│   ├── studio/          # 私人后台工作台
│   ├── tags/            # 标签云与标签筛选页
│   └── api/             # Moments、访客统计、订阅与 GitHub OAuth 接口
├── components/          # UI 组件、Client Islands、MDX 映射组件
├── layouts/             # 文章与作者页面布局
├── css/                 # Afterglow 前台样式、独立 studio.css、本地字体与代码高亮
├── data/
│   ├── blog/            # 中文 MDX 技术文章与随笔
│   ├── blog-en/         # 英文 MDX 文章（由翻译管线同步）
│   ├── authors/         # 作者信息
│   └── siteMetadata.js  # 站点元信息与功能配置
├── lib/                 # 双语视图层（views/）、i18n、数据库连接、鉴权与工具函数
├── public/static/       # 压缩静态图片、WebP 头像、预渲染 SVG 图表与交互式 HTML
├── scripts/             # 构建后置脚本（RSS、llms.txt）、翻译脚本、建表与 IndexNow
├── middleware.ts        # 语言分流与爬虫保护中间件
└── contentlayer.config.ts
```

---

## 本地开发

> 依赖环境：Node.js 20+

```bash
# 安装依赖（与 Vercel 部署配置保持一致）
npm ci

# 启动开发服务器（http://localhost:3000）
npm run dev

# 生产构建（自动生成 Contentlayer、双语搜索索引、RSS 与 llms.txt）
npm run build

# 启动生产预览服务
npm run serve
```

其他常用命令：

```bash
npm run lint       # ESLint 检查并自动修复
npm run translate  # 增量将中文 MDX 翻译为英文版本
npm run indexnow   # 向 IndexNow 提交最新文章 URL
npm run analyze    # 启动 @next/bundle-analyzer 分析打包体积
```

---

## 环境变量（可选）

仅浏览博客文章与静态页面**无需配置任何环境变量**；如需启用 `/moments`、`/studio`、访客统计、自动翻译或第三方集成，可在 `.env.local` 或 Vercel 项目设置中配置：

| 变量名                                      | 用途                                                                                 |
| ------------------------------------------- | ------------------------------------------------------------------------------------ |
| `DATABASE_URL`                              | Neon Postgres 连接串（用于片刻存储与自建访问统计）                                   |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | `/studio` 的 GitHub OAuth 登录凭据                                                   |
| `GITHUB_ADMIN_ID`                           | 允许登录 `/studio` 的 GitHub 管理员 ID                                               |
| `GITHUB_CALLBACK_URL`                       | GitHub OAuth 回调地址（可选）                                                        |
| `LLM_API_KEY`                               | 运行 `npm run translate` 的模型接口密钥（可选配合 `LLM_API_BASE_URL` / `LLM_MODEL`） |
| `NEXT_UMAMI_ID`                             | Umami 统计站点 ID（生产环境按需 `lazyOnload` 加载）                                  |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` 等   | 各搜索引擎站长验证 Meta 标记                                                         |

---

## 致谢

项目最初基于 [tailwind-nextjs-starter-blog](https://github.com/timlrx/tailwind-nextjs-starter-blog) 起步，现已深度定制为独立的个人内容与工程展示平台。
