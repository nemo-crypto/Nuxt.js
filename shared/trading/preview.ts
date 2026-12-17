import BigNumber from "bignumber.js"

export function isPrice(value: string) {
	return /^\d{1,10}(\.\d{1,2})?$/.test(value) && Number(value) > 0
}

export function preview(price: string, qty: string, buy: boolean, tp: string, sl: string) {
	if (!isPrice(price) || !/^\d{1,8}(\.\d{1,8})?$/.test(qty) || Number(qty) <= 0)
		return { error: "Enter positive values. Price ≤ 2 decimals, quantity ≤ 8." }
	const entry = new BigNumber(price)
	const notional = entry.times(qty).toFixed(2)
	if (!tp && !sl) return { notional }
	if (!isPrice(tp) || !isPrice(sl)) return { notional, error: "Enter both target and stop prices." }
	const reward = new BigNumber(tp).minus(entry).times(buy ? 1 : -1)
	const risk = entry.minus(sl).times(buy ? 1 : -1)
	if (!reward.gt(0) || !risk.gt(0))
		return {
			notional,
			error: buy ? "Buy requires stop < limit < target." : "Sell requires target < limit < stop.",
		}
	return {
		notional,
		reward: reward.times(qty).toFixed(2),
		risk: risk.times(qty).toFixed(2),
		ratio: reward.div(risk).toFixed(2),
	}
}
