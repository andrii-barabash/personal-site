---
title: "How do you revoke an AI agent's permission to pay?"
description: "How to stop an AI agent from paying: disconnecting it in Link, Coinbase or Visa CLI, cancelling a mandate at your bank, and what US banks' terms say about revoking one."
published: 2026-12-11
last_checked: 2026-12-11
read_more:
  - /writing/build-note-the-agent-stopped-at-my-limit/
  - /writing/rbi-limits-banks-own-ai-agents-citi-puts-yours-on-you/
  - /trackers/bank-terms-for-ai-agents/
  - /trackers/agent-spending-limits/
---

Disconnect the agent in the wallet or app it pays through, or cancel its mandate in your banking app. If it has your bank login, revoke its access, change your login and tell the bank. Several banks may treat its actions as yours until you do, and Truist says it can't turn an agent off for you.

*This page reports what the companies' terms say. It isn't legal advice.*

## The evidence

- **Link.** In [Link's agent wallet FAQ](https://support.link.com/questions/link-agent-wallet-faq), you disconnect an agent under Connected Apps. "The agent will no longer be able to request new cards, and all existing spend requests or generated virtual cards will expire."
- **Coinbase.** "To stop further payments, revoke the agent’s connection" under Security > Connections in your Coinbase account, or delete the API key of its command-line tool. "A limit of 0 pauses all agent orders." It adds: "Deleting a local skill or clearing a chat is not the same as revoking access." ([Coinbase for Agents](https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp))
- **Visa CLI**, a sandbox today. "Only you can change limits, pause the agent or revoke its authority", and "A paused or revoked agent can't start payments." "Revoking an agent leaves account sign-ins active; end them in Settings." ([Visa CLI](https://app.visacli.sh/docs/limits-and-approvals))
- **Google Gemini.** A purchase task can be cancelled before Gemini completes it, by telling Gemini to cancel it or by deleting the schedule ([Google](https://support.google.com/gemini/answer/18891937?hl=en)).
- **A mandate at your bank.** In the UK pilot that let a Papa Johns agent pay by bank, "The customer can cancel the mandate with their merchant or from their banking app at any time." ([TrueLayer](https://truelayer.com/newsroom/papa-johns-truelayer-agentic-pay-by-bank/))
- **US banks.** Of the seven big US banks whose online banking terms name AI agents, at Wells Fargo, Bank of America and Truist you stay responsible for an agent's actions until you tell the bank or, at Truist, change your credentials, each subject to the law. Truist: "we cannot turn off a Customer AI Agent for you; stopping it is your responsibility." Wells Fargo asks you to keep evidence of the revocation. At PNC, a revocation "will not affect an instruction already received and accepted for processing". Citi's terms don't say how you cut an agent off. Each row, with the bank's own text, is in the [bank terms tracker](/trackers/bank-terms-for-ai-agents/).
- **My own test.** On November 28 my test agent paid under a mandate I had signed that morning. Once I revoked the mandate, the agent's next request was refused. It ran on a test network ([build note](/writing/build-note-the-agent-stopped-at-my-limit/)).

## My view

I'd rather my bank gave me a cap and an off switch for the agent I connect than a clause that makes it all mine ([Dec 5 post](/writing/rbi-limits-banks-own-ai-agents-citi-puts-yours-on-you/)).
