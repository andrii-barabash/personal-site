---
title: "Your agent's approval record belongs at the bank"
description: "New York asked how firms prove a customer approved an AI agent's payment. My own test shows why the agent's log can't be the only proof."
date: 2026-12-08
type: newsletter
series: "Money, Moved"
issue: 6
original: https://www.linkedin.com/newsletters/money-moved-7522706008062824448/
---

*New York asked how firms prove a customer approved an AI agent's payment. My own test shows why the agent's log can't be the only proof.*

#### The call

On the evening of November 30 I attacked the part of my payout prototype that answers one question about any payment: did a person approve this? It checks each signed approval against my public key and reads everything else from the payment log. I ran seven attacks on that evidence and it caught six. The seventh was the plainest. I deleted a line from the log, and the report had nothing left to find.

The same review caught me overclaiming. My draft said older payouts were approved by a typed yes, but the log can't tell that from a flag that skips the prompt. The report now admits it doesn't know.

On December 3 New York's Department of Financial Services [asked regulated firms and other interested parties](https://www.dfs.ny.gov/industry-guidance/industry-letters/il20261203-Request-for-Information-Regarding-Consumer-Facing-Agentic-AI) how a consumer's authorization to an AI agent is documented, sent and kept, and what controls show nobody changed it without the consumer's consent. Answers are due February 16, 2027. Two days earlier in Seoul, [17 Korean organizations, among them the KFTC payments clearing house, KB Kookmin Bank and KB Kookmin Card,](https://www.fnnews.com/news/202612021042595794) signed an agreement to build checks on an agent's identity and the authority a customer hands it.

After my test I don't think that proof can sit only with whoever runs the agent. A copy of the signed approval belongs with a second party, such as the bank or the card issuer, so deleting a line on my laptop doesn't erase it.

**So what.** If your firm is answering the DFS request, say where a copy of each customer approval lives outside the agent's own system, and who could delete it.

---

#### Key numbers

