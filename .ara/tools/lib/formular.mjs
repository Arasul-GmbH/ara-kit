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

/** Wird das Feld erst nach der Freigabe nachgetragen? „nachtragen“, „später“, „nach der Freigabe“ in der Spalte Pflicht. */
const NACHHER = /\b(?:nachtragen|nachgetragen|später|spaeter|nach der freigabe|erst nach|nur büro|nur buero|filled in later|later|after approval)\b/i;

/**
 * Wird das Feld erst nach einem Nein eingetragen? „nach Nein“, „nach einem Nein“ in der Spalte Pflicht: ein zweiter Betrag,
 * etwa die kleinere Gutschrift, über die nach dem Nein des Geschäftsführers gesprochen wird (Fremdtest 13 nach K34).
 */
const NACH_NEIN = /\b(?:nach (?:einem |dem )?nein|bei nein|after (?:a |the )?no|on no)\b/i;

/**
 * Wird der Wert gebraucht, bevor entschieden ist? „vor der Entscheidung“ in der Spalte Pflicht: „Neu“ fragt ihn nicht, nachgetragen
 * wird er, solange die erste Stufe entscheidet, und ohne ihn geht der Fall nach ihrem Ja nicht weiter: die Schätzung des Technikers,
 * der Kostenvoranschlag (Fremdtests 14 und 15 nach K38).
 */
const VOR_ENTSCHEIDUNG = /\b(?:vor der (?:ersten |eigentlichen )?entscheidung|before the (?:first )?decision|vor dem ja)\b/i;

/** Ein Wert nach dem Nein, der „kleiner“ heißt: dass er unter dem abgelehnten liegt, prüft die App selbst (kern/nachdemnein.mjs, dieselben Worte). */
const KLEINER = /(?<!\p{L})(?:kleiner|geringer|niedriger|günstiger|reduziert|gekürzt|verringert|anteil|beteiligung|teilbetrag|smaller|lower|reduced)\p{L}*/iu;
const KLEINER_ALS = /(?<!\p{L})(?:(?:kleiner|geringer|niedriger|weniger|günstiger)\s+als|unter(?:halb)?|smaller than|lower than|less than|below)\s+(?!-?\d)[^,;.\d]+/iu;

