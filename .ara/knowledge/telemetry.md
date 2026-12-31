# Technical feedback to Arasul

> **When do you need this?** When a code from the three free months is stored, when somebody asks what the
> kit sends, wants to switch it off, or wants to tell Arasul something in their own words.

Whoever starts the three free months agrees at the checkout that the kit may send technical data. **The kit
sends nothing on that account alone.** It shows the exact list of fields here and asks once. Only when both
have agreed does anything go out.

## The question

After `--licence --store --free` the tool prints the list and the question. Show the list completely, then
ask through the interview tool, with the two answers as the tool names them, and recommend neither. Then
`node .ara/tools/telemetry.mjs --yes` or `--no`. A no holds, you do not ask again. "enough" or no answer is
not a yes: nothing is sent.

If the code was stored without `--free`, or by an older kit: `node .ara/tools/telemetry.mjs --ask`.

## What goes out

After each step one report: the installation code, step, result, for an error one word from a fixed list,
the versions of kit and Arasul, and processor, memory class and system of the server. `--fields` shows every
allowed value. **Never names, addresses, paths, the wording of an error, or anything out of an app.** What
the kit does not recognise for certain is called `sonstiges`.

- It is sent from the computer of the person who builds, never from the company's server and never from a
  cloud session.
- It runs in the background. Without internet a report is dropped, no work waits for it.
- Arasul deletes it after twelve months.

## See, switch off, withdraw

| What the human wants | Call |
|---|---|
| Is anything being sent? | `node .ara/tools/telemetry.mjs` |
| Everything that was sent | `node .ara/tools/telemetry.mjs --sent` |
| Switch off, on again later | `node .ara/tools/telemetry.mjs --off`, `--yes` |
| Withdraw the consent at Arasul | `node .ara/tools/telemetry.mjs --off --final`, with `--delete` everything sent is deleted there |

**The withdrawal is final**: for this code nobody can agree again. The tool says so before it withdraws, and
you have it confirmed as a level 3 step. The free months, the download and the licence stay. A mail to
info@arasul.de withdraws it as well.

## Own words

Somebody wants to tell Arasul something: write their text into a file, then `--text <file>`. The tool shows
it exactly as it would go out. Point out names, addresses and paths in it. After the yes the same call with
`--send`; if the file changed since, it shows it again instead of sending. **Never write such a text on your
own and never send one nobody has read.**

## The end of the free months

Three weeks before the end the kit says once a day when they end and what applies afterwards. Pass it on to
the human in full. `node .ara/tools/telemetry.mjs` and `--licence` name the date at any time.
