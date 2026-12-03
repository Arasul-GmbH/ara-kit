/**
 * Das Formular „Neu“ einer App aus der Vorlage folgt dem Plan.
 *
 * Der Abschnitt „Felder je Formular“ eines Plans ist eine Tabelle: Formular, Feld, Typ, Pflicht,
 * Beispielwert, Prüfregel. Bis 0.103.0 las sie niemand: das Formular der Vorlage blieb Titel,
 * Positionen, Fällig, was immer der Plan sagte (Fremdtest 3 nach Fremdtest 5, Hausverwaltung).
 * Dieses Modul liest die Tabelle, macht daraus `backend/kern/formular.json` der App, und vergleicht
 * beides, damit `--build` anhält, solange Plan und Formular auseinanderliegen.
 *
 * Gebaut wird das erste Formular der Tabelle: das, mit dem ein Fall entsteht. Ein weiteres (etwa
 * das der Freigabe) nennt `formularAusPlan` unter `weitere`; es ist Code der App, keine Zeile hier.
 * Reine Funktionen, bis auf das Lesen und Schreiben der Datei der App.
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { t } from "./i18n.mjs";
import { slug } from "./felder.mjs";

export const FORMULAR_DATEI = join("backend", "kern", "formular.json");
const UEBERSCHRIFTEN = ["Felder je Formular", "Fields per form"];
/** Die Namen mit eigenem Platz in der Vorlage (`backend/kern/formular.mjs`), mit dem Typ, den der Platz hat. */
const EIGENE_PLAETZE = Object.freeze({ titel: "text", text: "langtext", zustaendig: "text", faellig: "datum", positionen: "positionen", auswahl: "liste" });

/** Wörter für einen Typ, das erste passende gilt. Reihenfolge zählt: „Betrag“ vor „Zahl“. */
const TYP_WORTE = [
  ["positionen", /^(?:positionen|positions|line items)\b/],
  ["janein", /^(?:ja\s*\/\s*nein|ja-nein|janein|yes\s*\/\s*no|boolean|checkbox|haken|kontrollk[äa]stchen)\b/],
  ["auswahl", /^(?:auswahl|liste|dropdown|select|choice|einfachauswahl|optionen?|eins aus|one of)\b/],
  ["betrag", /^(?:betrag|euro|eur\b|€|geld|preis|währung|waehrung|amount|money|currency|price)/],
  ["datum", /^(?:datum|date|tag\b|day\b)/],
  ["zahl", /^(?:zahl|anzahl|ganzzahl|nummer|number|integer|menge|quantity|dezimal)/],
  ["email", /^(?:e-?mail|mail)/],
  ["telefon", /^(?:telefon|tel\b|phone|rufnummer|handy)/],
  ["langtext", /^(?:langtext|langer text|mehrzeilig|freitext|textfeld|long text|multi-?line|textarea|notiz)/],
  ["text", /^(?:text|kurztext|zeile|einzeilig|name|string|short text|kennzeichen|adresse|address)/],
];
/** Was kein Feld eines Formulars ist: eine Datei kommt im Datensatz unter „Anhänge“ dazu. */
const ANHANG = /^(?:datei|anhang|anh[äa]nge|foto|bild|upload|pdf|scan|file|attachment|photo|image)/;

export const TYPEN_TEXT = "Text, Langtext, Zahl, Betrag, Datum, Ja/Nein, Auswahl, E-Mail, Telefon, Positionen";

/** Der Typ zu den Worten der Spalte „Typ“, oder `null`. */
export function typVon(wort) {
  const text = String(wort ?? "").trim().toLowerCase();
  for (const [typ, muster] of TYP_WORTE) if (muster.test(text)) return typ;
  return null;
}

/** Pflicht? „ja“, „x“, „Pflicht“ sind ja; alles andere nein. „ja, wenn …“ ist ja. */
function pflichtVon(zelle) {
  return /^\s*(?:ja|yes|x|✓|✔|pflicht|required|muss|immer)\b/i.test(String(zelle ?? ""));
}

const leer = (zelle) => /^\s*(?:-+|\u2013|\u2014|n\/a|keine?|none)?\s*$/i.test(String(zelle ?? ""));

