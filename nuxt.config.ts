import { version } from "./package.json"
import { nodePolyfills } from "vite-plugin-node-polyfills"

export default defineNuxtConfig({
	appConfig: { version },
	components: [{ path: "~/components", extensions: ["vue"] }],
	compatibilityDate: "2026-11-09",
	experimental: {
		defaults: {
			useAsyncData: { deep: true },
			useFetch: { timeout: 10000, retry: 0 },
		},
	},
	modules: ["@nuxtjs/sitemap", "@pinia/nuxt", "nuxt-og-image"],

	site: {
		url: "https://explorer.example.com",
		indexable: false,
		name: "Chain Explorer",
		defaultLocale: "en",
		trailingSlash: false,
	},

	sitemap: {
		xsl: false,
		sources: ["/api/__sitemap__/recent"],
		exclude: ["/bookmarks", "/namespaces/treemap", "/demo", "/demo/trading"],
	},

	routeRules: {
		"/demo/trading": { headers: { "X-Robots-Tag": "noindex, follow", "Cache-Control": "private, no-store" } },
		"/bookmarks": { headers: { "X-Robots-Tag": "noindex, follow" } },
		"/namespaces/treemap": { headers: { "X-Robots-Tag": "noindex, follow" } },
	},

	runtimeConfig: {
		public: {
			AMP: process.env.AMP,
			demo: "auto",
			tradingPublicData: false,
			apiBase: "",
			wsUrl: "",
			keplrChain: "",
			networkName: "Configured network",
			coinSymbol: "TOKEN",
			baseDenom: "utoken",
			blobMessageType: "",
		},
	},

	app: {
		head: {
			htmlAttrs: {
				lang: "en",
			},
			meta: [
				{ name: "viewport", content: "width=device-width, initial-scale=1" },
				{
					name: "lang",
					content: "en",
				},
			],
			link: [
				{
					id: "favicon",
					href: "/img/explorer-mark.png",
					rel: "icon",
					type: "image/png",
				},
				{
					rel: "preload",
					as: "style",
					href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap",
					onload: "this.onload=null;this.rel='stylesheet'",
				},
				{
					rel: "preload",
					as: "style",
					href: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@700&display=swap",
					onload: "this.onload=null;this.rel='stylesheet'",
				},
			],
		},
	},

	css: ["@/assets/styles/base.scss", "@/assets/styles/flex.scss", "@/assets/styles/text.scss"],

	devtools: {
		enabled: true,
	},

	hooks: {
		"build:manifest"(manifest) {
			// 避免浏览器为未打开的弹窗和编辑器预取脚本，仍保留实际使用时的动态导入。
			for (const [id, chunk] of Object.entries(manifest)) {
				if (/ModalsManager\.vue|services\/editor\/viewer\.js/.test(id)) chunk.prefetch = false
			}
		},
		"vite:extendConfig"(config, { isClient }) {
			if (isClient) {
				config.plugins ||= []
				config.plugins.push(nodePolyfills())
			}
		},
	},

	vite: {
		define: {
			global: "globalThis",
		},
	},
})
