---
description: Create and check a device. File, SSH, hardware, verdict, state and next steps
argument-hint: [<device> or <customer>/<device>]
---

Device: **$1**

Read `.ara/knowledge/device.md` and work along it. Knowledge this command loads:
`.ara/knowledge/device.md`, `.ara/knowledge/security.md`, `.ara/knowledge/server.md` when the server is open
or untried, plus, only after the verdict and
only when needed, `.ara/knowledge/own-address.md` for an own address in the browser, `.ara/knowledge/off-site-backup.md` for the backup of a rented server and the way back onto an empty one, `.ara/knowledge/remote-access.md`, `.ara/knowledge/boot-and-flash.md`,
`.ara/knowledge/identify-device.md`, the matching sheet under `.ara/knowledge/devices/`,
`.ara/knowledge/flash-orin.md` for a Jetson AGX Orin without a Linux,
`.ara/knowledge/handover.md`, `.ara/knowledge/self-healing.md` once Arasul runs,
`.ara/knowledge/deploy.md` once Arasul runs on the device, and
`.ara/knowledge/live-knowledge.md` for every product value. You read the profile in
`business/profile.md` beforehand: language, branch, detail level, security level, SSH key.

**The argument.** `zentrale` is a device without a customer, it sits under
`devices/zentrale/`. That holds in both branches: for a company it is the normal case, for
a partner these are their own devices. `mueller/zentrale` is a customer device, it sits
under `customers/mueller/devices/zentrale/`, and the customer already exists by then
(otherwise `/customer` first). No argument: first the marker `.ara/state.json`, then the
existing files. If there is exactly one, take it. Otherwise ask through the interview tool.

**No device yet, or a new one:** `node .ara/tools/device.mjs --where` checks this computer and lays out the
question where Arasul is going to run: a server is there, rent, buy, or through Arasul. Ask it that way,
also when this computer would do, then `--where <answer>`. Procedure in `.ara/knowledge/server.md`.

**With a device, always first:**

```
node .ara/tools/device.mjs --name <device>
```

With `--customer <customer>` for a customer device. If the file already exists, the tool
checks again and says where things stand. If it does not exist yet, it needs the address
and the login name: `--host <address> --user <name>`, plus `--port` and `--key` if they
differ from the usual. Who only builds apps and has no SSH leaves out `--user`: the file is then
created over HTTPS, without an invented name. What you do not know of that, you ask in one bundle before you call
the tool, not afterwards.

The tool creates the file, checks SSH, recognises hardware and system, finds Docker,
Ollama and traces of Arasul and answers two questions: does the device carry Arasul, and does it carry
language models itself. It only reads. Say the result in three lines and the next
step it names.

**Recognition needs no prior knowledge, and you supply none.** The tool reads what the
device says about itself and holds it against the sheets under `.ara/knowledge/devices/`.
What it prints under "Device profile" you pass on unchanged, in particular the verification
level: `live` means verified on real hardware, `emulation` means only checked under
emulation, `follow-up` means built from manufacturer documentation. Without a mirror there
is no level, and then you say that instead of a level. **Never name a device, a memory size
or a level from memory.**

**Before an intervention that line comes first.** `--install` and `--deploy-key` print the
profile block themselves before they start. Read it out before you have the intervention
confirmed: on a device whose profile is not `live`, that belongs in the confirmation.

**A device that is not here** can be run dry: `--probe <file with findings>` takes the
findings from a file, recognises the same way and writes nothing. Use it when somebody asks
what the kit would say about a device they do not own yet.

**Docker and Ollama** it only sets up on request, with `--install docker,ollama`. That is
a level 2 intervention: name intent, target and way back, have it confirmed, then call it.
Linux only.

**Installing Arasul** works with `--install arasul`, on a device whose verdict allows it and that has none
yet; on one nobody has tried only with `--untried`, along `.ara/knowledge/server.md`, "Adapting". Without
suitable graphics it installs without language models, and that is no fault. For that it needs an installation code, and **there is no command for buying it**: the way
hangs here. If the verdict allows it, nothing of Arasul runs and no code is stored, the tool
lays out the finished question under "Buying Arasul": the three stages of the subscription with
price and user limit, one recommended, and "I already have a code". Ask it that way through the
interview tool. You name prices only the way the tool prints them. **A stage:**
`node .ara/tools/device.mjs --licence --stage <stage>` names the link to the checkout; show it
and offer to open it (`--open`). Then ask for the installation code. **The code:** the human
pastes it into the chat, you write it with your file tool into `business/.installation-code` and
call `node .ara/tools/device.mjs --licence --store`, never in a command and never repeated in
text. For a code from the three free months add `--free`; the tool then lays out one question on technical
feedback, `.ara/knowledge/telemetry.md`, and without a yes nothing is sent. The tool deletes the note, checks the code with the portal, stores it and says which file to
install on; with several fitting files you ask which device. Then it goes straight on with the
installation. If the code is refused, the tool says why and what helps next, read out exactly
that. Somebody who asks about buying without a device gets the same way,
`node .ara/tools/device.mjs --licence`. Procedure in `.ara/knowledge/device.md`, "The
installation code". In a cloud session no device can be reached, then you point to their own
computer for the installation. The installation itself is level 2 as well, it takes a while, and the installer's
output is read along. The installer gets a start password and a network name, because only
then do they come into being on the device; the kit rolls the password and puts it into the
secret store, the network name is set by `--net-name <name>`, otherwise the name of the
file applies. The installer hardens SSH: another port, only a key, a firewall; the tool names
the port before it starts. In the same confirmation you ask whether other services on the
device need SSH as it is, port 22, a password login or open ports. If so, the call gets
`--keep-ssh`, and the installer leaves SSH and firewall alone.

