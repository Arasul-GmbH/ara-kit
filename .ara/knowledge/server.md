# Procedure: where Arasul runs

> **When do you need this?** At `/device`, when there is no server yet, when the verdict is not
> "supported", or when an installation on an untried device stops.

## The question comes first

```
node .ara/tools/device.mjs --where
```

The tool checks the computer the kit runs on and lays out one question: a server is there, rent one,
buy one, or through Arasul. **Ask it even when this computer would do.** A Mac or Windows is a
workplace, not a server, and a Linux laptop goes home with its owner in the evening. After the answer,
`--where have`, `rent`, `buy` or `arasul` says what follows.

**What a server needs** the tool prints with a date. The numbers stand in `.ara/tools/lib/device.mjs`
and are provisional: the installer on the device has the last word.

**Language models on the device are a second question**, and it only comes up where the graphics carry
them. Without them everything runs except the models: AI steps then use a provider the company chooses
itself, and the contents of such a step go there. The device never switches from local to a provider by
itself.

## The five verdicts

| Verdict | What it means | What you say |
| --- | --- | --- |
| `supported` | a sheet under `.ara/knowledge/devices/` says so | continue with the installation |
| `fits` | a 64-bit Linux on x86, nothing in the way | it fits, nobody has tried it on exactly such a device |
| `adapt` | another 64-bit Linux (ARM, a Raspberry Pi, an announced device), or an open point | it can work, it can fail; the way is "Adapting" below |
| `workstation` | a Mac or Windows | build here, run elsewhere: `--where` |
| `unsupported` | no 64-bit Linux | another computer is needed |

**Never say "supported" for `fits` or `adapt`.** The human decides, and they decide on the true sentence.

## Renting

A freshly rented server usually has only `root` and a public address. That is enough for the kit: the
installer sets up the user, the kit the private network. You create neither by hand.

**Before renting:**

1. **Look up offers now**, with date and source. Never name a hoster, a price or a server type from
   memory. Take x86 first. The company signs the contract itself, including the one on data processing.
2. **Order with your public SSH key**, `.ara/knowledge/remote-access.md`, and with a current Ubuntu Server
   or Debian. Without a key nobody gets in after the installation, because it switches off the login with a
   password.

**Then four calls**, every change only after a confirmation. The first says what is due:

```
node .ara/tools/device.mjs --host <address> --user root --name <device>
node .ara/tools/device.mjs --name <device> --install docker
node .ara/tools/device.mjs --name <device> --install private-network
node .ara/tools/device.mjs --name <device> --install arasul
```

### The private network

The server stands on the internet, a device in the office does not. Arasul therefore only answers in a
private network, a closed connection between the server and the computers of the company. **Without this
network the kit stops before the installation.**

- `--install private-network` sets up Tailscale on the server and names a link. **The human logs in**, and
  if the company has no account there yet, it creates one itself. You create none, you enter nothing for
  them and you name no price. The tool names the steps one by one: go through them with the human, one after
  the other.
- **The same command again** sees whether the login went through, and names the private address.
- **This computer belongs in it too**, otherwise the kit cannot check Arasul after the installation.
- For a house with professional secrecy, say beforehand that an outside service brokers the connection,
  `.ara/knowledge/remote-access.md`.
- **The company already has a network of its own**, WireGuard for example: connect the server to it. If the
  kit does not see it by itself, name the server's address in it, `--install arasul --private-address
  <address>`. A network the hoster offers between its servers does not count by itself: it may be shared
  with strangers.

### The installation

The kit tells the installer that Arasul only answers in the private network and that it sets up an ordinary
user. If the fetched version does not know these switches, it stops before anything goes onto the device.
Afterwards it reads from the output what applies and writes it into the file: `access`, `api_base` with the
private address, `ssh_user` and `ssh_port`. `address` stays the public one and only serves SSH. **From then
on the kit addresses Arasul only under the private address.** Do not use `--keep-ssh` on a rented server: it
leaves the firewall out.

### The first login

The human opens the private address in the browser, on a computer in the private network, and logs in with
the user name and the start password, the kit names both after the installation. Arasul asks for a new one right away. Then check from outside, with a phone on mobile
data and without the private network, that no page answers under the public address.

### On request: an own address

**Staying in the private network is the recommendation for the beginning.** Once the setup stands and the
administrator has a password of their own, offer once that Arasul can also answer under a name of the
company: `node .ara/tools/address.mjs --device <device>`, procedure in `.ara/knowledge/own-address.md`. The
server then stands on the internet. Not before: as long as a start password applies anywhere or an
administrator has no second factor, the kit stops. Never switch the access by hand.

### The backup

**Outside of the server.** Arasul backs up at night, but onto the same disk. If the server is lost, the backup is
lost with it. Once the first login is done, lead on to a target outside:
`node .ara/tools/offsite.mjs --device <device>`, procedure in `.ara/knowledge/off-site-backup.md`. The
administrator enters access and storage in Arasul themselves, never in this chat. There also stands the way back
onto an empty server.

## Buying

Ask whether language models should run on the device, that decides the class of computer. Without them a
small x86 computer with an SSD is enough. Look up offers now. Before the money goes: enter what the data
sheet says into a file and let the kit judge it, `--name <name> --probe <file>`.

## Through Arasul

An inquiry, not a purchase: a consultation first, then the company gets the server or Arasul does, and it
gets set up. Ask only for what the inquiry needs, write it into `business/inquiry.json` and call:

```
node .ara/tools/device.mjs --inquiry business/inquiry.json
```

The tool shows the text exactly as it goes out and refuses unknown fields. **Without a yes it sends
nothing.** Show the text word for word and ask. After the yes the same call with `--send` sends exactly this
text to Arasul; if the file changed since, it shows it again instead. The confirmation comes by mail to the
address in the inquiry. If sending does not work, the text lands in the human's mail program and they send
it. Rather by mail from the start: `--open`.

## Adapting

For a device nobody has tried. Every step is a level 2 intervention, `.ara/knowledge/security.md`.

**Three places are allowed, and all lie beside Arasul:**

1. **Settings** that Arasul itself provides for, in its settings file.
2. **An addition to Compose** in a file of its own that overrides values. Which name Arasul reads for
   that, look up on the device.
3. **System packages** and system settings of the Linux below it.

**Never touched:** signed files, the licence check, the source of Arasul, its images. Whoever changes
something there has a device that takes no update any more. If it only works that way, it does not work,
and you say so.

**The loop, one change per round:**

1. **Clear the open points** the check names. They come before the first attempt.
2. **Try**: `node .ara/tools/device.mjs --name <device> --install arasul --untried`. If it fails, the
   kit writes `installation-report.md` beside the device file.
3. **Read the cause** at the first line that failed, not at the last one. No cause, no change.
4. **Look it up** in the documentation of the system or the manufacturer, with a source.
5. **Name intent, place and way back**, have it confirmed, change exactly one thing.
6. **Same command again.** Write change, result and way back into the report, under "What was tried".
   What did not help, you take back.

**When to stop:** the same cause after three rounds, a change that would have to go into Arasul itself,
or the human has had enough. Then:

- Say in one sentence what it fails at, and that this device does not carry Arasul today.
- Finish the report and have the human read it. It names neither address nor account; look for names of
  people and companies yourself. The human sends it, never you.
- Read out what the tool says about the refund, if it says something. Promise nothing beyond it.
- Offer the other way: `--where`. What was built stays, an app runs on the next server too.

**If it works**, it is still not "supported". Say that it runs on this one device, and note in the
runsheet what was changed, because the next update meets it again.
