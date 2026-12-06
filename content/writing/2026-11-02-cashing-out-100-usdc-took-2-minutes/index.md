---
title: "Cashing out $100 of USDC took 2 minutes and $2"
description: "Cashing out 100 USDC to Bank of America on a Friday night: what it cost, and what Visa and Bank of America said about agents and stablecoins."
date: 2026-11-02
type: newsletter
series: "Money, Moved"
issue: 1
original: https://www.linkedin.com/pulse/cashing-out-100-usdc-took-2-minutes-andrii-barabash-fapfe
---

*A Friday-night cash-out, what it cost, and what Visa and Bank of America said this week about agents and stablecoins.*

#### The call

On Friday, October 30, at 8:08 pm I sent 100 USDC from my MetaMask wallet to Coinbase on Base. It arrived at 8:09. I took Coinbase's instant withdrawal to Bank of America, and at 8:16 $98 sat in my balance as Processing. It posted overnight. Cost, $2 plus under a cent of network fee.

The slow part came that afternoon. At 4:25 pm Coinbase stopped my first send to my own new wallet ("we spotted signs this could be a scam") and asked me to verify my ID. About three minutes of checks, then the coins landed in 11 seconds. Ten minutes later I sent $2 of ETH to the same address and nobody asked anything.

I'd keep that pause.

