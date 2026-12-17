import { isDemoMode } from "#shared/utils/explorer-config.js"
export default defineNuxtRouteMiddleware((to) => {
	const demo = isDemoMode(useRuntimeConfig().public)
	const isLab = ["/demo", "/demo/trading"].includes(to.path.replace(/\/$/, ""))
	if (demo && !isLab) return navigateTo("/demo", { redirectCode: 302 })
	if (!demo && isLab) {
		throw createError({ statusCode: 404, statusMessage: "Page not found" })
	}
})
