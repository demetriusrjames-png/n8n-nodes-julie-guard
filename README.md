# n8n-nodes-julie-guard

Julie Guard node for [n8n](https://n8n.io): check a token contract with
[Julie Security Network](https://juliesecuritynetwork.com) before your workflow
trades, lists, routes, or alerts on it.

**Affiliation disclosure:** this node is built and maintained by Julie Security
Network, the service it calls. It is not built by n8n.

## Operations

- **Audit Contract** — full audit for a token contract address on a named
  chain: honeypot, quarantine, certification status, and technical risk verdict
  (`GET /api/audit`).
- **Honeypot Check** — quick safety check: honeypot, quarantine, and technical
  risk verdict (`GET /api/scan`).
- **Quarantine Status** — live quarantine registry count
  (`GET /api/quarantine/count`, free).

## How to read a verdict

- **Quarantine means uncertified until certified** by Julie Security Network.
  Every newly detected token starts quarantined. Quarantine status alone is
  **not proof of a scam**.
- **Technical risk is separate.** Use the risk verdict/score fields in the
  response for honeypot and contract-risk signals; do not treat quarantine and
  technical risk as the same thing.
- **Certification is information only in this node:** $179 standard / $249
  express at juliesecuritynetwork.com/report. This node does not buy
  certification.

## Pricing and payment handoff

- **10 free checks per UTC day per caller** (shared bot/web/MCP quota), no
  account or API key needed.
- After the free quota, each check costs **$0.01 via x402**.
- **This node never autopays, never uses a wallet, and never holds a private
  key.** When the free quota is used up, the API returns HTTP 402 and the node
  returns a `paymentRequired: true` item with the price and handoff message, so
  your workflow can branch, alert, or stop — it will not pay on its own.
- To run beyond the free tier, either pay through your own x402 client, or buy
  a Julie pass and put its `X-Session-Key` in the optional **Julie Guard API**
  credential (a session key, not a wallet key).

## Credentials

No credential is required for the free tier. The optional **Julie Guard API**
credential holds an optional session key and base URL
(default `https://juliesecuritynetwork.com`).

## Example

1. Add **Julie Guard** → **Audit Contract**.
2. Contract Address: `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`, Chain: `Base`.
3. Branch on the returned verdict fields and on `julieGuard.paymentRequired`
   (or the top-level `paymentRequired` item after the free quota).

## Development

```bash
npm install
npm run build   # n8n-node build
npm run lint    # n8n-node lint
npm test        # build + mock tests (no network, no payment)
```

Zero runtime dependencies. MIT license. Releases are published to npm from
GitHub Actions with a provenance statement, as required for n8n verified
community nodes.

## License

MIT — see [LICENSE](LICENSE).
