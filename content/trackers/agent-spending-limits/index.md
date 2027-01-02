---
title: "AI agent spending limits: who holds the limit"
description: "Sixteen products that let an AI agent pay, compared on approval, spending limits, where the limit is enforced, the off switch and who pays. Checked monthly."
summary: "Sixteen products that let an AI agent pay or trade, compared on approval, spending limits, where the limit sits, the off switch, the record and who pays for a mistake."
first_published: 2026-12-06
last_checked: 2027-01-01
report: agent-payments-who-holds-the-limit
read_more:
  - /writing/your-ai-agents-limit-belongs-where-the-money-sits/
  - /writing/papa-johns-ai-agent-paid-by-bank-the-bank-held-the-limit/
  - /writing/your-ai-agents-now-have-limits-in-three-places/
---

*A cross-section of 16 products that let an AI agent pay or trade for you, 13 in the US and 3 outside it for contrast. Every cell comes from the company's own page, terms or documentation, and the whole table is re-checked against those sources every month. The two PayPal rows were added on December 26, 2026. "Not stated" means the source is silent, not that the feature doesn't exist.*

## What the table shows

- **Nine of the 13 US products still want a yes for every purchase, or don't say.** ChatGPT Wallet, Stripe's Link and PayPal's Agent Wallet ask you to approve each purchase. Only four let an agent act on its own inside limits you set: Google's Gemini, Visa CLI, Coinbase (through a custom connection) and Circle. Gemini is the only consumer assistant in this set whose page says you can switch the per-purchase confirmation off.
- **Six of the 13 US products describe a limit you can set:** Gemini (a budget up to $1,000 and a 14-day expiry), Walmart, PayPal's Agent Wallet (which kind isn't stated), Visa CLI (still a sandbox), Coinbase and Circle. Mastercard and American Express describe limits in their frameworks without consumer-facing detail. OpenAI and Stripe say limits are planned.
- **The limit sits in a different place almost every time:** a Gemini task, your Walmart account, Visa, Coinbase's servers, the Circle wallet. Nothing in these sources adds your agents' limits up across products.
- **No US bank in this set holds a limit for the agent you connect.** Citi's and Wells Fargo's terms give you no agent limit and treat what the agent does as authorized by you. Citi's terms also caution customers against using outside agents, and Wells Fargo's apply "if and when" it permits them. The only bank-held limit here is in a UK pilot involving Lloyds and NatWest, where the bank checks each agent payment against a limit the customer set with their bank.
- **No US product here clearly covers an agent's wrong purchase today.** Citi, Wells Fargo, Coinbase, Circle and Link each say the customer is responsible. Link's purchase protections through Muse cover damage, loss, price drops and returns, not the agent's choice. American Express has promised to cover a registered agent's error, and its own page still describes that as in the future. In the UK and parts of Europe, PayPal says it "may cover you" when Muse's "material error or omission" gets you the wrong item. PayPal's US help center didn't have that page on December 26, 2026.
- **The off switch is documented in half.** Gemini (per task), Visa CLI, Coinbase, Link, both PayPal products, Wells Fargo (by notifying the bank) and the UK pilot say how to stop an agent. For ChatGPT Wallet, Copilot, Walmart, Mastercard, American Express and Circle, the sources don't.

## The table

### AI assistants and stores (US)

