---
process: {{id}}
title: {{title}}
customer: {{customer}}
created: {{date}}
---

# {{title}}

> A process sheet says how the work runs today, in the words of the people who do it: who does
> what, when, with which paper. It is not the wish for an app. `/app` builds from it and does not
> ask again what stands here. The title is a short name for the thing (at most 30 characters, like "Holiday requests"), it becomes the name of the app. Replace every `<...>` with what the house really does. What nobody
> knows yet goes under Open, not into a guess.

## Aim

<What comes out at the end, who needs it, and what happens when it comes late or wrong>

## Trigger

- What sets it off: <an event, a paper arriving, a date>
- How often: <per day, per week, per month, roughly how many cases>
- Who starts it: <a role, not a name>
- Starts by: hand

## Steps

One row per step, in the order they happen. A step is one person doing one thing.

| No | Who | Does what | With which paper | When |
| --- | --- | --- | --- | --- |
| 1 | <role> | <what they do> | <paper or "-"> | <how soon, how long> |
| 2 | <role> | <what they do> | <paper or "-"> | <how soon, how long> |

## Papers

Every paper or file that appears in a step. "Fields to read" are the details the device should read
off the paper by itself, "May be corrected" the ones a person may still change.

| Paper | What stands on it | Fields to read | May be corrected | Personal data | Lies today |
| --- | --- | --- | --- | --- | --- |
| <paper> | <what stands on it> | <details or "-"> | <details or "none"> | <yes or no> | <folder, mailbox, drawer> |

## Decisions

Where somebody has to say yes or no before it goes on, or chooses between ways. One row per
decision. "After step" is the step after which it is decided; the deciding itself is no step of its
own above. "Who decides" names a person ("Ms Brückner") or a role ("a technician"). "Outcomes"
stays "-" for yes or no; where the decision chooses a way, two to five words stand there with the
step that comes after: "Lab: step 4; Practice: step 3". A stage that comes only on one way says so
under "In which cases": "only for Lab, when …". "Deadline" says by when it must be decided, with the
shorter deadline of urgent cases: "within one working day, in an emergency at once"; "-" if there is none.

| After step | Stage | Who decides | In which cases | Based on what | Deadline | If no | Outcomes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | <short name> | <person or role> | <always, or only when ...> | <what they look at> | <by when, or "-"> | <what happens> | <"-", or word: step N; word: step M> |

## Outside services

Only what the process really calls on outside the device: a mail provider, a tax portal, a bank, a
lookup on the internet. A paper that arrives by mail is not a service. One line each, with what goes
out. "None" is an answer and means nothing leaves the device.

- <service: what goes out, or "None">

## Exceptions

What goes wrong or deviates, and what people do then.

- <exception and what happens>

## Who sees what

<Does everybody see everything, or only their own cases, clients, departments? Who hands them out?>

- What a file is called here: <in German with article and plural, e.g. "das Objekt, die Objekte"; "-" if everybody sees everything>

<One row per field not everybody sees, such as an amount; no row if everybody sees every field>

| Field | Who sees it | Who changes it |
| --- | --- | --- |

## Not part of it

<What this process expressly does not cover>

## Open

What nobody could say yet. Every line is a place where somebody may object.

- <open point>
