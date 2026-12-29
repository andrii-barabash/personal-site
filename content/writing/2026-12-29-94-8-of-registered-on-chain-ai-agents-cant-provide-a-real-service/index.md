---
title: "94.8% of registered on-chain AI agents can't provide a real service"
title_tag: "94.8% of registered on-chain AI agents can't provide a real service"
description: "A preprint audited 143,013 agents in Ethereum's open agent registry. Hong Kong asked crypto brokers to consider a 24-hour hold on new addresses."
date: 2026-12-29
type: newsletter
series: "Money, Moved"
issue: 9
original: https://www.linkedin.com/newsletters/money-moved-7522706008062824448/
---

*A preprint audited 143,013 agents in Ethereum's open agent registry. Hong Kong asked crypto brokers to consider a 24-hour hold on new addresses, and my test agent already waits for my yes.*

#### The call

On December 21, Chong Chen and five co-authors posted an audit of the agents registered under ERC-8004, a proposed Ethereum standard that lets AI agents publish an on-chain identity and reputation. Their tool checked 143,013 agents on Ethereum, BNB Smart Chain and Base. Of those, 94.80% couldn't provide any meaningful service and 98.77% showed at least one kind of abuse. Only 5.51% of 1,616 recorded sessions with A2A and MCP agents passed all four of the authors' checks. [The paper](https://arxiv.org/abs/2612.34920) is a preprint and hasn't been peer reviewed.

So a listing in that registry tells an agent very little about whether the seller it's about to pay will deliver anything.

The same day, Hong Kong's Securities and Futures Commission told licensed crypto platforms and brokers to put a safeguard on every new or changed withdrawal address and to consider a cooling-off period of at least 24 hours, [Coinspeaker reported](https://www.coinspeaker.com/hong-kong-sfc-crypto-withdrawal-safeguards/). Brokers that can't meet the new standard are told to wind withdrawals down.

My test agent does a small version of that. On December 19 it held a first payout to an address it had never paid at 10:48:19. I typed yes 19 seconds later, and the payment confirmed at 10:49:15. A 1-cent agent payment to the same address doesn't count as having paid it. A small payout that does go through makes the address known, though, so a big payout after it isn't held. I haven't closed that gap. In the [attack map I published on Sunday](https://andriibarabash.com/trackers/agent-payment-attack-map/), that warm-up trick is the only row where none of the five protocols' documents says anything.

A registry listing shouldn't count as a reason to pay. I'd treat every address an agent finds there as new until a person has said yes once.

**So what.** If your agent can pay sellers it finds in an open registry, hold the first payment to any new address for a person's approval, and don't let a tiny payment make an address trusted.

#### Key numbers

**About $86 million.** What attackers withdrew from Coinbase on Christmas morning through a bug in how it processed deposits, by [The Block's count of on-chain data](https://www.theblock.co/news/business/2026-12-26-coinbase-loses-86-million-more-than-last-quarters-operating-income-to-christmas-day-hack-onchain-data-457852): $81.4 million in USDC and $5 million in cbBTC. Coinbase hasn't confirmed that total. Its security chief said the money was corporate cash, customer funds weren't affected, and the bug is patched. The Block says a script, likely automated, withdrew 99% of an account's balance each time a new credit of $380,000 to $400,000 arrived.

**$277.6 billion.** The value of all stablecoins in circulation on December 28, by [DefiLlama's count](https://defillama.com/stablecoins), down 0.56% over 30 days.

**$10 billion.** The most a stablecoin issuer can have outstanding and still choose a state regulator instead of a federal one, under [Treasury's December 23 final rule](https://home.treasury.gov/news/press-releases/sb0721). The state's rules must be substantially similar to the federal ones.

**So what.** At Coinbase one account was credited and emptied again and again until the credits stopped. If you run automated payouts, test what your system does when one account is credited and drained many times in a row.

#### Three signals

**Stripe's stablecoin issuer gets a national trust bank charter.** On December 21 Bridge said the OCC gave final approval to Bridge National Trust Bank. It will issue dollar stablecoins, hold them in custodial wallets, and let developers and their customers convert between dollars and stablecoins. Bridge plans to move its issuing there [in the coming weeks](https://stripe.com/newsroom/news/bridge-national-trust-bank-receives-final-occ-approval).

**Amazon lets Instinct recommend, then sends checkout to Alexa.** Instinct users in the US can now get Amazon product picks over iMessage and RCS without linking an Amazon account. To buy, Instinct hands the shopper to Alexa for Shopping on Amazon's site or app, [TechCrunch reported](https://techcrunch.com/2026/12/21/ai-agent-instinct-now-lets-you-browse-amazon-but-youll-need-to-use-alexa-to-check-out/) on December 21. Meta's Muse has been blocked since September.

**Google DeepMind sorts agent actions into allow, ask and deny.** A second agent checks each action before it runs, and high-stakes steps such as sending data to an unfamiliar site wait for a person. Google says it's rolling out in Antigravity's Auto mode and Gemini's code execution, that about 99% of internal actions pass without a pause, and that it let through [4 times fewer attacks](https://deepmind.google/blog/bringing-real-time-security-oversight-to-ai-agents/) than a monitor built only on AI in Google's own attack tests.

#### On the calendar

**January 18.** The GENIUS Act takes effect and a US payment stablecoin generally needs an approved issuer. Treasury hasn't started taking state certifications yet; its December 23 rule says it will announce when, and lets existing state-licensed issuers keep operating for [up to 12 months](https://home.treasury.gov/news/press-releases/sb0721) while their state's certification moves forward. If you take a stablecoin from a state-licensed issuer, ask which route it is on.

**January 25.** Bank of America's new online banking terms take effect. You may not use an AI agent with its services unless the bank expressly authorizes it, and you're liable for what an agent you connect does, as [my bank terms tracker](https://andriibarabash.com/trackers/bank-terms-for-ai-agents/) records. Nine of the 13 agreements it follows now name AI agents.

#### Filings watch

From December 21 to 27, 25 SEC filings mentioned "stablecoin" ([EDGAR full-text search](https://efts.sec.gov/LATEST/search-index?q=%22stablecoin%22&dateRange=custom&startdt=2026-12-21&enddt=2026-12-27)). 35 used "agentic" with "payments", and 6 used "AI agent" with "payments". In [a December 22 filing](https://www.sec.gov/Archives/edgar/data/1876042/000187604226000331/ex991-final_circlexvaria.htm), Circle said it will commit $300 million to a partnership with Variational, including $100 million in Variational's Series B, to bring its Omni trading platform to Circle's Arc blockchain. Circle expects more than $200 million in USDC deposits from it.

#### Scorecard

**My bet.** AI agents will pay through checks run by banks, card networks and payment firms, not with a password or card number the customer hands over.

**The count.** Since October 25 I've logged 312 public facts on this bet, and 38 cut against it, job postings left out. Last week 2 of 30 cut against it, against 36 of the 282 before.

**Strongest for.** A bank put the agent check in its own app. In Emirates NBD's ENBD X, cardholders can now review the AI agents connected to their cards, set monthly and per-transaction limits, and watch what the agents buy, [The Paypers reported](https://thepaypers.com/payments/news/emirates-nbd-launches-agentic-commerce-controls-and-payment-passkeys) on December 18.

**Strongest against.** OpenRouter lets an agent pay with a key its owner hands over. Since December 22 an agent holding a billing key can top up its model credits in stablecoins on Tempo. Stripe, which owns OpenRouter, processes the payments, but nobody approves each top-up, [The Defiant reported](https://thedefiant.io/converge/tradfi-and-fintech/openrouter-lets-ai-agents-buy-credits-with-stablecoins).

#### Your turn

Last week's question, how long you'd let your agent's payment signature stay valid, drew two comments but no numbers.

This week: would you let an agent pay a seller it found in an open registry with nobody approving the first payment? Yes or no is enough. Mine is no. My test agent holds every first payout to a new address until I type yes.
