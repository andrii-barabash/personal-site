---
title: "Build note: my agent asks before a seller's price jumps"
title_tag: "Build note: my agent asks before a seller's price jumps"
description: "A spending cap is a fixed number. My test agent now stops and asks me when a seller asks for more than five times what I declared or approved for it."
date: 2027-01-04
type: build-note
original: "TODO(Andrii): the LinkedIn post link, after posting on Jan 4"
sources:
  - "Coinbase, \"Coinbase MCP\" documentation, read Jan 1, 2027: https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp"
  - "ACHIVX x402 Payment Scanner, USDC on Base, Dec 21 to 28, 2026: https://x402scan.achivx.com"
---

Coinbase lets you cap an AI agent that trades from your account at a maximum per order and a maximum per rolling 24 hours. My test agent pays sellers, and its limits were fixed caps too. Under a fixed cap, a seller that has charged 40 cents twenty times can charge $6 the next time, as long as $6 is under the cap.

Last week I added a check for that to my test agent. Each seller has a trusted amount, and only my signature sets it: the usual price I declare when I sign the agent's spending limit, or the largest payment to that seller I approved one by one. Above five times that, and above 10 cents, the agent stops and asks me.

On Thursday I ran the matching check for payouts I start myself, on a test network. A payout of 5.000001 test USDC against a limit of 5 waited for me, including when I passed the flag that skips confirmations. On Friday I ran the agent's check. My test seller raised its price from 1 cent to 50, and the agent didn't pay until I approved it.

Setting up the run turned up a bug before I signed anything. The screen that asks for my signature would have said 10 cents could go out unasked. The real number was 25, because of a 5-cent payment I'd approved in December.

What the agent pays by itself never raises its own limit, however long ago it paid.

The five-times figure is borrowed. In one week of agent payments on Base, the ACHIVX x402 Payment Scanner counted 27 jumps that large among 55,508 payments to a recipient the payer had already paid at least three times. Rinat Rishatovich shared the data and suggested the figure. The rule grew out of suggestions from Ben McAlilly and John Panagis.

If your agent had paid a seller 40 cents twenty times and the seller asked for $6, would you want it to pay, ask you or refuse?
