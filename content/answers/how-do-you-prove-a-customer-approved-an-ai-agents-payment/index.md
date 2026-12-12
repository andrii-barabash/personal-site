---
title: "How do you prove a customer approved an AI agent's payment?"
title_tag: "How do you prove a customer approved an AI agent's payment?"
description: "What counts as proof that a customer approved an AI agent's payment: signed approvals, Mastercard's Verifiable Intent, and why the agent's own log isn't enough."
published: 2026-12-11
last_checked: 2026-12-11
read_more:
  - /writing/your-agents-approval-record-belongs-at-the-bank/
  - /writing/signed-but-unbound-who-can-redeem-an-agents-payment/
  - /trackers/agent-spending-limits/
---

With a record the customer's own approval created, such as a signed mandate or a biometric check, kept where the agent can't change it. The agent's own log isn't enough: in my test, deleting one line left nothing to find. A copy of each approval belongs with a second party, such as the bank or the card issuer.

## The evidence

- **New York is asking.** The Department of Financial Services [asked on December 3, 2026](https://www.dfs.ny.gov/industry-guidance/industry-letters/il20261203-Request-for-Information-Regarding-Consumer-Facing-Agentic-AI) how a consumer's authorization to an agent "is documented, transmitted, and maintained as evidence of permission to act", and what controls show it "has not been modified without the consumer's express consent". It calls being able "to confirm and evidence that a transaction was approved by a human" an essential function. Responses are due February 16, 2027.
- **Mastercard.** Its Verifiable Intent framework, in a September 2026 white paper, describes "tamper-resistant proof of exactly what a consumer or business approved, including the item, budget, and timing", and its dispute tools use "intent evidence, and audit trails" ([white paper](https://www.mastercard.com/content/dam/mccom/shared/news-and-trends/stories/2026/trust-for-agentic-commerce-white-paper/Trust%20for%20agentic%20commerce%20white%20paper.pdf)).
- **OpenAI.** In ChatGPT Wallet, each purchase needs "a security check such as Face ID or a fingerprint scan", and "Each approval creates a clear record of the purchase the user authorized the agent to make." ([OpenAI](https://openai.com/index/introducing-chatgpt-wallet/))
- **American Express.** One aim of its agent work is to "Ensure Card Member purchase intent is accurately captured to support authentication, authorization, and disputes." ([American Express](https://www.americanexpress.com/en-us/company/agentic-commerce/))
- **A signature isn't the whole mandate.** In a preprint that isn't peer reviewed, researchers at the University of Notre Dame found that of 26,653 sampled USDC authorizations redeemed on Base, 98.7% "followed a path that any holder of the signature could redeem". The token contract "enforces the fields the wallet signs", not the rest of the agent's mandate ([arXiv](https://arxiv.org/abs/2611.25821)).
- **My own test.** My payout prototype checks each signed approval against my public key and reads everything else from its payment log. I ran seven attacks on that evidence and it caught six. The seventh deleted a line from the log, and the report had nothing left to find ([Dec 8 issue](/writing/your-agents-approval-record-belongs-at-the-bank/)).

## My view

I don't think that proof can sit only with whoever runs the agent. A copy of the signed approval belongs with a second party, such as the bank or the card issuer, so deleting a line on my laptop doesn't erase it ([Dec 8 issue](/writing/your-agents-approval-record-belongs-at-the-bank/)).
