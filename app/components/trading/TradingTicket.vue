<script setup lang="ts">
import { preview } from "#shared/trading/preview"
import css from "~/assets/styles/trading.module.css"
const { pair } = defineProps<{ pair: string }>()
const price = defineModel<string>("price", { required: true })
const emit = defineEmits<{ mark: [levels: [string, string, string]] }>()
const qty = ref("0.01"),
	buy = ref(true),
	enabled = ref(false),
	tp = ref(""),
	sl = ref(""),
	confirmed = ref("")
const quote = computed(() => preview(price.value, qty.value, buy.value, enabled.value ? tp.value : "", enabled.value ? sl.value : ""))
const validStops = computed(() => enabled.value && !quote.value.error && !!quote.value.ratio)
const error = computed(() => quote.value.error || (enabled.value && !validStops.value ? "Enter both target and stop prices." : ""))
watchEffect(() => emit("mark", [price.value, validStops.value ? tp.value : "", validStops.value ? sl.value : ""]))
const text = computed(
	() =>
		(buy.value ? "Buy " : "Sell ") +
		qty.value +
		" " +
		pair.slice(0, -4) +
		" @ " +
		price.value +
		" USDT" +
		(enabled.value ? " · TP " + tp.value + " · SL " + sl.value : ""),
)
watch(text, () => (confirmed.value = ""))
</script>
<template>
	<aside>
		<h2>Limit preview</h2>
		<div :class="css.actions">
			<button :aria-pressed="buy" @click="buy = true">Buy</button>
			<button :aria-pressed="!buy" @click="buy = false">Sell</button>
		</div>
		<label>Limit price · USDT<input v-model="price" inputmode="decimal" maxlength="13" /></label>
		<label>Quantity · {{ pair.slice(0, -4) }}<input v-model="qty" inputmode="decimal" maxlength="17" /></label>
		<p>Notional · {{ quote.notional ?? "—" }} USDT</p>
		<button :aria-expanded="enabled" @click="enabled = !enabled">Take profit / Stop loss</button>
		<div v-if="enabled">
			<label>Take profit · USDT<input v-model="tp" inputmode="decimal" maxlength="13" /></label>
			<label>Stop loss · USDT<input v-model="sl" inputmode="decimal" maxlength="13" /></label>
			<div v-if="validStops" :class="css.outcome">
				<div>Target +{{ quote.reward }} USDT</div>
				<div>Stop −{{ quote.risk }} USDT</div>
				<div>Reward / risk · {{ quote.ratio }}</div>
				<small>Illustration only. Excludes fees and slippage.</small>
			</div>
		</div>
		<button :class="css.primary" :disabled="!!error" @click="confirmed = text">Preview only</button>
		<p role="status">{{ error || (confirmed === text ? text : "Click the chart to set a limit price.") }}</p>
	</aside>
</template>
