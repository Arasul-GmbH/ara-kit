/**
 * Was nach einem Nein mit „klaeren“ gilt, wenn es einen Wert nach dem Nein gibt („Kleinere Gutschrift“, `nachNein` im
 * Formular). Die eine Stelle dafür in dieser App (K38, zweiter Anlauf, Fremdtest 14 in Runde 1):
 *
 *   - **Kleiner heißt kleiner.** Sagt die Bezeichnung des Feldes, dass der Wert kleiner ist, liegt er unter dem, zu dem die
 *     Stufe Nein sagte: nach dem Nein zu 450 Euro nahm die App „Kleinere Gutschrift: 500 Euro“ an. Ein Anteil ebenso.
 *   - **Ohne neuen Wert kein neues Einreichen.** Das Blatt sagt „bei Nein verhandelt die Qualitätsleitung eine kleinere
 *     Gutschrift“: neu eingereicht ohne sie, fragte die App die Geschäftsführerin mit demselben Betrag noch einmal.
 *
 * Dafür merkt sich der Datensatz beim Nein die Stufe und die Zahlen von da an (`nein`, ablage/datensaetze.mjs).
 */

import { wegeAus } from "./formular.mjs";

const KLEINER = /(?<!\p{L})(?:kleiner|geringer|niedriger|günstiger|reduziert|gekürzt|verringert|anteil|beteiligung|teilbetrag|smaller|lower|reduced)\p{L}*/iu;
const ZAHLEN = new Set(["betrag", "zahl"]);

export function nachDemNein({ felder = [], bezug = null, beiNein = {}, klaerung = {}, eilig = {}, ersterFlow = null, ausgaenge = {}, namen = {} } = {}) {
  const danach = felder.filter((f) => f.nachNein && ZAHLEN.has(f.typ));
  const zwilling = { ...Object.fromEntries(Object.entries(eilig ?? {}).map(([f, e]) => [e?.flow, f])), ...Object.fromEntries(Object.entries(klaerung ?? {}).map(([f, z]) => [z, f])) };
  const stamm = (flow) => zwilling[flow] ?? flow;
  const klaert = Object.keys(beiNein ?? {}).filter((f) => beiNein[f] === "klaeren");
  // Klären mehrere Stufen, gehört der Wert zu einer späteren: die erste hat noch keinem Betrag widersprochen.
  const gehoert = (flow) => klaert.includes(stamm(flow)) && (klaert.length === 1 || stamm(flow) !== ersterFlow);
  const klein = (x) => String(x ?? "").toLowerCase().trim();
  const aufWeg = (f, vorgang) => {
    if (!f.nurWeg) return true;
    const wege = Object.entries(vorgang?.ausgaenge ?? {}).map(([flow, k]) => ausgaenge?.[flow]?.[k]?.wort ?? k);
    return !wege.length || wege.some((w) => [f.nurWeg, ...wegeAus(f.nurWeg)].some((x) => klein(w) === klein(x)));
  };
  const zahl = (w) => typeof w === "number" && Number.isFinite(w);

  return {
    /** Was sich der Datensatz bei einem Nein mit „klaeren“ merkt, oder `null`, wenn die Stufe keinen Wert nach dem Nein kennt. */
    merken: (flow, angaben) => (danach.length && gehoert(flow) ? { flow: stamm(flow), werte: Object.fromEntries(Object.entries(angaben ?? {}).filter(([, w]) => zahl(w))) } : null),

    /**
     * Unter welcher Zahl der Wert in `feld` liegen muss, oder `null`: beim zweiten Nein der Wert davor, sonst der, an dem die
     * Bedingung der Stufe hängt. Ohne gemerktes Nein (die Frist lief ab) gilt dasselbe für die Angaben, wie sie stehen.
     */
    grenze(feld, { nein = null, angaben = {} } = {}) {
      const f = danach.find((x) => x.name === feld);
      if (!f || !KLEINER.test(f.bezeichnung ?? "")) return null;
      if (zahl(nein?.werte?.[feld])) return nein.werte[feld];
      const werte = nein?.werte ?? angaben ?? {};
      const derStufe = nein?.flow ? bezug?.bedingungDerStufe?.(nein.flow) ?? [] : [];
      const fuer = (liste) => felder.filter((x) => x.typ === f.typ && !x.nachNein && liste.includes(x.name) && zahl(werte[x.name])).map((x) => werte[x.name]);
      const zahlen = fuer(derStufe).length ? fuer(derStufe) : fuer(bezug?.bedingungsFelder ?? []);
      return zahlen.length ? Math.max(...zahlen) : null;
    },

    /** Was vor dem neuen Einreichen fehlt, als Satz, oder `null`. Ohne Nein (Frist abgelaufen, kein Lauf) fehlt nichts. */
    fehlt(vorgang, datensatz) {
      const nein = datensatz?.nein;
      if (!nein || vorgang?.status !== "in arbeit" || !vorgang.flow || Object.values(klaerung ?? {}).includes(vorgang.flow)) return null;
      const hier = danach.filter((f) => aufWeg(f, vorgang));
      if (!hier.length) return null;
      const neu = hier.some((f) => zahl(datensatz.angaben?.[f.name]) && datensatz.angaben[f.name] !== nein.werte?.[f.name]);
      if (neu) return null;
      return `„${namen[nein.flow] ?? "Die Stufe"}“ hat Nein gesagt. Erst ${hier.map((f) => `„${f.bezeichnung || f.name}“`).join(" oder ")} mit einem neuen Wert eintragen, dann neu einreichen: sonst ginge derselbe Fall noch einmal an dieselbe Stufe.`;
    },
  };
}
