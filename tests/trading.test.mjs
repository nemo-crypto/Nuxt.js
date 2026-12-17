import assert from "node:assert/strict"
import test from "node:test"
import * as marketModule from "../shared/trading/market.ts"
import { preview } from "../shared/trading/preview.ts"
import { sharePending } from "../shared/trading/inflight.ts"
const { sample, market, intervals, parseHistory, parseBar, merge, average } = marketModule
const t = 1800000000000
const row = [t, "100", "110", "99", "105", "1.6"]

test("chart routing allows only known symbols and resolutions", () => {
	assert.equal(market("BTCUSDT", "1m").pair, "BTCUSDT")
	for (const item of ["constructor", "__proto__", "2w", ["1h"]]) assert.equal(market("ETHUSDT", item), null)
	assert.equal(market("https://example.org", "1m"), null)
})
test("OHLCV rejects malformed, inverted, misaligned and missing buckets", () => {
	const a = parseBar(row, "1m")
	assert.equal(a.time, t / 1000)
	for (const invalid of [
		null,
		[],
		[t, 1, 2, 1, 1],
		[t + 1, 1, 2, 1, 1, 0],
		[t, 1, 2, 1, 3, 1],
		[t, 1, 2, 1, 2, -1],
		[t, " ", 2, 1, 1, 2],
		[t, 1, Infinity, 1, 1, 0],
	]) {
		assert.throws(() => parseBar(invalid, "1m"))
	}
	for (const delta of [0, -60000, 120000]) {
		assert.throws(() => parseHistory([row, [t + delta, ...row.slice(1)]], "1m"))
	}
	assert.equal(parseHistory([row, [t + 60000, ...row.slice(1)]], "1m").length, 2)
})
test("all demo periods align, replace partial candles and retain a bounded timeline", () => {
	for (const [period, step] of Object.entries(intervals)) {
		const bars = sample("BTCUSDT", period, t)
		const last = bars.at(-1)
		assert.equal(last.time % step, 0)
		assert.equal(last.time - bars[0].time, 119 * step)
		assert.equal(merge(bars, bars[0], period), bars)
		assert.equal(merge(bars, { ...last, volume: 0 }, period), bars)
		const changed = merge(bars, { ...last, volume: 999 }, period)
		assert.equal(changed.at(-1).volume, 999)
		assert.equal(changed.length, 120)
		const next = merge(changed, { ...last, time: last.time + step }, period)
		assert.equal(next.length, 120)
		assert.equal(next[0], bars[1])
		assert.throws(() => merge(bars, { ...last, time: last.time + 2 * step }, period))
		assert.equal(average(Array(20).fill({ close: 5 }), 19), 5)
	}
})

test("older pages, reconnects and SSR serialization preserve one ordered timeline", () => {
	const { pack, unpack, prepend, reconcile, historyLimit } = marketModule
	const initial = sample("ETHUSDT", "1m", t)
	assert.deepEqual(initial.map(pack).map(unpack), initial)
	const before = (rows) => sample("ETHUSDT", "1m", rows[0].time * 1000 - 1)
	assert.throws(() => prepend(initial, initial, "1m"))
	let rows = prepend(before(initial), initial, "1m")
	assert.equal(rows.length, 240)
	const next = sample("ETHUSDT", "1m", t + 60000)
	rows = reconcile(rows, next, "1m")
	assert.equal(rows.length, 241)
	assert.equal(rows.at(-1), next.at(-1))
	assert.deepEqual(reconcile(rows, next, "1m"), rows)
	for (let i = 0; i < 5; i++) rows = prepend(before(rows), rows, "1m")
	assert.equal(rows.length, historyLimit)
	assert.ok(rows.every((bar, i) => !i || bar.time - rows[i - 1].time === 60))
	const gap = sample("ETHUSDT", "1m", t + 60000 * 300)
	assert.equal(reconcile(rows, gap, "1m"), gap)
})
test("limit target and stop validate direction, precision and positive quantities", () => {
	for (const buy of [true, false]) {
		const target = buy ? "110.25" : "90.25"
		const stop = buy ? "95.25" : "105.25"
		const calc = preview("100.25", "2", buy, target, stop)
		assert.equal(calc.reward, "20.00")
		assert.equal(calc.risk, "10.00")
		assert.equal(calc.ratio, "2.00")
		assert.ok(preview("100.25", "2", buy, stop, target).error)
		assert.ok(preview("100.25", "2", buy, target, "100.25").error)
		assert.ok(preview("100.25", "2", buy, target, "").error)
	}
	assert.ok(preview("100.001", "2", true, "", "").error)
	assert.ok(preview("100", "-1", true, "", "").error)
})

test("private live window updates only the tail, checks gaps and keeps cursor time aligned", () => {
	const { applyTick, barAt, historyLimit } = marketModule
	const bars = sample("BTCUSDT", "1m", t)
	const first = bars[0]
	const last = bars.at(-1)
	const tick = { ...last, volume: last.volume + 1 }
	assert.equal(applyTick(bars, tick, "1m"), "replace")
	assert.equal(applyTick(bars, last, "1m"), "skip")
	assert.equal(applyTick(bars, first, "1m"), "skip")
	assert.equal(barAt(bars, tick.time, "1m"), tick)
	assert.equal(barAt(bars, first.time + 1, "1m"), undefined)
	assert.throws(() => applyTick(bars, { ...tick, time: tick.time + 120 }, "1m"), /Resync/)
	assert.equal(bars.at(-1), tick)
	while (bars.length < historyLimit) {
		assert.equal(applyTick(bars, { ...tick, time: bars.at(-1).time + 60 }, "1m"), "append")
	}
	assert.equal(applyTick(bars, { ...tick, time: bars.at(-1).time + 60 }, "1m"), "trim")
	assert.equal(barAt(bars, first.time, "1m"), undefined)
	assert.equal(barAt(bars, tick.time, "1m"), tick)
	assert.equal(bars.length, historyLimit)
})

test("only simultaneous identical snapshots share work, errors never poison later loads", async () => {
	let requests = 0
	const read = sharePending(async () => {
		if (++requests === 1) throw Error("timeout")
		return [requests]
	})
	const first = read("BTCUSDT", "1m")
	assert.equal(read("BTCUSDT", "1m"), first)
	await assert.rejects(first, /timeout/)
	const responses = await Promise.all([read("BTCUSDT", "1m"), read("BTCUSDT", "1m"), read("ETHUSDT", "1m"), read("BTCUSDT", "1h")])
	assert.deepEqual(responses, [[2], [2], [3], [4]])
	assert.deepEqual(await read("BTCUSDT", "1m"), [5])
})
