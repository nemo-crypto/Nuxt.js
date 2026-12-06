# 从零部署 Nuxt Explorer

## 发布样例站

1. 按仓库 README 在电脑上跑通 `pnpm dev`，确认浏览器能打开样例。 [安装与运行](../README.md#安装与运行)
2. 在 GitHub 点击 Fork。打开 Vercel，选择 **Add New → Project**，导入你的副本。
3. 框架选 **Nuxt.js**，Root Directory 保持仓库根目录，Node.js 选择 **24.x**，Build Command 使用 `pnpm build`，产物路径使用 Nuxt 默认设置。
4. 在 **Environment Variables** 设置 `NUXT_PUBLIC_DEMO=true` 和 `NUXT_SITE_INDEXABLE=false`。
5. 点击 **Deploy**，打开 Vercel 分配的 HTTPS 地址。确认首页跳转到 `/demo`，搜索 `123` 能找到样例区块，`/api/health` 返回 `{"status":"ok"}`。

配置自定义域名时，在 **Settings → Domains** 添加域名，按界面配置 DNS。修改环境变量后重新部署或重启服务。 [Vercel 的 Nuxt 指南](https://vercel.com/docs/frameworks/frontend/nuxt)

## 配置实时浏览器

从仓库根目录复制 `.env.example` 为 `.env`。macOS 和 Linux 使用 `cp .env.example .env`，PowerShell 使用 `Copy-Item .env.example .env`。本地修改后重启开发服务。线上在部署平台设置同名环境变量。

| 变量 | 填写方式 |
| --- | --- |
| `NUXT_PUBLIC_DEMO` | 设为 `false`，启用实时页面 |
| `NUXT_SITE_URL` | 填写公开 HTTPS 站点域名 |
| `NUXT_PUBLIC_API_BASE` | 填写链索引 API 基址，例如对应网络的 `/v1` |
| `NUXT_PUBLIC_WS_URL` | 填写同一网络的 `wss://` 地址 |
| `NUXT_APP_SECRET` | 设置至少 32 字符的随机值，用于 OG 图片签名。多实例使用同一值 |
| `NUXT_SITE_INDEXABLE` | 预发设为 `false`。正式域名与真实内容验收完成后设为 `true` |

上线前从首页打开区块及交易详情，检查实时推送、404、链 API 故障处理、canonical 和 sitemap。连接 Keplr 前，将与索引器匹配的链描述 JSON 填入 `NUXT_PUBLIC_KEPLR_CHAIN`，包含链 ID、名称、HTTPS RPC／REST、地址前缀和币种元数据。地址、币种、小数位和协议须在测试网络核对。Blob 消息类型通过 `NUXT_PUBLIC_BLOB_MESSAGE_TYPE` 配置，编码需要目标链兼容。

## 自托管

运行 `pnpm build`，然后通过 Node 启动 `node .output/server/index.mjs`。生产进程从部署平台或进程环境读取变量。希望在本机显式读取配置时可用 `node --env-file=.env .output/server/index.mjs`。默认端口为 3000，可设置 `PORT`。反向代理使用 `/api/health` 做进程探活。
