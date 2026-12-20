---
title: "Can a stablecoin payment be reversed or charged back?"
title_tag: "Can a stablecoin payment be reversed or charged back?"
description: "Can a stablecoin payment be reversed or charged back? What USDC's terms, Stripe, x402, the GENIUS Act and an escrow design say, including when an AI agent pays."
published: 2026-12-13
last_checked: 2026-12-19
read_more:
  - /writing/agent-payments-who-gets-the-money-back/
  - /writing/your-agents-approval-record-belongs-at-the-bank/
  - /writing/cashing-out-100-usdc-took-2-minutes/
  - /writing/signed-but-unbound-who-can-redeem-an-agents-payment/
  - /trackers/agent-payment-security/
---

Usually not. A USDC payment on chain can't be undone by the sender, and Circle, its issuer, says it "does not have the ability to reverse or recall any transaction once initiated". That holds whether a person or an AI agent paid. There's no card-style chargeback: a refund is a new payment the seller chooses to send.

## What the sources say

- **The issuer can't reverse it.** Circle's USDC terms, last updated October 15, 2026, say "USDC transactions are not reversible." When USDC goes to someone else's address, "such transaction is irreversible and Circle does not have the ability to reverse or recall any transaction once initiated" ([Circle USDC terms](https://www.circle.com/legal/usdc-terms)).
- **It can block an address.** Circle "reserves the right to block the transfer of USDC to and from an address on chain as permitted under the blocklisting policy", and it may freeze USDC held at addresses it custodies ([Circle USDC terms](https://www.circle.com/legal/usdc-terms)). Under the GENIUS Act, signed July 18, 2025, a permitted issuer may issue payment stablecoins "only if the issuer has the technological capability to comply, and will comply, with the terms of any lawful order". A lawful order comes from a court or a federal agency and "requires a person to seize, freeze, burn, or prevent the transfer of payment stablecoins issued by the person" ([Public Law 119-27, sections 2(16) and 4(a)(6)(B)](https://www.govinfo.gov/content/pkg/PLAW-119publ27/html/PLAW-119publ27.htm)). That is an order from a court or agency, not a customer's dispute.
- **No chargeback, but refunds.** Stripe accepts USDC and lists dispute support for stablecoin payments as "No". Its terms say stablecoin transactions "cannot be cancelled, modified, or reversed once submitted to Stripe". A seller can still refund: "the refund goes back as stablecoins in the customer's original wallet" ([Stripe docs](https://docs.stripe.com/payments/stablecoin-payments); [Stripe terms](https://stripe.com/legal/stablecoin-payments)).
- **A card works differently.** To protect your rights, the CFPB says you must send "a written billing error notice to the card company within 60 calendar days after the charge appeared on your statement" ([CFPB](https://www.consumerfinance.gov/ask-cfpb/how-do-i-dispute-a-charge-on-my-credit-card-bill-en-61/)). How that works when an agent buys the wrong thing with a card is on [a separate page](/answers/how-do-disputes-work-when-an-ai-agent-buys-the-wrong-thing/).
- **x402, a standard agents use to pay.** Its basic scheme "is a push payment—irreversible once executed". A refund means the seller sends a new transfer back ([x402 FAQ](https://github.com/x402-foundation/x402/blob/main/docs/faq.md)). Coinbase's agent documentation says: "Settled x402 payments are irreversible and recorded on Base." ([Coinbase](https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp)) More on [how x402 works](/answers/what-is-x402-and-how-does-an-ai-agent-pay-with-it/).

## Adding refunds on purpose

- **Escrow with a referee.** Circle's research team released Refund Protocol in April 2025, starting from the point that "Stablecoin payments, however, have no refund or chargeback mechanisms." It is a smart contract that holds a payment for a set period and lets an arbiter allow "refunds to an address specified up front by the payer". The arbiter "does not have the ability to send funds to an address of their choosing" ([Circle](https://www.circle.com/blog/refund-protocol-non-custodial-dispute-resolution-for-stablecoin-payments)).
- **Escrow inside x402.** Two x402 schemes hold the money before the seller takes it. In [batch-settlement](https://github.com/x402-foundation/x402/blob/main/specs/schemes/batch-settlement/scheme_batch_settlement_evm.md), the seller can refund the part of a deposit it hasn't claimed, and the payer can withdraw that part alone after a delay the seller sets, from 15 minutes to 30 days. In [auth-capture](https://github.com/x402-foundation/x402/blob/main/specs/schemes/auth-capture/scheme_auth_capture.md), the seller can void a hold or refund what it captured before a refund deadline, and the payer can reclaim a hold the seller never captured once the capture deadline passes. Neither lets the payer force back money the seller has already collected. How this compares with cards and bank transfers is in my [report on who gets your money back](/writing/agent-payments-who-gets-the-money-back/).
- **Not audited, with a known flaw.** The protocol's code page warns of a flaw in its early-withdrawal function that lets an arbiter drain other users' payments, says "A fix is in development", and says the code "has not been audited" ([GitHub](https://github.com/circlefin/refund-protocol)).

## My own test

My test agent pays in test USDC on a test network. It has a cap, and anything over it waits for my approval. But once a seller I approved collects a signed payment for the wrong thing, nothing in my code can pull it back ([Dec 12 post](https://www.linkedin.com/feed/update/urn:li:activity:7537522992466112512/)). What my checks stop, they stop before the signature: [an address nobody approved](/attacks/#unlisted-payee), [payments split to stay under the cap](/attacks/#split-under-the-cap) and [a permission that never runs out](/attacks/#permission-without-expiry).

## My view

In my prototype, every rule in the agent's mandate runs in my own code before the agent signs anything ([Nov 21 post](/writing/signed-but-unbound-who-can-redeem-an-agents-payment/)). And if your product holds stablecoins for customers, decide now what you'd do for one who gets frozen by mistake ([Nov 2 issue](/writing/cashing-out-100-usdc-took-2-minutes/)).
