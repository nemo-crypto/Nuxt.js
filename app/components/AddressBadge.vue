<script setup>
import { splitAddress } from "@/services/utils/general"
defineProps({
	hash: {
		type: String,
		required: true,
	},
	color: {
		type: String,
		default: "primary"
	}
})
</script>

<template>
	<NuxtLink :to="`/address/${hash}`" @click.stop>
		<Text class="rubik_font" size="13" weight="600" :color="color">{{ splitAddress(hash) }}</Text>
	</NuxtLink>
</template>
