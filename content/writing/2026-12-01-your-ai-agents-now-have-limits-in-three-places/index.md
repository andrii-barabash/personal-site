---
title: "Your AI agents now have limits in three places"
description: "In Black Friday week Walmart, two UK banks and Visa each put an AI agent's spending limit in a different place. None of them adds the limits up."
date: 2026-12-01
type: newsletter
series: "Money, Moved"
issue: 5
original: https://www.linkedin.com/pulse/your-ai-agents-now-have-limits-three-places-andrii-barabash-vxovc
---

*In Black Friday week Walmart, two UK banks and Visa each put an AI agent's spending limit in a different place. None of them adds the limits up.*

#### The call

On November 23 I asked Cuy Sheffield, Visa's head of crypto, a question under his post about Visa CLI on X. Visa CLI is still in a sandbox. A cardholder there can register up to 25 agents, and [each one gets its own key and its own limit](https://app.visacli.sh/docs/your-visa-card). I wanted to know whether one daily cap could cover all of them.

The next day Walmart let Meta's Muse shop its Black Friday deals. The first time you add something to the cart, Walmart asks you to set up an Agent Profile with [a spending limit you're comfortable with](https://corporate.walmart.com/news/2026/11/black-friday-deals-with-meta-muse), and Muse pays with the card saved in your Walmart account. On November 27 TrueLayer showed a different design with Papa John's in the UK. The customer sets the limit with Lloyds or NatWest, per merchant or over a period, and [the bank declines anything above it](https://truelayer.com/newsroom/announcements/papa-johns-truelayer-agentic-pay-by-bank/).

Each company sees only its own slice. Let Muse buy at Walmart and a pizza agent pay from your NatWest account, and you have two limits that never talk to each other, three once a Visa CLI agent joins. None of the three announcements says how you'd see what all your agents spent this week. The Walmart and NatWest payments both land at a card issuer or a bank, whichever agent started them, so that's where I'd want the total to live.

My own payout prototype works that way on a small scale. Every payout counts toward one rolling 24-hour total of 50 test USDC, whatever the payee. In a test of six payouts of 9 to one address, each fit under the 10-unit cap per payout, and the total refused the sixth.

**So what.** Walmart's limit lives in your Walmart account. If you build an agent that pays at more than one store, keep a running total across all of them in your app and show it before each purchase.

---

#### Key numbers

**$272.85 billion.** All the stablecoins people and companies hold, by [rwa.xyz](http://rwa.xyz/)['s count](https://app.rwa.xyz/) on November 29, down 4.97% from 30 days earlier. Tether's USDT is 172.9 billion dollars of it and Circle's USDC 68.4 billion.

**16%.** The share of US shoppers in [Deloitte's holiday survey](https://www.deloitte.com/content/dam/insights/articles/2026/amer189387_cic_holiday-retail-survey/pdf/DI_2026-Holiday-Retail-Survey.pdf) who would let gen AI complete a purchase with their permission. In the same survey 39% said gen AI is their main tool for at least one holiday shopping task. Deloitte asked 4,000 people from August 26 to September 10.

**Over 1.1 billion dollars.** The USDC the Justice Department [asked a court to forfeit](https://www.justice.gov/opa/pr/united-states-files-action-recover-more-1-billion-cryptocurrency-assets-stolen-north-korean) on November 23, traced to the North Korean theft from Binance around October 29. Binance lost more than 6 billion dollars in that theft. The coins now sit in a civil forfeiture case.

**So what.** People already let AI help them shop, and far fewer let it pay. If you're building agent checkout for December, keep the step where the shopper sees the total and taps yes, because only 16% in Deloitte's survey said they'd hand that step over.

---

#### What idle $10,000 earns

**0.39%.** The FDIC's national average savings rate for November ([FDIC data on FRED](https://fred.stlouisfed.org/series/SNDR)). On 10,000 dollars that's about 39 dollars a year.

**3.78% and 3.84%.** The 7-day APYs of two tokenized US Treasury funds on [rwa.xyz](http://rwa.xyz/) on November 29, BlackRock's [BUIDL](https://app.rwa.xyz/assets/BUIDL) and Franklin Templeton's [BENJI](https://app.rwa.xyz/assets/BENJI), a share of the Franklin OnChain U.S. Government Money Fund. Only BENJI is open to someone with 10,000 dollars: BUIDL is for US qualified purchasers, a wealth test for large investors, with a 5 million dollar minimum, while BENJI takes US retail investors from 20 dollars.

*This is a comparison, not investment advice.*

---

#### Three signals

**PayPal sends agent disputes to card rules.** PayPal's [merchant terms for agent checkout](https://www.paypalobjects.com/marketing/ua/OA/agentic-commerce-merchant-vc-tnc/en-US-112326.pdf), updated November 23, settle each agent purchase on a virtual card that works once. Disputes go through the card network's chargeback process, and these payments aren't covered by PayPal Seller Protection.

**So what.** If you sell to agent shoppers through PayPal, plan for chargebacks on those orders the way you would for card sales.

**CFTC staff let exchanges count stablecoins toward their required funds.** CFTC staff said on November 23 that [exchanges and clearinghouses](https://www.cftc.gov/PressRoom/PressReleases/9331-26) may count bitcoin, ether and payment stablecoins, after haircuts, toward the money they must hold to cover 12 months of operating costs. They still can't count them toward the separate liquidity requirement, and the advisory is staff's view, not a new rule.

**OCBC to test stablecoin payments into bank accounts.** StraitsX and OCBC [announced a pilot on November 23](https://www.straitsx.com/blog-post/straitsx-and-ocbc-pilot-cross-border-stablecoin-payments-into-business-bank-accounts) that settles cross-border business payments sent in stablecoins into OCBC clients' existing bank accounts. The client never handles the stablecoin itself, and NTT DOCOMO Asia is the first customer.

#### On the calendar

**December 18.** New York City's Department of Consumer and Worker Protection holds a virtual hearing at 11:00 ET on [its proposed rule for automated customer service](https://rules.cityofnewyork.us/rule/automated-customer-service-systems/), and comments close that day. The rule targets deceptive practices by these systems and says a business can't avoid liability by blaming the technology. It matters for any company that answers New York customers with an AI agent.

**December 30.** FinCEN's [new deadline](https://www.fincen.gov/news/news-releases/temporary-limited-exceptive-relief-certain-bank-secrecy-act-corporate-transparency-act-submissions/) for Bank Secrecy Act reports that financial institutions couldn't send through its Secure Data Transfer Mode after a service disruption. It covers reports due from November 18 to December 29, and every other anti-money-laundering duty stays in force. If your compliance team used that channel, December 30 is the date that counts.

#### Filings watch

From November 23 to 29, 69 documents filed with the SEC mentioned "stablecoin" ([EDGAR full-text search](https://efts.sec.gov/LATEST/search-index?q=%22stablecoin%22&dateRange=custom&startdt=2026-11-23&enddt=2026-11-29)). 43 used "agentic" with "payments", and 8 used "AI agent" with "payments". One filer has "stablecoin" in its own name. Stablecoin Development Corp filed an S-3 on November 23, the form a public company uses to register securities for sale.

---

#### Scorecard

**My bet.** AI agents will pay through checks run by banks, card networks and payment firms, not with a password or card number the customer hands over.

**The count.** Since October 25, 144 public facts support it and 18 cut against it, job postings left out. Last week added 20 for and 8 against.

**Strongest for.** A regulator now treats the payment check as the firm's job. The UK's FCA [said on November 24](https://www.fca.org.uk/firms/innovation/ai-approach/agentic-ai) that firms must understand which agent activities need authorization, and that regulated firms should consider whether to accept payments instructed by an AI agent or sent from a wallet an agent controls.

**Strongest against.** A retailer built the limit itself. Walmart keeps Muse's spending limit, purchase approvals and agent purchase history in the shopper's Walmart account, through its own Agent Gateway.

---

#### Your turn

If all your AI agents shared one spending limit, where would you want it kept? Your bank, your card or each store. One word works.

---

*Views are my own and not those of my employer, S&P Dow Jones Indices. Public information only; not investment advice.*
