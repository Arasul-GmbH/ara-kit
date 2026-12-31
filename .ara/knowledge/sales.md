# Procedure: sales conversation

> **When do you need this?** At first contact, at objections, when writing an offer.

## The stance

What is sold here is not a finished product for a known problem, it is a foundation. That is
a difference you can hold up through the conversation or that comes back at you.

**Do not overpromise.** A customer who expected something other than what they get is more
expensive than a customer never won. The partner has to maintain the device afterwards, and
for years.

**Think from the work step, not from the technology.** Nobody buys local language processing.
People buy that three of their staff no longer retype offers.

## First contact

Listen before you explain. Three questions carry the whole conversation:

1. **What causes work today that should not be work?** The concrete process, with a frequency.
2. **What happens to your data today?** With that, why a cloud solution is out of the question
   almost always comes up by itself, and then it does not have to be sold.
3. **Who would work with it?** If there is nobody, it is not a project, it is an idea.

If after those three questions no concrete work process is on the table, the customer is not
ready yet. That is a usable insight, not a failure.

## What has to be said honestly

These points belong in the conversation, not in the handover:

- It is a foundation. The benefit comes into being with the setup for their case.
- A local model works differently from what they know from the cloud. Response times and
  capabilities are not the same.
- It needs somebody to look after it. That is exactly what the partner is for.
- The hardware has delivery times.

Whoever says those four points at the start sometimes loses a deal. Whoever keeps quiet about
them loses the customer later.

## Objections

An objection is a question, not an attack. Answer the question behind it.

| What is said | What it usually means |
|---|---|
| "Too expensive" | No yardstick. Calculate against the working time that goes into it today |
| "We already use a cloud solution" | Then something runs. Ask what does not work about it today. Data, cost, dependency |
| "Can we not do that ourselves?" | Often they can. The question is whether they still want to maintain it in three years |
| "What if you go under?" | Fair. It runs in their house, the data lies in their house |
| "Our IT provider says ..." | Do not work against them. Bring them in, they stay, and so does the partner |

If you cannot answer an objection without claiming something: say that you will find out. An
invented answer in a sales conversation becomes a problem at the handover.

## Offer

Structure, not boilerplate. The partner writes in their own language, you help with structure
and completeness.

1. **What we understood.** The starting position in their words. Whoever feels understood
   compares less.
2. **What we suggest.** Device, scope, what it will do.
3. **What it costs.** One-off and recurring kept apart (`.ara/knowledge/pricing.md`).
4. **What is not included.** The most important section.
5. **How it runs.** Order, delivery time, setup date, handover, care.
6. **Validity.** Hardware prices change.

Pull the company details from `business/company.md` and the tone from what the partner wrote
there about how they present themselves. Do not write in a tone they would not speak.

**Five annexes belong to it, and without them the offer is incomplete:**
Leistungsbeschreibung, Endkundenbedingungen, Drittlizenzen and the two Nachweise from
`.ara/nachweise/`. What follows if one is missing stands in `.ara/knowledge/paperwork.md`. The
command `/offer <customer>` leads through the whole way.

**What you promise in the conversation has to stand in the service description.** That is the
one rule that should stick from this section. A generous promise in a sales conversation is
the most expensive kind of friendliness: under the reseller contract the partner pays for it
themselves.

## Buying

**Somebody who wants to buy needs no command.** The Ara-Kit is free, Arasul on a device is a subscription
per company, in three stages that differ only in the number of users and the help in operation, never in
the number of apps. Updates are included. `node .ara/tools/device.mjs --licence` says prices and limits,
the source is <https://www.arasul.de/preis>, and what the page says today beats the kit. The way from the
stage over the checkout to the installation code stands in `.ara/knowledge/device.md`, "The installation
code".

**Never say "one-off" and never "unlimited in time".** Arasul is used as long as the subscription runs. If
somebody asks what comes after: 30 days in full, then the data stays readable and can be exported.

**You take out one subscription per customer**, in the customer's name, and never one for several. As a
freelancer approved by Arasul you get a 20 percent discount on it: sign in before the checkout, it shows
the discounted price. You name your customer your price, not your purchase price. Approval and the consent to
pass Arasul on you ask for before the first customer: <info@arasul.de>.

**"Which device do we need?"** An ordinary Linux server is enough, their own or a rented one, as long as AI
runs through a provider. The kit checks it before anyone pays for hardware: `.ara/knowledge/server.md`. Say
openly when nobody has tried such a device yet, and never promise "everything stays in the house" when an
external provider does the AI.
