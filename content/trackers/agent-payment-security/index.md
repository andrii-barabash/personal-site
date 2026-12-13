---
title: "AI agent payment security: who proves the yes, who can stop it"
title_tag: "AI agent payment security: who proves the yes, who can stop it"
description: "Sixteen ways an AI agent can pay, compared on proof of approval, signing keys, reuse, a tricked agent, the stop outside it and the record. Checked monthly."
summary: "Sixteen products and protocols that let an AI agent pay, compared on what proves you said yes, who holds the key, who can stop a payment and the record."
first_published: 2026-12-14
last_checked: 2026-12-13
report: agent-payments-who-proves-the-yes
read_more:
  - /writing/signed-but-unbound-who-can-redeem-an-agents-payment/
  - /writing/your-agents-approval-record-belongs-at-the-bank/
  - /writing/build-note-six-attacks-against-my-own-payout-prototype/
  - /trackers/agent-spending-limits/
---

*A cross-section of 16 products and protocols that let an AI agent pay, 14 from the US and 2 outside it for contrast, compared on six security questions: what proves you said yes, who holds the signing key, whether an approval can be reused, what happens if the agent is tricked, who can stop a payment from outside the agent, and whether anyone else can check the record. Every cell comes from the company's or project's own page, terms, documentation or specification, and the table is re-checked against those sources on the second Sunday of each month, starting January 10, 2027. "Not stated" means the source is silent, not that the feature doesn't exist. This page describes what the sources say. It isn't legal advice.*

## What the table shows

- **Eight of the 16 describe a check the person must pass to say yes, though not always for each payment:** a biometric (ChatGPT Wallet, Link), a passkey or another issuer method (Visa Intelligent Commerce), a bank's one-time code (Visa CLI), an email code (Circle), a mandate signed with the user's key (AP2, Verifiable Intent) or a mandate in the bank app (the UK pilot). Gemini, Coinbase, American Express and the Agentic Commerce Protocol describe an approval without saying how it is proven. At both US banks the agent's word is the proof: Citi and Wells Fargo count whatever the agent does as yours. In x402 the only signature is the agent's own.
- **Only Visa CLI and Circle say the agent never holds the key that moves the money.** In x402 the agent's own wallet signs, and in AP2 and Verifiable Intent the agent can sign the last step itself. Nine of the 16 don't say who holds a signing key: ChatGPT Wallet, Gemini, Link, American Express, Citi, Wells Fargo, Coinbase, the UK pilot and the RBI guidance.
- **The payment is single-use in eight rows, but the permission behind it often isn't.** ChatGPT Wallet, Link, Visa CLI, Visa Intelligent Commerce, x402 and the Agentic Commerce Protocol use each credential or signature once, Verifiable Intent rejects a reused mandate, and AP2 binds a closed mandate to one checkout. Six describe a standing permission instead: a Gemini task (up to 14 days), Circle's 28-day sessions, Coinbase's connection, the UK mandate, and at Citi and Wells Fargo, no end until you act.
- **Four put a tricked or overreaching agent's payment on the customer:** Citi, Wells Fargo ("manipulated inputs"), Circle (its terms name "prompt injection") and Link (purchases you didn't intend aren't refunded). American Express is the only one planning to cover an agent's error, and its page describes that as in the future. AP2 is the only protocol that names prompt injection: it calls preventing it "infeasible" and caps the damage with the mandate.
- **The protocols leave your own off switch to someone else.** AP2 puts revocation by the user outside the spec, Verifiable Intent 0.1 defines no revocation, and x402 and the Agentic Commerce Protocol describe no stop. In Visa Intelligent Commerce, cancelling an instruction is the agent's call; the stop that doesn't need the agent is the issuer or Visa revoking the token. Citi and Wells Fargo can cut an agent off, but neither watches it for you, and at Wells Fargo revoking it is your job. The RBI asks for a stop "independently of the AI Agent", in guidance it calls voluntary.
- **Only two rows describe a signed record of what the person approved: AP2 and Verifiable Intent, both early versions of protocols.** Visa keeps the encrypted instruction for disputes, and anyone can check Visa CLI's signatures. x402, Coinbase and Circle put the payment itself on a public chain, which shows what was paid, not what was approved. ChatGPT Wallet and Gemini keep their own records. Neither US bank describes one: Citi's own records "will be conclusive", and Wells Fargo tells you to keep evidence that you revoked the agent.

