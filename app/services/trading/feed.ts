import { historyFor, merge, parseBar, type Bar, type Pair, type Interval } from "#shared/trading/market"

export type Status = "Snapshot" | "Live" | "Reconnecting" | "Paused"

// 首次订阅、重连和标签页恢复都先开流，再补齐连接期间的快照。
export function subscribe(
	pair: Pair,
	period: Interval,
	publish: (bars: Bar[]) => void,
	tick: (bar: Bar) => boolean,
	status: (value: Status) => void,
) {
	let attempt = 0
	let stop = () => {}
	function connect() {
		stop()
		if (document.hidden) {
			status("Paused")
			return
		}
		const socket = new WebSocket("wss://data-stream.binance.vision/ws/" + pair.toLowerCase() + "@kline_" + period)
		const controller = new AbortController()
		let synced = false
		const buffer: Bar[] = []
		let timer = window.setTimeout(retry, 12000)
		stop = () => {
			window.clearTimeout(timer)
			controller.abort()
			socket.onmessage = socket.onclose = socket.onerror = socket.onopen = null
			socket.close()
		}
		function retry() {
			if (controller.signal.aborted) return
			stop()
			status("Reconnecting")
			const id = window.setTimeout(connect, Math.min(30000, 1000 * 2 ** attempt++))
			stop = () => window.clearTimeout(id)
		}
		socket.onclose = socket.onerror = retry
		socket.onopen = async () => {
			try {
				const snapshot = await historyFor(pair, period, controller.signal)
				if (controller.signal.aborted) return
				const bars = buffer.reduce((all, item) => merge(all, item, period), snapshot)
				publish(bars)
				buffer.length = 0
				synced = true
				status("Snapshot")
			} catch {
				retry()
			}
		}
		socket.onmessage = ({ data }) => {
			try {
				const { k } = JSON.parse(data)
				if (k.s !== pair || k.i !== period) return
				const candle = parseBar([k.t, k.o, k.h, k.l, k.c, k.v], period)
				if (!synced) {
					if (buffer.length >= 32) return retry()
					buffer.push(candle)
					return
				}
				if (!tick(candle)) return
				attempt = 0
				status("Live")
				window.clearTimeout(timer)
				timer = window.setTimeout(retry, 12000)
			} catch {
				retry()
			}
		}
	}
	connect()
	document.addEventListener("visibilitychange", connect)
	return () => {
		document.removeEventListener("visibilitychange", connect)
		stop()
	}
}
