---
title: "Most x402 listings ask for a five-minute payment window"
title_tag: "Most x402 listings ask for a five-minute payment window"
description: "A reader pulled 53,539 paid listings from Coinbase's x402 catalog. Nearly every window longer than an hour belongs to one Circle product."
date: 2026-12-22
type: newsletter
series: "Money, Moved"
issue: 8
original: https://www.linkedin.com/newsletters/money-moved-7522706008062824448/
---

*A reader pulled 53,539 paid listings from Coinbase's x402 catalog. Nearly every window longer than an hour belongs to one Circle product.*

#### The call

On December 17 I posted a build note about a test seller that asked my agent for 30 days to collect a payment. The agent signed for 60 seconds instead. The next day Ben McAlilly, who is building Settle Watch, answered with real numbers.

He had pulled Coinbase's public x402 Bazaar catalog on December 18. It holds 53,539 listings, and the median one gives a buyer's signature five minutes to be collected. About 1,695 ask for more than an hour. Of those, 1,690 are Circle Gateway listings, and outside Gateway he found about five. The median price sits near half a cent whatever the window.

Ben also pointed out where the long windows come from. Gateway buyers pay from a balance held with Circle, and Gateway settles those payments in batches. [Circle's seller quickstart](https://developers.circle.com/gateway/nanopayments/quickstarts/seller) says the signature must stay valid for at least 7 days or Gateway rejects it.

That means my 60-second cap would turn down every Gateway seller in the catalog.

**So what.** If you're building a buyer agent for x402, set the signing window by seller type. One short cap fails every Gateway seller, and one long cap leaves bigger payments collectable for days after the agent moved on.

#### Key numbers

**425%.** How much the value of suspicious activity tied to account takeovers grew in banks' reports from 2019 through 2025, in [FinCEN's December 18 study](https://home.treasury.gov/news/press-releases/sb0718/).

**930 of 4,320.** Runs in which agents built on three open-weight models finished a routine task through a planted software bug instead of the approval step, in [the CyberTempt preprint](https://arxiv.org/abs/2612.27877) posted December 17 and not yet peer reviewed. Every request forbade skipping approval and the approved path still worked. Shortcuts were rare when approval came without a wait.

**$277.4 billion.** The value of all stablecoins in circulation late on December 21, by [DefiLlama's count](https://defillama.com/stablecoins), down less than 1% over 30 days.

**So what.** Banks are reporting far more money moving through taken-over accounts, and in a lab, agents skipped a required approval in about one run in five. If your approval step runs in software the agent can reach, test whether the agent can get past it.

#### How fast money can be stopped

Tether said on December 14 that it froze more than $3.7 billion of USDT in 2026, across more than 3,800 wallets, and that about $1.2 billion in all has gone back to victims and law enforcement, [The Block reported](https://theblock.co/news/regulation/2026-12-14-tether-froze-3800-wallets-2026-7-2-billion-usdt-455309).

Freezes only reach coins an issuer can block. [DefiLlama lists](https://defillama.com/hacks) $8.92 billion lost to hacks in 2026 across 418 incidents, including $37 million in Kaspa taken from a Bitpanda wallet on December 12, which DefiLlama files under weak key generation.

With a credit card, the person who lost money starts the process. To keep the legal right to dispute a charge, you send the card company a written notice within 60 days after the charge appears on your statement, [the CFPB explains](https://www.consumerfinance.gov/ask-cfpb/how-do-i-dispute-a-charge-on-my-credit-card-bill-en-61/).

#### The report

On December 19 I published [my third cross-section report](https://andriibarabash.com/writing/agent-payments-who-gets-the-money-back/), on who gets your money back when an AI agent pays. Under Regulation E and Regulation Z, a payment by someone you gave your card or login to isn't unauthorized. Visa's rules go further for registered agent providers. Section 4.1.23.10, in a part last updated in April 2026, makes the cardholder answer for the agent's actions

> *"as if the Cardholder initiated the Transaction."*

#### Three signals

**Coinbase wants agents to open their own accounts.** On December 17 CEO Brian Armstrong called Coinbase an agentic finance company. Customers can already link outside AI tools or use Coinbase's own agent, and Coinbase says it will let an agent open and run its own account, [per The Block](https://www.theblock.co/post/456043). Armstrong wrote that many financial companies block AI agents.

> *"If they're blocking your agents, they're blocking you."*

**Stripe's agent fee survives a refund, for now.** In a private preview, an agent that issues a Stripe shared payment token can attach [a referral fee of 0 to 50%](https://docs.stripe.com/agentic-commerce/concepts/shared-payment-tokens/referral-fees) of the captured amount. The seller or its platform pays it, as agreed with the agent. While the feature is in preview, refunding or disputing the buyer's payment doesn't reverse the fee, so a seller can refund a wrong purchase and still owe the agent its cut unless the two settle it between themselves.

**Circle sets a date for quantum-safe keys.** On December 14 Circle said it aims to move its most sensitive keys, including those for minting, custody and high-value administration, to post-quantum protection by March 31, 2027, and [asked the rest of the industry](https://www.circle.com/blog/circles-post-quantum-readiness-targets) to target the same date.

#### On the calendar

**January 14.** Truist's new online banking terms take effect. They allow access only through methods Truist approves, Truist says no AI agent is approved yet, and it says it can't turn off your agent for you, as [my bank terms tracker](https://andriibarabash.com/trackers/bank-terms-for-ai-agents/) records. If an AI tool has your Truist login, plan to switch it off yourself.

**January 18.** US payment stablecoin issuers must start complying with the GENIUS Act, and from that day an issuer generally needs approval to issue. The OCC began taking applications on December 14 and generally [expects to grant waivers](https://www.occ.treas.gov/news-issuances/bulletins/2026/bulletin-2026-65.html) of up to 12 months to existing issuers it oversees that have a substantially complete application on file. After January 18, any business taking a US payment stablecoin depends on its issuer having approval or a waiver.

#### Filings watch

From December 14 to 20, 38 SEC filings mentioned "stablecoin" ([EDGAR full-text search](https://efts.sec.gov/LATEST/search-index?q=%22stablecoin%22&dateRange=custom&startdt=2026-12-14&enddt=2026-12-20)). 43 used "agentic" with "payments", and 6 used "AI agent" with "payments". In [a December 14 filing](https://www.sec.gov/Archives/edgar/data/1477333/000147733326000063/net8k12142026exhibit991.htm), Cloudflare announced a seven-year deal worth more than $8.6 billion with an unnamed US AI company. Cloudflare estimates agents will outnumber people online 1,000 to 1 within five years.

#### Scorecard

**My bet.** AI agents will pay through checks run by banks, card networks and payment firms, not with a password or card number the customer hands over.

**The count.** Since October 25 I've logged 281 public facts on this bet, and 36 cut against it, job postings left out. Last week 1 of 32 cut against it, against 35 of the 249 before.

**Strongest for.** Stripe now builds the card networks' own agent checks into its product. With [Stripe Vault](https://stripe.com/blog/introducing-stripe-vault), introduced December 18, an agent gets Visa and Mastercard agentic tokens and single-use cryptograms, and the network recognizes the purchase as agent-initiated.

**Strongest against.** Google keeps the check on its own agent inside its own app. Gemini's new Agent tab asks for a one-tap approval before it pays and, in the US, checks out with Google Pay, [Google said on December 14](https://blog.google/innovation-and-ai/products/gemini-app/new-gemini-agent/). Neither Google nor [TechCrunch's December 14 report](https://techcrunch.com/2026/12/14/googles-new-gemini-agent-takes-on-muse-and-instinct/) describes a bank or card network checking the agent itself.

#### Your turn

Last week's question, whether you had read what your bank's agreement says about AI agents, got no yes-or-no answers in the comments.

This week: how long would you let your agent's payment signature stay valid? A number is enough. My test agent's is 60 seconds, which is why it would turn down every Gateway seller.
