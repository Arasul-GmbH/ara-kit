# Procedure: /device

> **When do you need this?** At `/device`: create a device, check it, judge it, and then know
> what comes next. From the file to the handover.

## What `/device` does

One command, two situations. **Without a file** it creates one and checks the device. **With a
file** it checks again and says where things stand. The same tool does both:

```
node .ara/tools/device.mjs --host <address> --user <name> --name <device>   first time
node .ara/tools/device.mjs --host <address> --name <device>                 first time, HTTPS only
node .ara/tools/device.mjs --name <device>                                  every further time
node .ara/tools/device.mjs --name <device> --json                           for evaluation
```

**Without `--user` the file is created over HTTPS** (`ssh: none`): building apps needs no SSH. The
tool measures address and certificate and reads the contract with a kit key; hardware and verdict
stay open until `--user` is supplied. Installation and licence need SSH.

For a customer device `--customer <customer>` comes along. The tool:

1. creates the file `device.md` from `.ara/templates/device.md` if it is missing,
2. checks the SSH connection with a key, without a password prompt,
3. runs a reading script on the device: hardware, system, memory, Docker, Ollama as a program or
   as a container, traces of Arasul,
4. recognises the device from that, without prior knowledge, and says how well backed that is,
5. delivers the verdict and writes finding, profile and verdict into the file, under "Prüfungen",
6. reads the device's contract, if there is an interface to expect one at, and says whether this
   kit understands it,
7. remembers the device in `.ara/state.json`,
8. names the next step.

**Step 6 is the one that spares a search in the wrong place.** The contract carries the number the
device stands on, and the kit knows the highest it understands. If the device is ahead, `/device`
says so at the first contact and names the one way out, `node .ara/tools/update.mjs`. Up to 0.19.1
that only came out at a deploy, as "Nothing deployed", and on 30.08.2026 a partner looked for it in
their app for three hours. The number goes into the file as `contract`, so that `/init` finds it
again without the device. What could not be read stays unmeasured and gets named as such: a
platform that is just coming up says nothing about its version.

It only reads. The interventions are `--install`, `--deploy-key` and `--admin-call` with a verb
other than GET, all further down, all only on request and after confirmation.

## What must be clear

The rule is in `AGENTS.md`, "Every command asks to full depth". Read what the device can tell (hardware, system, Docker, services) over SSH, do not ask the human for it.

- Which device it is, and whether it belongs to a customer or to the house.
- How it is reached: address, SSH user, port, the name of the key, and from where.
- What it is for: which workload, how many people, which apps. That decides the verdict.
- Where Arasul is going to run: a server is there, rent, buy, or through Arasul (`--where`). Asked also when this computer would do.
- The verdict and what follows from it, and separately whether language models run on the device or through a provider.
- On a rented server: whether the company already has a private network and who otherwise creates the account for it, and where the backup outside of the server goes (`.ara/knowledge/off-site-backup.md`). Once everything stands, one time: private network (recommended) or an own address.
- Arasul: whether an installation code already exists, and otherwise which stage fits. Asked once, a no stays noted.
- How far the setup is: the phase in the runsheet.
- For the first employee: who, and with which role.
- Where the backup goes.
- At the handover: who attends, and who signs.

What is open stays in the device file as an assumption, with the date. A hardware value is never an assumption, it is measured.

## Where the file lies

| Device | Place | Call |
| --- | --- | --- |
| without a customer, both branches | `devices/<device>/` | `--name <device>` |
| customer device, partner only | `customers/<customer>/devices/<device>/` | `--customer <customer> --name <device>` |

A company has only the first case. A partner has both: their own devices (demonstration, practice,
own operation) lie under `devices/`, the customers' under the customer. No dummy customer for an
own device, that falsifies every evaluation.

**Device name:** lower case, digits, hyphens. For customer devices after location or role
(`zentrale`, `werk2`, `praxis-eg`), not after the model: the model stands in the file and can
change, the location stays. For devices without a customer the model is a good name (`orin`,
`dgx-spark`), because the location does not tell them apart.

## Recognition, and how well backed it is

**The tool needs to be told nothing about the device.** It reads what the device says about
itself and prints five things, each with the place that gives it: whether it is reachable, the
vendor (`/sys/class/dmi/id/sys_vendor`), the model (`/proc/device-tree/model` or DMI), the
architecture and the running system.

Out of that comes the **device profile**, and the tool prints that as its own section:

- **The kit profile.** One sheet per device under `.ara/knowledge/devices/`, and the sheet says
  what date it is from and where its knowledge came from. That is a statement about hardware,
  not about the product, and it is written down: nothing is researched at runtime. If no sheet
  fits, the tool says so instead of putting up something similar.
- **The catalogue profile.** The profile the product carries for this hardware. It only gets
  named when the mirror really has it, and only when the memory fits the variant: `orin-64` on
  an Orin with 32 GB would be a promise about memory this device does not keep.
- **The verification level.** The field `verification` from the catalogue, read from the mirror.
  `live` means verified on real hardware, `emulation` means only checked under emulation,
  `follow-up` means built from manufacturer documentation and tried on no device.

**This line stands before every intervention, not after it.** Whoever installs on a device
should have read beforehand what the kit is going by and how far that carries. Without a mirror
there is no level, and then the tool says that it cannot read it. It guesses none.

A device that is not here can be talked about too:

```
node .ara/tools/device.mjs --name thor --probe <file with findings>
```

