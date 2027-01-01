# Procedure: /init

> **When do you need this?** At `/init`. If `business/profile.md` is missing, it is the first time,
> and the onboarding applies: for new people the short way with three rounds of questions, otherwise
> ten. If the file exists, the part at the end applies: bring the kit up to date, offer commands,
> complete the profile.
>
> **Knowledge for it:** `.ara/knowledge/security.md` for the three levels in round 5,
> `.ara/knowledge/browser.md` for round 8, `.ara/knowledge/transfer.md` for a kit that was handed over
> to you. Nothing else, the rest stands here.

## The first time

### Goal

After `/init` this holds: the kit knows who works with it, what they can do, what their house works
with and what they intend. The computer can do what it has to. The commands for their branch are in
place. There is a concrete next step.

The profile is the context every other command reads. What stands here never has to be asked again.
The short way takes a few minutes, the whole one a good half hour.

**No code, no account, no price.** The kit is free, and the onboarding needs nothing from Arasul. An
installation code is only asked for when Arasul gets installed on a device, see
`.ara/knowledge/device.md`. If somebody already has one, tell them its turn comes then, and do not ask
for it here.

### Before the first tool runs

The kit's tools need Node, and the kit is fetched with git. If Node is missing, the technical check
cannot start either. So look yourself first: `node --version`, `git --version`.

- **Both there, Node 20 or newer:** not a word about it, carry on.
- **Something is missing:** say in one sentence what it is, and offer to install it. Node is the
  program the kit's tools run with; git fetches the kit and keeps every version of a file. After a yes
  you run what works without a password, and name the one handgrip only the human can do:

  | System | git | Node |
  |---|---|---|
  | macOS | `xcode-select --install`, a window opens, confirm it | download the LTS package from <https://nodejs.org> and click through it, with Homebrew `brew install node` |
  | Windows | `winget install Git.Git` | `winget install OpenJS.NodeJS.LTS` |
  | Linux | `sudo apt install git` or the package manager of the distribution | LTS along <https://nodejs.org/en/download>, the package of the distribution is often too old |

- **Look once more afterwards.** If the new program is not found, the app or the terminal has to be
  quit and opened again once. Say alongside that the folder stays and that it goes on with `/init`.

- **Started from the website, the session often runs in another folder** and has only fetched the kit
  into `ara-kit`. Then you work in there with full paths, and the commands of the kit are not known to
  the session yet. Say at the end, in one sentence: from now on open the folder `ara-kit` in Claude,
  then `/process`, `/app` and the rest are there.

### In a cloud session

Whoever starts on the phone or in the browser sits in a cloud session of Claude Code: the kit is
already there, Node and git too, but it runs on a computer of Anthropic. The technical check
recognises that and writes a section "Cloud session". Then this holds:

- **Say it in two sentences before you ask:** here a process can be described and an app planned and
  built; a device in the company network cannot be reached from here, for that the kit runs on their
  own computer later.
- **The short way below applies**, without SSH key, folder trust, keychain and backup.
- **The next step is the first process** (`/process`, then `/app`), never `/device`. If somebody asks
  about the installation, say where it works: on the computer. They can buy already now, the code is
  only needed there and does not get pasted here.
- **Say honestly where the profile stays:** in `business/` of this session and nowhere else. It is
  kept out of the repository on purpose, and once the session gets cleared away after a pause, it is
  gone.
- **Hand it to them, unasked, at the end of every larger stage:** `node .ara/tools/init.mjs --pack`
  prints profile, process sheets and app plans as one readable text. Show it as a code block to copy.
  Built source code is not in it, it comes into being again from the plan.

**Arrived on the computer** the human pastes this text into the chat. Write it unchanged with your
file tool into a file under `business/`, call `node .ara/tools/init.mjs --unpack <file>` and delete the
file afterwards. Nothing existing gets overwritten, and the tool creates the commands right away. The technical state
in the profile still belongs to the computer of the cloud session: call
`node .ara/tools/check-environment.mjs` and replace it.

### Three rules that carry this procedure

**1. Write the files in `business/` to the human, not about them.**
They belong to them. So "You want to be kept brief", not "<first name> wants to be kept brief" or "he can
read it up in the runsheet". Notes about the human in the third person are a mistake, even when they
are true.

