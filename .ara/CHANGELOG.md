# What has changed in the Ara-Kit

The version of this kit stands in `.ara/VERSION`. This file says what has been added between two
versions and up to which contract version a version works together with a device. `/init` reads both
out before it deploys, and `node .ara/tools/update.mjs --check` says from which version to which it
would go.

**The line `Contract: up to <number>` is not a statement about a device.** It says which versions
this kit understands. Which version a device carries its contract says, and only that:
`node .ara/tools/app.mjs --device <device> --contract`.

Structure of an entry: `## <number> (<date>)`, below it the contract line and the points as a list.
The tool reads exactly this shape, see `.ara/tools/lib/version.mjs`. The German version of this file
is `.ara/CHANGELOG.de.md` and carries the same numbers and the same points.

## 0.129.0 (2027-01-02)

Contract: up to 17

- **The start password now always fits the installer's rule:** an upper case letter, a lower case letter and a digit. So far one of them was missing in about one of 60 cases. The installation then ended at "Administrator-Konto" without naming a reason. This holds for older versions of Arasul too.
- **If an unfitting start password still lies in the store, the kit replaces it on the next attempt** and says so. So far every further attempt failed at the same entry.
- **The kit does not touch the password of an existing account.** It only replaces when no account can exist on the device yet. If that cannot be read, the kit stops beforehand.

## 0.128.0 (2027-01-02)

Contract: up to 17

- **Before an address on the internet the kit asks the device itself** who still has a start password or no second factor. That works from Arasul 0.23.0 on. An older device is asked by the kit as before.
- **Back into the private network:** from Arasul 0.23.0 on the device remembers the private address somebody named by hand, and the kit relies on it. It also names it beforehand when another private network runs beside it.
- **If the certificate is there but Arasul does not answer under the name yet,** the kit says exactly that and what comes next. So far it would have said "no certificate" and named a wrong cause.

## 0.127.0 (2027-01-02)

Contract: up to 17

- **In the free months the kit no longer speaks of payment.** After unlocking it says "Free until <date>, ends by itself" and names no call for an extension. So far it said "Paid until" there, and whoever started for free had to fear a charge.
- **With a subscription the sentence stays as it was.** If the kit is not sure where the code comes from, it says "Valid until <date>": for a code stored by an older kit, or one pasted for a single call only.
- **When the free months are over,** the kit says that they ended by themselves and how to take out a subscription, instead of telling people to renew one they never had.

## 0.126.0 (2027-01-02)

Contract: up to 17

- **After the installation the kit says how to go on, in the company too:** the address for the browser, the user name and where the start password lies. So far that stood there only for a rented server, and the user name nowhere.
- **If sudo on the server asks for a password, the kit stops beforehand.** Every ordinary Ubuntu Server comes out of its installation like that. The kit changes nothing and names one line the human runs once at a terminal of their own.
- **After the first login the start password no longer holds.** If the device refuses it, the kit names the command with which the human stores the new one.
- **The list after the installation carries only what says something.** Notes from foreign packages and lines that merely count are gone. If no step failed, it is called "Was dem Installer auffiel".
- **Sharing an app that is not on the device yet:** the kit says so and names the command for staging, instead of "Invalid reference".
- **After switching live** the kit names the address of the app and the command that shares it for live: a share in staging does not count there.
- **If the portal does not answer, or the download breaks off,** the kit says so and what helps, instead of "fetch failed".
- **The installation is checked on an empty Ubuntu**, in the company and rented, from the first command to the app live, with counter-checks on the installation code (`.github/workflows/fresh-server.yml`).

## 0.125.0 (2027-01-02)

Contract: up to 17

- **No case gets stuck any more.** From the clarification a way leads to "Abgelehnt", with a reason. An amount that is too low is corrected by whoever sees it and decides a stage as well; if nobody can, the kit says so at the plan. A tick on the wrong case can be taken back, and only whoever drags the case into the column that needs it may set it.
- **"vor der Entscheidung" in the column Required.** A field or attachment (estimate, quote) may be missing on submitting, but after the yes the case goes on only with it. The card stands in "Wartet auf …" that long, and an emergency keeps its deadline.
- **Deadline per column.** The table "States on the board" has a column "Deadline" ("3 Arbeitstage"), for "Rejected" too. After that the card says "überfällig". A rejection whose letter is missing counts as open.
- **The card says what it is about:** two entries of the form, the file, with whom the case lies, who clarifies and what is missing. The device's search also finds entries of the form, but none the person searching does not see.
- **The app recognises more exactly what is about money.** Measures and numbers no longer hide a note, "2 300 sind viel" does. For a PDF without a kind the app asks whether it holds amounts.
- **Positions and their sum follow the visibility per field**, and the kit warns when an amount is hidden and the sum of the positions is not.
- **"die Zugeordneten" as the accounts of a role:** whoever sees the file through their assignment, say the site manager of the site. Whoever sees every file creates a new one in the form "Neu", no longer only the management. If the form asks for the address the file already names, the kit points it out.
- **The app's README** names who does not get the app, and pattern 7 only where it is built in. The request after a no names the value that counts now.
- **`/init` no longer fills anything silently.** A default nobody chose stands in the profile under `defaults` and is named.
- **The guard lets you delete your own folders in the place for temporary files** and keeps everything in the home directory, also by way of `..`, `$HOME` or in a call to a device.
- **Service description, handover record and data processing** are at Arasul 0.17.0: the way of deletion "Vor Rückgabe oder Verkauf alles löschen". The device chat, which does not exist, is gone from the knowledge.

An app from before keeps running. It gets the new rules when it is created anew from the scaffold.

## 0.124.0 (2027-01-01)

Contract: up to 17

- **Who decides follows the process sheet.** If the sheet names a person or a role for a stage and the plan or the app gives it to the administrators, to everybody or leaves it open, `app.mjs --plan-aktiv`, `--formular`, `--build`, `--check` and `process.mjs --check` stop, name the line and propose the accounts. Before, "admin" passed with one sentence.
- **`--new --prozess --device` sets the account by itself** when exactly one account on the device carries the name from the sheet. Otherwise the question stays in the interview. `app.mjs --device <device> --konten` shows the account names and nothing else.
- **Only the accounts in `ENTSCHEIDER` count.** If the device lets somebody else decide, the decision does not count and the stage is requested anew, also under the pattern "clients" and in the twin after a clarification.
- **An urgent case follows the field of the form.** "Bei einem Auto, das nicht mehr fährt" is asked at the yes/no field or the choice for it, also when the field asks the other way round. A text that happens to read the same no longer makes a case urgent. If no field fits, `--build` and `--check` say so.
- **A condition waits for its value.** A stage "over 500 euros" no longer falls away because the amount is still missing, and after a no it reads the new amount if it means the same thing or the sheet says it counts instead. Otherwise the stage is asked again: a smaller credit note does not replace a damage value. This is also checked for conditions written by hand.
- **If two amounts fit, you name the field:** `app.mjs --app <app> --formular --bedingung <flow>=<field>`. The kit then writes condition, waiting and test itself.
- **What was approved stays as it was approved.** In the clarification after the no of a later stage, title, text, choice, positions, attachments and the fields of the stage before are locked; only the value after the no changes. While the first stage decides, no correction makes a later stage fall away.
- **After a no, the value has to be a new one.** "Kleinere Gutschrift" must lie below the amount that was refused, and without a new value the same case does not go back to the stage that said no.
- **Who may read a reason depends on what it says.** If a stage decides about a restricted amount, a reason or note is hidden only if it speaks of money; an instruction for the work is read by everybody with the case. In return an amount in the text now counts even if the writer does not see the field.
- **An attachment can stand in "Who sees what per field".** Only those named there read and add it, no matter when it is uploaded.
- **Smaller things:** the app's description names the threshold of a stage; an outcome names the stage that follows it; "booked: no" no longer lets a case through to "done" and can become "yes"; entries in a draft can be corrected on the page; the reason why a stage was requested anew stays visible.
- **"3.200" means three thousand two hundred euros.** The app used to read the point as a comma, and the next stage was skipped.
- **An amount entered too low can be corrected upwards**, even after the first stage has decided. If the right amount needs a further stage, the app requests it. Downwards is not possible.
- **A rejected case reaches "Done"** as soon as what belongs to the rejection is entered, such as the letter to the customer.
- **An unclear account line stops the build.** "kowalczyk, not everyone" gave the stage to everyone. If two people on the sheet share a surname, the kit suggests no account, it asks.
- **Two people opening the list at the same moment no longer skip a stage.** Each case changes its state one step at a time; before, it could count as approved while the next stage was only just being requested. A double click submits once.
- **A case no longer hangs between two stages.** If the device was briefly unreachable, the app requests the stage again by itself, at most once a minute, the clarification after a no included.
- **Handover record:** it now has a line for remote maintenance and one for firewall and updates, and the partner signs in their own name. The Leistungsbeschreibung names the same protective measure in section 8.
- **Apps that already exist run on unchanged.** They get the new rules with the new scaffold; `--check` names what is missing.

## 0.123.0 (2027-01-01)

Contract: up to 17

- **Übergabeprotokoll and Nachweise describe the Arasul of today.** The record demonstrates what exists: second factor, apps per person, an approval in a flow, a copy of the backup outside the device. It no longer checks a document search. The Nachweis Datenverarbeitung names what the device computes with and what goes to an AI provider.
- **Record and Leistungsbeschreibung fit together.** All ten protective measures get confirmed in the record. Nine functional areas have no line there, the checklist at the end of the Leistungsbeschreibung names them: if you want to promise one of them as "abgenommen", you add the line in your copy.
- **The Leistungsbeschreibung is more precise in four places.** Without the recovery code the backup opens on no other device, loaded language models stay even after the factory reset, the look for a new version sends the installed one along, and the program for the relay network comes from tailscale.com.
- **The handover checklist no longer demands a search in documents**, but an app only the right employee sees and a flow that stops at its approval.
- **If a record for an upcoming handover already lies with you**, create it anew from the template. Signed ones stay as they are.

## 0.122.0 (2027-01-01)

Contract: up to 17

- **The annex Leistungsbeschreibung says what Arasul is today.** It described a chat, a search over documents and a knowledge graph that no longer exist. Now it names 22 functional areas, from the apps and their approvals to the backup off site, and what is expressly not owed.
- **Connections to the outside stand there in full**, each with target, occasion and how it is avoided: update, looking for a new version, models, building an app, the addresses of each app, AI provider, backup off site, certificate, remote maintenance, terminal.
- **The references to the contracts hit again.** Section 8 pointed to clause 10 in all three contracts, which is right only for the direct customer. End customer terms, offer and annexes now speak of the subscription and no longer of a purchase, and they know the rented server.
- **`service-description.mjs` also fills in what the device computes with**: its own models, a provider by name, or no AI. If the device does not say so, the field stays open.
- **`evidence.mjs` runs.** It broke off at every call with a customer. It now writes the annex whole, with the section for the picture evidence, and a line whose picture is missing or was changed falls back to "in Erprobung".
- **The annex Drittlizenzen is new.** It lists what Arasul 0.16.0 contains and names what is not settled yet, among it PyMuPDF under the AGPL-3.0. Ask Arasul before you hand it to a customer.
- **Papers already sent stay as they are.** For a new offer, produce the annexes anew and do not copy the old ones.

## 0.121.0 (2027-01-01)

Contract: up to 17

- **The backup of a rented server leaves it.** Once it is set up, `/device` says that the backup still lies on the same server and leads to a storage of the company, over SFTP or S3. The server needs Arasul 0.16.0, otherwise the update comes first.
- **The new tool `offsite.mjs` only reads.** It says where things stand, what the administrator has ready and whether something arrived. A no is noted with `--decline`.
- **Access data and recovery code never go into the conversation.** The administrator enters them in Arasul themselves. The output of the kit does not name address and user of the storage either.
- **The maintenance report names a target that is missing, failing or out of date**, and a code nobody has confirmed as kept, each with the next step. It now reads the last backup over SSH, without a password.
- **Devices in the company with a storage device get no notice**, they back up there as before.
- **The way back onto an empty server stands in the new sheet** `off-site-backup`, together with the new server's own key and the own domain, which gets set up anew.

## 0.120.0 (2027-01-01)

Contract: up to 17

- **If a device switches to an AI provider later, the app asks again.** Before every start it looks at what the device computes with. A flow with an AI step starts over a provider only when the plan says "ja".
- **Otherwise the case stays in work, with everything in it**, and says what is missing. If the device switches between two steps, the case goes back into work and, submitted again, to exactly the step that was due. What was approved before stays.
- **Approvals without an AI step send a provider nothing any more**, from Arasul 0.15.1 on. They run there with every answer in the plan, and `--check` and `--deploy` no longer stop for them.
- **For an older device the stricter information stays**: there the provider writes the closing sentence, and the kit says so beforehand. If the version is unknown, the same holds. If nobody has answered in the plan, the approval does not start there either. After an update of the device, deploy the app once more.
- **The pattern "clients" describes the way to the three sessions as it is**: over `adminSession` in a script of the kit. No call prints a credential.
- **Apps that already exist run on unchanged.** They get the new question with the new scaffold.

## 0.119.0 (2027-01-01)

Contract: up to 17

- **A rented server gets an address of its own on request**, such as `https://arasul.your-company.com`, with a certificate every browser trusts. Ara offers it once, when the setup in the private network stands. For the beginning the private network stays the recommendation, and a no is noted. The server needs Arasul 0.15.0, otherwise the update comes first.
- **The new tool `address.mjs` checks first and opens afterwards.** It names exactly the DNS entry the company creates at its provider, and looks whether it is right. It needs no access to the provider.
- **Nobody gets locked out.** The switch only happens when every administrator has a second factor and nobody has a start password any more. Whoever lacks something is listed by name.
- **Before the yes it says what changes**: the server stands on the internet, administrators need an authenticator app, the name stands in public directories, IPv6 needs Docker 28 or newer.
- **Every stop names the next step**, also a firewall at the hoster or a certificate that did not come. At the end the kit checks the address over the internet.
- **One call goes back into the private network**, `--back`. If there is none any more, it stops instead of locking everybody out.

## 0.118.0 (2027-01-01)

Contract: up to 17

- **The kit logs in with an account that has a second factor.** When the device wants a code after the password, the kit asks for it at the terminal, hidden. The code from the app works, and so does a recovery code. Nobody has to switch the second factor off for it.
- **This holds on every route with a password**: `device.mjs`, `app.mjs --share`, `upgrade.mjs`, `feedback.mjs` and `login` and `deploy` of the file `arasul.mjs` in the root folder.
- **If the agent makes the call, it names the line you run yourself.** The code never goes into the chat, into a command or into a file. Whoever has it from a password manager passes it with `--code-stdin`, in `arasul.mjs` as the second line of `--password-stdin`.
- **A wrong, used or blocked code gets a clear sentence** with the way on. After three tries the kit stops, before the device locks the computer out.
- **The company folder says which password it wants.** With a second factor it takes one of its own, which the device issues in the settings.
- **An update over the interface logs in once** and keeps this session as long as the device accepts it.
- **Accounts without a second factor and older devices notice nothing.** A root folder that exists already needs the new `arasul.mjs`: copy `.ara/templates/root/arasul.mjs` over the old one and sync as administrator, everybody else gets it at their next sync.

## 0.117.0 (2027-01-01)

Contract: up to 17

- **Plan and flows say the same about AI.** If the plan says "no AI step" and a flow or a route needs AI after all, `--deploy` stops on a device with a provider and names the place. With "ja" in the plan it runs through. On devices with their own AI and without AI nothing changes.
- **The kit says beforehand what goes out even without an AI step.** Over a provider, that provider writes the closing sentence of every flow, a pure approval too, from its details and results, such as who decided. `--check` and `--deploy` name the flows before anything is deployed. Whoever does not want that answers "nein" in the plan.
- **`--install docker` only sets Docker Compose back where it is needed.** Arasul from 0.12.1 on also runs with Compose 5. The kit reads in the fetched artifact whether it needs the older one, and otherwise leaves Compose as Docker delivers it.

## 0.116.0 (2027-01-01)

Contract: up to 17

- **Approvals also run on a server without any AI.** A leave request is submitted, decided and closed there like everywhere, and nobody waits when submitting. The device needs Arasul 0.12.2 for it; an older one behaves as before.
- **A flow that needs AI still says at once what is missing**, and the case goes back into work. If a flow that needs none fails, the app no longer blames the AI.
- **`--check` and `--deploy` name the flows**: which ones run to the end without AI and which ones start only with one. On an older device they add that an update helps.
- **The closing sentence of a flow is written by the AI.** Without it the case shows what the steps returned, for instance who decided.
- **Apps that already exist run on unchanged.** On a server without AI they wait at most one and a half seconds when submitting; the new template does away with that.

## 0.115.0 (2026-12-31)

Contract: up to 17

- **The same app runs on a device with its own AI, on one with a provider and on one without AI**, without changing a line. It asks the device while running what it computes with. A device that says nothing about it is treated as before.
- **Receipts can also be entered by hand.** The pattern "extract" has a form beside the button, with the same checks and the same approval. If the device computes over a provider, its name stands on the page before the click.
- **`/app` asks at every AI step whether the contents may go to a provider**, and writes the answer into the plan, new section "AI over a provider". Without an answer it is no, and on a device with a provider the deployment then stops.
- **Without AI nothing gets lost.** If a flow does not start, the case goes back into work with everything in it, and the app says why.
- **`/maintain` no longer reports missing local AI as a fault**, and the self-healing does not start the service there.
- **If a fault stays open, a fault report without customer data lies beside the device.** It consists only of fixed lists and numbers. The kit says how to go on and sends nothing by itself.
- **The pattern "documents" also runs without the pattern "receipts".** So far such an app crashed on the first call.
- **Apps that already exist run on unchanged.** For the new entry by hand and the question about the provider an app needs the new scaffold.

## 0.114.0 (2026-12-31)

Contract: up to 17

- **A freshly rented server gets to the first login with the kit**, even if it only has `root` and a public address. The kit recognises it, names the next step and stops before the installation as long as it has no private network. Arasul needs version 0.11.0 for this; the kit turns an older one away there.
- **The kit sets up the private network too**, `--install private-network`: Tailscale on the server, then a link and the steps one by one. The company creates the account itself. Whoever already has a network of their own names the address with `--private-address`.
- **The kit reads access, address, user and SSH port from the output of the installation** and writes them into the file, new field `access`. After that it addresses Arasul only under the private address, never under the public one, and it never suggests making it public.
- **Docker Compose 5 no longer stops the installation in the middle.** The installer of Arasul 0.11.0 aborts with it, and Docker has been delivering it by itself for some time. `--install docker` takes the newest 2 version, and before the installation the kit says so when the newer one is in the way.
- **The server stays reachable after the hardening.** On Ubuntu 24.04 the installer of Arasul 0.11.0 only changed SSH halfway, and the firewall closed the rest: the kit therefore reloads SSH itself. If the installer left out the hardening after an aborted attempt, the kit catches up on it on a rented server. On hardened devices it shares one connection, because the firewall turns many in quick succession away.
- **The recovery code of the backups is masked.** So far it ran across the screen with the output of the installer. The kit now says where the human finds it on the device.
- **For devices in the company network nothing changes in the call of the installer**: the same switches, the same fields.

## 0.113.0 (2026-12-31)

Contract: up to 17

- **Technical feedback to Arasul, only after a yes.** When a code from the three free months goes in (`--licence --store --free`), the kit shows the exact list of fields and asks once. Without a yes nothing is sent. After it every tool reports its step by itself: step, version, kind of device, and for an error one word from a fixed list, never names, addresses, paths or the wording. It runs in the background, from the computer of the person who builds, never from the company's server. New tool `node .ara/tools/telemetry.mjs`: `--sent` shows everything ever sent, `--off` switches it off, `--off --final` withdraws the consent at Arasul for good, and says so beforehand. New sheet `.ara/knowledge/telemetry.md`.
- **Own words go to Arasul only after they have been shown**, with `--text <file>`, and only exactly the text shown.
- **"Through Arasul" sends the inquiry itself.** After the yes `--inquiry <file> --send` hands it to Arasul; if that does not work, it lands in the mail program as before. New field `consultation`, true or false: an inquiry file from before needs it.
- **Three weeks before the free months end the kit says what applies afterwards**, once a day, and in the overview of what is due.

## 0.112.1 (2026-12-31)

Contract: up to 17

- **Prices as on <https://www.arasul.de/preis>, and the refund promise stands before the purchase.** If the installation does not succeed despite the kit, the full amount comes back, reported within 30 days of the purchase in writing, as the terms say. `node .ara/tools/device.mjs --licence` names both.
- **Three free months stand in the purchase dialog**, in limited number and without payment details. `--licence --stage <stage> --free` names the link. Whether a place is left only the checkout shows, and the kit says so: if all are taken, the page shows the paid subscription.

## 0.112.0 (2026-12-31)

Contract: up to 17

- **Arasul goes onto ordinary Linux servers.** Up to now NVIDIA alone decided. The verdict answers two questions separately: does the device carry Arasul, and does it carry language models itself (`local_ai` in the file)? A 64-bit Linux on x86 fits, with or without graphics, and is installed without local AI, for which the kit passes the installer its switch. If the fetched version does not know it, the kit stops before anything goes onto the device. The Orin Nano no longer counts as an AGX Orin.
- **`/device` asks where Arasul is going to run.** `--where` checks this computer and lays out the question: a server is there, rent, buy, or through Arasul. A Mac and Windows are workplaces, not servers. For "through Arasul" `--inquiry` builds the inquiry from a fixed list of fields and shows it; it goes out only through the human's mail program. New sheet `.ara/knowledge/server.md`.
- **Guided adapting instead of an abort.** ARM servers, Raspberry Pi, Orin Nano and announced devices install with `--untried`, and the kit says openly that nobody has tried it. Memory, disk, systemd and memory limits are checked beforehand, each with a remedy. Changes only beside Arasul, never in signed files, licence check or source. If an installation fails, `installation-report.md` lies beside the device file, without address and account.
- **Buying works without a matching device.** What the check found stands before the question for the stage. Freelancers approved by Arasul get 20 percent, one subscription per customer.
- **Shorter README for three kinds of people**, freelancer, employee, owner, with the start from the phone; everything else stands in `.ara/knowledge/kit-in-detail.md`.

## 0.111.0 (2026-12-26)

Contract: up to 17