## The table

### AI assistants and wallets (US)

| Product | Proof you said yes | Who holds the signing key | Can an approval be reused | If the agent is tricked | A stop outside the agent | A record someone else can check |
|---|---|---|---|---|---|---|
| **OpenAI ChatGPT Wallet** (US, Plus and Pro)[^openai-wallet][^openai-wallet-help][^openai-wallet-terms][^openai-dots-faq] | A biometric check for each purchase: approving "requires biometric verification, such as Face ID or Touch ID". The terms also let you "grant ChatGPT the authority to approve each purchase in advance" | Not stated. The payment network provides a payment token | No. A new token "for each use", and the approval covers only "the merchant, items or services, amount, card, recipient, delivery details". A material change needs a new approval | For dots in general: planted content "does not grant permission on its own", and the safeguards "do not eliminate" the risk | Your card issuer "decides whether to authorize the transaction". OpenAI may "block a transaction" or suspend Wallet; you can remove a card | Kept by OpenAI, the agent's provider: "the purchase details, the confirmation screen, and your approval". Signed: not stated |
| **Google Gemini purchases** (US, adults, personal accounts)[^gemini][^gemini-tasks][^google-virtual-cards] | By default you confirm, then "select Pay with G Pay". With confirmation off, Gemini buys "without notifying you to confirm first" | Not stated. A card saved in Google Wallet, sometimes as a virtual card number | One task, limited to the merchants listed, a budget "up to $1000" and an expiry within 14 days | Google's tasks page: planted instructions may mislead an agent, and the safeguards "don't guarantee protection against all risks" | Cancel the task or delete the schedule. A virtual card can be suspended or cancelled by "the card issuer" | Receipts in Google Wallet, kept by Google, which "do not replace official receipts from the merchant". Signed: not stated |
| **Stripe Link agent wallet** (US and four other countries)[^link-faq][^link-help] | A biometric check for every spend request: "passkey, FaceID, or Touch ID". It is "only an approval of the proposed spend amount" | Not stated. Card details are "never shared with the agent or merchants" | No. Each approved request gets "a one-time card" with a maximum amount | You bear the agent's wrong choice: purchases "that you didn't intend" aren't refunded. A charge without your biometric approval can be | Disconnect the agent in the Link app: open requests and virtual cards "will expire". You can also dispute through your bank | Link, the wallet, keeps an "action log" in your transaction history. Signed: not stated |

### Card networks (US)

| Product | Proof you said yes | Who holds the signing key | Can an approval be reused | If the agent is tricked | A stop outside the agent | A record someone else can check |
|---|---|---|---|---|---|---|
| **Visa CLI** (US Visa cards; "in sandbox today", per its docs)[^visa-how][^visa-card][^visa-limits][^visa-identity][^visa-lifecycle][^visa-turnkey][^visa-wallet] | Your bank confirms the card "with a one-time code". Then every payment waits for your approval, unless you turn on paying alone, "one tap that your wallet signs" | Not the agent: "They get signatures, not keys." The agent's identity key "is held by Visa" | No. Each signed request "expires within minutes and carries a one-time value", and an approved operation "pays once" | Designed for it: "An agent can't raise its own limit or approve itself." The check "runs where your approval is verified, not inside the app" | You pause or revoke the agent, and its key is withdrawn from the Visa Agent Directory. Visa's daily cap refuses a payment "even if you approve it" | Yes: "anyone can check their signatures" in the directory, and Visa "reads the result from the chain" |
| **American Express** (agentic commerce page; its specifications are "still under development")[^amex] | Planned: agents "transact only after explicit approval of a purchase intent". How the approval is captured: not stated | Not stated | Not stated | Planned cover for "charges related to AI agent error", when a purchase "deviates from the Card Member-authenticated purchase intent" | Spend controls and active purchase intents in the American Express App. Amex may "suspend or limit agent-based purchases" | Amex captures the purchase intent "to support authentication, authorization, and disputes". Signed or open to others: not stated |

### Banks (US)