But it's built for a person holding an ID up to a camera. A shopping agent can't do that. And Bank of America, where my $98 landed, [emailed customers](https://techcrunch.com/2026/10/27/bank-of-america-kindly-asks-that-you-dont-share-your-banking-password-with-your-ai-assistant/) that if they give an AI agent their login, they're responsible for what it does.

If an agent had sent that USDC for me, it would have stopped at the ID check. That 4:25 pm screen is the part I'd want an agent version of. Coinbase already treats my first send to a new address differently from the second, which is most of the work.

**So what.** If you're building an agent that moves money, test its first send to a new address before anything else. If you use an AI assistant, don't give it your bank login.

#### Key numbers

**$25 billion+.** The yearly pace at which banks and fintechs now settle with Visa in stablecoins instead of dollars, up 10x in a year, per CEO Ryan McInerney on the [October 27 earnings call](https://www.investing.com/news/transcripts/earnings-call-transcript-visa-tops-q4-2026-estimates-shares-slip-after-hours-93CH-4977161). Cardholders don't see any of it; the coins move only between Visa and those partners. On the same call he called the agent commerce opportunity "significant," but said that in 2027 it

> *"...remains very small in the big scheme of the enormous size of our business."*

**$179.7 billion of USDT and $71.9 billion of USDC** in circulation on November 1, down from $183.7 billion and $74.1 billion a month earlier, per [DefiLlama](https://defillama.com/stablecoins). That's how many coins exist, not how often they move. One USDC can pay for ten things in a month and still count once. Visa's $25 billion counts coins that moved, but only between Visa and its partners.

**23%** of US consumers trust generative AI to handle a payment for them, while **54%** of US adults have used AI for at least one shopping task. Both figures come from [Visa's own polls](https://usa.visa.com/about-visa/newsroom/press-releases.releaseId.22886.html).

**So what.** People already let AI help them shop; far fewer trust it with the payment. If you’re building agent checkout, let the agent fill the cart and leave the final tap to the shopper.

#### Cost and speed

**About 2 minutes of waiting and just over $2.** That's what $100 of USDC to Bank of America took through Coinbase's instant withdrawal on Friday after bank hours. Eight minutes end to end, most of it me clicking around. Posted by Saturday 9:37 am. The free option quoted 4 to 5 days.

#### What idle $10,000 earns

**0.38%.** The [FDIC national average savings rate](https://fred.stlouisfed.org/series/SNDR) in October, about $38 a year on $10,000.

**3.79%.** Vanguard Federal Money Market Fund's 7-day SEC yield on September 30, from its [fact sheet](https://workplace.vanguard.com/assets/corp/fund_communications/pdf_publish/us-products/fact-sheet/F0033.pdf).

**3.68%.** The 7-day APY of [Ondo's USDY](https://app.rwa.xyz/assets/USDY), a tokenized Treasury note, on November 1, for non-US investors only, with a $100,000 minimum to buy directly. [rwa.xyz](http://rwa.xyz/) put [tokenized Treasury funds overall](https://app.rwa.xyz/treasuries) at 3.73% on November 1.

**0%** from Circle on plain USDC, because the [GENIUS Act](https://www.everycrsreport.com/reports/IF13174.html) bars issuers from paying holders "any form of interest or yield." The law doesn't spell out the same ban for exchanges, and the Coinbase app showed me 3.75% APY on USDC on October 30.

**So what.** On $10,000, the gap that matters is between the average savings account and everything else here: about $340 a year at these rates. The money market fund, the tokenized Treasuries and USDC on Coinbase all land between 3.68% and 3.79%.

*This is a comparison, not investment advice.*

#### Three signals

**Who can freeze a stablecoin.** After the Binance hack, Senator Cynthia Lummis said the Clarity Act would have given crypto firms legal cover to freeze suspicious transactions "the instant law enforcement calls." Better Markets' Amanda Fischer read it as freezes under a court order. The Solana Policy Institute's Patrick Wilson said voluntary holds need no court order. None of them said who repays a customer held by mistake. The bill is [stalled in the Senate](https://www.theblock.co/news/regulation/2026-10-30-trump-looking-into-binance-hack-calls-grow-for-crypto-rules-432236).

**So what.** If your product holds stablecoins for customers, decide now what you'd do for one who gets frozen by mistake.

**Uber's weekend cash.** Uber used HSBC's tokenized deposits to buy shares in a Franklin Templeton tokenized money market fund, in a pilot that let it [redeem part of its holdings outside market hours](https://www.coindesk.com/business/2026/10/31/uber-tests-how-tokenization-can-put-idle-cash-to-work-with-hsbc-franklin-templeton), including over a weekend. No amount given.

**So what.** Companies that pay on nights and weekends keep extra cash in the bank, where it earns less than in a fund. If you manage that cash, ask your bank and fund provider whether you could redeem fund shares on a weekend, since that's what would let the buffer shrink.

**Shopify's /buy links.** Since October 28 an agent can hand a shopper one link that fills a Shopify cart, buyer details and discount code and opens checkout. Shopify [tells developers](https://shopify.dev/changelog/posts/cart-and-checkout-permalinks-now-support-ucp-at-buy) never to put payment credentials or access tokens in those links.

**So what.** If you're building a shopping agent, this is a ready-made hand-off: the agent fills the cart, the shopper pays at Shopify's checkout, and payment details never pass through your agent.

#### On the calendar

**December 1.** Circle pauses its legacy cross-chain USDC contracts (CCTP V1). If your app still uses V1, [move to V2](https://www.circle.com/blog/migrate-to-cctp-v2-ahead-of-cctp-v1-legacy-deprecation) before then.

**December 1.** Westpac, one of Australia’s four big banks, [caps payments to crypto exchanges](https://www.westpac.com.au/security/how-we-protect-you/cryptocurrency-payment-limit/) at A$10,000 a month, with no exemptions. Its reason is scams: crypto was involved in almost half of reported scam losses in Australia in 2025. I expect banks to put limits like this on AI agents too.

#### Filings watch

From October 26 to November 1, **54** documents filed with the SEC mention "stablecoin," **86** mention "agentic" and "payments," and **15** mention "AI agent" and "payments," per [EDGAR full-text search](https://www.sec.gov/edgar/search/#/q=%22stablecoin%22&dateRange=custom&startdt=2026-10-26&enddt=2026-11-01).

OpenPayd, merging with Titan Acquisition Corp., [filed an interview](https://www.sec.gov/Archives/edgar/data/2009183/000182912626011816/openpayd_425.htm) where its CEO says stablecoin processing "now accounts for 10%-15% of revenue."

#### Scorecard

**My bet.** Agents will pay where a bank or a card network like Visa has checked them first.

**The count.** 37 public facts for, 3 against, since the count started on October 25. Many of the 37 are announcements or preprints, so I weigh them lightly.

**Strongest for.** Canada's five biggest banks are deciding which AI agents get into online banking. RBC, BMO and TD [block](https://www.bnnbloomberg.ca/business/artificial-intelligence/2026/10/28/some-canadian-banks-blocking-personal-ai-agents-amid-security-concerns/) outside personal AI agents, CIBC doesn't support them, and Scotiabank will limit them.

**Strongest against.** Visa's CEO says agent commerce will stay very small next to Visa's business in 2027. All three facts against are about timing. None of them shows agents paying without a bank's or network's check.

#### Your turn

What’s the longest a payment app has held your money for a fraud check? Mine was about three minutes, when Coinbase stopped my first send to a new wallet. I’ll share what you tell me in the comments in the next issue.

---

*Views are my own and not those of my employer, S&P Dow Jones Indices. Public information only; not investment advice.*
