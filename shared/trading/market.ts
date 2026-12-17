export const pairs = ["BTCUSDT", "ETHUSDT", "SOLUSDT"] as const
export const intervals = { "1m": 60, "15m": 900, "1h": 3600, "4h": 14400, "1d": 86400 }
export type Pair = (typeof pairs)[number]
export type Interval = keyof typeof intervals
export type Bar = { time: number; open: number; high: number; low: number; close: number; volume: number }
export const depth = 120
export const historyLimit = depth * 5

// Nuxt payload 中只传数值，不为每根蜡烛重复发送字段名。
export type WireBar = [number, number, number, number, number, number]
export function pack({ time, open, high, low, close, volume }: Bar): WireBar {
	return [time, open, high, low, close, volume]
}
export function unpack([time, open, high, low, close, volume]: WireBar): Bar {
	return { time, open, high, low, close, volume }
}

// 重连采用新快照覆盖重叠区。长时间离线导致断档时舍弃旧区间。
export function reconcile(current: Bar[], fresh: Bar[], period: Interval) {
	if (!fresh.length) throw Error("Empty snapshot")
	const first = fresh[0]!.time
	const prefix = current.filter((row) => row.time < first)
	if (!prefix.length || prefix[prefix.length - 1]!.time + intervals[period] !== first) return fresh
	return prefix.concat(fresh).slice(-historyLimit)
}

export function prepend(older: Bar[], current: Bar[], period: Interval) {
	if (!older.length || !current.length || older[older.length - 1]!.time + intervals[period] !== current[0]!.time)
		throw Error("History boundary changed")
	return older.concat(current).slice(-historyLimit)
}

export function market(pair: unknown, interval: unknown) {
	if (!pairs.some((item) => pair === item) || typeof interval !== "string" || !Object.hasOwn(intervals, interval)) return null
	return { pair: pair as Pair, interval: interval as Interval }
}

function numeric(value: unknown) {
	return typeof value === "number" || (typeof value === "string" && /^\d+(\.\d+)?$/.test(value)) ? Number(value) : NaN
}

export function parseBar(raw: unknown, period: Interval): Bar {
	if (!Array.isArray(raw)) throw Error("Invalid row")
	const [ms, open, high, low, close, volume] = raw.slice(0, 6).map(numeric) as WireBar
	if (
		raw.length < 6 ||
		!Number.isSafeInteger(ms) ||
		ms <= 0 ||
		ms % (intervals[period] * 1000) ||
		![open, high, low, close, volume].every(Number.isFinite) ||
		low <= 0 ||
		volume < 0 ||
		low > Math.min(open, close) ||
		high < Math.max(open, close)
	)
		throw Error("Invalid candle")
	return { time: ms / 1000, open, high, low, close, volume }
}

export function parseHistory(raw: unknown, period: Interval): Bar[] {
	if (!Array.isArray(raw) || raw.length < 2 || raw.length > depth) throw Error("Invalid history")
	const bars = raw.map((row) => parseBar(row, period))
	if (bars.some((bar, i) => i && bar.time !== bars[i - 1]!.time + intervals[period])) throw Error("Missing candle")
	return bars
}

// 同一根使用累计成交量覆盖。漏一整根时必须补快照，不能用零成交伪造。
export function merge(bars: Bar[], incoming: Bar, period: Interval): Bar[] {
	const copy = bars.slice()
	if (applyTick(copy, incoming, period) === "skip") return bars
	return copy.length > depth ? copy.slice(-depth) : copy
}

export function average(bars: Bar[], i: number) {
	let total = 0
	for (let j = i - 19; j <= i; j++) total += bars[j]!.close
	return total / 20
}

export function sample(pair: Pair, period: Interval, now: number) {
	const price = { BTCUSDT: 86250, ETHUSDT: 3195, SOLUSDT: 148 }[pair]
	const step = intervals[period]
	const end = Math.floor(now / 1000 / step)
	const at = (i: number) => {
		const x = i + price
		return +(price * (1 + 0.023 * Math.sin(x / 17) + 0.009 * Math.sin(x / 4) + 0.004 * Math.sin(x * 1.7))).toFixed(2)
	}
	return Array.from({ length: depth }, (_, index) => {
		const i = end - depth + 1 + index
		const open = at(i - 1),
			close = at(i)
		const wick = price * (0.0018 + 0.0013 * Math.sin(i))
		return {
			time: i * step,
			open,
			close,
			high: +(Math.max(open, close) + wick).toFixed(2),
			low: +(Math.min(open, close) - wick).toFixed(2),
			volume: +(85 + 63 * Math.cos(i * 0.84)).toFixed(2),
		}
	})
}

export async function historyFor(pair: Pair, period: Interval, signal: AbortSignal, before?: number) {
	const query = new URLSearchParams({ symbol: pair, interval: period, limit: String(depth) })
	if (before !== undefined) query.set("endTime", String(before * 1000 - 1))
	const response = await fetch("https://data-api.binance.vision/api/v3/klines?" + query, {
		signal,
		cache: "no-store",
		credentials: "omit",
	})
	if (!response.ok) throw Error("History unavailable")
	const bars = parseHistory(await response.json(), period)
	if (before !== undefined) return bars
	const age = Date.now() / 1000 - bars[bars.length - 1]!.time
	if (age < -30 || age > intervals[period] + 30) throw Error("Expired history")
	return bars
}

// 已验证时间连续且等间隔，十字线直接定位，无需扫描历史。
export function barAt(bars: Bar[], time: number | undefined, period: Interval) {
	if (!bars.length || time === undefined) return undefined
	return bars[(time - bars[0]!.time) / intervals[period]]
}

// 仅修改图表私有窗口，不能传入 React props 或共享的服务端快照。
export function applyTick(bars: Bar[], incoming: Bar, period: Interval) {
	const i = bars.length - 1
	const last = bars[i]
	if (!last) throw Error("Missing initial snapshot")
	if (incoming.time < last.time) return "skip"
	if (incoming.time === last.time) {
		if (incoming.volume < last.volume) return "skip"
		bars[i] = incoming
		return "replace"
	}
	if (incoming.time !== last.time + intervals[period]) throw Error("Resync")
	bars.push(incoming)
	if (bars.length <= historyLimit) return "append"
	bars.shift()
	return "trim"
}