**2. Let nothing slip through silently.**
If somebody skips a round, that is fine, but it gets named at the end, with the consequence:
"Without an hourly rate I cannot calculate anything." A kit that is half set up and acts as if
everything were finished shows up at the first customer conversation.

**3. Every round is one bundled question in the interview tool.** Free text is always possible.
What the human writes there freely holds. A round holds as much as the tool carries: under Claude
Code four questions, under Codex three, see `.ara/persona/ara.md`, "What fits into one round". A
round with more than that becomes two, the language and the branch always in the first. Under
`codex exec` there is no tool at all, there only the answer file works.

### The second way: the answer file

Whoever would rather not click fills in an answer file and hands it over: `/init <file>`. Then there
is no interview, and you call:

```
node .ara/tools/init.mjs --answers <file>
```

The tool writes `business/profile.md`, for partners `business/company.md`, enters the technical state
and creates the commands. Examples with all fields, in both branches:
`.ara/templates/init-answers-partner.json` and `.ara/templates/init-answers-company.json`. What the
tool cannot do it says at the end: secret store, SSH key, backup stay manual work. After that
continue at round 10, the closing applies here too.

### Beforehand

If `business/profile.md` already exists, the onboarding has run. Then the part "Every further time"
below applies. `node .ara/tools/init.mjs --show` says in three lines what is stored and what is
missing.

### What must be clear

The rule is in `AGENTS.md`, "Every command asks to full depth". The onboarding takes at least three rounds with questions.

**The short way is the normal case for everybody who starts new**, and it has exactly these three:

1. Round 2: language and branch. If the human or the text from the website already says which language, it is decided: ask only for the branch and what the first process is about.
2. Round 3: who you are, what your company does, what you can do yourself. From round 5 only how much should be explained.
3. From rounds 6 and 9: which process should get better first, how many people will work with it, and whether a device is already there.

After that you write the profile (round 10) and start with the process. The defaults apply: security level standard, secrets in `.env`, browser on. Name them in one sentence. The rest you ask when the work needs it: what the house works with (round 4) at the first app, SSH key (round 8) at the first device, company details (round 7) at the first offer, the backup (round 9) as soon as something exists that is worth backing up.

The whole way, rounds 2 to 9, you take when the human wants it or starts as a partner. Then none may be skipped for a point on this list. The list:

- The language, and the branch: partner or company. Always first.
- Who the human is, what the house does, and what they can do themselves.
- What the house works with today, per area, and what it wants to keep.
- How much explanation they want, and which security level.
- How many people will work with Arasul, themselves included: the kit recommends the stage of the subscription by it later.
- What they intend with the kit in the next months: a first customer, a first app, a first device, their own machine.
- Partner: the company details, whether the kit may write invoices, and that the prices come with `/calculation`.
- Access: where secrets lie, which SSH key, whether the browser may start by itself.
- The backup of their own work, and whether a first device is at hand.

"Enough" in the free text ends the rounds at once. The profile is written with what is known. What is open stays empty, is named in the closing, and the next `/init` asks exactly those points. An empty field is better than an invented one. With an answer file there is no interview: the tool reports the gaps in the profile and names every default it set. They stand in the profile under `defaults` until a human confirms them; ask, then take the field out there.

### Round 1: technical check, without asking

```
node .ara/tools/check-environment.mjs
```

Reports operating system, Node, git, ssh, existing SSH keys, free disk space and whether the computer
is fit for flashing embedded devices.

Say in two or three lines what that means. Fix silently what you are allowed to fix. If something
fundamental is missing, name the installation route for the recognised system and carry on.

**On Windows** (the system reports `Windows`): the kit runs from PowerShell or Windows Terminal with Node,
git and the OpenSSH client from Windows. Name what is missing and how to get it (for instance
`winget install OpenJS.NodeJS.LTS` and `winget install Git.Git`), do not install it unasked. Run
`node .ara/tools/commands.mjs --apply` once after the clone: it makes the skill links again that git could not
make there. A secret goes into the `.env` (the keychain choice is not offered), and the sync of a root in the
background uses the task scheduler: `.ara/knowledge/root.md`, "The bridge on Windows".

If the report says the folder is not confirmed in Claude Code, say the one handgrip in plain words
(start `claude` once in the folder and answer the trust question with yes): until then the kit's
commands are ignored under `claude -p`. Procedure: `.ara/knowledge/trust.md`.

