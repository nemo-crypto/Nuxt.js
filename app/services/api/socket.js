const blockLimit = 15

export function connectExplorerSocket(url, store, WebSocketClient = WebSocket) {
	let socket
	let retry
	let stopped = false
	let delay = 1000

	function connect() {
		const connection = new WebSocketClient(url)
		socket = connection
		connection.addEventListener("open", () => {
			if (stopped || socket !== connection) return
			delay = 1000
			for (const channel of ["head", "blocks"]) {
				connection.send(JSON.stringify({ method: "subscribe", body: { channel } }))
			}
		})
		connection.addEventListener("message", ({ data }) => {
			if (stopped || socket !== connection || typeof data !== "string") return
			try {
				const message = JSON.parse(data)
				const { channel, body } = message || {}
				if (!body || typeof body !== "object" || Array.isArray(body)) return
				if (channel === "head") store.lastHead = body
				if (channel === "blocks" && body.height != null) {
					const height = String(body.height)
					store.latestBlocks = [body, ...store.latestBlocks.filter(block => String(block.height) !== height)].slice(0, blockLimit)
				}
			} catch {
				// Ignore frames outside the explorer subscription protocol.
			}
		})
		connection.addEventListener("close", () => {
			if (stopped || socket !== connection) return
			retry = setTimeout(connect, delay)
			delay = Math.min(delay * 2, 30_000)
		})
	}

	const endpoint = new URL(url)
	if (!["ws:", "wss:"].includes(endpoint.protocol) || endpoint.username || endpoint.password || endpoint.hash) {
		throw new Error("Invalid explorer WebSocket URL")
	}
	connect()

	return () => {
		stopped = true
		clearTimeout(retry)
		socket.close()
	}
}
