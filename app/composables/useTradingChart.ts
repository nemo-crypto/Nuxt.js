import { ref, shallowRef, watch, onMounted, onBeforeUnmount } from "vue"
import type { UTCTimestamp } from "lightweight-charts"
import { isPrice } from "#shared/trading/preview"
import {
	average,
	historyFor,
	historyLimit,
	barAt,
	applyTick,
	prepend,
	reconcile,
	sample,
	type Bar,
	type Pair,
	type Interval,
} from "#shared/trading/market"
import { subscribe, type Status } from "~/services/trading/feed"

async function loadChart() {
	try {
		if (!document.createElement("canvas").getContext("2d")) return null
		return await import("~/services/trading/chart-api")
	} catch {
		return null
	}
}

const timeOf = (bar: Bar) => bar.time as UTCTimestamp
const color = (b: Bar) => (b.close >= b.open ? "#33d2ab" : "#ff7888")
const candle = (b: Bar) => ({ ...b, time: timeOf(b) })
const volume = (b: Bar) => ({ time: timeOf(b), value: b.volume, color: color(b) + "72" })
const mean = (bars: Bar[], i: number) => ({ time: timeOf(bars[i]!), value: average(bars, i) })

export function useTradingChart(initial: Bar[], pair: Pair, period: Interval, live: boolean) {
	const host = shallowRef<HTMLDivElement>()
	const last = shallowRef(initial[initial.length - 1]!)
	const cursor = shallowRef<Bar>()
	const status = ref<Status>("Snapshot")
	const count = ref(initial.length)
	const price = ref(last.value.close.toFixed(2))
	const paging = ref<"idle" | "loading" | "error">("idle")
	const replay = ref<"Start replay" | "Pause" | "Resume">("Start replay")
	const ma = ref(true)
	const failed = ref(false)
	const controls = shallowRef<{
		older: () => void
		mark: (entry: string, tp: string, sl: string) => void
		fit: () => void
		play: () => void
		reset: () => void
		toggle: (visible: boolean) => void
	}>()
	const levels = shallowRef<[string, string, string]>([price.value, "", ""])
	const session = new AbortController()
	let cleanup = () => {}
	let unsubscribe = () => {}
	const dispose = () => {
		session.abort()
		unsubscribe()
		cleanup()
		controls.value = undefined
		unsubscribe = cleanup = () => {}
	}
	onBeforeUnmount(dispose)
	watch(levels, (value) => controls.value?.mark(...value))
	watch(ma, (value) => controls.value?.toggle(value))
	const library = import.meta.client ? loadChart() : null
	onMounted(async () => {
		const tv = await library
		if (session.signal.aborted || !host.value) return
		if (!tv) {
			failed.value = true
			return
		}
		try {
			const chart = tv.createChart(host.value, {
				autoSize: true,
				layout: { background: { color: "#101922" }, textColor: "#abbccd", attributionLogo: true },
				grid: { vertLines: { color: "#1a2936" }, horzLines: { color: "#1a2936" } },
				timeScale: { timeVisible: period !== "1d", secondsVisible: false },
				rightPriceScale: { scaleMargins: { top: 0.08, bottom: 0.23 } },
			})
			cleanup = () => chart.remove()
			const sticks = chart.addSeries(tv.CandlestickSeries, {
				upColor: "#33d2ab",
				downColor: "#ff7888",
				wickUpColor: "#33d2ab",
				wickDownColor: "#ff7888",
				borderVisible: false,
			})
			const hist = chart.addSeries(tv.HistogramSeries, {
				priceScaleId: "vol",
				priceFormat: { type: "volume" },
				priceLineVisible: false,
				lastValueVisible: false,
			})
			hist.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } })
			const line = chart.addSeries(tv.LineSeries, {
				color: "#f9be65",
				lineWidth: 2,
				priceLineVisible: false,
				lastValueVisible: false,
			})
			let current = initial.slice()
			let replaySource = initial
			const markers = ["Limit", "TP", "SL"].map((title, i) =>
				sticks.createPriceLine({
					price: last.value.close,
					title,
					color: ["#86acff", "#33d2ab", "#ff7888"][i],
					lineVisible: false,
					axisLabelVisible: false,
					lineWidth: 1,
				}),
			)
			function markLevels(...values: string[]) {
				markers.forEach((marker, i) => {
					const visible = isPrice(values[i] ?? "")
					marker.applyOptions({
						price: visible ? Number(values[i]) : 1,
						lineVisible: visible,
						axisLabelVisible: visible,
					})
				})
			}
			let cursorTime: number | undefined
			const update = (bars: Bar[], reset: boolean) => {
				current = bars
				const i = bars.length - 1
				const tail = bars[i]
				if (!tail) throw Error("Missing candle")
				if (reset) {
					count.value = bars.length
					sticks.setData(bars.map(candle))
					hist.setData(bars.map(volume))
					line.setData(bars.slice(19).map((_, j) => mean(bars, j + 19)))
					cursorTime = undefined
					cursor.value = undefined
				} else {
					sticks.update(candle(tail))
					hist.update(volume(tail))
					if (i >= 19) line.update(mean(bars, i))
					if (cursorTime === tail.time) {
						cursor.value = bars[i]
					}
				}
				last.value = tail
			}
			update(current, true)
			const fit = () => chart.timeScale().fitContent()
			fit()
			let pending = false
			async function older() {
				if (pending || current.length >= historyLimit || step) return
				pending = true
				paging.value = "loading"
				const first = current[0]!.time
				try {
					const rows = live
						? await historyFor(pair, period, AbortSignal.any([session.signal, AbortSignal.timeout(6000)]), first)
						: sample(pair, period, first * 1000 - 1)
					if (session.signal.aborted) return
					const range = chart.timeScale().getVisibleLogicalRange()
					const combined = prepend(rows, current, period)
					const offset = combined.length - current.length
					update(combined, true)
					if (range) chart.timeScale().setVisibleLogicalRange({ from: range.from + offset, to: range.to + offset })
					paging.value = "idle"
				} catch {
					if (!session.signal.aborted) {
						paging.value = "error"
					}
				} finally {
					pending = false
				}
			}
			function receiveSnapshot(bars: Bar[]) {
				update(reconcile(current, bars, period), true)
			}
			function receiveTick(bar: Bar) {
				const change = applyTick(current, bar, period)
				if (change === "skip") return false
				if (change === "append") {
					count.value = current.length
				}
				update(current, change === "trim")
				return true
			}
			let step = 0
			let timer: number | undefined
			function reset() {
				window.clearInterval(timer)
				timer = undefined
				step = 0
				update(replaySource, true)
				fit()
				replay.value = "Start replay"
			}
			function play() {
				if (timer !== undefined) {
					window.clearInterval(timer)
					timer = undefined
					replay.value = "Resume"
					return
				}
				if (!step) replaySource = current
				const start = replaySource.length - 30
				if (!step) {
					update(replaySource.slice(0, start), true)
					fit()
				}
				replay.value = "Pause"
				timer = window.setInterval(() => {
					const i = start + Math.floor(step / 4)
					const target = replaySource[i]
					if (!target) return reset()
					const fraction = ((step % 4) + 1) / 4
					const close = target.open + fraction * (target.close - target.open)
					const partial = {
						...target,
						close,
						high: Math.max(target.open, close),
						low: Math.min(target.open, close),
						volume: target.volume * fraction,
					}
					receiveTick(fraction === 1 ? target : partial)
					if (++step === 120) reset()
				}, 250)
			}
			markLevels(...levels.value)
			controls.value = {
				older,
				mark: markLevels,
				fit,
				play,
				reset,
				toggle: (visible) => line.applyOptions({ visible }),
			}
			if (!live) unsubscribe = () => window.clearInterval(timer)
			chart.subscribeCrosshairMove((event) => {
				cursorTime = typeof event.time === "number" ? event.time : undefined
				cursor.value = barAt(current, cursorTime, period)
			})
			chart.subscribeClick(({ point }) => {
				if (!point) return
				const value = sticks.coordinateToPrice(point.y)
				if (value && value > 0) {
					price.value = value.toFixed(2)
				}
			})
			if (live) unsubscribe = subscribe(pair, period, receiveSnapshot, receiveTick, (value) => (status.value = value))
		} catch {
			failed.value = true
			dispose()
		}
	})
	return { host, last, cursor, status, count, price, paging, replay, ma, failed, controls, levels }
}
