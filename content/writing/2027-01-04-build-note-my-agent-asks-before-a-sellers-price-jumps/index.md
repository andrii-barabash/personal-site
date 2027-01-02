---
title: "Build note: my agent asks before a seller's price jumps"
title_tag: "Build note: my agent asks before a seller's price jumps"
description: "A spending cap is a fixed number. My test agent now stops and asks me when a seller asks for five times what I declared or approved for it."
date: 2027-01-04
type: build-note
original: "TODO(Andrii): the LinkedIn post link, after posting on Jan 4"
sources:
  - "Coinbase, \"Coinbase MCP\" documentation, read Jan 1, 2027: https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp"
  - "ACHIVX x402 Payment Scanner, USDC on Base, Dec 21 to 28, 2026: https://x402scan.achivx.com"
---

Coinbase lets you cap what an AI agent spends per order and per rolling 24 hours. Caps like that are fixed numbers. A seller that has charged 40 cents twenty times can charge $6 the next time, as long as $6 is under the cap.

Last week my test agent got a check for that. Each seller has a trusted amount, and only my signature sets it: the usual price I declare when I sign the agent's spending limit, or the largest payment to that seller I approved one by one. Above five times that, the agent stops and asks me.

I ran it on a test network on Thursday and Friday. A payout one millionth of a dollar over its limit waited for me, including when I passed the flag that skips confirmations. Then my test seller raised its price from 1 cent to 50. The agent didn't pay until I approved it.

The run caught a bug before I signed anything. The screen that asks for my signature said 10 cents could go out unasked. The real number was 25, because of a payment I'd approved in December.

What the agent pays by itself never raises its own limit, however long ago it paid.

The five-times figure is borrowed. In one week of agent payments on Base, the ACHIVX x402 Payment Scanner counted 27 jumps that large among 55,508 payments to a seller the payer had already paid three times or more. Ben McAlilly and John Panagis pushed me toward the rule, and Rinat Rishatovich shared the data.

If your agent had paid a seller 40 cents twenty times and the seller asked for $6, would you want it to pay, ask you or refuse?
