/**
 * Was nach dem Ja einer Stufe kommt. Die eine Stelle dafür in dieser App.
 *
 * `weiter({ vorgang, nach, angaben, ausgang })` gibt den Namen des Flows, der als nächster entscheidet,
 * oder `null`, wenn nichts mehr zu entscheiden ist:
 *
 *   `nach`     `null` beim Einreichen (welcher Flow zuerst), sonst der Flow, der eben Ja sagte
 *   `vorgang`  der Vorgang, wie die Ablage ihn gibt
 *   `angaben`  was im Formular „Neu“ eingetragen wurde, je Feld aus `kern/formular.json`
 *   `ausgang`  an einer Weiche der Ausgang, den der Entscheider in `nach` gewählt hat (seine Kennung,
 *              etwa `"labor"`), sonst `null`
 *
 * **Eine Weiche** (Kontrakt 16) fragt nicht Ja oder Nein, sondern nach einem Ausgang („Labor oder
 * Praxis“); ihr Flow nennt sie unter `ausgaenge`, und `AUSGAENGE` unten sagt je Ausgang, wie es weitergeht.
 * Die Stufe, die nur an einem Zweig kommt, hängt hier am Ausgang, nicht am Ja:
 *
 *   if (nach === "freigabe" && ausgang === "labor" && angaben.material > 40000) return "freigabe_inhaber";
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
 *
 * **Entsteht der Wert erst später** (ein neuer Kostenvoranschlag während der Arbeit), bleibt sein
 * Feld im Formular frei, keine Pflicht. Am genehmigten Vorgang wird es nachgetragen (in der
 * Ansicht des Vorgangs, „Nachtragen“), und der Kern fragt `weiter` mit demselben `nach` noch
 * einmal: gilt die Bedingung jetzt, startet die Stufe, und der Vorgang wartet wieder.
 *
 * **Kommt keine Stufe in jedem Fall**, ist `ERSTER_FLOW` `null`: beim Einreichen (`nach === null`)
 * kommt nur die Stufe, deren Bedingung gilt, sonst ist keine Freigabe fällig und der Vorgang gleich
 * genehmigt. Deshalb stehen die Bedingungen vor der letzten Zeile mit `ERSTER_FLOW`.
 *
 * **Hängt eine Bedingung an einem Wert, der erst nachgetragen wird**, steht sein Feld in `WARTET_AUF`
 * unter der Stelle, an der `weiter` ihn braucht (`einreichen`, der Flow, nach dessen Ja, oder an einer Weiche
 * `flow:ausgang`, wenn er nur an diesem Ausgang gebraucht wird): solange
 * es leer ist, gilt der Vorgang nicht als genehmigt, sondern steht in der Freigabe auf „Angabe fehlt“,
 * bis jemand den Wert nachträgt (0, wenn keiner anfällt). Sonst rückte er nach dem ersten Ja schon
 * auf „Freigegeben“, bevor feststeht, ob noch eine Stufe kommt (Fremdtests 8 und 9 nach PR 141).
 *
 * **Was ein Nein heißt**, steht in `BEI_NEIN`, je Flow: `"abgelehnt"` (die Vorgabe) lehnt den
 * ganzen Vorgang ab; `"genehmigt"` lässt das Ja davor stehen (das Blatt sagt etwa: „bei Nein wird
 * nur das Vereinbarte gemacht“, nur nach einer früheren Stufe); `"klaeren"` gibt den Vorgang zurück
 * in Arbeit, er bleibt offen und geht nach der Klärung neu eingereicht wieder an diese Stufe, das Ja davor bleibt (das Blatt sagt etwa: „bei
 * Nein klären sie eine günstigere Lösung“).
 */

/** Der Flow, der beim Einreichen entscheidet, wenn keine Bedingung einen anderen wählt; `null`: keiner. */
export const ERSTER_FLOW = "freigabe";