That is the dry run. Same recognition, same profile, same verification level, findings from a
file instead of from a device. **It writes nothing and changes nothing**, and it refuses
`--install`, `--deploy-key` and `--admin-login`. That is how a partner finds out what the kit
would say about a device before they buy it.

## The verdict

Two questions, answered separately: does the device carry Arasul, and does it carry language models of
its own (`local_ai` in the file)?

| Verdict | Recognised by | What follows |
| --- | --- | --- |
| **supported** (`supported`) | a sheet under `.ara/knowledge/devices/` whose `support` says so | Continue below at "After the verdict" |
| **fits, not yet tried on a device like this** (`fits`) | 64-bit Linux on x86, enough memory and disk, with or without graphics | The same way, without language models on the device. Say the sentence before you install |
| **not tried yet, possible with guided adaptation** (`adapt`) | other 64-bit Linux, an announced device, or an open point such as too little disk | `.ara/knowledge/server.md`, "Adapting", and `--untried` |
| **a workplace, not a server** (`workstation`) | a Mac, Windows, also the Linux inside Windows | Build here. Where Arasul runs: `--where` |
| **does not carry Arasul, we note it down** (`unsupported`) | no 64-bit Linux | Noted in the file with a date. `--where` |

Which hardware the kit knows by name stands in the sheets, a new device is a new sheet; the rule for
everything else stands in `.ara/tools/lib/device.mjs`. What applies on a device (model, engine, memory)
still stands only in the mirror: `.ara/knowledge/identify-device.md`. A file with the verdict `soon` was
written before 0.112.0, the next check renews it.

**Noting down** means: `verdict` and `noted_on` stand in the file. That keeps it visible which
devices were asked about, and the human can pass that to the product team.

**Without Arasul it ends here, and it ends helpfully.** The tool closes with three things, and
none of them is a sales pitch: what Arasul would bring in one sentence (login, staging and going
live for apps, permissions, flows, backup and maintenance), which devices carry it today
according to the sheets, and a calm sentence on the licence. The kit is under the Apache licence
2.0 and stays usable without Arasul; what Arasul costs stands under "The installation code" below, and the
tool says it in one sentence.

**Questions about Arasul need no device.** Somebody who tries the kit on their laptop and then
asks what it actually is gets an answer, from `.ara/knowledge/extensions.md` and, for a partner,
the skill `sales`, and an honest "I do not know that" where the answer would be a
product value the kit cannot reach. Say nothing more than was asked, unless the human starts.

## When SSH does not stand

The tool creates the file anyway and enters `ssh: refused`. Then, in this order:

1. `node .ara/tools/find-device.mjs --host <address>`: does anything answer there at all?
2. Roll out a key, procedure `.ara/knowledge/remote-access.md`. The private key stays in `~/.ssh`,
   the kit only holds its name.
3. Once more `node .ara/tools/device.mjs --name <device>`.

If the target is this computer itself (`localhost`) and SSH is off, the tool checks locally and
writes `ssh: local` into the file. That is enough for the file, not for remote access.

**Building apps needs no SSH.** If Arasul already runs and somebody has an account as
administrator, the kit key comes over HTTPS, "The kit key" below. SSH is needed for installing,
for the hardware check and for `/maintain`, not for `/app`.

## Docker and Ollama

The tool recognises both and says whether they are there. It sets them up only on request:

```
node .ara/tools/device.mjs --name <device> --install docker,ollama
```

That is a level 2 intervention (`.ara/knowledge/security.md`): name intent, target and way back
beforehand and have it confirmed. It runs on Linux only, needs root on the device and uses the
manufacturers' installation routes. On a Mac it stays manual work, the tool says so itself. After
the installation it checks again, so that the file carries the state and not the intention.

**If sudo asks for a password on the server**, as after every ordinary installation of Ubuntu Server, the kit
stops before it changes anything and prints one line. The human runs it once at a terminal of their own and
types the password there, and never gives it to you. The same applies before `--install arasul`.

**Docker Compose stays as Docker delivers it.** Only older versions of Arasul stop in the middle with
Compose 5. Whether the fetched artifact is one of them the kit reads in it: then `--install arasul` stops
before the installation and names `--install docker`, and that takes the newest 2 version from Docker's
package source. Otherwise it does not touch Compose.

**A rented server needs a private network as a third thing**, `--install private-network`, and that
before Arasul. The kit recognises such a server by its public address or by the provider and names the
step by itself: `.ara/knowledge/server.md`, "Renting". It never asks a device in the company network for
it.

**Ollama can lie on the device as a program or run in a container.** The tool recognises both and
says what it found: `present` for the program, `container` with the name of the container,
`missing` for neither. On a device with Arasul the container is the normal case, and "missing"
would be wrong there: putting a second Ollama next to it would mean putting a second model into the
same memory. That is why the tool only offers to set it up where nothing really runs.

On a device that is not supported, Docker and Ollama still make sense: apps can be built and models
tried out with them. What is missing is Arasul.

## After the verdict: supported

From here on the loop of every setup applies: **check the precondition, do it, prove it, write it
into the runsheet.** The memory is the runsheet, not the conversation, because a setup takes hours
and survives sessions.

```
node .ara/tools/runsheet.mjs --create --device <device>            create
node .ara/tools/runsheet.mjs --device <device> --show               read the state
node .ara/tools/runsheet.mjs --device <device> --phase <n> --state <done|paused> \
  --entry "What was done. Evidence: what you checked and what came out of it."
```

For customer devices with `--customer <customer>`. An entry without evidence is worthless. "SSH
hardened" says nothing. "SSH hardened, login with a password is now refused, with a key it works"
is evidence. If something is stuck: `--state paused`, say what you see, do not keep trying past
the fault.

