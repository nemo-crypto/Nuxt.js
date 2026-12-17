<script setup lang="ts">
import { historyLimit, type Bar, type Pair, type Interval } from "#shared/trading/market"
import Snapshot from "./TradingSnapshot.vue"
import Ticket from "./TradingTicket.vue"
import css from "~/assets/styles/trading.module.css"
const { initial, pair, period, live } = defineProps<{ initial: Bar[]; pair: Pair; period: Interval; live: boolean }>()
const { host, last, cursor, status, count, price, paging, replay, ma, failed, controls, levels } = useTradingChart(
	initial,
	pair,
	period,
	live,
)
const bar = computed(() => cursor.value ?? last.value)
const utc = (time: number) => new Date(time * 1000).toISOString().slice(0, 16).replace("T", " ") + " UTC"
</script>
<template>
	<div :class="css.row">
		<strong :style="{ color: last.close >= last.open ? '#33d2ab' : '#ff7888' }">{{ last.close.toFixed(2) }} USDT</strong>
		<span>{{ live ? status : replay === "Start replay" ? "Sample snapshot" : "Sample replay" }} · {{ utc(last.time) }}</span>
	</div>
	<div :class="css.grid">
		<section>
			<div :class="css.row">
				<p>
					O {{ bar.open.toFixed(2) }}　H {{ bar.high.toFixed(2) }}　L {{ bar.low.toFixed(2) }}　C {{ bar.close.toFixed(2) }}　Vol
					{{ bar.volume.toFixed(2) }}
				</p>
				<div :class="css.actions">
					<template v-if="!live"
						><button :disabled="!controls || paging === 'loading'" @click="controls?.play()">{{ replay }}</button
						><button :disabled="!controls || replay === 'Start replay'" @click="controls?.reset()">Reset</button></template
					>
					<button :disabled="!controls" :aria-pressed="ma" @click="ma = !ma">MA20</button>
					<button :disabled="!controls" @click="controls?.fit()">Fit</button>
				</div>
			</div>
			<div :class="css.plot">
				<Snapshot v-if="!controls" :bars="initial" :title="pair + ' ' + period + ' candles and volume'" />
				<div ref="host" :style="{ visibility: controls ? 'visible' : 'hidden' }"></div>
			</div>
			<div :class="css.history">
				<button
					:disabled="!controls || paging === 'loading' || replay !== 'Start replay' || count >= historyLimit"
					@click="controls?.older()"
				>
					{{ paging === "loading" ? "Loading…" : paging === "error" ? "Retry history" : "Load earlier" }}
				</button>
				<span>{{ count }} candles</span>
				<time :datetime="new Date(bar.time * 1000).toISOString()">{{ cursor ? "Cursor" : "Latest" }} · {{ utc(bar.time) }}</time>
			</div>
			<p v-if="paging === 'error'" role="alert">Earlier candles unavailable. Current chart retained.</p>
			<p v-if="failed" role="alert">Interactive chart unavailable. <a href="">Reload chart</a></p>
		</section>
		<fieldset :disabled="!controls"><Ticket v-model:price="price" :pair="pair" @mark="levels = $event" /></fieldset>
	</div>
</template>
