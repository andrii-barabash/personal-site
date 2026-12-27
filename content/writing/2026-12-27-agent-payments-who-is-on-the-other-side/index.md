---
title: "Agent payments in December 2026: who is on the other side"
title_tag: "Agent payments in December 2026: who is on the other side"
description: "Eighteen ways AI agents, sellers and people prove who they are when an agent pays. Two rows quote a tie between an identity and a payout address."
date: 2026-12-27
type: report
---

*A cross-section of 18 identity mechanisms in AI agent payments, read for one question: when an agent pays, how does each side prove who it is, and is that identity tied to where the money goes? Every cell and source is on the [agent payment identity tracker](/trackers/agent-payment-identity/). The documents were read on December 26, 2026. "Not stated" means the documents I read are silent after a search for the terms of the question. It never means that a system is unsafe, and a company may describe the matter somewhere I did not read. There are no ratings and no rankings. This report describes what the sources say. It isn't legal or security advice.*

## What this shows

- **Two of the 18 rows quote a tie between an identity and a payout address, and two more quote a partial one.** One is a draft by Ben McAlilly, who also runs Settle Watch. In it a seller publishes its payout address in its own DNS.[^payout-draft] The other is the ERC-8004 registry, which has a field for an agent's payment address. Its text says the protocol does not deal with payments.[^erc8004] The partial ties are x402's signed offer[^x402-offer] and a network check in a Mastercard playbook, in a section the page calls "directional and subject to change".[^mc-l2]
- **In the other 14 rows no cell quotes such a tie.** In 8 of them the seller is named by a payee field, a merchant name or an identifier, and no cell quotes a payout address or account that the paying side checks. 4 describe the payer's side. One of the 4, Cloudflare's Pay Per Crawl, also ties a site owner's payout account to its Cloudflare account and not to an agent. 2 quote neither. For card payments, Visa's specification page says merchants accept cards "through their acquirer relationship".[^tap-spec] How an acquirer sets up a merchant's settlement account is outside the documents read here.
- **8 of the 18 rows quote a key alone, and 10 quote more than a key.** I started with a guess: most systems prove that a key signed, fewer say who is behind it, and very few tie an identity to where the money goes. The cells support the last part. They do not support the first two parts as I worded them. Of the 10, 5 quote an approval, a certification, onboarding or validation of an agent's provider or of a merchant. The other 5 say that the person behind the agent was checked, or in one row the person or organization that the agent acts for.
- **A third party or a program vouches in 11 rows, and for 7 the documents read do not say what was checked or how.** In the other 4 the cell names the kind of check: Know Your Customer and Know Your Business, the issuer's identity check, 3D Secure, or a World ID proof.
- **Two documents state that they define no revocation protocol.** The IETF draft under Web Bot Auth says "This document defines no revocation."[^wba-01] Verifiable Intent says its version 0.1 defines no revocation protocol for credentials.[^vi-security] Both then describe removing a key. Three cells quote how long a verifier may keep a stored copy of a key or record: about 5 minutes in Visa's Trusted Agent Protocol, and no more than 24 hours in the DNS draft and, as a recommendation, in Verifiable Intent.
- **In 7 rows the cell quotes a check that is required. In 5 the side that checks may choose whether to.** In 5 more, the cell says "Not stated" for how the other side checks or whether it must, or it names a check without describing it. The last row, B5, is in none of these groups, because its page is not consistent.

## The 18 rows

| Group | Row | What is proven |
|---|---|---|
| **A. Agent to seller** | A1. Visa Trusted Agent Protocol | A request signed with a key that Visa lists under an agent name |
| | A2. Mastercard Agent Pay with Web Bot Auth | A request signed with a key in a payment network's directory of certified agents |
| | A3. Cloudflare Web Bot Auth and the IETF draft | A request signed with a key published at a web address |
| | A4. x402 sign-in-with-x | Control of a wallet key at the time of signing |
| | A5. x402 http-message-signatures | A key in the agent's own directory, registered with a network for billing |
| **B. Seller to agent** | B1. x402 offer and receipt | A specific key signed the offer or the receipt |
| | B2. Payout address in DNS (a draft) | Whoever controls the domain's DNS listed the address |
| | B3. AP2 merchant signature | The checkout was signed with the merchant's key |
| | B4. Visa merchant endpoint registration | A merchant address and an encryption key registered with Visa |
| | B5. Merchant validation in Mastercard's playbook (in development) | A registration that the page says a network validates. How is "Not stated" |
| | B6. x402 server-signed responses | A response signed with a key the server publishes |
| **C. A registry or third party vouches** | C1. ERC-8004 identity registry | The holder of a key registered the entry |
| | C2. Verifiable Intent | An issuer signed a credential that names the user's key |
| | C3. Skyfire KYAPay | An issuer says it verified the agent and who it acts for |
| **D. The person behind** | D1. Visa payment passkeys | The person passed the card issuer's identity check |
| | D2. AP2 user credential | A key signed the mandate after a trusted screen showed it |
| | D3. Agentic Commerce Protocol delegate authentication | The result of the cardholder's 3D Secure authentication |
| | D4. World AgentKit and AgentBook | The agent's wallet was registered with a World ID proof |