The phases of the runsheet and what applies in each:

- **0 Preparation.** Settle the network question with whoever looks after the network: fixed
  address, internet, firewall. Token stored? `node .ara/tools/secrets.mjs --show` says so without
  showing the value. Fix a fallback plan: what happens if it does not get finished. Estimate the
  time honestly.
- **1 Operating system.** Only if the device has none yet or needs a different one. Procedure
  `.ara/knowledge/boot-and-flash.md`, for a Jetson AGX Orin `.ara/knowledge/flash-orin.md`
  with a check step per section. A disk gets written only after an explicit yes.
- **2 First contact.** `/device` has already done that: SSH stands, the file has address, login
  name, port and key name. From now on every command runs through
  `node .ara/tools/remote.mjs --device <device> --command "…"`.
- **3 Install Arasul.** One call, see "Installing Arasul" further down:
  `node .ara/tools/device.mjs --name <device> --install arasul`, with `--keep-ssh` when SSH has
  to stay as it is. Read the output along, stop at errors. Evidence: the device's contract can be read and fits the kit,
  `node .ara/tools/app.mjs --device <device> --contract`. When the installer went through and the
  platform runs, the tool sets `status: installed`; after an aborted attempt it stays `installing`.
- **4 Follow-up.** First check whether something is missing, the product handles some of it
  itself. The default model: the installer fetches it in the background, whether it came and how long
  it takes stands under "The default model" below, name resolution, harden access (only once key login demonstrably works,
  and keep the running session open), network hardening, remote access along
  `.ara/knowledge/remote-access.md`. If port or login name change: pull them into `device.md`
  immediately.
- **5 Evidence.** Checklist in `.ara/knowledge/handover.md`. Services healthy also after a restart,
  a real case with AI delivers a sensible answer where AI is set up, a flow stops at its approval and
  goes on, remote access from outside the network. The last point is skipped most often, a mobile connection is enough to
  check.
- **6 Handover.** `handover.md` out of the runsheet, short guide from
  `.ara/templates/quickstart.md`, hand over the access, show the emergency off. `status: live` and
  `accepted_on` in `device.md`, runsheet to `done`. With an own device there is nobody to hand over
  to: then `device.md`, the runsheet and the evidence from phase 5 remain.

If the device already carries Arasul when `/device` finds it, that is not a case for a setup but
for the kit key and afterwards for `/maintain`.

**From the running Linux onwards the kit works by itself**, and the piece after the
installation is the self-healing: when something of Arasul does not run any more,
`node .ara/tools/heal.mjs --device <device>` starts it again, only inside the Arasul
directory tree, never the bootloader, with every step in the device file and a way back per
step (`--undo <id>`). It asks only when it gives up. Procedure:
`.ara/knowledge/self-healing.md`.

## Installing Arasul

**Two ways lead to a device with Arasul, and both end at the same point:** a device whose contract
the kit can read, and a kit key in the file.

| Situation | What to do |
| --- | --- |
| The device already runs (`arasul: running`) | Only the key is missing: `--deploy-key`, over HTTPS with an administrator account, SSH not needed |
| The device is empty and the verdict allows it | `--install arasul`, on an untried one with `--untried`, the key comes afterwards by itself |

### The installation code

**The kit is free, Arasul on a device is a subscription per company.** So the question for the code
comes up here and nowhere else: `/init` needs none and does not ask for one. **There is no command for
buying.** The way hangs on `/device`, at the place where the verdict allows an installation, and leads in
one go from the question over the checkout to the installation.

**Prices and user limits stand in one place in the kit only**, `.ara/tools/lib/plans.mjs`, and their
source is <https://www.arasul.de/preis>. You name them the way the tool prints them, and write them
into no file and no procedure. What belongs to the stages:

- A user is every active account on the device, the administrator's included.
- The installation code has the form `ara_` followed by 32 hexadecimal characters. It opens the
  download and unlocks the device. It binds itself to the first device that redeems it, see "The
  licence". The code itself never goes onto the device, only the licence.

**How it runs, in the interview tool, never in running text:**

1. `/device` delivers a verdict that allows an installation, nothing of Arasul runs, no code is stored.
   **Before the question you read out what the check found**, and the refund promise if the tool prints
   one. Buying works without a matching device too, `--licence`; then say that a server is missing.
   If the tool names free months, read that out too, with the limited number. **Never promise that a
   place is left**, only the checkout shows that. Under
   "Buying Arasul" the tool lays out the finished question: Start, Team, Firma with price and user
   limit, and "I already have a code". You ask exactly this question, the recommended stage first. The
   recommendation follows `users` in the profile, for a customer device the one in the customer's file.
   If no number stands there, ask for it first and enter it.
2. **A stage:** `node .ara/tools/device.mjs --licence --stage <start|team|firma>` names the link to the
   checkout, with `--yearly` for yearly payment. Show the link and offer to open it in the browser; on
   yes the same call with `--open`. The human pays there, never you.
   For the free months `--free` instead of `--yearly`. If "Free" is not offered at the checkout, all
   places are taken: the page then shows the paid subscription, and you say so before anybody submits.
   If the device belongs to a client, add `--customer <client>`: the checkout then asks for the
   client's company, and the licence names it.
3. **Ask for the code.** After the payment it stands on the page, the same one comes by mail. The human
   pastes it here into the conversation.
