<script setup>
/** Services */
import { isPrefersDarkScheme } from "@/services/utils"

/** Store */
import { useAppStore } from "@/store/app"
const appStore = useAppStore()

const appConfig = useAppConfig()

const theme = useCookie("theme", { default: () => "dark" })
switch (theme.value) {
	case "dark":
	case "dimmed":
	case "light":
		appStore.theme = theme.value

		break

	case "system":
		appStore.theme = "system"

		break
}

onMounted(() => {
	let root = document.querySelector("html")

	if (appStore.theme === "system") {
		root.setAttribute("theme", isPrefersDarkScheme() ? "dark" : "light")
	} else {
		root.setAttribute("theme", appStore.theme)
	}
})

watch(
	() => appStore.theme,
	() => {
		if (appStore.theme === "system") {
			window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (event) => {
				root.setAttribute("theme", isPrefersDarkScheme() ? "dark" : "light")
			})
		}
	},
)
</script>

<template>
	<footer :class="$style.footer">
		<span>Chain Explorer</span>
		<a href="https://github.com/nemo-crypto/Nuxt.js" target="_blank" rel="noopener noreferrer">Source on GitHub</a>
	</footer>
</template>

<style module>
.footer { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 1rem; width: 100%; max-width: 1320px; margin-inline: auto; padding: 1.5rem; border-top: 1px solid var(--op-5); }
.footer a { text-decoration: underline; text-underline-offset: .2rem; }
</style>
