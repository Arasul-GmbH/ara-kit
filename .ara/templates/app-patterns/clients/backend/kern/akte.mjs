/**
 * Muster Mandanten: wie die Akte im Haus heißt. Ein „Mandant“ in einer Kanzlei, ein „Haus“ in einer
 * Hausverwaltung, ein „Projekt“, ein „Fall“. Jeder sichtbare Satz des Musters nimmt das Wort von hier,
 * damit die App die Sprache des Hauses spricht und nicht die des Musters.
 *
 * **Das Kit schreibt die Zeile `WORT`** beim Einhängen (`app.mjs --app <app> --add-pattern clients`),
 * aus `--akte "das Haus, die Häuser"`, sonst aus der Zeile „Die Akte heißt im Haus“ im Plan oder im
 * Prozessblatt. Ändern geht mit `--akte` noch einmal; von Hand nur alle Formen zusammen.
 */

/** Die Formen des Wortes. Das Kit schreibt diese eine Zeile; der Rest der Datei bleibt. */
export const WORT = {"einzahl":"Mandant","mehrzahl":"Mandanten","genus":"m","akkusativ":"Mandanten","dativ":"Mandanten","genitiv":"Mandanten","mehrzahlDativ":"Mandanten"};

const FAELLE = { nom: 0, akk: 1, dat: 2, gen: 3 };
const ARTIKEL = {
  der: { m: ["der", "den", "dem", "des"], f: ["die", "die", "der", "der"], n: ["das", "das", "dem", "des"] },
  ein: { m: ["ein", "einen", "einem", "eines"], f: ["eine", "eine", "einer", "einer"], n: ["ein", "ein", "einem", "eines"] },
  kein: { m: ["kein", "keinen", "keinem", "keines"], f: ["keine", "keine", "keiner", "keiner"], n: ["kein", "kein", "keinem", "keines"] },
  dies: { m: ["dieser", "diesen", "diesem", "dieses"], f: ["diese", "diese", "dieser", "dieser"], n: ["dieses", "dieses", "diesem", "dieses"] },
  welch: { m: ["welcher", "welchen", "welchem", "welches"], f: ["welche", "welche", "welcher", "welcher"], n: ["welches", "welches", "welchem", "welches"] },
};

/** Das Wort im Fall: `akte("akk")` ist „Mandanten“, beim „Haus“ „Haus“. */
export function akte(fall = "nom") {
  return [WORT.einzahl, WORT.akkusativ, WORT.dativ, WORT.genitiv][FAELLE[fall]];
}

/** Mit Artikel: `mit("ein", "akk")` ist „einen Mandanten“, beim „Haus“ „ein Haus“. */
export function mit(art, fall = "nom") {
  return `${ARTIKEL[art][WORT.genus][FAELLE[fall]]} ${akte(fall)}`;
}

/** Groß am Satzanfang: „Einen Mandanten“. */
export const gross = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** Mehrzahl, im Dativ „den Häusern“. */
export const akten = (fall = "nom") => (fall === "dat" ? WORT.mehrzahlDativ : WORT.mehrzahl);

/** „Neuer Mandant“, „Neue Akte“, „Neues Haus“. */
export const neu = () => `${{ m: "Neuer", f: "Neue", n: "Neues" }[WORT.genus]} ${WORT.einzahl}`;

/** Das Fürwort: „er“ beim Mandanten, „sie“ bei der Akte, „es“ beim Haus. */
export const er = () => ({ m: "er", f: "sie", n: "es" })[WORT.genus];
