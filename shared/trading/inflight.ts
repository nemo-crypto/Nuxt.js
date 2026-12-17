import type { Bar, Pair, Interval } from "./market"

// 只用于白名单内的公开行情。完成后立即删除，既不缓存报价也不缓存失败。
export function sharePending(fetchBars: (pair: Pair, period: Interval) => Promise<Bar[]>) {
	const pending = new Map<string, Promise<Bar[]>>()
	return (pair: Pair, period: Interval) => {
		const key = pair + ":" + period
		const active = pending.get(key)
		if (active) return active
		const request = fetchBars(pair, period).finally(() => pending.delete(key))
		pending.set(key, request)
		return request
	}
}