## What it means

- **For someone building an agent that pays:** in x402's offer-and-receipt extension a signature shows which key signed. Whether that key may sign for the service is a second check.[^x402-offer] Of a missing DNS record the draft says "Absence proves nothing."[^payout-draft]
- **For a merchant or seller:** a seller chooses whether to publish the DNS record, and a client chooses whether to look it up.[^payout-pr] In AP2 the merchant must provide a signed checkout.[^ap2-spec] Who verifies that signature, and against which key, is "Not stated". In Visa's merchant registry the registered key encrypts payment data, and a merchant signing key is not described on the page.[^tap-dir]
- **For a bank, card issuer or network:** in Verifiable Intent the issuer is responsible for verifying the user's identity, and how it does so is "Not stated".[^vi-readme] In Visa Intelligent Commerce an instruction can be cancelled, and the cancellation does not reach credentials that were already issued.[^vic-apis] The token under an instruction can be revoked by the issuer or by Visa's token service, and the page says the revocation "carries no callback or notification".[^vic-concepts]

## What I haven't solved

My test agent is my [stablecoin payout prototype](/projects/stablecoin-payout-prototype/), a personal, non-commercial project on a test network. Before an agent payment is signed, it checks the address in the payment request against the payout address the seller publishes in DNS. It implements part of the draft in row B2. It was built and unit-tested on Dec 26, 2026, with four new attack tests, and run on the test network on Dec 27, 2026, after this report was first published: three 1-cent payments to my own test API, on a name I control. A record listing the seller's address was paid and recorded as a match, a record changed to another address was refused before anything was signed, and a deleted record was paid and recorded as not published. For up to about three minutes after each change, lookups returned the old record and the new one in turn. The attacks I have published against it are in [the attack catalog](/attacks/), with [this run](/attacks/#swapped-payout-address) among them. The other new tests are not there yet. The [Agent Payment Attack Map](/trackers/agent-payment-attack-map/) sets 16 attacks on agent payments next to what five protocols' own documents say.

Still open:

- **DNS answers are not authenticated.**
- **A match is the domain owner's word.** The check does not verify the wallet's signature on a record.
- **Few sellers publish a record, so for most of them the check has nothing to compare.** When a domain publishes none, the check records "not published" and the payment goes on. On Dec 26, 2026 Settle Watch's proofs page said "49 of 4,554 sellers (1.1%) publish a payout proof", with "20 in DNS".[^settlewatch-proofs] The rest are not DNS records: the draft also accepts a file on the seller's own site, as a weaker level.[^payout-draft] My check reads DNS only. These are Settle Watch's own numbers, by its own method. They count hosts, which are sites and not companies, and they are not a measure of all x402 sellers. My own test payments go to a local test API, which has no domain to look up.

## How I did this

- Earlier work came first: a study and an audit of the ERC-8004 registries,[^xiong][^chen] two security analyses of protocols,[^louck][^aviv] and two measurements of agent traffic.[^datadome][^arkose] Mine asks the same six questions of every row. It measures nothing and tests no system.
- Each cell is answered only from that system's own documents. Every quote from a web page was read on the live page on Dec 26, 2026. An independent check re-read the second draft of the page against the sources. Changes made after it, including row B6, were checked by script and then by a peer review.
- The DNS draft is one author's, and its reference verifier, its monitor and its counts come from the same author. It lists four checkers built by other teams, which I did not read or test.
- Not read: Mastercard's Agent Pay documentation, which needs a login, and the American Express specifications. The tracker lists the rest.

## Sources

