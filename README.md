# Allen's Blog

> 写代码，也写下没想明白的事。

Allen Wang 的个人技术博客，聚焦机器学习、深度学习、Transformer / LLM、AI Agent 工程实践与编程随笔。

- **在线访问**：[https://allenblog.icu](https://allenblog.icu)
- **订阅源**：[RSS Feed](https://allenblog.icu/feed.xml) · [llms.txt](https://allenblog.icu/llms.txt)

---

## 核心特性

### 视觉与阅读体验（Afterglow 设计系统）
- **三套主题 + 丝滑扫屏动效**：内置暖调浅色、深色、极光渐变（`gradient`）与跟随系统模式；基于 W3C View Transitions API 实现左下角 → 右上角对角扫屏切换，同步支持减弱动效偏好（`prefers-reduced-motion` 及手动开关）。
- **胶带便签式目录与手绘细节**：桌面端提供半透明悬浮便签目录（`TOCSidebar`），自动高亮当前阅读章节；首页与文章页融入轻盈的手绘笔触、旋转彩色标签药丸与贴纸感卡片细节。
- **响应式排版**：桌面端与移动端独立适配，数学公式（KaTeX）、代码块（Prism + 一键复制）、表格与告警引用块均做过细节排版调校。

### 技术写作与内容管线
- **Contentlayer2 + MDX**：支持 GFM、数学公式（`remark-math` + `rehype-katex`）、代码高亮（`rehype-prism-plus`）、Mermaid 图表按需渲染、GitHub 风格 Alert，以及编译期 `rehypeStatusSymbols` 插件（自动将正文状态/提示符号转为零 JS 成本的内联矢量 SVG）。
- **交互式算法可视化**：通过 `<IframeEmbed>` 在文章中嵌入交互式 HTML 实验室（如 Transformer 注意力机制、位置编码、LoRA 数学直觉、决策树、K-Means、MySQL B+ 树等），支持视口懒加载与自适应高度。
- **AI & 搜索引擎友好**：构建期自动生成全站与按标签分类的 RSS Feed、Sitemap、`llms.txt` / `llms-full.txt` 以及极简站内搜索索引（`public/search.json`）。

### 片刻与个人工作台
- **片刻（`/moments`）**：轻量化日常动态与书影音/链接卡片，服务端 ISR 直出（`revalidate = 60`）并在写入时自动 `revalidatePath` 刷新。
- **工作台（`/studio`）**：受 GitHub OAuth 保护的私人后台，支持片刻发布/编辑/删除与自建访客访问趋势分析。
- **评论与订阅**：集成 Giscus 评论（接近视口时按需加载）与 Buttondown 邮件订阅。

### 极致性能工程
- **零重型 UI 依赖**：移除 `@headlessui/react`，以轻量零依赖可访问 `MenuPopover` 替代，全站共享自定义 layout JS 压至 ~46 KB（未压缩），全站阻塞 CSS 合并为单文件 ~16.9 KB gzip。
- **RSC / Client Island 架构**：首页与文章列表均为 Server Components，仅对视差头像、打字机、搜索弹窗等极小交互岛注入客户端 JS。
- **全链路按需加载**：`fuse.js` + `search.json`（~9.6 KB）、`mermaid`、`@giscus/react`、交互式 `IframeEmbed` 均按需动态加载或进入视口后挂载。
- **零 Forced Reflow 运行时**：目录滚动高亮采用预缓存坐标 + 二分查找，导航下划线缓存坐标，滚动进度条使用 `rAF` + DOM ref 直接更新，事件监听采用 `passive` 与 `requestIdleCallback` 闲时上报。

---

## 技术栈

| 领域 | 技术选型 |
| --- | --- |
| 框架与语言 | Next.js 15 (App Router)、React 18、TypeScript |
| 内容与渲染 | Contentlayer2、MDX、KaTeX、Prism、Mermaid、Unified / Rehype |
| 样式体系 | 自研 Afterglow CSS 设计系统 + Tailwind CSS 3.4 |
| 搜索与互动 | Fuse.js、Giscus、Buttondown |
| 数据与鉴权 | Neon Serverless Postgres (`@neondatabase/serverless`)、GitHub OAuth |
| 部署与监控 | Vercel、Umami Analytics、Cloudflare Web Analytics |

---

## 目录结构

```text
.
├── app/                 # Next.js App Router 路由、布局与 API Routes
│   ├── blog/            # 文章列表、分页与文章详情页
│   ├── moments/         # 片刻动态页（SSR/ISR）
│   ├── studio/          # 私人后台工作台
│   ├── tags/            # 标签云与标签筛选页
│   └── api/             # Moments、访客统计、订阅与 GitHub OAuth 接口
├── components/          # UI 组件、Client Islands、MDX 映射组件
├── layouts/             # 文章与作者页面布局
├── css/                 # Afterglow 主题样式、本地 WOFF2 字体与代码高亮
├── data/
│   ├── blog/            # MDX 技术文章与随笔
│   ├── authors/         # 作者信息
│   └── siteMetadata.js  # 站点元信息与功能配置
├── lib/                 # 数据库连接、鉴权、标签规范化与工具函数
├── public/static/       # 静态图片、图标与交互式可视化 HTML
├── scripts/             # 构建后置脚本（RSS、llms.txt）与 IndexNow
└── contentlayer.config.ts
```

---

## 本地开发

> 依赖环境：Node.js 20+

```bash
# 安装依赖
yarn install

# 启动开发服务器（http://localhost:3000）
npm run dev

# 生产构建（自动生成 Contentlayer、RSS 与 llms.txt）
npm run build

# 启动生产预览服务
npm run serve
```

其他常用命令：

```bash
npm run lint     # ESLint 检查并自动修复
npm run analyze  # 启动 @next/bundle-analyzer 分析打包体积
```

---

## 环境变量（可选）

仅浏览博客文章与静态页面**无需配置任何环境变量**；如需启用 `/moments`、`/studio`、访客统计或第三方集成，可在 `.env.local` 或 Vercel 项目设置中配置：

| 变量名 | 用途 |
| --- | --- |
| `DATABASE_URL` | Neon Postgres 连接串（用于片刻存储与自建访问统计） |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | `/studio` 的 GitHub OAuth 登录凭据 |
| `GITHUB_ADMIN_ID` | 允许登录 `/studio` 的 GitHub 管理员 ID |
| `GITHUB_CALLBACK_URL` | GitHub OAuth 回调地址（可选） |
| `NEXT_UMAMI_ID` | Umami 统计站点 ID（生产环境按需 `lazyOnload` 加载） |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` 等 | 各搜索引擎站长验证 Meta 标记 |

---

## 致谢

项目最初基于 [tailwind-nextjs-starter-blog](https://github.com/timlrx/tailwind-nextjs-starter-blog) 起步，现已深度定制为独立的个人内容与工程展示平台。
