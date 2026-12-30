---
# Identity. Every page reads these from here, so one edit changes the whole site.
name: Andrii Barabash
given_name: Andrii
family_name: Barabash
location: New York
positioning: Product manager. AI agents that pay and stablecoin money movement.
# Used as the title in the vCard and in the Person structured data.
job_title: Product manager
url: https://andriibarabash.com
email: andrii.barabash@gmail.com

social:
  - name: LinkedIn
    url: https://www.linkedin.com/in/andriibarabash
  - name: X
    url: https://x.com/andriibbarabash
  - name: GitHub
    url: https://github.com/andrii-barabash

# Structured data (schema.org JSON-LD) only. Topics come from the positioning
# line and the bio; alumniOf lists the university that gave his degrees.
topics:
  - AI agents that pay
  - Agent payments
  - Stablecoin money movement
  - Stablecoin rails
  - Product management
alumni_of:
  - Taras Shevchenko National University of Kyiv

# The default share image (static/share.png, made by `npm run share-image`).
share_image_alt: "Andrii Barabash. Product manager. AI agents that pay and stablecoin money movement."

# Home: two sentences on what he does now, from the bio.
home_intro: I'm a product manager who builds. What I care most about now is how AI agents will move money.

# Home: the "Now" block, one line each.
now:
  - before: "Writing "
    link: Money, Moved
    href: /money-moved/
    after: ", a weekly newsletter on how AI agents will move money."
  - before: "Building a "
    link: stablecoin payout prototype
    href: /projects/stablecoin-payout-prototype/
    after: " with Claude Code that caps each payout and waits for a person's yes before anything is signed."
  - before: ""
    link: "Lead, UX Design & IT Business Analysis"
    href: /about/#career
    after: " at S&P Dow Jones Indices."

# The contact invitation, from the bio.
contact_line: If you work on agent payments, stablecoin rails or the rules around them, I'd like to compare notes.

# About, "Press bio": third person, in two lengths. Facts from spec section 8
# and the site's own trackers and build notes only. The build checks the
# lengths: press_bio_short 45 to 55 words, press_bio 90 to 110.
press_bio_short: >-
  Andrii Barabash is a product manager in New York who works on AI agents that
  pay and stablecoin money movement. He writes Money, Moved, a weekly newsletter
  on how AI agents will move money, keeps public trackers of AI agent spending
  limits and bank terms, and tests attacks against his own stablecoin payout
  prototype.
press_bio: >-
  Andrii Barabash is a product manager in New York who works on AI agents that
  pay and stablecoin money movement. He writes Money, Moved, a weekly newsletter
  on how AI agents will move money, and is building a stablecoin payout
  prototype with Claude Code. He is Lead, UX Design & IT Business Analysis at
  S&P Dow Jones Indices. Before that he was a product manager at American
  Express, Intellis and Messapps, where he led Vola Finance, a fintech payments
  product. In 12 years across design, research, project and product management he
  has launched 17 web and mobile products.

# About, "Topics": three subjects he writes about, each linked to the page on
# this site that keeps the evidence up to date.
press_topics:
  - title: Where an AI agent's spending limit belongs
    text: who holds the limit when an agent pays, compared product by product
    href: /trackers/agent-spending-limits/
  - title: What banks' terms say about AI agents
    text: who answers for what an agent does in your account, from US banks' own agreements
    href: /trackers/bank-terms-for-ai-agents/
  - title: How agent payments break
    text: every attack he has published against his own payout prototype, with what it found
    href: /attacks/

