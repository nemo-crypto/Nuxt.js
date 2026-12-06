import assert from "node:assert/strict"
import { test } from "node:test"
import { connectExplorerSocket } from "../app/services/api/socket.js"

test("subscriptions recover from disconnects and block updates stay unique and bounded", (t) => {
	t.mock.timers.enable({ apis: ["setTimeout"] })
	const sockets = []
	class Socket extends EventTarget {
		sent = []
		constructor() {
			super()
			sockets.push(this)
		}
		send(payload) { this.sent.push(JSON.parse(payload)) }
		close() { this.dispatchEvent(new Event("close")) }
		message(data) { this.dispatchEvent(new MessageEvent("message", { data })) }
	}
	const store = { latestBlocks: [] }
	const stop = connectExplorerSocket("wss://example.com/ws", store, Socket)
	const [first] = sockets
	first.dispatchEvent(new Event("open"))
	assert.deepEqual(first.sent.map(item => item.body.channel), ["head", "blocks"])
	first.message("invalid")
	for (let height = 1; height <= 18; height++) {
		first.message(JSON.stringify({ channel: "blocks", body: { height } }))
	}
	first.message(JSON.stringify({ channel: "blocks", body: { height: "18" } }))
	assert.equal(store.latestBlocks.length, 15)
	assert.equal(store.latestBlocks.filter(block => Number(block.height) === 18).length, 1)
	first.close()
	t.mock.timers.tick(1000)
	assert.equal(sockets.length, 2)
	first.message(JSON.stringify({ channel: "head", body: { height: 1 } }))
	assert.equal(store.lastHead, undefined)
	stop()
	t.mock.timers.tick(30000)
	assert.equal(sockets.length, 2)
})
