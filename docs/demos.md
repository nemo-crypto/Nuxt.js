# Explorer Demo 操作手册

运行 `pnpm dev:demo`，打开 [http://localhost:9090](http://localhost:9090)。看到 **Demo mode · Sample data** 后可依次体验。

| 场景 | 操作 | 预期结果 |
| --- | --- | --- |
| 区块 | 选择 Blocks，打开 Block #123 | 显示高度、时间、提议者和交易数量 |
| 交易 | 选择 Transactions，对照 DEMO-TX-001 和 DEMO-TX-002 | 成功交易显示金额和费用，失败交易显示余额不足 |
| 地址 | 选择 Addresses，打开 demo-alice | 显示样例余额和最近交易编号 |
| 验证人 | 选择 Validators，打开 Demo Validator | 查看在线比例、佣金和区块高度 |
| 命名空间 | 选择 Namespaces，打开 Demo namespace | 查看归属区块和 Blob 大小 |
| Gas | 选择 Gas，打开 Gas estimate | 用单位价格和 Gas 用量核对估算费用 |
| 搜索与收藏 | 搜索 `DEMO-TX-001`，点 Bookmark，再打开 Bookmarks | 看见收藏记录。刷新后仍可查看或移除 |

样例模式使用固定数据。实时区块推送、真实 Gas 估算和 Keplr 签名需要配置对应链的数据源及测试钱包。 [接入说明](deploy.md#配置实时浏览器)

## K 线交易实验

从演示首页进入 [TradingView chart lab](http://localhost:9090/demo/trading)。[查看历史回放、公开行情接入与故障演练](trading.md)。
