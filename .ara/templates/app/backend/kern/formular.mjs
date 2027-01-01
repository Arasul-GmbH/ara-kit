/**
 * Das Formular „Neu“: welche Felder es hat, und was ein Wert darin sein darf.
 *
 * **Die Felder stehen in `formular.json`, und die entsteht aus dem Plan.** Der Abschnitt „Felder
 * je Formular“ des aktiven Plans ist die Quelle: `--plan-aktiv` schreibt die Datei daraus,
 * `--formular` noch einmal, und `--build` hält an, solange beide nicht übereinstimmen. Wer ein
 * Feld will, schreibt es in den Plan, nicht hier hinein. Die Oberfläche holt die Felder über
 * `GET /formular` und zeichnet das Formular danach; dieselbe Datei prüft hier jeden Wert.
 *
 * Ein Feld: `name` (ASCII, Kennung in der Datenbank), `bezeichnung` (was der Mensch liest), `typ`,
 * `pflicht`, und je nach Typ `werte` (Auswahl), `beispiel`, `regel` (der Satz aus dem Plan) und
 * `gruppe`. Ein Feld mit `titel: true` gibt dem Vorgang seinen Titel, wenn kein Feld `titel` heißt.
 * Grenzen aus der Prüfregel des Plans prüft `wertLesen`: `min`, `max`, `groesserAls`, `kleinerAls`
 * (Zahl, Betrag in Euro), `maxLaenge` (Text); `pflichtWenn: { feld, wert }` macht ein Feld zur
 * Pflicht, wenn ein anderes diesen Wert hat („Pflicht bei Härtefall“). `nachher: true` heißt: das Feld
 * entsteht erst nach der Freigabe und wird am genehmigten Vorgang nachgetragen, nie beim Anlegen.
 * `vorEntscheidung: true` (Pflicht „vor der Entscheidung“, auch an einem Anhang) heißt: wer entscheidet, braucht es; es wird
 * nachgetragen, solange die erste Stufe entscheidet, und ohne es geht der Vorgang nach ihrem Ja nicht weiter.
 *
 * Die Typen: `text`, `langtext`, `zahl`, `betrag` (Euro, gespeichert in Cent), `datum`, `janein`,
 * `auswahl` (einer der `werte`), `email`, `telefon`. Sechs Namen haben ihren Platz in der
 * Vorlage und keinen in `angaben`: `titel` und `text` am Vorgang, `auswahl` (die Liste aus
 * `kern/auswahl.mjs`, Typ `liste`), `positionen`, `zustaendig` und `faellig` am Datensatz.
 */

import { readFileSync } from "node:fs";

/** Die Namen mit eigenem Platz: sie stehen nicht in `angaben`. */
export const EIGENE_PLAETZE = Object.freeze(["titel", "text", "auswahl", "positionen", "zustaendig", "faellig"]);
export const TYPEN = Object.freeze(["text", "langtext", "zahl", "betrag", "datum", "janein", "auswahl", "email", "telefon", "liste", "positionen"]);

const DATUM = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TELEFON = /^\+?[\d][\d\s/()-]{3,30}$/;

/**
 * Eine Zahl, wie Menschen sie schreiben: „1.234,5“, „1234.5“, „3.200“, „1.800,-“, „12“. `null`, wenn es keine ist. Ein Punkt vor
 * genau drei Ziffern trennt Tausender: „3.200“ war sonst 3,20 Euro, und die Zustimmung über 1.500 Euro kam nicht (Fremdtest 12
 * nach K38, Runde 2).
 */
export function zahlLesen(roh) {
  if (typeof roh === "number") return Number.isFinite(roh) ? roh : null;
  let text = String(roh ?? "").trim().replace(/\s|€|EURO?/gi, "").replace(/[,.](?:-+|\u2013)$/, "");
  if (!text) return null;
  if (/^-?\d{1,3}(?:\.\d{3})+$/.test(text)) text = text.replace(/\./g, "");
  else if (/,/.test(text)) text = text.replace(/\./g, "").replace(",", ".");
  const zahl = Number(text);
  return Number.isFinite(zahl) ? zahl : null;
}

