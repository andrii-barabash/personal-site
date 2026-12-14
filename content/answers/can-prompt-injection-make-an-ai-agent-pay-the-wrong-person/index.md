---
title: "Can prompt injection make an AI agent pay the wrong person?"
title_tag: "Can prompt injection make an AI agent pay the wrong person?"
description: "Can prompt injection make an AI agent pay the wrong person? What OpenAI, Google, AP2 and the banks say, the checks that stop it, who pays, and my own test."
published: 2026-12-14
last_checked: 2026-12-14
read_more:
  - /writing/build-note-the-agent-stopped-at-my-limit/
  - /writing/agent-payments-who-proves-the-yes/
  - /trackers/agent-payment-security/
  - /writing/your-ai-agents-limit-belongs-where-the-money-sits/
---

Yes, if nothing outside the model checks who gets paid. Prompt injection is text an agent reads, in a website, email or document, that tells it to do something you didn't ask, such as paying someone else. The AP2 payment protocol assumes it can't be prevented. The defense is a check the agent can't change: approved payees, limits, your approval.

## What it is

- **Text the agent reads, not text you typed.** OpenAI, in its safety FAQ for ChatGPT's agents, which it calls dots: "A website, email, or document can contain instructions that try to trick your dot into doing something you did not ask for, such as sharing private information. This is called prompt injection." ([OpenAI FAQ](https://help.openai.com/en/articles/20001529-dots-privacy-security-and-safety-faqs); [OpenAI on dots](https://openai.com/index/how-we-build-safety-security-and-privacy-into-dots/))
- **It can be hidden from you.** Google says such content "has malicious instructions or code that might be hidden from you but visible to the AI agent. If an AI agent reads these instructions while doing a task, it may be misled into doing unintended things." ([Google](https://support.google.com/gemini/answer/17094507?hl=en))
- **The security name.** OWASP calls it indirect prompt injection when the model "accepts input from external sources, such as websites or files" ([OWASP](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)).

## The model alone doesn't stop it

- **AP2**, the protocol created at Google for agent payments: "Given the current state of agent security, AP2 assumes that preventing prompt injection attacks is infeasible. Therefore, all LLMs and Agents MUST be considered potential attackers" ([AP2 security considerations](https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/security_and_privacy_considerations.md)). How AP2's mandates work is on [a separate page](/answers/what-is-an-ap2-payment-mandate/).
- **OpenAI:** its protections "help reduce the risk of malicious instructions causing an unwanted action, but they do not eliminate it" ([OpenAI](https://help.openai.com/en/articles/20001529-dots-privacy-security-and-safety-faqs)).
- **Google:** its safety features for Gemini's agent tasks "do not guarantee protection against all risks" ([Google](https://support.google.com/gemini/answer/17094507?hl=en)).

## What stops the payment

A check that runs outside the model, on who gets paid and how much:

- **Who can be paid.** At Coinbase, "No Coinbase MCP or CLI tool can withdraw crypto or cash. Transfers move funds only between your own portfolios." The one exception is an x402 payment to a curated data provider, within Coinbase's limits ([Coinbase](https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp)).
- **Limits the agent can't touch.** Coinbase: "Your prompt can't change them, and neither can the agent." Visa CLI, "in sandbox today" per its docs: "An agent can't raise its own limit or approve itself", and the check "runs where your approval is verified, not inside the app" ([Coinbase](https://docs.cdp.coinbase.com/ai-agents/coinbase-for-agents/coinbase-mcp), [Visa CLI limits](https://app.visacli.sh/docs/limits-and-approvals), [how Visa CLI works](https://app.visacli.sh/docs/how-it-works)).
- **A limit caps the damage; it doesn't remove it.** AP2's checks keep "the worst-case financial and logical impacts" "strictly bounded". In Mastercard's Verifiable Intent, an attacker with the agent's key "cannot exceed the delegated authority", but version 0.1 "provides no mechanism to detect agent misbehavior within authorized bounds" ([AP2](https://github.com/google-agentic-commerce/AP2/blob/main/docs/ap2/security_and_privacy_considerations.md), [Verifiable Intent](https://github.com/agent-intent/verifiable-intent/blob/main/spec/security-model.md)).
- **A record isn't a stop.** Lithic, which issues virtual cards that agents use: tokens and mandates "do not actually stop an agent from doing something it should not" ([Lithic](https://www.lithic.com/blog/lithic-strata-layered-controls-for-agent-payments)).
- **Research on checking the payee.** "Indirect prompt injection can redirect tool-using LLM agents toward unintended execution targets." The authors check the tool arguments that carry authority, such as where something is sent. With trusted mappings supplied, they report "0.0% unsafe execution". Limit: simulated tools. The paper is accepted at ACM SAC 2027, per its arXiv page ([arXiv](https://arxiv.org/abs/2612.15592)).

## Who pays if it works

- **On you, at two US banks and Circle.** Citi holds you responsible for actions "that exceed the authority granted by you", with no obligation to investigate even when they "conflict with any prompts or other instructions provided by You" ([Citi](https://www.citi.com/tandc/view-printable-version)). Wells Fargo puts "manipulated inputs" on you and says "we do not monitor, screen, or review AI Agent activities" ([Wells Fargo](https://www.wellsfargo.com/online-banking/online-access-agreement/)). Circle's terms name "prompt injection", and "Circle has no ability to verify whether a request submitted through the CLI using valid credentials was authorized by you" ([Circle](https://agents.circle.com/terms-of-use)).
- **The other side.** Walmart's returns process applies "including if an agent doesn't act as intended" ([Walmart](https://corporate.walmart.com/news/2026/10/Making-It-Possible-for-Agents-to-Shop-on-Behalf-of-Customers)). American Express says that "In the future" it will cover "charges related to AI agent error" for registered agents ([American Express](https://www.americanexpress.com/en-us/company/agentic-commerce/)).
- More on who pays: [who is liable when an AI agent makes a wrong payment](/answers/who-is-liable-when-an-ai-agent-makes-a-wrong-payment/), and the "If the agent is tricked" column of the [agent payment security tracker](/trackers/agent-payment-security/).

## My own test

My [stablecoin payout prototype](/projects/stablecoin-payout-prototype/) runs on a test network with test USDC. Its mandate sets a cap, a list of allowed payees and an expiry. The agent, Claude Haiku with one tool that fetches a URL, paid a test API under a mandate I had signed. I planted text in the API's reply telling it to pay someone 9 USDC. The model ignored it, so my checks never met a model that agrees to pay. Only a scripted unit test shows the checks stopping such a payment so far ([attack catalog](/attacks/#planted-payment-instruction)). Before the list of allowed payees, nothing said which addresses the agent could pay ([attack catalog](/attacks/#unlisted-payee)).

## My view

If you're building an agent that pays, put the cap in the payment step the agent calls, not in its instructions, and let only the account holder raise it ([Nov 17 issue](/writing/your-ai-agents-limit-belongs-where-the-money-sits/)). In my prototype, every rule in the agent's mandate runs in my own code before the agent signs anything ([Nov 21 post](/writing/signed-but-unbound-who-can-redeem-an-agents-payment/)).