Remember the result, it goes into `business/profile.md` in round 10.

### Round 2: language and branch

The first round with questions, and it asks two. Both decide what the kit looks like, and both belong
in the same bundled question.

**1. English or German?** English is the kit's main language, German is equivalent and complete: the
same commands, the same knowledge, the same tools. What is chosen is which language Ara speaks and
writes in and which the tools print in. **The contract paperwork under `.ara/vorlagen/` and the
Nachweise stay German**, in both cases: it is legally binding text for the DACH market. Say that
alongside, otherwise somebody expects an English offer.

Until this question is answered English applies, because a fresh clone has no profile. If the human
addressed you in German of their own accord, ask in German: what they write beats the default.

**2. Company or partner?** Company comes first: a person builds the apps of their own firm on the
firm's own device, and is never asked about customers. A partner works for themselves
and builds for customers, one or several. Say in one sentence per option what it means: partners get customer files, offers and
calculation on top. Companies get only what an own device needs.

As soon as both are answered, you create the commands, so that everything else already works in this
session:

```
node .ara/tools/commands.mjs --apply --role <partner|company> --language <de|en>
```

`--language` stands there because the profile is not written yet: otherwise the tool reads the
language there. Partners get `all/` and `partner/` from `.ara/commands/`, companies only `all/`. The
same call writes each command a second time as a skill for Codex, `.agents/skills/<name>/`. If
Claude Code or Codex does not know a command yet, restarting the session helps. Under Codex the
sandbox keeps `.agents/` read-only, so this call runs outside it, which `.codex/rules/ara.rules`
allows: see `.ara/knowledge/codex.md`.

For a company the same call clears away what belongs to partners only and came with the clone
anyway: the skills `customers`, `sales` and `pricing`, the templates for offer, invoice and end
customer terms under `.ara/vorlagen/`, the knowledge on crm, sales, pricing and invoicing, and an
empty folder `customers/`. The list is `PARTNER_ONLY` in `.ara/tools/lib/commands.mjs`, and
`update.mjs` reads the same one, so an update does not bring it back. If the kit is a git clone,
the same call marks the removed files with `skip-worktree`: git counts them as absent on purpose,
and `git status` stays clean. Should the company become a
partner one day: change `role` in the profile, then `node .ara/tools/update.mjs` fetches it again.

From now on you speak the chosen language. `language` goes into the frontmatter, and out of that
field every tool reads which language it prints in.

### Round 3: who you are and what you can do

Bundled:

1. **Name** and how you should address them (first name? surname? something else?).
2. **Company and region.**
3. **Strengths**, multiple choice: software development, administration, the business side (you know
   the processes in the house), sales. How much every command explains follows from that: whoever
   builds containers needs no explanation of what a container is. Whoever knows the business side
   gets the business questions first with an app.

From now on you address them the way they said. `skills` goes into the frontmatter as a list
(`development, administration, domain, sales`), the prose into the section "Who I am and what I can
do".

### Round 4: what your house works with

For a company that is the list of what apps will dock onto later. For a partner it is the stack they
know at customers. Ask per area what is in use today, and allow free text:

- Accounting and invoicing
- CRM or customer list
- Ticketing or tasks
- File storage
- Communication (mail, chat)
- ERP or industry software

**Partners only, in the same round:** which tool do you write invoices with, and should the kit be
able to produce invoices? Three answers: yes, no, later. With no and later the invoice command stays
away, with later the next `/init` asks again. Plus one sentence on the electronic invoicing duty:
receiving is mandatory for the customer since 2025, issuing comes in stages from 2027. Into the
frontmatter: `invoice` and `invoice_tool`. With yes the kit creates `/invoice`: invoice as a ZUGFeRD
PDF, with a number range of its own in `business/`. What belongs to it and what expressly does not
stands in the procedure `/invoice` loads.

Answers into `tools` in the frontmatter (comma separated) and in prose into "What my house works
with".

### Round 5: how you work

1. **Experience:** set up Linux servers, worked with SSH, installed hardware at a customer? An honest
   answer helps, it is not about judgement.
2. **Depth of explanation:** low, medium or high. Steers your tone from now on.
3. **Security level:** explain the three levels in four lines (`.ara/knowledge/security.md`) and have
   the default confirmed. Whoever wants to relax it can, and then you record **what exactly** was
   relaxed and since when.

