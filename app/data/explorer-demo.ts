export const block = {
	id: "123",
	title: "Block #123",
	summary: "Finalized block · 2 transactions",
	fields: { Height: "123", "Block time": "2026-11-09 12:00 UTC", Proposer: "Demo Validator", Transactions: "2" },
}

export const transaction = {
	id: "DEMO-TX-001",
	title: "Transaction DEMO-TX-001",
	summary: "Success · Transfer",
	fields: { Status: "Success", Sender: "demo-alice", Recipient: "demo-bob", Amount: "2 DEMO", Fee: "0.02 DEMO", Block: "123" },
}

type DemoRecord = { id: string; title: string; summary: string; fields: Record<string, string> }
export const categories: { key: string; label: string; records: DemoRecord[] }[] = [
	{ key: "blocks", label: "Blocks", records: [block] },
	{ key: "transactions", label: "Transactions", records: [transaction, {
		id: "DEMO-TX-002", title: "Transaction DEMO-TX-002", summary: "Failed · Insufficient balance",
		fields: { Status: "Failed", Sender: "demo-bob", Block: "123", Reason: "Insufficient balance" },
	}] },
	{ key: "addresses", label: "Addresses", records: [{
		id: "demo-alice", title: "Address demo-alice", summary: "Balance · 18 DEMO",
		fields: { Balance: "18 DEMO", "Latest transaction": transaction.id },
	}] },
	{ key: "validators", label: "Validators", records: [{
		id: "demo-validator", title: "Demo Validator", summary: "Active · 99.9% uptime",
		fields: { Status: "Active", Uptime: "99.9%", Commission: "5%", "Proposed block": block.id },
	}] },
	{ key: "namespaces", label: "Namespaces", records: [{
		id: "demo-namespace", title: "Demo namespace", summary: "1 blob · 128 bytes",
		fields: { Namespace: "demo-namespace", "Blob size": "128 bytes", Block: block.id },
	}] },
	{ key: "gas", label: "Gas", records: [{
		id: "demo-gas", title: "Gas estimate", summary: "Estimated fee · 0.02 DEMO",
		fields: { "Gas used": "100,000", "Price per unit": "0.0000002 DEMO", "Estimated fee": "0.02 DEMO" },
	}] },
]
