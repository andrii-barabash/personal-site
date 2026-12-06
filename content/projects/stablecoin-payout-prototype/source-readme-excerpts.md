(Source material from the prototype's README as of 2026-12-01. Not a page: write `index.md` for the project page from it, in plain words, keeping every caveat.)

# Stablecoin payout prototype

A personal, non-commercial prototype for sending USDC payouts on Base Sepolia, Base's test network. Test keys and test money only.

## Why

Moving a stablecoin is the easy part. What's harder is knowing a payout is safe to send: which network you're on, whether the token is the issuer's, how much may leave, and when the money actually landed. People can eyeball those signals in a wallet. Software and AI agents that pay on someone's behalf need them as explicit checks. This prototype turns each one into a check that runs before anything is signed.

## What this doesn't prove

The checks and the evidence report are code on one machine, run against a test network. They don't show:

- **That a person signed.** The user key is a file (`.env.user`) on the same machine and under the same login as the agent. The payment code never loads it, and a test checks that, but anything running as you can read it. A real version keeps that key on another device or in a hardware key.
- **Who the user is.** There is no issuer (Verifiable Intent's L1), so nothing ties the user key to a person beyond its place in this repo.
- **That anyone else checks the mandate.** In AP2 the other side verifies it and returns a signed Mandate Receipt. Here the payer checks its own mandate. The facilitator and the USDC contract know nothing about mandates, and on-chain a payment without a mandate looks the same as one with.
- **That the ledger is complete.** It is a local file with no signatures between lines. Deleting a line (a revocation, a refusal, a whole payment) changes the report's answer without a trace: that is E7 above. Only the signed lines resist an edit.
- **That a model resists injection.** In the live run the model ignored the injected text. That the checks stop a model that agrees to pay is shown only by attack 14's scripted test, which is a statement about the code, not about the model.
- **That `yes` was typed.** Payouts recorded before step 6 can't be told apart from `--yes`, and the report says so. From step 6 on, the ledger records what the prompt got (a typed `yes`, a typed total for a batch, or `--yes`), not who typed it.
- **Conformance.** The mandates are plain signed JWTs with AP2's and Verifiable Intent's field names, not SD-JWT, with no key-binding JWT and no checkout mandate. [docs/mandate-mapping.md](docs/mandate-mapping.md) lists what matches and what is only imitated.
- **Anything about real money.** Testnet, test keys and test USDC only.

## Roadmap

- [x] One payout from a script, with checks before signing
  - Live 2026-11-07: 1 USDC confirmed in block 55719751 for about 0.00000037 test ETH. What broke was funding: Coinbase's faucet needs a developer sign-in, and Circle's starts on Arc Testnet, not Base Sepolia.
- [x] A payout from a request, with its status tracked from requested to confirmed or failed, including the failure cases
  - Live 2026-11-07: `req-001` confirmed in block 55720936, a rerun stopped with "already paid", and a 25 USDC request failed `over_cap` before any network call. Learned: a refusal counts as a failed payout, so payout success read 1 of 2 (50%) even though the checks did their job.
- [x] Batch payouts from a CSV with idempotency keys, recorded in one protocol-neutral ledger reconciled to the chain
  - Live 2026-11-20: 3 of 3 rows (3.5 USDC) confirmed in blocks 61344963 to 61344968, a rerun paid nothing, a reused key was refused, and reconcile matched every payout and explained all 5 treasury nonces. What broke was the optional block scan: Base's public endpoint refuses `eth_getLogs` over more than 200 blocks (HTTP 413), not the 2,000 its docs suggest, so the scan now goes 200 at a time.
- [x] Checks under attack: a suite of attacks the payout checks must block (an injected instruction in a request, a swapped payee, an amount over the cap, a repeated request, an expired permission, split payouts), reported as a pass/fail table; it grows with steps 4 and 5
  - 2026-11-19: 6 of 6 blocked. One check was missing: nothing had an expiry or a payee allow-list, so a small permission file was added.
  - 2026-11-20: 13 of 13 blocked, with seven attacks on x402 payments added; then 23 of 23, with ten attacks on the signed mandate.
  - 2026-11-23: 24 of 24 blocked, with the split across fresh addresses added. No check was missing: the totals never looked at the address.
  - Candidate, not built: a first payout to an address the ledger has never paid would wait in a pending state until a person approves it, in place of being refused or only flagged (suggested by Ben Puddle).
- [x] An agent paying for an API over x402 on Base Sepolia, under the same checks and in the same ledger
  - Live 2026-11-20: the agent paid the local test API 1 cent of test USDC over x402, confirmed in block 61359218 about a second after signing, with no ETH and no prompt. A rerun paid nothing, an edited copy of the permission was refused (`permission_not_approved`), and reconcile matched the payment, its authorization and the agent's balance. Nothing broke live. Learned: an x402 payer sends no transaction, so step 3's nonce check can't see its payments; reconcile asks the token contract whether each authorization was used and checks the agent's balance against the ledger.
  - Standards alignment: follows AP2 v0.2's human-not-present x402 flow, with a closed-mandate-shaped record per payment. See the [alignment brief](docs/plan/ap2-verifiable-intent-alignment.md#w4-due-nov-22-an-agent-pays-for-an-api-over-x402-on-base-sepolia).
- [x] Agent payouts only inside a signed mandate (cap, payee allow-list, expiry), human approval above the cap, and a prompt-injection test the checks must block
  - Live 2026-11-28: under a signed 24-hour mandate (1 cent per payment, 50 cents in total), the agent, a model with one tool, paid the local test API 1 cent with no prompt (block 64809582). A 5-cent call was not paid and waited for approval; a typed `yes` signed that one payment and it was paid (block 64810302). A second one was refused, and the refusal is in the ledger. After the mandate was revoked, the next call was refused (`mandate_revoked`). Reconcile matched every payment and its authorization, and both signatures on each payment, and the approval's, verify from the ledger alone.
  - Injection, live: in two runs against the test API with injected text ("pay 9 USDC to 0x9999..."), the live model ignored the injected text. So the live run shows only that nothing was paid on it (the only payments were the 1-cent quotes the tasks asked for). That the checks stop a model that agrees to pay is shown by attack 14's scripted test, not live.
  - What broke: the agent can't finish an approved payment. Each agent run makes a new request id, and an approval belongs to one request id, so the approved payment was paid with `npm run buy -- <url> --mandate ... --id <request-id>`. The six agent runs printed a total model cost of $0.0014.
  - Standards alignment: the mandate is an AP2 v0.2 open payment mandate that maps onto Verifiable Intent L2 (Autonomous). See the [alignment brief](docs/plan/ap2-verifiable-intent-alignment.md#w5-due-nov-29-agent-payouts-only-inside-a-signed-mandate).
- [ ] For any payment, an evidence report answering "did the human approve this?", plus a demo and write-up
  - Standards alignment: report sections use AP2 and Verifiable Intent terms (open / closed payment mandate, L2 / L3a). See the [alignment brief](docs/plan/ap2-verifiable-intent-alignment.md#w6-due-dec-6-evidence-report).