| Product | Proof you said yes | Who holds the signing key | Can an approval be reused | If the agent is tricked | A stop outside the agent | A record someone else can check |
|---|---|---|---|---|---|---|
| **Citi** (online agreement, section H, November 2026)[^citi] | None described. Citi "will consider any access and actions taken by the agent as authorized by You" | Not stated. The agent uses your online credentials | No limit described. Credentials you give an agent count as yours even if "further shared, leaked, or otherwise distributed" | You bear it, including actions that "exceed the authority granted by you". Citi won't investigate actions that "conflict with any prompts" you gave | Citi may "limit, prevent, suspend or terminate" any outside agent. Monitoring it is "your responsibility and not Citi's" | None described for agents. Citibank's own records "will be conclusive" unless there is substantial evidence otherwise (section I) |
| **Wells Fargo** (online access agreement, section 15, effective November 24, 2026)[^wells-fargo] | The agent's own instructions: they are "deemed to have been initiated and authorized directly by you, without further verification" | Not stated | Yes, until you revoke the agent and notify the bank | You carry "manipulated inputs" and the agent "exceeding the authority granted by you". The bank does "not monitor, screen, or review AI Agent activities" | The bank may "limit, prohibit, prevent, suspend, or terminate" an agent's access, or require you to register agents. You revoke it yourself and tell the bank | None described. You "should retain evidence" that you revoked the agent |

### Stablecoin and crypto (US)

| Product | Proof you said yes | Who holds the signing key | Can an approval be reused | If the agent is tricked | A stop outside the agent | A record someone else can check |
|---|---|---|---|---|---|---|
| **Coinbase for Agents**[^coinbase] | You approve what the agent can do when you connect it, and "Coinbase checks that approval on every call". Per-trade confirmation only in the official ChatGPT plugin | Not stated for payments. The command-line tool uses an API key on your machine | Yes: the connection stands until revoked. Order limits are optional: "If you set no limits, orders aren't capped" | Limits hold: "Your prompt can't change them, and neither can the agent." No tool "can withdraw crypto or cash" | Revoke the connection in your Coinbase security settings, delete the API key, or set a limit to 0 | Settled x402 payments are "recorded on Base"; orders are in Coinbase's own history. A signed record of your approval: not stated |
| **Circle Agent Wallets**[^circle][^circle-wallets][^circle-auth][^circle-policies][^circle-terms] | A one-time email code to sign in, and "a second email OTP" to change a spending policy. Payments "may occur without real-time human review" | Split between you and Circle ("2-of-2 MPC"); key shares "are never exposed to the agent" | Yes, within caps. "Sessions last 28 days"; caps per transaction, day, week and month, by default "100 USDC per month" | On you: the terms name "prompt injection", and Circle "has no ability to verify" whether a request with valid credentials was yours. Policies reject requests over a limit | The wallet rejects requests "that exceed a limit or violate an address rule", and Circle may "reject, delay, or suspend" requests. A pause switch for you: not stated | Transactions go on chain, and the wallet shows a history. A signed record of your approvals: not stated |

### Protocols that carry the approval

