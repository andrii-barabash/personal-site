---
title: "Agent payments in December 2026: what stops each attack"
title_tag: "Agent payments in December 2026: what stops each attack"
description: "Sixteen attacks on AI agent payments and what five protocols' own documents say stops each one. One attack, the warmed-up payee, is in none of them."
date: 2026-12-27
type: report
---

*A cross-section of 16 attacks on AI agent payments, set next to what five protocols' own documents say stops each one: Google's Agent Payments Protocol (AP2), Mastercard's Verifiable Intent, Visa Intelligent Commerce with the Trusted Agent Protocol, x402 and the Agentic Commerce Protocol. Every cell and source is on the [Agent Payment Attack Map](/trackers/agent-payment-attack-map/). The documents were read on December 25, 2026. "Not stated" means the document is silent. It never means that a protocol is unsafe. There are no ratings and no rankings. This report describes what the sources say. It isn't legal or security advice.*

## What this shows

- **No document addresses the warmed-up payee.** A new payee is made "known" with a tiny payment, then paid a large one. It is the only one of the 16 rows where all five are "Not stated": AP2, Verifiable Intent, Visa, x402 and the Agentic Commerce Protocol. It is also the only row for which I found no published source about agent payments at all. It is on the map because it is attack 28 in my own test agent, built on an idea from Ben Puddle of Stride Bank about holding first payments to new payees.[^tracker]
- **In 5 of the 16 rows, all five quote at least one rule that bears on the attack:** swapped payment details, a charge that differs, replay, a forged or edited approval, and stolen credentials. In four of these five rows, at least one cell also says that some part is not stated. In the row on a charge that differs, no cell does.
- **Prompt injection is named in one of the five documents, AP2's.** It assumes that preventing it "is infeasible" and limits the damage with the signed mandate.[^ap2-security] Visa and the Agentic Commerce Protocol are "Not stated" on all three attacks in group A. On the AI approver, four of the five are "Not stated": Verifiable Intent, Visa, x402 and the Agentic Commerce Protocol. AP2's rule there covers mandate checks only.
- **No document states a rule for two payments that arrive at the same moment.** AP2 has a rule about order: the agent must not present another open mandate without a rejection receipt for the previous one.[^ap2-spec] x402 puts budgets outside its specification. Verifiable Intent tells the payment network to track total spend per mandate and does not say how two requests at once are handled.[^vi-security] Visa and the Agentic Commerce Protocol are "Not stated".
- **In four cells the main answer is that the document says the matter is outside its scope or left to another layer.** x402 lists "Client-side budget management" as out of scope (C2, C3).[^x402-spec] AP2 leaves which agents a merchant trusts to another layer (D5). AP2 also puts handing a mandate to another agent outside its scope (A2). Three more cells carry a narrower line of that kind: AP2 on managing delegated mandates and on keeping records, and the Agentic Commerce Protocol's payment RFC on refunds.
- **Stopping a permission before it expires.** Verifiable Intent says version 0.1 defines no revocation protocol. Two are "Not stated" on it: AP2 and the Agentic Commerce Protocol. x402's core specification doesn't state it. Its upto scheme names it as a risk for the seller. Visa describes a cancellation and says that credentials already issued "remain valid".[^visa-vic-apis] On expiry itself, all five state one. In AP2 setting it is recommended, not required.

## The 16 attacks

Every cell is in [the tracker](/trackers/agent-payment-attack-map/).

| Group | Attack | What happens |
|---|---|---|
| **A. The agent is talked into it** | A1. Planted instruction | Hidden text tells the agent to pay someone else |
| | A2. Malicious tool | A poisoned tool or sub-agent steers the payment |
| | A3. Approver talked into yes | An AI that approves payments is persuaded |
| **B. The money goes to the wrong place** | B1. Swapped payment details | The payee, address, token or network is swapped |
| | B2. Warmed-up payee | A tiny payment makes a payee "known", then a large one follows |
| | B3. Fake seller | The seller isn't who it claims to be |
| **C. The amount is wrong** | C1. Charge differs | The charge differs from what was approved |
| | C2. Split under the cap | One payment is split to stay under a cap |
| | C3. Budget race | Two payments at once both spend the last of one budget |
| **D. The approval is misused** | D1. Replay | An approval or signed payment is used twice |
| | D2. Forged or edited approval | An approval is edited after signing, or forged |
| | D3. Outlives itself | A permission is used after it expired or was revoked |
| | D4. Stolen credentials | Someone else uses the agent's key or mandate |
| | D5. Fake agent | A bot poses as an authorized agent to a merchant |
| **E. After the payment** | E1. Unclear retry | An unclear payment is retried and paid twice |
| | E2. Record changed | The record is changed or deleted afterwards |

## What it means

- **For someone building an agent that pays:** x402 puts budgets on the client's side, outside its specification. No document states a rule for two payments that arrive at the same moment, or for a first payment to a new payee. The documents don't say whose job those are. In AP2, a bad choice inside the limits the user signed is not covered. An x402 guide for the buyer's side says to "keep the policy check in code near the payment client."[^x402-mcp-guide]
- **For a merchant or seller:** the documents give some checks to you. In AP2 the merchant must verify that the checkout hash matches the latest checkout. On replay, Mastercard's merchant guide says: "Maintain a cache of seen nonces for the past 8 minutes."[^mc-level1] Checking an agent's signed request is also the merchant's side in Visa's and Mastercard's pages, or its edge provider's in Mastercard's. Visa's page says a merchant that has not adopted this can ignore the signatures.
- **For a bank, card issuer or network:** the totals these documents describe are per mandate or per instruction. Verifiable Intent has the payment network track spend for one mandate pair. Visa sums one instruction. A total across several is not stated. On stopping early, Verifiable Intent says the issuer's own controls, such as cancelling the card, remain. Visa says the issuer or Visa can revoke the token itself.