**Unlocking belongs to the installation.** After the installer the tool fetches the fingerprint
from the device, the licence from the portal, plays it in and shows level, limits and the end of
the licence under "Licence", which you pass on in its words. Say in the confirmation that the installation code gets bound to
this device in the process. A code without a payment ends on community without an error; then you
offer the purchase dialog, `--licence --buy`. On a device where Arasul already runs, `--license` is
the same step on its own, level 2, with `--pipe` for a pasted code. Code and licence you never
display. Procedure in `.ara/knowledge/device.md`, "The licence".

**After that you read out three things**, and all stand at the end of the output: what the
installer could not do, that the file now carries `tls: selfsigned`, and the level of the
licence. The installer's
refusals are not trimmings: a failed hardening is a footnote to it and an open door for a
device in a customer network.

**If traces are lying around but nothing runs** (`arasul: traces`), first look at what is
there, tell the human, and have going ahead anyway confirmed. Then
`--install arasul --despite-traces`. If the platform really runs, this is no longer a
setup but an update, and that is a different path.

**If Arasul already runs**, only the kit key for the deploy is missing, and **it needs no SSH**:
`--deploy-key --via https` creates it with an administrator account over HTTPS and stores it
(`--password-ref <NAME> --login-user <name>` for a password the human put into the store). Without
`--via` the tool takes HTTPS by itself when SSH does not answer. The file only carries its name,
never its value. Never create a key by hand over a route of the API reference: its answer carries
the key in plain text.
After that the first piece of evidence is the contract:
`node .ara/tools/app.mjs --device <device> --contract`.

**The keys pile up on the device.** Every run with `--deploy-key` leaves one lying, and
after a few tests several stand there with the same name. `--keys` lists what lies there,
line for line as the device writes it, and marks the one this kit works with; recognised is
it by its prefix, not by its name. `--revoke-key` revokes exactly that one, takes the entry
out of the store and empties `api_key_ref`. That is a level 2 intervention, have it
confirmed: afterwards the kit rolls nothing onto this device until `--deploy-key` creates a
new one. **A foreign key you never revoke through the kit.**

**The first employee and the first permission** still belong to the handover. Without a
browser this goes through the platform's admin interface. The session for it is fetched by
`--admin-login`: the start password from the installation goes from the secret store
straight into the login, and neither password nor credential is ever displayed. One call with
that session is `--admin-call "<VERB> <route>"`, its answer comes back with every secret masked;
which route, `node .ara/tools/mirror.mjs --docs` says. A credential or session cookie never goes
into a command or browser call of yours. The device counts the logins: a
429 is not a mishandling, it is the limit, and then you wait. If the account has a second factor,
the call names a line the human runs themselves; the code never goes into the chat. Procedure in
`.ara/knowledge/device.md`.

**On a device the kit did not install there is no start password**, and then `--admin-login`
names three ways instead of stopping: somebody hands the password over once, or it was
changed and the new one goes in, or the administrator does it in the interface, where
employees and permissions live anyway. Read the third way out instead of asking for a
password nobody has. Rolling out apps does not hang on it, that is what the kit key is
for.

**On a computer that does not carry Arasul it closes helpfully.** The tool closes by itself with what Arasul
would bring, which devices carry it and a calm sentence on the licence. Pass that on and add
nothing to it. If the human then asks about Arasul, answer them: that needs no device, and
`.ara/knowledge/extensions.md` is there for it, for a partner the skill `sales` too. Where the answer would be a product value you
cannot reach, say that you do not know it. With Arasul on a supported device it continues
along the procedure.

**Depth.** The list "What must be clear" in `.ara/knowledge/device.md` decides when the questions end, not the end of a round. The rule is in `AGENTS.md`, "Every command asks to full depth": probe vague answers with finished drafts, "enough" in the free text ends it, the rest becomes an assumption.
