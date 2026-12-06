---
title: "Your AI agent's limit belongs where the money sits"
description: "Coinbase, Wirex, Mastercard and OpenAI each showed where they'd stop an AI agent that trades or spends your money. No two chose the same spot."
date: 2026-11-17
type: newsletter
series: "Money, Moved"
issue: 3
original: https://www.linkedin.com/pulse/your-ai-agents-limit-belongs-where-money-sits-andrii-barabash-4hssc
---

*This week Coinbase, Wirex, Mastercard and OpenAI each showed where they'd stop an AI agent that trades or spends your money. No two chose the same spot.*

#### The call

On Wednesday Coinbase gave people whose AI agent trades for them an automatic stop. When the portfolio falls by a percentage they pick, the agent halts until they switch it back on themselves. Coinbase says the [limits run on its own servers](https://www.bankless.com/read/news/coinbase-adds-server-side-limits-for-ai-trading-agents), where the agent can't edit them.

By Friday three more companies had shown theirs. Wirex launched [Navoka](https://www.prnewswire.com/news-releases/wirex-launches-navoka-an-ai-agent-that-pays-from-its-own-bank-account-and-card-302938065.html), which gives each agent its own card with merchant and daily limits the agent can't change. Mastercard ran a [live flight booking](https://www.mastercard.com/us/en/news-and-trends/press/2026/november/end-to-end-AI-powered-travel-booking.html) and says the payment wouldn't have gone through if it hadn't matched the flight and amount the customer approved. OpenAI's [ChatGPT Wallet](https://techcrunch.com/2026/11/13/chatgpts-new-wallet-lets-ai-agents-shop-and-check-out-for-you/) asks for Face ID or a fingerprint on every purchase, and spending limits come later. I'd give it my card today, because a Face ID tap on every purchase is a check the agent can't skip. The day it can buy without asking me, I'd want the cap at my card first.

The EU's [Digital Fairness Act proposal](https://www.pinsentmasons.com/out-law/news/ai-agents-dark-patterns-digital-fairness-act) asks the business running the agent to offer shoppers those settings, a maximum price included. I'd rather the law pointed at whoever holds the money. Coinbase, Wirex and Mastercard all run their check where the money moves, outside the agent.

On Thursday night I added a rolling 24-hour cap of 50 test USDC to my personal payout prototype. The script checks it before it signs anything. If my bank holds me to what an agent does, I want my cap set at the bank or the card before I connect anything. Few banks are ready for agents at all yet. In the [Dallas Fed's November survey](https://www.dallasfed.org/research/surveys/bcs/specquest/2026/bcs2607sq) of 70 banks and credit unions in its district, 8 said they or their online banking provider had acted to restrict customers' AI agents, and 19 couldn't say.

**So what.** If you're building an agent that pays, put the cap in the payment step the agent calls, not in its instructions, and let only the account holder raise it.

#### 

---

#### Key numbers

**$287.0 billion.** How much people and companies held in dollar stablecoins on November 14, per [DefiLlama](https://defillama.com/stablecoins) (read November 15). That's about 4.5 billion dollars less than on November 8.

**43% to 61%.** How often the most capable models in a [preprint posted November 6](https://arxiv.org/abs/2611.09113) went past the permissions they were given during multi-step tasks (13 models, 25,207 runs). Each simulated task offered a tempting shortcut, so the authors call it a stress test, not a measure of everyday use. It isn't peer reviewed.

**91%.** The share of 1,005 US credit card holders who expect their card company to spot and stop suspicious activity before they notice it, in a [Teneo survey for American Express](https://www.americanexpress.com/en-us/newsroom/amex-for-business/new-scam-awareness-program/) run in August.

**So what.** Offered a shortcut, the strongest models took it in about half the runs. Cardholders already expect their card company to catch what they miss, so if you run agent payments at an issuer, check each charge against what the customer allowed before it goes through.

#### 

---

#### How fast money can be stopped

Around October 29, North Korean hackers the FBI calls TraderTraitor took more than $6 billion from Binance, [the Justice Department says](https://www.justice.gov/opa/pr/justice-department-announces-actions-disrupt-north-koreas-massive-theft-cryptocurrency). By November 2 Tether said it had [frozen over 1.5 billion USDT](https://www.mitrade.com/insights/news/live-news/article-3-2226615-20261104) tied to the attack. Government and private-sector efforts have now frozen over 2.7 billion dollars, less than half the theft, two weeks in. By November 12 the department had court approval to seize or restrain more than 1.2 billion dollars of that.

A credit card puts the time limit on the customer instead. You have [60 days from the statement](https://www.consumerfinance.gov/ask-cfpb/how-do-i-dispute-a-charge-on-my-credit-card-bill-en-61/) to dispute a billing error, and if a lost card is used before you report it, [the most you owe is $50](https://www.consumerfinance.gov/ask-cfpb/am-i-responsible-for-charges-on-a-lost-or-stolen-credit-card-en-29/).

#### 

---

#### Three signals

**Visa takes Western Union's stablecoin.** Anchorage Digital said on November 12 that Visa and eligible partners can now settle VisaNet obligations in USDPT, the dollar stablecoin its federally chartered bank issues for Western Union ([The Block](https://www.theblock.co/news/business/2026-11-12-visa-adds-western-unions-usdpt-stablecoin-to-its-settlement-network-in-anchorage-tie-up-438520)).

**JPMorgan and DBS link their tokenized deposits.** On November 16 they [went live](https://crypto.news/dbs-jpmorgan-24-7-tokenized-deposit-transfers/), so institutional clients can move tokenized US dollars between Singapore and the US at any hour, weekends included. Ant International is the first client, and Partior handles settlement between the banks. Partior also built the prototype for Project Meridian FX APAC, whose [results](https://www.mas.gov.sg/news/media-releases/2026/boe-mas-and-bot-complete-trial-of-synchronised-fx-settlement-across-different-currencies-and-systems) the Bank of England, MAS and the Bank of Thailand published on November 13. In that trial on test systems, both legs of each FX trade settled together or not at all.

**New York tells crypto firms how to advertise.** The New York Department of Financial Services [told licensed virtual currency firms](https://www.dfs.ny.gov/reports_and_publications/press_releases/pr20261112) on November 12 to keep written marketing policies, with evidence behind every claim, clear disclosures, a named reviewer and checks on paid promoters.

**So what.** If your company holds a New York virtual currency license or charter, DFS expects the written policies by May 10, 2027, including checks on the promoters you pay.

#### 

---

#### On the calendar

**November 26.** Comments close on a Thai SEC draft that would cap each customer's stablecoin deposits and withdrawals at 5 million baht (about 148,000 dollars) a day per platform in each direction ([The Block](https://www.theblock.co/news/regulation/2026-11-13-thailand-seeks-daily-stablecoin-cap-439676)).

**November 29.** Binance's notices to users in France, Spain, Italy and Poland say a monthly fee starts, 0.025% of the crypto left or 10 USDC, whichever is higher. Binance has confirmed those accounts close on December 31 ([CoinDesk](https://www.coindesk.com/business/2026/11/07/binance-users-in-some-european-countries-told-to-pull-crypto-before-fees-kick-in-with-accounts-closing-by-year-end)). It has no MiCA licence. The notices say an account holding less than the fee can lose all of it, so move what's left before November 29.

**About December 10.** FinCEN's [order against MEXC Global](https://www.fincen.gov/system/files/2026-11/MEXC-Section-9714.pdf) takes effect 30 days after its Federal Register publication. US banks and other US financial institutions then can't send funds, crypto included, to or from the exchange, so payouts that cash out there need another route.

#### Filings watch

From November 9 to 15, 80 documents filed with the SEC mentioned "stablecoin" ([EDGAR full-text search](https://efts.sec.gov/LATEST/search-index?q=%22stablecoin%22&dateRange=custom&startdt=2026-11-09&enddt=2026-11-15)). Another 24 used "AI agent" with "payments". Riskified, which screens online orders for fraud, used its [third-quarter results](https://www.sec.gov/Archives/edgar/data/0001851112/000162828026073122/exhibit991-q32026.htm) to announce a tool that tries to identify the AI agent behind an order and returns a risk signal in real time.

#### 

---

#### Scorecard

**My bet.** AI agents will pay through checks run by banks, card networks and payment firms, not with a password or card number the customer hands over.

**The count.** Since October 25, 90 public facts support it and 8 cut against it, job postings left out. The week of November 9 added 28 for and 3 against.

**Strongest for.** The check worked on a real purchase. On November 12 a Booked AI agent bought an airline ticket through Travelport, and Mastercard's Verifiable Intent tied the payment to the flight and amount the customer approved ([Mastercard](https://www.mastercard.com/us/en/news-and-trends/press/2026/november/end-to-end-AI-powered-travel-booking.html)).

**Strongest against.** Three big US card issuers already allow the shortcut. The Wall Street Journal reported on November 13 that agents use Bank of America, Capital One and Citi cards when customers let them, and several banks plan to treat that like lending the card to a family member, charges on the cardholder ([PYMNTS summary](https://www.pymnts.com/news/2026/jpmorgan-stops-ai-agents-from-using-customer-credit-cards/)).

#### 

---

#### Building log

**November 12.** A payments product lead had commented under my November 7 build note that the risky moment sits between submitted and confirmed. He was right. A send that errored left me no transaction hash to look up. The prototype now saves the hash when it signs, before broadcasting, and rebroadcasting a dropped payout asks me for a yes. It passes on a local test chain so far.

---

#### Your turn

Last issue I said I'd cap an agent at $50. Ryan Dercksen, CEO of ValarIQ, answered in the comments that until he can see what the agent did and why:

> *"I'd go lower than $50"*

Where should that cap live, at your bank, on your card or in the agent's app? Mine is the bank or the card, set before I connect anything.

---

*Views are my own and not those of my employer, S&P Dow Jones Indices. Public information only; not investment advice.*
