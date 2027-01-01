/**
 * Woran die App einen eiligen Fall erkennt. Die eine Stelle dafür in dieser App.
 *
 * Das Blatt nennt ein Merkmal („bei Notfall sofort“, „bei einem Auto, das nicht mehr fährt, am selben Tag“), und `EILIG` in
 * kern/weiter.mjs trägt es als Wort. Welche Angabe des Falls darüber entscheidet, sagt das Formular, nicht der einzelne Fall:
 *
 *   1. ein Ja/Nein-Feld für das Merkmal („Hygienebereich: ja“), auch eines, das dasselbe umgekehrt fragt („Auto fährt noch: nein“);
 *   2. eine Auswahl, die das Merkmal als Wert führt („Dringlichkeit: Notfall, normal“).
 *
 * Gibt es ein solches Feld, entscheidet seine Antwort allein. Ein Freitext, der zufällig so heißt („Schaden: Notfall“ bei
 * „Dringlichkeit: normal“), macht den Fall nicht eilig (Fremdtests 12 und 14 nach K38). Nur ohne ein solches Feld zählt ein
 * Text, der genau so heißt; `--build` und `--check` halten dann an, weil niemand das Merkmal sicher angeben kann.
 */

/** Ein Wort als Kennung, ohne Umlaut und Satzzeichen: „Kühlware“ trifft so auch den Feldnamen `kuehlware`. */
export const alsKennung = (text) => String(text ?? "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
// Das Wort des Blattes steht oft in der Mehrzahl oder gebeugt („bei Hygienebereichen“), das Feld in der Grundform: beide
// treffen sich, wenn das eine mit dem anderen beginnt und nur eine Endung fehlt.
const gleichesWort = (a, b) => a === b || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a)) && Math.abs(a.length - b.length) <= 3);
const VERNEINUNG = /^(?:nicht|kein\w*|ohne|not|no|without)$/;
const FUELLWORT = /^(?:mehr|noch|longer|still|ist|sind|ein|eine|einem|einer|der|die|das|es|is|a|an|the)$/;
const worteVon = (kennung) => kennung.split("_").filter(Boolean);
const verneint = (kennung) => worteVon(kennung).some((w) => VERNEINUNG.test(w));
const kernVon = (kennung) => worteVon(kennung).filter((w) => !VERNEINUNG.test(w) && !FUELLWORT.test(w));
const enthaelt = (viele, wenige) => wenige.length > 0 && wenige.every((w) => viele.some((v) => gleichesWort(v, w)));

/**
 * Wie gut eine Kennung (Feldname, Bezeichnung oder Wert einer Auswahl) das Merkmal trifft: `{ rang, umgekehrt }` oder `null`.
 * 3: dieselben Worte. 2: alle Worte des Merkmals und mehr („Notfall Wasser“), oder die Aussage ohne ihren Gegenstand
 * („fährt nicht mehr“ zu „Auto fährt nicht mehr“). 1: das Wort steckt in einem längeren („Kühlwarentransport“).
 */
function treffer(kennung, merkmal) {
  if (!kennung || !merkmal) return null;
  const a = kernVon(kennung);
  const b = kernVon(merkmal);
  const umgekehrt = verneint(kennung) !== verneint(merkmal);
  if (enthaelt(a, b) && enthaelt(b, a)) return { rang: 3, umgekehrt };
  if (enthaelt(a, b)) return { rang: 2, umgekehrt };
  // Nur eine Aussage („fährt noch“), nicht ein bloßer Gegenstand („Auto“): sie trägt „noch“, „mehr“ oder eine Verneinung.
  if (enthaelt(b, a) && worteVon(kennung).some((w) => VERNEINUNG.test(w) || /^(?:mehr|noch|longer|still)$/.test(w))) return { rang: 2, umgekehrt };
  if (!umgekehrt && b.length === 1 && b[0].length >= 6 && a.some((w) => w.includes(b[0]))) return { rang: 1, umgekehrt };
  return null;
}

