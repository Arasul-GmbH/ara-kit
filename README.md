# Ara-Kit

*[Deutsche Fassung](.ara/README.de.md) · [Legal notice](#legal-notice-impressum)*

## New here

With the Ara-Kit you build small apps for the processes of your company, together with Claude or Codex. You do not have to know how to program: you describe how something runs today and answer questions. The kit is free. If you pressed start on the website, the session is already open and you only send the prepared text. Otherwise open Claude Code or Codex and write: "Fetch the Ara-Kit from <https://github.com/Arasul-GmbH/ara-kit> and set it up with me." If `git` or Node.js is missing, the agent helps you install it. On the phone or in the browser everything runs in a cloud session: there you can plan and build, installing happens later from your computer. You only need an installation code once Arasul goes onto a machine.

## Start in five minutes

1. **Clone the kit:** `git clone https://github.com/Arasul-GmbH/ara-kit.git`, then `cd ara-kit`. You need Node.js 20 or newer, `ssh`, and Claude Code or Codex.
2. **Start `claude` or `codex` in that folder and confirm that you trust it.** That one answer is the approval the kit needs. Codex asks a second time, to review the guard.
3. **Type `/init`** (in Codex `$init`). Ara asks who you are and how you work, and sets everything up.

Everything below is detail. Procedures stand in `.ara/knowledge/`.

Ara-Kit is a toolbox for Claude Code and Codex that helps you set up, hand over and look after self-hosted machines, at your customers or in your own house. A machine here is anything you can reach over `ssh`: a server in the rack, a mini PC under the desk, a board on a shelf, a virtual machine at a hoster. You clone the kit, open the folder in a terminal and start the agent you already have: `git clone https://github.com/Arasul-GmbH/ara-kit.git`, `cd ara-kit`, then `claude` or `codex`. You need one of the two, Node.js 20 or newer and `ssh`. Whether your computer has that, the kit checks itself. On the first start Claude Code asks once whether you trust this folder, and that answer is the only approval the kit needs: accept, and from then on its tools run without a single permission prompt, the browser it brings along included. Codex asks twice, see the next section. The settings that come with the kit switch the questions off, and a guard (`.ara/tools/guard.mjs`) still blocks the few commands that have no way back, before every single call.

The first command is `/init`, in Codex `$init`. Ara asks which language you want to work in (English or German, both are complete), whether you are a partner (you set up machines for customers) or a company (you run your own machine), who you are and how you work. After that your commands are in place and your profile sits in `business/`. If you would rather not click, fill in an answer file after `.ara/templates/init-answers-partner.json` or `init-answers-company.json` and hand it over: `/init <file>`. Every further `/init` first tells you which version you are sitting on, what is new about it and up to which contract version this kit works together with a machine, then it fetches the current version, shows what changes, and offers you new commands. Your folders `business/`, `customers/`, `devices/` and `apps/` belong to you, are excluded from version control and are never touched by an update.

## Claude Code and Codex

The kit runs in both, from the same files. `AGENTS.md` holds the rules for both, `.claude/` and `.codex/` what each needs besides. Under Codex the commands are skills, so `/init` is `$init`, `/app` is `$app`, and `/device`, `/maintain` and the rest follow the same pattern. The questions go through the interview tool of each agent, and the persona says how much fits into one round.

What is narrower under Codex, said plainly:

- **Fewer questions at once.** Three per round instead of four, two or three options instead of four, no multiple choice and no preview sketch. A longer interview takes more rounds.
- **Two things asked on the first start.** Trust the folder, and review the guard as a hook. Without the second the guard does not run.
- **The sandbox closes a few doors.** It keeps `.agents/` and `.codex/` read-only, so a rule lets `commands.mjs` write outside it and `update.mjs` asks you once. It keeps `~/.ssh/known_hosts` closed too: a device that is new to your computer connects, but is not remembered.
- **No allow and deny list** as in `.claude/settings.json`. The guard is the one fence against reading `.env` and private keys, and it is a text search.
- **A feature in the stage "under development".** The interview tool in the normal mode is one. The self-test checks that Codex still knows it, and the persona names the way out: the plan mode of Codex, where the tool is stable.
- **`/root` and its enrolment into `~/.claude`** are Claude Code only for now, and `codex exec` has no interview tool, so `/init` goes there through an answer file.

The sheet `.ara/knowledge/codex.md` has the details and what to do when something does not work.

## What it does without any product on the machine

You keep your customers and their files, track follow-ups and expiring maintenance, create a device file with `/device` and learn what the hardware is and what it can carry, reach machines over SSH with the credentials from the file, write offers with all annexes as PDF in your own name, and log every setup in a runsheet. `/maintain` starts with a status line that it measures on the machine instead of copying it from the file: uptime, disk, memory, containers, failed services, errors in the log of the last day, and on request it puts the maintenance report into the file. If one route does not work, because SSH is down for example, the report comes from the other one and tells you what is missing. After that comes diagnosis, update or extension. Anything that changes a customer machine you confirm beforehand.

With `/process` Ara first asks how the work runs today: the last real case, who does what, when, with which paper, where somebody says yes or no, what goes wrong, who sees what. The answer is a process sheet, one page in the customer's folder (for a company under `business/processes/`), and `node .ara/tools/process.mjs --check` says what is still missing in it. `/app` reads that sheet, takes title, approval stages, the fields the device reads and the trigger from it, writes the plan prefilled and does not ask again what stands there.

With `/app` you build your own app and bring it onto a machine. Ara first asks what it is about, who uses it, what data goes in, where a language model does the work and at which point a human should decide; out of that comes a plan that you read before anything is built. The scaffold brings a frontend, a backend and a first flow, and it runs from the first minute: an item is filed, the flow stops at an approval, a human decides in Arasul, after that the item stands as approved or rejected, with the name of the one who decided. Building happens on your computer, deployment goes into the staging slot of the machine, you switch it live yourself. Who gets to see it there an administrator decides on the machine: an app is visible to a person only once it has been released for them, the kit's key may deploy and nothing else, and so after every deployment Ara says that the release is still missing and names the two ways to it, over the start password or in the machine's own interface. On a plain machine the same app runs over Compose, and the kit tells you what is missing there: login, flows, permissions.

With `/feedback` the loop closes: staff report through the icon above every app on an Arasul device what is missing or wrong, and the command fetches the open items of one app into the session with a key of its own, orders them, spots duplicates and proposes an order. You decide per topic: implement, reject with a reason, or later. What you release goes only into the test version, through plan, build with tests and rollout, and the state of each item is set on the device along the way. Live you switch yourself. Screenshots reach the session only if the administrator allowed them for that app; otherwise it works with text, page and app and says so.

With `/root` you lay out the root folder of a whole house, next to the kit and not inside it. Without a switch it is a scaffold: rules with a table that says where the truth stands, skills and agents, a list of the places where the work happens, the folders of level 1 that the house names, and its own check script that runs with Node alone. Places, GitHub repositories and foreign folders such as SharePoint, are named in the list and never copied. Nothing in the tree runs by itself: the boundary hook that keeps a session in the root from writing into a place and the permission rules are a proposal, and a separate step enrols them into your own settings after your consent, with a checksum. Company sheets, a roadmap with a card stack and experiments are the method, an addition you can choose with `--method` or lay in later. `node .ara/tools/root.mjs --path <folder> --example` lays out an invented company as a showcase, and its own check script finds nothing in it. With `--deploy` the root goes into its room on an Arasul device and lives there: whoever is given the room gets the root at the top of their own tree with the next sync of the bridge in the root.

Invoices the kit only writes if you want it to: `/init` asks, and only then does `/invoice` exist. The command takes the line items from the offer in the customer file, assigns the next number from your number range in `business/`, checks the mandatory fields under section 14 of the German VAT act one by one and only prints when none is missing. The PDF carries the invoice data inside itself as `factur-x.xml`, which is ZUGFeRD after EN 16931: the human sees the sheet, the customer's accounting reads the file, nobody retypes anything. What stays unchecked the tool says itself, instead of claiming completeness. An accounting system the kit does not become: incoming payments, dunning and VAT returns keep running where they run today.

The kit is open under Apache 2.0 and also runs in your own fork: `/init` fetches the version as an archive, it needs no upstream remote.

## Where Arasul comes in

Arasul is a self-hosting platform for AI in a company, and it is the one product this kit knows in detail. You do not need it. Where it would do something better than a bare machine, the kit says so once and then keeps going without it.

With Arasul the machine itself becomes a source. `/device` installs the platform: it fetches the installer with your installation code, pushes it onto the machine, runs it there with a start password and a network name, and creates the key with which the kit later rolls apps onto it. What the installer is called the artifact says itself, the kit does not guess it; the start password lands in your secret store and nowhere else. That key you can also take back: `--keys` lists what lies on the machine and marks yours, `--revoke-key` revokes exactly that one and forgets it. What the platform can do beyond that, for instance creating the first employee and sharing something with them, is in the manuals that come with the artifact: `node .ara/tools/mirror.mjs --docs` tells you which those are, and `node .ara/tools/mirror.mjs --docs --device <machine>` reads them on the machine itself, without a code, also when somebody else installed it. After that Ara asks the machine what it promises instead of claiming something: manifest, limits and endpoints come out of its contract, and if the kit does not fit, she says so before anything is deployed. That is the only thing you pay for: Arasul on a machine is a subscription per company, in three stages by the number of users. `/device` asks for the stage at exactly this point, shows you the link to the checkout and takes the installation code. Prices: <https://www.arasul.de/preis>. The installer hardens SSH so that only a key gets in afterwards, so before it runs the kit checks that login with a key works, and if not, it stops with one sentence instead of locking you out.

## Paperwork comes off the machine

For the paperwork the same rule holds as for everything else: it comes into being on the machine. `node .ara/tools/service-description.mjs --device <device>` creates the service description and enters what the machine answers, software version, contract version, models and apps, every value with its source in the document. What it could not measure stays a placeholder and gets named, and the maturity level per functional area stays your decision.

The contract templates under `.ara/vorlagen/` and the evidence under `.ara/nachweise/` are German and stay German: they are legally binding text for the DACH market, mirrored from Arasul's own control folder. The procedures around them exist in both languages.

## When something is odd

`node .ara/tools/selftest.mjs` checks, without network and without a machine, whether the kit works on your computer. The whole run takes several minutes, because one of its checks runs it a second time in a blank clone; `ARA_SELFTEST_ONLY=<pattern>` runs only the checks whose name matches, and that is no proof before a merge. Every tool answers `--help` with its header help and does nothing else while doing so. The documents are checked by `npx --yes markdownlint-cli2@0.18.1 --config .ara/.markdownlint-cli2.jsonc "**/*.md"`; the kit has no CI, both runs are the proof before a merge. `node .ara/tools/check-docs.mjs --device <device>` checks the other direction: it takes every route that stands in the kit's knowledge, holds it against your machine's contract and asks there. What no longer exists shows up before you work along it.

Secrets sit in a `.env` inside the kit or in your operating system's keychain, SSH keys stay in `~/.ssh`. Two things remain your responsibility: switch on disk encryption and set up a backup, `/init` offers you a private repository for that.

## Language

English is the kit's main language, German is equivalent and complete. `/init` asks in the first round, the answer goes into `business/profile.md` as `language: de|en`, and from then on Ara speaks that language and the tools print in it. Documents come in pairs: `README.md` and `.ara/README.de.md`, `.ara/knowledge/device.md` and `.ara/knowledge/device.de.md`, and so on for the commands and the scaffolds. The German README is the one pair that does not lie next to its English half: the root of the repository holds one README, the one GitHub shows. The self-test counts the pairs, so neither language can quietly fall behind.

The DACH region stays the primary audience. That is why the paperwork is German and why the invoice knows section 14 of the German VAT act.

## Legal notice (Impressum)

Information under section 5 DDG:

Kolja Schöpe, Dresden, Germany.

The full details are at <https://arasul.de/impressum>.

This section is the legal notice for this repository. It is what the GitHub profile points at.

## License

Apache License 2.0, see [LICENSE](LICENSE).