/** Die Werte einer Auswahl, aus Prüfregel oder Beispiel: „eins aus: A, B, C“, „A, B oder C“, „A / B“. */
export function werteVon(...zellen) {
  for (const zelle of zellen) {
    if (leer(zelle)) continue;
    let text = String(zelle).trim();
    if (text.includes(":")) text = text.slice(text.indexOf(":") + 1);
    const werte = text
      .split(/\s*(?:,|;|\/|\boder\b|\bor\b)\s*/i)
      .map((w) => w.replace(/^[„"'«]+|[“"'»]+$/g, "").replace(/[.]+$/, "").trim())
      .filter(Boolean);
    if (werte.length >= 2 && werte.every((w) => w.length <= 60)) return [...new Set(werte)];
  }
  return null;
}

/** Die Zeilen einer Markdown-Tabelle unter einer Überschrift, ohne Kopf und Trenner. */
function tabelle(planText) {
  const zeilen = String(planText).split("\n");
  const start = zeilen.findIndex((z) => UEBERSCHRIFTEN.includes(z.replace(/^##\s+/, "").trim()) && /^##\s/.test(z));
  if (start < 0) return null;
  let ende = zeilen.findIndex((z, i) => i > start && /^##\s/.test(z));
  if (ende < 0) ende = zeilen.length;
  const reihen = zeilen
    .slice(start + 1, ende)
    .filter((z) => /^\s*\|/.test(z))
    .map((z) => z.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim()));
  return reihen.filter((r, i) => i > 0 && !r.every((c) => /^:?-{2,}:?$/.test(c)));
}

/**
 * Das Formular aus dem Plan. Zurück kommt `{ felder, titel, weitere, fehler, hinweise }`:
 * `felder` im Format von `formular.json`, `titel` der Name des Formulars, `weitere` die anderen
 * Formulare der Tabelle, `fehler` was den Bau des Formulars verhindert (ein Typ, den niemand
 * kennt; eine Auswahl ohne Werte; ein Name doppelt), `hinweise` was übersprungen wurde (Anhänge).
 * Ohne Zeilen in der Tabelle: `felder` ist `null`, das Formular der Vorlage bleibt.
 */
export function formularAusPlan(planText) {
  const reihen = tabelle(planText);
  const leerErgebnis = { felder: null, titel: null, weitere: [], fehler: [], hinweise: [] };
  if (!reihen || !reihen.length) return leerErgebnis;
  const formulare = [...new Set(reihen.map((r) => r[0]).filter((f) => f && !leer(f)))];
  if (!formulare.length) return leerErgebnis;
  const titel = formulare[0];
  const felder = [];
  const fehler = [];
  const hinweise = [];
  for (const [formular, feld, typWort, pflicht, beispiel, regel] of reihen) {
    if (formular !== titel || leer(feld)) continue;
    const bezeichnung = feld.replace(/\*\*/g, "").trim();
    if (ANHANG.test(String(typWort ?? "").trim().toLowerCase())) {
      hinweise.push(
        t(
          `"${bezeichnung}" is a file: it is not a field of the form, it comes in the record under "Anhänge" (attachments).`,
          `„${bezeichnung}“ ist eine Datei: kein Feld des Formulars, sie kommt im Datensatz unter „Anhänge“ dazu.`
        )
      );
      continue;
    }
    const typ = typVon(typWort);
    if (!typ) {
      fehler.push(
        t(
          `Field "${bezeichnung}": the type "${typWort}" is not known. Known: ${TYPEN_TEXT}.`,
          `Feld „${bezeichnung}“: den Typ „${typWort}“ kennt die Vorlage nicht. Bekannt: ${TYPEN_TEXT}.`
        )
      );
      continue;
    }
    let name = slug(bezeichnung) || `feld_${felder.length + 1}`;
    if (typ === "positionen") name = "positionen";
    // Ein Name mit eigenem Platz in der Vorlage nur mit dessen Typ: „Auswahl“ als eigene Auswahl ist nicht
    // die Liste der Vorlage, „Text“ als Kurztext nicht die Beschreibung.
    else if (EIGENE_PLAETZE[name] && EIGENE_PLAETZE[name] !== typ) name = `${name}_angabe`;
    const eintrag = { name, bezeichnung, typ, pflicht: pflichtVon(pflicht) };
    if (!leer(beispiel)) eintrag.beispiel = String(beispiel).trim();
    if (!leer(regel)) eintrag.regel = String(regel).trim();
    if (typ === "auswahl") {
      const werte = werteVon(regel, beispiel);
      if (!werte) {
        fehler.push(
          t(
            `Field "${bezeichnung}" is a choice, and neither check rule nor example names its values. Write them into the check rule: "one of: A, B, C".`,
            `Feld „${bezeichnung}“ ist eine Auswahl, und weder Prüfregel noch Beispiel nennen ihre Werte. Schreib sie in die Prüfregel: „eins aus: A, B, C“.`
          )
        );
        continue;
      }
      eintrag.werte = werte;
    }
    if (felder.some((f) => f.name === name)) {
      fehler.push(t(`The field "${bezeichnung}" stands twice in the form ${titel}.`, `Das Feld „${bezeichnung}“ steht zweimal im Formular ${titel}.`));
      continue;
    }
    felder.push(eintrag);
  }
  // Der Titel des Vorgangs: ein Feld `titel`, sonst das erste Pflichtfeld aus Text, sonst das erste Textfeld.
  if (felder.length && !felder.some((f) => f.name === "titel")) {
    const quelle = felder.find((f) => f.pflicht && f.typ === "text") ?? felder.find((f) => f.typ === "text") ?? felder.find((f) => !["positionen", "janein"].includes(f.typ));
    if (quelle) quelle.titel = true;
  }
  return { felder, titel, weitere: formulare.slice(1), fehler, hinweise };
}

/** Das Formular, wie es in der App liegt, oder `null`. */
export function appFormular(dir) {
  const datei = join(dir, FORMULAR_DATEI);
  if (!existsSync(datei)) return null;
  try {
    return JSON.parse(readFileSync(datei, "utf8"));
  } catch {
    return null;
  }
}

/** `formular.json` aus dem Plan schreiben. `quelle` nennt den Plan. */
export function formularSchreiben(dir, { felder, titel }, quelle) {
  writeFileSync(join(dir, FORMULAR_DATEI), `${JSON.stringify({ quelle, titel, felder }, null, 2)}\n`);
}

const gleicheWerte = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * Wo das Formular der App vom Plan abweicht, je Feld ein Satz. Leer heißt: es folgt ihm.
 * Verglichen werden Name, Bezeichnung, Typ, Pflicht und die Werte einer Auswahl, nicht Hilfe und Gruppe.
 */
export function formularAbweichungen(plan, app) {
  if (!plan?.felder) return [];
  if (!app?.felder) return [t(`The app has no ${FORMULAR_DATEI}.`, `Die App hat keine ${FORMULAR_DATEI}.`)];
  const funde = [];
  const inApp = new Map(app.felder.map((f) => [f.name, f]));
  const imPlan = new Map(plan.felder.map((f) => [f.name, f]));
  for (const f of plan.felder) {
    const a = inApp.get(f.name);
    if (!a) {
      funde.push(t(`"${f.bezeichnung}" is in the plan and not in the form.`, `„${f.bezeichnung}“ steht im Plan und nicht im Formular.`));
      continue;
    }
    if (a.typ !== f.typ) funde.push(t(`"${f.bezeichnung}": type ${a.typ} in the form, ${f.typ} in the plan.`, `„${f.bezeichnung}“: Typ ${a.typ} im Formular, ${f.typ} im Plan.`));
    if (Boolean(a.pflicht) !== Boolean(f.pflicht)) {
      funde.push(t(`"${f.bezeichnung}": required ${a.pflicht ? "yes" : "no"} in the form, ${f.pflicht ? "yes" : "no"} in the plan.`, `„${f.bezeichnung}“: Pflicht ${a.pflicht ? "ja" : "nein"} im Formular, ${f.pflicht ? "ja" : "nein"} im Plan.`));
    }
    if (a.bezeichnung !== f.bezeichnung) funde.push(t(`"${f.bezeichnung}" is called "${a.bezeichnung}" in the form.`, `„${f.bezeichnung}“ heißt im Formular „${a.bezeichnung}“.`));
    if (f.typ === "auswahl" && !gleicheWerte(a.werte, f.werte)) {
      funde.push(t(`"${f.bezeichnung}": values ${(a.werte ?? []).join(", ")} in the form, ${f.werte.join(", ")} in the plan.`, `„${f.bezeichnung}“: Werte ${(a.werte ?? []).join(", ")} im Formular, ${f.werte.join(", ")} im Plan.`));
    }
  }
  for (const a of app.felder) {
    if (!imPlan.has(a.name)) funde.push(t(`"${a.bezeichnung || a.name}" is in the form and not in the plan.`, `„${a.bezeichnung || a.name}“ steht im Formular und nicht im Plan.`));
  }
  return funde;
}

export { EIGENE_PLAETZE };