const JA = /^(?:ja|yes|true)$/i;
const NEIN = /^(?:nein|no|false)$/i;
const istJa = (wert) => wert === true || (typeof wert === "string" && JA.test(wert.trim()));
const istNein = (wert) => wert === false || (typeof wert === "string" && NEIN.test(wert.trim()));
const jaNeinFeld = (f) => f.typ === "janein" || (f.typ === "auswahl" && (f.werte ?? []).some((w) => JA.test(String(w).trim())) && (f.werte ?? []).some((w) => NEIN.test(String(w).trim())));

/**
 * Die Felder des Formulars, die über das Merkmal entscheiden: `[{ feld, art: "ja" | "nein" }]` oder `[{ feld, art: "wert", werte }]`,
 * die am besten passenden; leer, wenn das Formular das Merkmal nicht abfragt.
 */
export function eilMerkmal(wort, felder = []) {
  const merkmal = alsKennung(wort);
  const gefunden = [];
  for (const f of felder ?? []) {
    if (jaNeinFeld(f)) {
      const t = [alsKennung(f.bezeichnung), alsKennung(f.name)].map((k) => treffer(k, merkmal)).filter(Boolean).sort((x, y) => y.rang - x.rang)[0];
      if (t) gefunden.push({ rang: t.rang, feld: f.name, art: t.umgekehrt ? "nein" : "ja" });
    } else if (f.typ === "auswahl") {
      const je = (f.werte ?? []).map((w) => ({ w, t: treffer(alsKennung(w), merkmal) })).filter((x) => x.t && !x.t.umgekehrt);
      const rang = Math.max(0, ...je.map((x) => x.t.rang));
      if (rang) gefunden.push({ rang, feld: f.name, art: "wert", werte: je.filter((x) => x.t.rang === rang).map((x) => x.w) });
    }
  }
  const best = Math.max(0, ...gefunden.map((g) => g.rang));
  const beste = gefunden.filter((g) => g.rang === best);
  // Fragt ein Ja/Nein-Feld danach, geht es einer Auswahl vor, die das Wort zufällig führt („Bereich: Hygienebereich“).
  const fragen = beste.filter((g) => g.art !== "wert");
  return (fragen.length ? fragen : beste).map(({ rang, ...g }) => g);
}

/**
 * Wie die Karte den eiligen Fall nennt: die Bezeichnung des Felds („Hygienebereich“, das Blatt sagt gebeugt „bei Hygienebereichen“)
 * oder der gewählte Wert der Auswahl; sonst das Wort des Blattes.
 */
export function eilName(wort, { felder = [], angaben = {} } = {}) {
  const bezeichnung = (name) => (felder ?? []).find((f) => f.name === name)?.bezeichnung;
  for (const m of eilMerkmal(wort, felder)) {
    if (m.art === "ja" && istJa(angaben?.[m.feld])) return bezeichnung(m.feld) ?? wort;
    if (m.art === "wert" && m.werte.some((w) => alsKennung(w) === alsKennung(angaben?.[m.feld]))) return String(angaben[m.feld]);
  }
  return wort;
}

/** Ist der Fall eilig? `angaben` je Feld, wie der Datensatz sie trägt. */
export function istEilig(wort, { felder = [], angaben = {} } = {}) {
  const merkmale = eilMerkmal(wort, felder);
  if (merkmale.length) {
    return merkmale.some(({ feld, art, werte }) => {
      const wert = angaben?.[feld];
      if (wert === undefined || wert === null || wert === "") return false;
      if (art === "ja") return istJa(wert);
      if (art === "nein") return istNein(wert);
      return werte.some((w) => alsKennung(w) === alsKennung(wert));
    });
  }
  // Kein Feld fragt danach: dann ein Text, der genau so heißt, aus einem Feld für Text.
  const merkmal = alsKennung(wort);
  const text = new Set((felder ?? []).filter((f) => ["text", "langtext", "liste"].includes(f.typ)).map((f) => f.name));
  return Object.entries(angaben ?? {}).some(([name, wert]) => text.has(name) && typeof wert === "string" && gleichesWort(alsKennung(wert), merkmal));
}
