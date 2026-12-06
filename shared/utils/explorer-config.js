export function isDemoMode(config) {
	return config.demo === true || config.demo === "true" || (config.demo === "auto" && !config.apiBase)
}
