---
title: "Agent payments in December 2026: who gets your money back"
title_tag: "Agent payments in December 2026: who gets your money back"
description: "When an AI agent pays wrong, who refunds you? US law, Visa's agent rule, seven bank agreements, agent wallets, stablecoin rails and Brazil's Pix, compared."
date: 2026-12-19
type: report
---

*A cross-section of the rules that decide who gets your money back when an AI agent you set up pays wrong: two US regulations, three card networks, five agent wallets, seven stablecoin designs, seven US bank agreements and, for contrast, Brazil's Pix. Every cell comes from the rule, terms, documentation or specification itself, read between December 11 and 19, 2026; each source note gives its date. This report describes what the sources say. It isn't legal advice.*

*Correction, December 26, 2026: This report says that no agent wallet promises a refund for an agent's mistake, and that American Express is the only company that promises to cover agent errors. PayPal's UK help page on Meta's Muse, which this report didn't use, says PayPal "may cover you if an eligible item doesn’t arrive or is significantly different from what you purchased because of Muse’s material error or omission".[^paypal-muse-help] It covers eligible purchases only, with time limits and other terms. The page shows no date, so I can't tell whether it said this on December 19. This note doesn't change the text below. The current PayPal rows are in my [spending limits tracker](/trackers/agent-spending-limits/).*

## What this shows

- **Authority decides, not intent.** Under Regulation E and Regulation Z, a payment by someone you gave your card or login to isn't unauthorized. Visa's rules, last updated in April 2026, go further: the cardholder is responsible for a registered agent's actions "as if the Cardholder initiated the Transaction".
- **Seven of the 11 biggest US banks' agreements put an agent's actions on you**, two of them from January, each subject to the law. Regulation E's protection comes back once you tell the bank the agent's authority has ended.
- **Credit cards keep one door open:** a billing error for goods not delivered as agreed, claimed within 60 days of the statement. No regulator or court has applied it to an agent's wrong pick.
- **No agent wallet promises a refund for an agent's mistake.** Each one sends a wrong item back to the merchant. American Express is the only company that promises to cover agent errors, for registered agents, and its page says that comes in the future.
- **Stablecoin payments have no dispute right.** Money comes back only if the seller refunds it, or if it sat in an escrow that lets you take back what the seller hasn't collected yet.
- **Nubank's assistant can't pay without your password**, and Brazil's Pix refund mechanism excludes commercial disputes, so a wrong store payment goes back to the store.

## Who gets your money back, case by case

What decides the outcome is how the agent paid and whether you set it up. A credit card keeps the most routes open; a stablecoin keeps none that you control.

| What went wrong | Credit card | Debit card or bank login | Stablecoin (USDC, x402) | Pix through Nubank's assistant |
|---|---|---|---|---|
| **The agent you set up bought the wrong thing**[^regz-13][^rege-2][^amex][^x402-faq][^bcb] | Return to the merchant. A billing-error claim if the item wasn't delivered as agreed, within 60 days of the statement. Amex plans to cover registered agents' errors | Return to the merchant. Not unauthorized under Regulation E, since you gave the agent access. Bank agreements say it's yours | Only if the seller refunds | Return to the store. The Pix refund mechanism excludes commercial disputes |
| **The agent spent beyond what you told it**[^visa][^regz-12][^rege-2][^nubank] | Visa's rules make a registered agent's actions yours. Regulation Z asks only whether it had authority, which you gave | You're fully liable until you tell the bank its authority has ended, per Regulation E's official comment | Nothing after the signature; only checks before it | Not possible without you: each payment needs your password in the app |
| **Someone hijacked the agent or tricked you out of your login**[^regz-12][^rege-2][^rege-6][^usdc][^bcb] | Likely unauthorized use, since the thief had no authority: your loss is capped at $50 | Unauthorized under Regulation E if the access was obtained by fraud. Report within 60 days of the statement | Lost, unless the issuer freezes it in time; a freeze doesn't return it | The Pix refund mechanism covers suspected fraud within 80 days, if money is still in the receiving account |
| **The agent paid the wrong party: the address in the request was swapped**[^regz-13][^rege-2][^cfpb-faq][^usdc][^bcb] | A billing-error claim: you got nothing that was delivered as agreed. Claim within 60 days of the statement | Not unauthorized under Regulation E: your own agent, with the access you gave it, sent the money. The CFPB treats a transfer as unauthorized when a scammer tricks you out of your login, not when your own access pays the wrong account | Lost. The seller can't refund money that never reached it, so the only protection is a check before signing that the address is really the seller's | The Pix refund mechanism covers suspected fraud within 80 days, if money is still in the receiving account |
| **You want a refund after it settled**[^stripe-stable][^x402-authcap] | Merchant refund to the card | Merchant refund to the account | A new transfer from the seller, or an escrow refund before its deadline | The store sends the money back |