4. **The code goes in over the note, never over a command**, and you never repeat it in text. Write it
   with your file tool into `business/.installation-code`, nothing else in it, and call:

   ```
   node .ara/tools/device.mjs --licence --store
   ```

   The tool reads the note and deletes it at once, also when the code is no good. It checks the form,
   asks the portal, stores the code under `ARASUL_TOKEN` in the chosen store and says which files an
   installation fits. **One file:** it names the call. **Several:** you ask which device it should be.
   **None:** `/device <name>` first. The guard blocks every command that carries a code.
   **A code from the free months goes in with `--store --free`.** The portal does not say which kind it is,
   so ask if it is not clear. The tool then shows the list of the technical feedback and one question, see
   `.ara/knowledge/telemetry.md`. Without a yes nothing is sent.
5. Then `--install arasul` on the chosen file, as a level 2 intervention, further down.
6. **No:** it stays noted in the file, nothing else happens, and you do not ask a second time in the
   same session.

**What can go wrong**, and the tool says one sentence and the next step for each case:

| Case | What it means | What helps |
|---|---|---|
| The form is wrong | copied incompletely | paste it completely once more |
| `token_ungueltig` | mistyped, withdrawn or not paid yet; the portal does not tell these apart | copy it again; with a direct debit wait a few days, then the same code works |
| `wartung_beendet` | the subscription or the free months have ended, the portal does not tell these apart | renew the subscription at <https://www.arasul.de/portal> or buy a new one; after the free months take out a subscription |
| `artefakt_fehlt`, `quelle_weg` | the code holds and gets stored, only the download does not work right now | the same installation in a few minutes |
| `dienst_aus`, no answer | says nothing about the code | later again, check the connection |
| bound to another device | only shows when unlocking, after the installation | see "The licence" |

**Somebody asks by themselves about buying, a licence or a code**, in any words and without a device in
the sentence: the same way, `node .ara/tools/device.mjs --licence`. If a code is already stored and a
further device is to come, `--licence --buy`.

**In a cloud session** buying works, installing does not. The human pastes the code only on their
computer, here it would be gone with the session.

You never read the code out yourself and never display its value. `node .ara/tools/secrets.mjs
--show` says whether one is stored, without the value.

### The sequence

```
node .ara/tools/device.mjs --name <device> --install arasul
node .ara/tools/device.mjs --name <device> --install arasul --net-name werk2
```

That is a **level 2 intervention**, and it takes a while. Name intent, target and way back
beforehand and have it confirmed. The tool stops at six points beforehand, and each is a no and
not a maybe: no connection, a device that does not carry Arasul, a running platform, no Docker, a rented
server without a private network, no installation code.
Then it starts:

1. **The installer is fetched**, over `www.arasul.de/api/download` with the installation code, and lands as a
   mirror in `.ara/mirror/`, with version and source in `STATE.json`. **The mirror comes into being
   exactly here and nowhere else.**
2. **It is pushed to the device**, over the already checked SSH connection, to
   `$HOME/arasul-<version>`, and unpacked there. The code stays on the computer that installs.
3. **The installer runs on the device.** What it is called the artifact says itself in
   `arasul-release.json`; the kit reads it there and does not guess, and it reads the version there
   too. It is called with a start password and a network name, because **only then do network name,
   version, start password and the first output come into being on the device**. Its output runs
   across the screen, you read along, and the kit reads along: it masks whatever looks like a key or
   a password, also when the installer prints it bold or in colour. If it aborts, nothing gets
   talked up: read the cause, fix it, the same command again.
4. **The kit key is created**, and the one the installer created is revoked, see below.
5. **The report names the mirror** that came into being in this run, with version, date and
   source, and it reads the verification level from it.

**`tls: selfsigned` the file carries afterwards by itself.** A freshly installed device issues its
certificate from a device CA of its own. Without that entry the first call against the interface
fails at `SELF_SIGNED_CERT_IN_CHAIN`, and that after an installation the kit did itself. If the
device gets a certificate later that can be verified, you take the entry out again by hand.

**The kit rolls the start password and puts it into the secret store immediately**, under the name
the file carries in `start_password_ref`. It stands in no log, in no output and in no file of the
kit. On the device it additionally stands in the first output the installer writes: that is the
version that belongs to the device's administrator. Whoever wants to assign their own puts it there
themselves beforehand, with at least 8 characters, an upper case letter, a lower case letter and a digit,
otherwise the installer does not take it:

```
printf '%s' "<password>" | node .ara/tools/secrets.mjs --set <entry>
```

If a stored one does not fit this rule, the kit replaces it before the installation and says so, but only
as long as no account can exist on the device yet. If a database or an `.env` of Arasul already lies there,
the entry stays as it is.

**The first login is the human's.** After the installation the tool names everything for it: the address to
open, the user name and where the start password lies. Pass all three on, and say that the browser warns
about the certificate the first time. You never read the password out. Afterwards the entry in the store is
stale, because Arasul asks for a new password right away: before the first `--share` the human puts theirs in
at a terminal of their own, `node .ara/tools/secrets.mjs --set <entry>`.

**The network name** is, without an entry, the name of the file. `--net-name <name>` sets a
different one. It lands in `net_name` in the device file.

### Without language models on the device

On a server without suitable graphics the kit calls the installer **without local AI**; `--no-local-ai`
does the same on a device that could carry models, `--local-ai` tries them on untried graphics. If the
fetched version does not know the switch, the kit stops before anything goes onto the device. Afterwards
the file says `ai: provider`: the default model does not come, **that is no fault**, and AI steps need
access to a provider, `.ara/knowledge/server.md`.