[^payout-draft]: Ben McAlilly, "x402 Payout Proofs (draft)" (status "draft for discussion", version `x402payto1`, repository version of Dec 25, 2026), header and sections 1, 6, 6.1, 7, 8 and 9.1, local copy read Dec 26, 2026: https://github.com/benmcalillycreative/x402-trust-board/blob/main/docs/payout-proof-spec.md
[^erc8004]: ERC-8004, "Trustless Agents" (status Draft, created Aug 13, 2025, file last changed Jan 25, 2026), sections "Motivation", "Identity Registry", "Endpoint Domain Verification (Optional)", "On-chain metadata", "Registration" and "Security Considerations", local copy read Dec 26, 2026: https://github.com/ethereum/ERCs/blob/master/ERCS/erc-8004.md
[^x402-offer]: x402 Foundation, "Offer and Receipt Extension" (optional, version 0.6, Feb 4, 2026), sections 2, 4.1 and 4.5.1 "Signer Authorization", local copy read Dec 26, 2026: https://github.com/x402-foundation/x402/blob/main/specs/extensions/extension-offer-and-receipt.md
[^mc-l2]: Mastercard Developers, "Level 2 Agentic Commerce - Optimization and Best Practices", a page of the same playbook (no version or date on the page), section "Merchant Registration and Validation", read live Dec 26, 2026: https://developer.mastercard.com/merchant-cloud/documentation/tutorials-and-guides/agentic-commerce-guide/22/
[^tap-spec]: Visa Developer, Trusted Agent Protocol, "Merchant specifications" (no version or date on the page; footer 2026), sections "Participants", "Public Keys Retrieval Service", "Browsing IOU (browsingIOU)" and "Payment Object (payload)" among others, read live Dec 26, 2026: https://developer.visa.com/docs/trusted-agent-protocol/merchant-specifications
[^wba-01]: IETF Web Bot Auth working group, draft-ietf-webbotauth-httpsig-protocol-01 (29 October 2026, expires 2 May 2027), sections 4.1, 4.4, 4.6, 5.2, 5.2.1 and 6.3 "Key Compromise Response", read live Dec 26, 2026: https://datatracker.ietf.org/doc/draft-ietf-webbotauth-httpsig-protocol/
[^vi-security]: Verifiable Intent, "Security Model and Threat Analysis" (0.1-draft, Feb 18, 2026), sections 2.1, 2.4, 2.5, 3.1 and 6.1, local copy read Dec 26, 2026: https://github.com/agent-intent/verifiable-intent/blob/main/spec/security-model.md
[^payout-pr]: x402 pull request 4524, file "specs/extensions/payout-proof.md" (branch version of Dec 17, 2026; not in the main branch on Dec 23, 2026), opening lines, local copy of the branch read Dec 26, 2026. The pull request page itself was not read: https://github.com/x402-foundation/x402/pull/4524
[^ap2-spec]: AP2, "Agentic Payment Protocol (v0.2)" specification, sections "Checkout Mandate", "Autonomous (Human Not Present)" and "Checkout Object", local copy read Dec 26, 2026: https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/specification.md
[^tap-dir]: Visa Developer, "Agentic Directory: Merchant endpoint registration" (no version or date on the page; footer 2026), read live Dec 26, 2026: https://developer.visa.com/docs/trusted-agent-protocol/merchant-endpoint-registration
[^vi-readme]: Verifiable Intent, specification overview (0.1-draft, Feb 18, 2026), sections 2 "Terminology" and 9.2 "Agent Attestation", local copy read Dec 26, 2026: https://github.com/agent-intent/verifiable-intent/blob/main/spec/README.md
[^vic-apis]: Visa Developer, Visa Intelligent Commerce, "VIC Agent APIs and workflows" (no version or date on the page; footer 2026), read live Dec 26, 2026: https://developer.visa.com/docs/visa-intelligent-commerce/vic-agent-apis-and-workflows
[^vic-concepts]: Visa Developer, Visa Intelligent Commerce, "Concepts" (no version or date on the page; footer 2026), read live Dec 26, 2026: https://developer.visa.com/docs/visa-intelligent-commerce/concepts
[^settlewatch-proofs]: Settle Watch, "Payout proofs" (no date on the page), read live Dec 26, 2026: https://settlewatch.com/proofs
[^xiong]: X. Xiong and 5 other authors, "Can Trustless Agents Be Trusted? An Empirical Study of the ERC-8004 Decentralized AI Agent Ecosystem", arXiv 2606.26028, version 3 (18 Oct 2026), abstract, read live Dec 26, 2026: https://arxiv.org/abs/2606.26028
[^chen]: C. Chen and 5 other authors, "Broken Promises: Agent Abuse in the ERC-8004 Ecosystem", arXiv 2612.34920, version 2 (22 Dec 2026), abstract, section III-B and Table II, read live Dec 26, 2026: https://arxiv.org/abs/2612.34920
[^louck]: Louck, "Protocol-Level Attacks on Agentic Commerce Platforms: A Cross-Platform Taxonomy, AIP-Bench, and Unified Defense", arXiv 2607.21824, version 1 (23 Jul 2026), Table 1 and section 10, read live Dec 26, 2026: https://arxiv.org/abs/2607.21824
[^aviv]: Aviv and others, "Beyond the Mandate: A Systematic Security Analysis of the Agent Payments Protocol (AP2)", arXiv 2608.23858, version 1 (24 Aug 2026), read live Dec 26, 2026: https://arxiv.org/abs/2608.23858
[^datadome]: DataDome, "The AI Agent Identity Crisis" (last update 26 Feb, 2026), read live Dec 26, 2026: https://datadome.co/threat-research/ai-agent-identity-crisis/
[^arkose]: Arkose Labs, "The State of Agentic AI Trust Report, Q3 2026", key finding 1, read live Dec 26, 2026: https://www.arkoselabs.com/agentic-ai-trust-report-q3-2026