The second row is the gap. An agent that does more than you meant is treated as you, on every rail, until you revoke it with the bank. The swapped-address row, suggested by Ben McAlilly, who builds Settle Watch, is the same gap seen from outside: nobody hijacked the agent, so a bank login gives you no Regulation E claim, and on a stablecoin the seller never got the money to refund. He adds the limit of a signed payee list: it covers sellers you already know, but not the first time the agent meets a new one. Then the address has to be checked against something the seller itself published, such as a DNS record on its own domain, before it goes on the list. Few sellers make that possible yet. Of about 4,500 sellers Settle Watch has seen taking agent payments, 15 publish a payout record in their own DNS.[^settlewatch-data] On its public board, which listed about 4,100 services on December 20, 8 sellers have a live payout address that matches their signed proof.[^settlewatch] In its data, a different group of 8 sellers asked to be paid at a new address on every request, so an agent can't learn who it's paying, and in the week to December 20 the code behind 11 sellers' payout wallets changed while the address stayed the same, with no payout record to check the change against.[^settlewatch-data]

## US law: what Regulation E and Regulation Z say when you hand an agent your access

Federal rules protect you from transfers you didn't authorize, and handing an agent your card, login or PIN usually counts as authorizing it.

| Rule | What it protects | What it means for an agent you set up | Deadline |
|---|---|---|---|
| **Regulation E, 12 CFR 1005.2(m)** (bank accounts, debit cards)[^rege-2][^rege-6] | Transfers started by someone "without actual authority" | A transfer by someone you "furnished the access device" to isn't unauthorized unless you've told the bank that person's authority has ended. If they exceed the authority you gave, the official comment says you're "fully liable" until you tell the bank | Report within 60 days of the statement |
| **Regulation E, comment 2(m)-3**[^rege-2] | A transfer by someone who got your access device from you "through fraud or robbery" counts as unauthorized | A hijacked agent, or credentials phished out of you, is the case Regulation E still protects | Same |
| **Regulation Z, 12 CFR 1026.12(b)** (credit cards)[^regz-12] | Use by someone without "actual, implied, or apparent authority"; your loss is capped at the lesser of $50 or what was taken | Giving an agent your card is likely to count as authority, so the cap is unlikely to help when your own agent buys something | Notify the issuer |
| **Regulation Z, 12 CFR 1026.13(a)(3)** (credit cards)[^regz-13] | A billing error for goods "not accepted by the consumer or the consumer's designee", or not delivered as agreed | The route left when your own agent buys: an item not delivered as agreed, or refused. Whether an agent's wrong pick counts is untested | Notice within 60 days of the first statement showing it; resolved within two billing cycles, at most 90 days |

- **Authority is the test, not intent.** Both rules ask whether the one who paid had authority, not whether you wanted that particular purchase. An agent you gave your card or login to has authority under that test.
- **Telling the bank matters.** Under Regulation E, the protection comes back once you tell the bank that the agent's authority has ended. Revoking the agent inside its own app doesn't tell the bank.
- **An agent may not even count as a person.** Regulation E defines a consumer as a natural person, so it's unclear whether an AI agent is "a person other than the consumer" at all. It may instead be treated as a tool you're responsible for, which would close the hijacked-agent route too.[^covington]

