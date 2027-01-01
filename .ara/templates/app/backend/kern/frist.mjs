/**
 * Bis wann etwas geschehen soll, gerechnet wie das Haus es meint. Die eine Stelle dafür in dieser App: die Frist einer Stufe
 * (`FRIST` in kern/weiter.mjs) und die Frist einer Spalte nach der Entscheidung (`frist` je Stand in kern/stufen.mjs).
 *
 * `{ minuten: 60 }` zählt ab dem Zeitpunkt. `{ arbeitstage: 2 }` zählt Montag bis Freitag (Feiertage nicht), bis zum Ende des
 * letzten Tages; `0` heißt am selben Tag. Ein Beginn am Wochenende zählt ab Montag.
 */
export function bisWann(frist, von) {
  if (!frist || !von) return null;
  const ab = new Date(von);
  if (Number.isNaN(ab.getTime())) return null;
  if (frist.minuten) return new Date(ab.getTime() + frist.minuten * 60000).toISOString();
  if (typeof frist.arbeitstage !== "number") return null;
  const bis = new Date(ab);
  // „Am selben Tag“ (0 Arbeitstage): bis zum Ende dieses Tages, am Wochenende bis zum Ende des Montags.
  while (frist.arbeitstage === 0 && (bis.getDay() === 0 || bis.getDay() === 6)) bis.setDate(bis.getDate() + 1);
  for (let n = 0; n < frist.arbeitstage; ) {
    bis.setDate(bis.getDate() + 1);
    if (bis.getDay() !== 0 && bis.getDay() !== 6) n++;
  }
  // Bis zum Ende dieses Arbeitstags: „am selben oder nächsten Arbeitstag“ reicht den ganzen Dienstag (Fremdtest 11 nach K34, Runde 3).
  bis.setHours(23, 59, 0, 0);
  return bis.toISOString();
}
