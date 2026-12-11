---
title: "Where should an AI agent's spending limit be enforced?"
title_tag: "Where should an AI agent's spending limit be enforced?"
description: "Why an AI agent's spending limit belongs where the money sits, at the bank, card or wallet, and which products already enforce it there. With sources."
published: 2026-12-11
last_checked: 2026-12-11
read_more:
  - /writing/your-ai-agents-limit-belongs-where-the-money-sits/
  - /writing/papa-johns-ai-agent-paid-by-bank-the-bank-held-the-limit/
  - /writing/your-ai-agents-now-have-limits-in-three-places/
  - /trackers/agent-spending-limits/
---

Outside the agent, where the money sits: at the bank, card network or wallet that moves the payment, so the agent's instructions can't change the limit and only the account holder can raise it. Coinbase, Circle, a UK bank pilot and Visa's CLI sandbox already check limits there. A limit kept only in the agent's instructions is the weak spot.

## The evidence

- **Coinbase.** "Coinbase enforces these controls on its servers. Your prompt can't change them, and neither can the agent." ([Coinbase](https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp))
- **Visa CLI** (a sandbox). Visa "checks every payment against your settings before anything is signed". "That check runs where your approval is verified, not inside the app", and "An agent can't raise its own limit or approve itself." ([Visa CLI](https://app.visacli.sh/docs/limits-and-approvals))
- **Circle.** "Policies are enforced at the wallet layer" ([Circle](https://www.circle.com/blog/introducing-circle-agent-stack-financial-infrastructure-for-the-agentic-economy)).
- **A UK bank pilot.** With Lloyds and NatWest, the customer sets a spending limit with their bank, "which cannot be exceeded by any AI agent", and the bank declines anything above it ([TrueLayer](https://truelayer.com/newsroom/papa-johns-truelayer-agentic-pay-by-bank/)).
- **Citi and Wells Fargo.** Their terms name no limit for an agent you connect, and Wells Fargo says "we do not monitor, screen, or review AI Agent activities" ([Wells Fargo](https://www.wellsfargo.com/online-banking/online-access-agreement/), [Citi](https://www.citi.com/tandc/view-printable-version), [tracker](/trackers/agent-spending-limits/)).
- **Totals across agents.** Each product sees only its own slice. Payments from different agents still land at a card issuer or a bank, so that's where I'd want a total across all of them to live ([Dec 1 issue](/writing/your-ai-agents-now-have-limits-in-three-places/)).
- **My own test.** In my payout prototype the agent "never sees a key or the mandate, and code checks each payment against the mandate before signing" ([build note, Nov 30](/writing/build-note-the-agent-stopped-at-my-limit/)).

## My view

If my bank holds me to what an agent does, I want my cap set at the bank or the card before I connect anything ([Nov 17 issue](/writing/your-ai-agents-limit-belongs-where-the-money-sits/)). In the UK pilot, if the agent gets an order wrong, the damage stops at the limit the customer set with their bank ([Nov 28 post](/writing/papa-johns-ai-agent-paid-by-bank-the-bank-held-the-limit/)).
