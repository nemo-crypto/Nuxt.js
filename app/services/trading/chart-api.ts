// 明确异步分包的导出边界，避免把整个库的命名空间交给调用方。
export { createChart, CandlestickSeries, HistogramSeries, LineSeries } from "lightweight-charts"
