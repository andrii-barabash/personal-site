---
title: "Can two AI agents overspend a shared budget?"
description: "Two payments raced one budget in my test and both were signed. Why an AI agent's spending limit has to count payments still in flight, and how the fix works."
published: 2026-12-11
last_checked: 2026-12-11
read_more:
  - /writing/build-note-a-spending-limit-has-to-count-payments-in-flight/
  - /writing/build-note-six-attacks-against-my-own-payout-prototype/
  - /writing/your-ai-agents-limit-belongs-where-the-money-sits/
  - /trackers/agent-spending-limits/
---

Yes, if the budget counts a payment only once it's signed. In my test, two 60-cent payments started at the same moment against 80 cents left, and both were signed. The fix holds the amount the moment the checks pass, so the second payment is refused. A limit has to count payments still in flight.

## The evidence

- **The question.** Cooraez Keshvani, founder of RT.APP, asked whether a shared budget holds when two agents each see $80 left and both start a $60 order ([Break my agent 1](https://www.linkedin.com/feed/update/urn:li:activity:7536770596169424897/), December 10, 2026).
- **Before the fix.** In my stablecoin payout prototype, a payment counted against the budget only once it was signed, and the check and the signing were a few network calls apart. I wrote the attack as a test first: 80 cents left, and two 60-cent payments started at the same moment. Both were signed.
- **After the fix.** The amount is held the moment the checks pass, under a lock on the payment log, and freed only if the payment fails or its authorization expires. The second payment is refused with nothing signed and waits for my approval, like any payment over what's left. The 24-hour cap and two batch payouts started together are covered the same way. The attack is blocked in the tests, and the prototype itself runs on a test network with test USDC ([attack catalog](/attacks/#shared-budget-race)).
- **What the fix doesn't cover.** My lock covers one machine and one log file. Across several servers, the hold would have to go in the same database write as the check (my reply under the [same note](https://www.linkedin.com/feed/update/urn:li:activity:7536770596169424897/)).
- **Budgets shared by several agents.** Visa CLI, a sandbox today, allows "up to 25 agents at the moment" on one card, and Visa "may also cap what all your agents spend together in a day". It "checks every payment against your settings before anything is signed" ([Visa CLI](https://app.visacli.sh/docs/limits-and-approvals), [your Visa card](https://app.visacli.sh/docs/your-visa-card)). Coinbase caps an agent's orders over a rolling 24 hours, and "Coinbase enforces these controls on its servers" ([Coinbase for Agents](https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp)). Neither page says how two payments started at the same moment are counted.

## My view

A spending limit has to count the payments still in flight, not only the ones that finished ([Break my agent 1](https://www.linkedin.com/feed/update/urn:li:activity:7536770596169424897/)). And it belongs in the payment step the agent calls, not in its instructions ([Nov 17 issue](/writing/your-ai-agents-limit-belongs-where-the-money-sits/)).
