---
title: "Who holds the record of what an AI agent was allowed to do?"
title_tag: "Who holds the record of what an AI agent was allowed to do?"
description: "Who keeps the record of what you let an AI agent do: your bank, the wallet or the agent's company? What 13 US products say, and where a copy belongs."
published: 2026-12-12
last_checked: 2026-12-12
read_more:
  - /writing/your-agents-approval-record-belongs-at-the-bank/
  - /writing/bank-of-america-may-treat-what-your-ai-agent-does-as-yours/
  - /trackers/agent-spending-limits/
  - /trackers/bank-terms-for-ai-agents/
---

Not the bank, in the products I track. Of 13 US products, OpenAI and Mastercard describe a record of what was approved, and Link, Walmart, Google and Coinbase a history of what happened. The other seven, Citi and Wells Fargo among them, describe none. Bank of America's terms from January 25, 2027 say you must track what your agent does.

## What the products say

From my [tracker of AI agent spending limits](/trackers/agent-spending-limits/), which compares 16 products on their own pages. I re-read OpenAI's, Link's, Walmart's and Google's pages on December 12, 2026. Mastercard's and Coinbase's were last read on December 11.

- **OpenAI.** In ChatGPT Wallet, "Each approval creates a clear record of the purchase the user authorized the agent to make." ([OpenAI](https://openai.com/index/introducing-chatgpt-wallet/))
- **Mastercard.** Its Verifiable Intent framework, in a September 2026 white paper, describes "tamper-resistant proof of exactly what a consumer or business approved", and its dispute tools use that proof as evidence ([white paper](https://www.mastercard.com/content/dam/mccom/shared/news-and-trends/stories/2026/trust-for-agentic-commerce-white-paper/Trust%20for%20agentic%20commerce%20white%20paper.pdf)).
- **Stripe's Link.** You can review what your agent did "in the action log within your Link transaction history" ([Link](https://support.link.com/questions/link-agent-wallet-faq)).
- **Walmart.** You can check your purchase history "to see which purchases were made by your agent" ([Walmart](https://corporate.walmart.com/news/2026/11/black-friday-deals-with-meta-muse)).
- **Google.** Receipts for purchases made by Gemini are in Google Wallet, and they "include the merchant name, amount, date, and payment method" ([Google](https://support.google.com/gemini/answer/18891937?hl=en)).
- **Coinbase.** Your order history; no separate log of the agent's actions is described ([Coinbase](https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp)).
- **None described** by Microsoft's Copilot Checkout, PayPal's Agent Wallet, Visa CLI, American Express, Circle, Citi or Wells Fargo.

## What bank terms say

From my [tracker of bank terms for AI agents](/trackers/bank-terms-for-ai-agents/). I re-read these three agreements on December 12, 2026. They put the record-keeping on you.

- **Bank of America.** From January 25, 2027, you "must track any access, actions or instructions made through any AI Agent", and in a disputed transaction the bank may ask what instructions you gave the agent ([agreement, section 1.C](https://www.bankofamerica.com/content/documents/agreement/OBSAUpdateEN.pdf)).
- **Wells Fargo.** The bank says it does "not monitor, screen, or review AI Agent activities". Revoking an agent is your job, and "You should retain evidence of such revocation and provide such evidence to us, at our request." ([agreement, section 15](https://www.wellsfargo.com/online-banking/online-access-agreement/))
- **U.S. Bank.** An automated tool "should identify itself as an Automated Tool, clearly label the traffic it generates", and stop or limit what it does when the bank says so ([agreement](https://www.usbank.com/caas/digital-services-agreement.html)). That lets the bank see which traffic comes from an agent.

## Elsewhere

- **A platform that keeps it out of the agent's reach.** AWS announced AgentCore payments on November 29, 2026, with Stripe, PayPal and Amazon Pay. "Every charge requires the buyer's approval of the exact items and total, and AgentCore payments keeps a signed record of that approval that the agent can't change." ([AWS](https://aws.amazon.com/about-aws/whats-new/2026/11/agentcore-payments-agentic-e-commerce/))
- **New York is asking.** The Department of Financial Services [asked on December 3, 2026](https://www.dfs.ny.gov/industry-guidance/industry-letters/il20261203-Request-for-Information-Regarding-Consumer-Facing-Agentic-AI) how a consumer's authorization to an agent is "documented, transmitted, and maintained as evidence of permission to act". Responses are due February 16, 2027.
- **Korea.** On December 1, 2026, 17 organizations, among them the KFTC payments clearing house, KB Kookmin Bank and KB Kookmin Card, signed an agreement in Seoul to build checks on an AI agent's identity and on the authority a customer hands it. That authority is the record this page is about ([Financial News, in Korean](https://www.fnnews.com/news/202612021042595794)).
- **My own test.** My payout prototype checks each signed approval against my public key and reads everything else from its payment log. When I deleted a line from that log, the report had nothing left to find ([Dec 8 issue](/writing/your-agents-approval-record-belongs-at-the-bank/)). What counts as proof is on [a separate page](/answers/how-do-you-prove-a-customer-approved-an-ai-agents-payment/).

## My view

I don't think the customer should be the one keeping that log ([Dec 11 post](https://www.linkedin.com/feed/update/urn:li:activity:7537139985238556673/)). A copy of the signed approval belongs with a second party, such as the bank or the card issuer, so deleting a line on my laptop doesn't erase it ([Dec 8 issue](/writing/your-agents-approval-record-belongs-at-the-bank/)).
