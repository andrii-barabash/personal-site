---
title: "What is x402 and how does an AI agent pay with it?"
description: "What x402 is and how an AI agent pays with it: the 402 response, the signed payment, the facilitator, who runs the standard, and when a payment can't be undone."
published: 2026-12-12
last_checked: 2026-12-12
read_more:
  - /writing/signed-but-unbound-who-can-redeem-an-agents-payment/
  - /writing/give-your-ai-agent-a-card-not-your-login/
  - /writing/build-note-a-seller-asked-for-30-days-my-agent-signed-60-seconds/
  - /writing/most-x402-listings-ask-for-a-five-minute-payment-window/
  - /trackers/agent-spending-limits/
---

x402 is an open standard for HTTP payments, created at Coinbase and now governed under the Linux Foundation. A server answers with "402 Payment Required" and its price. The agent signs a payment, for example in USDC, and resends the request. The server or a facilitator settles it on chain. In the basic scheme, a settled payment can't be reversed.

## How it works

- **The status code.** RFC 9110, the HTTP standard, says "The 402 (Payment Required) status code is reserved for future use." ([RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html#name-402-payment-required))
- **What x402 adds.** It "enables services to charge for access to their APIs and content directly over HTTP", so clients can pay "without accounts, sessions, or credential management" ([x402 introduction](https://github.com/x402-foundation/x402/blob/main/docs/introduction.md)).
- **The steps.** The server answers with 402 and a `PAYMENT-REQUIRED` header listing what it accepts. The agent picks one option, signs a payment and sends the request again with a `PAYMENT-SIGNATURE` header. The server checks the payment itself or through a facilitator, settles it, and returns what was asked for ([x402 README](https://github.com/x402-foundation/x402/blob/main/README.md)). The FAQ says: "Agents follow the same flow as humans" ([x402 FAQ](https://github.com/x402-foundation/x402/blob/main/docs/faq.md)).
- **What the agent signs.** For USDC on chains like Base, the default is a signed transfer authorization (EIP-3009). The facilitator "pays the gas, but the Client (user) controls the exact flow of funds via cryptographic signatures", and it "cannot modify the amount or destination" ([exact scheme on EVM](https://github.com/x402-foundation/x402/blob/main/specs/schemes/exact/scheme_exact_evm.md)).
- **Where it runs.** The FAQ's table lists Base and Solana as live networks, for any ERC-20 or SPL token, and links to a longer list ([x402 FAQ](https://github.com/x402-foundation/x402/blob/main/docs/faq.md)).

## Who runs it

- **Created at Coinbase.** Coinbase Developer Platform "are the creators of the standard", but it is an open protocol under the Apache-2.0 license, and "you don't need any Coinbase products to use it" ([x402 FAQ](https://github.com/x402-foundation/x402/blob/main/docs/faq.md)).
- **Now a Linux Foundation project.** On July 14, 2026 the Linux Foundation announced the operational launch of the x402 Foundation, "a new open-governance body formed to steward the x402 protocol", and "the completed contribution of the x402 protocol by Coinbase" ([announcement](https://x402.org/linux-foundation-announces-operational-launch-of-x402-foundation-to-standardize-internet-native-payments-for-ai-agents-and-applications/)).
- **Technical decisions.** The technical steering committee lists Coinbase, Cloudflare and Stripe ([TSC](https://github.com/x402-foundation/x402/blob/main/TSC.md)).
- **Business decisions.** The governing board handles "marketing, business oversight, and budget decisions", and makes no technical decisions beyond working with that committee. It lists 18 organizations, chaired by AWS: American Express, Visa, Mastercard, PayPal, Stripe, Circle, Google, Cloudflare, Shopify, Adyen, Fiserv, Block, Ripple, MoonPay, Solana, the Stellar Foundation and the Monad Foundation. The technical committee's chair sits with it as liaison ([governing board](https://x402.org/governing-board/)).

## What it doesn't do

- **Undo a payment.** "The exact scheme is a push payment—irreversible once executed." A refund means the seller sends a new transfer back; the batch-settlement scheme defines refunds from escrow ([x402 FAQ](https://github.com/x402-foundation/x402/blob/main/docs/faq.md)). Coinbase's agent documentation says: "Settled x402 payments are irreversible and recorded on Base." ([Coinbase](https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp))
- **Hold your budget.** In Coinbase's agent tools, Coinbase "enforces server-side payment limits on x402 requests". It warns that a budget you give the agent in a prompt "is an instruction, not a server-enforced limit" ([Coinbase](https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp)). Why a budget has to count payments still in flight is on [a separate page](/answers/can-two-ai-agents-overspend-a-shared-budget/), and so is [how to cut an agent off](/answers/how-do-you-revoke-an-ai-agents-permission-to-pay/).
- **Check the rest of the agent's mandate.** In a preprint that isn't peer reviewed, researchers at the University of Notre Dame found that of 26,653 sampled USDC authorizations redeemed on Base, 98.7% "followed a path that any holder of the signature could redeem". "The token contract enforces the fields the wallet signs." Of the authorizations they could decode, 97.8% were submitted by a registered x402 facilitator ([arXiv](https://arxiv.org/abs/2611.25821)). I wrote about it in my [Nov 21 post](/writing/signed-but-unbound-who-can-redeem-an-agents-payment/).

## My own test

On November 20, 2026, an agent in my test project paid 1 cent of test USDC over x402 on Base Sepolia, the test network of Coinbase's Base. It never sent a transaction. It only signed an approval, which whoever held it could have submitted for up to 60 seconds, though only to the payee and for the amount the agent signed ([Nov 21 post](/writing/signed-but-unbound-who-can-redeem-an-agents-payment/); [project page](/projects/stablecoin-payout-prototype/)). What I tried against the prototype, and what held, is in [the attack catalog](/attacks/).

## My view

In my prototype, every rule in the agent's mandate runs in my own code before the agent signs anything. Once the approval exists, nothing on chain looks at the mandate again ([Nov 21 post](/writing/signed-but-unbound-who-can-redeem-an-agents-payment/)). If you build x402 or other signed-approval payments, check the agent's mandate in the contract or service that receives the money ([Nov 24 issue](/writing/give-your-ai-agent-a-card-not-your-login/)).