/**
 * Was ein Nein in einem Flow heißt: "abgelehnt" (ohne Eintrag), "genehmigt", "klaeren", oder an einer Weiche
 * "ausgang:<kennung>": das Blatt nennt einen Ausgang „Ablehnung“ oder „Zurückweisung“; er ist ein Knopf wie die anderen
 * (Kontrakt 17) und gilt als Nein (`nein: true` in `AUSGAENGE`), mit der Begründung; kommt danach keine Stufe, steht der
 * Vorgang unter Abgelehnt, der Ausgang bleibt an ihm. "ohne": eine Weiche ohne Nein, das Gerät zeigt keinen Knopf
 * „Ablehnen“.
 */
export const BEI_NEIN = {
};

/** Je Stelle (`einreichen`, der Flow, nach dessen Ja, oder `flow:ausgang`) die Felder, ohne die `weiter` noch nicht entscheidet. */
export const WARTET_AUF = {
};

/** Wie die Stufen heißen, die ein Mensch liest: je Flow die Bezeichnung aus dem Prozessblatt. */
export const NAMEN = {
};

/**
 * Je Weiche (Flow) ihre Ausgänge: Kennung zu dem Wort am Knopf und dem, womit es danach weitergeht.
 * Was hier steht, liest ein Mensch am Vorgang; ob danach eine Stufe kommt, sagt `weiter`.
 */
export const AUSGAENGE = {
};

/**
 * Wer eine Stufe entscheidet, je Flow: `{ konten: ["name"] }`, `{ rolle: "admin" }` oder `null` (jeder, dem
 * die App freigegeben ist). Die App nennt es beim Start dem Gerät, und das Gerät lässt nur sie entscheiden.
 * Geschrieben aus dem Plan („Konten am Gerät: …“), mit --plan-aktiv.
 */
export const ENTSCHEIDER = {
};

/**
 * Fälle, die schneller entschieden werden („bei Notfall sofort“): je Flow ein Zwilling mit kürzerer Frist,
 * den die App statt seiner startet, wenn eine Angabe des Falls das Wort trägt (`{ flow, wort }`).
 */
export const EILIG = {
};

/**
 * Die Frist je Flow, wie das Haus sie meint: `{ arbeitstage: 2 }` (Montag bis Freitag, Feiertage nicht; `0` heißt am
 * selben Tag, bis zu seinem Ende) oder
 * `{ minuten: 60 }`. Beim Start einer Stufe rechnet die App daraus, bis wann entschieden sein soll; danach trägt die
 * Karte „überfällig“, auch nachdem die App die Stufe nach Ablauf neu angefragt hat. Das Gerät rechnet nur in Minuten:
 * bei Arbeitstagen ist seine Frist im Flow (`frist_minuten`) länger und lässt jedem Wochenende Platz.
 */
export const FRIST = {
  freigabe: { minuten: 1440 },
};

/**
 * Nach einem Nein mit "klaeren": an welche Stufe der Fall neu eingereicht geht, wenn nicht an die, die Nein sagte.
 * Das Blatt sagt es, wenn der Klärende eine frühere Stufe entscheidet („Frau Brückner prüft noch einmal“).
 * `"weiter"`: neu eingereicht fragt der Fall `weiter` wieder ab der Stufe davor, mit den geänderten Angaben; was
 * davor genehmigt war, bleibt („holt einen zweiten Kostenvoranschlag ein“: unter der Schwelle kommt die Stufe nicht mehr).
 */
export const KLAEREN_AN = {
};

/**
 * Der Zwilling einer Weiche für den Fall, der nach dem Nein einer späteren Stufe zur Klärung an sie zurückkommt: er trägt
 * den Ausgang, den erst die Klärung bringt („ob eine Nacharbeit reicht“), der Flow selbst nicht. Je Flow der Name des
 * Zwillings; die App startet ihn statt des Flows, wenn `KLAEREN_AN` den Fall an diese Weiche gibt.
 */
export const KLAERUNG = {
};

export async function weiter({ vorgang, nach, angaben = {}, ausgang = null }) {
  // Die Bedingungen der Stufen, die nur manchmal kommen, stehen hier.
  if (nach === null) return ERSTER_FLOW;
  return null;
}
