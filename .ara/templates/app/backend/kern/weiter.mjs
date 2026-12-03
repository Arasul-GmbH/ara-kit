/**
 * Was nach dem Ja einer Stufe kommt. Die eine Stelle dafür in dieser App.
 *
 * `weiter({ vorgang, nach, angaben })` gibt den Namen des Flows, der als nächster entscheidet,
 * oder `null`, wenn nichts mehr zu entscheiden ist:
 *
 *   `nach`     `null` beim Einreichen (welcher Flow zuerst), sonst der Flow, der eben Ja sagte
 *   `vorgang`  der Vorgang, wie die Ablage ihn gibt
 *   `angaben`  was im Formular „Neu“ eingetragen wurde, je Feld aus `kern/formular.json`
 *
 * **Eine Stufe, die nur manchmal kommt, ist ein eigener Flow** (`flows/freigabe_<stufe>.md`, aus
 * dem Prozessblatt). Ob sie kommt, steht hier, als Bedingung an den Angaben, und ihr Anschluss
 * steht in `backend/server.mjs` unter `geraete`. Ein Test in `backend/test/` ruft `weiter` mit
 * einem Fall, in dem die Bedingung gilt (der Flow kommt), und einem, in dem sie nicht gilt (er
 * kommt nicht): erst dann baut das Kit.
 *
 * Was danach im Ablauf geschieht (ein Auftrag geht hinaus, ein Termin wird gemacht), sind die
 * Stufen am Board nach der Freigabe (`kern/stufen.mjs`); dorthin rückt die Karte, sobald hier
 * `null` kommt.
 *
 * So sieht eine bedingte Stufe aus, nach dem Ja im ersten Flow:
 *
 *   if (nach === "freigabe" && angaben.gemeinschaftseigentum === "ja") return "freigabe_beirat";
 */

/** Der Flow, der zuerst entscheidet. */
export const ERSTER_FLOW = "freigabe";

export async function weiter({ vorgang, nach, angaben = {} }) {
  if (nach === null) return ERSTER_FLOW;
  // Die Bedingungen der Stufen, die nur manchmal kommen, stehen hier.
  return null;
}