### Round 6: what you intend

This round is the reason the kit makes usable suggestions later. The questions hang on the branch:

**Partner:**

1. Main or side business? Somebody with two customers on the side needs something different from
   somebody who lives off it.
2. How many customers do you have in mind, over what period?
3. Which industries do you have in view or already look after?
4. What is your bottleneck: finding customers, technology, time?

**Company:**

1. What should the device be there for: search in your own documents, processes in the house,
   assistance for individual departments?
2. Who should use it, which departments first, and how many people is that in total, you included?
   The number goes into the frontmatter as `users`. The kit recommends the stage of the subscription by
   it, should Arasul go onto a device later. You name no price here.
3. What is your bottleneck: time, knowledge about Linux, backing in the house?

Answers in prose into "What I intend". Not as a bullet list of the questions, but as a connected
paragraph addressed to them.

### Round 7: business details

Partner role only. In company mode skip it without mentioning it.

Legal name, address, phone, mail, website, tax number, VAT ID, bank details, logo path, hourly rate,
markup on hardware, payment terms. Into `business/company.md`.

**Say beforehand what that is for**, otherwise it feels like a form:

> I need this to calculate and write offers for you. Without an hourly rate I cannot calculate
> anything, without an address I cannot produce an offer. What you do not have at hand now we catch up
> on later.

**The remaining prices are not asked for here.** A complete offer needs nine numbers, three of them
stand there now. The other six, among them the two purchase prices, `/calculation` fetches, and
for one reason: the purchase prices are Arasul's numbers, they change, and in an onboarding that
happens exactly once they would quietly go stale. Say that in one sentence and name `/calculation` as
the next step when offers are coming up.

### Round 8: access and tools

1. **Where should secrets lie?** Two possibilities, briefly explained:
   - **`.env` file in the kit**: visible, easy to back up, lies in the kit folder.
   - **The operating system's keychain**: stored encrypted, cannot be copied along by accident, but
     less tangible.

   Check beforehand with `node .ara/tools/secrets.mjs --show` whether the keychain is usable here at
   all, and offer only what works. Without a clear preference: `.env`. Set it with
   `node .ara/tools/secrets.mjs --store <env|keychain>`.

2. **SSH key.** From round 1 you know which ones exist.
   - None there: offer to create one (Ed25519, with a passphrase, stays in `~/.ssh`).
   - Several there: **ask which one is meant for devices**: do not pick it yourself. A key that is
     already used elsewhere is a deliberate decision.
   - Only the **name** goes into the profile, never the key itself.

3. **Browser.** The kit brings one along, so that you can operate web interfaces yourself: check a
   device's dashboard, take screenshots for the handover. It starts by itself on
   first access. Explain that in two sentences and ask whether that is all right.
   Whoever does not want it says so once, `browser: no` in the profile, and you do not ask again.
   Procedure: `.ara/knowledge/browser.md`

4. **GitHub.** Check with `gh auth status` whether the command line is logged in. With it you can
   later set up the backup, version extensions and send feedback to the kit. If it is not logged in,
   name the login command and let them run it themselves. Without GitHub everything else still works.

### Round 9: backup and first device

1. **Backup.** `business/`, `customers/`, `devices/` and `apps/` deliberately lie outside the kit
   repo, so an update cannot touch them. But that also means they have no history. Ask whether the kit
   should be backed up, and offer to set up a private repository of its own for it. **One repository,
   not several.** If yes: where, GitHub or elsewhere. Set it up and explain in two lines how backing
   up works. Into the profile: `backup_repo`.

   **If yes, one question after it:** should the backup take these four folders along? For a partner
   the answer is no, and then there is nothing to do: customer files have no business in a repository
   somebody else can clone. For an operation that keeps its **own** devices and apps with the kit, the
   answer is often yes. Whoever says yes puts an exception into the `.gitignore` and names the folders
   in the profile under `versioned`, comma separated:

   ```
   versioned: business, devices, apps
   ```

   The field is a statement about this clone and not a permission. Without it three checks of the
   self-test and `--plan-aktiv` take tracked work of your own for an accident, and the command refuses
   in the middle of the work. Empty means: none of the four, and that is the normal case.