**If an installation fails**, the kit writes `installation-report.md` beside the device file, without
address and account, and names what comes next.

### What the installer could not do

The installer does not do everything, and it says so in the middle of several hundred lines. The
kit reads its output along, collects those lines and lays them down once more at the end, under
**"Was der Installer nicht konnte"**, and into the file under Prüfungen. If no step failed and it only
warned, the heading is "Was dem Installer auffiel".

**"Not critical" the installer says about its own run, not about the device at the customer.** A
failed SSH hardening and a firewall that was not set up are a footnote to the installer and an open
door for a device in somebody else's network. Go through the list before the device is delivered:
harden access along `.ara/knowledge/remote-access.md`, everything else on the device with root
rights. What you caught up on and what stays open you write into the runsheet.

**Before the installer runs, the kit says what the hardening does.** With sudo without a password
the installer moves SSH to another port, lets only a key in afterwards and puts up a firewall. The
kit names the port from the fetched artifact (`scripts/security/haerten.sh`) and does not know it by
heart. **Whoever needs port 22, a password login or other open ports on the device leaves the
hardening out**: `node .ara/tools/device.mjs --name <device> --install arasul --keep-ssh` gives
the installer `ENABLE_SSH_HARDENING=false` and `ENABLE_FIREWALL=false`. Ask before the
installation whether other services at the customer depend on SSH as it is, and write the answer
into the runsheet. With `--keep-ssh` the device has no firewall and still takes a password: that
is an open point for phase 4, harden later along `.ara/knowledge/remote-access.md`.

**Before the installer runs, the kit checks that login with a key works.** The hardening lets only
a key in afterwards, so whoever reached the device with a password until now would be locked out.
The kit tries a connection of its own that allows nothing but the key, not riding on an open
session, and stops with one sentence if that fails. Set up the key along
`.ara/knowledge/remote-access.md`, then call the same command again. When the kit runs on the
device itself, there is nothing to lock out, and the check falls away, just as with `--keep-ssh`.

**When the hardening succeeds, SSH lies on another port afterwards.** The installer says so in a
warning and in a line of its own, `ARASUL_SSH_PORT=<port>`. The kit reads that line, connects over
the new port for everything that follows in the same run, and writes it into the file as
`ssh_port`. Every later command, `remote.mjs`, `maintain.mjs` and `device.mjs` itself, takes it from
there. The history entry of the installation names the old and the new port. Without the line the
port stays as it was: the kit does not guess a port.

**On newer Ubuntu systems the kit reloads SSH itself afterwards**, in the same session. Some versions of the
installer do not manage the change there, and the firewall would let nobody in any more. If SSH still does
not answer on the new port, the kit says so: a restart through the hoster's console or at the device helps
then.

**After the hardening the firewall allows only a few new connections in a short time.** The kit therefore
shares one. "Connection refused" shortly after many `ssh` calls of your own means wait, not broken.

**The recovery code of the backups does not appear on the screen.** The installer writes it into the first
output on the device. The human writes it down there and keeps it elsewhere, you never read it.

**If you came as `root`, the user changes too.** Arasul does not run as `root`: the installer sets up an
ordinary user, gives it the SSH keys of `root` and carries on as this user. The kit reads the name from
the output, logs in that way from then on and writes it into the file as `ssh_user`, even if the
installation fails afterwards.

### Traces, but nothing runs

The trace search knows three answers, and the difference decides what goes next:

| `arasul:` in the file | Recognised by | What follows |
| --- | --- | --- |
| `running` | a container of the platform runs | no setup any more, that would be an update. If only the key is missing: `--deploy-key` |
| `traces` | folders or services there, but nothing runs | installing works, explicitly: `--install arasul --despite-traces` |
| `none` | nothing found | the normal way |

**The GitHub Actions runner is no trace.** Its service carries the name of the repository it
builds for, `actions.runner.<owner>-<repo>.<device>.service`, and it does not count as a remnant of
the platform.

`traces` is the state after an aborted attempt or after a factory reset where something stayed
behind. **Look first at what lies there** (`node .ara/tools/remote.mjs --device <device> --command
"ls -la ~"`), tell the human what you found, and have going ahead confirmed. An installation over
traces can meet what is already there, and that is not a case for a silent yes.

**If the installer stops by itself because data of the project lies on the device,
`--despite-traces` does not help.** The switch goes over the traces the kit sees; the installer
checks the volumes itself afterwards and stops again. The kit recognises this stop, names the
volumes and passes on word for word the ways the installer names for it: take over the old
directory or empty the device. Which one fits, you ask the human after looking at what the
volumes hold. Emptying cannot be undone.

### The kit key

With it the kit later rolls apps onto the device: **no SSH, no password, no session, only a key
with the scope `app:deploy`.** It comes into being on the device, belongs to the administrator there
and can be revoked by them at any time.

**On a device that already runs, the way is HTTPS with an administrator account.** It needs no SSH,
only the address in the file and the password of an administrator in the secret store:

```
node .ara/tools/device.mjs --name <device> --deploy-key --via https
node .ara/tools/device.mjs --name <device> --deploy-key --via https --password-ref <NAME> --login-user <name>
```

The first line takes the start password from the installation; on a device the kit did not
install, the human puts the administrator's password into the store once
(`printf '%s' "<password>" | node .ara/tools/secrets.mjs --set <NAME>`) and you name it with
`--password-ref`, together with the account name. **Without `--via` the tool takes HTTPS by
itself** when the file says SSH does not answer (`ssh: refused`) or when `--password-ref` stands
in the call. The tool logs in, has the device create the key, puts it from the answer straight
into the store, reads the contract with it as proof and writes `api_key_ref`, `tls`, `arasul` and
`contract` into the file. **A stored key that still works stays**, a second run creates no second
one. Only the role admin may create keys on the device; for any other account the tool says so.

