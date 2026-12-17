import { defineConfig } from "@playwright/test"

export default defineConfig({
	testDir: "tests",
	testMatch: "trading.spec.ts",
	workers: 1,
	use: { baseURL: "http://127.0.0.1:3296", trace: "retain-on-failure" },
	webServer: {
		command: "node .output/server/index.mjs",
		url: "http://127.0.0.1:3296/demo/trading",
		env: { HOST: "127.0.0.1", PORT: "3296", NUXT_PUBLIC_DEMO: "true", NUXT_PUBLIC_TRADING_PUBLIC_DATA: "false" },
		reuseExistingServer: false,
	},
})
