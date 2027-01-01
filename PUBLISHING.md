# Publishing n8n-nodes-julie-guard (verified route)

Verified n8n requirements (confirmed 2027-01-01, docs.n8n.io / Creator Portal):
MIT license, zero runtime dependencies, `n8n-community-node-package` keyword,
public GitHub repo matching npm `repository.url`, author/maintainer match,
no env-var or filesystem access, English only, pass `n8n-node lint` (strict)
and `npx @n8n/scan-community-package n8n-nodes-julie-guard` after publishing,
and — since 2026-05-01 — publish from GitHub Actions with npm provenance.
A local `npm publish` will not be accepted for verification. Do not do it.

## Exact remaining steps (need Demetrius / browser)

1. Create public GitHub repo `demetriusrjames-png/n8n-nodes-julie-guard`
   (does not exist yet, checked 2027-01-01). Push this directory's `main`
   branch. Do not push the version tag yet.
2. npm auth for the first release (pick one):
   - Preferred after first release: npmjs.com package settings →
     Publish access → Trusted Publishers → GitHub Actions, owner
     `demetriusrjames-png`, repository `n8n-nodes-julie-guard`,
     workflow `publish.yml`. (Trusted Publishers can only be set once the
     package exists on npm, so the first release needs the token route.)
   - First release: create a granular access token on npmjs.com (account
     `julie-security`) with publish access, store it as GitHub repo
     Actions secret `NPM_TOKEN`. Never paste it in chat.
3. Push tag `0.1.0`. `.github/workflows/publish.yml` runs lint + build and
   `npm publish --provenance --access public`.
4. Verify: `npm view n8n-nodes-julie-guard` shows provenance, then run
   `npx @n8n/scan-community-package n8n-nodes-julie-guard` and confirm pass.
5. Submit at creators.n8n.io/nodes (Creator Portal sign-in required;
   review can take up to 4 weeks). Fields to enter:
   - Package name: `n8n-nodes-julie-guard`
   - Repository: `https://github.com/demetriusrjames-png/n8n-nodes-julie-guard`
   - Service / homepage: `https://juliesecuritynetwork.com`
   - Description: Julie Security Network node: audit a token contract,
     run a honeypot check, and read quarantine status before trading,
     listing, or routing. 10 free checks/day, then $0.01 via x402.
     No autopay, no wallet.
   - Affiliation: built by Julie Security Network, the service it calls.