/** Die Wege, die `nurWeg` nennt: „Garantie oder Kulanz“ sind zwei. */
export const wegeAus = (nurWeg) => String(nurWeg ?? "").split(/\s*[,/;]\s*|\s+(?:oder|und|or|and)\s+/i).map((x) => x.trim()).filter(Boolean);

/** Ist ein Wert leer? Eine Null ist ein Wert, „nein“ auch. */
function leer(wert) {
  return wert === undefined || wert === null || (typeof wert === "string" && !wert.trim()) || (Array.isArray(wert) && !wert.length);
}

/**
 * Ein Wert eines Feldes, geprüft. Zurück kommt `{ wert }` oder `{ fehler }` mit einem Satz, der das
 * Feld beim Namen nennt.
 */
/** Liegt eine Zahl in den Grenzen des Feldes? `null` oder der Satz, warum nicht. */
function grenzeVerletzt(feld, zahl, name) {
  const z = (x) => x.toLocaleString("de-DE");
  if (feld.min !== undefined && zahl < feld.min) return `${name}: mindestens ${z(feld.min)}.`;
  if (feld.max !== undefined && zahl > feld.max) return `${name}: höchstens ${z(feld.max)}.`;
  if (feld.groesserAls !== undefined && !(zahl > feld.groesserAls)) return `${name}: größer als ${z(feld.groesserAls)}.`;
  if (feld.kleinerAls !== undefined && !(zahl < feld.kleinerAls)) return `${name}: kleiner als ${z(feld.kleinerAls)}.`;
  return null;
}

export function wertLesen(feld, roh) {
  if (leer(roh)) return { wert: null };
  const name = feld.bezeichnung || feld.name;
  const text = String(roh).trim();
  if (feld.maxLaenge && text.length > feld.maxLaenge) return { fehler: `${name}: höchstens ${feld.maxLaenge} Zeichen, hier sind es ${text.length}.` };
  switch (feld.typ) {
    case "langtext":
      return { wert: text.slice(0, 4000) };
    case "zahl": {
      const zahl = zahlLesen(typeof roh === "number" ? roh : text);
      if (zahl === null) return { fehler: `${name}: „${text}“ ist keine Zahl.` };
      const grenze = grenzeVerletzt(feld, zahl, name);
      return grenze ? { fehler: grenze } : { wert: zahl };
    }
    case "betrag": {
      const zahl = zahlLesen(typeof roh === "number" ? roh : text);
      if (zahl === null) return { fehler: `${name}: „${text}“ ist kein Betrag in Euro.` };
      const grenze = grenzeVerletzt(feld, zahl, name);
      return grenze ? { fehler: grenze } : { wert: Math.round(zahl * 100) };
    }
    case "datum":
      return DATUM.test(text) && !Number.isNaN(Date.parse(text)) ? { wert: text } : { fehler: `${name}: „${text}“ ist kein Datum.` };
    case "janein": {
      const ja = ["ja", "true", "1"].includes(text.toLowerCase());
      const nein = ["nein", "false", "0"].includes(text.toLowerCase());
      return ja || nein ? { wert: ja ? "ja" : "nein" } : { fehler: `${name}: bitte ja oder nein.` };
    }
    case "auswahl":
      return (feld.werte ?? []).includes(text) ? { wert: text } : { fehler: `${name}: „${text}“ steht nicht unter ${(feld.werte ?? []).join(", ")}.` };
    case "email":
      return EMAIL.test(text) ? { wert: text.slice(0, 200) } : { fehler: `${name}: „${text}“ ist keine E-Mail-Adresse.` };
    case "telefon":
      return TELEFON.test(text) ? { wert: text } : { fehler: `${name}: „${text}“ ist keine Telefonnummer.` };
    default:
      return { wert: text.slice(0, 200) };
  }
}

/** Die Art eines Anhangs aus seinem Namen („Frachtbrief: scan.pdf“), oder `null`. */
export function anhangArt(name, anhaenge = []) {
  const vorn = String(name ?? "").split(":")[0].trim().toLowerCase();
  return anhaenge.find((a) => a.bezeichnung.toLowerCase() === vorn) ?? null;
}

