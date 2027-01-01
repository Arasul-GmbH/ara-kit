/**
 * Dürfen Inhalte dieser App an einen Anbieter außerhalb des Geräts gehen?
 *
 * Ein Gerät rechnet selbst, über einen Anbieter oder gar nicht, und das kann
 * sich im Betrieb ändern. Die App bleibt dabei dieselbe: sie fragt das Gerät,
 * bevor sie Inhalte an ein Modell gibt (`betriebsart` in `arasul.mjs`), und
 * rechnet das Gerät über einen Anbieter, gilt die Antwort, die hier steht.
 *
 *   "ja"               Inhalte dürfen an den Anbieter gehen
 *   "nein"             sie bleiben im Haus: bei einem Anbieter liest und fragt
 *                      kein Modell, und kein Flow startet
 *   "kein KI-Schritt"  kein Schritt braucht ein Modell. Rechnet das Gerät über einen
 *                      Anbieter, schreibt der trotzdem den Schlusssatz jedes Flows,
 *                      aus dessen Angaben und den Ausgaben der Schritte
 *   null               es hat noch niemand geantwortet
 *
 * Bei allem außer "ja" gibt die App einem Anbieter kein Dokument und keine
 * Frage. Ohne Anbieter, also mit lokaler KI, ändert die Antwort nichts.
 *
 * Geschrieben wird sie von `app.mjs --plan-aktiv` aus dem Abschnitt „KI über
 * einen Anbieter“ des Plans. Wer sie ändert, ändert den Plan: dort steht auch,
 * wer es entschieden hat.
 */
export const KI_ANBIETER = null;
