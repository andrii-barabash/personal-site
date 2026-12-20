---
title: "Build note: a seller asked for 30 days, my agent signed 60 seconds"
title_tag: "Build note: a seller asked for 30 days, my agent signed 60 seconds"
description: "Over x402, I had a test seller ask my agent for a payment it could collect any time in 30 days. The agent signed one that expired in 60 seconds."
date: 2026-12-17
type: build-note
original: https://www.linkedin.com/in/andriibarabash/recent-activity/all/
sources:
  - "Nethereum's x402 docs say its client signs for the shorter of the seller's maxTimeoutSeconds and 3,600 seconds by default, and that a signed but unsettled authorization can be voided with cancelAuthorization: https://docs.nethereum.com/docs/defi/nethereum-x402"
  - "Cloudflare's x402 docs describe maxTimeoutSeconds as the maximum time allowed for payment authorization: https://developers.cloudflare.com/monetization-gateway/x402/"
  - "Coinbase's x402 launch post (May 6, 2025): https://www.coinbase.com/developer-platform/discover/launches/x402"
---

Over x402, the pay-per-request protocol Coinbase launched in 2025, I had a test seller ask my agent for a payment it could collect any time in 30 days. The agent signed one that expired in 60 seconds, and the money still went through.

Edson Pindza asked me about this on Dec 11. The seller's 402 reply sets the longest time the buyer's signed payment may stay valid, and my agent already cut anything over 60 seconds. He wanted to know if it kept a note of what the seller had asked for.

It didn't. The cut was silent, so a seller asking for an hour and one asking for a month looked the same in my records.

Now the ledger keeps both numbers and marks when it cut one. In last Saturday's live run the seller asked for 2,592,000 seconds, the agent signed 60, and both went into the record. The facilitator that settled it took the 60-second signature without complaint, so the seller's number only sets a ceiling.

Nethereum's x402 client caps the window at one hour by default. For an agent I'd keep it far shorter. A payment signed for 30 days can still be collected weeks later, and stopping it early takes a cancel transaction from my side.

If you sell through x402, what do you set maxTimeoutSeconds to?
