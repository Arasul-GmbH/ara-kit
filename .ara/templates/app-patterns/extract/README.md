# Pattern 6: read a document

A receipt comes in as a PDF or a photo, and the app makes fields of it: date, amount, issuer. What
the device reads, what a model sees and what you may promise stands in
`.ara/knowledge/app-professional.md`, "Reading documents and images"; here stand code and wiring.
It lays itself on pattern 2 next door under `documents/`. Index: `.ara/knowledge/app-patterns.md`.

**The files**: the log as third migration, one row per reading, its store can create and read, never
change or delete; the core `backend/kern/auslesen.mjs` with `SCHEMA` and `ANWEISUNG`, `pruefen`
against the schema, `fachlich` for your own rules; the routes; the page with the document in the
viewer, the fields beside it, the defects above, the log below.

**Wiring**: `node .ara/tools/app.mjs --app <app> --add-pattern documents,extract`, then `--build`. The call to the device stands in the scaffold, `geraet.auslesen` in `backend/arasul.mjs`:
the way out of `arasul.json`, the file as a form with the schema, back come fields, model, duration
and whether the text recognition ran, and the human goes along for the device's log. **A long
reading is fetched, not lost**: if the model still computes after the device's wait, the scaffold
fetches the result on `wege.dokument_abholen`, and it sends at most as many readings at a time as
`warten.gleichzeitig` in `arasul.json` allows (written from the contract's `last`), one without a number. **No route and no model name stands in the
pattern**, the self-test holds it to that. A photo can also go to an
image model itself: `geraet.fragen` with `bilder`, how stands in `--contract` under `bilder`.

**Local, over a provider, without AI: the same pattern.** It asks the device what it computes with
before a document leaves the app. With local AI everything stays on the device. Over a provider it
reads only when the plan says "ja" (section "AI over a provider", in the app `backend/kern/ki.mjs`),
and the page names the provider before the click. Without AI the form stands open. **The fields can
be entered and corrected by hand in every mode** (`POST dokumente/<id>/felder`): the same checks, a
new row in the log with "von Hand" in place of a model, and what the model read stays below it.

**Replace `SCHEMA`, `ANWEISUNG` and `fachlich`** with what your customer reads. A flat schema with
`required` is the most reliable; a field the model would have to guess is better left out, and the
instruction says so. Every field carries a `title` the page shows, `ARTEN` says date or amount.
Whoever discards a reading triggers a new one: the log keeps every one, and for a document that
does not exist and has no log it answers 404.

**Checked**: the self-test against a played device, fields, a defect at the tax rate, no fields, a
device error, the log after the document went, a reading fetched after a 202, six at once, the three modes and the entry by hand; the Orin
on 26.09.2026 with a probe out of the scaffold, pattern 2 and this one: six photos at once, all six
read, one after the other. The customer's model and real receipts you check on their device.
