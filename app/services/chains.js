export function useWalletChain() {
	try {
		const chain = JSON.parse(useRuntimeConfig().public.keplrChain || "null")
		if (!chain?.chainId || !chain.chainName || !chain.bech32Config?.bech32PrefixAccAddr ||
			!chain.currencies?.[0]?.coinMinimalDenom || !chain.feeCurrencies?.[0]?.coinMinimalDenom) return null
		if ([chain.rpc, chain.rest].some(endpoint => {
			const url = new URL(endpoint)
			return url.protocol !== "https:" || url.username || url.password
		})) return null
		return chain
	} catch {
		return null
	}
}