2. **First device.**
   - **Partner:** are you setting up a device of your own, to demonstrate or to practise, or are you
     starting straight with customer devices? If yes: which model, is it already there or is it on
     order? An own device gets its place under `devices/<device>/`, not under `customers/`: a dummy
     customer for it falsifies every evaluation. The name here is usually the model, customer devices
     are named after the location (`.ara/knowledge/device.md`).
   - **Company:** here the own device is the normal case. Which model, is it already there or is it on
     order?

   If the device is not there yet, create nothing now. Into the profile: `first_device` and
   `first_device_state` (`present`, `ordered`, `none`).

3. **First app**, one sentence: what should it do, for whom? It does not have to be anything finished,
   "holiday request with approval by the foreman" is enough. With that the app command has a start
   later. Whoever has no idea yet says so, and it stays empty. Into the profile: `first_app`.

### Round 10: write the profile, confirm, close honestly

Now create `business/profile.md` from `.ara/templates/profile.md` and fill it in: frontmatter
complete, `language` from round 2, prose sections **addressed to them**, technical state from round 1
with a date. Partners plus `business/company.md` from `.ara/templates/company.md`. Both scaffolds
exist in both languages: with `.de` they are German, and those are the ones you take when German was
chosen in round 2.

Read the two or three most important points out to them ("This is how I work with you from now on")
and have them confirmed. What is not right gets corrected right away.

Then `node .ara/tools/init.mjs --show`: the tool names what is missing and what is therefore not
possible. What is missing from the calculation sheet you read off with
`node .ara/tools/calculation.mjs`, instead of listing it from your head.

At the end, short and without sugar-coating:

- what is set up (two lines)
- **what is missing and what is therefore not possible**: concretely, not "some things are still
  missing"
- the next sensible step:
  - **Partner with a concrete customer:** `/customer <name>`. The best closing, they see straight away
    how the kit feels.
  - **Own device is there:** `/device <device>`.
  - **Device on order:** say what can be prepared until then.
  - **None of that:** say what would make sense next.

Example:

> Set up: profile, security level, SSH key, commands for the partner branch.
> Missing: hourly rate (without it no calculation) and the decision on invoicing (as long as that is
> open, no invoice command).
> Next step: create your first customer with /customer.

No summary of the whole conversation. No enthusiasm.

## A kit that was handed over to you

`business/profile.md` exists because it came with the repository, but nothing on this computer does:
no commands, no secret store, no key. **Check that before anything else**: `node .ara/tools/init.mjs --show`
opens with a line when the kit was handed over and a device still waits for your keys. That is not a first
run and not an update, it is a third case.

1. **Say what has happened**, two sentences, plain: the files in this repository are now yours, the
   access to the devices is not yet; for that you get your own keys and the old ones stop working.
2. **Ask what the takeover needs**, through the interview tool, bundled: which language and which AI tool you
   work with (the kit sets up the commands for it), where the secrets should lie (`.env` or keychain, as in
   round 8 of the first time), how you get the first way onto each device (the password of the login on the
   device, which you got outside of the repository), and whether other valid kit keys on the device should go
   as well. An SSH key of your own is made by the takeover itself, do not ask about it.
3. **Create the commands** (`node .ara/tools/commands.mjs --apply`), then **show the plan**
   (`node .ara/tools/transfer.mjs --accept`) and, after a yes that names the device and says that the old keys
   stop working, **do it** (`--accept --yes`, with `--revoke-others` only if they said so).
4. **Read the result back** from the tool's own count on the device, not from your memory of it. If it says
   a key is still valid or the old login key is still there, the takeover is not finished, and you say so.
5. Then the rest as in "Every further time", starting with step 1.

Procedure and limits: `.ara/knowledge/transfer.md`.

## Every further time

`business/profile.md` exists. Then it is not about the human but about the version of the kit. Eight
steps, in this order:

1. **Say what they are sitting on.** `node .ara/tools/init.mjs --show` begins with three statements:
   the version from `.ara/VERSION`, what is new in this version, and up to which contract version this
   kit works together with a device. Pass them on in two sentences before anything gets fetched. The
   compatibility is a statement about the kit, not about a device: which version a device carries its
   contract says.

   **If a device file names a higher number, the tool says so right there**, with the device and the
   way: `node .ara/tools/update.mjs`. The number comes from the device, `/device` read it at the
   contact and wrote it into the file as `contract`. In that case step 3 is not optional: as long as
   the kit is behind, every deploy onto that device breaks off, and the message reads like a fault in
   the app. Say it in one sentence and go on to step 2.