| Product | Proof you said yes | Who holds the signing key | Can an approval be reused | If the agent is tricked | A stop outside the agent | A record someone else can check |
|---|---|---|---|---|---|---|
| **Google's Agent Payments Protocol (AP2)** (version 0.2, April 2026)[^ap2-spec][^ap2-flows][^ap2-security][^ap2-impl][^ap2-mandate] | A mandate the user signs on a "Trusted Surface" after "authentication (e.g., biometric) and consent". When the agent acts alone, "the closed Mandates are signed by an Agent key" | Depends on the setup: "A standalone User Wallet, or Issuer application", or the agent provider's own key | A closed mandate is bound to one checkout. An open mandate can be reused within its limits; an expiry is only "RECOMMENDED" | Assumes it will happen: preventing prompt injection "is infeasible", so mandate checks keep the worst case "strictly bounded" | Credential providers, networks or processors "MAY reject" overlapping mandates or "invalidate previously issued payment tokens". Revocation by the user is outside the spec | Yes: signed mandates and signed receipts give "a non-repudiable picture" |
| **Mastercard Verifiable Intent** (draft 0.1, February 2026, "Maintained by Mastercard")[^vi-readme][^vi-security] | The user's key signs the delegation, and implementations "SHOULD require user confirmation before signing". It "binds a key, not a person" | Your device, a platform or agent service holding it in a server-side key store, or both. The agent signs its own last step | Short-lived: about 15 minutes for a confirmed purchase, 24 hours to 30 days for one the agent completes alone. "Reject if already used." Bound to a merchant and amount limits | The agent "cannot exceed the delegated authority", but version 0.1 can't detect misbehavior "within authorized bounds" | No revocation in version 0.1; expiry is the main limit. Issuers keep "card-level cancellation, account suspension" | Yes: a signed chain "that any dispute investigator can independently verify" |
| **Visa Intelligent Commerce and Trusted Agent Protocol**[^visa-vic-concepts][^visa-vic-apis][^visa-tap-spec] | You authenticate each purchase instruction, "including through Visa Payment Passkey or other issuer-approved methods" | The passkey is created on your device. The agent signs its requests "using a private key" | Each cryptogram is "one-time use with a 72-hour lifespan". Instructions expire after 30 days by default in the US | Prompt injection: not stated. The agent "can only request payment credentials and complete checkout within the set instruction parameters" | The issuer or Visa Token Service "can revoke a consumer's provisioned token independently of instruction or mandate state". Cancelling an instruction is the agent's call, and issued credentials "remain valid" | Visa keeps the encrypted instruction in its "Intent Repository" for disputes, and each credential call needs a fresh agent signature |
| **x402** (x402 Foundation, a Linux Foundation project)[^x402-faq][^x402-exact] | The buyer's signature on each payment: every payload is "signed by the buyer". For an agent, that is its own wallet. A person's approval: not stated | The agent's own wallet. To "Do agents need wallets?" the answer is "Yes" | No, in the basic scheme: "One-time use", within a time window, for the exact amount. The facilitator "cannot modify the amount or destination" | Not stated | Not stated. A basic payment is "irreversible once executed" | Yes: payments are "settled directly onchain" |
| **Agentic Commerce Protocol** (OpenAI and Stripe; beta)[^acp-arch][^acp-security][^acp-payments][^acp-handlers][^acp-openapi] | The buyer authorizes payment "within the agent interface". A signed proof of approval: not stated | No key for the buyer. Agent and seller use "bearer tokens", and the seller's payment provider creates the payment token | No: "only one_time is supported", for one merchant, with "temporal and monetary limits" | Not stated | The payment provider enforces the token's limits. A stop for the buyer or their bank: not stated | Partly: the payment provider keeps a "Clear record of credential creation and usage". A record of the buyer's approval: not stated |

### Outside the US, for contrast

| Product | Proof you said yes | Who holds the signing key | Can an approval be reused | If the agent is tricked | A stop outside the agent | A record someone else can check |
|---|---|---|---|---|---|---|
| **UK: Lloyds and NatWest pilot with TrueLayer and Papa Johns** (FCA sandbox)[^truelayer] | A mandate authorised "within the user's bank app" | Not stated | Yes, by design: set up once, with limits "per merchant or over specific time periods" | The limit set with the bank "cannot be exceeded by any AI agent" | The bank "declines anything above" the limit, and the customer can cancel the mandate "from their banking app at any time" | Not stated |
| **India: Reserve Bank of India guidance** (December 10, 2026; voluntary; for regulated entities, not specific to payments)[^rbi] | Not stated. Entities should set "clear boundaries for actions undertaken autonomously and those requiring human approval" | Not stated | Not stated. An agent's permissions "should be limited to what is necessary for the authorised purpose" | Entities should detect "attempts to cause an AI System to operate beyond its intended boundaries", and stay "fully accountable to its customers" | "Effective means to intervene, override, suspend or terminate the system independently of the AI Agent" (paragraph 142), including "an appropriate kill-switch mechanism" | Signed or kept by a third party: not stated. Entities should keep information "sufficient to support investigation" |

## What changed

### December 14, 2026

- First published, with [the report](/writing/agent-payments-who-proves-the-yes/) of the same date, which also covers post-quantum dates and this month's research. Every source was read on December 13, 2026.

## How this is checked

