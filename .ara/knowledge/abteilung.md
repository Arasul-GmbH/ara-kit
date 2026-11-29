# The department of an app: where the store lists it

> **When do you need this?** When `--check` shows a hint "Department:", when an existing app should
> move out of "Weitere", and when `/app` asks for the department.

## What it is, in plain words

The store of the device lists the apps by department: Einkauf, Produktion, Vertrieb, Verwaltung or
whatever the house calls its departments. An app says in `app.json` which one it belongs to. An app
without the field stays valid and stands under "Weitere".

## The field

| What | How |
|---|---|
| Field | `abteilung` in `app.json`, optional, a text |
| Form | a short name, at most 40 characters, not empty, no control characters |
| Since | contract 15. An older device refuses the package, so `--check` stops there |
| Value | the device only reads it. What the store does with it: `--contract` |

## Catching up an existing app

1. Ask who uses the app: "Which department is it for? Einkauf, Produktion, Vertrieb, Verwaltung, or another?"
2. `node .ara/tools/app.mjs --app <app> --abteilung <name>` writes the field into `app.json`.
3. Check: `node .ara/tools/app.mjs --device <device> --check <folder>` shows no hint "Department:" any more.
4. Roll out into the test version as usual. The change only shows in the store after it.

Use the same spelling for every app of a department, or the store shows two groups.
