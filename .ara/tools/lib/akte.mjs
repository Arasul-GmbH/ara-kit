/**
 * Wie die Akte im Haus heißt, für Muster 7 (Mandanten).
 *
 * Bis 0.103.0 sagte Muster 7 überall „Mandant“, auch in einer Hausverwaltung, die von Häusern
 * spricht (Fremdtest 3 nach Fremdtest 5). Das Wort kommt jetzt aus dem Haus: `--akte "das Haus, die
 * Häuser"`, sonst die Zeile „Die Akte heißt im Haus: …“ im Plan, die `planSections` aus dem
 * Prozessblatt übernimmt. Das Muster nimmt jeden sichtbaren Satz aus `akte.mjs` (Backend) und
 * `akte.ts` (Oberfläche); dieses Modul schreibt dort die eine Zeile `WORT`.
 *
 * Deutsch braucht dafür Artikel und Mehrzahl: aus „der Fall, die Fälle“ folgen Geschlecht und
 * Formen. Die Fälle leitet es nach den Regeln ab, die für Wörter der Büros reichen (schwach wie
 * „Mandant“, „Kunde“; stark wie „Fall“, „Auftrag“; sächlich wie „Haus“; weiblich wie „Akte“). Wer
 * eine Form anders will, nennt den Genitiv als Drittes: „der Fall, die Fälle, des Falles“.
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { t } from "./i18n.mjs";

export const AKTE_DATEIEN = [join("backend", "kern", "akte.mjs"), join("frontend", "src", "akte.ts")];
export const STANDARD = Object.freeze({ einzahl: "Mandant", mehrzahl: "Mandanten", genus: "m", akkusativ: "Mandanten", dativ: "Mandanten", genitiv: "Mandanten", mehrzahlDativ: "Mandanten" });

const GENUS = { der: "m", die: "f", das: "n" };
/** Männliche Wörter, die schwach gebeugt werden: „den Mandanten“, „des Kunden“. */
const SCHWACH = /(?:ant|ent|ist|at|and|ot|it|og|oge|graf|graph|soph|nom|ast|ar|e)$/;

/**
 * „das Haus, die Häuser“ zu allen Formen, oder `{ error }`. Ohne Artikel oder ohne Mehrzahl gibt es
 * keine Formen, und geraten wird nicht.
 */
export function parseAkte(text) {
  const teile = String(text ?? "").split(",").map((x) => x.trim().replace(/\s+/g, " ")).filter(Boolean);
  const beispiel = t('with article and plural: --akte "das Haus, die Häuser"', 'mit Artikel und Mehrzahl: --akte "das Haus, die Häuser"');
  if (teile.length < 2) return { error: t(`The word of the house needs singular and plural, ${beispiel}.`, `Das Wort des Hauses braucht Einzahl und Mehrzahl, ${beispiel}.`) };
  const [artikel, ...rest] = teile[0].split(" ");
  const genus = GENUS[artikel?.toLowerCase()];
  const einzahl = rest.join(" ");
  const mehrzahl = teile[1].replace(/^die\s+/i, "").trim();
  if (!genus || !einzahl) return { error: t(`"${teile[0]}" has no article (der, die, das): ${beispiel}.`, `„${teile[0]}“ hat keinen Artikel (der, die, das): ${beispiel}.`) };
  if (!mehrzahl) return { error: t(`The plural is missing: ${beispiel}.`, `Die Mehrzahl fehlt: ${beispiel}.`) };
  const genitivGenannt = teile[2]?.replace(/^des\s+|^der\s+/i, "").trim() || null;
  const schwach = genus === "m" && SCHWACH.test(einzahl.toLowerCase()) && (mehrzahl === `${einzahl}en` || mehrzahl === `${einzahl}n`);
  const sGenitiv = /(?:s|ß|x|z)$/.test(einzahl) ? `${einzahl}es` : `${einzahl}s`;
  const wort = {
    einzahl,
    mehrzahl,
    genus,
    akkusativ: schwach ? mehrzahl : einzahl,
    dativ: schwach ? mehrzahl : einzahl,
    genitiv: genitivGenannt ?? (genus === "f" ? einzahl : schwach ? mehrzahl : sGenitiv),
    mehrzahlDativ: /[ns]$/.test(mehrzahl) ? mehrzahl : `${mehrzahl}n`,
  };
  return { wort };
}

/** Die Zeile im Plan oder Prozessblatt, die das Wort nennt. */
export const AKTE_ZEILE = /^(?:-\s*)?(?:Die Akte heißt im Haus|What a file is called here):\s*(.+?)\s*$/im;

/** Das Wort aus dem Text eines Plans oder Blattes, oder `null`. Ein Platzhalter `<…>` zählt nicht. */
export function akteAusText(text) {
  const roh = String(text ?? "").match(AKTE_ZEILE)?.[1];
  if (!roh || /<[^>]+>/.test(roh)) return null;
  return roh.replace(/[.;]+$/, "");
}

/** Das Wort im Fall „der Mandant“, für Meldungen. */
export const nenne = (wort) => `${{ m: "der", f: "die", n: "das" }[wort.genus]} ${wort.einzahl}, die ${wort.mehrzahl}`;

/** Die Zeile `WORT` in beiden Dateien der App schreiben. Zurück kommen die Dateien, die es gab. */
export function akteSchreiben(appDir, wort) {
  const geschrieben = [];
  for (const rel of AKTE_DATEIEN) {
    const datei = join(appDir, rel);
    if (!existsSync(datei)) continue;
    const text = readFileSync(datei, "utf8");
    const neu = text.replace(/^(export const WORT(?::[^=]+)? = )\{.*\};$/m, (_, kopf) => `${kopf}${JSON.stringify(wort)};`);
    if (neu !== text) writeFileSync(datei, neu);
    geschrieben.push(rel);
  }
  return geschrieben;
}
