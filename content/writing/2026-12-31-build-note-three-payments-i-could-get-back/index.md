---
title: "Build note: three payments I could get back"
title_tag: "Build note: three agent payments I could get back"
description: "Every payment my test agent made was final once it settled. On Sunday I ran three over x402's auth-capture scheme that could be undone, and found a bug first."
date: 2026-12-31
type: build-note
original: https://www.linkedin.com/in/andriibarabash/recent-activity/all/
sources:
  - "x402 Foundation, \"Scheme: auth-capture\", read Dec 27, 2026: https://github.com/x402-foundation/x402/blob/main/specs/schemes/auth-capture/scheme_auth_capture.md"
---

Until this week, every payment my test agent made was final once it settled. On Sunday I ran three that could be undone.

x402 has a second payment scheme, auth-capture. The agent's money goes into an escrow contract first. The seller can collect it or cancel it before one deadline and refund it before a later one. If the seller does nothing, the payer can take the money back alone.

I paid my own test seller 1 cent three times. The first was collected and then refunded. The second the seller cancelled. The third the seller ignored, and I took it back myself. I tried 97 seconds early first and was refused.

The run found a bug before any money moved. I was about to sign a mandate with two new limits: how long a seller may hold the money, and how long it must stay refundable. The signing screen showed neither. It was fixed before I signed.

One thing this doesn't solve. Once a seller collects, the money comes back only if the seller chooses to refund. The hold protects me from a seller that goes quiet, not from one that takes the money and doesn't deliver.

My checks refuse a hold longer than 10 minutes, and any fee. It all runs on a test network with test USDC.

If you sell through x402, would you accept a 10-minute hold?
