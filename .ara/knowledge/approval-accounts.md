# Two accounts for an approval: why the first run stops, and what to do

> **When do you need this?** When `--check` or `--deploy` shows the hint "a run with approval needs
> 2 accounts with access", when a form says "The device did not accept the case", and when the first
> case of a new app does not start.

## What it is, in plain words

An app that asks somebody to approve a case works with two people: one submits, another decides.
Whoever submits never decides their own case. A freshly rolled-out app is shared with nobody, so
at the start there is nobody who may decide. The device then refuses the start and names the reason,
word for word:

| The device says | What is missing |
|---|---|
| "no active account the app is shared with" (the submitter has no access) | the account that submits is not shared the app |
| "the circle is empty" | only the submitter has access, nobody else could decide |

The rule is the device's, not the kit's. The device's own manual says it (`--contract`, rules under
`freigaben`; the manuals: `node .ara/tools/mirror.mjs --docs --device <device>`). Also a rule that
names accounts (`freigabe.entscheider`) narrows the circle and never widens it.

## What the kit does

- **`--check` and `--deploy` hint, never stop.** If a flow of the app asks for approvals
  (`freigabe_anfordern`), they count the accounts with access, where the kit may read them: with a
  session as administrator and the way the device describes. Fewer than two: the hint names who has
  access and the call to share. Where the kit cannot read, the hint stands without a number.
- **The scaffold's form shows the device's sentence.** A start the device refuses with 400 reads
  "The device did not accept the case: <sentence of the device>" with what to do, instead of the
  general "The device refused the request".

## Giving access to two accounts

1. Ask who submits and who decides: two named people of the house, not the same one.
2. `node .ara/tools/app.mjs --device <device> --app <app> --share <account>` once per account (the
   kit asks for the administrator's password where it needs it, see `.ara/knowledge/security.md`).
   Staging is the default: `--stand live` after going live.
3. Check: `--check <folder>` shows no hint any more, and the first case starts.

Probe accounts of a house are not an answer: a test with `probe-` accounts proves the rule, it does
not replace the two real people.