# Printed at the bottom of every page.
# The groups on /answers/, in order, each with its answers in reading order (folder names
# in content/answers/). Every answer goes in exactly one. `id` is the group's anchor
# (/answers/#<id>): once published, never change it.
answer_topics:
  - id: spending-limits
    title: Spending limits
    answers:
      - how-do-spending-limits-for-ai-agents-work
      - where-should-an-ai-agents-spending-limit-be-enforced
      - can-two-ai-agents-overspend-a-shared-budget
  - id: permission-and-proof
    title: Permission and proof
    answers:
      - can-i-give-an-ai-agent-my-bank-login
      - how-do-you-prove-a-customer-approved-an-ai-agents-payment
      - who-holds-the-record-of-what-an-ai-agent-was-allowed-to-do
      - how-do-you-revoke-an-ai-agents-permission-to-pay
  - id: when-a-payment-goes-wrong
    title: When a payment goes wrong
    answers:
      - who-is-liable-when-an-ai-agent-makes-a-wrong-payment
      - how-do-disputes-work-when-an-ai-agent-buys-the-wrong-thing
      - can-prompt-injection-make-an-ai-agent-pay-the-wrong-person
      - what-do-bank-of-americas-terms-say-about-ai-agents
  - id: x402-ap2-and-stablecoins
    title: x402, AP2 and stablecoins
    answers:
      - what-is-x402-and-how-does-an-ai-agent-pay-with-it
      - what-is-an-ap2-payment-mandate
      - how-do-x402-ap2-and-verifiable-intent-differ
      - can-a-stablecoin-payment-be-reversed-or-charged-back

disclosure: Views are my own and not those of my employer, S&P Dow Jones Indices. Public information only; not investment advice.

# Hand-written title and meta description for each page that has no front matter of its own.
pages:
  home:
    title: "Andrii Barabash: AI agents that pay and stablecoin money movement"
    description: Andrii Barabash is a product manager in New York working on AI agents that pay and stablecoin money movement. Newsletter, prototype and contact.
  about:
    title: About Andrii Barabash
    description: Bio, career and education of Andrii Barabash, a product manager in New York who writes about AI agents that pay and stablecoin money movement.
  contact:
    title: Contact Andrii Barabash
    description: Email Andrii Barabash at andrii.barabash@gmail.com or download his contact card, to compare notes on agent payments and stablecoin rails.
  new:
    title: New | Andrii Barabash
    description: What's new on Andrii Barabash's site, newest first. Writing, trackers and answers on AI agents that pay, tracker changes and corrections.
  writing:
    title: Writing | Andrii Barabash
    description: Reports, Money, Moved issues, build notes and selected posts by Andrii Barabash on AI agents that pay and stablecoin money movement, in full.
  trackers:
    title: Trackers | Andrii Barabash
    description: Tables Andrii Barabash keeps up to date on how AI agents pay, re-checked against each company's own pages every month, each with a CSV download.
  watch:
    title: "Agent payments: what changed | Andrii Barabash"
    description: The last change to each specification file and draft that Andrii Barabash's trackers on AI agent payments cite, read by code from public sources.
  answers:
    title: Answers | Andrii Barabash
    description: Short answers by Andrii Barabash to questions about AI agents that pay, each with the evidence from companies' and regulators' own pages.
  money_moved:
    title: Money, Moved | Andrii Barabash
    description: Every issue of Money, Moved, Andrii Barabash's weekly newsletter on how AI agents will move money, archived in full.
  projects:
    title: Projects | Andrii Barabash
    description: Projects by Andrii Barabash. For now, one stablecoin payout prototype on a test network, with the attacks and build notes that test it.
  check_a_seller:
    title: Check a seller before your agent pays | Andrii Barabash
    description: Paste the address of an API that charges over x402 to see what its payment request asks for and whether the seller's DNS lists the payout address.
  notfound:
    title: Page not found | Andrii Barabash
    description: This page doesn't exist on andriibarabash.com. Links to the home page, writing and contact.
---

I'm a product manager who builds. In 12 years across design, research, project and product management I've launched 17 web and mobile products, including Vola Finance, a fintech payments product for student micro loans, and a condition assessment platform that one client uses to assure safety for most New York City public schools. At American Express I worked on taking Microsoft 365 Copilot from pilot to production.

I'm Lead, UX Design & IT Business Analysis at S&P Dow Jones Indices.

What I care most about now is how AI agents will move money. I write about that every week in [Money, Moved](https://www.linkedin.com/newsletters/money-moved-7522706008062824448), and I'm building a small stablecoin payout prototype with Claude Code that caps each payout and waits for a person's yes before anything is signed.

If you work on agent payments, stablecoin rails or the rules around them, I'd like to compare notes.
