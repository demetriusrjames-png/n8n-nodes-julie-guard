// Mock tests: no network, no payment, no wallet.
const assert = require('assert');
const { JulieGuard } = require('../dist/nodes/JulieGuard/JulieGuard.node.js');

function ctx({ operation, address, chain, http }) {
	return {
		getInputData: () => [{ json: {} }],
		getNodeParameter: (name) => ({ operation, address, chain })[name],
		getCredentials: async () => ({}),
		getNode: () => ({ name: 'Julie Guard' }),
		continueOnFail: () => false,
		helpers: { httpRequest: http },
	};
}

(async () => {
	const node = new JulieGuard();
	assert.strictEqual(node.description.displayName, 'Julie Guard');
	assert.strictEqual(node.description.usableAsTool, true);

	// Audit: correct endpoint + params, metadata attached
	let seenUrl = '';
	const audit = await node.execute.call(
		ctx({
			operation: 'auditContract',
			address: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
			chain: 'base',
			http: async (opts) => {
				seenUrl = opts.url;
				return { verdict: 'SAFE', riskScore: 0, quarantined: false };
			},
		}),
	);
	assert.ok(seenUrl.includes('/api/audit?address=0x833589'), seenUrl);
	assert.ok(seenUrl.includes('chain=base'));
	assert.strictEqual(audit[0][0].json.verdict, 'SAFE');
	assert.strictEqual(audit[0][0].json.julieGuard.paymentRequired, false);
	assert.ok(audit[0][0].json.julieGuard.quarantineMeaning.includes('uncertified until certified'));
	assert.ok(audit[0][0].json.julieGuard.certificationInfo.includes('$179'));

	// Honeypot: /api/scan
	const scan = await node.execute.call(
		ctx({
			operation: 'honeypotCheck',
			address: '0xabc',
			chain: 'ethereum',
			http: async (opts) => {
				seenUrl = opts.url;
				return { honeypot: true };
			},
		}),
	);
	assert.ok(seenUrl.includes('/api/scan?'), seenUrl);
	assert.strictEqual(scan[0][0].json.honeypot, true);

	// Quarantine status: free count endpoint, no address needed
	const q = await node.execute.call(
		ctx({
			operation: 'quarantineStatus',
			http: async (opts) => {
				seenUrl = opts.url;
				return { count: 1003953 };
			},
		}),
	);
	assert.ok(seenUrl.endsWith('/api/quarantine/count'), seenUrl);
	assert.strictEqual(q[0][0].json.count, 1003953);

	// 402 handoff: returns paymentRequired item, does not throw, does not pay
	const paid = await node.execute.call(
		ctx({
			operation: 'auditContract',
			address: '0xabc',
			chain: 'base',
			http: async () => {
				const e = new Error('Payment Required');
				e.statusCode = 402;
				throw e;
			},
		}),
	);
	assert.strictEqual(paid[0][0].json.paymentRequired, true);
	assert.strictEqual(paid[0][0].json.price, '$0.01');
	assert.ok(paid[0][0].json.message.includes('does not autopay'));

	console.log('mock.test.js: all 4 operation tests passed');
})().catch((e) => {
	console.error(e);
	process.exit(1);
});
