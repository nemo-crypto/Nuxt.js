<script setup>
import { isDemoMode } from "#shared/utils/explorer-config.js"

import "hover.css"
import "animate.css"
/** Services */
import Socket from "@/services/api/socket"

/** Components */
import ModalsManager from "@/components/modals/ModalsManager.vue"

/** API */
import { fetchGasPrice } from "@/services/api/gas"
import { fetchHead } from "@/services/api/main"

/** Store */
import { useAppStore } from "@/store/app"
import { useBookmarksStore } from "@/store/bookmarks"
const config = useRuntimeConfig().public
const { apiBase, wsUrl } = config
const demo = isDemoMode(config)
const appStore = useAppStore()
const bookmarksStore = useBookmarksStore()
let unsubscribeBookmarks
onBeforeUnmount(() => {
	unsubscribeBookmarks?.()
	Socket.close()
})

onMounted(async () => {
	if (demo || !apiBase) return
	unsubscribeBookmarks = bookmarksStore.$subscribe((mutation, state) => {
		localStorage.setItem("bookmarks", JSON.stringify(state.bookmarks))
	})
	const head = await fetchHead()
	if (head) appStore.lastHead = head

	if (wsUrl) Socket.init()

	if (localStorage.bookmarks) {
		bookmarksStore.bookmarks = JSON.parse(localStorage.bookmarks)
	}

	const gasPrice = await fetchGasPrice()
	appStore.gas = gasPrice

	window.onbeforeunload = function () {
		Socket.close()
	}

})
</script>

<template>
	<NuxtLoadingIndicator height="3" color="#F33928" />
	<NuxtLayout>
		<NuxtPage />

		<div id="tooltip" />
		<div id="modal" />
		<div id="dropdown" />
		<div id="popover" />

		<ModalsManager v-if="!demo" />
		<Notifications />
	</NuxtLayout>
</template>
