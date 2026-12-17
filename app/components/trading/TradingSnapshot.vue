<script setup lang="ts">
import type { Bar } from "#shared/trading/market"
const { bars, title } = defineProps<{ bars: Bar[]; title: string }>()
const low = Math.min(...bars.map((b) => b.low))
const high = Math.max(...bars.map((b) => b.high))
const peak = Math.max(1, ...bars.map((b) => b.volume))
const y = (price: number) => Math.round(300 - ((price - low) * 280) / (high - low || 1))
// 每个颜色只生成三条路径，控制首屏 HTML 和 payload 数据的体积。
const paths = ["#33d2ab", "#ff7888"].map((color) => ({ color, wick: "", body: "", volume: "" }))
bars.forEach((bar, i) => {
	const x = Math.round(((i + 0.5) * 960) / bars.length)
	const path = paths[bar.close >= bar.open ? 0 : 1]!
	const top = y(Math.max(bar.open, bar.close))
	path.wick += `M${x} ${y(bar.high)}V${y(bar.low)}`
	path.body += `M${x} ${top}v${Math.max(2, Math.abs(y(bar.open) - y(bar.close)))}`
	path.volume += `M${x} 387v-${Math.round((60 * bar.volume) / peak)}`
})
</script>
<template>
	<svg role="img" :aria-label="title" viewBox="0 0 960 390" preserveAspectRatio="none">
		<g v-for="part in paths" :key="part.color" :stroke="part.color" fill="none">
			<path :d="part.wick" stroke-width="1.5" />
			<path :d="part.body" stroke-width="6" />
			<path :d="part.volume" stroke-width="6" opacity=".55" />
		</g>
	</svg>
</template>
