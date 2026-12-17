# TradingView K 线与 SSR

## 打开实验页

在仓库根目录按 README 安装依赖，任选一种模式启动。修改环境变量后重启进程。

```bash
pnpm dev:demo
# 或使用公开现货行情
NUXT_PUBLIC_TRADING_PUBLIC_DATA=true pnpm dev:demo
```

访问 [BTCUSDT 15 分钟](http://localhost:9090/demo/trading?pair=BTCUSDT&interval=15m) 或 [ETHUSDT 1 小时](http://localhost:9090/demo/trading?pair=ETHUSDT&interval=1h)。也可从 `/demo` 进入。PowerShell 可先设置 `$env:NUXT_PUBLIC_TRADING_PUBLIC_DATA="true"`。

本页沿用 [Demo 模式判定](../shared/utils/explorer-config.js)。显式开启 Demo，或使用默认 auto 且没有配置链 API 时可访问。设置 `NUXT_PUBLIC_DEMO=false` 后两个演示页面都应返回 404。开启公开行情只改变交易页的数据源，原区块浏览器样本不变。页面禁止收录且排除在站点地图之外。它不需要 API 密钥、不连接钱包、不签名、不发订单。

## 场景验收

| 操作 | 可观察结果 |
| --- | --- |
| 禁用 JavaScript 后直接打开链接 | SSR 返回 SVG、OHLCV、时间和真实链接。交易输入保持禁用 |
| 在 BTC、ETH、SOL 之间切换，选择 1m、15m、1h、4h、1d | URL 可复制，刷新仍保留选择。无效或重复参数返回 404 |
| 拖动、缩放、移动十字线，切换 MA20，再点 Fit | 选中根的开盘时间及 OHLCV 随之改变。均线按最近 20 根收盘价计算 |
| Load earlier | 每次向左补最多 120 根，保留当前视窗。最多 600 根，加载失败保留当前图表 |
| 本地模式 Start replay、Pause、Resume、Reset | 对最后 30 根每根按四步模拟，最后恢复真实样本高低价及成交量。暂停可继续，复位保留已加载历史 |
| 点击图表取价或手填限价和数量 | 名义金额用十进制计算。实时价格更新不会改写手动限价 |
| Buy 输入 100、数量 2，展开止盈止损填入 110、95 | 目标收益 20 USDT、止损损失 10 USDT、收益风险比 2。切换 Sell 后要求反向设置。价格线在可见价格范围内显示 |
| 公开模式等待 Live，断网后恢复 | Reconnecting 后重新读取快照并恢复订阅。切到后台暂停，回来重连 |
| 访问失败 | 公开行情不可用时显示重试入口，不替换成模拟价格。Canvas 不可用或图表分包失败时仍有 SSR 图表 |

本地数据按周期独立生成，回放不代表实际逐笔成交。预览只演示线性价差，未计手续费、滑点、跳空、杠杆、可用余额或交易所最小下单量。

## 数据与性能

- [交易页](../app/pages/demo/trading.vue) 使用 Nuxt useAsyncData。样本模式传时间锚点，公开模式传数值元组。仅水合阶段复用该次响应的 payload。首屏等待一份可读快照，公开请求有 3 秒超时，慢上游会影响首字节。仅合并同一进程内、同币对和周期的在途公开请求，结束即释放。
- [图表](../app/composables/useTradingChart.ts) 在客户端异步加载 [TradingView Lightweight Charts](https://tradingview.github.io/lightweight-charts/)。保留署名与链接。固定容器先展示 [SVG](../app/components/trading/TradingSnapshot.vue)，挂载且初始化成功后交给 Canvas。图表实例和历史窗口不进入 Vue 深度响应式状态。路由切换释放图表、定时器和未完成的请求。
- [行情处理](../shared/trading/market.ts) 将毫秒转为 UTC 秒，检查 OHLCV、连续性和时间对齐。十字线按时间定位。同一根只替换末尾元素，不把累计成交量重复相加。新周期追加，超过上限裁剪。
- [实时流](../app/services/trading/feed.ts) 先建立 WebSocket，再补一次 REST 快照覆盖 SSR 至浏览器接管期间的缺口，最多缓冲 32 条。旧根忽略，断档则重取快照。12 秒无有效更新时按 1 至 30 秒退避重试。连续旧历史保留，无法拼接时只用新快照。
- 服务端与浏览器都需能访问 `https://data-api.binance.vision`，浏览器还要能连接 `wss://data-stream.binance.vision`。可用性受网络和地区限制。替换行情源时须同步修改 REST、WebSocket 和币种精度规则。

## 回归与性能复测

```bash
pnpm test
pnpm build
pnpm test:seo
pnpm exec playwright install chromium
pnpm test:trading
# 单独启动生产构建
NUXT_PUBLIC_DEMO=true NUXT_PUBLIC_TRADING_PUBLIC_DATA=false HOST=127.0.0.1 PORT=3296 node .output/server/index.mjs
# 另一个终端执行
pnpm bench:trading
```

浏览器回归自己启动本地 3296 端口的服务，运行时先关闭该端口上的其他服务。基准脚本预热一次，在 7 个独立 Chromium 上下文打开默认页面，报告中位数。图表就绪按 Canvas 和可用的 Fit 按钮出现后两个动画帧计时。HTML gzip 字节为本地压缩估计，JS 解码体积按 URL 去重，传输量基于 Resource Timing。结果只用于同机同配置比较，不代表公网访问速度。
