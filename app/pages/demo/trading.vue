<script lang="ts">
import { sharePending } from "#shared/trading/inflight"
import { historyFor } from "#shared/trading/market"
// 只复用同进程内尚未结束的公开请求，不能共享用户信息。
const publicSnapshot = sharePending((pair, period) => historyFor(pair, period, AbortSignal.timeout(3000)))
</script>
<script setup lang="ts">
import { market, sample, pack, unpack, intervals, pairs } from "#shared/trading/market"
import Terminal from "~/components/trading/TradingTerminal.vue"
import css from "~/assets/styles/trading.module.css"
definePageMeta({ layout: false, key: (route) => JSON.stringify([route.query.pair, route.query.interval]) })
useExplorerSeo({ title: "TradingView chart lab", description: "Explore candlesticks and simulate limit orders.", noindex: true })
const route = useRoute()
const config = useRuntimeConfig().public
const live = String(config.tradingPublicData) === "true"
const selection = market(
	route.query.pair === undefined ? "BTCUSDT" : route.query.pair,
	route.query.interval === undefined ? "15m" : route.query.interval,
)
if (!selection) throw createError({ statusCode: 404, statusMessage: "Unknown market or interval" })
const { pair, interval } = selection
const href = (symbol: string, period: string) => ({ path: "/demo/trading", query: { pair: symbol, interval: period } })
const { data } = await useAsyncData(
	"chart:" + pair + ":" + interval + ":" + live,
	async () => {
		if (!live) return { anchor: Math.floor(Date.now() / 1000 / intervals[interval]) * intervals[interval] * 1000 }
		try {
			return { rows: (await publicSnapshot(pair, interval)).map(pack) }
		} catch {
			return { unavailable: true }
		}
	},
	{ deep: false, getCachedData: (key, app) => (app.isHydrating ? app.payload.data[key] : undefined) },
)
const bars = data.value?.rows?.map(unpack) ?? (data.value?.anchor ? sample(pair, interval, data.value.anchor) : null)
</script>
<template>
	<main :class="css.shell" lang="en" dir="ltr">
		<div :class="css.wrap">
			<header>
				<NuxtLink to="/demo" no-prefetch>← Chain Explorer</NuxtLink
				><span>{{ live ? "Binance public data" : "Simulated data" }} · No real orders</span>
			</header>
			<nav aria-label="Markets">
				<NuxtLink v-for="p in pairs" :key="p" :to="href(p, interval)" no-prefetch :aria-current="pair === p ? 'page' : undefined"
					>{{ p.slice(0, -4) }}/USDT</NuxtLink
				>
			</nav>
			<div :class="css.row">
				<h1>{{ pair }}</h1>
				<nav aria-label="Intervals">
					<NuxtLink
						v-for="(_, i) in intervals"
						:key="i"
						:to="href(pair, i)"
						no-prefetch
						:aria-current="i === interval ? 'page' : undefined"
						>{{ i }}</NuxtLink
					>
				</nav>
			</div>
			<Terminal v-if="bars" :initial="bars" :pair="pair" :period="interval" :live="live" />
			<section v-else role="alert">Public history unavailable. No simulated prices shown. <a href="">Retry</a></section>
			<footer>
				TradingView Lightweight Charts™ © 2026 TradingView, Inc. <a href="https://www.tradingview.com/">TradingView</a>
			</footer>
		</div>
	</main>
</template>