export function formular(daten) {
  const felder = (daten.felder ?? []).filter((f) => f && typeof f.name === "string");
  const eigene = felder.filter((f) => !EIGENE_PLAETZE.includes(f.name));
  // Die Anhänge, die der Plan nennt („Fotos“, „Frachtbrief“), je mit Pflicht. Ein Anhang trägt seine Art vorn im Namen
  // („Frachtbrief: scan.pdf“): so prüft `vollstaendig`, dass jeder Pflichtanhang da ist, nicht nur irgendeine Datei.
  const anhaenge = (daten.anhaenge ?? []).filter((a) => a && typeof a.name === "string");
  return {
    titel: daten.titel || "Neuer Vorgang",
    quelle: daten.quelle || "vorlage",
    felder,
    anhaenge,

    /**
     * Die Angaben aus einer Anfrage, geprüft, nur die Felder dieses Formulars. Zurück kommt
     * `{ angaben }` oder `{ fehler }`. Ein Pflichtfeld darf hier leer sein: vollständig muss ein
     * Vorgang erst sein, wenn er in die Freigabe geht (`vollstaendig`).
     */
    angabenLesen(roh) {
      if (roh === undefined || roh === null) return { angaben: {} };
      if (typeof roh !== "object" || Array.isArray(roh)) return { fehler: "Die Angaben kamen nicht als Feld und Wert." };
      const angaben = {};
      for (const feld of eigene) {
        if (!(feld.name in roh)) continue;
        const { wert, fehler } = wertLesen(feld, roh[feld.name]);
        if (fehler) return { fehler };
        if (wert !== null) angaben[feld.name] = wert;
      }
      return { angaben };
    },

    /** Was der Plan vor der Entscheidung verlangt und hier noch fehlt, in Worten; `gilt(feld)` lässt Felder eines anderen Wegs aus. */
    vorEntscheidungFehlt(datensatz = {}, dateien = [], gilt = () => true) {
      return [
        ...eigene.filter((f) => f.vorEntscheidung && gilt(f) && leer((datensatz.angaben ?? {})[f.name])).map((f) => f.bezeichnung || f.name),
        ...anhaenge.filter((a) => a.vorEntscheidung && !(dateien ?? []).some((d) => anhangArt(d.name, anhaenge)?.name === a.name)).map((a) => `${a.bezeichnung} (Anhang)`),
      ];
    },

    /**
     * Hat jedes Pflichtfeld einen Wert? `true`, oder der Satz, was fehlt. `datensatz` ist der
     * gespeicherte Datensatz (mit `angaben`); `titel` und `text` prüft der Weg, der den Vorgang anlegt.
     */
    vollstaendig(datensatz = {}, dateien = []) {
      const wert = (name) => (EIGENE_PLAETZE.includes(name) ? datensatz[name] : (datensatz.angaben ?? {})[name]);
      const fehlt = felder
        .filter((f) => (f.pflicht || (f.pflichtWenn && wert(f.pflichtWenn.feld) === f.pflichtWenn.wert)) && !["titel", "text"].includes(f.name))
        .filter((f) => leer(EIGENE_PLAETZE.includes(f.name) ? datensatz[f.name] : (datensatz.angaben ?? {})[f.name]))
        .map((f) => f.bezeichnung || f.name);
      // Ein Pflichtanhang ist da, wenn ein Anhang seine Art trägt (`anhangArt`).
      const ohne = anhaenge.filter((a) => a.pflicht && !(dateien ?? []).some((d) => anhangArt(d.name, anhaenge)?.name === a.name)).map((a) => `${a.bezeichnung} (Anhang)`);
      const alles = [...fehlt, ...ohne];
      return alles.length ? `Es fehlt noch: ${alles.join(", ")}. Erst dann geht der Vorgang in die Freigabe.` : true;
    },
  };
}

export const FORMULAR = formular(JSON.parse(readFileSync(new URL("./formular.json", import.meta.url), "utf8")));
