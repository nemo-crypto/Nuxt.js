<script setup>
import { isDemoMode } from "#shared/utils/explorer-config.js"

import "hover.css"
import "animate.css"
/** Services */
import { connectExplorerSocket } from "@/services/api/socket"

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
let disconnectSocket
let active = false
const restoreBookmarks = () => {
	try {
		const stored = JSON.parse(localStorage.getItem("bookmarks") || "null")
		for (const key of Object.keys(bookmarksStore.bookmarks)) {
			if (Array.isArray(stored?.[key])) bookmarksStore.bookmarks[key] = stored[key]
		}
	} catch {
		// Keep the empty defaults when the browser blocks storage or the data is invalid.
	}
}

onMounted(() => {
	if (demo || !apiBase) return
	active = true
	restoreBookmarks()
	unsubscribeBookmarks = bookmarksStore.$subscribe((_mutation, state) => {
		try {
			localStorage.setItem("bookmarks", JSON.stringify(state.bookmarks))
		} catch {
			// Bookmarks are still available until the tab is closed.
		}
	})
	const snapshot = Promise.allSettled([fetchHead(), fetchGasPrice()])
	if (wsUrl) {
		try {
			disconnectSocket = connectExplorerSocket(wsUrl, appStore)
		} catch (error) {
			console.warn("Explorer WebSocket unavailable", error.message)
		}
	}
	snapshot.then(([head, gas]) => {
		if (!active) return
		if (head.status === "fulfilled" && head.value && !Object.keys(appStore.lastHead || {}).length) appStore.lastHead = head.value
		if (gas.status === "fulfilled" && gas.value) appStore.gas = gas.value
	})
})

onBeforeUnmount(() => {
	active = false
	unsubscribeBookmarks?.()
	disconnectSocket?.()
})
</script>

<template>
	<NuxtLoadingIndicator :height="3" color="#F33928" />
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