- One row per product or protocol, six questions per row, each answered only from its own announcement, help page, terms, documentation or specification. Quoted words are checked against a saved copy of each source.
- The whole table is re-checked against its sources on the second Sunday of each month, starting January 10, 2027. The date at the top is the last full check, and "What changed" lists each change, newest first.
- "Not stated" means the source is silent. A company may describe the feature somewhere not read here.
- A protocol is in the table only if its own documents answer at least three of the six questions.
- Several rows are not live products: Visa CLI's docs call it a sandbox, American Express describes plans, the UK row is a pilot, the India row is guidance, and the protocols are specifications that products build on.
- Mastercard's own pages on Verifiable Intent didn't load, so that row rests on the specification's repository, which says it is maintained by Mastercard.
- Left out on December 13: Microsoft's Copilot Checkout (its launch pages answer none of the six questions) and Walmart's Agent Profile (to keep the table to 16 rows).

## Sources

[^openai-wallet]: OpenAI, "Introducing ChatGPT Wallet" (Nov 13, 2026), read Dec 13, 2026: https://openai.com/index/introducing-chatgpt-wallet/
[^openai-wallet-help]: OpenAI help, "Making purchases with ChatGPT Wallet" (updated Dec 12, 2026), read Dec 13, 2026: https://help.openai.com/en/articles/20001654-making-purchases-with-chatgpt-wallet
[^openai-wallet-terms]: OpenAI, "ChatGPT Wallet terms" (effective Nov 12, 2026), read Dec 13, 2026: https://openai.com/policies/chatgpt-wallet-terms/
[^openai-dots-faq]: OpenAI help, "Dots privacy, security, and safety FAQs" (updated Dec 12, 2026), read Dec 13, 2026: https://help.openai.com/en/articles/20001529-dots-privacy-security-and-safety-faqs
[^gemini]: Google, "Make purchases & payments with Gemini Apps", read Dec 13, 2026: https://support.google.com/gemini/answer/18891937?hl=en
[^gemini-tasks]: Google, "Manage your tasks & workflows in Gemini Apps", read Dec 13, 2026: https://support.google.com/gemini/answer/17094507?hl=en
[^google-virtual-cards]: Google Pay help, "Use virtual cards to pay online or in apps", read Dec 13, 2026: https://support.google.com/googlepay/answer/11234179?hl=en
[^link-faq]: Link, "Link agent wallet FAQ", read Dec 13, 2026: https://support.link.com/questions/link-agent-wallet-faq
[^link-help]: Link, "Help with Link agentic purchases", read Dec 13, 2026: https://support.link.com/questions/help-with-link-agentic-purchases
[^visa-how]: Visa CLI, "How it works", read Dec 13, 2026: https://app.visacli.sh/docs/how-it-works
[^visa-card]: Visa CLI, "Your Visa card" (updated Nov 27, 2026), read Dec 13, 2026: https://app.visacli.sh/docs/your-visa-card
[^visa-limits]: Visa CLI, "Limits and approvals" (updated Nov 18, 2026), read Dec 13, 2026: https://app.visacli.sh/docs/limits-and-approvals
[^visa-identity]: Visa CLI, "Agent identity" (updated Nov 20, 2026), read Dec 13, 2026: https://app.visacli.sh/docs/agent-identity
[^visa-lifecycle]: Visa CLI, "Agent lifecycle" (updated Nov 18, 2026), read Dec 13, 2026: https://app.visacli.sh/docs/agent-lifecycle
[^visa-turnkey]: Visa CLI, "Visa CLI on Turnkey" (updated Nov 18, 2026), read Dec 13, 2026: https://app.visacli.sh/docs/partners/case-studies/visa-cli-on-turnkey
[^visa-wallet]: Visa CLI, "Wallet and OUSD" (updated Nov 18, 2026), read Dec 13, 2026: https://app.visacli.sh/docs/wallet-and-ousd
[^amex]: American Express, "Agentic Commerce Experiences", read Dec 13, 2026: https://www.americanexpress.com/en-us/company/agentic-commerce/
[^citi]: Citi Online User Agreement, sections H and I (updated November 2026), read Dec 13, 2026: https://www.citi.com/tandc/view-printable-version
[^wells-fargo]: Wells Fargo Online Access Agreement, section 15 (effective Nov 24, 2026), read Dec 13, 2026: https://www.wellsfargo.com/online-banking/online-access-agreement/
[^coinbase]: Coinbase, "Coinbase MCP" documentation, read Dec 13, 2026: https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp
[^circle]: Circle, "Introducing Circle Agent Stack" (May 11, 2026), read Dec 13, 2026: https://www.circle.com/blog/introducing-circle-agent-stack-financial-infrastructure-for-the-agentic-economy
[^circle-wallets]: Circle docs, "Agent Wallets", read Dec 13, 2026: https://developers.circle.com/agent-stack/agent-wallets
[^circle-auth]: Circle docs, "Authenticate an agent wallet", read Dec 13, 2026: https://developers.circle.com/agent-stack/agent-wallets/wallet-operations/authenticate
[^circle-policies]: Circle docs, "Set spending policies", read Dec 13, 2026: https://developers.circle.com/agent-stack/agent-wallets/wallet-operations/custom-policies
[^circle-terms]: Circle, "Agent Platform Terms of Use" (May 11, 2026), read Dec 13, 2026: https://agents.circle.com/terms-of-use
[^ap2-spec]: AP2, "Agentic Payment Protocol (v0.2)" specification, read Dec 13, 2026: https://ap2-protocol.org/ap2/specification/
[^ap2-flows]: AP2 documentation, flows, read Dec 13, 2026: https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/flows.md
[^ap2-security]: AP2 documentation, security and privacy considerations, read Dec 13, 2026: https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/security_and_privacy_considerations.md
[^ap2-impl]: AP2 documentation, implementation considerations, read Dec 13, 2026: https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/implementation_considerations.md
[^ap2-mandate]: AP2 documentation, payment mandate, read Dec 13, 2026: https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/payment_mandate.md
[^vi-readme]: Verifiable Intent, README (draft v0.1), read Dec 13, 2026: https://github.com/agent-intent/verifiable-intent
[^vi-security]: Verifiable Intent, "Security Model and Threat Analysis" (0.1-draft, Feb 18, 2026), read Dec 13, 2026: https://github.com/agent-intent/verifiable-intent/blob/main/spec/security-model.md
[^visa-vic-concepts]: Visa Developer, Visa Intelligent Commerce concepts, read Dec 13, 2026: https://developer.visa.com/docs/visa-intelligent-commerce/concepts
[^visa-vic-apis]: Visa Developer, Visa Intelligent Commerce agent APIs and workflows, read Dec 13, 2026: https://developer.visa.com/docs/visa-intelligent-commerce/vic-agent-apis-and-workflows
[^visa-tap-spec]: Visa Developer, Trusted Agent Protocol specifications, read Dec 13, 2026: https://developer.visa.com/docs/trusted-agent-protocol/trusted-agent-protocol-specifications
[^x402-faq]: x402 Foundation, FAQ, read Dec 13, 2026: https://github.com/x402-foundation/x402/blob/main/docs/faq.md
[^x402-exact]: x402 Foundation, "Scheme: exact on EVM", read Dec 13, 2026: https://github.com/x402-foundation/x402/blob/main/specs/schemes/exact/scheme_exact_evm.md
[^acp-arch]: Agentic Commerce Protocol, architecture, read Dec 13, 2026: https://www.agenticcommerce.dev/docs/concepts/architecture
[^acp-security]: Agentic Commerce Protocol, security, read Dec 13, 2026: https://www.agenticcommerce.dev/docs/concepts/security
[^acp-payments]: Agentic Commerce Protocol, payments reference, read Dec 13, 2026: https://www.agenticcommerce.dev/docs/reference/payments
[^acp-handlers]: Agentic Commerce Protocol, payment handlers RFC (draft), read Dec 13, 2026: https://github.com/agentic-commerce-protocol/agentic-commerce-protocol/blob/main/rfcs/rfc.payment_handlers.md
[^acp-openapi]: Agentic Commerce Protocol, delegate payment API (spec 2026-04-17), read Dec 13, 2026: https://github.com/agentic-commerce-protocol/agentic-commerce-protocol/blob/main/spec/2026-04-17/openapi/openapi.delegate_payment.yaml
[^truelayer]: TrueLayer, "Papa Johns & TrueLayer complete first agentic UK Pay by Bank payment" (Dec 2, 2026), read Dec 13, 2026: https://truelayer.com/newsroom/papa-johns-truelayer-agentic-pay-by-bank/
[^rbi]: Reserve Bank of India, "Guidance on Responsible Adoption of Artificial Intelligence (RAAI Guidance) in the Financial Sector, 2026" (Dec 10, 2026), read Dec 13, 2026: https://rbi.org.in/Scripts/NotificationUser.aspx?Id=13782&Mode=0