**Never create the key by hand over a route from the API reference.** The answer carries the key
in plain text once, and whatever a call shows stands in the log of the work. On 06.10.2026 a
stranger testing the kit did exactly that, twice wrongly, and left two unused keys behind.

**Checked on the Orin on 06.10.2026**, with a test account as administrator and a file without SSH:
created, the contract read with it, a second run created none, `--keys` marked it, `--revoke-key`
revoked it; no key and no session stood in any output.

**Over SSH** (`--via ssh`, or when SSH works and no `--password-ref` is given) a script on the
device creates it. After `--install arasul` that happens by itself.

**After an installation exactly one kit key is valid, the kit's.** The installer creates one of
its own (it calls it "Ara-Kit (Erstinstallation)"), prints it into its first output and writes it
into a file on the device. The kit masks it on the screen, remembers it without showing it,
creates its own under the partner's name and then revokes the installer's by its prefix. Nobody
saw that one, and the file on the device afterwards holds a dead key instead of a live one. If
the kit cannot create its own, it takes over the installer's instead of standing there without
one. At the end it counts on the device and says how many valid kit keys there are; if that is
more than one (an installation over traces can find an older one), `--keys` shows which is whose.

**The plain text appears exactly once.** The tool puts it into the secret store and writes only the
name of the entry into the file, under `api_key_ref`. It stands in no file of the kit, in no log and
**never in the portal**: the portal issues download tokens, not device keys. If it is lost, you
create a new one and have the old one revoked on the device, looking it up is not possible.

**Whoever creates one leaves one lying.** A device collects kit keys: every run with
`--deploy-key` adds one, and on 29.08.2026 eight of them lay on one Orin, three with the
same name. What lies there and which one is yours:

```
node .ara/tools/device.mjs --name <device> --keys
```

Over HTTPS (`--via https`) the device lists only the keys the logged-in account created; those of
other accounts and those created over SSH stand on the device under Settings, API keys. The list
comes from the device, line for line as it writes it. The kit adds one mark: the
key whose prefix fits the value in your store is yours. Names repeat, prefixes do not.

**Revoking is for your own key and only for it:**

```
node .ara/tools/device.mjs --name <device> --revoke-key
```

That is a level 2 intervention, ask beforehand. It revokes exactly the one key the kit was
working with, takes the entry out of the store and empties `api_key_ref` in the file: a
value that no longer holds on the device is not a secret but a dead access, and the next
call with it would be a 401 whose reason nobody sees. After that the kit rolls nothing onto
this device until `--deploy-key` creates a new one. A foreign key the kit never touches;
whoever wants that does it on the device, as the administrator it belongs to.

### The licence

**A device without a licence runs on community**, with limits on accounts and apps. **The subscription
lifts them**, up to the user limit of the stage, and holds as long as it runs: updates are included, a
separate maintenance of the product is not for sale. Which limits a particular device has right now the
device says itself, and the tool shows it.

**What happens at the end of a subscription** you say like this when asked: Arasul runs in full for 30
more days, after that the data can still be read and exported but no longer edited. Nothing is lost.
Binding is what the terms on arasul.de say.

**After `--install arasul` the tool unlocks the device by itself**, with the stored installation code:

1. **Fingerprint from the device**, over SSH: `lizenz-geraet.sh fingerabdruck`. The script
   belongs to the platform, the kit looks for it in the highest version folder and guesses
   no path.
2. **Licence from the portal**: `POST https://www.arasul.de/api/license/issue` with code and
   fingerprint. The first time, the portal binds the code to this fingerprint.
3. **Played in on the device**: `lizenz-geraet.sh einspielen`, the licence over standard
   input, never as an argument.
4. **Read back**: `lizenz-geraet.sh status`, level and limits as the device reports them.
   The level lands in the file under `license`, the step in the file's log.

The licence carries its end, and the tool names it. **Say it in the tool's words**, they depend on where
the code comes from: out of the free months "Free until, ends by itself", without a word about payment or
extension; with a subscription "Paid until", and after an extension the same call fetches the new file; if
the kit is not sure, "Valid until". If it is the free months after all: `node .ara/tools/telemetry.mjs
--ask`, after that the kit knows. The confirmation of the installation includes the unlocking: say beforehand that
the code gets bound to this device in the process.

**A code without a payment is no error.** The portal answers `nicht_bezahlt`, the device stays on
community, and the tool says in one sentence what that means. Then you offer the purchase dialog,
`--licence --buy`.

**On a device where Arasul already runs** it is a call of its own, a level 2 intervention,
because the code gets bound to this device:

```
node .ara/tools/device.mjs --name <device> --license
node .ara/tools/device.mjs --name <device> --license --pipe
```

Without `--pipe` it takes the stored code, with `--pipe` the pasted one from the note, which holds for
this call only and is not stored. Without either it only reads the level and changes nothing.
Without `--name`, `--licence` stays the buying way from above.

**What the portal refuses, the tool says with the way out**, following the website's
contract: `token_unbekannt` (the code does not exist), `anderes_geraet` (the code is bound to
another device: at <https://www.arasul.de/portal> "Gerät lösen", or a subscription of its own for this
one), `abo_offen` (the last payment is open), `abo_beendet` (renew, after the free months take out a subscription), `zu_viele_anfragen` (wait a
minute), `dienst_aus` (again later). **A partner with several customers needs one subscription per
customer and one code per device.** The installation itself still counts as done, the device runs on
community until the right code is played in.

