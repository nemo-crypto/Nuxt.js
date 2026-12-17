// 对已启动的本机生产服务测量。每轮新建上下文，避免跨次复用浏览器缓存。
import { chromium } from "@playwright/test"
import { gzipSync } from "node:zlib"

const port = Number(process.env.BENCH_PORT || 3296)
const url = "http://127.0.0.1:" + port + "/demo/trading"
const browser = await chromium.launch()
const runs = []
try {
	for (let i = 0; i <= 7; i++) {
		const page = await browser.newPage({ viewport: { width: 1366, height: 900 } })
		await page.addInitScript(() => {
			window.chartReady = new Promise((resolve) => {
				const observer = new MutationObserver(() => {
					if (
						!document.querySelector("main canvas") ||
						!Array.from(document.querySelectorAll("main button:enabled")).some((button) => button.textContent === "Fit")
					)
						return
					observer.disconnect()
					requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now())))
				})
				observer.observe(document, {
					subtree: true,
					childList: true,
					attributes: true,
					attributeFilter: ["disabled"],
				})
			})
		})
		try {
			const response = await page.goto(url, { waitUntil: "domcontentloaded" })
			if (!response?.ok()) throw Error("Start the production server with NUXT_PUBLIC_DEMO=true")
			const body = await response.body()
			if (!body.includes("BTCUSDT 15m candles and volume")) throw Error("SSR chart missing")
			await page.waitForFunction(() => performance.getEntriesByName("first-contentful-paint").length > 0, null, { timeout: 8000 })
			const result = await page.evaluate(async () => {
				const ready = await Promise.race([
					window.chartReady,
					new Promise((_, reject) => setTimeout(() => reject(Error("Chart timeout")), 12000)),
				])
				const nav = performance.getEntriesByType("navigation")[0]
				const scripts = performance.getEntriesByType("resource").filter((e) => e.name.split("?")[0].endsWith(".js"))
				const fcp = performance.getEntriesByName("first-contentful-paint")[0]
				if (!fcp) throw Error("Missing paint timing")
				return {
					ttfbMs: Math.round(nav.responseStart),
					fcpMs: Math.round(fcp.startTime),
					chartMs: Math.round(ready),
					jsDecodedBytes: [...new Map(scripts.map((e) => [e.name, e.decodedBodySize])).values()].reduce((n, size) => n + size, 0),
					jsTransferBytes: scripts.reduce((n, e) => n + e.transferSize, 0),
				}
			})
			if (i) runs.push({ ...result, htmlBytes: body.length, htmlGzipBytes: gzipSync(body).length })
		} finally {
			await page.close()
		}
	}
	const median = Object.fromEntries(Object.keys(runs[0]).map((key) => [key, runs.map((row) => row[key]).sort((a, b) => a - b)[3]]))
	console.log(JSON.stringify({ runs, median }, null, 2))
} finally {
	await browser.close()
}
