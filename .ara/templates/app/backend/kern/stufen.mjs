/**
 * Die Stufen dieser App: der Ablauf in seiner Reihenfolge und die Stufen daneben.
 *
 * **Wer die App baut, legt sie hier fest**, und nur hier: das Board, die Liste
 * am Handy und die Stufenleiste im Datensatz holen sie über `GET /stufen`, und
 * der Kern prüft jedes Verschieben gegen sie. Eine Änderung ist eine neue
 * Fassung der App, und die schaltet ein Admin live. Das Gerät kennt die Stufen
 * nicht und muss es nicht (Kontrakt, `app_json`: kein Feld dafür).
 *
 * Was eine Stufe ist:
 *
 *   `id`        die Kennung, ASCII, steht in der Datenbank. Nie umbenennen, nur dazunehmen
 *   `name`      was der Mensch liest, mit Umlauten
 *   `freigabe`  genau eine Stufe des Ablaufs: wer eine Karte hierher zieht, reicht den Vorgang
 *               ein, und der Flow `freigabe` holt die Entscheidung ein. Über diese Stufe hinaus
 *               kommt eine Karte erst, wenn das Gerät sie genehmigt hat; dann rückt sie von selbst
 *               eine Stufe weiter
 *   `klaerung`  höchstens eine Stufe daneben: dorthin legt ein Nein, das zur Klärung zurückgibt, den Fall, mit dem
 *               Satz dazu. Von Hand zieht niemand hierher
 *   `abgelehnt` genau eine Stufe daneben: dorthin rückt ein Vorgang, den das Gerät abgelehnt hat,
 *               mit der Begründung als Grund (nach einer abgelaufenen Frist fragt die App die Stufe neu an). Von Hand zieht
 *               niemand hierher
 *
 * Eine Stufe in `aus` steht neben dem Ablauf (leiser gesetzt) und fragt beim
 * Ziehen nach dem Grund. Vor der Freigabe kann ein Datensatz von dort zurück.
 *
 * Die Vorlage bringt einen allgemeinen Ablauf mit. Eine App für Angebote nennt
 * hier etwa Entwurf, Freigabe, Versendet, Angenommen und daneben Abgelehnt.
 */

export const STUFEN = {
  ablauf: [
    { id: "entwurf", name: "Entwurf" },
    { id: "freigabe", name: "Freigabe", freigabe: true },
    { id: "freigegeben", name: "Freigegeben" },
    { id: "erledigt", name: "Erledigt" },
  ],
  aus: [
    { id: "zurueckgestellt", name: "Zurückgestellt" },
    { id: "abgelehnt", name: "Abgelehnt", abgelehnt: true },
  ],
};
