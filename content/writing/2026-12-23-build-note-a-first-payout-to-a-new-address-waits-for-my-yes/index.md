---
title: "Build note: a first payout to a new address waits for my yes"
title_tag: "Build note: a first payout to a new address waits for my yes"
description: "My test agent now holds the first payout to a new address the way a bank holds a new payee. Nothing is signed until I type yes in a separate approve step."
date: 2026-12-23
type: build-note
original: https://www.linkedin.com/in/andriibarabash/recent-activity/all/
sources:
  - "The live run's block on the Base Sepolia explorer: https://base-sepolia.blockscout.com/block/73867432"
---

Ben Puddle, SVP of digital assets and infrastructure at Stride Bank, gave me the idea for the latest change to my test agent: hold the first payout to a new address the way a bank holds a new payee.

Before, a payout to an address it had never paid went out like any other, as long as it fit the daily cap. The only question was a "send now?" prompt, and the --yes flag skipped it. I wrote the attack test first, and it failed.

Now a payout to an address with no confirmed payout waits with nothing signed until I type yes in a separate approve step. --yes can't do that part.

My own worry was an agent warming an address up, a cent first and a real payout after. A test does exactly that, a 1-cent agent payment and then a 10 USDC payout, and the payout is still held.

On Dec 19 I ran it on Base Sepolia with 0.01 test USDC to an address nobody holds a key for. Held at 10:48:19, my yes at 10:48:38, signed after a second yes, confirmed at 10:49:15. A third run paid nothing.

It keeps the gap bank holds have. A big payout after a small confirmed one isn't held.

If you work on payments fraud, how would you get money to a new address without my yes?