**$269.52 billion.** The total value of stablecoins, by [rwa.xyz's count](https://app.rwa.xyz/) on December 6, down 4.40% from 30 days earlier. Tether's USDT is 171.0 billion of it and Circle's USDC 67.7 billion.

**81%.** The share of AI agent orders on [Forter's merchant network](https://ai.forter.com/agentic-bfcm) in the week of November 23 that went through the store's own checkout pages instead of an agent payment protocol. In the week of September 7 it was 15%, though Forter only began spotting some of the agents that use store pages in September.

**Over 95%.** USDC's share of the market value the European Banking Authority could observe across e-money tokens in the EU, in [its December 1 report](https://www.eba.europa.eu/publications-and-media/press-releases/eba-report-highlights-rapid-stablecoin-market-growth-market-concentration-and-need-enhanced-scrutiny). The EBA counted 45 such tokens. Euro tokens are about 1% of that value.

**So what.** In Black Friday week most agent orders came through the same checkout pages people use, not a separate agent route. If you run an online store, ask your fraud provider whether it can tell an agent's order from a person's on those pages.

---

#### How fast money can be stopped

On December 1 at 4:24 p.m. ET, an administrator of World Liberty's USD1 stablecoin moved about 27.8 million frozen USD1 out of a wallet tied to the October Binance hack and into a Binance deposit address, [CoinDesk reported](https://www.coindesk.com/markets/2026/12/02/trump-linked-usd1-s-administrator-moves-usd28-million-out-of-binance-hacker-s-wallet). USD1's controls let its administrator move frozen coins without the holder's approval. The amount matches USD1 covered by Abu Dhabi court orders dated November 18, but the blockchain doesn't show which order allowed it.

Someone disputing a credit card charge runs on a written clock instead. You have 60 days after a charge appears on your statement to dispute it, and the card company has 30 days to confirm it received your dispute, [per the CFPB](https://www.consumerfinance.gov/ask-cfpb/how-do-i-dispute-a-charge-on-my-credit-card-bill-en-61/).

---

#### Three signals

**UK banks push back on Meta's Muse.** Starling told Bloomberg its customers [must not share security details](https://ca.finance.yahoo.com/news/meta-muse-puts-britain-banks-121500921.html) with third parties, human or otherwise. UK Finance chief executive David Postings argued that when fraud starts on a tech platform, the bank shouldn't carry it alone.

> *"The platform should bear its share of the responsibility and the cost."*

**Amex cards come to ChatGPT Wallet.** On December 2 American Express [opened ChatGPT Wallet](https://www.americanexpress.com/en-us/newsroom/technology-innovation/chatgpt-wallet-expands-to-more-amex-card-members/) to its US consumer and small business cards, for ChatGPT Pro users and then Plus. The cardholder approves every purchase before the agent checks out, the card number is replaced by a token, and Amex runs its own risk checks. The page describes no spending limit.

**Visa closes its BioCatch deal.** Visa [completed the purchase](https://usa.visa.com/about-visa/newsroom/press-releases.releaseId.23081.html) on December 1. More than 400 financial institutions use BioCatch to tell real customers from fraudsters in real time, and Visa will fold it into its own fraud and risk products.

**So what.** Starling says its terms bar sharing your security details with anyone, an agent included, while Amex lets one check out with a tokenized card after you approve. If you build an agent that shops for people in the UK or US, plan on a card or bank-approved route, not a saved password.

#### The report: who holds the limit

I read what 12 US products that let an AI agent pay say on their own pages about spending limits, and published the table on my site on December 6. Five describe a limit you can set yourself: Google's Gemini purchases, Walmart's Agent Profile, Visa CLI (still a sandbox), Coinbase for Agents and Circle Agent Wallets. No US bank in the table holds a limit for the agent you connect. The only bank-held limit is in a UK pilot involving Lloyds and NatWest.

[Read the full report](https://andriibarabash.com/writing/agent-payments-who-holds-the-limit/), with 14 products, six questions each and a source for every answer.

#### On the calendar

**December 16.** Comments close on the FDIC, Fed, NCUA and OCC's [proposed guidance on third-party relationships](https://www.federalreserve.gov/newsevents/pressreleases/bcreg20261113a.htm), extended from November 16. It covers how banks and credit unions manage the outside firms they rely on, which can include the fintechs and stablecoin partners that sit between a bank and its customers.

**December 17.** US wireless carriers must comply with the FCC's [SIM swap rules](https://www.govinfo.gov/content/pkg/FR-2026-11-17/pdf/2026-23400.pdf). They have to tell you right away about any request to move your number to a new SIM and offer a free lock that blocks those requests. That matters to anyone whose bank or crypto app sends login codes by text. If your carrier offers the lock, turn it on.

**January 4.** The Fed's [FedNow intermediaries rule](https://www.federalreserve.gov/newsevents/pressreleases/other20261201a.htm) takes effect. Banks and credit unions can send FedNow instant payments through other banks, including correspondents that carry the international leg of a cross-border payment. Until now a FedNow transfer could involve only two US banks.

#### Filings watch

From November 30 to December 6, 46 SEC filings mentioned "stablecoin" ([EDGAR full-text search](https://efts.sec.gov/LATEST/search-index?q=%22stablecoin%22&dateRange=custom&startdt=2026-11-30&enddt=2026-12-06)). 75 used "agentic" with "payments", and 11 used "AI agent" with "payments". In the risk list of its [2026 MD&A](https://www.sec.gov/Archives/edgar/data/9631/000119312526484375/d168818dex992.htm), filed December 2, Scotiabank names autonomous AI agents and third-party access to banking information.

---

#### Scorecard

**My bet.** AI agents will pay through checks run by banks, card networks and payment firms, not with a password or card number the customer hands over.

**The count.** Since October 25 I've logged 206 public facts on this bet; 27 cut against it, job postings left out. The share against is growing: 9 of last week's 44, against 18 of the 162 before.

**Strongest for.** A payment platform now keeps the approval out of the agent's reach. AWS's [AgentCore payments](https://aws.amazon.com/about-aws/whats-new/2026/11/agentcore-payments-agentic-e-commerce/), posted November 29 with Stripe, PayPal and Amazon Pay, makes the buyer approve the exact items and total and keeps a signed record of that approval the agent can't change.

**Strongest against.** In Korea a platform, not a bank, stopped the busiest new agent first. Naver [barred the Pickle app](https://www.koreatimes.co.kr/business/20261204/controversy-surrounding-ai-agents-grows-as-s-korean-companies-restrict-pickle-app) from connecting to its platform from the night of December 1, with Pickle at more than 540,000 downloads in November, and Musinsa restricted proxy use by automated services the same day.

---

#### Your turn

Last week's question, where one spending limit for all your agents should live, drew no public answers.

This week, an easier one. Would you accept an AI agent's own log as proof that you approved a payment? Yes or no is enough. Mine is no.

---

*Views are my own and not those of my employer, S&P Dow Jones Indices. Public information only; not investment advice.*