- **From the kit to Arasul in one go.** The kit is free, Arasul on a device is a subscription per company. If a valid installation code is missing when installing, `/device` lays out the finished question: stage with price and user limit, one recommended by the number of people (`users`, new in the profile and the customer's file), and "I already have a code". `--licence --stage <stage>` names the link to the checkout, `--yearly` for yearly payment, `--open` opens it, `--buy` asks the question also when a code is already stored.
- **The code stands in no command.** It comes in over the note `business/.installation-code`, which the tool reads and deletes at once. The guard blocks every command that carries one. A refused code gets one sentence and the next step per reason; if it holds and only the download hangs, it is stored all the same.
- **Subscription instead of a one-off licence in all texts.** Offer, Endkundenbedingungen (version 3, not yet reviewed by a lawyer), calculation sheet, sales and device procedure. The sheet needs nine numbers instead of ten; `calculation.mjs` reports the lines "Licence" and "Maintenance" as outdated, and `offer.mjs` no longer accepts an item that promises Arasul one-off or unlimited in time. Prices stand only in `lib/plans.mjs`, the source is <https://www.arasul.de/preis>.
- **Start from the Claude app, on the phone too.** `/init` has a short way with three rounds, helps with missing git or Node and recognises a cloud session: there planning and building happen, device tools point to the own computer. `init.mjs --pack` prints profile and plans to take along, `--unpack` puts them back without overwriting anything.
- **Buying for a client.** If the device belongs to a client, "I am buying for a client" is ticked at the checkout already: the licence names the client's company, the invoice goes to the buyer.

## 0.110.0 (2026-12-07)

Contract: up to 17

- **No stage can be bypassed (K37, outside tests 11 to 15 after K37, round 1).** (1) **Clarification without a value after the no:** the amount that was decided on stays then as well (409 with a sentence); submitted again, the stage that said no decides once more on the same way. Up to 0.109.0 it could be lowered below the threshold, and the approval no longer came. (2) **What only arises after the approval** (`nachher`, "accounting books the credit") cannot be entered in the clarification, and afterwards not above the amount decided on, after a no above the value after it (409, without naming the amount). (3) **Fallback of the clarification:** if the twin of the clarifying stage did not start, the case remembers it and, submitted again, starts it with the outcome of the clarification instead of the first review. The twin no longer inherits a deadline, neither in the flow (`frist_minuten`) nor in `frist_bis`. (4) **Four eyes:** whoever decided one stage of a case decides no other; their decision does not count and the stage is requested anew (migration 009, `entschieden_je`). If `ENTSCHEIDER` names exactly this account for the stage, the sheet holds. `--plan-aktiv` says so when two stages are both decided by the administrators. (5) **Required field only for the first decider:** `--plan-aktiv` stops when a required field in "New" may only be entered by whoever decides the first stage; they would have to submit themselves and could then not decide. The answer is mostly "nachtragen".
- **Visibility, followed up:** a reason that names a restricted field by name or amount no longer stands on the case, also in a stage without such fields. Pattern 7 (clients) passes the clarification twin and this rule to the kernel per view. The number of notes and attachments on the tab counts only what the asker may read, also in the answer to saving.
- **After round 2:** whoever enters the value after the no in the clarification counts for the four eyes like a stage (the authorised officer does not approve her own smaller credit). An amount a later stage depends on can be corrected while the first stage decides (otherwise 0 euros from the creation would keep the approval away). The approvals page shows the app's deadline (`frist_bis`, working days, end of day), not the device's holding time. Pattern 7: if the plan has the administrators decide a stage, they decide and see in every file, without marking per client.
- **After round 3:** before anyone changes a waiting case, the app first fetches its state from the device: if the first stage has already decided there and the app has not fetched it yet, the amount decided on holds, and a smaller one no longer keeps the later stage away. If the device gives no answer, an amount a condition depends on stays as it is (409 with a sentence). The interface offers this amount for correction while the first stage decides ("Correct", the previous value as placeholder); up to now it went only over the interface for programs. A reason at a fork whose outcome is the last step stands once among the notes, not a second time as "Yes". The answer to moving a card counts only the notes and attachments the asker may read.
- **After round 4:** pattern 7 (clients) fetches the state from the device before a change in a view that sees the case; up to now it found none, and a lowered amount kept the approval away. If the kernel does not find the case, an amount a condition depends on stays as if the device had given no answer.

## 0.109.0 (2026-12-07)

Contract: up to 17

- **Rights also during clarification and on reasons and attachments (K37, external tests 11 to 14 after K36, round 4).** (1) **Clarification:** after a no, a restricted field is entered only by whoever may change it under visibility per field and also sees it (otherwise 403). If there is a value after the no ("smaller credit"), only that value changes during clarification; the amount the condition depends on stays (409 with a sentence), and submitted again the stage comes back as soon as the new value is above its threshold. Without such a value the amount itself is what clarification changes. `darf.nachtragen` tells the interface the same. (2) **Reason, note, attachment:** the new `backend/kern/bezug.mjs` says per stage which restricted fields it refers to (from the condition in `weiter`, `WARTET_AUF` and the value after the no). What is created in such a stage, what names a restricted field or its amount, or what is created that way explicitly (`felder` on the note, `x-nur-fuer` on the attachment) carries `nur_fuer` (migration 008) and goes only to whoever sees every one of these fields, and to its author; the backend filters list and bytes. Notice, remark and reason on the case no longer name the reason of such a stage, they point to the note; a yes with a reason becomes a note too. The entry says "only for whoever sees …". (3) **Deadline:** if the sheet names no deadline for a stage, its step has no `frist_minuten` any more (instead of the scaffold's 24 hours), and the app's approvals page shows no deadline there (`OHNE_FRIST` in `frontend/src/freigaben.ts`). (4) README and `aufbau.md` describe the rules instead of only warning against the amount in the reason.

## 0.108.0 (2026-12-07)

Contract: up to 17

- **Outcome with a reason and the remaining findings of K35 (K36, contract 17, Marken 6.3.0).** (1) **Contract 17:** with every outcome of a switch an optional reason goes along; the app's approvals page sends it (`begruendung`), the app puts it on the case as a note, and whoever decides in the next stage reads it there. A switch without a no no longer shows a "Reject" button (Marken 6.3.0, `kenntNein`); a rejecting outcome ("Ablehnung", "Zurückweisung") is a button like the others and counts as a no in the app (`nein: true` in `AUSGAENGE`), also next to just one other outcome. `--check` stops a switch on a device before contract 17. (2) **A column per stage:** every stage that decides after the first gets a column on the board right behind the approval (`jeStufe` in `kern/stufen.mjs`); the card stands there while that stage decides, and the record says it waits for that stage; a case coming back for clarification after a later stage's no stands under "In Klärung", also while the earlier stage decides again. (3) **Attachments from the plan:** a row of type "Anhang" under "Fields per form" becomes an attachment of the form with its requirement (`anhaenge` in `kern/formular.json`); "Neu" asks for files per attachment, a required attachment holds the hand-over until a file of its kind is there, and if the plan names attachments they can also be added while the decision is open. (4) **Who drags here, only when entered:** the table "States on the board" has two more columns; into a column drags only whom the plan names (403 otherwise, and for others it is not under `darf.nach`), and only once the named fields are entered, which in turn are entered only after the decision. (5) **README:** the kit rewrites "Wer was sieht" at `--plan-aktiv`, `--formular` and pattern 7 every time from what the app does (cases, fields, board, attachments, reason); "So probieren Sie sie aus" names who decides and the buttons of the first time, without the outcome only the clarification brings. (6) **Small:** no broken sentence about the outcome after the clarification in the plan, no bracket inside a bracket in a flow's description.
- **After external-test rounds 1 and 2 (K36):** a later addition under pattern 7 reaches the stage again; a field a decision waits for (`WARTET_AUF`) is not blocked by "only when entered"; "the same day" is overdue only after the end of the day; while a stage decides only fields the decision waits for can be added, a field after the decision (a credit note) waits; the reason of a no at any stage is a note on the item like the reason of an outcome; at a switch the app takes a choice only with a reason; a column whose name names an outcome ("Bei der Versicherung") takes only cases with that outcome; the urgent word of the sheet also hits its field in another form ("Hygienebereichen" and `hygienebereich`); the board card names the file of pattern 7 and "waits for addition"; `--plan-aktiv` stops when a field entered later or a column under "who pulls here" has only roles without accounts, or when such a role is "alle"; the README names the file word, the assignment, the value to add and the no per stage, the fields everybody sees, and no longer the broken sentence and the double bracket.
- **After external-test round 3 (K36):** a missing reason at a switch is a one-time reminder, not a block (the field says "optional"); after the decision a card moves column by column, a column of another outcome is skipped; "nachtragen bei <outcome>" makes a field exist on one way only, "only when entered" does not ask for it on another way, and the record says under `darf.nachtragen` what can be added now; "who pulls here" per way ("Objektleitung bei Nachreinigung; Buchhaltung bei Gutschrift", `ziehenBei`); an approved case no longer stays under "In Klärung" when resubmitted with the button; the next step of an outcome only the clarification brings says what follows; the README is written last at `--plan-aktiv` and `--formular`, names who decides on the device per stage, the accounts of the plan and the word of the file in step 1, and that a rejected case is pulled on to the last column.

## 0.107.0 (2026-12-06)

Contract: up to 16

- **Visibility per field and board states from the plan (K35).** (1) **Visibility per field:** the process sheet has, under "Who sees what", the table "Field | Who sees it | Who changes it" (`--check` reports "only … see" without a table), the plan the section "Visibility per field" with the accounts per role ("- Konten der Rolle Buchhaltung: petersen", "admin", "alle", "wie Stufe <name>"). `--plan-aktiv` and `--formular` write `backend/kern/sicht.mjs` from it, `--build` stops while the two differ. **The backend filters**: whoever does not see a field gets it in no answer (list, single item, after saving), `GET formular` says `sieht` and `aendert` per field, an entry without the right gives 403; who somebody is comes from the device's login, without a name only the unrestricted fields. (2) **States on the board:** the plan has the section "States on the board" (Anfang, exactly one Freigabe, danach, daneben, exactly one abgelehnt), proposed from the sheet; the kit writes `backend/kern/stufen.mjs` from it instead of the template's states, and `--build` stops on a difference. (3) **Small findings:** in pattern 7 the accounts of a stage decide and see every file (`ueberall`) without being mapped one by one; a field "nachtragen" can be entered while the switch is being decided; an amount with the requirement "nach Nein" (a smaller credit) is entered during the clarification and then counts in the condition instead of the first; if a switch names an outcome "Ablehnung" next to at least two others, it is the button "Ablehnen" (`BEI_NEIN` `"ausgang:<id>"`) instead of a second button of the same meaning; "am selben Tag" means until the end of that day (`{ arbeitstage: 0 }`, at the weekend until Monday evening).
- **After external-test round 3 (K35):** an outcome only the clarification brings no longer stands on the switch's flow but on its twin `<flow>_klaerung` (`KLAERUNG` in `kern/weiter.mjs`), which the app starts only for a case coming back after a later stage's no; a case reaches the clarification column (`klaerung: true`) only by a no, not by hand, and the plan draft names it "In Klärung" instead of "Zurückgestellt" when a no goes back for clarification; the second amount after a no is seen and changed by whoever sees and changes the first, unless the visibility table names it; a filled-in field is corrected only while the first stage decides.
- **After external-test round 2 (K35):** if a no goes back for clarification and the plan names no column beside, the kit adds "In Klärung"; if no no in the app rejects, the board leaves "Abgelehnt" out; a case after a no stands beside even when the approval column is still stored; a rejected case can be moved to "Erledigt"; an outcome only the clarification brings ("ob eine Nacharbeit reicht") does not count the first time at the switch; the second amount after a no is entered only in the clarification and can be changed there; a filled-in field can be corrected while the decision is open; the card says with whom a waiting case lies; a quoted choice value at the start keeps no quote mark.
- **After external-test round 1 (K35):** a no that picks an outcome at a switch sets the item to rejected when no stage follows (column "abgelehnt"), with the outcome on the item; a case back for clarification stands beside the flow with its sentence, not in the draft column; "am selben Tag" lets the device ask again after eight hours; a stage without deadline carries no "overdue" after the device's waiting time; if a no goes back to a switch for clarification and "Bei Nein" says how it can end ("ob eine Nacharbeit reicht"), the switch gets that outcome; if the plan names a word for the file, `--build` stops without pattern 7; "- See every file: <roles>" under "Visibility per field" lets roles see every file in pattern 7 without deciding, proposed from "… sehen alles" in the sheet; the pattern 7 README names the group; "nicht gesagt" in the visibility table is no role; no double parenthesis in the description, a role once under "Who uses it".

## 0.106.0 (2026-12-06)

Contract: up to 16

- **The branch and the decider per stage from the process sheet (K34, contract 16).** (1) **Outcomes:** the table "Decisions" has the column "Outcomes" ("Lab: step 4; Practice: step 3", two to five, "-" for yes or no); `process.mjs --check` checks the count, duplicate words and that the step comes after. `--new --prozess` writes them as `parameter.ausgaenge` into the stage's flow, with the sentence of what happens after each outcome, and into `AUSGAENGE` in `kern/weiter.mjs`. (2) **Follow-up stage per outcome:** a stage "only for Lab, when …" becomes a conditional flow with the header `# Zweig:`; the kit writes `if (nach === "freigabe" && ausgang === "labor" && …) return "freigabe_inhaber";` with a test, also without a threshold. `weiter` receives `ausgang`, the core reads the chosen outcome from the list of approvals on the device, keeps it on the case (migration 006, column `ausgaenge`) and starts the flow after it; an outcome without a follow-up stage leaves the case decided, with the outcome. `WARTET_AUF` knows `flow:ausgang`, so outcome "Hausmeister" does not wait for a cost estimate. (3) **Who decides:** the sheet names a person or role, the plan asks per stage for "accounts on the device", `--plan-aktiv` and `--formular` write the answer into `ENTSCHEIDER`, and the app names it to the device at every start (`freigabe.entscheider`, narrowed by a rule of the house). (4) **The approvals page** shows a branch's outcomes as buttons (library 6.2.0) and sends `{ausgang}`; the list shows the chosen outcome per branch. `--check` reports a branch with a wrong number of outcomes, a duplicate id, or on a device before contract 16. The small findings from k17-echter-ablauf: "am nächsten Arbeitstag" is a deadline; "holt einen zweiten Kostenvoranschlag ein" is a clarification; a conditional flow is called `freigabe_leitung`, not `freigabe_freigabe_leitung`; a form without a selection field empties the template's sample list, `--auswahl "Title: A; B"` writes your own; the hint net or gross is dropped when "Open" already names the question; "bei Notfall sofort" shortens the deadline: the case runs in the twin `flows/<flow>_eilig.md` with 60 minutes (`EILIG` in `kern/weiter.mjs`). After outside tests 11, 12 and 13 (dental lab, housing cooperative, haulage firm): the decisions table has the column "Deadline" ("within one working day, in an emergency at once"), `--check` reports an unreadable one; a working day is one day, "am selben Tag" eight hours; an expired deadline no longer rejects anything, the case goes back into work and, submitted again, to the same stage; a house word of its own before a deadline ("bei Kühlware am selben Tag") is an urgent case, a yes field triggers it, and it applies only to the stage that names it; two stages never get the same twin; at a branch "reject" sends the case back instead of rejecting it, and the list shows the chosen way instead of "approved"; after a no with clarification the case goes to the earlier stage whose decider the sheet names as clarifying ("Frau Brückner prüft noch einmal"), or the rule decides afresh ("holt einen zweiten Kostenvoranschlag ein": below the threshold without the head), only "geht neu an …" keeps the stage (`KLAEREN_AN` in `kern/weiter.mjs`); a decided case may move into a side column; "New" has the button "create and hand to …".
- **After round 2 of the outside tests (K34):** if a field is named differently after `--formular`, the kit rewrites its condition, its test and the waiting, instead of leaving a line with the old identifier (the build stayed green, the stage never came); a shortened identifier does not end in a filler word (`materialkosten`, not `materialkosten_der`); choice values in quotation marks stay whole ("zu kurz oder zu lang"); the plan names a deadline in hours or days as the sheet means it, and says that an expired deadline goes back into work.
  Also from round 2: **the app counts working days** (`FRIST` in `kern/weiter.mjs`, migration 007 `frist_bis`): when a stage starts it counts Monday to Friday, afterwards the card reads "overdue" (count in red), also back in work after expiry; the device gets a deadline that leaves room for every weekend (one working day: 3 days) instead of a Friday report expiring on Saturday. `--check` says when a no for clarification goes back to a branch that does not know the result of the clarification ("repair") as an outcome. `--new --prozess <sheet> --erneuern` builds an app again from the corrected sheet before `--plan-aktiv` and keeps the plan.
  From round 3: **an expired deadline asks the same stage again**, the case stays with the decider and reads "overdue" (back into work only without a new run); **a no clarified by an earlier stage** ("Frau Brückner checks again") goes to that stage at once, without being submitted again; a deadline in working days lasts to the end of the day; if the sheet names no deadline, nothing becomes overdue (`FRIST` with `null`); in a choice, "or" splits only in the last item ("Bruch oder Druck, Nässe" keeps one value).
  The approval column on the board is named after the first stage of the sheet; after a branch the column after it reads "Entschieden" instead of "Freigegeben".
  From round 4: pattern 7 hands the deadline to the core per view (otherwise nothing became overdue there); `--check` stays quiet about clarification at a branch when the result ("Nacharbeit") is already an outcome; the message about the sample list says that choice fields of the form stay.

## 0.105.0 (2026-12-04)

Contract: up to 15

- **The stage from the process sheet in the real flow (K17, outside tests 6 and 7 after PR 141).** Seven findings about the stage are closed. (1) **No stage in every case, no flow `freigabe`:** when the sheet names only conditional stages, `--new --prozess` deletes the scaffold's flow, `ERSTER_FLOW` in `kern/weiter.mjs` is `null`, `FLOW` in `server.mjs` names the first conditional flow, and a case whose condition does not hold is approved without approval; a value filled in later asks `weiter` as on submitting. (2) **"If no" knows "back for clarification":** `BEI_NEIN` takes `"klaeren"` besides rejected and approved, in every stage including the first: the case goes back into work without a run, can be changed and submitted again ("bei Nein klären sie eine günstigere Lösung"); both storages have `zurueckInArbeit`. (3) **The decision stays a decision next to the reading:** with fields and `ergebnis_bestaetigen` the step `entscheiden` stays when the sheet names a decision there, with its text and deadline. (4) **Deadlines from meetings:** "Monatssitzung", "Quartalssitzung", "Jour fixe" are read, also from "Who decides" without a step of their own; every approval step carries `frist_minuten`, and the plan claims only deadlines that stand in a flow. (5) **The kit writes the condition:** from field and threshold ("über 1.000 Euro", "mehr als 2.000 Euro netto", "ab 5.000 €") `--plan-aktiv` and `--formular` write the line in `weiter.mjs` and the test `backend/test/bedingung_<flow>.test.mjs`, once the form has exactly one fitting field of type amount (or number, by its name); otherwise `--build` names the exact line with the value in cents. `--new --prozess` connects every conditional flow in `server.mjs` itself, and `--build` stops while `weiter` never returns it. (6) **Board and club are not outside:** "Vorstand", "Verein", "ehrenamtlich" and "nicht im Büro" no longer ask for an account; a supporting association, supervisory board or advisory board still do. (7) **Field names are cut at a word end** (`unterschrift_der_schulleitung`, not `…_l`). Before the acceptance: "Arbeitstage" are a deadline, "spricht noch einmal mit dem Kunden … geht neu an" is a clarification, and a case clarified in a later stage goes, submitted again, to that stage, the yes before stays. The selftest carries both sheets as a case. After outside tests 8 and 9 (electrician, print shop): when a value a later stage depends on is still missing after a yes (a field "nachtragen"), the case stands at "Angabe fehlt" instead of approved until it is entered; `WARTET_AUF` in `kern/weiter.mjs` says so per stage, the kit writes it with the condition; `NAMEN` gives each stage its name in the messages; pattern 7 enters late values with the administrator view so the later stage starts there too; a field "nachtragen" can be changed after a clarification; working days include a weekend; the plan names what happens when a deadline runs out as an open assumption; the app description no longer breaks off inside a subordinate clause. After outside test 10 (catering): a case sent back for clarification goes, submitted again, to the stage that said no, even when its condition no longer holds after the change (a second no let a lowered quote pass without the owner); "innerhalb eines Arbeitstags", "Werktages", "Wochenrunde" and "Montagsrunde" are read as deadlines; `--symbol` replaces an existing symbol instead of keeping the old one.

## 0.104.0 (2026-12-03)

Contract: up to 15

- **The app template follows the plan (K17).** (1) **The form "Neu" comes from the plan's fields:** `--plan-aktiv` writes the first form of "Felder und Formulare" to `backend/kern/formular.json` (text, long text, number, amount, date, choice with values, yes/no; required, group, help), the page draws from it, the core checks every entry and lets an item into approval only once every required field is filled. `--build` stops when form and plan drift apart and names the fields; `--app <app> --formular` writes it again. (2) **Pattern 7 speaks the word of the house:** the process sheet has the line "What a file is called here: das Haus, die Häuser" under "Who sees what", the plan takes it over, `--add-pattern clients` and `--akte "<der Fall, die Fälle>"` write the word with article and cases into `akte.mjs` and `akte.ts`, and every page and message of the pattern takes it from there. Without a word "Mandant" stays, and the tool says so. (3) **A place for the step after the yes:** `backend/kern/weiter.mjs` says which flow follows the yes of a stage; the core starts it on the same item, a no in a later stage puts the item back as before, and when no stage is due it is approved without approval. Who decides in a conditional stage stands in `geraete` in `server.mjs`. `--new --prozess` writes for each conditional stage the line that is to carry its condition. (4) **Deciders outside the house:** when somebody outside the house decides in the sheet (board, customer, owner, authority), the line in the plan carries "Konto am Gerät: offen", `/app` asks it, and `--plan-aktiv` takes the plan only once it is answered; the deadline of 24 hours stands as an assumption for them. (5) **The test of a conditional stage checks the condition:** `--build` wants a test that calls `weiter(` at least twice and expects the flow once and something else once; naming the flow is no longer enough. The app's README describes the real steps of the template (draft, drag into approval). Followed up after two outside tests (car workshop, music school): a value that only arises after submitting is filled into an empty field on the approved item ("Nachtragen"), and the core asks `weiter` again; `BEI_NEIN` in `kern/weiter.mjs` says per later stage whether its no rejects everything or leaves the yes before standing, `--new --prozess` prewrites it with the sheet's sentence; every approval's deadline comes from "When" in the sheet; in pattern 7 the assignment holds for the first flow only, a conditional stage is decided by whoever the administrator releases its flow to; the plan's check rules become limits on the field (at most N characters, between, not negative, greater than) and "Pflicht bei …" a conditional requirement, what the kit cannot read `--plan-aktiv` says; the answer to the account question then stands in the approval's text; a board, club, volunteer or "not in the office" counts as a decider outside the house; `--add-pattern clients` sets `alleSehen` from the plan and writes "Wer was sieht" into the README; `npm run dev` takes the library copy without a device and sends `api/` to the local backend; `--build` shows the red case on red tests; every role stands once in the plan. After two more outside tests (event equipment rental, home care): `BEI_NEIN` is set to approved only on an explicit "nur das Vereinbarte", else rejected ("es bleibt bei der Absage" is a rejection); "nachtragen" in the column Required keeps a field out of the form "Neu", so nobody sets a stage's condition while submitting; "am selben Tag" is a deadline; the message about the condition names amounts in cents; with and without the condition may stand in two test cases of the same file; the form checks limits before creating; the tab Positions appears only with positions; the README names the conditional stage among the stages and follows `alleSehen`; a field that is pattern 7's file itself is reported; care, rental and event equipment have pictures of their own, "Meldung" alone no warning triangle; the trigger in the plan keeps "how often" and "set off by", "Keine" becomes no assumption.

## 0.103.0 (2026-12-03)

Contract: up to 15

- **The process sheet reaches the app without a guess, second run (K17, outside test 5).** Six findings from a physiotherapy practice are closed. (1) **"always, for every new prescription" is always:** "In which cases" is read as always, only sometimes or unclear; "always" may carry an explanation, "always when ...", "every invoice from 5,000 euros" and "for contracts" are conditional, and what reads as neither ("yes") stops `process.mjs --check` instead of a guess. (2) **The symbol:** "Rezept" no longer leads to the pharmacy (prescriptions for therapy, physiotherapy, occupational therapy have a row of their own, `clipboard-plus`), and `--app <name> --symbole --prozess <id>` picks from the same words as `--new --prozess`, both name the same first picture. (3) **`--build` stops** when no file of the backend starts a conditional flow or the scaffold's flow is left over; the message names the two lines that start it. (4) **The description says what the app does** ("Records each case ... and collects the decisions: ...; ... (..., only if ...)"), not the end state from the aim; the sheet's title is a short name of at most 30 characters, `--check` and `process.mjs --new` say so with a suggestion. (5) **The text of every approval carries the sheet's decision:** who decides, based on what, when a conditional stage comes and what a no means (the column "If no"); the README names the deciders per stage instead of "every person in the circle", and who sets a case off. (6) **`--plan-aktiv` takes only an answered plan:** while a heading still carries the scaffold's text or nothing, it stops and names the headings, and the proof records no interview that did not happen. The selftest carries the outside test's sheet as a case. Followed up after the first outside test of this run (a translation agency): the head of a conditional flow names the moment from the sheet (`# Zeitpunkt: nach Schritt …`), and the message of `--build` says what to write (connection, start at that moment, the detail the condition depends on, what a no means on the case); only a connection with `flow: "<name>"` outside tests and comments counts as a start. General office words (order, case, request, approval, customer, mail) no longer point surely to a picture, `--new` and `--symbole` say so, and translation has a row of its own (`languages`). "nur, wenn" carries its comma and does not stand twice in the plan, "Bei Nein: ..." instead of "heißt: Die ...", each conditional flow has a description of its own, the app description starts with the title. The plan names the scaffold's deadline and the board states as assumptions, the sheet's services as an assumption instead of an instruction to Ara; `--connections` first asks whether the app calls the service itself. The README carries "Not part of it" and no path in the purpose. `--plan-aktiv --keine-fragen` writes `ohne_fragen: true` into the step `interview`. The scaffold's core test checks against stages of its own, a test of its own checks the app's stages. Followed up after the second outside test of this run (a joinery): the moment of a conditional stage quotes the step in full and the yes of the stages that always come before (two decisions after the same step keep their order); once the conditional flow is started, `--build` asks for a test in `backend/test/` that names it, because whether it comes only on its condition the kit cannot see in the code. The app description takes the longest whole sentence that fits in 200 characters, cuts the decider to their first clause and leaves them out when they are the stage itself. "Plattenpreise" is no longer a journey. A threshold with an amount gets the question net or gross in `--check`. The plan names as assumptions whom the scaffold keeps from approving, the sample companies of the selection list (which `--build` reminds of) and per flow the language model for the sentence after the decision, as a kind, without a name; a semicolon separates the roles. The step `interview` names the process sheet. After the third outside test (a property management): the description cuts only outside parentheses ("betroffen ist (Dach, Treppenhaus)" stays whole), `app.mjs --app <name>` suggests `--new --prozess` for a new app when the house has process sheets, and `process.md` says that `--derive` shows only what the sheet carries.

## 0.102.0 (2026-12-03)

Contract: up to 15

- **The process sheet reaches the app without a guess (K17, second outside test).** Three places where `/app` still had to guess from a complete sheet are closed. (1) **A stage that comes only in some cases** is no longer asked in every run: the flow `freigabe` takes only the stages marked "always", and every other stage becomes a flow of its own, `flows/freigabe_<stage>.md` (`freigabe_bedingt` for a stage called "Freigabe"), with its condition in the head (`--bedingt "<stage>=<when>|…"`, filled from the sheet by `--new --prozess`). The device's flow has no condition field, so the app starts that flow, and `--check` says while no file of the backend names it, and while the scaffold's flow `freigabe` still asks one approval in every run although no stage comes in every case. The plan's "Who uses it" now includes the roles that only decide. (2) **Connections only from a real service:** the process sheet has the optional section "Outside services" (`## Dienste von außen`), and `app.mjs --connections --prozess <id>` names only what stands there; a word like "mail" in a step makes no service, a sheet without the section is told what to ask, and the plan's `Connections` is filled from it. `process.mjs --check` hints when the section is missing. (3) **The symbol fits the process:** `--new --prozess` picks it from title, aim, papers and steps, the earliest word of the earliest text first, and a picture many words of the process point at beats one word in the title, umlauts and their ae/oe/ue spelling count the same, and when no word fits the kit says it is the general picture; a long first sentence of the aim is cut at a word end with an ellipsis for the app description; the word list covers animals, cleaning, maintenance, building, practice, kitchen, events, travel, training, complaints, shipping, purchasing, applications, clubs, garden, property and security.

## 0.101.0 (2026-12-03)

Contract: up to 15

- **The offer no longer strikes the platform reservation by a forgotten switch (M5).** `offer.mjs` needs exactly one of `--platform <name>` (not tried on real hardware, the reservation paragraph stays in the offer) or `--platform-tried <name>` (the paragraph is struck). The second is only accepted for a platform that the kit's one list, `.ara/tools/lib/tried-platforms.mjs` (today the NVIDIA Jetson AGX Orin 64GB), carries as tried on real hardware. Without either the tool stops with a sentence that names both ways. The self-test checks all three cases and that the Leistungsbeschreibung and the sheet `purchase-path` agree with the list.

## 0.100.0 (2026-12-03)

Contract: up to 15

- **The purchase path runs without a hand between the request and the payment (M5, KW14, second run).** Four hands from the trial run of 2026-10-14 are gone: the offer now comes from a kit command (`offer.mjs --customer <customer> --new --position "Text|Price" …`, then `--pdf`), the printed unit reads "Stück" instead of "Stueck", `customer.mjs --new` takes the name as it comes ("PROBE-KW14", "Müller Metall GmbH") and makes the folder name and the legal name from it, and `invoice.mjs --paid` writes the line into the customer's history itself.
- **The offer tool fills what comes from files** (letterhead, address, dates, payment, signature) and takes what a person has to say as text. Annexes 1 and 5 still need a device and are named in the offer as following before the contract. The self-test "Der Kaufweg ohne Netz" plays the whole path with the new commands.

## 0.99.0 (2026-12-03)

Contract: up to 15

- **The app scaffold starts on the specialist app pattern (J61, K17), library 6.1.0.** The overview is a Board with one column per stage (draft, approval, approved, done, set apart: put on hold, rejected) and a row of key figures above it; on a phone it becomes a list with the stage as subheading. A click opens the record in a sheet with the stage bar, the next action and the tabs data, line items, attachments, notes. Creating asks for a customer from a search list (the most recent on top), line items with a running sum, who is responsible and a due date; the card shows "überfällig", "fällig heute" or "fällig dd.mm.". Built from the library (Board, Stufenleiste, Reiter, Kennzahlzeile, Suchauswahl, Table), nothing copied. The mirrored library under `frontend/src/marken/` is now 6.1.0.
- **Dragging only goes where it may.** Into the approval submits and starts the flow `freigabe`; beyond the approval the board takes nothing, only the decision on the device moves a card there. Put on hold and rejected ask for a reason. If the device starts no run (a new app that only the submitter sees), the card stays in draft and the device's sentence stands above the board.
- **New in the backend:** `kern/stufen.mjs`, `kern/auswahl.mjs`, `kern/datensatz.mjs`, `ablage/datensaetze.mjs`, migration `003-datensaetze.sql` and the routes under `api/datensaetze`, `api/stufen`, `api/auswahl`. `POST api/vorgaenge` with `entwurf: true` only creates. Customer and line items are locked as soon as a run waits; attachments take images and PDF up to 2 MB.
- **Pattern `clients`:** the new routes see the records in the clients' view and submit through it (two optional seams, an app before 0.99.0 is told what to change by hand).
- Checked on the Orin: a probe app from the scaffold in staging and live, as `probe-admin` at 1440 and 390 px, then removed.

## 0.98.0 (2026-12-02)

Contract: up to 15

- **`/feedback` closes the plan itself after "implemented" (K29).** After deploying and `--set <numbers> --to umgesetzt` the procedure calls `app.mjs --plan-erledigt <file>` without asking; `feedback.mjs` names the line as soon as every item of the plan is implemented. Otherwise the plan stayed active, and the next item on the same app got stuck on it (run 1b on the Orin, 2026-12-02). Closed here means "in the test version", the human still switches live.
- **A plan left lying is checked when fetching.** If a plan lies in `apps/<app>/plans/aktiv/`, the overview (and `--json` under `plan_aktiv`) says whether it is done: every item implemented, rolled into staging of this device after it was set active, and that version runs there in staging or live. Then the agent closes it without a question; otherwise it names it in one sentence and takes its topic into that plan as an addendum.
- **`app.mjs --plan "<title>" --meldungen 9,12`** writes the numbers into the head of the plan. Older plans the kit recognises by their title ("Rückmeldung 9: …", "Feedback 1 to 4").
- **One call per shell command.** `AGENTS.md` and `/feedback` say: tools from the kit folder with paths from there, no `cd` followed by reading, no `$(…)`, no `$?`. Claude Code always asks about such commands, and in `claude -p` nobody answers.

## 0.97.0 (2026-12-02)

Contract: up to 15

- **Legal texts in version 6 (K33).** Building blocks W1 and W2 carry the new wording and `endkundenbedingungen.md` holds them word for word. The service description (section 9) says that after the subscription ends all data can be exported in an open, machine-readable format, without promising a format the platform has not proven. `BUY_URL` points to https://www.arasul.de/preis.

## 0.96.0 (2026-12-02)

Contract: up to 15

- **"Fetch the report and implement it" runs to "implemented" without a question, under Claude Code and Codex (K29).** Claude Code ignores `defaultMode: bypassPermissions` from a project's settings since 2.1.257, so `claude -p` started in mode `default` and refused writing under `apps/`. `.claude/settings.json` no longer sets the mode and allows instead what the work needs: `Edit(./apps/**)` (it covers writing new files too), `Read(./apps/**)`, `node --test` and `node --check`. Writing into the kit itself still asks, under `claude -p` it is refused, and the guard stays in front of every shell call. `.codex/config.toml` sets `sandbox_mode = "workspace-write"`, because `codex exec` otherwise starts read-only; it sets no model.
- **A release given up front (`/feedback`).** If the request itself already says to implement, that is the release: the agent accepts what is clear from the text, implements it in the test version, sets `umgesetzt` and asks nothing in between. What is unclear stays `neu`, nothing is rejected without the human's reason.
- **`app.mjs --check` stops at a version that already runs live**, with the sentence "raise the version" and the next number, instead of "nothing stops". `--deploy` stops there before the upload.
- **Deploying shows a 409 in plain words and survives a network drop.** A refusal gives the device's sentence and, for 409, the way out (raise the version). A broken connection (`EPIPE`, `ECONNRESET`) is retried once by itself; if that breaks too, the kit says "Network to the device interrupted, try again", or that the version runs live already if that was the cause.

## 0.95.0 (2026-12-02)

Contract: up to 15

- **The kit and the root's command line hold on real Windows (K26).** The guard of a root (`boundary.mjs`) now also stops `rm`, `cp` and redirections into a closed place under Windows: paths with drive letter, backslash or `/c/`, any case, and commands through `cmd` and PowerShell. The bridge `arasul.mjs` leaves the identity folder to the user alone (`icacls`, without SYSTEM and Administrators) and plans its sync as a scheduled task. `import()` goes through file URLs, npm through `npm-cli.js`, deletions retry on a busy file, and the self-test runs on Windows with every check green or skipped for a stated reason. A workflow that only starts by hand (`windows-proof`) proves this on `windows-latest`.

## 0.94.0 (2026-11-29)

Contract: up to 15

- **The procedures carry no name of the owner either (K17).** The example sentence in `init.md` and `init.de.md` ("... wants to be kept brief") uses the stand-in `<first name>`. The name check of the self-test now also covers `.ara/knowledge`; the legal notice, the licence and `endkundenbedingungen.md` stay out as required places.

## 0.93.0 (2026-11-29)

Contract: up to 15

- **The public kit carries no name of its owner and no internal trace any more (K17).** In `.ara/tools` the owner's name, the maker's GitHub account, a key called like the owner and the LAN address of the maker's device are replaced by neutral stand-ins (`partner`, `example-org/product`, `192.0.2.x`). The name check of the self-test now covers the code in `tools/` as well as the templates, and finds nothing outside the legal notice and the licence.
- **The README starts with three numbered steps** (clone, start `claude` or `codex` in the folder and confirm trust, `/init`), the details follow. Dated measurements are gone from it.
- **Both change lists carry the same entries.** The German one lacked 0.64.3, now added; the self-test fails when the two lists differ. Typos in 0.92.0 fixed.
- **The output of `--new` has no stray bracket any more** when the design system copy comes from the scaffold: the hint to fetch the artifact now stands after the closing bracket.

## 0.92.0 (2026-11-29)

Contract: up to 15

- **A fresh clone says by itself when the agent does not trust the folder.** Claude Code ignores the allowed commands of an unconfirmed folder, and `claude -p` shows no dialog, so a run stood still at the first kit command. `node .ara/tools/trust.mjs` now reads where Claude Code and Codex keep their confirmation (read only, it writes no file of the agents) and names the one handgrip: start `claude` (or `codex`) once in the folder and answer the trust question with yes. `check-environment.mjs` and `/init` report it, and a start hook in `.claude/settings.json` puts it into the agent's context at the start of every Claude Code session, also under `claude -p`. Procedure and reasons: `.ara/knowledge/trust.md`.
- **The permission for the kit's tools matched nothing.** `Bash(node .ara/tools/:*)` means `node .ara/tools/ *` with a space after `tools/`, so no kit tool was ever allowed. It is now `Bash(node .ara/tools/*)`; the self-test fails if it goes back.
- **Proven with a fresh clone on the Mac**: unconfirmed, `claude -p` refused the kit command and the hook named the handgrip; after the handgrip, `remote.mjs --device orin --command hostname` returned the Orin's answer. Codex 0.160.0 in the unconfirmed clone: `ssh` failed with "Operation not permitted", as `.ara/knowledge/codex.md` says. No probe account, no message and no key were created on the Orin.

## 0.91.0 (2026-11-29)

Contract: up to 15

- **A refused approval run names its reason.** When the device refuses the start of a run with 400, the scaffold's form shows the device's own sentence (for example "no active account the app is shared with" or "the circle is empty") and says what to do, instead of "The device refused the request". Other errors keep their sentences.
- **The kit says beforehand that two accounts need access.** A freshly rolled-out app is shared with nobody, and whoever submits never decides, so a run with approval needs at least two accounts with access. `--check` and `--deploy` hint at it when a flow asks for approvals and fewer than two accounts have access (counted with a session as administrator where the device describes the way, otherwise the hint stands without a number). They never stop. Share with `--share <account>`; the steps stand in `.ara/knowledge/approval-accounts.md`.
- **Proven on the device**: a fresh app from the scaffold was rolled out on the Orin and `--deploy` showed the hint. Shared with one probe account, the first case showed the device's sentence "the circle is empty" with the advice; `--check` named "Only probe-j36-a has access". Shared with two probe accounts, the hint was gone and the run started ("waits for everybody with access"). The probe app and the probe's kit key were removed afterwards. A start by an account without access never reaches the form: the device's login stops it earlier, with its own sentence. The sentence "no active account the app is shared with" is therefore proven in the self-test only.

## 0.90.0 (2026-11-29)

Contract: up to 15

- **The kit knows contract 15: every app names its department.** `app.json` gets the optional field `abteilung` (a short name, at most 40 characters), and the store of the device lists the app under it; without it the app stands under "Weitere". `--new --abteilung <name>` writes it, `--app <app> --abteilung <name>` sets it on an existing app, and `/app` asks for it (Einkauf, Produktion, Vertrieb, Verwaltung or a free answer).
- **`--check` hints at a missing department and does not stop.** It stops only for a value the device would refuse (empty, too long, control characters) and for the field on a device before contract 15. How to catch up an existing app: `.ara/knowledge/abteilung.md`.
- **Proven on the device**: a fresh app from the scaffold with `--abteilung Einkauf` was rolled out on the Orin (contract 15) and stood in the store under "Einkauf"; the probe app was removed afterwards.

## 0.89.0 (2026-11-27)

Contract: up to 14

- **The kit and the scaffold stand on library 6.** The mirror under `frontend/src/marken/` is version 6.0.0 (warm ground, white cards, the blue of the brand, a capsule as the main button, the line icon set, glass bar, dock, popup, sheet, board and swipe row), and a new app loads it from `/marken/6/`. The scaffold uses the new blocks: the main action of a page is a `Hauptkapsel`, the details of an entry stand in a `Karte` with a title. The contract number stays 14: the device only serves `/marken/6/` and refuses an app on 5 when it is rolled out.
- **An app on library 5 is turned away with the way to pull it up.** `--check`, `--build` and the proof of the flow (`bibliothek-alt`) name the old major number, say that the device serves only 6, and point at `node .ara/tools/marken.mjs --sync` and the steps in `.ara/knowledge/design-system-upgrade.md`. Nothing is rewritten silently: what an app built itself stays as it is.
- **Proven at the device**: a fresh app from the scaffold was accepted into test on the Orin and loads without a console error, light and dark, at 390 and 1440 pixels.

## 0.88.0 (2026-11-23)

Contract: up to 14

- **Every new app can be found from the device's search bar.** The scaffold answers `GET suche?q=<text>&limit=<n>` with `{ data: [{ titel, unterzeile, art, pfad }] }`: at most ten hits, none under two characters, `pfad` below the app's address (`/?nr=17`). The route stands as an entry in the field `agent` of `app.json`, with `q` and `limit`; no new manifest field, no new contract version. `node arasul.mjs call <app> suche q=<word>` works from the root of a house.
- **Nobody finds what they may not see.** Every source of the search builds its store like the route of its list, with the person from the device's headers. The patterns follow when wired in: clients searches in the view of the person asking, documents and receipts add the documents, receipts also in the view of the clients.
- **A probe proves it**: `backend/probe/fremde-suche.mjs` in the clients pattern, with the same three sessions as `fremde-akte.mjs`. A finds their own case and receipt, B finds them under no word, nobody finds anything without a login; the self-test runs it and shows it turning red when A and B see the same file.
- **`--check` gives a hint, never a stop**, when an app has lists but no search route, or names the route without `q`; in the short report, with `--verbose` and in `--json` (`search`). Existing apps stay valid. How an existing app catches up, step by step: `.ara/knowledge/search.md`.

## 0.87.1 (2026-11-23)

Contract: up to 14

- **`/feedback` says what is true after a state is set.** The staff member who reported sees the state in the Werkstatt under their own reports; the command no longer claims they learn nothing.
- **Times and marks read plainly.** The time of an item shows with its time zone (`2026-11-22 23:45 (GMT+1)`) instead of bare UTC; the marked spot is given in whole percent instead of sixteen decimals.
- **Without `--titel` a new app gets a readable name** (`probe-cockpit-1120` becomes "Probe Cockpit 1120") in its flow, page and description, not the bare id. The comment in the scaffold's style sheet says Werkstatt, not "developer cockpit".

## 0.87.0 (2026-11-21)

Contract: up to 14

- **`/app` asks for the symbol of the app and offers three that fit.** `node .ara/tools/app.mjs --symbole "<title and description>"` names three pictures from Lucide, the closest first, each with its page on lucide.dev; the interview question offers them as options with a free answer. The choice goes into the new app with `--new --symbol <name>` or into an existing one with `--app <app> --symbol <name>`, both write `app.json`.
- **Without a symbol the kit does not build.** `--build` stops as long as `app.json` carries no symbol from the icon set, and offers the three suggestions. The proof in the package names the symbol (`symbol`), and the check refuses a missing or different one with the code `symbol`; the sheet `.ara/knowledge/nachweis.md` describes it for the check on the device.
- **The scaffold follows the device's new look.** Its copy of the library stands at 5.9.3, the device's version. Every page begins with the page header and its toolbar (`Kopf` with `werkzeuge`, `Werkzeug`), the sidebar button stands in the header through `KopfVorne` instead of a line of its own, and the page margins are the device's. Tables and forms use the library's compact blocks. The patterns documents, extract, clients and receipts follow.
- **Icons come through the icon block.** Scaffold and patterns take Lucide only from `@marken/symbole` and draw with `Icon`; at the device the build loads `/marken/5/symbole.js` for it. The standard reports an import from `lucide-react` as a finding as soon as the app's copy of the library carries `symbole.ts`, and `--build` stops then.
- **A scaffold app passes the device's check again.** At a roll-out the kit fills the device's arrangement (`backend/arasul.json`), after the build and so after the proof was stamped; a device that checks the app standard therefore refused every scaffold app with `paket-geaendert` (on the Orin on 21.11.2026). Now the kit renews the package's checksum and seal afterwards, only when the proof held before.
- **The self-test checks it**: header with tools on every page of scaffold and patterns, no free icons, `symbole.js` from the device, three suggestions, the stop without a symbol and the symbol in the proof.

## 0.86.1 (2026-11-20)

Contract: up to 14

- **`device.mjs --deploy-key` over SSH no longer creates a second kit key while the stored one still works.** Before it creates anything, the tool asks the device whether the key under `api_key_ref` is still valid; if so, it stays and nothing is created. Only a revoked or missing key is replaced. The self-test proves both cases.

## 0.86.0 (2026-11-20)

Contract: up to 14

- **A new command, `/feedback`, brings what staff reported on an app into the session.** Staff report through the icon above every app on the device; the command fetches the open items of one app (`node .ara/tools/feedback.mjs --device <device> --app <app>`), groups items that mean the same, sorts bugs before wishes and what several reported before single ones, and proposes an order. Per topic the human decides: implement, reject with a reason, or later. What is released goes only into the test version, through plan, build with tests and rollout, as with `/app`; the command never switches live. Procedure: `.ara/knowledge/feedback.md`. The same in Claude Code and Codex (`$feedback`).
- **The state of an item is set on the device along the way.** `--set <numbers> --to angenommen|abgelehnt|umgesetzt`: rejected only with a reason, implemented only after this kit rolled the app into staging later than the item was accepted. Every state set stands with its time in the device file, without names or texts of staff.
- **Feedback is read with a key of its own.** `feedback.mjs --key` creates it over SSH with the device's script, or with `--via https` over an administrator account; its scope comes from the device's contract (section `rueckmeldungen`), and it lands in the secret store under `feedback_key_ref`. The deploy key reads no feedback.
- **Screenshots only where the administrator allowed them per app.** If the switch is off, the command works with text, page and app, says so once and asks the device for no image. If it is on, `--image <nr>` saves the image under `apps/<app>/.rueckmeldungen/`, which goes into no package.
- **The device's key script comes from its newest version.** With two platform folders side by side the kit took the first one found; on the Orin that was 0.8.16, whose script does not know the feedback scope.

## 0.85.0 (2026-11-20)

Contract: up to 14

- **Every app carries a proof of the flow that built it.** `--build` runs the app's tests and writes `nachweis.json` into the package: version of the library, version of the kit, the steps interview, build and test, whether the tests ran green, and checksums of the source and of the package. A new plan (`--plan-aktiv`) starts a new run, `--deploy` into staging adds the fourth step in the app's file. The format, where it lies, an example and every case in which it is missing or no longer holds stand in `.ara/knowledge/nachweis.md`, written so that the device's check (card J45) can be built against it.
- **A hand-changed app loses its proof, a copied one does not get one.** `--nachweis` says whether it holds, `--nachweis <folder>` judges a package as the device would, `--json` gives the codes. A package from `apps/` without a valid proof is not deployed, and `--test` runs the tests alone. The scaffold brings six tests (`backend/test/`, `npm test`). The self-test shows that a scaffold app carries the proof and loses it with one changed file, a changed package, a copied file and a red test.
- **The kit speaks to the person who builds in their own firm.** The introduction in `AGENTS.md`, the persona and the question of the interview no longer address a partner with customers first; the partner path rests, `/customer` and the papers under `.ara/vorlagen` stay as they are.

## 0.84.0 (2026-10-15)

Contract: up to 14

- **A new command, `/process`, asks how the work runs before an app comes of it.** It interviews along the last real case: who does what, when, with which paper, where somebody says yes or no, what goes wrong, who sees what. The result is a process sheet, `customers/<customer>/processes/<id>.md`, or `business/processes/<id>.md` in a company. `node .ara/tools/process.mjs` creates it from a scaffold (`--new`), says what is missing and where (`--check`), lists the sheets (`--list`) and shows what an app takes from it (`--derive`). The sheet exists in English and German.
- **`/app` builds from the sheet and does not ask again what stands in it.** `node .ara/tools/app.mjs --app <name> --new --prozess <id>` takes title, description, approval stages, the fields the device reads, which of them may be corrected, the kind of the flow and the trigger from the sheet, and writes the plan prefilled, with a draft of the flow and every open point and exception as an assumption. A sheet with gaps stops it and names them. The self-test checks the sheet, the derivation and the prefilled plan in both languages.

## 0.83.0 (2026-10-14)

Contract: up to 14

- **A payment can be noted as received.** `node .ara/tools/invoice.mjs --paid <number> --on <date>` sets a printed invoice to `bezahlt` in the number range. It works only on a number that stands as `gestellt`, and the kit looks at no bank account. Until now the range knew no state for money.
- **The purchase path is written down as evidence.** `.ara/knowledge/purchase-path.md` lists every step from the customer file to the payment with its command, what the trial customer PROBE-KW14 showed, and what stays open. The self-test plays the path without a network: file, calculation, offer and invoice as PDF, payment, and a licence whose signature a stand-in device checks itself.

## 0.82.0 (2026-10-14)

Contract: up to 14

- **The main button in the scaffold shows the device's gradient in the dark theme too.** The scaffold's copy of the library is now version 5.6.1 (it was 5.5.1), where the main button carries `--gradient-primary` itself, and `stil.css` no longer recolors it. A new app shows the same main button as the device's start page, light and dark. The self-test checks that `stil.css` leaves the button alone.

## 0.81.0 (2026-10-07)

Contract: up to 14

- **The app scaffold carries the shared sidebar.** The scaffold's copy of the library is now version 5.5.1 (it was 5.4.0), and `rahmen/seitenleiste.tsx` hands the app name over as `titel` instead of `marke`, so a new app shows the same sidebar as the device itself: title on top, groups, rows of 32 px. Apps with their own build (such as `belege` and `abschluss`) show it once they are built anew on this scaffold. The self-test has a case for `titel` and for the version of the copy.

## 0.80.0 (2026-10-07)

Contract: up to 14

- **Every app has a symbol.** `app.mjs --new` writes `symbol` into `app.json`: the one from `--symbol`, otherwise one chosen from the words of the app, and it says which. Only names of the Lucide icon set count (`file-text`, `receipt`); a short mark such as `BE` is no longer accepted, because the sidebar then shows letters instead of a picture. `--check` and `--deploy` stop an app whose `symbol` is missing or not in the set and suggest a name. The list of names is `.ara/tools/lib/symbole.mjs`. `app.md` names the question.

## 0.79.0 (2026-10-07)

Contract: up to 14

- **`app.mjs --logs` shows the last lines of an app's container, without SSH.** With an empty page or a 502 in staging only the container's log says what is wrong. `--device <device> --app <id> --logs [--live] [--zeilen <n>]` reads the way and the names of its details from the device's contract (`endpunkte`), calls it with the kit key and prints the lines without control characters, with whether the container runs, its restarts and its last exit code. `--live` here means the live slot and switches nothing. The device blacks out every environment value, the tool prints what the device sends. A contract without the way is said so. After a failed `--deploy` or `--live` the tool names `--logs` as the next step; `deploy.md` and `diagnostics.md` name it as the first step for an app that does not answer.

## 0.78.0 (2026-10-07)

Contract: up to 14

- **`app.mjs --add-pattern` wires a pattern into an app.** Up to now that was work by hand after the heads of the files, around 150 lines in `server.mjs`, the biggest loss of time in the stranger test of 06.10.2026. The tool copies files and migrations (each pattern keeps its ten; a taken number moves to the next free ten, an old name stays), sets the lines in `server.mjs`, the pages, the sidebar and the details of an item, names a missing prerequisite with the full call, and a second run changes nothing. What it does stands in a `wiring.json` beside each pattern; an anchor changed by hand becomes a step by hand, named.
- **Pattern 8 without pattern 6.** From contract 14 the device reads the receipt in the flow; migration `040` now only touches documents, the reading with its client comes as `041` only together with pattern 6. The sheet says which of the two ways when. **One flow shows PDF and photo**: the original is `vorgaenge/<id>/beleg.<ending>`, and the flow argument `endung` comes from the receipt. A receipt is PDF, PNG or JPEG, another format gets 415. A list of receipts shows client (wrapped, never cut) and amount.
- **Pattern 10, the log of an item.** Who did what when, only appended: created, submitted, approved or refused, completed with what a person changed. The scaffold's core and completion report every event to `melden` in `server.mjs`; the log listens. With pattern 7 it follows the client's view.
- **`fremde-akte.mjs` checks documents, originals and the log too**, and says which ways are not wired instead of counting a 404 as passed.
- **`--check` and `--deploy` report short**: result, findings, next step, at most 30 lines, the result first and last. The whole report with the rules of the contract: `--verbose`.
- **`device.mjs` creates a file without an SSH name.** Without `--user` it goes over HTTPS: address and certificate measured, the contract read with a kit key, `ssh: none`; the kit key then goes over HTTPS by itself.
- **The check of address leaves prompts to the model alone**: in a flow only the lines a person reads, in the backend no string after `prompt`, `system` or `auftrag`.
- **Pattern 7 delivers the scaffold's sheet `original.png` in its view**; up to now the route answered 404 and a flow with clients stopped with "original missing".
- **Checked on the Orin on 07.10.2026** with test accounts: a file over HTTPS only, the kit key, the receipt app from scaffold and `--add-pattern documents,clients,receipts,history`, `--check` in 8 lines (190 with `--verbose`); a PDF read in 36 s and a photo in 10 s, both right, the amount corrected and in the log, the submitter's own approval 403, HEIC 415, the test "foreign file" 18 of 18; removed afterwards.

## 0.77.0 (2026-10-06)

Contract: up to 14

- **A new app gets a README that describes the app.** `--new` writes name, purpose, who may do what and how to try it out; the long description of the scaffold moved to `aufbau.md` beside it. When a plan becomes active (`--plan-aktiv`) its section "What for" stands as the purpose in the README, if it was filled in.
- **The test "somebody else's file answers 404" explains the way without a browser first:** `device.mjs --admin-login --token` (or `adminSession`) with the passwords from the kit's store, the credential as `authorization: Bearer` in a protected file; cookies out of a browser are the fallback. Pattern 7 says the same.
- **`secrets.mjs --set` keeps a password out of the .env** unless somebody expressly says so: where the store is the .env, a name like a password or one given with `--password-ref` is refused with the advice of the keychain, and takes `--confirm-env` only after the human said yes.
- **`app.md` says what holds when the human wants no questions:** the three rounds give way, every open point becomes an assumption in the plan, a price, a product value and a legal fact stay open.

## 0.76.0 (2026-10-06)

Contract: up to 14

- **The kit understands contract 14.** The device's model now reads the original of a recognising step (PNG, JPEG, the first pages of a PDF; the limit stands in the contract), a flow with `ergebnis_bestaetigen` has exactly one check, the approval of the reading, always with the fields, and a run carries a short `titel`. Without this a kit stopped after the device's next update.
- **`--new --felder` writes no step `entscheiden` when the reading is the check** (kind `ergebnis_bestaetigen`): the flow had two approvals, now one. A further stage keeps its step, `autonom` alone keeps it too. The body of the flow no longer speaks of a decision step that is not there.
- **The scaffold hands a title with the start.** `flowStarten` sends `titel` (a reference, "Vorgang 7 von anna", never the title or text of the item, cut to 120 characters) when the device's contract names it in the start; `arasul.json` carries `freigaben.titel`.
- **`app.md` and pattern 8 explain the original:** PNG, JPEG or PDF, the limit from the contract, what a missing original does (the run stops with a named reason), that the details of the item no longer belong into `auftrag`, and the title of the run.
- **The scaffold's default original is a PNG, and `--check` names an `.svg`.** The sheet the backend draws from the text of an item (`kern/blatt.mjs`, route `original.png`) is now a PNG made with a built-in dot font and no dependency, because the image model reads PNG, JPEG and PDF and no SVG; `ORIGINAL_STANDARD` points to it. An original path ending in `.svg` is refused by `--new --original` and named by `--check`.

## 0.75.0 (2026-10-06)

Contract: up to 13

- **The kit key without SSH.** A stranger testing the kit on 06.10.2026 had an administrator account but no SSH, and `--deploy-key` only went over SSH; he created the key by hand over a route of the API reference, twice wrongly. `--deploy-key`, `--keys` and `--revoke-key` now go over HTTPS with the session of an administrator when the file says SSH does not answer, when `--password-ref` is given, or with `--via https`. The plain text goes from the device's answer straight into the store, the file gets `api_key_ref`, `tls`, `arasul` and `contract`, a stored key that still works stays, and a key that cannot be stored is revoked at once. `device.md` describes this way first.
- **No tool shows a session.** `--admin-login` no longer prints the credential, `--json` no longer carries it, and `--token` hands it to the kit's own tools only, over a channel of their own (descriptor 3), never onto a screen. A manual step goes as `--admin-call "<VERB> <route>"`, whose answer comes back with every value that can carry a secret masked. The help shows `--admin-login`, `--admin-call`, `--deploy-key`, `--password-ref` and `--login-user` together. `browser.md` says: log in in the page, never set a cookie through a browser call.
- **Patterns compose without colliding migrations.** The scaffold holds 001 to 009, every pattern a ten of its own (documents 010, extract 020, clients 030 and 031, receipts 040), the app's own begin at 100. Up to 0.74.0 scaffold and documents both carried a 002. The self-test checks every number and the order of the prerequisites. An app that already carries the old names keeps them.
- **Pattern 7: the management may see every client, and a person can be assigned before the first visit.** One switch in the lines of the sheet, `alleSehen`, lets the management see every client without being assigned; the stores of patterns 7 and 8 take a view (`{ benutzer, alle }`). Assigning a name the app has never seen notes it in advance; the management page shows it as "never opened" until the person comes. With exactly one client it is chosen in the form.
- **The test "foreign file" names its three sessions.** It needs a management account and two employees without that role; head and sheet said two. The sessions now come from a file (`--sitzungen`), not from the call, and the test shows none of them, also not when it stops.
- **The account comes from a list with names.** The scaffold has `kern/feldlisten.mjs` and a route of the backend that hands its lists to the page; pattern 9 fills `konto` from its chart of accounts. The page "Freigaben" shows the name of the suggestion at the field, refuses an account outside the list and asks back once when somebody changes it ("4930 Bürobedarf statt 4910 Porto?").
- **`update.mjs` stops over local work.** If the kit lies in git and a file the update would replace is changed and not committed, it lists those files and changes nothing; `--overwrite-local` deploys anyway.
- **A reconstruction in the self-test.** "A stranger builds the receipt intake" composes scaffold and patterns 2, 6, 7, 8 and 9 only along the sheets and runs migrations, the management that sees all, assignment before the first visit, the approval for the clerk, the list of accounts and the test "foreign file" with three sessions.
- **`app.md` says what holds at contract 13 for a reading:** with `--felder` the flow has two approvals, and the model reads what `lesen` hands it as `auftrag`, not the original on the left. The interview asks whether the management sees every client.

## 0.74.0 (2026-10-06)

Contract: up to 13

- **"Build an app" leads into `/app`.** A command never loads by itself, a skill does, and on "build an app for receipts with approval" only the skill `extensions` fitted, which led past the interview, the patterns and the scaffold. The new skill `build-app` takes such a request and sends it into the command's source in the profile's language; `extensions` sends an app there too. The self-test follows the chain from the sentence to `app.md`.
- **Approvals as the device holds them since 4 October.** Who submitted never decides, without any rule of the app; the switch `VIER_AUGEN` in the scaffold is gone, `regel` only names the deciders. The administrator sets a default person per app and stage, and only the person a request lies with decides. The scaffold's page "Freigaben" shows below what lies with others and takes it over. `app.md` asks for the default person per stage.
- **Schedule and event act on the device.** The kit no longer says they may not act yet and no longer advises a schedule on a second computer: a schedule starts the flow in the live slot, an event the app reports.
- **Going live explains the fallback.** If the new version does not come up, the device puts version and data from before back (`LIVE_ZURUECKGESCHALTET`); `--live` now says so and names the next step, `deploy.md` says why a failed change of structure must end the process. A refusal of the device shows its help sentence and the **end** of the build or container output, where the reason stands, instead of its start. `deploy.md` says how to read the app's container on the device.
- **Load.** `--contract` prints the section `last` (waiting times, full queue), the arrangement takes the number of requests at a time from it, and the scaffold's backend waits and tries again twice on a full queue (503) before a human reads "busy".
- **`AGENTS.md` shorter and aware of the branch.** From 250 to about 175 lines: the tools table names those for building an app, what only a partner needs stands in a section "Partner only" that a company skips. Every path `x.md` under `.ara/` means `x.de.md` with `language: de`; the skills name the German sheet too. Under Codex the note on trusting the folder stands in it. The persona describes somebody who builds apps, not only an installer.
- **Smaller points.** `/app` no longer points to `.claude/CLAUDE.md` for the security levels, `platform-services.md` names the fetch route of a reading and says only the contract lists all routes, `security.md` explains why Claude Code starts without asking. The self-test compares the code identifiers of every language pair, a correction in one language only turns it red.

## 0.73.1 (2026-10-05)

Contract: up to 13

- **`--check` stops a flow file name the device refuses.** The device takes the file name as the name of the flow and refuses one like `beleg_pruefen.md` with a 400, which `--check` did not say beforehand. Now it names the file, says how it is called correctly (`beleg-pruefen.md`, umlauts and spaces turned too) and that a `name:` in the header goes along. The form comes from the contract of the device, `flow_frontmatter.schema.properties.name.pattern`, and not from the kit. A device that names none gets no finding. `--new` writes only `freigabe.md`, the self-test holds its name against the same form. Tried on a real device with a throwaway app: `--check` stopped `beleg_pruefen.md`, and without the check the device refused the package with 400.

## 0.73.0 (2026-10-05)

Contract: up to 13

- **A valid flow with `routen` is no longer stopped.** `--check` read `routen` only as lines and `werkzeuge` only in brackets. A flow with `routen: [{ methode: GET, pfad: <pfad> }]`, with entries `- { … }` under `routen`, or with the tool as a line under `werkzeuge` was stopped, although the device takes it. Both ways of writing are read now, as with `abschluss`. Tried on a real device with a throwaway app: both ways were deployed and registered.
- **A path under `routen` with a loose brace is stopped.** `/a/{}`, `/a/{` or `/a/x}{y` passed, now only a whole `{name}` stands for a segment. The check of the path is one function for `abschluss` and `routen`.
- **Name of the secret and form of the key come from the contract.** The scaffold read `ARASUL_ABSCHLUSS_TOKEN` and `arasul-lauf-` from its own source. At deploy the kit now writes the name from the contract (`umgebung.abschluss_token`) and the form of the `Idempotency-Key` from its rule into `backend/arasul.json` (`abschluss.kennung`), and the route of the closing reads both there. Without them it accepts nothing (503), as without a secret.
- **The design library is measured at the address the contract names.** `--check` looked for a fixed address in the built interface; it now takes `marken.adresse` of the device's contract. The hint on an aged copy names an example number only from the device or the copy, and no kit version.
- **The hint on `zeigt_freigaben` also recognises a built package** that only imports the pattern `Freigabe`.
- **The scaffold README and `/app` say where an approval is decided**: on the app's page "Freigaben" or in Arasul. They contradicted each other. The README no longer counts the parts of the library, says how the scaffold is built, and the command `/app` points to it.
- **`/app` loads less.** The scaffold's description and the closing moved into its README, building into `.ara/knowledge/deploy.md`, the rules of asking stand once in `AGENTS.md`. The load of `/app` for a professional app is about 600 tokens smaller in English and German, within the same limit.
- **The self-test waits for the checks of contracts 7 to 13.** They ran asynchronously without being awaited, so they always stood as passed. Now a failing check of them turns the self-test red.
- **Tidied inside.** One table of which contract brings which field, one check of a folder from the manifest, one walk through a folder, one recognition of the major number.

## 0.72.0 (2026-10-04)

Contract: up to 13

- **The kit understands contract 13.** A device with contract 13 no longer stops it. What it adds is read from the device's contract and not from memory: an app reports an event to the device (`POST /api/v1/external/ereignisse/<name>` with the key of the app), and the device starts every flow of that app that listens to the name under `ausloeser`. And a flow can call routes of an app: it names them in its header under `routen` (method, path, optional `app` and `zweck`, at most 20) and calls them with the tool `route_aufrufen`.
- **`--check` holds `routen`.** It stops `routen` without the tool and the tool without `routen`, a method or a path that is not valid, an entry that stands twice, more than 20 entries, a route of the own app without a `backend`, and both on a device before contract 13, because the device would refuse the flow. Who may be called and what the device checks on the call, its contract says, not the kit.
- **Explained in the scaffold README.** The way to the event is written into `backend/arasul.json` from the device's contract (`wege.ereignis_melden`). How an app reports an event and how a flow calls a route stands in `.ara/templates/app/README.md`, so that the knowledge file of `/app` stays within its limit.
- **Tried on a real device with a throwaway app.** The app reports an event with its key, the event starts a flow without a model (the run carries the trigger `ereignis` and the name), and removing the app ends the waiting run as cancelled.

## 0.71.0 (2026-10-04)

Contract: up to 12

- **The kit understands contract 12.** A device with contract 12 no longer stops it. What it adds is read from the device's contract and not from memory: an app can say in its manifest that it shows its approvals itself (`zeigt_freigaben`, optional, a boolean). The manifest is strict on the device, so the field is only valid from contract 12. With the field a click in "For you" opens the app with `?freigabe=<number>` in the address; without it, or with `false`, the device opens the approval in Arasul itself.
- **A new app writes the field and opens the approval.** `--new` writes `zeigt_freigaben: true` only if the scaffold has a page for approvals, and it has. The app opens at `?freigabe=<number>`, leads to the page and shows exactly that approval, also after reloading. A number that does not exist (any more) shows the list with a short note.
- **`--check` holds the field.** An app with its own approval page and without the field gets a hint, no stop: without it the device opens the approval in Arasul and not in the app. The field on a device before contract 12 stops, because the device would refuse the package.
- **Tried on a real device with a throwaway app.** An approval comes into being without a model, a person clicks it in "For you" and lands in the app at exactly that process.

## 0.70.0 (2026-10-04)

Contract: up to 11

- **The kit understands contract 11.** A device with contract 11 no longer stops it. What it adds is read from the device's contract and not from memory: a flow can hand its result to a route of the app itself (`abschluss: { route }`). After the last stage the device calls it with the result, the fields as they apply with a person's corrections and the run number, with the header `Authorization: Bearer <ARASUL_ABSCHLUSS_TOKEN>` and `Idempotency-Key`; only a 2xx answer makes the run finished.
- **A new app writes the closing and brings the route.** For a flow that delivers a result (`--felder`, or the kind `ergebnis_bestaetigen`) `--new` writes `abschluss: { route: "/abschluss/freigabe" }` into the flow. The backend of the scaffold has the route: it checks the secret (wrong or missing: 401, nothing is created; the app knows none: 503), requires the `Idempotency-Key` to be the run number, keeps a result per run number exactly once in the new table `abschluesse` (a second call with the same key answers 2xx and creates nothing twice, also when two calls cross) and answers 2xx only after saving (a failing store: 500, the run stays on "not handed over"). A flow without a result is written as before.
- **`--check` holds the closing.** It stops a route in an app without a `backend`, a route that no file of the backend names (the device would get 404), a route the contract forbids (leading slash, only letters, digits and `. _ ~ - /`, no `//`, no `..`) and a device before contract 11, which refuses the flow. The umlaut warning leaves the new header keys alone.
- **`/app` explains it only when needed.** It asks nothing about it and says in one sentence where the result lands only when the human asks or a run stands on "not handed over".
- **Tried on a real device with a throwaway app.** A run is finished through the route, calling it twice more over the API leaves the result once in the table, with no model involved.

## 0.69.0 (2026-10-04)

Contract: up to 10

- **The kit understands contract 10.** A device with contract 10 no longer stops it. What it adds is read from the device's contract and not from memory: a role of a flow can declare which of its recognised fields a person may change (`ergebnis.aenderbar`), a step that reads names the original it shows (`original`), and a role may list the fields it is unsure about under `unsicher`.
- **A new app can show an approval with the building block of the device.** `--new` takes `--felder "Amount,Date"` (what the device reads out of a document, at most ten), `--aenderbar "Date"` (which of them a person may change in the approval, or `keine`) and `--original <path>` (the document shown on the left). It writes a role `leser` with the declaration and a step `lesen` that names the original into the flow `freigabe`. With two or more stages the first belongs to the reading, because the device itself puts a request there when it is unsure, with the fields; the other stages follow as steps. `/app` asks in plain words which details are read and which a person may correct, and never offers all of them out of habit.
- **The scaffold shows the approval with the pattern `Freigabe`, not with a copy.** A new page `Freigaben` (`seiten/freigaben.tsx`, `freigaben.ts`) shows what waits for the logged-in person: the original on the left and zoomable, the recognised fields on the right, what is unsure on top marked "prüfen" and without a percentage, a sentence on what has happened so far, earlier stages that unfold, and the list again after the decision. Confirming and rejecting go over the routes the device's administration uses, the device hands over only what the person may decide. The backend draws a sheet from the text of a submitted item (`kern/blatt.mjs`, route `original.svg`) so that a new app shows an original at once; an app with real documents delivers theirs. The copy of the library in the scaffold is now version 5.4.0, which carries the pattern.
- **`--check` holds the declaration.** It names a changeable field the role does not read, an original at a step that reads nothing, a role a step names that the header does not declare, a path of the original the contract forbids (leading slash, `..`, scheme, `%`, `?`, `#`) or that has no ending the display can read (it tells an image from a PDF by the end of the path: `.png`, `.jpg`, `.svg`, `.pdf`), and a device before contract 10, which refuses the whole flow. The umlaut warning leaves the new header keys alone.
- **Tried on a real device with a throwaway app.** An approval with an unsure field, a fixed model so that nothing depends on chance, a correction of the field and the confirmation, the sentence on the earlier stage with the unfolded change, original and fields side by side, zoom, light and dark theme.

## 0.68.1 (2026-10-03)

Contract: up to 9

- **The kit recognises the text of the change on a real device.** Since 0.66.2 it looked for `"aenderungstext"` in quotes in the contract, but the device names the field only in a sentence with backticks, at the deploy endpoint. So no text was sent. The check now reads the key under `paket.felder` or the sentence of the deploy endpoint (the POST that takes the package), word for word. A sentence at another endpoint does not count. The self-test has a contract that names the field only in backticks.
- **The scaffold's search field shows the start of its placeholder again.** The app's own utility classes come after the device's in the stylesheet, and their `px-3` beat the `pl-8` that leaves room for the magnifier. A rule in `stil.css` without a layer now keeps the room, in every state of the device.
- **The main button of the scaffold has full contrast in the dark theme.** The brand blue is a muted light blue there and looked switched off. The button now takes the text colour as its surface and the page surface as its writing, both tokens of the device. In the light theme the blue stays.

## 0.68.0 (2026-10-03)

Contract: up to 9

- **A new app loads the design library from the device.** `--new` writes only the major number into `marken` (`"5"`). The scaffold builds with `npm run build` so that blocks, React and the stylesheet come from the fixed address the device serves under (`/marken/<major>/`, named by the contract's section `marken`): the bundle shrinks to the app's own code and carries no copy, and a device update brings the new version without a rebuild. Without a device the scaffold falls back to the copy under `frontend/src/marken/`: `npm run dev` and `npm run build:kopie`, and an app whose manifest names three numbers builds that way too. The copy is never rolled out, only the result of the build goes into the package. `stil.css` now holds only the app's own rules, `kopie.css` and `geraet.css` are the two ways to the library.
- **`--check` and `--deploy` hold the new field against the device.** A major number the device does not serve (no section `marken` in its contract, or another major number in its directory), and a built interface that does not load from the device's address, stop. An app with a copy stays valid, and a copy that has aged is only a hint. The contract's section `marken` stands word for word in the report. `marken.mjs --sync` keeps the form the app has.
- **The sidebar of the scaffold** shows a symbol of its own per view, so that the collapsed bar says something.

## 0.67.0 (2026-10-03)

Contract: up to 9

- **The kit understands contract 9 and the field `marken` in both forms.** A device with contract 9 no longer stops it. `marken` with only the major number (`"5"`) means the app loads the design library from the device at runtime; three numbers (`"5.2.1"`) mean a copy. For the major number `--check` holds no copy in the app to a version; for three numbers the copy is held as before. Which major number a device serves its contract says, not the kit.

## 0.66.2 (2026-10-03)

Contract: up to 8

- **The kit asks the contract, not a version number, whether the device takes a text of the change.** `--deploy` demands and sends `--aenderungstext` when the device's contract names the field, no longer from contract 8 on. The knowledge says the same.
- **Tidy-up after a review.** No product numbers in the licence passage of `device.md` and `sales.md` (the device says its limits), no internal references (phases, findings, dates of single cases) in knowledge, comments and `AGENTS.md`, real umlauts and `t(en, de)` in the visible texts that still had substitute spellings (arrangement note of a deployed app, ZUGFeRD check messages, invoice states, the customer-app scaffold). The knowledge sheet on the service description now has an English file name, `service-description.md`. `AGENTS.md` fits the knowledge files again (the interview list of `app.md`, the three places, the guard in the tool table). Dead code and unused imports are gone. `readState`, `writeState`, `mirrorDir` and `adminSession` live once in `lib/kit.mjs`; `upgrade.mjs` now passes all five login switches to the administrator login, as `app.mjs` does. The header of `lib/patterns.mjs` says that only the booking-batch pattern is recognised by words.

## 0.66.1 (2026-10-03)

Contract: up to 8

- **The umlaut warning leaves built files alone.** `app.mjs --check` and `--deploy` no longer report `*.min.js` files or built bundles (a line over 1000 characters) in the frontend as a substitute spelling. Real substitute words in prose are still reported.
- **The self-test no longer depends on `devices/`.** The purchase-path case uses its own empty folders (`ARA_DEVICES`, next to `ARA_CUSTOMERS`) and stays green when a device file lies in the kit. Both findings have a case of their own in the self-test.

## 0.66.0 (2026-10-03)

Contract: up to 8

- **The kit understands contract 8 and writes its new fields.** `--new` takes `--symbol` (an icon name such as `file-text`, or one to three capitals), `--stufen` (named approval stages, at most five), `--arten` and `--ausloeser` (kinds and triggers of the flow) and writes them the way the device's contract describes: `symbol` into `app.json`, `arten`, `ausloeser` and `stufen` into the header of the flow, one approval step per stage with its `stufe`. `--check` stops at what no schema carries: `faehigkeiten` on a tool step, and a stage a step names that the header does not declare. `/app` asks in plain words for the picture of the app and the stages, and where a flow needs it for kinds and triggers. The kit writes the fields and does not promise that the device already acts on them: that is what its contract says.
- **A deploy needs a few sentences on what is new.** Against a device with contract 8 or more, `--deploy` stops without `--aenderungstext "<text>"` (1 to 1000 characters) and sends it as a form field next to the package, not inside `app.json`. A device before 8 gets nothing sent. The umlaut warning leaves the new header keys and stage names alone, they are identifiers.

## 0.65.3 (2026-10-02)

Contract: up to 7

- **`app.mjs` warns about substitute spellings in visible texts.** `--check` and `--deploy` hold `name`, `beschreibung`, the texts of flows and steps and the visible text of the frontend against a word pattern with exceptions: "Messgeraet fuer die Aenderung" is flagged, Queue, Michael, aktuell and neue are not. Comments, identifiers, paths and addresses stay out. It is a warning and does not stop the deploy. `AGENTS.md` now carries the rule that everything a human reads has real umlauts, and the self-test proves a case that flags and a case that does not.

## 0.65.2 (2026-10-02)

Contract: up to 7

- **The comparison before and after an update counts the flows of the apps (K28).** It used to read only `GET /api/flows`, which lists the platform's own flows and reported "Flows 0" on a device whose apps bring eight. `upgrade.mjs` now asks `GET /api/apps/:id/flows` for every app, before and after, and a flow that is missing afterwards turns the comparison red. The old line is now called "Platform flows". At the end of a run the kit key made for the occasion is revoked again when the device answers "No connection" (it is often not back yet): the kit asks again up to six times before it calls the key not revoked.

## 0.65.1 (2026-10-02)

Contract: up to 7

- **The self-test is green in the company branch too, as a handed-over customer repository has it (K25).** In a clone where `commands.mjs --apply --role company` has run (partner files such as `sales.md` are absent, marked skip-worktree), five checks went red: the skill count, the cut-in-the-clone check, the price check, the "what must be clear" lists and the section references into partner sheets. They now measure only what that branch has and say "skipped" for the rest, and the summary counts the skipped checks in its own line. The partner branch measures exactly as before.

## 0.65.0 (2026-10-02)

Contract: up to 7

- **`/maintain` rolls an update in through the interface of the device, no longer over SSH (K28).** `upgrade.mjs` asks the device to update itself (J39) and watches: the device fetches the package, checks the checksum, backs up first, builds while it keeps running and switches over. The plan names version on the device and newest, the measured duration with date and device, the way back as the device's contract words it, and the key. The run shows each step and the new lines of the device's log, waits while the device does not answer during the switch, ends with what the device reports (a run it rolled back is not clean), and compares accounts, licence, apps, flows, models and company folders before and after. A customer needs no SSH access for it.
- **The key.** `system:update` lies in no key by itself and not in the kit key. If the kit key carries it, the kit uses it; otherwise it creates a key for this one occasion with the administrator session, with that one scope, running out after three hours, and revokes it at the end, also after a failed run. Never shown, in no report.
- **`--back --yes`** asks the device to go back to the previous version (the program, not the data), and says so in one sentence if the device names none.
- **SSH is an explicit fallback:** `--ssh` brings back the old route unchanged (artifact fetched by the kit, `install.sh` at the device, restart of the computer).
- Measured at the Orin on 0.8.16, the newest release: plan, pre-check, the refusal "already current", and the key route (key for the occasion created, contract read, state and newest version read, the same version answered with 409, key revoked and refused afterwards with 401). The real run with the next release is still to be measured; the numbers for the duration come from the platform's own measurement of 02.10.2026 until then.

## 0.64.5 (2026-10-02)

Contract: up to 7

- **The test "somebody else's file answers 404" reaches a device with a self-signed certificate (K24).** Run in Codex against the Orin, the test could not accept the certificate, and the agent switched certificate checking off for the whole process to get through. The test now takes `--unsicher` ("unsafe") and then accepts that certificate for its own requests only; without it, it says in one sentence what is wrong instead of a stack trace. Measured at the Orin in Codex 0.160.0: the interview of `/app` with the answer file in three rounds of three questions, the pattern 7 app, ten of ten checks 404/403/401 as expected, and a takeover with `transfer.mjs`, `--prove` exit 0.

## 0.64.4 (2026-10-02)

Contract: up to 7

- **`sync --uninstall` revokes the credential of this computer at the device (K26).** The credential calls `DELETE /api/ausweise/<its own number>` with itself (the device takes that since J34, answers 204, and the same value is a 401 afterwards). The number is stored beside the credential at `login`. The output says in plain words that it is revoked and taken out of this computer, or why not: a credential pasted in has no known number, the device does not know the number, the device does not answer. Then the credential stays and the output names the front end of the device. This replaces the sentence that a credential may not revoke itself.

## 0.64.3 (2026-10-02)

Contract: up to 7

- **`status` never sends the credential to a certificate nobody has vouched for (K20).** When the certificate a device presents no longer fits the one held, `status` names the new certificate authority with both fingerprints as before, but no longer asks the device whether it still knows the credential. A bearer token goes only to a device whose certificate is held. The credential line says "not checked, log in again first", or that it ended when its own end date says so. The one `login` command stays. This replaces the one request to the session route that 0.64.2 described.

## 0.64.2 (2026-10-02)

Contract: up to 7

- **The root says when its credential is dead (K20).** When the certificate a device presents no longer fits the one held, `status` no longer stops at `SELF_SIGNED_CERT_IN_CHAIN`. It names two things apart: the certificate (a new certificate authority since a date, with both fingerprints) and the credential (whether the device still knows it, or that it ended), then the one `login` command for both and the reminder to compare the fingerprint with the device first. To ask the second, `status` sends the credential once, to the session route only, to the certificate the device presents now; a dead credential costs nothing. The company folder is not asked until the certificate fits again.
- **`root.mjs --adopt` ends with the open steps** login, `sync --keep-mine`, `sync --install` for as long as the bridge's `status` says never synced.

## 0.64.1 (2026-10-02)

Contract: up to 7

- **Small finds of the night (K24).** `call` on an app nobody assigned to this person now says so, and that the login is fine, instead of "credential refused (403)". `sync --uninstall` says that the credential of this computer stays valid and where to revoke it, because a credential may not revoke credentials. `app.mjs --patterns` suggests pattern 9 for every word with `kanzlei` in it, "Steuerkanzlei" too. For an app with `verbindungen` the plan line says that it reaches the outside only through the device's outgoing gate, that a program ignoring `HTTPS_PROXY` gets no connection and that the small Linux's `wget` ignores `NO_PROXY`.

## 0.64.0 (2026-10-02)

Contract: up to 7

- **The kit understands contract 7 (K24).** The devices that carry it no longer stop the kit. An app runs in a network of its own that has no way to the internet, and what it should reach outside it names in `verbindungen`, a list of site names. `--contract` prints the network of an app word for word from the device (`netz`), `--check` holds `verbindungen` against the schema of the device and says in one sentence which sites the app reaches, or that it reaches none. An entry that does not fit (capital letters, `https://`, port, path, star, number address) gets a sentence a person can act on, next to the device's own refusal. The kit knows no site by itself and sets none.
- **The knowledge says it plainly:** an app without an entry does not get onto the internet. `/app` tells the human so once, in the interview about what leaves the device. Whether the device already enforces the list is for its contract to say, not for the kit.
- **No more "unread fields" for the device.** `netz`, `protokoll`, `auslesen`, `warten` and `bilder` were read for some time but not listed as read, so a device of contract 7 was told the kit made nothing of them.

## 0.63.1 (2026-10-02)

Contract: up to 6

- **A second `transfer.mjs --accept` says the key already applies (K25).** It no longer stops at "already taken over": it logs in with this copy's key and says "your key already applies on this device: nothing to do, nothing was changed", or says that the note and the device disagree. The keys `--accept` makes carry a stamp: the login key's comment is `ara-kit <house> <name> <date>`, the kit key's name on the device is `Ara-Kit <house> <date>`.

## 0.63.0 (2026-10-02)

Contract: up to 6

- **The bridge of the root runs on Windows (K26).** `arasul.mjs login` asks for e-mail (or user name) and password, has the device issue the credential for this computer and keeps only that. On Windows the credential lies in `%APPDATA%\arasul`, with the access list cut down to the Windows user (`icacls`). `sync --install` hands the sync to the task scheduler instead of launchd (a task of the person logged in, a launcher without a window, the log written by node itself, Windows toasts for a conflict or an error), and the access for it lies in a file only that user can read, where a Mac has the keychain. Measured: a Mac acting as Windows in the selftest (stand-ins for `icacls`, `schtasks` and the notification) and `login`, `status`, `sync --plan`, `sync` against the Orin as `probe-admin` from a Mac. **Not measured on a Windows computer**, the steps are in the pull request. The vendor publishes no client package for Windows among its releases: the person installs the desktop app, `opencloudcmd.exe` is looked for in the usual places or named with `--client`.
- **The kit survives a clone on Windows.** `.gitattributes` (`eol=lf`) keeps line endings equal. A link git could not make (`.claude/skills/<name>`) is made again by `commands.mjs --apply` as a junction, or copied; `update.mjs` falls back the same way.

## 0.62.0 (2026-10-02)

Contract: up to 6

- **Pattern 9: a booking batch for the tax adviser.** `.ara/templates/app-patterns/datev/` holds the writer for the DATEV booking batch (header version 700, format version 13, Windows-1252), a sample list of SKR03 accounts with a check that holds a suggestion against it, a check script `backend/pruefen/stapel.mjs` that reads a finished file and names the line and field of every deviation, and two routes (a preview and the file, which is never handed out when it fails the check). Format and source stand in `backend/kern/extf-format.mjs`: the four pages of the DATEV Developer Portal with the date of retrieval, 02.10.2026, and the expression of the source for every field. A booking that does not fit (no amount, a date that does not exist, a date outside the financial year) stays out and is reported with its reason. The accounts are a sample the tax adviser has to read through, and the tax key field is written as the chart of accounts knows it while the source's expression asks for four digits: both are named as open in the sheet, and a sample file to the tax adviser's import remains the proof before going live.
- **`/app` offers it.** `node .ara/tools/app.mjs --patterns "<description>"` names pattern 9 with its limit when a description speaks of an office, a tax adviser or bookkeeping, and names nothing otherwise.
- **Checked on the Orin** with a probe app out of the scaffold: the file written on the device passed the check script, a foreign client answered 404, no login 401.

## 0.61.0 (2026-10-02)

Contract: up to 6

- **The kit can be handed over to the customer, and taken over with own keys.** `node .ara/tools/transfer.mjs --prepare --to "<name>"` (company branch) shows a plan and, with `--yes`, sets `versioned: business, devices, apps` in the profile and the matching exceptions in `.gitignore`, refuses while a file in those folders looks like it holds a secret (kit key, private key, token, password, a `.env`; the place and kind are named, never the value), and writes `business/handover.md`: the sheet for the new person in plain words, plus per device the fingerprint of the old login key and the start of the old kit key. Device files keep only the names of their secrets.
- **`/init` notices a handed-over kit.** `init.mjs --show` opens with a line when a device still waits for the new person's keys. `transfer.mjs --accept` then makes an own SSH key per device, puts its public half on the device, proves the login with it, lets the device issue an own kit key and stores it, and only then revokes the old kit key and removes the old login key. Afterwards it counts on the device what is still valid and lists other valid kit keys; `--revoke-others` revokes them. If the device takes keys only and the new person has none, it stops and prints the public half; `--authorize <file>` lets the one handing over put it there.
- **`transfer.mjs --prove` shows that the old keys are dead.** The one who handed over runs it in his own clone: his login key and his kit key are tried against the device, exit 0 only if both are refused, exit 2 when a test could not be made.
- **A step in `/maintain`**, and `.ara/knowledge/transfer.md` with the procedure. The product publishes no interface for login keys; the kit invents none and says where each key goes.

## 0.60.0 (2026-10-01)

Contract: up to 6

- **`/app` always asks about roles, the internet and the model, in plain words.** Three questions now belong to every app interview and survive "enough": who works with the app (default an administrator and employees; the administrator hands files such as clients or projects to employees, an employee sees only their own files and the approvals that concern them; a further role only with a reason), what leaves the device (default nothing; each outside service or research on the internet is agreed one by one) and which model works in which flow (a suggestion the administrator may switch on the device). The plan template has a section for each.
- **The kit spots outside services in a description.** `node .ara/tools/app.mjs --connections "<text>"` names the services and any research on the internet a description points to, and what leaves the device with each, so the interview can ask per entry. The shape of an entry in `verbindungen` is not invented: the device's contract says it. `--check` and `--deploy` hold the field against the contract once the contract names it, and until then say in one sentence that it is not checked.
- **Pattern 7 ships with the test "somebody else's file answers 404".** `backend/probe/fremde-akte.mjs` creates two sample files, hands one to each of two employees, and tries view, change, send in, create inside and list from one side; every answer must be 404. It removes its assignments afterwards. The self-test runs it against a played device, and runs it once with two identical names to see it turn red.
- **One rule for plain language, in `AGENTS.md` and the persona.** Whoever builds with the kit is mostly not technical: a technical word gets one sentence the first time, errors say what a person can do. Three passages that were too technical are rewritten (approvals in `app-professional`, the head of the pattern 7 sheet, the paragraph on `modelle`).
- **Not part of this version:** the approval building block from the Jet card "mitarbeiter-ohne-technik-und-freigaben" is not delivered yet. A new employee still opens the app once before files can be handed to them.

## 0.59.1 (2026-10-01)

Contract: up to 6

- **A sync with `schreiben` lifts the bridge on the device only through `deploy`, and says so.** Until now a newer local bridge went into the room at the first sync without a question, and every account that only reads the root ran a version nobody had chosen. Now `sync` and `sync --plan` keep the newer bridge at home, in every run and not only the first, put it on the client's exclusion list, and name `node arasul.mjs deploy` as the way to lift the one on the device. An older local bridge still takes the room's newer one, and says so. `deploy` lifts the newer bridge as before.
- **The message for a name the client keeps out says when the file comes.** In a folder you only read, "rename or move the one at the top" now adds that the file itself only comes down once it is saved anew on the device.
- **Measured at the Orin, 01.10.2026,** with a stamped probe administrator (deleted again, trash at 0) in a scratch root, `ARASUL_CONFIG_DIR` set: `sync --plan` names the newer bridge (0.59.0 here, from before 0.51.0 on the device) and deploy as the way. The write case is not measured live: an administrator writes `firma`, the real folder, and no probe room of the root exists. It is held by the test double, two syncs in a row, room unchanged each time.

## 0.59.0 (2026-10-01)

Contract: up to 6

- **`/maintain` deploys a new version, and the kit leads the way.** Until now the knowledge said "following the product's way (read up in the mirror)": a customer without remote access from Arasul gave the lines of the manual to `remote.mjs` by hand, with no duration and no way back, and put the update off. The new tool `upgrade.mjs` starts with a plan that changes nothing: the version on the device and the newest one, where the artifact comes from, what happens, how long it takes (2.5 minutes to deploy and 3 minutes after a restart until the containers are healthy, with date and device of the measurement) and the way back. It reads the way back from the manuals on the device. Measured at the Orin, they name none for the previous version, so the plan says exactly that, says what the backup restores (the data, not the version) and the customer hears it beforehand.
- **Nothing is deployed that is not newer.** With the same or an older version `--apply` ends with one sentence, before it backs anything up. The version on the device is read from the contract, the folder `install.sh` set up last and the status route; a deploy stamp such as `20261001-759a2b8` is named beside the number and never compared as one.
- **The backup is checked in the list.** `--apply --yes` and `--prepare --yes` ask the device for a backup and demand new entries in `GET /api/backup/sicherungen`; no new entry, no update. The administrator session comes from `device.mjs --admin-login`, with the account of the call (`--login-user`, `--password-ref`), and the password is never shown.
- **The artifact comes the customer's way.** From `arasul.de/api/download` with the token from the secret store, held against the checksum of the release file; a wrong sum ends the run before the device is touched. Without a token the tool says so in one sentence and stops. The public release file with its checksum is taken only with `--github`, as an explicit choice.
- **Before and after.** Accounts, licence, apps with their databases, flows, models and company folders are compared with the state before, once after the deploy and once after the restart of the computer (`--no-reboot` leaves it out and the report says so). The routes come from the API reference of the device; one it does not list is not called and stands as not measured. Something missing afterwards ends the run red. Report under `reports/`, entry in the runsheet, for a customer also in `history/`.
- **Measured at the Orin, 01.10.2026:** the plan with 0.8.14 against 0.8.14, the pre-check with a real backup (11 new entries, all lists unchanged afterwards), and the refusal of the same and of an older version. The deploy onto the next release stays a proof for the harvest of that release.

## 0.58.0 (2026-10-01)

Contract: up to 6

- **A second `login` no longer switches the default device on its own.** Measured at the Orin: `login --name` under a read account wrote its entry and made it the default, so every call without `--device` and a sync in the background meant the other account. Now `default` in `credentials.json` moves only when there is none, when the default itself logs in again, or with the new `--default`. Otherwise `login` says in one sentence which device stays the default and how to switch. `status` marks the default device, and `sync --install` names its device in the agent for good and never follows the default.
- **A file in a read-only folder that cannot go up no longer hides its namesakes silently.** The client keeps a bare name out at every depth and anchors none at the top: measured at the Orin with the real client, `/x.md`, `./x.md` and `x.m[d/]` kept nothing out. So `unter/x.md` stays on the device while `x.md` lies at the top. `sync --plan` and `sync` now name such paths one by one, the plan no longer counts them under down, and a file that did not come down after the cause was gone is named with the reason: the client looks into a folder again only when it changes on the device.

## 0.57.2 (2026-10-01)

Contract: up to 6

- **The newer bridge of a read account now survives every sync, not only the first.** Measured at the Orin with the real client: the first run kept the bridge, the second put the room's older `arasul.mjs` at its name and the newer one into a conflicted copy. After a sync the state holds each side against its own past, so the pair is no longer a conflict, the bridge was not recognised, and the client got no exclusion for it. Now a reader's bridge is compared with the room's at every run whenever the two differ. The plan no longer counts it among the conflicts.

## 0.57.1 (2026-10-01)

Contract: up to 6

- **A sync never replaces a newer local bridge with an older one from the room, for a reader too.** Measured at the Orin with a read account: the room's older `arasul.mjs` took the name and the newer one became a conflicted copy, and the next run no longer found the fetched client. Now the newer bridge stays under its name and no conflicted copy comes about. `sync --plan` names the bridge as its own line: here newer, on the device older, and what follows. An account with `schreiben` is pointed to `deploy`, an account with `lesen` is told that somebody with `schreiben` has to lift the bridge on the device.

## 0.57.0 (2026-10-01)

Contract: up to 6

- **`sync --plan` shows no conflict for a file that is byte-equal.** A file copied without its modification time (`cp` without `-p`, an unpacked archive) has the time of the copy and made every such file a conflict at the first sync of a new computer. Where size is equal and time differs, the bridge now compares the content by checksum, here and through the file service. Only those files are read: a plan over 20 000 files costs nothing extra where the times agree.
- **A new file in a folder you only read is named as not going up.** The plan lists it as "does not go up, read only" instead of under Up and leaves it out of the totals and the limit; `sync` skips it with the same sentence, keeps it at home through the client's list and ends green, instead of ending with exit 1 and the client's English message.

## 0.56.0 (2026-10-01)

Contract: up to 6

- **Every command asks to full depth.** Each of the nine commands keeps a list "What must be clear" in its knowledge file, and the interview ends when the list is met, not when a round is over. The rule stands once, in `AGENTS.md`: a vague answer is probed with finished drafts as options, `/app` and `/init` take at least three rounds, "enough" in the free text ends it and the rest becomes an assumption (a price, a product value or a legal fact stays open instead), and the interview never questions whether the house uses Arasul.
- **`/app` asks down to screens, fields, buttons and automation.** Four levels join the checklist: the pages and what stands on them, per form every field with type, required and check rule, the buttons per role and what follows, and per automation trigger, context to the model, result, checker, failure and notification. The plan scaffold has a section for each, so a plan shows what was answered and an assumption shows what was not. The pattern sheet gives the drafts for the follow-up question.
- **The other eight commands got their lists:** `/init`, `/customer` (two tiers by status), `/calculation`, `/offer`, `/invoice`, `/device`, `/maintain` and `/root`.
- **Under Codex the lists are the same,** with fewer questions per round, so more rounds, and the sketch of a layout option in one line of its description.

## 0.55.0 (2026-10-01)

Contract: up to 6

- **The kit runs in Codex as in Claude Code, from the same files.** `AGENTS.md` is the one source of the rules, `.claude/CLAUDE.md` holds only `@../AGENTS.md`. The skills live in `.agents/skills/`, `.claude/skills/<name>` links to them, and `commands.mjs` writes every command a second time as a Codex skill, called `$app`, `$device` and so on, with `allow_implicit_invocation: false` because a command is something the human calls. `.codex/config.toml` switches on the interview tool in the normal mode, the network in the sandbox and the browser; `.codex/hooks.json` hangs the guard in; `.codex/rules/ara.rules` lets `commands.mjs` write `.agents/skills`, which the sandbox of Codex keeps read-only. Measured with Codex 0.159.3 in a fresh clone: it reads the rules unprompted, `$init` and `$app` ask through `request_user_input` with free text, the guard stops `cat .env` and `rm -rf /`, and `remote.mjs` reaches a device over SSH.
- **One contract for the questions, for both agents.** The persona says what fits into a round: Claude Code four questions with up to four options, multiple choice and a sketch; Codex at most three questions with two or three options, no multiple choice, a line instead of the sketch, multiple choice as yes or no questions or as one option with numbers in free text. Recommendation first, free text always. If the tool is missing under Codex, the plan mode is the way, and numbered options in the text the last one. In `codex exec` `/init` goes through `init.mjs --answers`. The new sheet `.ara/knowledge/codex.md` says the rest: first start, sandbox, what is narrower.
- **The guard reads the envelope of both agents and closes three gaps.** It stops `remote.mjs --command "rm -rf /"`, which the closing quotation mark let through, and one-liners and text tools on the `.env` (`node -e`, `python -c`, `grep`, `sed`). It no longer stops `cp .env.example .env`, and a `head` or `tail` earlier in the line no longer counts as reading a `.env` later in it.
- **`update.mjs` brings the new files, keeps links and leaves generated skills alone.** `.claude/skills/<name>` turns from a folder into a link, `AGENTS.md`, `.agents/skills/` and `.codex/` come along, the skills `commands.mjs` made from the commands are neither replaced nor removed, and a company still does not get the partner skills. Where `.agents` and `.codex` cannot be written, as inside the sandbox of Codex, it stops with "Nothing deployed" before the first file.
- **The self-test holds the layout.** One rules file, links that point somewhere, the skill `init` equal in both agents, the generated skills with their description and their `$1` line, the lines in `.gitignore`, the settings of Codex against `.mcp.json`, and with Codex installed the key of the interview tool in `codex features list`. Its copies of the kit keep symlinks as symlinks, because a copy with an absolute target let a cut in the copy delete the original.
- **The README names both agents** and says what is narrower under Codex.

## 0.54.0 (2026-09-28)

Contract: up to 6

- **`sync --plan` warns before a folder goes over the size limit of its area.** It reads per folder how much still fits out of the device's list (`platz`: used, limit and free), adds up per room what would go up, an area and its project together, and where that is more, asks the device (`passt`) and says its answer in one line at the folder, with the way in the device's interface where an administrator raises the limit. `sync` stops that folder with the same sentence before its client runs and syncs the others. A device without these numbers is asked nothing, and the plan says nothing about a limit.
- **A rule with the full path holds through a link too.** Approving a proposal, with `root.mjs --enroll` or `arasul.mjs login --approve`, writes every rule with `{root}` in each spelling of the root: the real path and the one typed through a link above it, `/tmp/house` next to `/private/tmp/house`.
- **The skill `arasul` of a new root carries no placeholder `<root>` any more.** It calls the bridge at the top of the root as `node arasul.mjs`, and the proposal of a new root allows that form as an adopted root's does: approving writes it into the root's own `settings.local.json` in `.claude/`, which the root's `.gitignore` keeps out and its check script lets through when it holds nothing but those rules. A root enrolled before needs the consent anew: its proposal has changed.

## 0.53.0 (2026-09-28)

Contract: up to 6

- **Claude Code calls the bridge out of an adopted root without asking.** The proposal of `root.mjs --adopt` allows `apps` and the reading form of `call` in both forms, with the written-out path and as `node arasul.mjs` in the root, and holds `--write` back in both. The two lines for the house's `CLAUDE.md` carry that real command instead of the placeholder `<wurzel>`. The form without a path goes into the root's own `settings.local.json` in `.claude/` and never into the user's settings, where it would hold in every folder; `login --withdraw` takes it out again, and a sync never takes `settings.local.json` along. A root approved before needs the approval anew: its proposal has changed.
- **`root.mjs --adopt` names the scripts and runtime files in `.claude/`** that would go into the root and so to every account, `mail.py` and `state.json` for instance, each with a proposal: the lines for the `.gitignore` for what runs, the `.gitignore` or an area for a script.
- **A folder without `root.json` speaks the house's language at its first plan.** `sync --plan` and `sync` read the `root.json` in the room of the root first, and `login --language` is remembered for the next command.
- **`APP.md`, `sicht.md` and the approval carry the date in the clock of this computer**, not UTC. `APP.md` names the real command, from the root and with the full path. `login --withdraw` says "for this root" instead of "for .".

## 0.52.0 (2026-09-28)

Contract: up to 6

- **A sync whose client runs for minutes ends green.** The proxy in front of the file service closes an idle connection after 180 seconds, and the bridge broke off at the next request with `write EPIPE`. A request the device may take twice is now sent once more on a fresh connection after `EPIPE`, `ECONNRESET` or a socket hang up; `POST` and `MOVE` always take a fresh one.
- **One folder that fails stops no other.** Its reason is written down for it, the next folder is synced, and `status` names it under "not through".

## 0.51.0 (2026-09-28)

Contract: up to 6

- **`root.mjs --adopt` names every folder of level 1 that every account would read**, customers and the inside of the company first, and proposes to make each an area on the device before the first sync, with the way there. It writes a fourth file, a proposal without a hook: `apps` and the reading form of `call` without asking, `--write` asks, and two lines on `sicht.md` and `APP.md` for the house's `CLAUDE.md`. `arasul.mjs login` shows it, `login --approve` enters the rules and appends the lines, `login --withdraw` takes both back.
- **`sync --install` checks from launchd itself** before it stores anything: an agent runs once and says which addresses answer from the background. When node there does not reach the device, one line names the cause, the local network of macOS, and the way out, `login` under an address that answered.
- **The device names every address of its file service** (`adressen`); the bridge takes the first that answers from here, in plan, sync and background.
- **`--keep-mine` puts the device's version into one folder**, `.claude/geraet-alt/<time>/` (`device-old` in an English root), and at the first sync also every file only the device has. `sync --plan` names every such file beforehand.
- **A newer bridge takes the place of an older one** in the room of the root and here, without `--keep-mine`, also out of an empty folder. The bridge carries the kit version it came with.
- **The plan says "sync stops here" only to whoever writes the root.** A reader's sync goes through.
- **`login` and `sync --install` offer the file service's client** when it is missing; `--fetch-client` fetches it from the vendor's releases, checked against its checksum, unpacked into `~/.config/arasul/klient/`, installed nowhere.
- **`status` shows times in the clock of this computer**, not UTC.

## 0.50.0 (2026-09-27)

Contract: up to 6

- **A folder thrown away in the front end or withdrawn from a person never goes into the root.** Until now the root's sync left out only what the device named at that moment: measured at a device, after throwing a folder away the next sync of an administrator took its files up into the root every account reads, and the sync of a reader stopped at every run. `arasul.mjs sync` now knows such a folder out of the state of the last syncs and out of the client's journal, keeps its name out of the root and moves it next to the root, into `<root>-withdrawn/<time>/` (`<root>-entzogen/` in a German root), before any client runs. Moved, not deleted. `sync --plan` shows it and moves nothing, `status` says in one sentence where it went. An empty list of folders or a state of another file service moves nothing.

## 0.49.0 (2026-09-27)

Contract: up to 6

- **After an installation the device file says what was reached.** When the installer went through and the second check sees the platform run, `device.mjs` sets `status: installed`, a new state between `installing` and `live`; after an aborted attempt it stays `installing`. `live` stays with the handover.
- **When the installer stops over data of the project on the device, the kit no longer suggests `--despite-traces`.** It recognises the stop, names the volumes and passes on word for word the ways the installer names: take over the old directory or empty the device. If every volume holds models, it says that the order is install first, then lay the model back. `.ara/knowledge/device.md` has the new section "A model from your own backup".
- **The buying step says "Arasul fits this device"** instead of claiming the device carried Arasul while two lines above stood "no traces".
- **Whether a flow's model steps stand in the device's AI log, the contract says.** `app.mjs --check` and the header of the scaffold's `arasul.mjs` read it from `protokoll.wege`; until now both said flatly they did not, which has been wrong since the product logs them.
- **`jsonAusAntwort` in the scaffold** pulls JSON out of the text `fragen` returns, or says why there is none, a decimal comma for one. `app-professional.md` says that an image model returns text and the app checks year, amount and every field itself.
- **The address check passes over built files**: hashed names out of a build and minified lines. On a built package it reported a "dir" out of pdf.js.
- **`arasul.mjs` speaks the language of the house before its `root.json` arrives**: `--language`, `ARASUL_LANGUAGE`, then the language this computer remembered from the last root, and only then `LANG`. Until now `login` in an empty folder spoke English on a German house.
- **`root.mjs --adopt` takes the language of the folder's `CLAUDE.md`**, not the kit profile's; `--language` overrules.
- **`root.md` says how the company folder is switched on**, out of the product's manual in the mirror, and that a probe never goes into a room that stays: its trash cannot be emptied by Arasul's administrator.

## 0.48.0 (2026-09-27)

Contract: up to 6

- **`arasul.mjs sync --install` syncs the company folder in the background on a Mac.** It checks the password against the file service once, has it issue an app token for this computer for a year and puts only the token into the keychain (`Arasul Firmenordner`, one entry per root, through the input of `security` and never as an argument, in no file); the password is stored nowhere. It hands launchd an agent that runs `sync --background` at once and every five minutes, `--every <minutes>` another interval. launchd starts it again at every login. `sync --uninstall` takes agent and token back and revokes the token.
- **A conflict or an error comes as a notification of macOS**, once when it comes about and once when it is over. A device that does not answer is said only after a quarter of an hour: a restart takes minutes. The same holds when the client loses the service in the middle of a sync, measured with a restart of the device during an upload of 60 MB, which arrived equal byte for byte afterwards. `--install` sends a notification at once and says where macOS allows it: at the Mac measured the Script Editor could not notify.
- **A folder named like a person is read out of its project space**, not out of the person's own space of the same name, which the service lists first.
- **The credential is asked first at every run**, so revoking it in the device's front end stops the sync in the background with one sentence before the client starts. One sync per root at a time: agent and terminal share a lock.
- **`status` starts with one line**: last synced, open here since then, conflicts, and whether it runs in the background. It comes out of this computer and stands when the device does not answer.

## 0.47.0 (2026-09-26)

Contract: up to 6

- **`root.mjs --adopt <folder>` takes a grown folder over as a root and overwrites nothing.** It writes `root.json` and `places.json` into the folder's `.claude` and `arasul.mjs` at its top, and stops without writing when one of them lies there. Clones that the `.gitignore` at the top leaves out become places, with the GitHub address of their remote; a clone it does not leave out, a source tree and every `.env` file are named with a proposal. `/root` offers it for a folder that is full and no root.
- **`.env` and `.env.*` never go into the company folder, at any depth**, nor do `.venv` and `__pycache__`. **The `.gitignore` at the top of the root counts as well**: read as git reads it, and handed to the client as names and paths it reads the same way.
- **`build` and `dist` stay home only in a source tree**, a folder with `package.json` or another manifest. Up to 0.46.0 they stood in the list as names and kept every such folder home, a skill called build for instance.
- **`arasul.mjs sync --plan`** shows per folder what a sync would move up and down, with count and size, the conflicts, what was deleted on one side and what stays home, and writes nothing. It lists the room over the file service and compares with the state of the last sync, which `sync` now keeps per folder next to the credential.
- **The plan compares with both sides of the last sync and with composed names**: an empty file carries the time of its upload on the device, and the client writes an umlaut decomposed on a Mac. Both measured on 27.09.2026.
- **What the client deletes here lands in a trash** next to the credential first, as a hard link, and `sync` says where.
- **`sync` and `deploy` stop before the client when a file that makes the root differs on both sides** (`.gitignore`, `.claude/CLAUDE.md`, `root.json`, `places.json`, `arasul.mjs`) and the person writes the root. Measured at a device on 26.09.2026: the client put the device's `.gitignore` at the name, and the next sync took four product clones up. `--keep-mine` moves the device's version aside on the device and syncs the house's.

## 0.46.0 (2026-09-26)

Contract: up to 6

- **`app.mjs --check` puts a blank line before every heading**, also when the contract carries rule sections. Up to 0.45.0 "What the app gets from" stood directly under the last rule of the contract, and Markdown read the heading as part of the list. `--contract` goes through the same function.
- **`secrets.mjs --forget <NAME>`** takes a name out of the chosen store, `.env` or keychain. What lies in the other store stays and is named: it may belong to another clone. `device.md` says when: an entry that no longer holds, with a yes beforehand, because the value is gone afterwards.
- **The templates of a company root are free of markdownlint findings.** The row placeholder of the table "Where new things go" stands as a table row, the hard rules of the method count from 1 under their own heading, the address in the example roadmap is a link. The method's rules had counted on at 5, and the scaffold's rules have had a fifth since then: in a laid out root there were two rules 5.
- **The self-test builds patterns 2, 6, 7 and 8 into the scaffold and measures them in a browser at 390 pixels**: documents, reading, clients and the receipts at an item. Every visible title has a width, no page is wider than the window. The counter-test rebuilds the finding of 26.09.2026 (Mandanten 834 pixels wide, "Zuordnen" 0 pixels) and has to go red.

## 0.45.0 (2026-09-26)

Contract: up to 6

- **The scaffold stands on marken 5.1.0**, from the package of Arasul 0.8.9. `Datenliste` measures its own box instead of the window and shows cards under 640 pixels or when its table does not fit; `SidebarInset` carries `min-w-0`; a card's head wraps. An app inside the device's frame shares the window with its own sidebar: with 5.0.x a table stood 100 pixels beyond the edge there. An app of your own gets this with `marken.mjs --sync` and a new build.
- **The details of the list are at most 18rem wide, the list takes the rest.** With 3 to 2 the list had 583 pixels at 1280 and would have become cards; now it has 684 and stays a table. In the device's frame at 1440 (1052 pixels) cards stand beside the details. The patterns documents and extract keep 3 to 2, their document needs the width.
- **`.ara-strom` no longer carries a `min-width: 0` of its own**, `SidebarInset` brings it along. The self-test asks for 5.1.0, the measuring data list and `min-w-0` at `SidebarInset`.

## 0.44.0 (2026-09-26)

Contract: up to 6

- **A long reading is fetched, not lost.** If the model still computes after the device's wait, the device answers 202 with the job, and `arasul.mjs` of the scaffold fetches the result every five seconds on the way the contract names under `warten.wege` for the way under `auslesen.weg`, without sending the file twice. The kit writes that way into `arasul.json` as `wege.dokument_abholen`, together with the wait times. A device without `warten` names no way; then the reading ends with a sentence instead of an empty answer.
- **At most as many readings at a time as the contract allows.** The scaffold queues its readings and sends them on as the contract says under `warten.gleichzeitig` or `auslesen.gleichzeitig`. Contract 6 names no number, so it sends one after the other: the device's queue is shared by every app and refuses beyond its size.
- **`app.mjs --share <account>` shares an app with an account, staging by default**, `--stand live` on purpose, `--unshare <account>` takes it back. The session comes from `device.mjs --admin-login`. Route and fields the kit reads from the contract, the mirror or the API reference on the device, by what a route does: the POST whose body names an app and an account, the GET of the accounts, the DELETE below. If the way takes no slot, the kit does not share, because the share would fall on live. After `--deploy` the kit names this command instead of the API reference.
- **`--admin-login --password-ref <NAME>`** logs in with an entry already stored, together with `--login-user`. Up to 0.43.0 the login read only `ARASUL_START_<DEVICE>`, and whoever kept an administrator's password under a name of their own stored a second copy.
- **The load set of `/app` is at most 14,000 tokens**, down from 15,000, and the self-test holds it there.

## 0.43.0 (2026-09-26)

Contract: up to 6

- **An error of the device reaches the human as a sentence, never as an HTTP line.** `arasul.mjs` of the scaffold says per class what is going on and what helps now: 408, 504 and 429 busy, please again; 403 not released by the administrator; 5xx the model failed, on a route without a model the device reported an error. Verb, route, status and the device's message stand in `technisch` and go to the container's log, the key never. `hole` in the interface says a sentence per status as well, the line goes to the browser's log.
- **`AsyncBoundary` tells not found from failed.** 404 and 403 are a hint with "Zur Übersicht", network and 5xx red with "Erneut versuchen". An unknown address of the app is a hint with the way back, no longer red.
- **Pattern 6 shows labels and German values.** Every field of the schema carries a `title`, `ARTEN` says date, amount, currency or percent, the findings name the fields by their labels: "Belegdatum 14.01.2025", "Betrag brutto 3.550,00 €", "Steuersatz 16 % ist keiner der Sätze 0, 7 oder 19 %". A failed reading stands as a message with "Erneut auslesen" in it, and the page does not say "gelesen" above it.
- **Pattern 7 puts the long sentence into the card**, `design-system.md` says a card's `hinweis` holds a few words. Patterns 2 and 7 keep the button rule: active, a click says at the field what is missing.
- **Scaffold and patterns speak like the device**, with Sie or without address; the flow scaffold no longer says du. `--check` and `--build` report du and dir in texts of the interface, the backend and the flows, with file and line, and stop nothing.
- **What the AI log holds, precisely.** `platform-services.md`, the head of `arasul.mjs` and `--contract` say: the routes under `protokoll.wege`, with the human the app passes on; the model step of a flow stands at the run, with its submitter.
- **No knowledge path runs into nothing after `/init`.** Shared sheets name partner material by command or skill, `device.mjs`, `init.mjs` and `service-description.mjs` name the German sheets at language de. The self-test lays out both branches in both languages and follows every knowledge path from commands, persona and skills, and every one the tools print.
- **Measured on 26.09.2026** with a probe of scaffold and patterns 2, 6 and 7, built from 0.42.0 and from this version, at 390 pixels: the Mandanten page was 834 pixels wide and the title "Zuordnen" 0 pixels, now 390 and 332; the reading showed the HTTP line and `betrag_brutto 3.550`, now the sentence and "Betrag brutto 3.550,00 €"; a foreign item offered "Erneut versuchen" in red, now "Zur Übersicht" as a hint.

## 0.42.0 (2026-09-26)

Contract: up to 6

- **An item comes into being in work and is submitted when it is complete.** The scaffold's core splits `anlegen` from `einreichen(id)`, and `bereit(vorgang)` says `true` or the sentence what is missing: an item that is not ready stays in work without a run, the sentence at it. The scaffold's form still submits right after creating, its title makes it complete.
- **What is submitted no longer changes.** `darfAendern(vorgang)` holds only in work. Pattern 7 has `PUT vorgaenge/<id>` and `POST vorgaenge/<id>/einreichen`, pattern 2 checks at attaching and removing once it knows the items, pattern 8 at attaching and reading anew: after submitting 409. `mitBeleg` in pattern 8 is the `bereit` for "no submitting without a receipt".
- **Seeing is not deciding.** Pattern 7 marks at each mapping whether the account decides (`006-entscheider.sql`, default no), `regel` and `zustaendig` take only deciders. An app that gets the migration later has no decider until the management marks one, and its items stay in work with the sentence. `app-professional.md` puts the plan questions "when is an item complete" and "who approves" with the example of an office.
- **The flow's sentence after the approval is caught up** until the run is finished. Up to 0.41.0 the app asked once, and when the run was not finished at that moment, the sentence never came.
- **The log of a foreign document is 404**, no longer 200 with an empty list; the log of an own document that went stays.
- **`backend/kern/csv.mjs`** writes a CSV for Excel and the tax adviser: BOM, semicolon, decimal comma, CRLF, and a cell beginning with `=`, `+`, `-`, `@`, tab or CR gets an apostrophe in front.
- **The load set of `/app` stays under 15,000 tokens**: what pattern 7 decides stands in its sheet and no longer in the knowledge as well, measurement history left the knowledge.
- **Measured on the Orin on 26.09.2026** with two accounts, a probe with patterns 2, 6, 7 and 8 in staging: created in work without a run, submitting without a receipt 409, the rule named only the decider, the submitter got 403 at the device and did not see the request, the decider approved, attaching, removing, reading anew, changing and submitting again got 409, the log of a foreign document 404, the flow's sentence arrived 22 seconds after the approval and was caught up.

## 0.41.0 (2026-09-26)

Contract: up to 6

- **The scaffold carries design library 5.0.0**, out of the product's package (`marken-paket.py --ausgabe`, product commit of 26.09.2026). Blue `--primary` is now `#1e6aa4`, red `#c42020` in light, grey `#666666`: coloured text holds 4.5:1 on the light ground. An app out of the kit looks like the device only when its mirror stands at the same version; `marken.mjs --sync` pulls existing apps up.
- **The list uses the library's selection and shortening.** `gewaehlt` of the `Datenliste` marks the chosen row with `aria-selected` and a bar, `kuerzen` at the column keeps a long title on one line with "…" and puts it whole into `title`. The button in the title cell and the own rules in `stil.css` are gone, in the scaffold and in patterns 2 and 6. Tab reaches every row, Enter and space choose, the arrows go on through `rahmen/pfeile.ts`.
- **A chart comes only through `@marken/diagramm`.** `Chart`, `Sparkline` and `SERIENFARBEN` are no longer in the barrel; `tsconfig.json` of the scaffold knows `@marken/*`. `design-system.md` says it in one line, the self-test goes red on a chart imported from `@marken`.
- **The guard knows the second entry.** `marken.mjs` counts `diagramm.ts` as an entry of its own and no longer reports it as a file no path leads to.
- **Measured on 26.09.2026**, the scaffold with patterns 2 and 6 built: entry 414.7 KB raw, 130.2 KB gzip, no Recharts, as with 4.1.0. A page with a lazily loaded chart gets Recharts in a part of its own of 367 KB, the entry stays at 415 KB. Without the `memo` line in `vite.config.ts` the JavaScript stays the same and the CSS grows from 95 to 106 KB, so the line stays. The self-test measures at 1280 pixels: no column outside, one row with `aria-selected`, 200 rows in the tab order, the title whole in `title`, arrow down to the next row, bundle under 500 KB.

## 0.40.0 (2026-09-26)

Contract: up to 6

- **Every model call of the scaffold names its human.** A device from 26.09.2026 logs every model call of an app and names the human only if the app does; how, it says under `protokoll`. The kit writes that into `arasul.json`, and `backend/arasul.mjs` passes the logged-in name in the same bytes to `document/extract-structured` and `llm/chat`, never to another way. `geraet.fragen` asks a model, with images too, `geraet.fuer` gives header and field for an own call to `/v1`. A device without the section gets no header. `--contract` prints the section.
- **Pattern 8, receipts per client at an item**, shows patterns 2, 6 and 7 together: a column `mandant` at documents and readings, a receipt hangs at an item and takes its client, every reading query carries the filter, the log stays separated after the document goes. `BelegeAmVorgang` puts the receipts into the details of an item.
- **Pattern 6 keeps the device's job** (`auftrag`) at every reading, the same number stands in the device's log, and points to `bilder` for a photo.
- **The pages of patterns 2 and 6 split like the list**: side by side from 900 pixels, below as a sheet, every row selectable by keyboard.
- **German content of the scaffold carries real umlauts**, in comments, sentences and JSX text; names in code stay ASCII. The self-test checks the scaffold and the patterns too.
- **`--build` says that the design check ran**, over how many files, also without a finding. English output shows `<device>` instead of `<gerät>`.
- On the Orin on 26.09.2026 a probe out of the scaffold with patterns 2 and 6, in staging: released for one account, a reading as that human stood in the device's log with their name and the same job as at the reading, six of six fields in 11 seconds. Without a name the call stood there without a human; a name the app is not released for was refused with 400 and left no line.

## 0.39.0 (2026-09-26)

Contract: up to 6

- **`--contract` says what reading a document answers.** A device from 26.09.2026 names in its contract under `auslesen` the answer of `document/extract-structured` as a schema; `--contract` prints every field with type and description and the sentences next to it, `--json` the whole schema with request and failure. `data` is an object or null and not checked against the app's schema. A device without the section gets none here.
- **`--contract` says how an image goes to a model.** Under `bilder` stands how an app gives a photo to an image model itself through `llm/chat`; `--contract` prints the sentences word for word.
- **`app-professional.md` points to both sections** instead of saying that no way gives a model an image. With it the measurement of 26.09.2026 on the Orin on a fuel receipt as a photo: one image model six of six fields, text recognition five, another image model two. For photos the app names the model itself and measures both ways.

## 0.38.0 (2026-09-26)

Contract: up to 6

- **The app scaffold keeps its columns.** A title of 120 characters pushed the table of the list to 1309 pixels in a box of 860 at 1280, and the column Stand lay outside. Now the title gets two lines, name and date break, and the page that shows list and details gets more than the reading width. Measured from 900 to 1920 pixels: no table scrolls sideways.
- **List and details stand side by side from 900 pixels**, the details following along; below they open as a sheet from the bottom. Before, they stood under the list, and with 200 rows nobody saw that a click had done anything.
- **Every row is selectable by keyboard**: the title is a button, Tab leads there, Enter chooses, the arrows go one row on. The chosen row is marked with `aria-current` and drawn with a bar in the text colour.
- **A waiting item says who decides and since when.** The backend adds `entscheidet` to every waiting item, out of the same `regel` the run started with: everybody with access, everybody except the submitter, or the accounts of the clients pattern. `wartet` is no longer the palest status.
- **The form has a label at every field** and says beside it whether the field must be filled. The button is no longer grey without a reason: a click on an empty title says at the field what is missing and puts the focus there.
- **Loading, error and empty are states with an action.** The list loads in its own shape, an error carries "Erneut versuchen", an empty list offers the first item or the way back to all.
- **Status text holds 4.5:1 in both themes.** The word stands in the text colour, blue and red sit on a mark beside it. As text the library's blue came to 3.22:1 and its red to 3.48:1 in light.
- **Recharts no longer comes into every app.** `memo` counts as pure for the build, so the charts leave the bundle as long as no page shows one: 408 instead of 690 KB.
- **The self-test builds the scaffold and measures it in Chromium at 1280 pixels**, with 200 rows and a title of 125 characters: no column outside, details in the window, every row a button, status at least 4.5:1, no Recharts in the bundle. `design-system.md` names the rules in seven lines.

## 0.37.0 (2026-09-26)

Contract: up to 6

- **`/app` loads half as much for a professional app.** Command, `CLAUDE.md`, persona and the knowledge a professional app with receipts and clients reads came to some 31,000 tokens, a tenth of it twice. Now it is under 15,000 in both languages, measured like `wc -w` times 1.4, and the self-test holds that line. The command says for every file when its moment comes; `extensions.md`, `security.md` and `live-knowledge.md` are no longer part of it, `CLAUDE.md` carries the rules they would have added.
- **`app.md` is split into a core and a professional part.** `app-professional.md` holds clients, approvals with four eyes, reading documents and professional standards, and is read only for clients, receipts or an export format.
- **Every topic has one home.** Deployed is not visible, the release per slot, the separate databases of staging and live and Compose without Arasul stand in `deploy.md`; login with its headers, the circle of deciders and `arasul.json` in `platform-services.md`; data that stays and the life cycle in `app.md`; reading documents with the measurements of 25.09.2026 and the decisions of the clients pattern in `app-professional.md`; the appearance in `design-system.md`, the history of `design.css` once. The backup moved to `maintenance-flow.md`, the route for outside tools to `extensions.md`, the errors of the interface to `diagnostics.md`.
- **The patterns carry their sheets next to their code.** `.ara/templates/app-patterns/<pattern>/README.md` says what you settle, what the device has to reach and what was checked; `app-patterns.md` is the overview, and you read only the sheet of the pattern the plan takes.
- **`design-system.md` names no counts any more.** Its counts of files, primitives, patterns and dependencies had gone stale, the mirror of 0.36.0 carries 71 files and 15 dependencies; `marken.json` says what the current version carries. The guard and its findings stand in `design-guard.md`.
- **The tool table in `CLAUDE.md` has one line per tool**, the flags stand in the procedures.
- **English references point to English section titles**, and the self-test checks every reference of the form `file.md`, "Title" against the headings in the language of the sheet that refers.

## 0.36.0 (2026-09-26)

Contract: up to 6

- **Clients are a pattern with code, not prose.** Pattern 7 under `.ara/templates/app-patterns/clients/` maps accounts to clients by the name from the login header, puts the filter `nurZugeordnete` into every query of the store, answers a foreign item with 404, opens the management page only to the role the contract names under `freigaben.rollen` and `koepfe.rollen`, and hands the device the rule for an approval: four eyes, the deciders out of the mapping. A decision from somebody no longer responsible does not count when catching up. The self-test runs it with two accounts and two clients against a device whose roles are called differently. `app.md` points to it instead of describing it on some 600 words; an agent that designed it from the description built it differently every time.
- **The scaffold's core carries it**: `regel` may answer asynchronously and with a sentence instead of a rule, then no run starts; `zustaendig` checks a decision when catching up; `einreichen` passes further fields to the store; `holen` reads one item.
- **Model work of an app runs over a flow or over reading a document.** `app.md` says so in one sentence, `platform-services.md` no longer names the chat as a way for an app's backend.

## 0.35.0 (2026-09-26)

Contract: up to 6

- **The kit announces the hardening and lets it be left out.** Before the installer runs, `device.mjs --install arasul` says in one sentence what the hardening does: SSH moves to the port the fetched artifact names in `scripts/security/haerten.sh`, only a key gets in afterwards, a firewall goes up. The next steps say the same before anybody installs. With `--keep-ssh` the installer gets `ENABLE_SSH_HARDENING=false` and `ENABLE_FIREWALL=false`, SSH stays on its port with its login, the key check falls away, and the skipped hardening stands in the history as a decision, not under "What the installer could not do". On the Orin SSH had lain on the new port for seven minutes after a run, without warning; a customer whose other services need port 22, a password login or open ports lost access that way.
- **The default model comes in the background, and the kit says so.** The installer fetches it itself since 25.09.2026 and says so in one line. Up to 0.34.0 the kit said twelve lines below that no model lay on a fresh device and sent the human into the interface for a second download. Now it reads the line and names model and progress, or says that the installer fetched none or said nothing.
- **`mirror.mjs --read` takes paths with a leading `docs/`**, the way the device names its manuals, for example `docs/features/FIRMENORDNER.md`.

## 0.34.0 (2026-09-25)

Contract: up to 6

- **Before the hardening the kit checks that a key gets in.** The installer hardens SSH so that only a key is let in afterwards. Whoever reached the device with a password until now locked themselves out with the installation. Now `device.mjs --install arasul` first tries a connection of its own that allows nothing but the key and does not ride on an open session, and if that fails it stops with one sentence, before anything goes onto the device. When the kit runs on the device itself, the check falls away. The self-test runs it against a device that only takes a password.
- **The README names one free token per account**, no longer five per partner, as decided on 28.08.2026.

## 0.33.0 (2026-09-25)

Contract: up to 6

- **The kit follows a changed SSH port.** Since 25.09.2026 the installer hardens SSH with `sudo -n`, and when that succeeds SSH lies on another port afterwards. The installer says so in the line `ARASUL_SSH_PORT=<port>`. Up to 0.32.0 the kit only put its warning under "What the installer could not do", knocked on the old port for the second check, the kit key and the unlocking, and wrote the old port into the file: the next command stood in front of a wall. Now `device.mjs --install arasul` reads the line, connects over the new port from there on, writes it into the file as `ssh_port` and names old and new port in the history. The self-test runs exactly this line through the installer's output and a device file.

## 0.32.0 (2026-09-25)

Contract: up to 6

- **The scaffold puts its data into the device's database.** Since contract 5 the device gives every app with a backend its own PostgreSQL per slot, and since 25.09.2026 the contract says under `daten` that it is the only place that survives a deploy. Up to 0.31.0 the scaffold wrote into a SQLite file in the container that the next deploy deleted, and the knowledge advised against inventing another store. Now `backend/ablage/db.mjs` reads the name from `arasul.json` and opens the device's database through `pg`; without a device it takes SQLite, with the same SQL, and the backend route `lage` says whether what it stores stays. The documents pattern puts the bytes into the same database. Measured on 25.09.2026 on the Orin: after deploying the next version receipts and log were still there, a file in the container was gone, the live slot started with a database of its own, empty.
- **`arasul.json` carries what a professional app lacked**: the names of the headers for user and role, the way to read a document, whether a run takes submitter and rule, and what the contract says under `daten`. No header name and no document route stands in the source of the scaffold or a pattern any more; the self-test holds both to that.
- **Approvals with four eyes and named deciders.** The scaffold sends the submitter along as soon as the device takes it, and its core can set a rule (`ohne_einreicher`, `entscheider`), but only on a device whose contract names `freigaben`; an older device does not get the fields. Only references go into the approval request now, the item's number and the submitter, no title and no text.
- **New pattern 6, reading a document**, under `.ara/templates/app-patterns/extract/`: a receipt goes to the device, fields come back, the app checks them against the schema and rules of its own, every reading is a row in a log that only grows. Measured on 25.09.2026 on the Orin: an invented receipt as a PDF six of six fields in 35 seconds, an invented fuel receipt as a photo through the device's text recognition six of six fields in 13 seconds.
- **The knowledge guides through a professional app.** `app.md` has a section on data that stays, on visibility inside an app (a mapping of accounts to clients by the header name is allowed and no second login), on approvals in a professional app, on photos, scanned PDFs, image models and the field `modelle`, and on professional standards like DATEV EXTF, SKR03 and GoBD, which come from their primary source with a date of retrieval. Service description and end customer terms now say: one account per person, release per app, a separation by clients only where the app's description names it.
- **The manuals on the device, without a token.** `node .ara/tools/mirror.mjs --docs --device <device>` lists them from the folder the running platform was started from, `--read <path>` prints one of them. The note after `--deploy` and the knowledge point there instead of at a mirror that does not exist.
- **Smaller findings from the foreign test on 25.09.2026:** `--status` prints the slots readably instead of raw JSON; after the second deploy `--deploy` says that releases stay instead of "Nobody sees it yet" again; `--build` asks for an active plan (`--no-plan` for building without one on purpose); the company branch marks the removed files with `skip-worktree`, and the clone stays clean; the self-test can be narrowed to single checks with `ARA_SELFTEST_ONLY`, and the README says how long the whole run takes.
- `drittlizenzen.md` carries the version of ollama with its date and source.

## 0.31.0 (2026-09-25)

Contract: up to 6

- **No key on the screen during an installation, also not a bold one.** The installer prints the kit key with a bold escape code directly in front of it, and the mask did not catch it: the key stood in plain text two lines below the sentence that its plain text is not displayed. Colour and cursor codes now come out before masking, also when a code arrives cut in two pieces of the stream. Measured on 2026-09-25 on the Orin with the product's own first output script and a stamped fake key: 0.30.0 showed it, 0.31.0 shows `aras_…`.
- **After an installation exactly one kit key is valid.** The installer creates its own key, and the kit used to create a second one next to it and leave the first valid and unused. Now the kit remembers the installer's key without showing it, creates its own under the partner's name, revokes the installer's by its prefix and counts on the device afterwards. If it cannot create its own, it takes over the installer's. Measured on 2026-09-25 on the Orin with two stamped keys: the installer's revoked, the kit's valid, both revoked again afterwards.
- **The GitHub Actions runner is no trace of Arasul any more.** Its service carries the repository's name, and an installation needed `--despite-traces` because of it.
- **The report names the mirror fetched in the same run** and reads the verification level from it, instead of saying there is no mirror.
- **The knowledge says how the default model gets onto the device and how long that takes**: in the interface, on the models page, the default of the short list; not with a pull on the container's command line. Measured on the Orin on 2026-09-25: about 40 minutes for 14.25 GB at about 6 MB/s, the first answer after 12 seconds. `/device` names the step after an installation.

## 0.30.0 (2026-09-25)

Contract: up to 6

- **The kit unlocks the device.** A bought token is at the same time the licence code. After `--install arasul` the tool fetches the fingerprint from the device with `lizenz-geraet.sh fingerabdruck`, exchanges token and fingerprint at `POST https://www.arasul.de/api/license/issue` for a licence bound to this device, plays it in with `lizenz-geraet.sh einspielen` over standard input and reads level and limits back with `status`. The level lands in the file under `license`, the step in its log. Neither token nor licence appear on the screen, in the file, in the JSON or as an argument on the device.
- **A free token ends on community without an error**, with one sentence on what community means and the limits the device reports, and the way to a bought code. The portal's refusals (`token_unbekannt`, `anderes_geraet`, `zu_viele_anfragen`, `dienst_aus`) come back with the way out the website's contract names.
- **`--license --name <device>` unlocks a device that already runs**, with the stored token or with a code over the pipe (`--pipe`), which is not stored. Without `--name`, `--licence` stays the buying way. `/device` names the step when Arasul runs and the file carries no level or community.
- **No price in the kit any more.** What further devices and commercial use cost stands on the page at arasul.de, not in the tool, the knowledge or the commands. The knowledge says what community allows (3 accounts, 3 apps) and that the bought licence has no limits.

## 0.29.0 (2026-09-22)

Contract: up to 6

- **The bridge knows the root of the device.** Since 2026-09-22 a device carries one root of its own, level 0 with the kind `wurzel`, and names it first in its list of folders for every active person, with an empty path and the right that follows from the role: everybody reads, administrators write, no right per person. `sync` and `status` recognise it by level and kind and by nothing else, take its id out of the answer, `firma` on the device measured, and lay that room at the top of the tree, the rooms of level 1 and 2 below it at their real place. The bridge of 0.28.0 named that root a shape it did not know and synced nothing. A folder of level 1 with the id `wurzel`, which 0.28.0 made as the root, is a folder of level 1 today and lands under its name. Level 0 with another kind is named and not laid down.
- **`deploy` takes the root the device names and makes one only when the device carries none**: id `firma`, the name of the house, kind `wurzel`, level 0, the shape the device's front end proposes as well, with a session borrowed for exactly those requests. No right per person is given on it. When the device carries a root and does not list it for this person, that is said and nothing is made: 0.28.0 made a second room `wurzel` next to the device's root, this version never does. A device that does not take the kind `wurzel` is named as one from before 2026-09-22, and nothing is deployed in its place.
- **`Fatal: Authentication` from the client gets one sentence more**, in `deploy` and in `sync`: the file service has no password for this person, because the device mirrors a password into the service when it is set, so an account whose password was set before the company folder was switched on gets in only after a password change. Measured on 2026-09-22 with a password the service did not know.
- Measured on 2026-09-22 at a device that carries its root `firma`, from a test root with two throwaway accounts: `--deploy` as an administrator took that root, made nothing, all 16 files lay in the room afterwards and the device still carried exactly one root; an employee with `lesen` on the root by role and `schreiben` on one folder of level 2 got, out of an empty folder, the root at the top, the folder at its place, the chain above it made locally and `sicht.md` from the device; Claude Code started two levels below loaded the root's `.claude/CLAUDE.md` and its skills, and the skill `arasul` ran `arasul.mjs apps` against the device.

## 0.28.0 (2026-09-22)

Contract: up to 6

- **The root goes onto the device and lives there.** `node .ara/tools/root.mjs --path <root> --deploy` hands over to the bridge of the root, `arasul.mjs deploy`: the check script of the root runs first and a finding stops everything, the room of the root is found in what the device shares with this person, and when it is missing it is made as an administrator, as a shared folder of level 1 with the id `wurzel` until the device knows the kind, with a session borrowed for exactly those requests and ended afterwards, and the right `schreiben` on it goes to the person who made it. Then the tree goes into the room through the command line client of the file service, and the room comes down again into a throwaway folder as the proof: `deploy` says how many files went, how many lie in the room and which did not arrive. `settings.json`, hooks, `.git`, `node_modules`, `.DS_Store`, the journal of the client, `apps/`, `sicht.md` and the rooms the device shares separately never go along. A root laid out with an older kit gets the kit's bridge first, because the old one knows no `deploy`.
- **`sync` lays the room of the root at the top of the tree**, not into a folder below it, and the rooms of level 1 and 2 below it at their real place, as before. A room of level 1 is recognised as the root by the kind `wurzel` where the device names one, else by the id `wurzel`. The root's own sync leaves the names of the other rooms, `apps` and `sicht.md` out at every depth, because the client anchors no pattern at the top of a tree: measured, a name with a leading slash in the list kept nothing out, and read in the client's source. An empty folder with `arasul.mjs` alone becomes the root with `login` and `sync`: the bootstrapping file steps aside before the client runs, because the room carries the house's one and the client cannot merge two versions, it kept both and named the second a conflicted copy. `sync` and `status` count that spelling of a conflict now as well.
- **`sync` writes `sicht.md`**, the view of this person, at the top of the root: the file service, every folder with level, right and last sync, what passes the sync by as the device says it, and the assigned apps with their routes. The device delivers it itself as soon as it answers on the route `sicht` below the company folder's route; until then the tool writes the sheet out of what the device says about folders and apps, and says so. Per person, never synced, left out by the root's `.gitignore`.
- Measured on 2026-09-22 at a device, from a test root with two throwaway accounts: after `--deploy` the scaffold lay in the room `wurzel`, all 16 files and nothing of this computer, checked by a download without any list; a second account with `lesen` on the room and `schreiben` on one folder of level 2 got, out of an empty folder, the root at the top, the folder at its place and the chain above it made locally; Claude Code started two levels below loaded the root's `.claude/CLAUDE.md` and its skills, and a call of the skill `arasul` ran `arasul.mjs apps` against the device.

## 0.27.0 (2026-09-22)

Contract: up to 6

- The root's CLI syncs the company folder. `node arasul.mjs sync` asks the device with the credential `GET /api/firmenordner`, gets the address of the file service, the person's name there and, per folder, id, level, parent, path and right, and lays every shared folder at its real place in the tree: a folder of level 1 as a room named by its id, one of level 2 through the room `Shares` with `--remote-folder`, and the chain above it locally, even where the person has no right on the parent. The syncing is done by the command line client of the file service out of the vendor's desktop package, which runs unpacked; `--client` names where it lies. What a machine makes, what belongs to this computer (`.claude/hooks/`, `settings.json`) and what the client writes itself stays out, its own journal included, without which it reports conflicts about itself. `503` from the device means there is no file service on it and is never taken for an empty list of folders. Conflicts and symbolic links are counted out of the tree and named, and both make `sync` and `status` red.
- `node arasul.mjs status` says per folder when it was last synced, whether it worked out and how many conflicts and unsynced symbolic links lie in it, on top of the device, the credential and the proposals. The state lies next to the credential in `firmenordner.json`, keyed by root, and holds no secret.
- The login with a password keeps no session any more. It uses the session for exactly one request, `POST /api/ausweise`, and stores only the credential the device issues there: a session has an end and carries everything the human may do, a credential says who somebody is and opens no administration. `--credential-name` says what the device files it under, by default the name of this computer; a name that is taken is said, and nothing is stored. The password goes to the file service's client in its environment variable and never as an argument, and it is stored nowhere.

## 0.26.0 (2026-09-22)

Contract: up to 6

- The kit understands contract version 6. An app names the routes it offers an agent in the manifest (`agent`): the kit reads the field, passes it to the device unchanged and holds every route it names against the source of the backend. Until now a device with version 6 got the sentence about what the kit is missing, and nothing could be deployed onto it, no matter what the app looked like.
- **The source of the form is the schema of the device.** What the device has already refused in its own words, `--check` does not say a second time in the words of the kit. What stays is what no schema carries and what decides the call: `writes` on a method that changes something, the same route twice. That reading is the one the CLI of the root uses, and a route it does not accept the CLI does not call.
- The search for a route in the backend also finds a path that stands in a regular expression (`/^\/journal$/`), not only one in quotes. A backend with a table of patterns used to get the finding that its route does not exist.
- Measured against a device carrying contract version 6: reading the contract ends with return code 0, the check of an app with the field ends without a finding, and one without the field ends as it did before.

## 0.25.0 (2026-09-21)

Contract: up to 5

- The root carries a bridge to the apps of a device: `arasul.mjs` next to `.claude/`, one file that runs with Node alone. `login` holds a credential in `~/.config/arasul/credentials.json` (0600, one entry per device with address and token; until the device issues tokens with name and password, the session is kept and neither the password nor anything of it is stored, and it is never shown), shows the proposals for hooks and rules of the root and of every folder of level 2, approves them one by one with their checksum, and says where each place lies on this computer. `apps` lists the assigned apps with their routes and writes `apps/<id>/APP.md`, `call <app> <route>` calls only routes that the app names in its field `agent`, and one that changes something needs `--write`. `sync` and `status` say that the service for company knowledge is not decided yet. A device with a certificate of its own is pinned once with `--insecure`, the check is never switched off. The skill `arasul` in the root tells the agent how to use it. No MCP server, no file access for apps: the way back goes through the agent.
- The proposal of the root allows `apps` and the reading form of `call` without asking and holds `call ... --write` back under the new side `ask`. Measured with `claude -p` 2.1.278: the reading calls ran, the writing one was held back.
- **Fixed:** a rule for a shell command in the proposal carried `//` before the path, the notation for reading rules, and never matched a command. The rule for the check script of the root did not work in 0.24.0. It stands with the path as it is typed now. A root enrolled with 0.24.0 shows the proposal as changed and wants the approval anew.
- The app scaffold carries the field `agent` in `app.json` and answers the route `agent` with it, id, name and version. The build puts a copy of `app.json` next to the backend. `app.mjs --check` and `--deploy` hold the field against the app: its form, and that every route it names is in the backend. **A device whose schema for `app.json` does not know the field refuses the package**, and `--check` says so.
- The check script of the root knows the folder `apps/` and does not read `arasul.mjs` for fields with values. A house cannot name a folder of level 1 `apps`.
- `root.mjs --enroll` and `arasul.mjs login` write the same files and take each other's approval back, the self-test holds them together.

## 0.24.0 (2026-09-21)

Contract: up to 5

- `/root` lays out a scaffold, not a way of working. Without a switch the root holds `.claude/CLAUDE.md` with the rules, `.claude/skills/` (place, where-things-go) and `.claude/agents/` (place-reader, root-checker), the list of places, the check script and the folders of level 1 that the house names with `--folders` or in the interview. The kit brings none of its own. Everything of 0.23.0 that steers work, `company/`, `roadmap/` with the card stack, `experiments/`, `customers/`, `templates/`, `archive/`, the card tool and its skill, is an addition now: `--method` lays it out with the scaffold or into an existing root, appends its rules and overwrites nothing. Its checks run unchanged. The scaffold lies under `.ara/templates/root/`, the addition under `.ara/templates/root-method/`.
- Nothing in the laid out tree runs by itself. There is no `settings.json` and no active hook. The boundary hook and the permission rules lie in `.claude/proposal/` as a proposal. `--enroll` shows what would go into the user's own settings and a checksum over the proposal and the hook, `--enroll --consent <checksum>` writes it, `--unenroll` takes back exactly that. The hook that runs is a copy next to the settings, so a change in the tree takes effect only after new consent, and `--show` says that the proposal has changed. The hook acts only in a session that started in the root or below it, not in a place and not elsewhere, because enrolled it hangs in front of every session on the computer. Logging in to a device, comparing and querying apps are not part of it, that stays with the CLI of the root.
- The check script has 17 checks. New: no `settings.json` in the tree (14), confidential things by pattern in the root and in level 1 (15), references only upward, no sibling and no contents of a folder named in a rule of the root (16), no `.git` that the list does not name and no source tree in the tree (17). Single scripts are allowed everywhere and are no finding. A folder that carries the name of a place without a local path counts as its copy (11).
- An unknown switch of `root.mjs` is reported and stops the tool, and so are a loose argument and an unknown `--language`. `--lang` used to be skipped, and the root came out in the language of the profile.
- The showcase follows the scaffold: two folders of level 1 and nothing that runs by itself, and it comes with the method.
- Measured in a real session, `claude -p` 2.1.278 with a settings file through `--settings`: a session one level below the root loads the rules, skills and agents of the root, with and without `.git`. The tilde in `additionalDirectories` is resolved. With consent the hook stops a write into a closed place by tool and by shell, from the level below and from the root, and leaves a session in the place alone. Without consent it does not act. Not measured: the same through `~/.claude/settings.json` itself and in an interactive session.

## 0.23.0 (2026-09-21)

Contract: up to 5

- The kit lays out the root folder of a whole house. `/root` and `node .ara/tools/root.mjs --path <folder> --name "<house>"` create, outside of the kit, a tree with rules and a truth table, `company/`, a roadmap with one sheet per place and a card stack, `experiments/`, `customers/`, `templates/`, `archive/`, a check script with 13 checks, a boundary hook with its cases, a card tool and rights per folder in `settings.json` after the kit's own pattern. The scaffold lies under `.ara/templates/root/` in both languages. After laying out the root needs the kit no more, its scripts run with Node alone.
- Embedded places are a reference, never a copy. A place is a GitHub repository or a foreign folder such as SharePoint, it stands in a list with where it lives and at most where it lies on this computer. The hook keeps a session in the root from writing into a place, through the tools and through the shell, also through a link, because such a session does not load the rules of the place. `write: yes` opens a place by decision of the house. `--place` adds one to an existing root and leaves rights entered by hand alone.
- An invented company comes along as a showcase: `--example` lays it out with filled sheets, cards in every column, an experiment, a customer and four places. Its dates count from the day of laying out, so its own check script finds nothing in it, today and in a year.
- The scaffold carries its rules as `rules.md` and not under the name the agent loads: a rules file in a subfolder is read along as soon as a file next to it is read, and whoever worked on the scaffold worked by the rules of a foreign root.
- The self-test lays out a root in both languages and runs its check script, builds twelve mistakes into the showcase and expects each from its own check, runs the cases of the boundary, moves cards by their rules, and looks for anything of Arasul's own in what was laid out.

## 0.22.0 (2026-09-15)

Contract: up to 5

- The knowledge shows what an app is beyond a form. `.ara/knowledge/app-patterns.md` carries five patterns with code that runs: several routes with a sidebar (the scaffold itself), a document uploaded and shown in the library's viewer, a mail out of the app's backend over SMTP with the values from the manifest, a foreign API called from the backend, and a foreign container as an app behind the device's login. A partner who found only the item with its approval step took Arasul for a form tool. The code lies under `.ara/templates/app-patterns/`, split the way the scaffold is, and each file says in its head where it goes.
- `/app` knows the patterns in the idea phase: the command loads the sheet as soon as an idea is being formed, the interview checklist asks which shape the app takes, and `--new` names the sheet.
- The scaffold's mirror of the design system stands on 4.1.0: the pattern `Dokumentanzeige` for PDF and images, and `Dateiablage` with a preview. The scaffold's build lays the support files of the PDF library next to its chunks (`pdf-dateien/`), and `pdfjs-dist` stands in its `package.json`. Since 4.0.0 the library knows only blue, grey and red, so the scaffold's `stil.css` colours a state with the accent and the quiet text instead of the tokens that fell away.
- Mail and a foreign API are the app's own doing, not a service of the platform; the sheet says so and says where a password and a key do not go: not into the manifest. A foreign container goes in with a build plan of one line, because the device builds and takes no finished image, as its contract rules say.
- The self-test runs the patterns: the documents in the scaffold's backend, the mail through a local relay, the foreign API against a local stub, the manifest of the foreign container through the manifest check, and every path the sheet names against the files.

## 0.21.0 (2026-08-30)

Contract: up to 5

- A company gets no partner goods at `/init`. `BRANCHES` in `commands.mjs` cut only the commands by branch; the skills `customers`, `sales` and `pricing`, the templates for offer, invoice and end customer terms and the knowledge on crm, sales, pricing and invoicing came with the clone regardless of the branch, and `update.mjs` deployed them to everybody again. A company that saw that after `/init` took the kit for a dealer's tool. Now `commands.mjs --apply --role company` clears them away, together with an empty folder `customers/`, and says what went and how it comes back: `role` in the profile, then `update.mjs`.
- The list is one, `PARTNER_ONLY` in `lib/commands.mjs`. `update.mjs` reads it and leaves the partner goods out for a company, on both sides of the comparison: neither "new" nor deployed. The partner branch is unchanged.
- The self-test keeps its customers in a throwaway folder under `os.tmpdir()`, not under `customers/` in the kit. Until now it created `customers/_selftest` at the root and cleared only the subfolder, and every run left an empty `customers/` behind, also in a company's clone. Every tool reads `ARA_CUSTOMERS` for that, see `lib/kit.mjs`. Without the variable `customers/` in the kit applies, as before.
- The self-test checks the cut in a throwaway copy for both branches, holds the update against a company that ran `/init`, and skips the checks that need partner goods in a clone that has none, named as such instead of red.

## 0.20.2 (2026-08-30)

Contract: up to 5

- `node .ara/tools/update.mjs --check` names the compatibility of the fetched version, not that of the running one. The number comes out of the contract line of the fetched change list, in the entry to its number. Until now `standBlock()` asked the code of the process that was running, and that is the old kit: on 30.08.2026 a clone on 0.15.0 read "up to 3" under "New since 0.15.0" while the version it would have got understood up to 5. That is the wrong way round for the one decision the line exists for. Whoever reads that the number does not move does not deploy, because they believe it brings nothing.
- Does a fetched version not name a contract line, the tool says so instead of filling the gap with its own number. A gap is to be named, not to be guessed at.
- `--json` carries the same statement machine-readable: `contract.hier` out of the code of this run, `contract.dort` out of the change list of the fetched folder.
- The compatibility of a foreign version comes out of its change list and not out of its code. The code lies in a folder that has not been deployed, and running it of all things while only looking would be the opposite of looking. Its own self-test held that line against its code before it was shipped.
- The self-test holds the two apart. The version in the test archive carries a contract line above the limit of the running kit, and `--check` has to read that one out; up to now both numbers were the same in the test, and the swap could not be seen.

## 0.20.1 (2026-08-30)

Contract: up to 5

- The kit's browser gets past the self-issued certificate of a device. `.mcp.json` starts it with `--ignore-https-errors`, so `browser_navigate` reaches the interface of a device with `tls: selfsigned` at the first call. Up to now it broke off with `ERR_CERT_AUTHORITY_INVALID`, before a page was even there, and a partner never saw their app in the frame.
- The sheet on the browser no longer sends anybody to a warning page that does not appear. Since 0.19.0 it said to click through it, in Chromium "Advanced" and then the link below; through the kit's browser there is nothing to click, the call breaks off in front of the page. In its place stands the switch, where it is entered, and the sentence that a context of your own over `browser_run_code_unsafe` carries you one page far and no further.
- Both sheets say why a device that opens without the switch proves nothing: the browser keeps a decision per profile, and that profile lies on one computer. Measured on 30.08.2026 against the Orin, twice with the same server and the same arguments, once with a profile of its own: without the switch `ERR_CERT_AUTHORITY_INVALID`, with it the login page.
- The self-test holds both together. `.mcp.json` has to carry the switch, and both sheets have to name it together with the file it stands in.

## 0.20.0 (2026-08-30)

Contract: up to 5

- A clone that is behind its device finds out at the first contact and not at a deploy. `/device` reads the device's contract after the check, says whether this kit understands the version it carries, and names the one way out: `node .ara/tools/update.mjs`. On 30.08.2026 a workshop stood on contract version 3 and the Orin carried 5; `--check` accepted the manifest and returned 1 anyway, `--deploy` broke off with "Nothing deployed", and the search went into the app. That was already the reason a stranger got stuck on 29.08.
- The number the device carries goes into its file as `contract`, read on the device and not claimed. `/init` finds it there without a device: `node .ara/tools/init.mjs --show` names every device that is ahead of this kit, with the device and the way, before anything else gets started. What could not be read stays unmeasured and gets named as such, because a platform that is just coming up says nothing about its version.
- `--check` no longer ends with return code 1 without a sentence. The reason stands at the end of the report, where somebody stops reading, with both numbers and the way. Its first line says that the manifest has nothing to do with it: the report above it can say in the same breath that the device's schema accepts the manifest, and out of those two an app looks like the culprit.
- `--deploy` says "Nothing deployed" first and the reason right after it, in one line. Up to 0.19.1 the reason stood in front of the refusal, and the last line a person reads is the one they act on.
- The way is a call and no longer only a command in the chat. Every place names `node .ara/tools/update.mjs` and says that `/init` goes the same way: `/init` leads past it, but somebody whose deploy has just broken off reads one line and not a procedure.

## 0.19.1 (2026-08-30)

Contract: up to 5

- The mirror of the design system stands at version 3.1.1. In three files the library wrote a width out of a variable in Tailwind 3's short form (`sidebar`, `calendar`, `Suchauswahl`); Tailwind 4 no longer wraps those in a `var()`, it writes `width: --name`, and the browser drops the rule. In the Orin's frame you saw it as a sidebar lying over the content, because the placeholder that keeps its column open was zero wide. The library changed the spelling in 3.1.1, the kit follows.
- The emergency lines in the scaffold's `stil.css` are gone. They had stood there since 29.08.2026 with a date and the sentence that they disappear again as soon as the library changes the spelling, and they set the sidebar's four widths a second time by hand. That case has now happened. An app out of the scaffold therefore carries no rule any more that catches a cause which no longer exists.
- Measured on the Orin, in the frame at 1440 pixels, in light and in dark: the app's frame 1042 pixels wide, the sidebar's placeholder 256 pixels, the content starts at 256. Without the emergency lines.

## 0.19.0 (2026-08-29)

Contract: up to 5

- After a deploy the kit says who is allowed to see the staging slot. A stranger reached staging in three and a half minutes on 29.08.2026 and got a 403 there, because the app was released for nobody, and the kit said nothing about it. It now names the release at the end of the deploy, plus the two ways to an administrator: a session out of the start password if one lies in the store, otherwise a human in the device's interface. Which route or which page that is stands in the artifact and not in the kit: its key carries `app:deploy`, and the contract of the device names no way for a release.
- `--admin-login` leads to a way instead of to an end. On a device that somebody else installed there is no start password, and the kit cannot fetch one. Until 0.18.0 the tool said so and stopped, with a sentence that only held for its own installations ("it stands in the first output on the device"). It now names three ways, and none of them needs the kit: somebody hands the password over once, or it was changed and the one that holds today goes in, or the administrator does in the interface what the session would have done. Employees, permissions and their own password live there anyway.
- The kit can revoke its own key. `--keys` lists what lies on the device, line for line as the device writes it, and marks the one this kit uses; recognised is it by its prefix, because names repeat and prefixes do not. `--revoke-key` revokes exactly that one, takes the entry out of the secret store and empties `api_key_ref` in the file: a value that no longer holds on the device is not a secret but a dead access. A foreign key the kit never touches. On 29.08.2026 eight kit keys lay on one Orin, three of them with the same name, and there was no way in the kit to take one back.
- `forgetSecret` in the secret store: it takes an entry out of the **chosen** store. Up to now the kit could only write, and a revoked key would have stayed as a valid-looking access. Out of the other store it takes nothing: the same name lies there because another clone on this computer put it there, and the rule that has held for reading since 0.18.0 weighs more heavily when deleting. What lies where is named, not removed. The first draft of `--revoke-key` cleared both, and a foreign test proved on the same evening what that costs.
- The answer files for `/init` explain `ssh_key`. It is the name of the private key in `~/.ssh` on this computer, without a path; the kit holds the name, the key stays where it lies, and the device has to know the matching public one.
- A release means a slot, and `--deploy` says so. A package that was just deployed lies in staging only; whoever is released for the live version alone does not see it, and then the release stands and the overview stays empty. The foreign test on 29.08.2026 got stuck at exactly that point, with the tick set.
- Without a mirror the kit no longer points at manuals that are not here. Up to now `--deploy` and `--admin-login` sent everybody to `mirror.mjs --docs`, that answered "there is no mirror", `--refresh` answered "no token stored", and somebody who takes over an existing device stood in front of a purchase question after three hops. Where there is no mirror, that is now said in the same sentence.
- `/device` names `--keys` among the next steps. That a device collects kit keys and that you have to be able to find your own again stood only in the sheet.
- The sheet on the browser names the warning page of a device with `tls: selfsigned`, and that clicking through it is expected on a device you are sure of. The browser refused with `ERR_CERT_AUTHORITY_INVALID`, and no procedure said a word about it.
- The device's runtime no longer talks into the evidence of a revoke: a `DeprecationWarning` out of the container stood in the middle of it. Taken out is only what is recognisably the runtime's; every other line stays, even an unexpected one.

## 0.18.0 (2026-08-29)

Contract: up to 5

- The kit understands contract versions 4 and 5. Up to 0.17.0 it understood up to 3, and the Orin has carried 5 since 29.08.2026: `--check` still took a manifest, `--deploy` refused, and a stranger got no further. Version 4 brings `marken` in the manifest, version 5 the three environment values in their role (`umgebung.basis`, `umgebung.schluessel`, `umgebung.datenbank`) and, per endpoint, its path relative to the address.
- An app out of the scaffold now calls its ways relative to the address the device puts into its container. `ARASUL_API_URL` ends on the prefix of the external interface, and the endpoints' paths begin with it: whoever joins the two calls it twice and gets a 404. Which of the two applies is not the scaffold's decision but the contract's: the kit writes both into the `arasul.json` next to the backend.
- The mirror of the design system comes out of the product's package. `marken.json` names the version, fourteen dependencies and seventy-one files with their sha256; seventy of them go into the scaffold, all three sets including `primitive/` and `muster/`. Up to 0.17.0 the kit read a flat folder and took what lay on top: six blocks, and the `index.ts` in it pointed at two folders the mirror did not have.
- The guard asks a fourth question: does the app have what the library needs. The library is compiled with the app, so its `package.json` has to carry the fourteen packages; without this question the build only falls at the import that points into nothing, and the message then names a primitive instead of the missing package. The completeness question has moved along: instead of "does `index.ts` give out every block" it now reads "does a path lead from `index.ts` to every file", because the library has three levels.
- The scaffold builds from the full set. The list of cases is the pattern `Datenliste` (sorting, searching, an empty state, and below 900 pixels a card list instead of a table), the form is `Formularseite` with `Feldgruppe`, and the navigation is the pattern `Seitenleiste`. Around two hundred lines of rebuild fell away with it, plus `rahmen/fenster.ts`: the product's one threshold stands in the library.
- `design.css` is gone. The device's values have stood in the library itself since H3 (`theme.css`), and two files that set the same marks are the second truth: one said light is the default, the other black. An app's `stil.css` now loads the four parts in the order the package names, with the two layer statements that are conditions.
- The scaffold knows two themes instead of three, and light sets nothing. That is the device's contract since H1; the scaffold held a different one and wrote its fallback `black` at its own `<html>`: in a light interface that put a black frame on the screen. It now reads at its own document, which the shell writes into, plus the message `arasul:theme`, which names the value explicitly.
- An app says in its manifest which version of the design system it stands on (`marken`, contract 4). It is written when the app is created and when the mirror is pulled up, so exactly when it changes.
- `secrets.mjs` looked in the keychain anyway with `secrets_store: env` when the `.env` did not know the name. On a computer where another clone has worked before, `--list` showed foreign values as stored. Now the store named in the profile applies.
- A device on which Arasul was already running needed `tls: selfsigned` by hand in its file, otherwise every call over the interface broke off at the self-issued certificate. `/device` now enters it itself when that is exactly what it fails at.
- The answer files for `/init` name the value range of the fields that only know certain values. `first_device_state` was the finding; all seven are named.

## 0.17.0 (2026-08-29)

Contract: up to 3

- The device's library now lies in the app scaffold. Up to 0.16.0 it brought a `bausteine.tsx` of its own: four blocks, rebuilt after the design system's names, with an expiry date in the header. Now the mirror of `packages/marken` lies in it, file for file: Kopf, Liste, Karte, Formular, Meldung and Menue, plus `index.ts`, `fassung.ts` and `marken.css`. Word for word, because a mirror whose header somebody rewrites can no longer be held against its source. The import goes through `@marken`, the same alias under which the device's interface knows the library: the same source runs here and there.
- Next to the mirror lies `mirror.json` with version, source, date and a hash per file, and `node .ara/tools/marken.mjs` watches over it. It asks three questions: does every file match its hash, does the mirror stand at the source's version, and is it complete. `--sync` pulls the apps up, and only those: the scaffold is version controlled, and a tool that changed it in a partner's clone would leave a dirty working folder behind. `/init` asks the guard, from this version on as a step of its own. The source is the mirror of the product; as long as that does not bring `packages/marken` along, the kit's scaffold takes its place, because it is what `--new` would have laid down. The scaffold is never its own source.
- The scaffold uses all six blocks. The list of items is a data list out of `Liste` and `ListenEintrag`, the selected item stands as a `Karte` below it, and which one that is stands in the search query instead of in the page's state. Beside it a sidebar with the views and paths: above 900 pixels a column, below it the same content in the `Menue` over the page.
- New in the knowledge: `.ara/knowledge/design-system.md`. Which six blocks there are and what matters about each, how a page comes out of them, and what is forbidden: no colour of your own, no block of your own beside an existing one, change nothing in the mirror, no second threshold. Plus a table of what each of the guard's findings means.
- A clone that versions its own work was not foreseen. In four places the kit asked "does git track this file" and meant "did it come with the kit". For a partner's clone that is the same thing, for an operation that keeps its own devices and apps it is not: three checks of the self-test fell, and `--plan-aktiv` refused in the middle of the work. The new field `versioned:` in the profile names the folders that belong to this clone and separates the two questions. Empty still means: none, and then everything is as it was.
- Without a mirror nobody said how to get one. The sentence about the verification level and the header of the generated `design.css` now name `node .ara/tools/mirror.mjs --refresh`.
- In the company branch the kit key was called "Ara-Kit Partner" on the device: `business/company.md` does not exist there, and the expression fell back to its last branch. The name now comes out of the profile if there is no company head, and without any statement at all the key is called "Ara-Kit" instead of something invented.
- `start_password_ref` only stood in the file after an installation. A device on which Arasul was already running never got it, although `--admin-login` logged in with exactly that entry. If the entry lies in the store, the name now stands in the file.
- In the company branch `/init` counted `invoice` and `invoice_tool` as a gap although it empties them itself, and the answer-file path said "nothing is missing" although fields stayed empty. Both stand right now: the other branch's fields do not count, and the run with `--answers` ends with the same line as `--show`.

## 0.16.0 (2026-08-29)

Contract: up to 3

- The scaffold of an app now stands on the same stack as the device's interface: Vite, React 19, TypeScript, Tailwind 4, `react-router`, TanStack Query. Until now it was React out of a script tag with hand-written CSS, and a partner who had seen Arasul's interface found nothing in it that he recognised. `npm run build` runs `tsc --noEmit` before the bundler, so a type error stops the build instead of arriving on the device as an empty page.
- The scaffold does not know its own path and must not. A device delivers an app live under `/apps/<id>/` and in staging under `/apps/<id>/test/`, so `react-router` gets its base at runtime out of the document's address, and the assets stay relative. An absolute build pointed from staging at the live version, and nobody would see it on the page. It follows from that that the routes stay one level deep; that stands in the header of `rahmen/basis.ts` and in the app's README.
- Who is logged in the app now reads out of `api/me` and holds it as a context with the role. That way is the platform's and stands in its contract, so that even an app without a backend can show its user. The backend of the scaffold no longer returns the logged-in person in its own situation route: two sources for the same thing were one too many.
- The theme comes from the device. The app reads `data-theme` on the parent window and listens for changes, so whoever switches in Arasul sees the app go along; without a frame the operating system's setting applies. `design.css` therefore now carries one block per theme instead of only a media query, and the values for all three come out of the mirror. Next to it lies `marken.css`, mirrored from the product's design system: it gets replaced, not written on, and rules of your own belong at the end of `stil.css`.
- The backend of the scaffold follows the port pattern. `server.mjs` does HTTP, `kern/vorgaenge.mjs` does the cases and knows two connections and nothing else of the world, a store and a device. One store per entity, and in it the only SQL for it. The store is SQLite out of Node itself, without a package next to it, with its state in `pragma user_version` and one file per migration; a migration that has run does not run again. What lies in it survives a restart of the container and not the next deploy, because a device gives an app no data folder of its own, and that stands in the app's README.
- `--check` now also checks the build. Into the package goes the result of `npm run build` and not the folder in front of it; that stands as a rule in every device's contract and was checked by nobody. If `package.json`, `src/` or a `tsconfig.json` still lie in the frontend of the package, the tool stops before the device: deployed, the browser would get an `index.html` pointing at `/src/main.tsx`, and the human in the frame would see an empty page with no hint of why.
- Placeholders were replaced in nine kinds of file and not in `.ts` and `.tsx`. Every app out of the scaffold would have carried `{{name}}` in its interface. Now they are in the list too.
- What the browser leaves behind, `.playwright-mcp/`, is out of version control. It comes into being as soon as Ara uses the browser, and without that line the working folder of every kit repository was dirty afterwards.

## 0.15.0 (2026-08-29)

Contract: up to 3

- An app out of the scaffold started no run. Measured on 29.08.2026 against a played device that names its values in its contract: the POST on the app's item route answered 201, `vorgang.lauf` stood at `null`, the item at "ohne entscheidung" with the sentence "this device has given the app no interface", and the device had not heard a single call in all that time. The approval step was not refused, it was skipped, and because the item looked like one without Arasul, nobody looked in the right place for three explanations.
- The cause stood in the scaffold's backend: six values that are agreed between kit and product stood there out of somebody's head. `ARASUL_API_URL` and `ARASUL_API_SCHLUESSEL` as the names of the two values the device puts into the container, `x-api-key` as the header for the key, three paths without the prefix of the outer interface. None of them stands in the contract, none in the mirror. If the app does not find the two names, address and key stay empty, it never calls at all, and it takes that result for a device without Arasul.
- The scaffold now knows none of those values. The kit reads them at deployment out of the one device's contract and puts them into the package as `backend/arasul.json`: the names of the two environment values, the header for the key and the three ways, each one only after the device names it in its own endpoints. `--check` prints that beforehand and lists what this device does not promise. In the clone the file lies empty, and it goes into the image, otherwise the container would not see it.
- No silent `null` any more. If an item stays without a run, the reason stands at it, and "without Arasul" stands there only when the device really gave the app nothing. An empty environment value, a way the contract does not carry, a status the device returns, an answer without a number: every case gets its own sentence, at the item, in the app's situation route and once in the container's log at start.
- The scaffold no longer pins itself to one shape of answer either. Any answer of the 2xx class is accepted instead of exactly 202, the run number is read whether it stands bare or in an envelope, and the approval for a run the app looks for in the list of its own approvals instead of over a query parameter no contract names.
- The self-test carried the fault along. The played device answered exactly what the scaffold guessed: the same names, the same header, the same paths, 202 and the number without an envelope. What that proved was that the scaffold agrees with itself. It now hands out names of its own, a header of its own, puts its ways under the prefix of the outer interface and answers 200 with an envelope; next to that come three checks: that none of those values stands in the scaffold's source any more, that the arrangement arrives in the package, and that a frame that stands but yields no run does not pass as "without Arasul".

## 0.14.6 (2026-08-29)

Contract: up to 3

- A fresh clone from GitHub failed its own self-test. Measured on 29.08.2026 at 01:05: `git clone`, then `node .ara/tools/selftest.mjs`, and the first command a stranger runs said "the kit is not reliable in this state". Two checks were red, both because the self-test read a calendar date out of `toISOString()`, and that counts in UTC. In Central Europe between 22:00 and midnight UTC is still on the day before: a maintenance contract set up "in ten days" was read back as nine, and the service description looked for its paper under yesterday's date. In the worktree the same state was green, because nobody measured there at night.
- A calendar date in the kit is now the day the human in front of the computer sees. `day(offset)` in `.ara/tools/lib/kit.mjs` is the one place where a date comes into being, `today()` is `day(0)`, and both count in local time. The step over the date parts instead of over milliseconds also holds on the days of the clock change, when a day does not have 24 hours.
- `addDays` in the invoice and the build time of an app went the same way through UTC. Both now count locally, like every other date in the kit.
- Two checks against it happening again. One nails the dates down at fixed points in time, among them the measured failure itself, so that it does not depend on when the self-test runs. The other rebuilds a blank clone in a throwaway folder, only what is in version control, without profile, mirror or device file, and runs the whole self-test there.

## 0.14.5 (2026-08-28)

Contract: up to 3

- A refused login because of too many attempts (429) read as if the field names were wrong. The device counts logins, ten per fifteen minutes, and every run of `check-docs.mjs` knocks there once as well. It now gets its own answer: wait, then the same call again.
- The portal route in `device.md` stood there without its host, as `GET /api/download`. The documentation self-test therefore held it against the device, where it does not exist, and reported the kit's knowledge as wrong. It now names its host, and all 20 routes of the knowledge exist at a device with 0.3.0.

## 0.14.4 (2026-08-28)

Contract: up to 3

- The self-test deleted device files that were not its own. After dry runs, which create nothing, it removed `devices/orin`, `devices/mac`, `devices/thor` and `devices/dgx-spark`, and those are exactly the names the kit's own knowledge recommends for a device without a customer. On 28.08.2026 every self-test run deleted the file and the runsheet of a freshly installed Jetson AGX Orin. It now compares the state before against the state after instead of cleaning up, and a check of its own forbids deleting anything under `devices/`, `customers/` or `apps/` that the self-test did not create itself.
- `--admin-login` could not work against a real device. Every answer without a `data` envelope was thrown away in `call()`, and the login of product 0.3.0 answers without one: the kit said "no credential in the answer" while it stood there. The answer now carries `body` next to `data`.
- The fields of the login were called `benutzer` and `passwort` in the kit's fallback. Measured on a Jetson AGX Orin with 0.3.0: the device refuses those with a validation error and takes `username` and `password`. The fallback now says what was measured. What the artifact says still beats it, and what stands in the call beats both.
- `--login-user-field` and `--login-password-field` pass the two field names in the call, and the refusal names them. Before, the error said which fields it had called with and offered no way to pass different ones.
- The fake device in the self-test answered the way the kit hoped, with the credential inside a `data` envelope. It now answers the way the real one does, and the envelope case is checked next to it.

## 0.14.3 (2026-08-28)

Contract: up to 3

- "What the installer could not do" left out exactly what it exists for. Measured on a Jetson AGX Orin, first real installation: the list stopped at twelve lines, and the twelve were the noise. `SSH-Hardening fehlgeschlagen`, `Firewall-Setup fehlgeschlagen` and `must be run as root` came later in the output and fell off the end, and the device went through as finished, without hardening and without a firewall. The same warning with a changing timestamp now counts as one line, refusals come before warnings when the list has to cut, colour codes are stripped, and what was cut off is said with its number.
- The self-test measured that on six lines of made-up output, where nothing can crowd anything out. It now measures it a second time on the volume in which it really occurs.
- Three checks measured the working directory instead of the kit, and they went red on any computer that had installed once: the mirror is the product's artifact, fetched and never written by the kit, and it carries dashes, links to its own files and commands of its own. Dashes, links and commands now stop at `.ara/mirror/`.
- `Spiegel holt und packt aus` passed its token through the process environment, and that comes last in `getSecret`. With a real token in the keychain the refused case never happened. It now runs against a redirected `.env`, and then only that counts.

## 0.14.2 (2026-08-28)

Contract: up to 3

- A secret went into the macOS keychain and was not there afterwards. `security add-generic-password -w` asks for the value twice, for confirmation, and whoever sends it once over the pipe gets "passwords don't match", an empty entry and status 0 nevertheless: the kit reported success and had stored nothing. Found while measuring acceptance A2 on a Jetson AGX Orin, where the download token was the empty entry and the installation was unreachable because of it. The value now goes in twice and is read back afterwards, and a value that does not read back the same is an error and not a stored secret. It would have hit the start password and the kit key too, and both are named exactly once.
- The self-test writes into the real keychain once and reads back, under a name of its own that it clears away again, because an entry that exists is not an entry that is right.
- `Ein frischer Klon spricht Englisch` measured the working directory instead of the kit: the English case ran in the real kit, and that has a profile as soon as somebody has called `/init` once. Both cases now run in a throwaway clone.

## 0.14.1 (2026-08-28)

Contract: up to 3

- `--compose`, the way onto a device without Arasul, writes into the marker like every other way to a device, as `compose` and not as staging or live. Found while measuring acceptance A3 on a Jetson AGX Orin: the app was answering at `http://<device>:8080/`, and `node .ara/tools/app.mjs --app <name>` said the kit had deployed nothing yet. `lastStand` counts a compose slot, the situation line names it with its version, its time, its address and the sentence that Arasul is not there. The steps stay as they were: `--check` and `--deploy` are still what comes when the device gets Arasul.

## 0.14.0 (2026-08-28)

Contract: up to 3

- The way to buy Arasul hangs on `/device`, and there is no command for it: no command called kaufen or licence. When the verdict is supported, nothing of Arasul runs and no token is stored, the tool says so under "Next steps", with the link `https://www.arasul.de/kaufen`, and the question whether to install runs through the interview tool. Account and token the human fetches there themselves: an account is free and brings exactly one free device token for personal use, every further installation is bought, commercial use needs the licence at 3,000 euros net. The facts stand in one place, `.ara/tools/lib/licence.mjs`, and in `.ara/knowledge/device.md` under "The token"; the story of five tokens per partner from the portal is gone from every sheet and every tool.
- The pasted token goes in over the pipe, never as an argument: `printf '%s' "$TOKEN" | node .ara/tools/device.mjs --licence --store`. The tool checks the form, `ara_` and 32 hexadecimal characters, asks the portal with `pruefen=1` without fetching the artifact, stores it under `ARASUL_TOKEN` and says which file to install on: one fitting file is named with its call, with several the tool asks for the interview, with none it points to `/device`. A refused token comes back with the portal's reason and nothing is stored. Somebody who asks about buying without a device gets the same way, `node .ara/tools/device.mjs --licence`, and `sales.md` says as much.
- The self-test plays the portal and holds all of it: the form, the refused token, the stored one, one file, two files, a running device that is no target, the buy block on a supported device without a token and the plain call with one. `ARA_ENV_FILE` redirects the `.env` for exactly that, then only it counts.

## 0.13.0 (2026-08-28)

Contract: up to 3

- The root of the repository holds one README, the one GitHub shows. Its German half lies under `.ara/README.de.md`, linked in the first line, and the self-test knows the place: the pair is still counted, only the second half's location stands in the list explicitly. The rules for the document check moved to `.ara/.markdownlint-cli2.jsonc`, the call carries the path: `npx --yes markdownlint-cli2@0.18.1 --config .ara/.markdownlint-cli2.jsonc "**/*.md"`.
- The clone brings no app any more. The reference app under `apps/urlaubsantrag/` is gone, together with its exception in `.gitignore` and its plan; `apps/` belongs to the user entirely. What it showed now stands in the scaffold under `.ara/templates/app/`: an app made with `--new` files an item, starts the flow `freigabe`, stops at the approval, a human decides in Arasul, and afterwards the item stands as approved or rejected with the name of the one who decided and the sentence the flow wrote. Without Arasul the item stays without decision and the page says so. The self-test runs exactly that against the scaffold's backend, with a played device.
- The scaffold's interface is built from six building blocks with the names of Arasul's design system, head, list, card, form, message, menu, in `frontend/src/bausteine.jsx`, with the rules in `stil.css` and the values in `design.css` from the mirror. The page in `app.jsx` is only assembled from them, so that whoever builds on takes a block and does not write a second card next to the first. The blocks from the product itself, `packages/marken` from phase D7, are not enclosed yet: that needs the mirror and is the open item after this version.

## 0.12.0 (2026-08-28)

Contract: up to 3

- The Orin before it has a Linux is a guide with a check step per section, `.ara/knowledge/flash-orin.md`: the x86-64 host, the release package, the first user before the flash with `l4t_create_default_user.sh`, the recovery handhold, the flash, the network over the USB-C cable at `192.168.55.1`, and from there the kit by itself. Documented, not automated. Every step names whether it comes from NVIDIA's documentation for release 36.4.4 or from a running Orin, and nothing in it is claimed as verified: the test device was not flashed for it. The self-test holds that every section carries a check step.
- From the running Linux onwards the kit works by itself, and the piece after the installation is the self-healing: `node .ara/tools/heal.mjs --device <device>` starts what of Arasul does not run, one container at a time, checks that it took effect and records every step in the device file under Prüfungen and in `interventions.json` next to it, with the state before, the state after and the way back as a command. `--undo <id>` runs exactly that way back and proves that the state before is there again. `--plan` says what it would do and changes nothing.
- Three limits, in the code and in the self-test: only containers of the Arasul directory tree, never the bootloader or the system, and only what has a way back. A container outside the tree stays as it is and stands in the report as such. A container that runs but reports unhealthy would need a restart, and a restart has no way back: the kit asks instead, with the container's last log lines. It asks only when it gives up.

## 0.11.0 (2026-08-28)

Contract: up to 3

- `/device` recognises a device without being told anything about it. It reads what the device says about itself, vendor from `/sys/class/dmi/id/sys_vendor`, model, architecture, running system, reachability, and prints every one of them with the place that gives it.
- Which hardware the kit knows now stands under `.ara/knowledge/devices/`, one sheet per device, in both languages, for Orin, Thor and DGX Spark. Every sheet carries the date it is from and where its knowledge came from, and nothing is researched at runtime. A new device is a new sheet and no longer a new line in `lib/device.mjs`.
- Before every run, and a second time before every intervention, `/device` says how well the profile is backed: the field `verification` from the platform catalogue of the product, read from the mirror. `live` means verified on real hardware, `emulation` means only checked under emulation, `follow-up` means built from manufacturer documentation. Without a mirror the kit says that it cannot read the level, and it guesses none.
- The catalogue profile lands in `device.md` only when the mirror really carries it and the memory fits the variant. `orin-64` on an Orin with 32 GB would be a promise about memory this device does not keep.
- `--probe <file>` is the dry run: findings from a file instead of from a device, same recognition, same profile, same verification level, but nothing gets written and nothing gets changed. It refuses `--install`, `--deploy-key` and `--admin-login`. That is how the self-test carries Thor and DGX Spark, and neither of them is thereby verified.
- On a computer that does not carry Arasul the run ends helpfully: which devices carry it today according to the sheets, that questions about Arasul need no device, and a calm sentence on the licence. The kit is under the Apache licence 2.0 and stays usable without Arasul.
- `.gitignore` anchors the user folders at the repository root. Without the leading slash `devices/` also excluded `.ara/knowledge/devices/`, and then the device profiles would not have arrived in a clone.

## 0.10.0 (2026-08-28)

Contract: up to 3

- English is the kit's main language, German is equivalent and complete. Every document exists as a pair: `x.md` is English, `x.de.md` is German, for the README, the persona, the knowledge, the commands and the scaffolds under `.ara/templates/`. The self-test counts the pairs, so neither language can quietly fall behind.
- `/init` asks the language in the first round with questions, together with the fork between partner and company. The answer stands in `business/profile.md` as `language: de|en`, and out of that field every tool reads which language it prints in. In a fresh clone, before there is a profile, English applies.
- `commands.mjs` copies the command in the language of the profile, `--language` overrides that for `/init`, which creates the commands before the answer stands in the profile. What lands in `.claude/commands/` always keeps the plain name.
- Tool output stands as an `t(en, de)` pair at the place where it comes into being. The German branch carries the wording the kit had before, word for word.
- `--help` carries both languages in one header block, separated by `=== deutsch ===`. That keeps the property the header help exists for: it cannot drift away from the explanation.
- The kit positions itself as a self-hosting tool for any machine reachable over SSH. Arasul is a section of its own in the README instead of a precondition.
- Legal notice under section 5 DDG in the README, linked from the first line. The paperwork under `.ara/vorlagen/` and the evidence under `.ara/nachweise/` stay German: they are legally binding text for the DACH market.
- `.ara/commands/alle/` is now called `all/`, and `/kalkulation` is now called `/calculation`. The retired command stands in `RETIRED` and gets cleared away at the next `--apply`.
- The number range in `business/invoices.md` carries its schema in English (`## Assigned numbers`, columns `Number | Date | ...`). A range that was created earlier keeps its German names, both are read, and the tool writes into the heading that stands in the file.
- The skills under `.claude/skills/` and `.env.example` are English. They are instructions to Ara or to whoever opens the clone, they get loaded under exactly one name, and they stay in one language like `CLAUDE.md`. The skills were also still called `kalkulation`, `diagnose`, `erweiterungen` and `verkauf`; now each is called like its folder.

## 0.9.1 (2026-08-28)

Contract: up to 3

- The administrator's start password comes back out of the kit without becoming visible. `node .ara/tools/device.mjs --name <device> --admin-login` logs in on the device and prints the session, `--token` gives only the credential. Route and user name come from `arasul-release.json` when the artifact names them, otherwise from `--login-path` and `--login-user`, and the tool says every time where it got them from. The route runs along the interface and not over SSH, so it needs neither a login name nor a key and takes the address from `address` or `api_base`.
- `secrets.mjs --show` lists every name the kit assigns, not only the kit keys. The start password used to sit there under `ARASUL_START_<device>`, and this sheet did not name it.
- The installer's output is read along instead of passed through, and masked while doing so: kit keys and start passwords no longer cross the screen in plain text. The sentence "plain text is not displayed" is true again.
- New at the end of `/device`: **what the installer could not do.** Its refusals, a failed SSH hardening or a firewall setup without root rights for instance, stand together afterwards and in the file, instead of drowning in several hundred lines.
- After an installation of its own the file carries `tls: selfsigned`. The device issues its certificate from a device CA of its own, and the first call against the interface otherwise failed at `SELF_SIGNED_CERT_IN_CHAIN`.
- The kit reads the version of the artifact out of `arasul-release.json` when no `VERSION` file comes with it. Mirror, device file and the folder name on the device otherwise said "unknown" although the number lay next to it.
- `/app` knows without `--device` what it sent to a device itself: which version stands in staging and which is live, per app and device. If the built version is live, `--check` and `--deploy` do not get suggested again, but the plan and the README.
- The reference app's plan can no longer be moved: `--plan-aktiv` and `--plan-erledigt` refuse every plan that lies in version control. The mirror keeps its `.gitkeep` when unpacked. Both made the fresh clone dirty.

## 0.9.0 (2026-08-28)

Contract: up to 3

- The installer is called the way the artifact says: the entry point comes from `arasul-release.json`, not out of the kit's memory, and it gets a start password and a network name. Only then do network name, version, start password and the first output come into being on the device. If the artifact names no entry point, the kit stops instead of guessing.
- The kit rolls the start password and puts it into the secret store. The device file carries only the name of the entry, in `start_password_ref`, and the network name in `net_name`.
- The artifact gets pushed to `$HOME/arasul-<version>` and no longer to `$HOME/arasul`. Otherwise the kit found its own package at the next run and took it for an installation.
- The trace search distinguishes three situations instead of two: the platform runs, only remains lie there, or there is nothing. Installing over remains happens only with `--despite-traces`, and that belongs confirmed beforehand.
- Everywhere the kit packs or unpacks, macOS's `._` companion files stay out. 1124 of them went to a device with an artifact, and Traefik fell over one of them.
- `secrets.mjs --set` takes the value from standard input when no terminal is attached. Without that a token stayed "missing" in a non-interactive session.
- Every tool answers `--help` with its header help and does nothing else. Before that `device.mjs --help` ran a device check and `mirror.mjs --help` loaded the mirror.
- New: `node .ara/tools/mirror.mjs --docs` shows which manuals came with the artifact. The knowledge for `/device` and `/maintain` names the way to the first employee and the first permission through it, without a browser too.
- `.env.example` no longer sends anybody to `/start`. That command has not existed since E1.

## 0.8.0 (2026-08-27)

Contract: up to 3

- New command `/invoice`, in the partner branch only and only with `invoice: yes` in the profile: the invoice comes into being out of the offer in the customer file, gets its number from the number range and is printed as a ZUGFeRD PDF. Inside the PDF the invoice sits once more as `factur-x.xml` under EN 16931, so that the customer's accounting reads it in instead of retyping it.
- The mandatory details under section 14(4) UStG are a checklist that goes red before the print. If one is missing, nothing gets printed: an incomplete invoice does not entitle the customer to deduct input tax, and that shows up at their end.
- The number range lies in `business/invoices.md` and belongs to the partner. Sequential per year, without a gap, without winding back. A discarded invoice is cancelled, not deleted, and its number stays assigned.
- One document, one truth: the numbers in the XML come out of the same table that gets printed. The result is checked against the business rules of EN 16931, and the self-test says what stays unchecked.
- The customer file now carries the address in `street`, `postcode` and `city`, plus `country` and `vat_id`. An invoice needs them individually, an offer anyway.
- `pdf.mjs` no longer prints frontmatter. A document carries its machine-readable fields in the header, and those are not a line for the customer.

## 0.7.0 (2026-08-27)

Contract: up to 3

- The knowledge is cut to the platform services: `.ara/knowledge/platform-services.md` describes login, permissions, flows, the AI interface with a key and the route for outside tools, plus the backup and what is missing without Arasul. As a procedure, without a single copied product value.
- New tool `check-docs.mjs`: it reads every route that stands in the kit's knowledge and checks it live on the device with `--device`, with the device's own endpoint list as the yardstick. What no longer exists there shows up before a partner works along it.
- New tool `service-description.mjs`: the service description comes into being with values from the device, software version, contract version, models and apps, every value with its source in the document. What stayed unmeasured stays a placeholder and gets named.
- `/maintain` reads along which models lie on the device, found through the contract and not through a guessed path.
- The version of the kit has a number. `/init` names version, what is new and the compatibility with a device, instead of only showing a list of changed files.

## Before 0.7.0

Earlier versions carried no number. What happened before 0.7.0 stands in the kit's git history, here
the sequence of the finished phases:

| Date | Phase |
|---|---|
| 2026-08-27 | E6: the customer has devices, the offer calculates from the sheet, maintenance measures on the device |
| 2026-08-27 | E5: `/app` builds an app from the scaffold and stops it until a human decides |
| 2026-08-27 | E4: the kit understands contract versions, packs flows along, finds the interface behind a tunnel |
| 2026-08-26 | E3: `/device` creates the file, checks SSH, recognises hardware and delivers a verdict |
| 2026-08-26 | E2: `/init` with the fork between partner and company |
| 2026-08-26 | E1: layout, `/init` instead of `/start` and `/update`, the paperwork under `.ara/` |