**The kit never displays code or licence**: not on the screen, not in the file, not in the
JSON, not as an argument on the device. Removing a licence again is the business of the
device's administrator, over its interface. The kit does not do it.

### The default model

Only for a device that computes itself. Without local AI, "Without language models on the device" above holds.

**The installer fetches the default model itself, in the background.** It says so in one line,
which model and where the progress goes, and the kit reads that line and repeats it in the next
steps. **No second download is needed**: do not start one in the interface while the first one
runs. Steps with AI in a flow answer once the model is there. If the installer said it did not fetch one, or
said nothing, the kit says that too, and the way below applies. Flows with an AI step need the
default model, so it belongs to phase 4 and not to the customer's first day.

**Which one it is, the device says**, not the kit: in the interface under the models, logged in
as the administrator, the short list marks the default. The same list stands in the mirror
(`node .ara/tools/mirror.mjs --docs`, the admin handbook and the API reference, section model
management). The kit names no model.

**How it gets on when the installer did not fetch it:** in the interface, as the administrator, on the models page, load the default
of the short list. It goes through the platform, so catalogue and installation state stay in
step, and the progress is visible there. Whoever works without a browser uses the admin session
(`--admin-login`) and the download route from the API reference in the mirror. **Not with a pull
on the command line of the container**: a model fetched that way stays invisible to the platform
until someone syncs, the API reference says so itself.

**How long it takes**, measured on the Orin on 25.09.2026:

| Step | Measured | How |
| --- | --- | --- |
| Download | about 40 minutes for 14.25 GB | 2 GB taken from the model's source to `/dev/null`: 5.8 MB/s over one connection, 6.1 MB/s over four. The line was the limit, not the device |
| First answer | 12 seconds | the first request after the language model service started, from its log: loading into memory plus the answer |

The download scales with the size and the line. The size stands in the device's catalogue next to
the model; the line at the customer is another one than in our workshop. Estimate time as size
divided by bandwidth, and schedule it before the handover, not during it. After that the model
stays in memory for a while after each use and loads again at the next one, then again in
seconds.

**Evidence** is phase 5: the interface shows the model as present, and a flow with an AI step
gives a sensible result.

### A model from your own backup

Whoever backed up a device's models themselves saves the download on a fresh device. There is
no button for it, neither in the kit nor in the product; the way is handwork on the device and
was walked once end to end on the Orin on 26.09.2026. Every step on the device is a change and
needs the confirmation beforehand.

1. **Install first, lay back afterwards.** If the model volume lay there before the
   installation, the installer can take it for data of an earlier device and stop, as on
   26.09.2026 (see "Traces, but nothing runs").
2. **The background download must not write at the same time.** If the backup holds the model
   the installer is fetching right now, end that download first, the way the admin handbook in
   the mirror names for it, and discard its half files.
3. **Copy**: manifests and blobs of the backup into the model store of the language model
   service, skipping files that are there, owner as the other files there carry it. Where the
   store lies, the device says (`docker volume inspect`), not the kit.
4. **Check and sync**: the check of the default model the admin handbook names compares the
   digest; after it the sync from the API reference makes the model visible to the platform.
   Without it the model stays invisible, as after a pull by hand.

**Evidence** as above: the interface lists the model as present, and a real question gets an
answer.

### The evidence

Installed is not handed over. The first piece of evidence is the contract:

```
node .ara/tools/app.mjs --device <device> --contract
```

If it answers, the platform stands, the key holds and the kit fits this device. How a finished
package gets there stands in `.ara/knowledge/deploy.md`; how a customer wish becomes an app at all,
in `.ara/knowledge/app.md`. The next command is then `/app`.

**If it does not answer although SSH stands**, the interface sits elsewhere than the access: behind
a tunnel, under a different name, on a different port. Then the file carries `api_base`, the address
with a prefix at which the interface really answers. It beats `address`, stays in the file and does
not have to be typed along at every call. `--base <url>` still exists, for the one attempt that does
not belong in the file.

**On a rented server the kit enters `api_base` itself**, with the private address, and `access: private`
along with it. If it does not answer, this computer is mostly not in the private network. Never replace
the address with the public one: Arasul does not answer there on purpose. If the company wants a name of its
own on the internet, that only goes through `.ara/knowledge/own-address.md`; the file then says `access:
public` and the name.

## The first employee and the first permission

After the installation the platform runs, and **nobody may get in except the administrator**, whose
start password comes from step 3. Before a human at the customer sees anything, two things are
needed: an employee and a permission for what they should use. Both belong to the handover and not
to afterwards.

**The usual way is the interface**, in the browser on the device, logged in as the administrator.

### The session: `--admin-login`

The kit has a kit key with `app:deploy` and no session. But it can fetch a session, and out of the
start password that came into being at the installation:

```
node .ara/tools/device.mjs --name <device> --admin-login
node .ara/tools/device.mjs --name <device> --admin-login --password-ref <NAME> --login-user <name>
```

That logs in on the device and says whether the session holds. **Neither the password nor the
credential is displayed**: the password goes from the secret store straight into the login, and
the credential stays inside the tools. The route runs over the interface and not over SSH: it needs
neither a login name nor a key for that, only `address` or `api_base` in the file. Whoever keeps the
password of an administrator under a name of their own names that entry instead of storing a second
copy, with `--password-ref` and `--login-user`; **every call below takes these two switches**.