Bank terms can't simply override this: Regulation E's official comment says "no agreement between the consumer and an institution may impose greater liability on the consumer" than its limits.[^rege-6] No rule or guidance applies Regulation E or Regulation Z to AI agents by name. New York's financial regulator opened a request for information on consumer agentic AI on December 3, and California's consumer agency is reported to be reviewing whether banks shift agent losses onto customers.[^debevoise]

## Card networks: Visa makes the agent's action yours; Amex plans to cover its mistakes

| Network | What its rules or pages say | What it means for you |
|---|---|---|
| **Visa** (Core Rules and Product and Service Rules, edition of Oct 24, 2026, section 4.1.23, last updated April 2026)[^visa] | Agent payment providers must enroll in Visa Intelligent Commerce and register with Visa. Before acting, a provider must get your consent, verify your identity and get "Cardholder acknowledgement that they are responsible for actions taken by the Agentic Payment Provider" (4.1.23.3). It may use "only the Cardholder-defined criteria" (4.1.23.4), and must keep an order confirmation available to you for at least 120 days, with the merchant's cancellation and refund policies (4.1.23.8). Section 4.1.23.10: "A Cardholder is responsible for any actions taken by an Agentic Payment Provider as part of an Agentic Transaction as if the Cardholder initiated the Transaction." | Under Visa's rules, a registered agent's purchase counts as yours, and a wrong pick is a merchant dispute, not fraud. A purchase outside your criteria breaks the provider's rule but is still yours under 4.1.23.10. Network rules bind banks, merchants and providers, not you, and don't override Regulation E or Regulation Z |
| **Mastercard** (white paper, September 2026)[^mastercard] | Describes dispute tools that "use agentic transaction data, intent evidence, and audit trails". Its Agentic Disputes tool "uses Verifiable Intent's embedded audit trail to show what was asked". It doesn't say who bears the loss | A record of what you asked for may decide your dispute. Who pays is still open |
| **American Express** (Amex Agent Purchase Protection, "In the future")[^amex] | Amex "will protect eligible customers from charges related to AI agent error", for agents registered with Amex and built on its developer kit, on US credit cards Amex issues. You start a return with the merchant first, where possible. It covers the full amount plus reasonable charges, but may not where your intent was subjective, such as "best" or "really nice". It adds to ordinary disputes. Full terms and a list of registered agents are still to come | The only network promising to cover an agent's wrong pick. Until the terms and the list of registered agents are published, it covers nothing |

Visa's rule moves the question from "did you authorize this purchase?" to "did you set up this agent?", which is the test Regulation E and Regulation Z already apply.

## Agent wallets: every one sends a wrong item back to the merchant

