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
 *   `frist`     bis wann ein Fall aus dieser Spalte weiter sein soll (`{ arbeitstage: 3 }` oder `{ minuten: 60 }`, ab dem Tag, an
 *               dem er hineinkam), aus der Spalte „Frist“ im Plan: danach trägt die Karte „überfällig“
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

/**
 * Das Board mit einer Spalte je Stufe, die nach der ersten entscheidet. `STUFEN` nennt nur die eine Spalte der Freigabe (sie
 * heißt wie die erste Stufe); entscheidet danach eine weitere („Inhaber“, „Leitung“), stand die Karte bis Kit 0.107.0 weiter
 * unter der ersten, und wer aufs Board sah, hielt die erste für säumig (Fremdtests 12 und 14 nach K35). Jetzt kommt je weitere
 * Stufe eine Spalte gleich hinter die der Freigabe, mit `wartet` (ihre Flows): dorthin rückt die Karte, solange diese Stufe
 * entscheidet. Von Hand zieht niemand hinein, und über sie hinaus kommt eine Karte wie über die Freigabe: durch die Entscheidung.
 *
 *   `namen`     je Flow die Bezeichnung (NAMEN in kern/weiter.mjs); jeder Flow dort ist eine Stufe
 *   `erster`    der Flow der ersten Stufe (ERSTER_FLOW), er hat die Spalte der Freigabe
 *   `zwillinge` Flow zu dem Flow, dessen Zwilling er ist (eilig, nach der Klärung): er steht in dessen Spalte
 *   `nachtrag`  die Bezeichnungen der Angaben, auf die eine Entscheidung warten kann („Kostenvoranschlag“): gleich hinter der
 *               Freigabe steht dann die Spalte „Wartet auf …“, für Fälle, bei denen die Stufe entschieden hat und die Angabe fehlt.
 *               Bis Kit 0.124.0 blieben sie in der Spalte der Stufe, als hätte sie noch zu tun (Fremdtests 11 bis 14 nach K38)
 */
export function jeStufe(stufen, { namen = {}, erster = null, zwillinge = {}, nachtrag = [] } = {}) {
  const i = stufen.ablauf.findIndex((s) => s.freigabe);
  if (i < 0) return stufen;
  const freigabe = stufen.ablauf[i];
  const stamm = (flow) => zwillinge[flow] ?? flow;
  const ids = new Set([...stufen.ablauf, ...stufen.aus].map((s) => s.id));
  const spalten = [];
  const warten = [...new Set(nachtrag)];
  if (warten.length && !ids.has("wartet_auf_angabe")) spalten.push({ id: "wartet_auf_angabe", name: warten.length === 1 ? `Wartet auf ${warten[0]}` : "Wartet auf Nachtrag", wartet: [], nachtrag: true });
  const davor = spalten.length;
  for (const [flow, name] of Object.entries(namen)) {
    if (zwillinge[flow] || flow === erster) continue;
    // Ohne Stufe, die immer kommt, heißt die Spalte der Freigabe wie die erste bedingte: sie ist dann diese.
    if (!erster && spalten.length === davor && name === freigabe.name) continue;
    if (spalten.some((s) => s.name === name) || name === freigabe.name) continue;
    const id = ids.has(flow) ? `stufe_${flow}` : flow;
    ids.add(id);
    spalten.push({ id, name, wartet: [flow, ...Object.keys(zwillinge).filter((z) => stamm(z) === flow)] });
  }
  if (!spalten.length) return stufen;
  return { ...stufen, ablauf: [...stufen.ablauf.slice(0, i + 1), ...spalten, ...stufen.ablauf.slice(i + 1)] };
}
