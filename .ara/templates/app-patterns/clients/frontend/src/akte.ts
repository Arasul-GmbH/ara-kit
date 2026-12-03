/**
 * Muster Mandanten: wie die Akte im Haus heißt, für die Oberfläche. Dieselbe Zeile `WORT` wie in
 * `backend/kern/akte.mjs`; das Kit schreibt beide (`--add-pattern clients`, `--akte`).
 */

/** Die Formen des Wortes. Das Kit schreibt diese eine Zeile; der Rest der Datei bleibt. */
export const WORT: { einzahl: string; mehrzahl: string; genus: "m" | "f" | "n"; akkusativ: string; dativ: string; genitiv: string; mehrzahlDativ: string } = {"einzahl":"Mandant","mehrzahl":"Mandanten","genus":"m","akkusativ":"Mandanten","dativ":"Mandanten","genitiv":"Mandanten","mehrzahlDativ":"Mandanten"};

const FAELLE: Record<"nom" | "akk" | "dat" | "gen", number> = { nom: 0, akk: 1, dat: 2, gen: 3 };
const ARTIKEL: Record<"der" | "ein" | "kein" | "dies" | "welch", Record<"m" | "f" | "n", string[]>> = {
  der: { m: ["der", "den", "dem", "des"], f: ["die", "die", "der", "der"], n: ["das", "das", "dem", "des"] },
  ein: { m: ["ein", "einen", "einem", "eines"], f: ["eine", "eine", "einer", "einer"], n: ["ein", "ein", "einem", "eines"] },
  kein: { m: ["kein", "keinen", "keinem", "keines"], f: ["keine", "keine", "keiner", "keiner"], n: ["kein", "kein", "keinem", "keines"] },
  dies: { m: ["dieser", "diesen", "diesem", "dieses"], f: ["diese", "diese", "dieser", "dieser"], n: ["dieses", "dieses", "diesem", "dieses"] },
  welch: { m: ["welcher", "welchen", "welchem", "welches"], f: ["welche", "welche", "welcher", "welcher"], n: ["welches", "welches", "welchem", "welches"] },
};

/** Das Wort im Fall: `akte("akk")` ist „Mandanten“, beim „Haus“ „Haus“. */
export function akte(fall: "nom" | "akk" | "dat" | "gen" = "nom"): string {
  return [WORT.einzahl, WORT.akkusativ, WORT.dativ, WORT.genitiv][FAELLE[fall]] ?? WORT.einzahl;
}

/** Mit Artikel: `mit("ein", "akk")` ist „einen Mandanten“, beim „Haus“ „ein Haus“. */
export function mit(art: keyof typeof ARTIKEL, fall: "nom" | "akk" | "dat" | "gen" = "nom"): string {
  return `${ARTIKEL[art][WORT.genus][FAELLE[fall]] ?? ""} ${akte(fall)}`.trim();
}

/** Groß am Satzanfang: „Einen Mandanten“. */
export const gross = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** Mehrzahl, im Dativ „den Häusern“. */
export const akten = (fall: "nom" | "dat" = "nom"): string => (fall === "dat" ? WORT.mehrzahlDativ : WORT.mehrzahl);

/** „Neuer Mandant“, „Neue Akte“, „Neues Haus“. */
export const neu = (): string => `${{ m: "Neuer", f: "Neue", n: "Neues" }[WORT.genus]} ${WORT.einzahl}`;

/** Das Fürwort: „er“ beim Mandanten, „sie“ bei der Akte, „es“ beim Haus. */
export const er = (): string => ({ m: "er", f: "sie", n: "es" })[WORT.genus];