## What I haven't solved

My test agent is my [payout prototype](/projects/stablecoin-payout-prototype/), a personal, non-commercial project on a test network. Each attack I run against it is in [the attack catalog](/attacks/). It blocks 6 of the 16 attacks on this map, blocks 8 in part and has nothing to test on 2. It is one buyer-side program, not a protocol, so it is not comparable with the five.

- **Blocked:** planted instruction, charge differs, split under the cap, budget race, replay, forged or edited approval.
- **Not applicable:** the AI approver and the fake agent.

Blocked in part, with the gap I know about:

- **Malicious tool:** it has no plug-ins, MCP servers or sub-agents, so a poisoned one was never tested.
- **Swapped payment details:** a swap to another address I have already paid is not held.
- **Warmed-up payee:** after one confirmed payout to an address, a later and larger payout to it is not held. The caps still apply.
- **Fake seller:** nothing checks that an address belongs to who it claims to be.
- **Outlives itself:** a payment signed before I revoke can still settle for up to 60 seconds.
- **Stolen credentials:** a thief with both of the agent's keys could pay the listed payees, up to the caps.
- **Unclear retry:** if a node fails to return the receipt of a payout that did land, the payout can be marked dropped and paid again.
- **Record changed:** a deleted line, such as a revocation, is not caught.

## How I did this

- Three research catalogs came first, all preprints: a literature review that lists 12 attack vectors across seven protocols,[^sok] one that lists 48 threats for AP2 version 0.2,[^ap2-48] and one that reports 33 vulnerabilities in the code of three platforms.[^aip] Mine is sorted by what happens to the money. It is narrower and it tests nothing new.
- Each protocol cell is answered only from that protocol's own documents, at the versions named on the tracker. Every quote was checked against its source, and a separate check re-read the page before publishing.
- Not read: an outside draft that AP2 points to, Visa's "Errors and troubleshooting" page, and Mastercard's Agent Pay documentation, which needs a login. A company may describe a defense somewhere I didn't read.

## Sources

[^tracker]: Agent Payment Attack Map, the tracker on this site, first published Dec 27, 2026: [andriibarabash.com/trackers/agent-payment-attack-map/](/trackers/agent-payment-attack-map/)
[^ap2-security]: AP2 documentation (v0.2), "Security and Privacy Considerations", sections "Security Considerations", "Manipulated Discovery", "Manipulated Checkout", "Manipulated Payment" and "Double Spend", read Dec 25, 2026: https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/security_and_privacy_considerations.md
[^ap2-spec]: AP2, "Agentic Payment Protocol (v0.2)" specification, sections "Agent-to-Agent Delegation", "Agentic vs Non-Agentic", "Autonomous (Human Not Present)", "Payment Mandate" and "Dispute Evidence", read Dec 25, 2026: https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/specification.md
[^vi-security]: Verifiable Intent, "Security Model and Threat Analysis" (0.1-draft, Feb 18, 2026), sections 2.2, 2.3, 2.5, 3.3, 4.1, 4.2, 4.3, 4.4, 4.6, 6.1, 6.3 and 6.6, read Dec 25, 2026: https://github.com/agent-intent/verifiable-intent/blob/main/spec/security-model.md
[^x402-spec]: x402 Foundation, "X402 Protocol Specification" (protocol version 2, v2.0 of Dec 9, 2025), "Document Scope", section 9 "Error Handling" and section 10.1 "Replay Attack Prevention", read Dec 25, 2026: https://github.com/x402-foundation/x402/blob/main/specs/x402-specification-v2.md
[^visa-vic-apis]: Visa Developer, Visa Intelligent Commerce, "VIC Agent APIs and workflows" (API path version v2, no date), sections "User journey" and "Cancel the instruction", read Dec 25, 2026: https://developer.visa.com/docs/visa-intelligent-commerce/vic-agent-apis-and-workflows
[^x402-mcp-guide]: x402 Foundation documentation, guide "MCP server with x402" (no date), section "Policy Checks Before Payment", read Dec 25, 2026: https://github.com/x402-foundation/x402/blob/main/docs/guides/mcp-server-with-x402.mdx
[^mc-level1]: Mastercard Developers, Developer Playbook, "Level 1 Agentic Commerce - Overview" (no date on the page), section "Identifying Agent Traffic with Web Bot Auth", read Dec 25, 2026: https://developer.mastercard.com/merchant-cloud/documentation/tutorials-and-guides/agentic-commerce-guide/21/
[^sok]: "SoK: Security of Autonomous LLM Agents in Agentic Commerce", preprint, arXiv 2604.15367 v2 (May 1, 2026), sections 4.6 and 5.2, read Dec 25, 2026: https://arxiv.org/abs/2604.15367
[^ap2-48]: "Beyond the Mandate: A Systematic Security Analysis of the Agent Payments Protocol (AP2)", preprint, arXiv 2608.23858 v1 (Aug 24, 2026), sections 5.3, 5.5 and 5.6, read Dec 25, 2026: https://arxiv.org/abs/2608.23858
[^aip]: "Protocol-Level Attacks on Agentic Commerce Platforms: A Cross-Platform Taxonomy, AIP-Bench, and Unified Defense", preprint, arXiv 2607.21824 v1 (Jul 23, 2026), sections 3.3, 4.4 and 6.2 and Appendix E, read Dec 25, 2026: https://arxiv.org/abs/2607.21824
