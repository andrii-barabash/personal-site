---
title: "Build note: a spending limit has to count payments still in flight"
title_tag: "Build note: a spending limit has to count payments in flight"
description: "On Monday Cooraez Keshvani asked a question my test agent couldn't answer: does a shared budget hold when two agents each start an order?"
date: 2026-12-10
type: build-note
original: https://www.linkedin.com/feed/update/urn:li:activity:7536770596169424897/
---

On Monday Cooraez Keshvani, founder of RT.APP, asked a question my test agent couldn't answer. That night it failed a test because of it.

Two agents each see $80 left in a shared budget and both start a $60 order. Does the limit hold?

In my prototype a payment counted against the budget only once it was signed, and the check and the signing were a few network calls apart. So I wrote the attack first, with 80 cents left and two 60-cent payments started at the same moment. Both got signed.

Now the amount is held the moment the checks pass, under a lock on the payment log, and freed only if the payment fails or its authorization expires. The second payment is refused with nothing signed, and it waits for my approval like any payment over what's left. The 24-hour cap and two batch payouts started together are covered the same way.

Every attack on my list is blocked in the tests. It all runs on a test network with test USDC.

A spending limit has to count the payments still in flight, not only the ones that finished. What should I try to break next?
