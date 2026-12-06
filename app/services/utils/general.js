export const formatBytes = (bytes, decimals = 2) => {
	if (!+bytes) return "0 Byte"

	const dm = decimals < 0 ? 0 : decimals
	const sizes = ["Bytes", "KB", "MB", "GB", "TB", "PB"]

	const i = Math.floor(Math.log(bytes) / Math.log(1024))

	return `${parseFloat((bytes / Math.pow(1024, i)).toFixed(dm))} ${sizes[i]}`
}

export const getNamespaceID = (target) => {
	let s = target

	while (s?.startsWith("00")) {
		s = s.substring(2)
	}

	return s
}

export const strToHex = (str) => {
	let hex = ""
	for (let i = 0; i < str.length; i++) {
		const charCode = str.charCodeAt(i)
		const hexValue = charCode.toString(16)

		hex += hexValue.padStart(2, "0")
	}
	return hex
}

export const shortHex = (hex) => {
	if (hex.length > 16) {
		return `${hex.slice(0, 8)} ••• ${hex.slice(-8)}`
	} else {
		return hex
	}
}

export const splitAddress = (address, format = "string") => {
	if (!address) return format === "array" ? ["", ""] : "--"
	const separator = address.lastIndexOf("1")
	const prefix = separator > 0 && /^[a-z][a-z0-9]*$/i.test(address.slice(0, separator))
		? address.slice(0, separator) : address.slice(0, 8)
	return format === "array" ? [prefix, address.slice(-4)] : `${prefix} ••• ${address.slice(-4)}`
}

export const getNetworkName = () => useRuntimeConfig().public.networkName
export const isMac = () => {
	return navigator.platform.toUpperCase().indexOf("MAC") >= 0
}

export const isPrefersDarkScheme = () => {
	return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
}

export function reverseMapping(obj) {
	const reversedObj = {}
	Object.entries(obj).forEach(([key, value]) => {
		reversedObj[value] = key
	})
	return reversedObj
}
