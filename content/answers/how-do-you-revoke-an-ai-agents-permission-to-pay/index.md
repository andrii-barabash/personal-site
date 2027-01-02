---
title: "How do you revoke an AI agent's permission to pay?"
description: "How to deactivate an AI agent or stop it paying: disconnect it in Link, Coinbase or Visa CLI, cancel a mandate at your bank, and what US banks' terms say."
published: 2026-12-11
last_checked: 2026-12-11
read_more:
  - /writing/build-note-the-agent-stopped-at-my-limit/
  - /writing/rbi-limits-banks-own-ai-agents-citi-puts-yours-on-you/
  - /trackers/bank-terms-for-ai-agents/
  - /trackers/agent-spending-limits/
---

To deactivate an AI agent, disconnect it in the wallet or app it pays through, or cancel its mandate in your banking app, where your bank offers one. If it has your bank login, revoke its access, change your login and tell the bank. Several banks' terms hold you responsible until you do, and Truist's make stopping it your job.

*This page reports what the companies' terms say. It isn't legal advice.*

## The evidence

- **Link.** In [Link's agent wallet FAQ](https://support.link.com/questions/link-agent-wallet-faq), you disconnect an agent under Connected Apps. "The agent will no longer be able to request new cards, and all existing spend requests or generated virtual cards will expire."
- **Coinbase.** "To stop further payments, revoke the agent’s connection" under Security > Connections in your Coinbase account, or, for its command-line tool, run `coinbase env <name> --logout` or delete its API key. "A limit of 0 pauses all agent orders." It adds: "Deleting a local skill or clearing a chat is not the same as revoking access." ([Coinbase for Agents](https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp))
- **Visa CLI**, a sandbox today. "Only you can change limits, pause the agent or revoke its authority", and "A paused or revoked agent can't start payments." "Revoking an agent leaves account sign-ins active; end them in Settings." ([Visa CLI](https://app.visacli.sh/docs/limits-and-approvals))
- **Google Gemini.** A purchase task can be cancelled before Gemini completes it, by telling Gemini to cancel it or by deleting the schedule ([Google](https://support.google.com/gemini/answer/18891937?hl=en)).
- **A mandate at your bank.** In the UK pilot that let a Papa Johns agent pay by bank, "The customer can cancel the mandate with their merchant or from their banking app at any time." ([TrueLayer](https://truelayer.com/newsroom/papa-johns-truelayer-agentic-pay-by-bank/))
- **US banks.** Nine of the 13 big US banks in my [bank terms tracker](/trackers/bank-terms-for-ai-agents/) name AI agents in their online banking terms, and the tracker has each bank's own text. On cutting an agent off, each subject to the law:
  - **Wells Fargo**, in force since November 24, 2026: you revoke the agent and tell the bank, and until then you remain responsible for its activities. You should keep evidence of the revocation.
  - **PNC**, in force since December 19, 2026: you remain responsible until your revocation takes effect, once PNC has received it and had a reasonable chance to act. A revocation "will not affect an instruction already received and accepted for processing".
  - **Truist**, from January 14, 2027: it may treat an agent's instructions as yours until you change your credentials or tell it the agent is no longer authorized. It says "we cannot turn off a Customer AI Agent for you; stopping it is your responsibility." Truist "may reset your Credentials or restrict access to the Service to stop further access".
  - **Bank of America**, from January 25, 2027: you revoke the agent's permissions or change your login, and the bank may treat the agent's actions as yours until you notify it.
  - **Citi**'s terms don't say how you cut an agent off.
- **My own test.** On November 28 my test agent paid under a mandate I had signed that morning. Once I revoked the mandate, the agent's next request was refused. It ran on a test network ([build note](/writing/build-note-the-agent-stopped-at-my-limit/)).

## My view

I'd rather my bank gave me a cap and an off switch for the agent I connect than a clause that makes it all mine ([Dec 5 post](/writing/rbi-limits-banks-own-ai-agents-citi-puts-yours-on-you/)).
