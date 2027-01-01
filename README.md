# Ara-Kit

**Replace the spreadsheet everyone hates. Describe the process, build the app with Claude, run it on
a server the company owns.**

[Quickstart](#quickstart) · [How it works](#how-it-works) · [Docs](.ara/knowledge/kit-in-detail.md) · [Deutsch](.ara/README.de.md) · [Legal notice](#legal-notice-impressum)

![A quotes app on Arasul: open a quote, check it, approve it](.ara/images/quotes-en.gif)

*A quotes app running on Arasul. The company and its data are made up.*

Ara-Kit is a free, open toolkit for **Claude Code** and **Codex**. It asks how the work runs today,
turns the answers into a plan, builds the app with you and puts it onto a server. You do not have to
know how to code.

## Quickstart

Open Claude Code or Codex and paste:

```text
Fetch the Ara-Kit from https://github.com/Arasul-GmbH/ara-kit and set it up with me.
```

**On the phone or in the browser** the kit runs in a cloud session at [claude.ai/code](https://claude.ai/code),
with the same sentence: there you get to know it, plan and build. A server cannot be reached from there, so
installing happens later on your own computer. Take profile and plans along before the session ends, Ara
shows you how.

Rather do it by hand? You need Node.js 20 or newer, `git` and `ssh`.

```bash
git clone https://github.com/Arasul-GmbH/ara-kit.git
cd ara-kit
claude   # or: codex
```

Confirm that you trust the folder, then type `/init` (in Codex `$init`). Ara asks who you are and how
you work, and sets everything up. You can plan and build without a server.

## What will you build first?

Pick one process that annoys people every week:

- **Quotes:** from the price list to the finished document, with an approval above a limit.
- **Time off:** request, approve, see it in the calendar.
- **Receipts:** upload, check, hand over to accounting.
- **Inspections:** record on site, with photos, and nobody types it up again.

These are ideas, not finished apps. Ara builds yours around the way the company really works.

## How it works

| Step | You | Ara |
|---|---|---|
| **1. Ask** `/process` | Tell how the last real case went | Writes a one-page process sheet |
| **2. Build** `/app` | Read the plan and say yes | Builds frontend, backend and the first workflow, with tests |
| **3. Try** | Test it with a few people | With Arasul: puts it into the test version, never straight into live. Without: puts it onto a plain server to show it |
| **4. Improve** `/feedback` | Decide what gets done | Collects what staff reported and proposes an order |

With Arasul you switch an app live yourself, and people see it only once it has been released for them.

## Who it is for

- **For clients:** you work for yourself and build for companies near you.
- **At your company:** you are employed there and know the process that annoys everyone.
- **In your own business:** you build the software you have been missing.

## Where does it run?

On a Linux server that is there, bought or rented. `/device` asks which, checks it and sets it up. AI runs on
the device if its graphics carry it, otherwise through a provider you choose. If nobody has tried such a
device yet, Ara says so and guides you through adapting. A freshly rented server is enough as it comes: Ara
puts it into a private network first, so that only your company reaches it. On request she takes it on to an
address of its own, such as `https://arasul.your-company.com`, and she leads you to a backup outside of it.

| | A plain server | With Arasul |
|---|---|---|
| Good for | showing a demo | daily work |
| Data after the next deployment | gone | kept |
| Sign-in and permissions per app | no | included |
| Approvals and traceable workflows | no | included |
| Test and live version side by side | no | included |
| Backups and updates | no | included |
| Cost | your server | [subscription per company](https://www.arasul.de/en/pricing) |

**The kit is free. Planning, building and showing an app works without Arasul.** For real data and daily
use you put Arasul on the server: a separate product with its own license, paid per company.

## Good to know

- **Where the data lives:** with Arasul, the app and its data stay on the company's server, its own
  or a rented one. If AI runs through a provider, what the AI step needs goes there. While you build, Claude
  or Codex reads what you show it, so use sample data.
- **What the kit may do:** it asks before it changes a client's machine, and a guard blocks the commands
  that have no way back. On Arasul, `/device` creates a key for the kit: `--keys` lists the keys,
  `--revoke-key` takes yours back.
- **What the kit reports:** nothing, unless you start the three free months of Arasul and say yes to the
  list it shows you. Then it sends Arasul each step as technical data, never names, paths or contents.
  `node .ara/tools/telemetry.mjs --sent` shows everything, `--off` stops it.
- **Your files stay yours:** `business/`, `customers/`, `devices/` and `apps/` are not part of the
  repository, and an update never touches them.
- **Paperwork:** the contract templates are in German and written for Germany, Austria and Switzerland.

## Stuck?

Ask Ara in the session first, she knows the kit. To check the kit itself, run
`node .ara/tools/selftest.mjs`. Found a bug or missing something?
[Open an issue](https://github.com/Arasul-GmbH/ara-kit/issues).

Every command, the differences under Codex and the security details:
[The kit in detail](.ara/knowledge/kit-in-detail.md).

## Legal notice (Impressum)

Information under section 5 DDG:

Kolja Schöpe, Dresden, Germany.

The full details are at <https://arasul.de/impressum>.

This section is the legal notice for this repository. It is what the GitHub profile points at.

## License

The kit is open under Apache License 2.0, see [LICENSE](LICENSE).
