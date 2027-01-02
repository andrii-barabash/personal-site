---
title: "How do spending limits for AI agents work?"
description: "How spending limits for agentic payments work in Gemini, Coinbase, Visa CLI, Circle, Walmart and a UK bank pilot: what you can cap, and who checks each payment."
published: 2026-12-11
last_checked: 2026-12-11
read_more:
  - /trackers/agent-spending-limits/
  - /writing/your-ai-agents-limit-belongs-where-the-money-sits/
  - /writing/your-ai-agents-now-have-limits-in-three-places/
  - /writing/build-note-the-agent-stopped-at-my-limit/
---

You set a cap, and each payment is checked against it. What you can cap differs: one payment, a day, a total, a list of merchants, an expiry. So does who checks: Visa in its CLI sandbox, Coinbase's servers, a Circle wallet or, in a UK pilot, your bank. Gemini and Walmart don't say who runs the check.

## The evidence

- **Google Gemini.** A budget "up to $1000", a task that expires within 14 days, and a list of merchants. With confirmation switched off, Gemini "automatically completes the transaction when your conditions are met" ([Google](https://support.google.com/gemini/answer/18891937?hl=en)).
- **Walmart.** With Meta's Muse, "You can set spending limits" in an Agent Profile inside your Walmart account. The kind of limit isn't stated ([Walmart](https://corporate.walmart.com/news/2026/11/black-friday-deals-with-meta-muse)).
- **Coinbase.** "you set a maximum per order and a maximum per rolling 24 hours", and "Coinbase enforces these controls on its servers". "If you set no limits, orders aren't capped", and "A limit of 0 pauses all agent orders" ([Coinbase](https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp)).
- **Visa CLI** (a sandbox). A total for each agent. It asks before every payment unless you turn on "Spends without asking"; then "the agent spends within its spending limit without asking you". Visa "may also cap" what all your agents spend together in a day, and it "checks every payment against your settings before anything is signed" ([Visa CLI](https://app.visacli.sh/docs/limits-and-approvals)). A card can have up to 25 agents ([Visa CLI](https://app.visacli.sh/docs/your-visa-card)).
- **Circle.** "time-bound USDC spending limits", plus allowlists and blocklists of addresses. "Policies are enforced at the wallet layer" ([Circle](https://www.circle.com/blog/introducing-circle-agent-stack-financial-infrastructure-for-the-agentic-economy)).
- **A UK bank pilot.** The customer sets "spending limits per merchant or over specific time periods" with their bank, and "The bank checks every payment against the customer's limits and declines anything above it" ([TrueLayer](https://truelayer.com/newsroom/papa-johns-truelayer-agentic-pay-by-bank/)).
- **Not yet.** OpenAI says that "Over time" it expects ChatGPT Wallet users to set limits such as "spending limits, purchase categories, or time periods", with no date ([OpenAI](https://openai.com/index/introducing-chatgpt-wallet/)). Link sets its own limit, which "resets daily" and "can't be increased" ([Link](https://support.link.com/questions/link-agent-wallet-faq)).
- **No one adds them up.** Each product sees only its own limit. An agent that shops at Walmart and another that pays from your bank have two limits that never talk to each other ([Dec 1 issue](/writing/your-ai-agents-now-have-limits-in-three-places/)).
- **My own test.** My payout prototype has a cap per payout and one rolling 24-hour total of 50 test USDC across all payees. In a test of six payouts of 9 to one address, each fit under the 10-unit cap per payout, and the total refused the sixth ([Dec 1 issue](/writing/your-ai-agents-now-have-limits-in-three-places/)).

## My view

If you're building an agent that pays, put the cap in the payment step the agent calls, not in its instructions, and let only the account holder raise it ([Nov 17 issue](/writing/your-ai-agents-limit-belongs-where-the-money-sits/)).
