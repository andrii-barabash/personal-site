---
title: "Wells Fargo says what your AI agent does is on you"
description: "Visa tested how often AI shopping agents get it wrong. Wells Fargo decided who pays."
date: 2026-11-11
type: newsletter
series: "Money, Moved"
issue: 2
original: https://www.linkedin.com/pulse/wells-fargo-says-what-your-ai-agent-does-you-andrii-barabash-inqte
---

*Visa tested how often AI shopping agents get it wrong. Wells Fargo decided who pays.*

#### The call

Last Saturday morning my payout prototype refused a request for 25 test USDC. I'd set the cap at 10, and the script checked it before anything got signed. No judgment involved. It just said no.

I kept coming back to that refusal after Visa published its [Agentic Commerce Benchmark](https://usa.visa.com/about-visa/newsroom/press-releases.releaseId.22936.html) on November 5. Visa put 22 AI models from 12 labs through 15 shopping tasks, like buying a TV or a laptop. About 57% of runs passed. Of the runs that failed, 54% still ended with the agent buying something.

Wells Fargo's [new online terms](https://natlawreview.com/article/major-banks-move-block-or-limit-customer-directed-ai-agents) take effect November 24. They say using an AI agent is at your own risk, and they count every transaction an agent starts as authorized by you. JPMorganChase's updated digital services agreement follows on January 1.

So now there's a public number for how often agents get it wrong, and one of the four biggest US banks has written into its terms that what an agent does with your login is on you. Anthropic went the other way the same week. Claude's new [Personal Finance beta](https://claude.com/resources/articles/introducing-personal-finance-in-claude) reads your accounts through Plaid and can't move money at all.

If my bank is going to hold me to whatever my agent does, I want a spending cap the agent can't raise, set by the bank or the card before I connect anything. My test script had one before its first live payout.

**So what.** In Visa's test, agents that failed a task still bought something more than half the time, and Wells Fargo will treat whatever an agent does through your login as your own doing. If you're building an agent that pays, enforce the spending limit outside the model, in the card or wallet, where the agent's instructions can't change it.

---

#### Key numbers

**$73.9 billion.** USDC in circulation at the end of the third quarter, the same as a year earlier, per [Circle's Q3 results](https://www.businesswire.com/news/home/20261104960710/en/Circle-Reports-Third-Quarter-2026-Results). Averaged over the whole quarter, it was up 8%.

**$41.3 billion.** The yearly pace of payments that moved over Circle Payments Network in the quarter. Circle also agreed to buy Tazapay, a Singapore company that handles cross-border payments between businesses, and cut about 5% of its staff.

**$658 million, down 8%.** What Circle earned on the reserves behind USDC in the quarter. Circle says the main reason was a lower return on those reserves.

**160+ markets.** Where US businesses on Stripe can now [send payouts straight to a recipient's crypto wallet](https://docs.stripe.com/global-payouts/send-money/stablecoins) in USDC or Open USD. It's a public preview, and businesses located in New York can't use it yet.

---

#### Same-day cash-out

Where can $1,000 of USDC land in a local bank account the same day? Circle's [payment rails page](https://developers.circle.com/circle-mint/references/supported-payment-rails) for its business customers lists euro payouts over SEPA Instant, Mexican pesos over SPEI and Brazilian reais over Pix as near-instant, and Hong Kong dollars over CHATS in under five minutes. Bridge, Stripe's stablecoin company, [gives its own times](https://apidocs.bridge.xyz/platform/orchestration/more/cutoffs): up to five minutes for SEPA Instant, up to 30 minutes for SPEI, Pix, UK Faster Payments and Colombia's Bre-B, all running every day of the year.

Coinbase's retail app is slower. Its [UK help page](https://help.coinbase.com/en/coinbase/getting-started/adding-a-payment-method/payment-methods-for-uk-customers) gives 1 to 3 business days for a Faster Payments cash-out. And a US bank wire to the same countries? Citi says an international wire [may take up to 5 business days](https://www.citi.com/banking/personal-banking-guide/basic-finance/how-long-does-a-wire-transfer-take), and the Fed's wire system [doesn't run on weekends](https://frbservices.org/resources/financial-services/wires/operating-hours.html).

---

#### Three signals

**The Travel Rule threshold stays put.** On November 6 FinCEN and the Federal Reserve [withdrew their 2020 proposal](https://www.fincen.gov/news/news-releases/fincen-announces-withdrawal-proposed-rule-related-recordkeeping-and-travel-rule) to lower the recordkeeping and Travel Rule threshold for transfers that start or end outside the US. Small cross-border sends keep today's paperwork.

**Treasury moves to cut MEXC off from US banks.** The same day, Treasury [issued an order](https://home.treasury.gov/news/press-releases/sb0685) that bars US financial institutions from sending funds to or from MEXC Global. Treasury ties at least $16 billion that moved through the exchange between May 2021 and May 2026 to sanctions evasion, cybercrime and other illicit activity. The order takes effect 30 days after it appears in the Federal Register.

**Nigeria wants a local issuer in the middle.** Under the Central Bank of Nigeria's [new rules](https://www.cbn.gov.ng/Out/2026/CCD/REGULATIONS%20FOR%20THE%20OPERATIONS%20OF%20NON-SECURITY%20VIRTUAL%20ASSETS%20IN%20NIGERIA.pdf), a dollar stablecoin can reach Nigerians only through a Nigerian company holding a foreign currency issuer licence. Algorithmic stablecoins are banned. The rules took effect November 5, and existing operators get 180 days to apply, [The Block reports](https://www.theblock.co/news/regulation/2026-11-06-nigerias-central-bank-introduces-stablecoin-licensing-rules-bans-algorithmic-versions-435867).

**So what.** In one week, US regulators left small transfers alone and aimed at a single exchange, while Nigeria made a licensed local company the only way dollar stablecoins can reach its users. If your payouts cash out through an exchange or a local partner, know which one, and check its licence in each country you pay into.

#### On the calendar

**November 24.** Wells Fargo's new online terms take effect. Anyone who lets an outside AI agent use a Wells Fargo login takes on what that agent does, because the bank will treat those transactions as authorized. Fed staff have [indicated](https://natlawreview.com/article/major-banks-move-block-or-limit-customer-directed-ai-agents) they may later clarify who is liable for transactions an agent makes on its own.

**December 1.** Circle [pauses the old version of its cross-chain transfer contracts](https://www.circle.com/blog/migrate-to-cctp-v2-ahead-of-cctp-v1-legacy-deprecation), known as CCTP V1, after cutting their limits on October 31. Any app or wallet still moving USDC between blockchains on V1 stops that day. Circle says the switch to V2 is required.

#### Filings watch

From November 2 to 8, 79 SEC filings mentioned "stablecoin" ([EDGAR full-text search](https://efts.sec.gov/LATEST/search-index?q=%22stablecoin%22&dateRange=custom&startdt=2026-11-02&enddt=2026-11-08)). Another 147 mentioned "agentic" alongside "payments", including Visa's annual report, and 28 used "AI agent" with "payments". The one I'd read came just before that week. In an October 30 [merger filing](https://www.sec.gov/Archives/edgar/data/0002009183/000182912626011816/openpayd_425.htm) tied to its deal with Titan Acquisition Corp., a blank-check company, London payments firm OpenPayd reprinted an interview in which its CEO, Iana Dimitrova, says stablecoin payments are now 10% to 15% of revenue.

---

#### Scorecard

**My bet.** AI agents will pay through checks that banks, card networks and payment firms run, not through a password the customer hands over.

**The count.** Since October 25, 62 public facts support it and 5 cut against it, job postings left out. The week of November 2 added 25 for and 2 against.

**Strongest for.** Anthropic took the route the big banks still allow. Claude's Personal Finance beta connects through Plaid, where you sign in to your own bank, and it can't move, manage or invest your money.

**Strongest against.** The best case against me comes from OpenAI. It [pulled back ChatGPT's Instant Checkout](https://www.forbes.com/sites/jasongoldberg/2026/03/10/why-openais-checkout-retreat-spells-trouble-for-its-commerce-strategy/) on March 4 and now sends purchases to apps like Instacart and Target. The same day, Shopify's president Harley Finkelstein told investors only about a dozen Shopify merchants had gone live with it.

---

#### Your turn

If an AI agent could buy things for you with a hard cap it couldn't raise, what cap would you set? Mine would be $50. A number is enough. I'll share what you tell me in the comments in the next issue.

---

*Views are my own and not those of my employer, S&P Dow Jones Indices. Public information only; not investment advice.*
