---
title: "What is an AP2 payment mandate, and how does AP2 work?"
title_tag: "What is an AP2 payment mandate, and how does AP2 work?"
description: "What an AP2 Payment Mandate is, how it pairs with a Checkout Mandate, who signs it, what happened to Cart and Intent Mandates, and what AP2 leaves out."
published: 2026-12-14
last_checked: 2026-12-14
read_more:
  - /writing/signed-but-unbound-who-can-redeem-an-agents-payment/
  - /writing/agent-payments-who-proves-the-yes/
  - /trackers/agent-payment-security/
  - /writing/build-note-the-agent-stopped-at-my-limit/
---

In the Agent Payments Protocol (AP2), created at Google, a Payment Mandate is signed proof that an AI agent may pay for one particular checkout. The wallet, the network and the merchant's payment processor check it before the payment goes through. Either you sign it, or the agent signs within limits you signed earlier. A Checkout Mandate covers what's bought.

## How AP2 works

- **Two mandates, two checks.** Version 0.2 "defines two Mandate types: Checkout Mandate and Payment Mandate". The Checkout Mandate gives the merchant "cryptographic proof that the Shopping Agent is authorized to purchase the Checkout that it has assembled". The Payment Mandate gives "the Credential Provider, Network, and Merchant Payment Processor cryptographic proof that the Shopping Agent is authorized to pay for a particular Checkout" ([AP2 specification](https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/specification.md)). The Credential Provider is "like a digital wallet" ([AP2 glossary](https://github.com/google-agentic-commerce/AP2/blob/main/docs/glossary.md)).
- **Tied to one checkout.** The merchant signs the checkout, and the Payment Mandate "is bound to a particular Checkout using the cryptographic hash of the Checkout JWT" ([AP2 specification](https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/specification.md)). The specification's example of a closed Payment Mandate holds a transaction ID, the payee, the amount and the payment instrument ([Payment Mandate](https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/payment_mandate.md)).
- **A receipt for every answer.** Once the merchant's payment processor "has accepted or rejected the Payment Mandate, a signed Payment Receipt MUST be returned" ([AP2 specification](https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/specification.md)).
- **Any payment method.** AP2 is "a payment-agnostic protocol", for an agent "using a credit card or transacting with stablecoins" ([AP2 FAQ](https://github.com/google-agentic-commerce/AP2/blob/main/docs/faq.md)). How it sits next to x402 and Mastercard's Verifiable Intent is on [a separate page](/answers/how-do-x402-ap2-and-verifiable-intent-differ/).

## Who signs: you or the agent

- **Open and closed.** A closed mandate is "bound to a particular action with a Verifier". An open mandate "has not yet been bound to a particular action" and carries constraints for the closed one ([AP2 glossary](https://github.com/google-agentic-commerce/AP2/blob/main/docs/glossary.md)).
- **You're present.** "The User directly sees the closed Checkout and approves it and its payment explicitly", on a Trusted Surface, which "MUST be non-agentic" ([AP2 specification](https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/specification.md)).
- **You're not.** "The User sees and approves a set of constraints", and then "the closed Mandates are signed by an Agent key". The open mandates name that key, and it is "RECOMMENDED" that they expire as soon as the task allows ([AP2 specification](https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/specification.md)).
- **The limits you can set.** An open Payment Mandate can limit the payees, the payment instruments, the amount range, a total budget, how often the agent reuses it, and when it can run ([Payment Mandate](https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/payment_mandate.md)). An open Checkout Mandate can limit the merchants and the items ([Checkout Mandate](https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/checkout_mandate.md)).

## Cart and Intent Mandates, from version 0.1

Version 0.1, released September 16, 2025, had three mandates: "The Cart Mandate (Human Present)", "The User-Signed Intent Mandate (Human Not Present)" and a Payment Mandate "shared with the payment network and issuer" to give them "visibility into the agentic nature of the transaction" ([AP2 0.1](https://github.com/google-agentic-commerce/AP2/blob/v0.1.0/docs/topics/core-concepts.md)). Version 0.2, released April 28, 2026, has two instead: the Checkout and Payment Mandates, each open or closed ([changelog](https://github.com/google-agentic-commerce/AP2/blob/main/CHANGELOG.md), [AP2 specification](https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/specification.md)). The same day, Google contributed AP2 to the FIDO Alliance ([Google](https://blog.google/products-and-platforms/platforms/google-pay/agent-payments-protocol-fido-alliance/), [FIDO Alliance](https://fidoalliance.org/fido-alliance-to-develop-standards-for-trusted-ai-agent-interactions/)).

## What it's for, and what it leaves out

- **Disputes.** Both mandates and their receipts "can be brought together to provide a non-repudiable picture of the transaction". How that's used in a dispute is "outside the scope of this specification" ([AP2 specification](https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/specification.md)).
- **Taking a mandate back.** The Shopping Agent "SHOULD provide a mechanism to manage active Mandates". Managing them from an external Trusted Surface "is outside the scope of this specification" ([AP2 implementation considerations](https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/implementation_considerations.md)). More on [revoking an agent's permission to pay](/answers/how-do-you-revoke-an-ai-agents-permission-to-pay/).
- **A tricked agent.** AP2 "assumes that preventing prompt injection attacks is infeasible", so mandate checks keep the worst case "strictly bounded" ([AP2 security considerations](https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/security_and_privacy_considerations.md)). More on [whether prompt injection can make an agent pay the wrong person](/answers/can-prompt-injection-make-an-ai-agent-pay-the-wrong-person/).

## My own test

My [stablecoin payout prototype](/projects/stablecoin-payout-prototype/) runs on a test network with test USDC. Its mandate is an AP2 version 0.2 open payment mandate with a cap, a list of allowed payees and an expiry. Under a signed 24-hour mandate of 1 cent per payment and 50 cents in total, the agent paid 1 cent with no prompt, and a 5-cent call waited for my approval. Two differences from AP2: the payer checks its own mandate, where in AP2 the other side verifies it and returns a signed receipt, and my mandates are plain signed JWTs with AP2's field names, with no checkout mandate ([project page](/projects/stablecoin-payout-prototype/)).

## My view

If you're building an agent that pays, I'd build the record of the yes first. It's what you'll need when someone says they never approved it ([Dec 14 post](https://www.linkedin.com/feed/update/urn:li:activity:7538232963994640384/)). In my prototype, every rule in the agent's mandate runs in my own code before the agent signs anything. Once the approval exists, nothing on chain looks at the mandate again ([Nov 21 post](/writing/signed-but-unbound-who-can-redeem-an-agents-payment/)).
