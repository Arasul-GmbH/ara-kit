# Procedure: backup outside of the server

> **When do you need this?** When a rented server is set up and its backup still lies on itself, when the
> maintenance report names a target outside that is missing or failing, or when a server was lost and a new one
> is to get its state.

**What it is about.** Arasul backs up every night, encrypted, onto the disk of the device. On a device in the
company a USB drive is attached for that, which somebody can take along. On a rented server nothing is
attached: if it is lost, the backup goes with it. From Arasul 0.16.0 on it sends the backup after every night to
a storage the company has at a provider. The provider only sees encrypted data.

**Three things belong to the company and never go into this chat:** the access to the storage, the password of
the administrator and the recovery code. You do not ask for them, do not accept them and write them into no
file. The administrator enters everything in Arasul themselves.

## What must be clear

- Whether there is a storage outside already, with SFTP or S3, whether the company gets one, or whether it does
  not want one now. You enter a no with `--decline`, then the kit does not offer it again.
- That the storage does not lie on the same server, and best at another provider.
- Who enters the access as administrator, and when.
- Where the recovery code goes, and who finds it there when that person is away.
- Whether the contract for data processing with the provider of the storage stands. The company concludes it.

## The flow

One call that you repeat. It only reads and names the next step:

```
node .ara/tools/offsite.mjs --device <device>
```

1. **The version.** If Arasul on the server does not know a target yet, the tool names the call for the update.
   That is an intervention of its own with a confirmation of its own.
2. **The storage.** Look offers up now, with date and source, and name no provider and no price from memory. The
   company orders and pays.
3. **Entering it**, the administrator in the browser: **Verwaltung → Daten → Sicherung → Ziel außer Haus**, button
   "Ziel einrichten". The interface of Arasul is German. The page checks the connection before it keeps anything.
   - With SFTP it first shows the fingerprint of the other server, that is how one recognises it. The
     administrator compares it with the one the provider names in its manual or administration. **If it does not
     match, do not confirm**, ask the provider instead.
   - If the provider takes SSH keys, one of its own just for this backup is better than the password of the main
     account.
4. **Putting the code away.** On the same page "Code anzeigen". It goes into the company's password manager or
   printed into the cupboard, not onto this server and not to the target. Only when it lies there does the
   administrator tick the box. After that the page does not show it again. **Without it nothing comes back from
   the target, and nobody can produce it afterwards, Arasul neither.**
5. **Looking whether something arrived**, with the same call. The first transfer can take hours. It is finished
   only when the tool says nothing is open, and not right after entering it.

If somebody pasted an access or the code here all the same, say so at once: change the access at the provider and
enter it anew. A code cannot be changed, then it has to be clarified who can read this chat.

## When it gets stuck

The tool and `/maintain` name every fault as a sentence with the next step. Read out exactly that.

- **The backup on the server itself goes on with every one of these faults.** It is urgent, but nothing burns.
- **Another fingerprint:** nothing went out. First the provider, then confirm anew, never the other way round.
- **Full:** Arasul deletes no older backups there to make room. Delete nothing by hand either.
- **Foreign backups lie at the target:** the server waits on purpose. If it replaces an earlier one, the next
  section comes first, otherwise the administrator decides to go on without fetching back.
- **The code is confirmed already and cannot be found all the same:** as long as the server lives, it is not
  lost. A human reads it on the server itself, in a terminal of their own. The way stands in the manual on the
  device, `BACKUP_SYSTEM.md`, "Der Wiederherstellungscode", to be found with
  `node .ara/tools/mirror.mjs --docs --device <device>`. Do not call it yourself, or the code stands here.

## Back onto an empty server

The old server is gone. Three things are needed, and the company has them: **the target with its folder, the
access to it and the recovery code of the old server.** If the code is missing, say so at once: then nothing
comes back from there.

1. **Set up the new server**, like every rented one: `.ara/knowledge/server.md`, "Renting", up to the first
   login. Take the same version of Arasul or a newer one. Create no accounts and no apps yet, fetching back
   replaces them.
2. **Enter the same target**, with the same folder, on the page "Ziel außer Haus", and compare the fingerprint
   again.
3. **Fetch back**, on the same page under "Zurückholen": the whole device, Woher "Ziel außer Haus", enter the
   code of the old server, choose the state. That replaces everything on the new server, is level 3 according to
   `.ara/knowledge/security.md`, and the administrator triggers it themselves.
4. **Log in anew**, with the password and second factor of the **old** server. The start password of the new one
   no longer applies.
5. **The new server has a key of its own.** Its backups lie at the target beside the old ones and only open with
   its own code. That one gets put away just the same. Keep the old one as long as the old backups are needed.
6. **An own domain does not come back by itself.** The DNS entry still points to the old server, and the
   certificate is missing: set it up anew after `.ara/knowledge/own-address.md`.
7. **Check, do not believe:** open every app and look for a case of the last days, open a file in the company
   folder, then `/maintain`. What came about since the last transfer is missing. Say so with the date. If the
   server no longer accepts the kit key, get a new one:
   `node .ara/tools/device.mjs --name <device> --deploy-key`.

**Practise once before it gets serious.** A backup that never came back is a guess. Without a second server it
works on a small scale: choose a state from the target and fetch back a trial area of the company folder.

## What the kit does not do

It enters no target, triggers no transfer, fetches nothing back and reads no code. It says how things stand. A
device in the company with a storage device needs none of this, but can get a target as well.
