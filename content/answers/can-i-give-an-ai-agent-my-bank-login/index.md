---
title: "Can I give an AI agent my bank login?"
description: "What Citi's and Wells Fargo's terms say about sharing your bank login with an AI agent, what Singapore's central bank advises, and the safer options."
published: 2026-12-11
last_checked: 2026-12-11
read_more:
  - /writing/give-your-ai-agent-a-card-not-your-login/
  - /writing/big-us-banks-gave-outside-ai-agents-two-settings/
  - /writing/rbi-limits-banks-own-ai-agents-citi-puts-yours-on-you/
  - /trackers/agent-spending-limits/
---

You can, but the risk is yours. Citi and Wells Fargo treat what an outside AI agent does with your login as authorized by you, and Citi does even if the login travels further. The head of Singapore's central bank advises against it. Safer: a card or bank connection with its own limit, where the agent never sees your password.

## The evidence

- **Citi.** Its [Online User Agreement](https://www.citi.com/tandc/view-printable-version) says: "You are cautioned against using any third-party AI Agent to access your accounts". If you do, you're responsible for the agent's actions, and if the login details you gave it are shared further, "Citi will consider any access and actions taken with the Online Credentials as authorized by You."
- **Wells Fargo.** Under section 15 of its [Online Access Agreement](https://www.wellsfargo.com/online-banking/online-access-agreement/), what your agent does is "deemed to have been initiated and authorized directly by you, without further verification", and the bank says "we do not monitor, screen, or review AI Agent activities". Until you tell the bank you've revoked an agent, "you remain responsible for all the AI Agent's activities, to the extent permitted by law or regulation".
- **Singapore.** Chia Der Jiun, managing director of the Monetary Authority of Singapore, [said on November 19, 2026](https://www.mas.gov.sg/news/speeches/2026/keynote-address-by-md-at-the-singapore-fintech-festival-2026): "Some users are giving agents their login credentials to financial accounts. I would not advise giving personal agents such access, as there is insufficient assurance of safety."
- **Routes that keep your password from the agent.** In a UK pilot that TrueLayer ran with Lloyds and NatWest, "no credentials or passwords are ever shared with the agent", and the customer's bank holds the limit ([TrueLayer](https://truelayer.com/newsroom/papa-johns-truelayer-agentic-pay-by-bank/)). Stripe's [Link](https://support.link.com/questions/link-agent-wallet-faq) has you approve a spend request for every purchase, and disconnecting the agent makes its open requests and cards expire. In Visa CLI, still a sandbox, "The limits belong to the agent in your account, not to the app" ([Visa CLI](https://app.visacli.sh/docs/limits-and-approvals)).
- **My own test.** In my payout prototype the agent "never sees a key or the mandate, and code checks each payment against the mandate before signing" ([build note, Nov 30](/writing/build-note-the-agent-stopped-at-my-limit/)).

## My view

If you build an agent that pays from someone's bank account, use a card token or a connection the bank approved, and never ask for the password. Until my bank accepts a record of what I approved, my agent gets a card with a cap, where I can still dispute a charge ([Nov 24 issue](/writing/give-your-ai-agent-a-card-not-your-login/)).