/** Pflicht? „ja“, „x“, „Pflicht“ sind ja; alles andere nein. „Pflicht bei Härtefall“ ist `pflichtWenn`. */
function pflichtVon(zelle) {
  if (NACH_NEIN.test(String(zelle ?? ""))) return false;
  if (bedingtePflicht(zelle) || NACHHER.test(String(zelle ?? "")) || VOR_ENTSCHEIDUNG.test(String(zelle ?? ""))) return false;
  return /^\s*(?:ja|yes|x|✓|✔|pflicht|required|muss|immer)\b/i.test(String(zelle ?? ""));
}
/** „Pflicht bei Härtefall“, „ja, wenn Härtefall“: der Wert, bei dem das Feld Pflicht ist, oder `null`. */
function bedingtePflicht(zelle) {
  return String(zelle ?? "").match(/\b(?:bei|wenn|falls|sofern|if|when)\s+(?:(?:der|die|das|ein|eine|einem|einer)\s+)?(.+?)\s*$/i)?.[1]?.replace(/^[„"']+|[“"'.]+$/g, "") ?? null;
}

const ZAHL = "(-?\\d[\\d.]*(?:,\\d+)?)";
const zahl = (x) => Number(String(x).replace(/\./g, "").replace(",", "."));
/**
 * Die Grenzen aus der Prüfregel: höchstens N Zeichen, zwischen A und B, nicht negativ, größer als 0,
 * mindestens, höchstens. Zurück kommen die erkannten Grenzen und ob von der Regel etwas übrig blieb,
 * das die App nicht prüft (Fremdtests A und B nach PR 140: die Regel stand nur als Hilfe da).
 */
export function grenzenVon(regel) {
  let rest = ` ${String(regel ?? "").toLowerCase()} `;
  const g = {};
  const nimm = (re, fn) => {
    const m = rest.match(re);
    if (!m) return;
    fn(m);
    rest = rest.replace(m[0], " ");
  };
  nimm(new RegExp(`(?:höchstens|maximal|max\\.?|bis zu|at most|up to)\\s+${ZAHL}\\s*(?:zeichen|stellen|buchstaben|characters?)`), (m) => (g.maxLaenge = zahl(m[1])));
  nimm(new RegExp(`(?:zwischen|von|between)\\s+${ZAHL}\\s+(?:und|bis|and)\\s+${ZAHL}`), (m) => ((g.min = zahl(m[1])), (g.max = zahl(m[2]))));
  nimm(/nicht negativ|non-?negative|≥\s*0|>=\s*0/, () => (g.min = 0));
  nimm(new RegExp(`(?:größer als|groesser als|mehr als|über|greater than|more than|>)\\s*${ZAHL}`), (m) => (g.groesserAls = zahl(m[1])));
  nimm(new RegExp(`(?:kleiner als|weniger als|unter|less than|<)\\s*${ZAHL}`), (m) => (g.kleinerAls = zahl(m[1])));
  nimm(new RegExp(`(?:mindestens|min\\.?|ab|at least)\\s+${ZAHL}`), (m) => (g.min = zahl(m[1])));
  nimm(new RegExp(`(?:höchstens|maximal|max\\.?|bis|at most)\\s+${ZAHL}`), (m) => (g.max = zahl(m[1])));
  const uebrig = rest.replace(/\b(?:euro|eur|prozent|percent|%|€|und|and|,|;|\.|ganze?|zahl|zahlen|wert|werte|der|die|das|ist|sein|muss)\b|[€%,.;]/g, " ").trim();
  return { grenzen: g, uebrig: uebrig.length > 0 };
}

const leer = (zelle) => /^\s*(?:-+|\u2013|\u2014|n\/a|keine?|none)?\s*$/i.test(String(zelle ?? ""));

/** Die Werte einer Auswahl, aus Prüfregel oder Beispiel: „eins aus: A, B, C“, „A, B oder C“, „A / B“. */
export function werteVon(...zellen) {
  for (const zelle of zellen) {
    if (leer(zelle)) continue;
    let text = String(zelle).trim();
    if (text.includes(":")) text = text.slice(text.indexOf(":") + 1);
    // In Anführungszeichen gilt jeder Wert, wie er steht: „zu kurz oder zu lang“ ist einer, nicht zwei.
    const zitiert = [...text.matchAll(/[„"«]([^“"»„]+)[“"»]/g)].map((m) => m[1].trim()).filter(Boolean);
    if (zitiert.length >= 2 && zitiert.every((w) => w.length <= 60)) return [...new Set(zitiert)];
    // „A, B oder C“: das „oder“ trennt nur im letzten Glied; davor gehört es zum Wert („Bruch oder Druck, Nässe, …“,
    // Fremdtest 13 nach K34, Runde 3).
    const glieder = text.split(/\s*(?:,|;|\/)\s*/);
    const werte = (glieder.length > 1 ? [...glieder.slice(0, -1), ...glieder.at(-1).split(/\s+(?:oder|or)\s+/i)] : text.split(/\s*(?:\boder\b|\bor\b)\s*/i))
      .map((w) => w.trim().replace(/^[„"'«]+|[“"'»]+$/g, "").replace(/[.]+$/, "").trim())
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

/** Das Blatt sagt, dass der Wert nach dem Nein an die Stelle des ersten tritt. */
const ZAEHLT_STATT = /(?<!\p{L})(?:zählt|zählen|gilt|gelten|counts?|applies)(?!\p{L})(?![^.;|\n]*(?<!\p{L})(?:nicht|not)(?!\p{L}))[^.;|\n]{0,40}(?<!\p{L})(?:statt|anstelle|anstatt|instead)(?!\p{L})/iu;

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
  const anhaenge = [];
  const fehler = [];
  const hinweise = [];
  for (let [formular, feld, typWort, pflicht, beispiel, regel] of reihen) {
    if (formular !== titel || leer(feld)) continue;
    const bezeichnung = feld.replace(/\*\*/g, "").trim();
    const vorher = VOR_ENTSCHEIDUNG.test(String(pflicht ?? ""));
    // Eine Datei ist kein Feld, aber ein Anhang des Formulars: „Neu“ fragt je Anhang nach Dateien, mit Pflicht, wie der Plan
    // sagt, und vor dem Einreichen prüft die App, dass ein Pflichtanhang da ist. Er kommt auch dazu, während entschieden wird
    // (Fremdtests 13 und 14 nach K35: Fotos und Frachtbrief mit Pflicht „ja“ konnten fehlen und kamen erst nach der Entscheidung).
    if (ANHANG.test(String(typWort ?? "").trim().toLowerCase())) {
      const name = slug(bezeichnung) || `anhang_${anhaenge.length + 1}`;
      if (!anhaenge.some((a) => a.name === name)) anhaenge.push({ name, bezeichnung, pflicht: pflichtVon(pflicht), ...(vorher ? { vorEntscheidung: true } : {}), ...(leer(beispiel) ? {} : { beispiel: String(beispiel).trim() }) });
      if (vorher) {
        hinweise.push(
          t(
            `"${bezeichnung}" is a file that is needed before the decision: the case can be submitted without it, whoever decides sees that it is missing, and after the yes it goes on only once it is there.`,
            `„${bezeichnung}“ ist eine Datei, die vor der Entscheidung da sein muss: eingereicht wird auch ohne sie, wer entscheidet, liest, dass sie fehlt, und nach dem Ja geht der Fall erst weiter, wenn sie da ist.`
          )
        );
        continue;
      }
      hinweise.push(
        t(
          `"${bezeichnung}" is a file: the form "Neu" asks for it as an attachment${pflichtVon(pflicht) ? ", required before the case is submitted" : ""}, and it can also be added while the stage decides.`,
          `„${bezeichnung}“ ist eine Datei: das Formular „Neu“ fragt sie als Anhang${pflichtVon(pflicht) ? ", Pflicht, bevor der Vorgang eingereicht wird" : ""}, und sie kommt auch dazu, während die Stufe entscheidet.`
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
    // „Pflicht bei Härtefall“ in der Spalte Pflicht oder in der Prüfregel.
    const pflichtInRegel = String(regel ?? "").match(/\b(?:pflicht|required)\b[^.;]*/i)?.[0] ?? null;
    const nachNein = NACH_NEIN.test(String(pflicht ?? ""));
    if (nachNein) eintrag.nachNein = true;
    // „Der Anteil zählt dann statt der Reparaturkosten“: nur dann misst die Schwelle der Stufe diesen Wert (lib/bedingung.mjs).
    if (nachNein && ZAEHLT_STATT.test(String(planText))) eintrag.zaehltStatt = true;
    const wenn = NACHHER.test(String(pflicht ?? "")) || vorher || nachNein ? null : (bedingtePflicht(pflicht) ?? (pflichtInRegel ? bedingtePflicht(pflichtInRegel) : null));
    // Ein Feld, das erst nach der Freigabe entsteht (der neue Voranschlag, ob das Budget reicht), steht nicht im Formular „Neu“:
    // wer einreicht, könnte sonst selbst die Bedingung einer Stufe setzen (Fremdtest D nach PR 140).
    if (NACHHER.test(String(pflicht ?? "")) || vorher) eintrag.nachher = true;
    if (vorher) eintrag.vorEntscheidung = true;
    // „nachtragen bei Kulanz“: das Feld gibt es nur auf diesem Weg (dem Ausgang einer Weiche), etwa die Gutschrift; auf einem anderen
    // nimmt die App es nicht an, und „Erst wenn eingetragen“ verlangt es dort nicht (Fremdtest 13 nach K36).
    // „bei Garantie oder Kulanz“ und „bei Garantie, Kulanz“ sind zwei Wege (Fremdtest 15 nach K38, Runde 2).
    const weg = eintrag.nachher ? String(pflicht ?? "").match(/\b(?:bei|nur bei|for|only for)\s+(.+?)\s*$/i)?.[1]?.replace(/[„“”"]/g, "").trim() : null;
    if (weg) eintrag.nurWeg = weg;
    if (pflichtInRegel && wenn) regel = String(regel).replace(pflichtInRegel, "").replace(/^[\s,;.]+|[\s,;]+$/g, "") || "-";
    if (wenn) eintrag.pflichtWenn = { wert: wenn };
    // Grenzen aus der Prüfregel prüft die App; was sie nicht lesen kann, sagt das Kit, statt es still als Hilfe stehen zu lassen.
    if (!leer(regel) && typ !== "auswahl") {
      // „kleiner als der Gutschriftbetrag“ an einem Wert nach dem Nein prüft die App; das Kit sagte, sie tue es nicht (Fremdtest 14 nach K38).
      const selbst = nachNein && ["zahl", "betrag"].includes(typ) && KLEINER.test(bezeichnung) && KLEINER_ALS.test(regel);
      const rest = selbst ? String(regel).replace(KLEINER_ALS, " ") : regel;
      const { grenzen, uebrig } = grenzenVon(rest);
      if (["zahl", "betrag"].includes(typ)) for (const k of ["min", "max", "groesserAls", "kleinerAls"]) if (grenzen[k] !== undefined) eintrag[k] = grenzen[k];
      if (["text", "langtext", "email", "telefon"].includes(typ) && grenzen.maxLaenge) eintrag.maxLaenge = grenzen.maxLaenge;
      const genommen = ["min", "max", "groesserAls", "kleinerAls", "maxLaenge"].some((k) => eintrag[k] !== undefined);
      if (uebrig || (!genommen && !selbst)) {
        hinweise.push(
          t(
            `"${bezeichnung}": the check rule "${String(regel).trim()}" is ${genommen || selbst ? "only partly" : "not"} checked by the app${genommen ? "" : ""}; it stands as help at the field. If it must hold, that is code in backend/kern/formular.mjs.`,
            `„${bezeichnung}“: die Prüfregel „${String(regel).trim()}“ prüft die App ${genommen || selbst ? "nur zum Teil" : "nicht"}; sie steht als Hilfe am Feld. Soll sie gelten, ist das Code in backend/kern/formular.mjs.`
          )
        );
      }
    }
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
  // „Pflicht bei Härtefall“: an welchem Feld hängt der Wert? An der Auswahl oder dem Ja/Nein, das ihn führt.
  for (const f of felder.filter((x) => x.pflichtWenn)) {
    const wert = f.pflichtWenn.wert.toLowerCase();
    const quelle = felder.find((x) => x !== f && (x.werte ?? []).some((w) => w.toLowerCase() === wert || wert.includes(w.toLowerCase())));
    const janein = !quelle && felder.find((x) => x !== f && x.typ === "janein" && wert.includes(x.bezeichnung.toLowerCase()));
    if (quelle) f.pflichtWenn = { feld: quelle.name, wert: quelle.werte.find((w) => w.toLowerCase() === wert || wert.includes(w.toLowerCase())) };
    else if (janein) f.pflichtWenn = { feld: janein.name, wert: "ja" };
    else {
      hinweise.push(t(`"${f.bezeichnung}" is required "${f.pflichtWenn.wert}", and no choice of the form carries that value: the app does not check it.`, `„${f.bezeichnung}“ ist Pflicht „${f.pflichtWenn.wert}“, und keine Auswahl des Formulars trägt diesen Wert: die App prüft es nicht.`));
      delete f.pflichtWenn;
    }
  }
  // Der Titel des Vorgangs: ein Feld `titel`, sonst das erste Pflichtfeld aus Text, sonst das erste Textfeld.
  if (felder.length && !felder.some((f) => f.name === "titel")) {
    const quelle = felder.find((f) => f.pflicht && f.typ === "text") ?? felder.find((f) => f.typ === "text") ?? felder.find((f) => !["positionen", "janein"].includes(f.typ));
    if (quelle) quelle.titel = true;
  }
  return { felder, anhaenge, titel, weitere: formulare.slice(1), fehler, hinweise };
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
export function formularSchreiben(dir, { felder, titel, anhaenge = [] }, quelle) {
  writeFileSync(join(dir, FORMULAR_DATEI), `${JSON.stringify({ quelle, titel, felder, ...(anhaenge?.length ? { anhaenge } : {}) }, null, 2)}\n`);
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
    if (Boolean(a.vorEntscheidung) !== Boolean(f.vorEntscheidung)) {
      funde.push(t(`"${f.bezeichnung}": needed before the decision ${a.vorEntscheidung ? "yes" : "no"} in the form, ${f.vorEntscheidung ? "yes" : "no"} in the plan.`, `„${f.bezeichnung}“: vor der Entscheidung nötig ${a.vorEntscheidung ? "ja" : "nein"} im Formular, ${f.vorEntscheidung ? "ja" : "nein"} im Plan.`));
    }
    if (a.bezeichnung !== f.bezeichnung) funde.push(t(`"${f.bezeichnung}" is called "${a.bezeichnung}" in the form.`, `„${f.bezeichnung}“ heißt im Formular „${a.bezeichnung}“.`));
    if (f.typ === "auswahl" && !gleicheWerte(a.werte, f.werte)) {
      funde.push(t(`"${f.bezeichnung}": values ${(a.werte ?? []).join(", ")} in the form, ${f.werte.join(", ")} in the plan.`, `„${f.bezeichnung}“: Werte ${(a.werte ?? []).join(", ")} im Formular, ${f.werte.join(", ")} im Plan.`));
    }
  }
  const grenzen = (x) => JSON.stringify([x.min, x.max, x.groesserAls, x.kleinerAls, x.maxLaenge, x.pflichtWenn ?? null]);
  for (const f of plan.felder) {
    const a = inApp.get(f.name);
    if (a && grenzen(a) !== grenzen(f)) funde.push(t(`"${f.bezeichnung}": limits or conditional requirement differ from the plan's check rule.`, `„${f.bezeichnung}“: Grenzen oder bedingte Pflicht weichen von der Prüfregel im Plan ab.`));
  }
  for (const a of app.felder) {
    if (!imPlan.has(a.name)) funde.push(t(`"${a.bezeichnung || a.name}" is in the form and not in the plan.`, `„${a.bezeichnung || a.name}“ steht im Formular und nicht im Plan.`));
  }
  const anh = (x) => JSON.stringify((x ?? []).map((a) => [a.name, Boolean(a.pflicht), Boolean(a.vorEntscheidung)]));
  if (anh(plan.anhaenge) !== anh(app.anhaenge)) {
    funde.push(t(`The attachments of the form (${(app.anhaenge ?? []).map((a) => a.bezeichnung).join(", ") || "none"}) differ from the plan (${(plan.anhaenge ?? []).map((a) => `${a.bezeichnung}${a.pflicht ? ", required" : ""}`).join("; ") || "none"}).`, `Die Anhänge des Formulars (${(app.anhaenge ?? []).map((a) => a.bezeichnung).join(", ") || "keine"}) weichen vom Plan ab (${(plan.anhaenge ?? []).map((a) => `${a.bezeichnung}${a.pflicht ? ", Pflicht" : ""}`).join("; ") || "keine"}).`));
  }
  return funde;
}

export { EIGENE_PLAETZE };

/** Die Auswahlliste einer App (`backend/kern/auswahl.mjs`). */
export const AUSWAHL_DATEI = join("backend", "kern", "auswahl.mjs");

/** Trägt die Auswahlliste noch die Beispielfirmen der Vorlage? */
export function auswahlIstBeispiel(appDir) {
  const datei = join(appDir, AUSWAHL_DATEI);
  return existsSync(datei) && readFileSync(datei, "utf8").includes("Beispiel Bau GmbH");
}

/**
 * Schreibt die Auswahlliste einer App neu: `{ titel, eintraege: ["Name", …] }`, oder leer (`eintraege: []`).
 * Bis 0.105.0 blieben die Beispielfirmen der Vorlage stehen, auch wenn das Formular die Liste nicht fragte
 * (Fremdtests 11 und 12). Die Kennung jedes Eintrags entsteht aus dem Namen und ändert sich danach nicht.
 */
export function auswahlSchreiben(appDir, { titel = null, eintraege = [] } = {}) {
  const datei = join(appDir, AUSWAHL_DATEI);
  if (!existsSync(datei)) return false;
  const text = readFileSync(datei, "utf8");
  const kopf = text.slice(0, text.indexOf("export const AUSWAHL"));
  const zeilen = eintraege.map((name, i) => `    { wert: ${JSON.stringify(`${slug(name) || "eintrag"}-${String(i + 1).padStart(3, "0")}`)}, name: ${JSON.stringify(name)} },`);
  const neu = `${kopf}export const AUSWAHL = {\n  titel: ${JSON.stringify(titel || "Auswahl")},\n  eintraege: [${zeilen.length ? `\n${zeilen.join("\n")}\n  ` : ""}],\n};\n`;
  writeFileSync(datei, neu);
  return true;
}

/** `--auswahl "Kunde: A; B; C"` oder `--auswahl ohne`: was der Mensch über die Liste sagt. */
export function parseAuswahl(value) {
  const text = String(value ?? "").trim();
  if (/^(?:ohne|keine?|leer|none|empty)$/i.test(text)) return { titel: null, eintraege: [] };
  const m = text.match(/^([^:]+):\s*(.+)$/);
  if (!m) return { error: t('--auswahl: "<title>: <entry>; <entry>" or "ohne".', '--auswahl: "<Titel>: <Eintrag>; <Eintrag>" oder "ohne".') };
  const eintraege = m[2].split(";").map((x) => x.trim()).filter(Boolean);
  if (!eintraege.length) return { error: t("--auswahl names no entry.", "--auswahl nennt keinen Eintrag.") };
  return { titel: m[1].trim(), eintraege };
}
