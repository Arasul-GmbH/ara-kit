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
 *                      kein Modell, und kein Flow mit KI-Schritt startet
 *   "kein KI-Schritt"  kein Schritt braucht ein Modell
 *   null               es hat noch niemand geantwortet
 *
 * Bei allem außer "ja" gibt die App einem Anbieter kein Dokument und keine
 * Frage, und sie startet keinen Flow mit KI-Schritt. Gefragt wird vor jedem
 * Start: wechselt das Gerät später zu einem Anbieter, bleibt ein Vorgang in
 * Arbeit und sagt, was fehlt. Ohne Anbieter, also mit lokaler KI, ändert die
 * Antwort nichts.
 *
 * Ein Flow ohne KI-Schritt, etwa eine Freigabe, schickt ab Arasul 0.15.1
 * nichts an den Anbieter und läuft bei jeder Antwort. Ein älteres Gerät lässt
 * den Anbieter den Schlusssatz jedes Flows schreiben, aus dessen Angaben und
 * den Ausgaben der Schritte: dort startet er nur mit "ja" oder "kein KI-Schritt".
 *
 * Geschrieben wird sie von `app.mjs --plan-aktiv` aus dem Abschnitt „KI über
 * einen Anbieter“ des Plans. Wer sie ändert, ändert den Plan: dort steht auch,
 * wer es entschieden hat.
 */
export const KI_ANBIETER = null;