**An account with a second factor** is asked for a code after the password. At a terminal every one
of these calls asks for it, hidden; the code from the app works, and so does a recovery code. You
have no terminal, so the call stops and names the line the human runs themselves. Pass that line on
as it is. **Never ask for the code in the conversation**, and never advise switching the second factor off
to get a computer connected. `--code-stdin` takes it from the first line of the input, for a
password manager. Every code works once; after three wrong ones the kit stops, before the device
locks this computer out. For rolling out apps the kit key is enough, it needs no code.

**A manual step for which the kit has no command** goes as one call with that session:

```
node .ara/tools/device.mjs --name <device> --admin-call "GET <route>"
node .ara/tools/device.mjs --name <device> --admin-call "POST <route>" --body '{"...": "..."}'
```

The answer comes back with every value that can carry a secret masked (`…`): a credential, a
password, a key the call created. A call with a verb other than GET changes the device and is
confirmed beforehand. **Never put a credential or a session cookie into a command or a browser
call of your own**: whatever stands in a call stands in the log of the work. `--token` is there for
the kit's own tools only; it hands the credential to them and prints nothing.

Sharing an app with an account goes over the same session, `app.mjs --share`, see
`.ara/knowledge/deploy.md`. The kit key over the same session: "The kit key" above.

The route there is `POST /api/auth/login`, and that is a statement about the product like any other:
**it belongs checked on a device.** The documentation self-test does that:

```
node .ara/tools/check-docs.mjs --device <device>
```

If the artifact in `arasul-release.json` names a different route or a different name for the
administrator, that one applies. If neither is right, you pass it in the call: `--login-path
<route>` and `--login-user <name>`, and what the two fields of the login are called there is
`--login-user-field <name>` and `--login-password-field <name>`. The tool writes down every time
where it got its details from, and its refusal names the fields it called with.

If the device refuses the login, that usually has one of two reasons: the administrator is called
something else there, or the start password has already been changed on the device. Then the entry
in the store is stale, and the human who changed it knows the new one.

**On a device the kit did not install there is no start password**, and the kit cannot fetch one:
it comes into being during the installation. The tool then names three ways instead of stopping,
and all three lead on:

1. **Somebody knows it**, the administrator of the device or the first output of the installation.
   Then it goes into the store once, and the same call works afterwards:
   `printf '%s' "<password>" | node .ara/tools/secrets.mjs --set <entry>`.
2. **It was changed on the device.** Same way, with the one that holds today.
3. **Nobody knows it.** Then the administrator does in the interface what the session would have
   done: employees, permissions and their own password live there, and the kit is needed for none
   of them. Which page carries what stands in the admin handbook of the artifact,
   `node .ara/tools/mirror.mjs --docs`.

**Say the third way out loud** instead of asking for a password nobody has. Rolling out apps does
not hang on it: that is what the kit key is for, and it comes from the device over SSH, or over
HTTPS with the password of another administrator.

**Which names the store holds**, `node .ara/tools/secrets.mjs --show` says. There stands the entry
with the start password too, with the device next to it. Values never stand there.

**An entry that no longer holds goes out**, it does not stay as a trap that ends in a 401:
`node .ara/tools/secrets.mjs --forget <entry>`, for the `.env` and the keychain alike. Only the
chosen store is touched; if the name also lies in the other one, the tool says so and leaves it,
it may belong to another clone. The value is gone afterwards, so this is level 3: name the entry
and what hangs on it, and wait for the yes. A revoked kit key goes with `--revoke-key`, which
forgets it itself.

### Route and body stand in the artifact

What you then call with the session does not stand in the kit but in the artifact. The mirror brings
the manuals that belong to exactly this version, and the device itself carries them too, in the
version that runs there. On the device the kit reads them without a token, also when somebody
else installed it:

```
node .ara/tools/mirror.mjs --docs
node .ara/tools/mirror.mjs --docs --device <device>
node .ara/tools/mirror.mjs --docs --device <device> --read <path>
```

Two of them you need here, under `.ara/mirror/docs/` or under `docs/` on the device:

- **The admin handbook**, chapters on employees and on permissions. It says what an employee is,
  what a permission allows and in which order both are created.
- **The API reference.** It names the routes for it, the required fields and the answer.

The call has the shape every interface there has: a credential in the header, nothing else.

```
curl -sS -X POST \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '<body from the API reference>' \
  https://<device>/<route from the API reference>
```

**Three things you do not guess while doing this:**

1. **The route and the body.** Both stand in this version's API reference. Do not write them from
   memory and do not copy them from an older sheet.
2. **The token.** It comes from `--admin-login`, otherwise from the route the API reference
   describes. The kit key it is **not**: that carries `app:deploy` and nothing else, and the device
   refuses it here. That is not a mishap but the separation it exists for.
3. **The password.** The administrator passes the start password on the first time and changes it
   afterwards. It stands in the first output on the device and in the kit's secret store, under the
   name from `start_password_ref`. You never display it, you use it through `--admin-login`.

**What you write down:** that an employee was created, who it was, what is shared with them and by
which route you did it. That belongs into the runsheet, phase 6, and it is the point a customer asks
about after half a year.

## After the verdict: not tried yet

The way is open, and it is guided: `.ara/knowledge/server.md`, "Adapting". Access may already be hardened
(`.ara/knowledge/remote-access.md`), Docker may be set up. A profile in the catalogue does not yet mean
tried, `.ara/knowledge/identify-device.md` says how you read that and tell the human honestly.
