---
title: "Give your AI agent a card, not your login"
description: "Citi holds customers to whatever an outside AI agent does in their accounts. A New York AG office lawyer and Singapore's central bank pointed the other way."
date: 2026-11-24
type: newsletter
series: "Money, Moved"
issue: 4
original: https://www.linkedin.com/pulse/give-your-ai-agent-card-login-andrii-barabash-z0pzc
---

*Citi now holds its customers to whatever an outside AI agent does in their accounts. A lawyer in New York's attorney general's office and Singapore's central bank pointed the other way the same week.*

#### The call

Citi rewrote its online banking terms this month. If you let an outside AI agent into your account, Citi [will treat anything the agent does as authorized by you](https://www.citi.com/tandc/view-printable-version), and the same goes for anything done with your login if the agent leaks it. Citi's own agents are exempt. TechCrunch [reported the change on November 18](https://techcrunch.com/2026/11/18/more-banks-says-customers-using-ai-agents-are-on-their-own-even-if-they-get-hacked/) and said PNC changed its terms the same day.

That Wednesday, at The Clearing House's annual conference, Chris Filburn of the New York Attorney General's office argued that losses belong with whoever can best prevent them. In PYMNTS's account of the panel, [that means the AI provider](https://www.pymnts.com/news/artificial-intelligence/2026/panel-weighs-who-pays-when-ai-agents-exceed-consumers-instructions/). A day later in Singapore, MAS managing director Chia Der Jiun said MAS will help build a [know-your-agent protocol](https://www.mas.gov.sg/news/speeches/2026/keynote-address-by-md-at-the-singapore-fintech-festival-2026) covering each agent's identity, authority and mandate. On giving an agent your login to a financial account, he said:

> *"I would not advise giving personal agents such access"*

I see why Citi did it. A login tells the bank someone typed your password, and nothing about what you agreed to. When I connect a rental or investing app to my bank, Plaid or the app opens my bank's own sign-in screen, so my password goes to the bank, not the app. I never remember it and end up looking some hints of it up on my laptop, but it's usually the only way those apps let me connect. Last week my test agent paid a test API one cent in test USDC under a permission I had approved once by typing "yes", and when I edited that permission, the next payment was refused. That's the kind of record Filburn's rule would need, and a shared password can't produce one. Until my bank accepts something like it, my agent gets a card with a cap, where I can still [dispute a charge](https://www.consumerfinance.gov/ask-cfpb/how-do-i-dispute-a-charge-on-my-credit-card-bill-en-61/).

**So what.** Citi's new terms put losses from a shared login on the customer, as far as the law allows. If you build an agent that pays from someone's bank account, use a card token or a connection the bank approved, and never ask for the password.

---

#### Key numbers

**$283.4 billion.** Dollar stablecoins in circulation on November 20, by [DefiLlama's count](https://defillama.com/stablecoins) (read November 22). That's about 3.6 billion dollars less than on November 14 and 8.1 billion less than on November 8.

**98.7%.** The share of 26,653 sampled USDC payment approvals on Base that anyone holding the signature could have redeemed, in a [preprint posted November 19](https://arxiv.org/abs/2611.25821) by researchers at the University of Notre Dame. The holder couldn't send the money anywhere else. Nothing in the USDC contract checked whether the payment matched the agent's mandate. The paper isn't peer reviewed.

**175+ issuers.** Visa's [Agentic Ready program](https://www.financialcontent.com/article/bizwire-2026-11-18-visa-expands-agentic-ready-to-help-scale-trusted-ai-commerce-globally) now covers more than 175 card issuers in 45 markets, and Visa launched its acceptance program this week with more than 140 companies on the selling side, Stripe, PayPal, Adyen and J.P. Morgan Payments among them.

**So what.** Visa is lining up both the banks that issue cards and the companies that accept them to recognize an agent. On Base, the USDC contract checks only the wallet's signature. If you build x402 or other signed-approval payments, check the agent's mandate in the contract or service that receives the money.

---

#### The instant payments race

FedNow settled [6.4 million payments worth $370.9 billion](https://www.frbservices.org/resources/financial-services/fednow/quarterly-volume-value-stats) in the third quarter, up from 2.5 million a year earlier, the Federal Reserve says. As volume grew, the average payment halved, from $122,616 to $58,161.

The Clearing House's RTP network is still far ahead. It handled [150 million payments worth $621 billion](https://www.theclearinghouse.org/payment-systems/rtp) in the same quarter and counted more than 1,420 participating banks and credit unions as of October.

---

#### Three signals

**Mastercard tests both kinds of agent.** An agent bought a cup of coffee on Agent Pay with Verifiable Intent, from what the shopper had approved in advance. In Singapore, Antom let a business's agent buy digital services [within limits the business set](https://kyodonewsprwire.jp/release/202611190548).

**Klarna joins Adyen's agent checkout.** On November 20 Klarna became the [first option beyond cards](https://www.businesswire.com/news/home/20261120480359/en/) in Adyen Agentic. Shoppers buying through an agent can pay in full, in installments or with financing, and they confirm every purchase.

**The World Bank looks at USDC payouts.** The World Bank Group said on November 17 it will [explore regulated dollar stablecoins](https://www.worldbank.org/en/news/press-release/2026/11/17/world-bank-group-explores-regulated-stablecoins-to-modernize-payments-redirect-res) for sending project funds, with Citi connecting bank rails and Circle minting and settling USDC. It starts with borrower countries where digital assets are allowed.

#### On the calendar

**December 16.** Comments close on the Fed, FDIC, OCC and NCUA's [proposed guidance on third-party relationships](https://www.federalreserve.gov/newsevents/pressreleases/bcreg20261113a.htm), extended from November 16. Once final it replaces the agencies' current guidance, which banks use when they vet the companies they rely on, payment and fintech partners included.

**December 17.** US wireless carriers must comply with the FCC's [SIM-swap rules](https://www.govinfo.gov/content/pkg/FR-2026-11-17/pdf/2026-23400.pdf). They have to tell you right away when someone asks to move your number to a new SIM, and offer a free lock. A swapped SIM is how texted bank and exchange codes get stolen. If your bank or exchange still texts you a code, turn the lock on.

#### Filings watch

From November 16 to 22, 55 documents filed with the SEC mentioned "stablecoin" ([EDGAR full-text search](https://efts.sec.gov/LATEST/search-index?q=%22stablecoin%22&dateRange=custom&startdt=2026-11-16&enddt=2026-11-22)). Another 72 used "agentic" with "payments", and 26 used "AI agent" with "payments". Klarna's [third-quarter release](https://www.sec.gov/Archives/edgar/data/2003292/000162828026074361/exhibitno992earningsrele.htm), filed November 17, lists among the risks in its forward-looking statements its ability to "develop, launch and monetize AI-enabled and agentic commerce products."

---

#### Scorecard

**My bet.** AI agents will pay through checks run by banks, card networks and payment firms, not with a password or card number the customer hands over.

**The count.** Since October 25, 124 public facts support it and 10 cut against it, job postings left out. Last week added 33 for and 2 against.

**Strongest for.** A bank built the check into its own agent. Hyundai Card said on November 18 that in a simulated test its agent asked JPMorgan's Kinexys agent to convert and send funds. The Kinexys agent [verified who was asking and what it was allowed to do](https://www.coindesk.com/business/2026/11/18/hyundai-tests-ai-agent-commerce-on-jpmorgan-s-kinexys-blockchain), ran what fell within preset limits, and escalated or rejected the rest.

**Strongest against.** Coinbase is building for payments that no person approves one by one. Brian Armstrong [told CoinDesk on November 17](https://www.coindesk.com/markets/2026/11/17/coinbase-ceo-says-ai-agents-will-account-for-99-9-of-transactions-within-a-decade) that agents will make well over 99.9% of all transactions within a decade, many of them small, real-time payments.

---

#### Your turn

Would you give an AI agent your bank login, or only a card? One word works. Mine is card.

---

*Views are my own and not those of my employer, S&P Dow Jones Indices. Public information only; not investment advice.*
