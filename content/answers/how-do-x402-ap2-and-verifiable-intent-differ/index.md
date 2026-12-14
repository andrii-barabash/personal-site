---
title: "How do x402, AP2 and Mastercard's Verifiable Intent differ?"
title_tag: "How do x402, AP2 and Mastercard's Verifiable Intent differ?"
description: "x402 vs AP2 vs Verifiable Intent: which moves the money, which carries your approval, which proves it, who runs each, and the stop none of them gives you."
published: 2026-12-14
last_checked: 2026-12-14
read_more:
  - /writing/agent-payments-who-proves-the-yes/
  - /trackers/agent-payment-security/
  - /writing/signed-but-unbound-who-can-redeem-an-agents-payment/
  - /writing/build-note-the-agent-stopped-at-my-limit/
---

They do different jobs and can work together. x402 moves the money: a server asks for payment over HTTP, and the agent signs a payment, for example in USDC, that settles on chain. AP2, created at Google, carries the user's signed approval, called a mandate, on any payment method. Verifiable Intent, from Mastercard, is a format for proving that approval.

## Side by side

- **x402: the payment.** Run by the x402 Foundation, a Linux Foundation project. The agent's own wallet signs. The chain shows what was paid, not what was approved. No stop is described ([x402 FAQ](https://github.com/x402-foundation/x402/blob/main/docs/faq.md)).
- **AP2: the approval.** Created at Google and contributed to the FIDO Alliance in April 2026; version 0.2 came out the same day. The user signs, or an agent key when the agent acts alone. Its record is the signed mandates and receipts. Managing mandates is left to the agent ([AP2 specification](https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/specification.md); [Google](https://blog.google/products-and-platforms/platforms/google-pay/agent-payments-protocol-fido-alliance/); [FIDO Alliance](https://fidoalliance.org/fido-alliance-to-develop-standards-for-trusted-ai-agent-interactions/)).
- **Verifiable Intent: the proof.** Contributed by Mastercard to the FIDO Alliance in April 2026; its draft repository still says "Maintained by Mastercard". Draft 0.1 is from February 2026. The user's key signs the delegation, and the agent signs its last step. A dispute investigator can check the signed chain. Version 0.1 has no revocation; approvals expire ([specification](https://github.com/agent-intent/verifiable-intent/blob/main/spec/README.md); [security model](https://github.com/agent-intent/verifiable-intent/blob/main/spec/security-model.md); [FIDO Alliance](https://fidoalliance.org/fido-alliance-to-develop-standards-for-trusted-ai-agent-interactions/)).

## What each one does

- **x402 moves the payment.** It "enables services to charge for access to their APIs and content directly over HTTP" ([x402 introduction](https://github.com/x402-foundation/x402/blob/main/docs/introduction.md)). The server answers "402 Payment Required" with its price, and the agent signs a payment and sends the request again. "Every x402 PaymentPayload is signed by the buyer and settled directly onchain." Asked "Do agents need wallets?", the FAQ answers "Yes" ([x402 FAQ](https://github.com/x402-foundation/x402/blob/main/docs/faq.md)). More on [how x402 works](/answers/what-is-x402-and-how-does-an-ai-agent-pay-with-it/).
- **AP2 carries the approval.** "AP2 operates as a security feature within a Commerce Protocol." Its mandates are signed statements of what the agent may buy and pay. A Checkout Mandate gives the merchant "cryptographic proof that the Shopping Agent is authorized to purchase the Checkout that it has assembled". A Payment Mandate gives the credential provider, the network and the merchant's payment processor proof that the agent "is authorized to pay for a particular Checkout". When the user is present, the user "directly sees the closed Checkout and approves it and its payment explicitly". When they aren't, the user "sees and approves a set of constraints", and the closed mandates "are signed by an Agent key" ([AP2 specification](https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/specification.md)).
- **Verifiable Intent proves the approval.** It "defines a layered SD-JWT credential format that creates a tamper-evident chain providing cryptographic evidence that an AI agent's actions were within the scope delegated by a human user" ([Verifiable Intent](https://github.com/agent-intent/verifiable-intent)). It "does not handle transmission" ([protocol landscape](https://github.com/agent-intent/verifiable-intent/blob/main/protocol-landscape/protocols.md)). How to prove the user approved a payment is on [a separate page](/answers/how-do-you-prove-a-customer-approved-an-ai-agents-payment/).

## How they can work together

- **AP2 with x402.** AP2's FAQ says "We designed AP2 to be a payment-agnostic protocol". For x402 it points to "an implementation of A2A in conjunction with the x402 standard" ([AP2 FAQ](https://github.com/google-agentic-commerce/AP2/blob/main/docs/faq.md)). AP2's own repository has a sample of an agent buying on its own "using payment methods compatible with x402" ([AP2 sample](https://github.com/google-agentic-commerce/AP2/blob/main/code/samples/python/scenarios/a2a/human-not-present/x402/README.md)).
- **Verifiable Intent with AP2.** Its own comparison says: "AP2 leaves the VDC format open; VI provides a concrete option." A VDC is a verifiable digital credential ([protocol landscape](https://github.com/agent-intent/verifiable-intent/blob/main/protocol-landscape/protocols.md)). Google calls it "a new, AP2-compatible standard co-developed with Mastercard" ([Google](https://blog.google/products-and-platforms/platforms/google-pay/agent-payments-protocol-fido-alliance/)).
- **Who runs each.** On July 14, 2026 the Linux Foundation launched the x402 Foundation, "a new open-governance body formed to steward the x402 protocol" ([announcement](https://x402.org/linux-foundation-announces-operational-launch-of-x402-foundation-to-standardize-internet-native-payments-for-ai-agents-and-applications/)). On April 28, 2026 Google contributed AP2 to the FIDO Alliance and released version 0.2 ([Google](https://blog.google/products-and-platforms/platforms/google-pay/agent-payments-protocol-fido-alliance/)), and Mastercard contributed Verifiable Intent. FIDO's Payments Technical Working Group will review both and develop them further ([FIDO Alliance](https://fidoalliance.org/fido-alliance-to-develop-standards-for-trusted-ai-agent-interactions/)). Verifiable Intent's draft repository still says "Maintained by Mastercard; open to multi-stakeholder contribution" ([Verifiable Intent](https://github.com/agent-intent/verifiable-intent))

## What none of them gives you

- **A stop you control.** x402 describes none, and its basic payment "is a push payment—irreversible once executed" ([x402 FAQ](https://github.com/x402-foundation/x402/blob/main/docs/faq.md)). AP2 says the shopping agent "SHOULD provide a mechanism to manage active Mandates", and managing them anywhere else "is outside the scope of this specification" ([AP2](https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/implementation_considerations.md)). A credential provider, network or processor "MAY reject multiple overlapping Mandates, or invalidate previously issued payment tokens" ([AP2](https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/security_and_privacy_considerations.md)). Verifiable Intent version 0.1 "does not define a credential-layer revocation protocol", so expiry is its main limit ([security model](https://github.com/agent-intent/verifiable-intent/blob/main/spec/security-model.md)). My [security tracker](/trackers/agent-payment-security/) compares five protocols on this, and [how to cut an agent off](/answers/how-do-you-revoke-an-ai-agents-permission-to-pay/) is on a separate page.
- **A person behind the key.** In x402 the only signature is the agent's own ([December report](/writing/agent-payments-who-proves-the-yes/)). Verifiable Intent "binds a key, not a person", and checking who holds the key is left to each deployment ([security model](https://github.com/agent-intent/verifiable-intent/blob/main/spec/security-model.md)).

## My own test

My payout prototype follows the human-not-present x402 flow of AP2 version 0.2, with a record shaped like a closed mandate for each payment ([project page](/projects/stablecoin-payout-prototype/)). Every rule in the mandate runs in my own code before the agent signs anything. Once the approval exists, nothing on chain looks at the mandate again ([Nov 21 post](/writing/signed-but-unbound-who-can-redeem-an-agents-payment/)). What held under attack is in [the attack catalog](/attacks/).

## My view

None of the five protocols in [my December report](/writing/agent-payments-who-proves-the-yes/) describes a stop you control yourself. If you're building an agent that pays, I'd build the record of the yes first. It's what you'll need when someone says they never approved it ([Dec 14 post](https://www.linkedin.com/feed/update/urn:li:activity:7538232963994640384/)).
