import { isDemoMode } from "#shared/utils/explorer-config.js"
export default defineNuxtRouteMiddleware((to) => {
	const demo = isDemoMode(useRuntimeConfig().public)
	if (demo && to.path !== "/demo") return navigateTo("/demo", { redirectCode: 302 })
	if (!demo && to.path === "/demo") {
		throw createError({ statusCode: 404, statusMessage: "Page not found" })
	}
})
