# Procedure: An own address in the browser

> **When do you need this?** When a rented server runs in the private network and the company wants to open
> Arasul under a name of its own, such as `https://arasul.your-company.com`, without the certificate warning
> and without the private network on every computer.

**For the beginning the private network stays the recommendation.** Offer this way once, when the setup
stands, and do not push. Enter a no with `--decline`, then the kit does not ask again.

It is for a server on the internet. A device in the office behind the router gets no public certificate,
there `.ara/knowledge/remote-access.md` helps.

## What must be clear

- Whether the company wants it, after hearing what changes. The tool prints that, read it out.
- The name. Suggest `arasul.<the company's domain>`, the domain is in `business/company.md` or on the
  website. Never the whole domain and never `www`: the website is there.
- Who manages the domain and can create the entry. Often it is the agency that built the website.
- Who is an administrator, and whether each of them has their phone at hand now.
- Whether everybody keeps the recovery codes somewhere else than on that phone.

## The sequence

One call that you repeat. It only reads, says "done" or "OPEN" for every point, and for every open one the
next step:

```
node .ara/tools/address.mjs --device <device>
node .ara/tools/address.mjs --device <device> --domain <name>
```

1. **The version.** If Arasul on the server does not know own addresses yet, the tool names the call for the
   update. Offer it, it is an intervention of its own with its own confirmation.
2. **The DNS entry.** The tool names type, name and value. The human creates the entry at their own provider.
   **Never ask for access to it**, and accept none. If the name already points to something else, clarify
   first what that is: overwriting it can cost the company its website.
3. **The second factor, for every administrator, still in the private network.** After the password Arasul
   then asks for a code from the phone. The tool names who lacks it. As long as one is missing or a start
   password applies anywhere, nothing gets switched, and there is no option to skip that. From Arasul 0.23.0
   on the device itself says who lacks something, an older one the tool asks through the database.
4. **The yes.** When everything says "done", the tool prints what changes. Read it out and ask through the
   interview tool. That is level 2 along `.ara/knowledge/security.md`, except for one point that stays: the
   name then stands in public directories for good.
5. **Switch**, after the yes:

```
node .ara/tools/address.mjs --device <device> --domain <name> --open --yes
```

The server opens, the kit knocks from outside, only then does the server get the certificate, and at the end
the kit calls the address over the internet and checks the certificate in full. The file then carries
`access: public`, `domain` and `api_base` with the name.

**At the end a human checks** with a phone on mobile data and without the private network: open the page, log
in with password and code. The private network stays on, it is the way in if something is wrong with the name.

## When it gets stuck

At every stop the tool says what the cause is, what applies now and what comes next. Read out exactly that.

- **Port 443 closed.** Nearly always the hoster's firewall, in the hoster's administration. The kit notices
  before the certificate is requested.
- **No certificate.** The issuer allows only a few failed attempts. Fix the cause first, then one new
  attempt, never several in a row.
- **Certificate there, but Arasul does not answer under the name yet.** A device from Arasul 0.23.0 on reports
  that. Mostly Arasul is still starting: wait two minutes, then the same command, it uses up no attempt at the
  issuer. If it stays like that, `/maintain`.
- **Without a certificate the server is already open, the browser only warns.** Nobody is locked out. If the cause
  cannot be fixed the same day, recommend the way back.
- **Phone gone, no recovery code left.** On the server itself, after a confirmation and only when you know
  that the request really comes from that person. `<folder>` is the folder of Arasul on the server:
  `node .ara/tools/remote.mjs --device <device> --command "cd <folder> && ./arasul zweiter-faktor aus <user>"`.
  After that the password is enough, and Arasul asks for the new setup right away.

## Back into the private network

```
node .ara/tools/address.mjs --device <device> --back
node .ara/tools/address.mjs --device <device> --back --yes
```

The first call says what applies then, the second does it and checks from outside that nothing answers any
more. If there is no private network any longer, it stops, otherwise nobody would get in. If somebody named the
private address by hand, it applies again: from Arasul 0.23.0 on the device remembers it, for an older one it
stands in the file. The accounts keep
their second factor. The human deletes the DNS entry at the provider.

## Afterwards

- Every new administrator sets up the second factor at the first login, Arasul shows them nothing else before.
- The certificate renews itself. The first call above checks it at any time, also during `/maintain`.
- Whoever has not connected a company folder and carries a second factor needs a password of its own for it,
  from the settings.