| Product | Approval | Limits you can set | Where the limit sits | Off switch | Record | Who pays for a mistake |
|---|---|---|---|---|---|---|
| **OpenAI ChatGPT Wallet** (US; Pro since Nov 13, Plus as of Dec 2)[^openai-wallet][^openai-dots-more] | Every purchase, with "a security check such as Face ID or a fingerprint scan". Approval in advance is planned | None today. Spending limits, categories and time periods are planned, no date | Not stated | Not stated for payments | "Each approval creates a clear record of the purchase" | Not stated. You keep your card's protections "for eligible disputes" |
| **Google Gemini purchases** (US, adults, personal accounts)[^gemini] | Confirmation is on by default. You can turn it off, and then Gemini "automatically completes the transaction when your conditions are met" | A budget "up to $1000", an expiry within 14 days, and a list of merchants | Not stated. Payment runs through Google Wallet, sometimes with a virtual card number | Tell Gemini to cancel the task, or delete the schedule | Receipts in Google Wallet with merchant, amount, date and payment method | Not stated |
| **Microsoft Copilot Checkout** (US)[^copilot] | The shopper buys inside the chat. Whether each purchase is confirmed: not stated | Not stated | Not stated | Not stated | Not stated | Not stated. "Merchants stay the merchant of record" |
| **Walmart Agent Profile** (used with Meta's Muse)[^walmart] | You can "approve purchases". Whether every purchase needs it: not stated | "You can set spending limits". The kind is not stated | In your Walmart account | Not stated | Purchase history shows "which purchases were made by your agent" | Not stated. "Walmart's return policy still applies" |
| **Stripe Link agent wallet** (US and four other countries; used by Muse, Grok Bot, Instinct)[^link-faq][^stripe-link] | Every purchase: "You approve the spend request for the amount of every purchase" | None you set. A spending limit applies that "resets daily" and "can't be increased". Budgets are planned | With Link | Disconnect the agent under Connected Apps; open requests and cards expire | An "action log within your Link transaction history" | "You are responsible for all purchases your agent makes". Purchases through Muse may qualify for Link's purchase protections (damage, lost items, price drops, returns); an agent's wrong choice is not listed |
| **PayPal Agent Wallet** (PayPal's US site; early access, "Pricing and availability to be confirmed")[^paypal-wallet][^paypal-agents] | Every purchase: "The buyer confirms the total of each purchase in your app", meaning the app that runs the agent. PayPal doesn't ask again at checkout | "Buyers set spending limits", says PayPal's product page. The kinds are not stated, and its developer guide doesn't mention them | For a spending limit: not stated. Each approved purchase gets a single-use PayPal token that "only works for that merchant, amount, currency, and transaction time window" | "The buyer can remove the link at any time" | Not stated for the buyer. The agent's app can log how each purchase ended, but "Sending it to PayPal isn’t live yet" | Eligible purchases have PayPal's Purchase Protection. An agent's wrong choice: not stated |

### Card networks (US)

| Product | Approval | Limits you can set | Where the limit sits | Off switch | Record | Who pays for a mistake |
|---|---|---|---|---|---|---|
| **Visa CLI** (sandbox, US Visa cards)[^visa-card][^visa-limits] | "By default it asks you before every payment". With "Spends without asking" on, "the agent spends within its spending limit without asking you" | A total per agent: "The most the agent can spend in all". Visa "may also cap" what all your agents spend in a day. Up to 25 agents per card | With Visa: it "checks every payment against your settings before anything is signed" | You can pause or revoke: "A paused or revoked agent can't start payments" | Not stated | Not stated |
| **Mastercard Agent Pay** (framework paper, Sep 2026)[^mastercard] | Proof of "what a consumer or business approved, including the item, budget, and timing". Per purchase or in advance: not stated | "Budgets, categories, time windows, and conditions" | Agent Controls put the limits "into the transaction flow itself". Which party enforces: not stated | Not stated. A widened limit is described as "reversible" | "Tamper-resistant proof of exactly what a consumer or business approved" | Not stated. Disputes use the recorded proof as evidence |
| **American Express** (agentic commerce page)[^amex] | Described as the goal, not a live feature: agents "transact only after explicit approval of a purchase intent" | Planned "spend and intent controls". The kinds are not stated | To be managed in the American Express app. Where it is enforced: not stated | Not stated. A list of registered agents is "coming soon" | Not stated | Amex Agent Purchase Protection would cover "charges related to AI agent error" for registered agents on US credit cards. The page describes it as in the future |

### Banks (US)

| Product | Approval | Limits you can set | Where the limit sits | Off switch | Record | Who pays for a mistake |
|---|---|---|---|---|---|---|
| **Citi** (online agreement, section H, Nov 2026; customers are "cautioned against" using outside agents)[^citi] | Not stated | None for an agent | Nowhere | Citi can block any outside agent "at any time without notice". How you revoke one: not stated | Not stated | You. Agent actions count as authorized by you, even ones that "exceed the authority granted by you", "except as otherwise permitted under applicable law". Agents Citi provides are excluded |
| **Wells Fargo** (online access agreement, effective Nov 24, 2026; applies "if and when we permit the use of such agents")[^wells-fargo] | Not stated. Your agent's actions "are deemed to have been initiated and authorized directly by you, without further verification" | None for an agent | Nowhere | The bank may limit or end an agent's access. You revoke it by notifying the bank, and until then you remain responsible | Not stated | You. "Your use of any AI Agent is AT YOUR OWN RISK" |

### Stablecoin and crypto (US)

| Product | Approval | Limits you can set | Where the limit sits | Off switch | Record | Who pays for a mistake |
|---|---|---|---|---|---|---|
| **Coinbase for Agents**[^coinbase] | Depends on the connection. The official plugin has you confirm each trade; a custom connection allows trading "without approving each trade individually" | A maximum per order and a maximum over a rolling 24 hours. "If you set no limits, orders aren't capped" | "Coinbase enforces these controls on its servers" | Set a limit to 0 to pause all agent orders, or disconnect the agent | Order history. No separate agent log is described | "You are solely responsible for reviewing and authorizing any trades" |
| **Circle Agent Wallets**[^circle] | Payments "may occur without real-time human review", inside permissions you set | "Time-bound USDC spending limits", plus allowlists and blocklists of addresses | "Policies are enforced at the wallet layer" | Not stated | Not stated | "Users are solely responsible for their use of these tools" |

### Outside the US, for contrast

| Product | Approval | Limits you can set | Where the limit sits | Off switch | Record | Who pays for a mistake |
|---|---|---|---|---|---|---|
| **UK: Lloyds and NatWest pilot with TrueLayer and Papa Johns** (FCA sandbox)[^truelayer] | In advance: "The customer sets up the mandate once" | "Spending limits per merchant or over specific time periods" | At the bank: "the customer sets a spending limit with their bank". The bank declines anything above the limit | Cancel the mandate "with their merchant or from their banking app at any time" | Not stated | Not stated |
| **PayPal in Meta's Muse** (UK and "participating European markets"; announced Dec 17, 2026)[^paypal-muse][^paypal-muse-help] | Every purchase: the agent "cannot make any payments on your behalf without your approval of each payment". An approval covers "that specific order" and expires if the purchase isn't made right away | None described | With PayPal, one purchase at a time: "a single-use virtual card for that order limited to the approved amount" | Disconnect the agent in PayPal's settings, under "Linked Businesses" | Each purchase shows in your PayPal Activity, with an email receipt | PayPal's Buyer Protection "may apply". PayPal adds that it "may cover you" when an eligible item doesn't arrive or is "significantly different from what you purchased because of Muse’s material error or omission". Its UK user agreement (October 12, 2026) doesn't mention AI agents |
| **India: UPI, planned Unified Agent Protocol** (reported by Reuters, Sep 1, 2026; not confirmed by NPCI in that report)[^india] | Planned: small payments without approving each one | Customers would set rules for when and how much. Today banks cap a Reserve Pay block at 10,000 rupees for up to 90 days | Planned on UPI's existing features, UPI Circle and Reserve Pay | Not stated | Planned: "audit trails", per unnamed sources in a Reuters report | A liability framework is planned; no details |

## What changed

### January 1, 2027

- **Re-read: Visa CLI.** Its "Limits and approvals" page changed after December 11. The setting that lets an agent pay alone is now called "Spends without asking", and the page no longer describes a per-payment threshold: with the setting on, "the agent spends within its spending limit without asking you". Two cells changed. The page was read on January 1, 2027.
- **Monthly check.** Every quoted passage in the table was looked for, word for word, in its source as it stood on January 1, 2027. All were found except the two Visa CLI passages above. No other cell changed.

### December 26, 2026

- **Added: two PayPal rows.** PayPal Agent Wallet, in early access on PayPal's US site, and PayPal in Meta's Muse, in the UK and parts of Europe. PayPal's pages were read on December 26, 2026. The other rows were last checked on December 11.
- **Changed with them.** This page said American Express was the only one to promise cover for an agent's error. PayPal's UK help page now says PayPal may cover some errors Muse makes.

### December 11, 2026

Every source was re-read and every cell compared with it.

- **Corrected.** India, Record: this cell said "Not stated", but the Reuters report says the planned protocol would include audit trails. It was wrong when first published. The report carries the same correction, with a dated note.
- **Made exact.** ChatGPT Wallet, Approval: Face ID and a fingerprint are OpenAI's examples of the security check, not the only options. Wells Fargo, Approval: the quote now comes from section 15, which covers your own agent; the earlier quote came from a clause about agents used by people you authorize on your accounts.
- **Sources.** TrueLayer's announcement moved to a new address and is now dated December 2, 2026. The Wells Fargo link now goes to the bank's current agreement, which has the same AI agent terms, effective November 24, 2026. OpenAI's help page on dots was renamed, moved and no longer mentions Wallet, so the Wallet row no longer cites it. That page now says a dot's purchases with a card you've saved on a merchant's website can be approved in advance; Wallet purchases still need a security check each time ([OpenAI help, "Dots privacy, security, and safety FAQs"](https://help.openai.com/en/articles/20001529-dots-privacy-security-and-safety-faqs)).
- **Unchanged.** Every other cell still matches its source, including the quoted words. Coinbase updated its documentation on December 7, 2026, and its cells still hold.

### December 6, 2026

- First published as a report, which stays online as it was, apart from the dated correction to its India row on December 11, 2026.

## How this is checked

- One row per product, six questions per row, each answered only from the company's own announcement, help page, terms or documentation. The India row is the exception: it rests on a Reuters report, and it is marked.
- Once a month every source is re-read and every cell compared with it, quoted words included. The date at the top is the last full check, and "What changed" lists each change, newest first.
- "Not stated" means the source is silent. A company may offer the feature and describe it somewhere not read here.
- Visa CLI is in a sandbox, PayPal's Agent Wallet is in early access, the UK bank row is a pilot and the India row is a plan. They are in the table because they show where a limit can sit, not because everyone can use them today.
- Left out: X Money (no primary page found on agent limits, December 6) and PayPal's terms for merchants paid with its agents' one-time cards (the published file was still an empty page on December 26).

## Sources

[^openai-wallet]: OpenAI, "Introducing ChatGPT Wallet" (Nov 13, 2026): https://openai.com/index/introducing-chatgpt-wallet/
[^openai-dots-more]: OpenAI, "Bringing dots to more people in ChatGPT" (Dec 2, 2026): https://openai.com/index/bringing-dots-to-more-people-in-chatgpt/
[^gemini]: Google, "Make purchases & payments with Gemini Apps": https://support.google.com/gemini/answer/18891937?hl=en
[^copilot]: Microsoft, retail announcement with Copilot Checkout (Jan 8, 2026): https://news.microsoft.com/source/2026/01/08/microsoft-propels-retail-forward-with-agentic-ai-capabilities-that-power-intelligent-automation-for-every-retail-function/
[^walmart]: Walmart, Black Friday deals with Meta Muse (Nov 24, 2026): https://corporate.walmart.com/news/2026/11/black-friday-deals-with-meta-muse
[^link-faq]: Link agent wallet FAQ: https://support.link.com/questions/link-agent-wallet-faq
[^stripe-link]: Stripe, "Helping personal agents shop more intelligently and reliably with Link" (Sep 29, 2026): https://stripe.com/blog/helping-personal-agents-shop-more-intelligently-and-reliably-with-link
[^paypal-wallet]: PayPal, "PayPal Agent Wallet", read December 26, 2026: https://www.paypal.ai/agent-wallet
[^paypal-agents]: PayPal Developer, "PayPal Wallet for Agents overview" (updated November 17, 2026), read December 26, 2026: https://developer.paypal.com/limited-release/wallet-for-agents/overview
[^visa-card]: Visa CLI, "Your Visa card" (updated Nov 27, 2026): https://app.visacli.sh/docs/your-visa-card
[^visa-limits]: Visa CLI, "Limits and approvals", read Jan 1, 2027: https://app.visacli.sh/docs/limits-and-approvals
[^mastercard]: Mastercard, "Trust for agentic commerce" white paper (Sep 2026): https://www.mastercard.com/content/dam/mccom/shared/news-and-trends/stories/2026/trust-for-agentic-commerce-white-paper/Trust%20for%20agentic%20commerce%20white%20paper.pdf
[^amex]: American Express, agentic commerce: https://www.americanexpress.com/en-us/company/agentic-commerce/
[^citi]: Citi Online User Agreement, section H: https://www.citi.com/tandc/view-printable-version
[^wells-fargo]: Wells Fargo Online Access Agreement, section 15 (effective Nov 24, 2026): https://www.wellsfargo.com/online-banking/online-access-agreement/
[^coinbase]: Coinbase for Agents documentation: https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp
[^circle]: Circle, "Introducing Circle Agent Stack" (May 11, 2026): https://www.circle.com/blog/introducing-circle-agent-stack-financial-infrastructure-for-the-agentic-economy
[^truelayer]: TrueLayer, "Papa Johns & TrueLayer complete first agentic UK Pay by Bank payment" (Dec 2, 2026): https://truelayer.com/newsroom/papa-johns-truelayer-agentic-pay-by-bank/
[^paypal-muse]: PayPal UK, "Shoppers Can Now Pay With PayPal In Muse, from Meta, With No Extra Setup for Merchants" (December 17, 2026), read December 26, 2026: https://www.paypal.com/uk/brc/article/paypal-in-meta-muse
[^paypal-muse-help]: PayPal UK help, "Meta Muse: PayPal Now Available as a Payment Option", read December 26, 2026: https://www.paypal.com/uk/cshelp/article/meta-muse-paypal-now-available-as-a-payment-option-help1421
[^india]: Reuters via Deccan Chronicle, India's planned agent payments on UPI (Sep 1, 2026): https://www.deccanchronicle.com/amp/technology/india-preparing-framework-to-let-ai-agents-make-small-upi-payments-without-approval-1983986