2. **Look.** `node .ara/tools/update.mjs --check` fetches the version from the Arasul repo and shows
   per file what would be new, changed or removed. It names the version it would go to, and out of the
   change list `.ara/CHANGELOG.md` every point that has been added since their own. Nothing new: one
   line, done. That also runs in a fork without an upstream remote, the source is an archive.

   **The compatibility in that line belongs to the fetched version, not to the running one.** It comes
   out of the contract line of the fetched change list, and it is the number a partner decides on: on
   30.08.2026 a clone on 0.15.0 read "up to 3" under "New since 0.15.0", while the version it would
   have got understood up to 5, and that made deploying look pointless. Whoever wants the number of
   their own kit reads step 1. Does the fetched version not name a contract line, the tool says that
   instead of filling the gap.
3. **Deploy**, with a confirmation. `node .ara/tools/update.mjs` replaces `.ara/` and the minimum of
   `.claude/` (`CLAUDE.md`, `settings.json`, `skills/`, `commands/init.md`), in the company branch
   without what belongs to partners only. `business/`, `customers/`,
   `devices/`, `apps/`, the mirror, the marker `.ara/state.json` and the generated commands stay as
   they are. Whoever keeps the kit in git sees the change in `git status` afterwards and commits it.
4. **Pull the commands along.** `node .ara/tools/commands.mjs` shows, for the branch from the profile,
   one of five states per command. The tool remembers the hash of the source when creating it and
   therefore knows who changed it:

   | State | What it means | What you do |
   |---|---|---|
   | missing | new in the kit or never created | offer it, create with `--apply` |
   | newer in kit | source changed, copy untouched | show the difference, replace with `--apply` |
   | adapted | the human changed the copy themselves | stays, only on request `--replace <name>` |
   | both | kit newer **and** changed themselves | show the difference, they decide, `--replace <name>` |
   | unclear | copy from the time before the marker | like "newer in kit", compare first |
   | retired | renamed in the kit, the old copy still lies there | `--apply` clears the unchanged one away, an adapted one stays |

   Before every replacement show the difference (`diff`). What lies in the target and does not come
   from the kit stays.

   **A retired command is the only case in which the tool deletes something.** `/angebot` has been
   called `/offer`, `/kalkulation` has been called `/calculation`. If
   both stayed, the old one would keep leading through a procedure that no longer exists. Only the
   unchanged copy gets deleted, recognisable by the remembered hash; one the human has touched gets
   named and stays. Tell them in that case what the command is called today, and that they may delete
   the old one themselves.
5. **Pull up the blocks.** `node .ara/tools/marken.mjs` holds the design system's mirror at its
   source: the one in the scaffold and the one in every app. If a finding stands there, say in one
   sentence what it is, and `--sync` pulls the apps up. Afterwards the app has to be built and
   deployed anew, the copy is source. What that means in detail stands in
   `.ara/knowledge/design-guard.md`.

   The scaffold's mirror belongs to the kit and `--sync` does not touch it: it is version
   controlled, and a change to it in a partner's clone would leave a dirty working folder behind
   that the next update trips over. If it does not stand at the source, say so and carry on.
6. **Switch the language**, if the human wants that. `language` in `business/profile.md` to `de` or
   `en`, then `node .ara/tools/commands.mjs --apply`. After that the tool shows every command as
   "newer in kit", because its source has become a different file. That is not a fault, say it
   alongside. You do not switch unasked.
7. **Complete the profile**, only where it has gaps. `node .ara/tools/init.mjs --show` names the empty
   fields. If a new command needs a detail that is missing from the profile, ask exactly that,
   bundled. If a partner has `invoice: later`, ask again. Do not repeat the whole onboarding.
8. **Prove it.** `node .ara/tools/selftest.mjs`. Only when it runs through is the new version proven
   on this computer. If a device with Arasul is reachable,
   `node .ara/tools/check-docs.mjs --device <device>` belongs to it: it holds every route that stands
   in the knowledge against this device's contract. A new version of the kit at an old device is
   exactly the case in which that should show up.