| Product | How you approve | Wrong item: who to contact | Who is responsible |
|---|---|---|---|
| **OpenAI ChatGPT Wallet** (Nov 13, 2026)[^openai-wallet] | You review the items, total and card, then approve with Face ID or a fingerprint | The business, which keeps control of returns and customer service. Your card's protections stay for eligible disputes, such as a defective item | Not stated |
| **Google Gemini and Google Pay agentic checkout**[^gemini-shopping][^gpay-agentic] | You review the order and select Pay with GPay. A price-tracking buy waits for you to approve a notification | The merchant: "Contact the merchant where you purchased the goods." Removing an order from My orders doesn't cancel or refund it | Not stated. Neither page covers disputes |
| **Stripe's Link agent wallet**[^link-faq] | You approve a spend request for an amount, not a specific item | The merchant for product or delivery issues. The agent's platform when the agent picked the wrong product. Link for charge problems, and Link reviews the case if the merchant is silent for 48 hours | "You are responsible for all purchases your agent makes" |
| **PayPal** (Agent Ready in the US; Meta's Muse in the UK and Europe, Dec 17, 2026)[^paypal-us][^paypal-muse] | In Muse, a confirmation button for every purchase | US: Purchase Protection "on eligible purchases", and Seller Protection for eligible agent-initiated sales against unauthorized and item-not-received claims. UK: Buyer Protection applies to eligible agent purchases "when the relevant conditions are met" | Not stated |
| **Stripe, for sellers**[^stripe-orders][^stripe-fees] | Not applicable | The seller's existing refund and dispute flow works "without changes" for agent orders | The seller, as with any card sale. Stripe's processing fees from the original charge "aren't returned" on a refund |

Link's spend request approves an amount, so a wrong product within it is still yours. ChatGPT Wallet and Gemini show the items before you approve, which leaves a record of what you agreed to buy.

## Stablecoin rails: no one can force the money back

| Rail | Can the payer reverse it? | How money can come back |
|---|---|---|
| **USDC** (Circle's terms, last updated Oct 15, 2026)[^usdc] | No: "USDC transactions are not reversible", and Circle "does not have the ability to reverse or recall any transaction once initiated" | Circle can block transfers to and from an address under its blocklisting policy. That stops money moving; it doesn't return it to you |
| **x402, `exact` scheme**[^x402-faq] | No: it is "a push payment—irreversible once executed" | Only if the seller sends a new transfer |
| **x402, batch-settlement** (prepaid escrow for many small calls)[^x402-batch] | Only the part the seller hasn't claimed yet | The seller side can refund the unclaimed balance at any time. The payer can start a withdrawal of it alone, which completes after a delay the seller sets, from 15 minutes to 30 days; the seller can still claim during the delay |
| **x402, auth-capture** (a hold, then capture)[^x402-authcap][^x402-authcap-evm][^base-refund] | Only a hold the seller never captured: the payer can reclaim it alone after the capture deadline | The seller can void a hold, or refund captured money up to a refund deadline. Refunds need the seller's consent, not the payer's, and always go back to the payer. On EVM networks it runs on Base's commerce-payments escrow contracts, and the operator may add rules such as arbitration |
| **Coinbase agent tools**[^coinbase] | No: settled x402 payments are irreversible | None stated |
| **Stripe stablecoin payments**[^stripe-stable] | No: dispute support is listed as "No" | The seller can refund, and "the refund goes back as stablecoins in the customer's original wallet" |
| **Circle's Refund Protocol** (research, April 2025)[^refund-blog][^refund-code] | Only while the payment is held in its escrow | An arbiter can refund only to an address the payer named up front. The code "has not been audited", and a flaw that "allows an arbiter to drain other user's payments" is still marked "A fix is in development" at its last commit, on June 18, 2026 |

Escrow gives a payer one thing it can do alone: take back money the seller hasn't collected yet, after a deadline or a delay. Money the seller has collected comes back only if the seller or its operator refunds it, before the refund deadline.

## Banks: seven US agreements put the agent's actions on you

Seven of the 11 biggest US banks' online banking agreements name AI agents, and each makes you answer for what an agent does with your access, with a carve-out for the law.[^tracker]

| Bank | Effective | Who answers for the agent | Where the law comes back in |
|---|---|---|---|
| **JPMorgan Chase**, section 9[^chase] | Oct 27, 2026 | You, even where the agent "exceeds the authority you gave it" | "the fullest extent permitted by law" |
| **U.S. Bank**[^us-bank] | No date given | It may treat the agent's transactions "as authorized by you" | "except as otherwise required by applicable law" |
| **Wells Fargo**, section 15[^wells-fargo] | Nov 24, 2026 | The agent's instructions are "deemed to have been initiated and authorized directly by you, without further verification" | "Unless otherwise provided by law or regulation" |
| **Citi**, section H[^citi] | November 2026 | You, including actions "that exceed the authority granted by you" | "except as otherwise permitted under applicable law" |
| **PNC**, Third-Party AI Agents[^pnc] | Dec 19, 2026 | You, "including unintended activities or activities exceeding the authority you intended to provide" | "To the extent permitted by applicable law" |
| **Bank of America**, section 1.C[^bofa] | Jan 25, 2027 | You, "as if you had made those transactions or taken those actions yourself" | "to the maximum extent permitted by law" |
| **Truist**, section 3(c)[^truist] | Jan 14, 2027 | It may treat the agent's instructions as yours, "including any instructions you later determine to be in error or beyond what you had intended" | It says your rights under the Electronic Fund Transfer Act, Regulation E and the Truth in Lending Act aren't limited |

The carve-out matters because of Regulation E's notice rule: once you tell the bank an agent's authority has ended, its later transfers are unauthorized again. Wells Fargo asks you to keep evidence that you revoked the agent, and PNC says a revocation won't undo an instruction already accepted.[^tracker]

## Outside the US, for contrast: Nubank and Pix

Since December 14, some Nubank customers in Brazil can connect an AI assistant to prepare Pix payments to online stores. "A IA só prepara o pedido" (the AI only prepares the request): each payment waits for your approval in the Nubank app, even within your limit. An unrecognized payment can be disputed in the app "como qualquer transação Pix" (like any Pix transaction).[^nubank]

That dispute route is narrow. Brazil's central bank refund mechanism for Pix, the MED, covers a well-founded suspicion of fraud or an IT failure at a participant in the transaction. It doesn't cover "controvérsias comerciais entre os usuários" (commercial disputes between users), and it isn't a chargeback. The payment must be at most 80 days old; the receiving bank has 7 days to decide and 24 hours to return the money.[^bcb] A wrong store payment you approved in the app is a commercial dispute with the store.

## What it means

The protection people expect from "dispute the charge" mostly doesn't reach an agent's mistakes. It reaches fraud by someone else, and items that never arrived.

- **For someone using an agent:** a credit card, or a wallet that shows the items before you approve, keeps more routes open than a bank login. Keep the approval screen or confirmation. If an agent misbehaves, tell the bank in writing that its authority has ended, not only inside the agent's app.
- **For agent wallets:** approving an amount, as Link does, leaves a wrong product on the user. Approving the items, as ChatGPT Wallet and Gemini do, leaves a record of intent, which is what Mastercard's and Amex's plans rely on.
- **For stablecoin builders:** refunds exist only by design, through an escrow with a deadline, as in x402's auth-capture, or an arbiter, as in Circle's research. Without one, the only protection is the check that runs before the agent signs.

## My own test agent

My [payout prototype](/projects/stablecoin-payout-prototype/) pays in test USDC on a test network, with a cap, and anything over the cap waits for my approval. Once a seller I approved collects a signed payment, nothing in my code can pull it back. What my checks stop, they stop before the signature; the attacks they block are in [the attack catalog](/attacks/).

## How I did this

- Every cell comes from the rule, terms, help page, documentation or specification itself. Each source note gives the date it was read. Where the page served was a saved copy a few days older, the note says so.
- Visa's section 4.1.23 was read in the full rulebook PDF, pages 263 to 268. The x402 schemes were read in the x402 Foundation's repository at its December 18, 2026 commit.
- The bank rows come from my [bank terms tracker](/trackers/bank-terms-for-ai-agents/), where each agreement was read on December 11, 2026, and PNC's version in force from December 19 on December 18.
- PayPal's terms for the one-time cards it gives agents, last updated November 23, 2026, are left out: on December 19 the file at PayPal's address was an empty page.
- "Not stated" means the source is silent. A company may say more somewhere I didn't read.

## Sources

[^rege-2]: CFPB, Regulation E, 12 CFR 1005.2 (definitions), with official comments 2(m)-2 and 2(m)-3, read Dec 19, 2026: https://www.consumerfinance.gov/rules-policy/regulations/1005/2/
[^rege-6]: CFPB, Regulation E, 12 CFR 1005.6 (liability of consumer for unauthorized transfers), with official comments, read Dec 19, 2026: https://www.consumerfinance.gov/rules-policy/regulations/1005/6/
[^cfpb-faq]: CFPB, Electronic Fund Transfers FAQs, "Unauthorized EFTs", questions 1, 5 and 6 (updated June 4 and December 13, 2021), read Dec 20, 2026: https://www.consumerfinance.gov/compliance/compliance-resources/deposit-accounts-resources/electronic-fund-transfers/electronic-fund-transfers-faqs/
[^regz-12]: Regulation Z, 12 CFR 1026.12 (special credit card provisions), Cornell Legal Information Institute, read Dec 19, 2026 (copy of Dec 16): https://www.law.cornell.edu/cfr/text/12/1026.12
[^regz-13]: Regulation Z, 12 CFR 1026.13 (billing error resolution), Cornell Legal Information Institute, read Dec 19, 2026: https://www.law.cornell.edu/cfr/text/12/1026.13
[^covington]: David A. Stein (Covington & Burling), "Adapting Error Resolution to Agentic AI Payments", Robotics, Artificial Intelligence & Law, Vol. 10, No. 1 (January–February 2027), read Dec 19, 2026: https://www.cov.com/-/media/files/corporate/publications/2027/01/adapting-error-resolution-to-agentic-ai-payments.pdf
[^debevoise]: Debevoise & Plimpton, "Consumer AI Agents in Financial Services: Emerging Regulatory Focus and Key Considerations for Financial Institutions" (Dec 16, 2026), read Dec 19, 2026: https://www.debevoise.com/insights/publications/2026/12/consumer-ai-agents-in-financial-services-emerging
[^visa]: Visa Core Rules and Visa Product and Service Rules (edition of Oct 24, 2026), section 4.1.23, "Agentic Platform Requirements", pages 263 to 268, read Dec 19, 2026: https://usa.visa.com/content/dam/VCOM/download/about-visa/visa-rules-public.pdf
[^mastercard]: Mastercard, "Trust for agentic commerce" white paper (September 2026), read Dec 19, 2026: https://www.mastercard.com/content/dam/mccom/shared/news-and-trends/stories/2026/trust-for-agentic-commerce-white-paper/Trust%20for%20agentic%20commerce%20white%20paper.pdf
[^amex]: American Express, "Agentic Commerce Experiences", section "Amex Agent Purchase Protection" and its footnote, read Dec 19, 2026: https://www.americanexpress.com/en-us/company/agentic-commerce/
[^openai-wallet]: OpenAI, "Introducing ChatGPT Wallet" (Nov 13, 2026), read Dec 19, 2026: https://openai.com/index/introducing-chatgpt-wallet/
[^gemini-shopping]: Google, "Get help with your shopping in Gemini Apps", read Dec 19, 2026 (copy of Dec 11): https://support.google.com/gemini/answer/16730149
[^gpay-agentic]: Google Pay Help, "About Agentic checkout with Google Pay", read Dec 19, 2026 (copy of Dec 7): https://support.google.com/googlepay/answer/16421147
[^link-faq]: Link, "Link agent wallet FAQ", read Dec 19, 2026: https://support.link.com/questions/link-agent-wallet-faq
[^paypal-us]: PayPal, "AI Agent Ready", read Dec 19, 2026: https://www.paypal.ai/agent-ready
[^paypal-muse]: PayPal UK, "Shoppers Can Now Pay With PayPal In Muse, from Meta, With No Extra Setup for Merchants" (Dec 17, 2026), read Dec 19, 2026: https://www.paypal.com/uk/brc/article/paypal-in-meta-muse
[^paypal-muse-help]: PayPal UK help, "Meta Muse: PayPal Now Available as a Payment Option", read Dec 26, 2026: https://www.paypal.com/uk/cshelp/article/meta-muse-paypal-now-available-as-a-payment-option-help1421
[^stripe-orders]: Stripe docs, "Handle orders from agents", read Dec 19, 2026: https://docs.stripe.com/agentic-commerce/for-sellers/refunds-and-disputes
[^stripe-fees]: Stripe support, "Understanding fees for refunded payments", read Dec 19, 2026: https://support.stripe.com/questions/understanding-fees-for-refunded-payments
[^usdc]: Circle, "USDC Terms" (last updated Oct 15, 2026), read Dec 19, 2026: https://www.circle.com/legal/usdc-terms
[^x402-faq]: x402 Foundation, FAQ, "How do refunds work?", read Dec 19, 2026 at the repository's Dec 18 commit: https://github.com/x402-foundation/x402/blob/main/docs/faq.md
[^x402-batch]: x402 Foundation, "Scheme: batch-settlement" on EVM, "Refund and withdrawal", read Dec 19, 2026 at the repository's Dec 18 commit: https://github.com/x402-foundation/x402/blob/main/specs/schemes/batch-settlement/scheme_batch_settlement_evm.md
[^x402-authcap]: x402 Foundation, "Scheme: auth-capture", read Dec 19, 2026 at the repository's Dec 18 commit: https://github.com/x402-foundation/x402/blob/main/specs/schemes/auth-capture/scheme_auth_capture.md
[^x402-authcap-evm]: x402 Foundation, "Scheme: auth-capture" on EVM, read Dec 19, 2026 at the repository's Dec 18 commit: https://github.com/x402-foundation/x402/blob/main/specs/schemes/auth-capture/scheme_auth_capture_evm.md
[^base-refund]: Base docs, "Refund a payment", read Dec 19, 2026: https://docs.base.org/build-on-base/accept-payments/refund-a-payment
[^coinbase]: Coinbase, "Coinbase MCP" documentation, read Dec 19, 2026: https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp
[^stripe-stable]: Stripe docs, "Stablecoin payments", read Dec 19, 2026: https://docs.stripe.com/payments/stablecoin-payments
[^refund-blog]: Circle, "Refund Protocol: Non-Custodial Dispute Resolution for Stablecoin Payments" (April 2025), read Dec 13, 2026: https://www.circle.com/blog/refund-protocol-non-custodial-dispute-resolution-for-stablecoin-payments
[^refund-code]: Circle, Refund Protocol code repository, README at its last commit (Jun 18, 2026), read Dec 19, 2026: https://github.com/circlefin/refund-protocol
[^tracker]: Bank terms for AI agents, the tracker on this site, read Dec 19, 2026: [andriibarabash.com/trackers/bank-terms-for-ai-agents/](/trackers/bank-terms-for-ai-agents/)
[^chase]: JPMorgan Chase, Digital Services Agreement (last updated November 2026), section 9, read Dec 11, 2026: https://www.chase.com/content/dam/legal-agreements/library/en/dsa_la/versions/dsa_la.pdf
[^us-bank]: U.S. Bank, Digital Services Agreement, "Use of AI agents and automated tools", read Dec 11, 2026: https://www.usbank.com/caas/digital-services-agreement.html
[^wells-fargo]: Wells Fargo Online Access Agreement (effective Nov 24, 2026), section 15, read Dec 11, 2026: https://www.wellsfargo.com/online-banking/online-access-agreement/
[^citi]: Citi Online User Agreement (updated November 2026), section H, read Dec 11, 2026: https://www.citi.com/tandc/view-printable-version
[^pnc]: PNC, Digital Services Agreement (version effective Dec 19, 2026), "Third-Party AI Agents", read Dec 18, 2026: https://www.pnc.com/content/dam/digital-assets/en/documents/digital_services_agreement_UPDATE.pdf
[^bofa]: Bank of America Online Banking Service Agreement (effective Jan 25, 2027), section 1.C, read Dec 11, 2026: https://www.bankofamerica.com/content/documents/agreement/OBSAUpdateEN.pdf
[^truist]: Truist Online and Mobile Banking Service Agreement (effective Jan 14, 2027), section 3(c), read Dec 11, 2026: https://www.truist.com/content/dam/truist-bank/us/en/documents/agreement/online-and-mobile-banking-service-agreement-1-14-2027.pdf
[^nubank]: Nubank, "Nubank para IAs", read Dec 19, 2026: https://nu-mcp.nubank.com.br/
[^bcb]: Banco Central do Brasil, Pix FAQ for participants, questions on the Mecanismo Especial de Devolução (MED), read Dec 19, 2026: https://www.bcb.gov.br/content/estabilidadefinanceira/pix/FAQ_Participantes.pdf
[^settlewatch]: Settle Watch, public board (crawl of Dec 20, 2026, 10:46 pm Central), read Dec 21, 2026: https://settlewatch.com/
[^settlewatch-data]: Settle Watch data from the board's data files, shared by Ben McAlilly on Dec 20, 2026 (not a public page; the counts move daily); how the board collects and verifies, read Dec 21, 2026: https://settlewatch.com/method.html
