# Chain Explorer · Nuxt 4 区块链浏览器

基于 Nuxt 4.7.1、Vue 3.5.47、Pinia 4.1.0 和 Sass，提供区块、交易、地址、验证人、命名空间、Gas 与本地书签页面，并集成 Keplr 钱包。链节点、索引 API 和 WebSocket 由外部服务提供。

<!-- BEGIN project-discovery -->
## 项目定位与实践入口

Nuxt 4 + Vue 3 blockchain explorer with SSR, shared SEO policies and Keplr wallet integration.

- [页面与路由](app/pages/)
- [钱包适配](app/services/keplr.js)
- [数据源配置](app/services/config.js)
- [架构与 SEO 设计](docs/architecture-seo.md)
<!-- END project-discovery -->

## 第一次动手

1. 用 `pnpm dev:demo` 打开区块列表，复制一条区块标识。分别从列表、搜索和直接刷新详情页进入，确认三种方式得到相同的记录。
2. 切换到实际数据源后，若样例可用而实际页面为空，先核对 `NUXT_PUBLIC_API_BASE`，再记录详情请求的 URL、状态码和响应结构。

### TradingView K 线与 SSR

运行 `pnpm dev:demo`，打开 [交易实验页](http://localhost:9090/demo/trading)。支持 3 个币对、5 个周期、MA20、成交量、历史分页、回放与止盈止损预览。直接刷新或禁用 JavaScript 仍可查看 SVG 行情图。默认使用样本，运行 `NUXT_PUBLIC_TRADING_PUBLIC_DATA=true pnpm dev:demo` 可读取公开现货行情。所有委托仅在本地预览。

[场景、数据接入和性能测试](docs/trading.md) · [Demo 操作手册](docs/demos.md)

### 找出交易详情如何处理不存在的记录

在样例模式打开一条交易详情，然后复制地址并把交易标识替换成样例里不存在的值。对比有效详情和缺失详情的正文、HTTP 状态与页面标题。

把实际状态与 SEO 测试对照，判断问题来自详情数据、路由还是页面元数据。 [查看相关代码或说明](tests/seo.test.mjs)

## 安装与运行

先安装 [Git](https://git-scm.com/downloads) 和 [Node.js 24 LTS](https://nodejs.org/en/download)，Node 需要 24.15.0 或更新的 24.x。

```bash
npm install -g pnpm@12.26.0
git clone https://github.com/nemo-crypto/Nuxt.js.git
cd Nuxt.js
pnpm install --frozen-lockfile
pnpm dev
```

打开 [http://localhost:9090](http://localhost:9090)。全新克隆无需配置 API，首页打开演示，可查看区块、交易、地址、验证人、命名空间和 Gas 样例，也可搜索和收藏。已有业务环境可以运行 `pnpm dev:demo` 强制开启样例模式。按 Ctrl+C 停止开发服务。

- [Demo 操作手册](docs/demos.md)
- [从零部署到 Vercel 与数据源配置](docs/deploy.md)
- [架构与 SEO 设计](docs/architecture-seo.md)

```bash
pnpm test             # canonical、索引策略、JSON-LD 和错误状态单测
pnpm build            # SSR 生产构建
pnpm test:seo         # 启动生产产物及模拟链 API，验证 HTTP / HTML
pnpm preview
```

`test:seo` 使用临时端口和随机签名密钥，结束后关闭进程，不连接真实链或钱包。运行前须先构建。生产冒烟测试覆盖实时模式的模拟 API 与无后端演示两种模式。

## 目录与职责

| 目录 | 职责 |
|---|---|
| `app/pages/`、`app/layouts/` | Nuxt 4 文件路由与页面布局，原有 URL 保持不变 |
| `app/components/` | UI、数据表格、钱包弹窗与 `.satori.vue` OG 模板 |
| `app/composables/` | 统一页面 SEO、详情请求和错误语义 |
| `app/services/`、`app/store/` | 链 API、协议编码、钱包和 Pinia 状态 |
| `server/` | robots、索引响应头、近期动态 sitemap 来源 |
| `shared/utils/`、`tests/` | 前后端共用 SEO 规则、单测和 SSR 冒烟测试 |

项目使用 Nuxt 4 默认 `app/` 结构和分环境 TypeScript references。`modules/`、`server/`、`shared/`、`public/` 保留在项目根目录。`@/` 和 `~/` 指向 `app/`。

## SEO 与渲染

页面统一生成 title、description、canonical、OG/Twitter 与 WebSite/WebPage JSON-LD；面包屑生成 BreadcrumbList。移除重复关键词标签，主要页面提供语义化 H1 和 main 区域。

- 分页保留 `?page=N` 的独立 canonical；UTM 等跟踪参数不进入 canonical，筛选页设为 noindex。
- 书签和仅客户端可视化页不进入 sitemap；预发布支持站点级 noindex 和 robots 禁止抓取。
- 详情不存在返回 404；链 API 故障返回 503 与 `Retry-After`，避免跳首页形成 soft 404。
- sitemap 包含公开静态入口，以及最多各 100 条近期区块/交易 URL，缓存 5 分钟。不会伪造 lastmod，也不会扫描全链历史。
- 列表首屏数据参与 SSR；分页提供实际 href。实时页面不启用全站 HTML 缓存，浏览器继续通过 WebSocket 更新。

策略、限制与扩展方式见 [架构与 SEO 设计](docs/architecture-seo.md)。

## 生产部署

```bash
pnpm build
node .output/server/index.mjs
```

生产进程由部署平台注入环境变量；直接启动 Node 产物不会自动读取项目 `.env`。

| 环境变量 | 用途 |
|---|---|
| `NUXT_SITE_URL` | 唯一正式站点 URL，统一 canonical、OG、robots 与 sitemap |
| `NUXT_SITE_INDEXABLE` | 生产 `true`，预发布 `false` |
| `NUXT_PUBLIC_API_BASE` | 配置目标链的索引 API 基址 |
| `NUXT_PUBLIC_WS_URL` | 对应链的 WebSocket 地址 |
| `NUXT_APP_SECRET` | 至少 32 字符随机值，用于 OG 图片签名；多实例必须一致 |

`NUXT_PUBLIC_*` 对浏览器可见，不能存放密钥。修改 API 时需同时核对钱包链配置 `app/services/chains.js`。旧的按访问域名选择网络逻辑已移除，部署不同网络需分别配置环境变量。

[amplify.yml](amplify.yml) 固定 Node 24、pnpm 12.26.0 和冻结安装；Amplify SSR 仍需配置平台对应的 Nitro 适配和产物格式，不能仅上传 `.output/`。`pnpm generate` 不包含运行时 OG 渲染与动态 sitemap 服务，不是默认部署方案。

## 依赖与验证边界

框架使用 Nuxt 4.7.1 和 Vue 3.5.47，站点配置使用 Nuxt Site Config 5.1.1，搜索引擎入口和分享图分别使用 Nuxt Sitemap 9.3.0 与 Nuxt OG Image 7.3.1。实时数据连接跟随页面生命周期，遇到断线会退避重连。

本轮已通过冻结安装、5 项单测、生产构建和 HTTP SEO 冒烟测试；另验证了 Chromium hydration、编辑器按需加载及反复开关清理。具体范围见 [验证记录](docs/architecture-seo.md#2026-11-09-本地验证记录)。

构建仍报告 bundle 体积及 `vm-browserify` eval 提示，需在后续专项中处理。自动检查不代表真实链 API、WebSocket、钱包签名广播或远端部署通过；发布前仍应验收这些流程，并在 Search Console 验证收录和线上 Core Web Vitals。
