/**
 * Muster Mandanten: die Ablage der Vorgänge, mit Mandant. Sie ersetzt
 * `backend/ablage/vorgaenge.mjs` der Vorlage.
 *
 * Dieselben Felder, dieselben Aufrufe wie in der Vorlage, und eine Sache mehr:
 * **die Ablage gilt für einen Namen.** `vorgangsAblage(db, benutzer)` gibt eine
 * Ablage, in der jede Abfrage die Bedingung aus `nurZugeordnete` trägt. Die
 * Liste, der eine Vorgang, die wartenden, das Fortschreiben: was zu einem
 * Mandanten gehört, den dieser Name nicht sieht, gibt es in ihr nicht. Der
 * Kern darüber merkt davon nichts und muss es auch nicht.
 *
 * Gebaut wird sie je Anfrage, mit dem Namen aus der Anmeldung. Eine Ablage
 * ohne Namen sieht nichts und legt nichts an: wer sie aus Versehen ohne Namen
 * baut, bekommt eine leere Liste und keinen fremden Vorgang.
 *
 * **Ein fremder Vorgang ist einer, den es nicht gibt.** `eines` gibt `null`,
 * und der Weg antwortet 404, nicht 403: ein 403 sagte, dass es ihn gibt.
 */

import { likeMuster } from "./db.mjs";
import { nurZugeordnete, sicht } from "./mandanten.mjs";

const FELDER = "id, titel, text, von, gestellt, status, lauf, entschieden_von, begruendung, bemerkung, hinweis, mandant, flow, ausgaenge, frist_bis, entschieden_je";
// Gelesen kommt der Name der Akte dazu: die Karte am Board nennt sie („Lindenstraße 12“), sonst fände niemand die Meldung über die
// Adresse (Fremdtest 12 nach K36).
const LESEN = `${FELDER}, (SELECT name FROM mandanten WHERE mandanten.id = vorgaenge.mandant) AS akte_name`;

/** Die Ausgänge der Weichen (je Flow die Kennung) stehen als JSON in einer Spalte TEXT (Migration 006). */
function alsAusgaenge(wert) {
  if (!wert) return {};
  try {
    const gelesen = typeof wert === "string" ? JSON.parse(wert) : wert;
    return gelesen && typeof gelesen === "object" ? gelesen : {};
  } catch {
    return {};
  }
}

function alsVorgang(zeile) {
  return zeile
    ? { ...zeile, id: Number(zeile.id), lauf: zeile.lauf ?? null, mandant: zeile.mandant === null ? null : Number(zeile.mandant), ausgaenge: alsAusgaenge(zeile.ausgaenge), entschieden_je: alsAusgaenge(zeile.entschieden_je) }
    : null;
}

function alsLauf(lauf) {
  return lauf === null || lauf === undefined ? null : String(lauf);
}

export function vorgangsAblage(db, benutzer = null) {
  // Ein Name, oder `{ benutzer, alle }` für eine Verwaltung, die alle sieht.
  const { benutzer: wer, alle } = sicht(benutzer);
  const filter = (spalte, platzhalter) => nurZugeordnete(spalte, platzhalter, alle);

  const ablage = {
    /**
     * Ein neuer Vorgang für einen Mandanten, den dieser Name sieht. Sieht er
     * ihn nicht, oder fehlt der Mandant, kommt `null` zurück und es liegt
     * nichts da.
     */
    async anlegen(vorgang) {
      const mandant = Number(vorgang.mandant);
      if (!Number.isInteger(mandant)) return null;
      const darf = await db.eine(`SELECT id FROM mandanten WHERE id = $1 AND ${filter("id", "$2")}`, [mandant, wer]);
      if (!darf) return null;
      return alsVorgang(
        await db.eine(
          `INSERT INTO vorgaenge (titel, text, von, gestellt, status, lauf, hinweis, mandant)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING ${FELDER}`,
          [vorgang.titel, vorgang.text, vorgang.von, vorgang.gestellt, vorgang.status, alsLauf(vorgang.lauf), vorgang.hinweis ?? null, mandant]
        )
      );
    },

    /** Alle, die dieser Name sieht, das Neueste oben. */
    async alle() {
      return (
        await db.abfrage(`SELECT ${LESEN} FROM vorgaenge WHERE ${filter("mandant", "$1")} ORDER BY id DESC`, [wer])
      ).map(alsVorgang);
    },

    /**
     * Die, bei denen am Gerät noch etwas offen ist, so weit dieser Name sie
     * sieht: wie in der Vorlage auch die genehmigten ohne den Satz danach.
     */
    async wartende() {
      return (
        await db.abfrage(
          `SELECT ${LESEN} FROM vorgaenge
            WHERE lauf IS NOT NULL AND (status = 'wartet' OR (status = 'genehmigt' AND bemerkung IS NULL))
              AND ${filter("mandant", "$1")}
            ORDER BY id DESC`,
          [wer]
        )
      ).map(alsVorgang);
    },

    /**
     * Die, deren Titel oder Text den Suchtext enthält und die dieser Name sieht, das Neueste oben,
     * höchstens `grenze`. Dieselbe Bedingung wie in `alle`: die Suche findet nichts, was die Liste
     * nicht zeigt.
     */
    async suchen(begriff, grenze) {
      return (
        await db.abfrage(
          `SELECT ${LESEN} FROM vorgaenge
            WHERE (LOWER(titel) LIKE $1 ESCAPE '\\' OR LOWER(COALESCE(text, '')) LIKE $1 ESCAPE '\\')
              AND ${filter("mandant", "$2")}
            ORDER BY id DESC LIMIT $3`,
          [likeMuster(begriff), wer, grenze]
        )
      ).map(alsVorgang);
    },

    /** Genau einer, oder `null`, auch wenn es ihn für einen anderen Mandanten gibt. */
    async eines(id) {
      return alsVorgang(
        await db.eine(`SELECT ${LESEN} FROM vorgaenge WHERE id = $1 AND ${filter("mandant", "$2")}`, [id, wer])
      );
    },

    /** Titel und Text eines Vorgangs in Arbeit, wie in der Vorlage, und nur, wenn dieser Name ihn sieht. */
    async aendern(id, { titel, text }) {
      const geaendert = await db.ausfuehren(
        `UPDATE vorgaenge SET titel = $1, text = $2
          WHERE id = $3 AND status = 'in arbeit' AND ${filter("mandant", "$4")}`,
        [titel, text, id, wer]
      );
      return geaendert > 0 ? ablage.eines(id) : null;
    },

    /**
     * Den Stand fortschreiben, wie in der Vorlage. Auch hier mit der
     * Bedingung: wer einen Vorgang nicht sieht, schreibt ihn nicht fort.
     */
    async fortschreiben(id, felder) {
      await db.ausfuehren(
        `UPDATE vorgaenge
            SET status = $1, lauf = COALESCE(lauf, $2), entschieden_von = $3, begruendung = $4, bemerkung = $5, hinweis = $6,
                flow = COALESCE(flow, $9)
          WHERE id = $7 AND ${filter("mandant", "$8")}`,
        [
          felder.status,
          alsLauf(felder.lauf),
          felder.entschieden_von ?? null,
          felder.begruendung ?? null,
          felder.bemerkung ?? null,
          felder.hinweis ?? null,
          id,
          wer,
          felder.flow ?? null,
        ]
      );
      return ablage.eines(id);
    },

    /** Nach dem Ja einer Stufe die nächste, wie in der Vorlage, und nur, wenn dieser Name ihn sieht. */
    /** Der Ausgang einer Weiche am Vorgang, je Flow (wie in der Ablage der Vorlage). */
    /** Wer an diesem Vorgang die Stufe `flow` entschieden hat (vier Augen, K37). */
    async entscheiderMerken(id, flow, konto) {
      const jetzt = await ablage.eines(id);
      if (!jetzt) return null;
      await db.ausfuehren("UPDATE vorgaenge SET entschieden_je = $1 WHERE id = $2", [JSON.stringify({ ...jetzt.entschieden_je, [flow]: konto }), id]);
      return ablage.eines(id);
    },

    async ausgangMerken(id, flow, ausgang) {
      const jetzt = await ablage.eines(id);
      if (!jetzt) return null;
      await db.ausfuehren("UPDATE vorgaenge SET ausgaenge = $1 WHERE id = $2", [JSON.stringify({ ...jetzt.ausgaenge, [flow]: ausgang }), id]);
      return ablage.eines(id);
    },

    async weiterLaufen(id, { lauf, flow }) {
      await db.ausfuehren(
        `UPDATE vorgaenge
            SET status = 'wartet', lauf = $1, flow = $2, entschieden_von = NULL, begruendung = NULL, bemerkung = NULL, hinweis = NULL
          WHERE id = $3 AND ${filter("mandant", "$4")}`,
        [alsLauf(lauf), flow, id, wer]
      );
      return ablage.eines(id);
    },

    /** Bis wann die Stufe entscheiden soll (wie in der Ablage der Vorlage, Migration 007), nur, wenn dieser Name ihn sieht. */
    async fristSetzen(id, bis) {
      await db.ausfuehren(`UPDATE vorgaenge SET frist_bis = $1 WHERE id = $2 AND ${filter("mandant", "$3")}`, [bis ?? null, id, wer]);
      return ablage.eines(id);
    },

    /**
     * Nach einem Nein, das geklärt wird (`BEI_NEIN` „klaeren“ in kern/weiter.mjs): der Vorgang ist wieder in
     * Arbeit, ohne Lauf, und lässt sich ändern und neu einreichen. Der Satz, warum, steht als Hinweis. `flow`
     * ist dann die Stufe, die Nein sagte; neu eingereicht, geht der Vorgang wieder an sie.
     */
    async zurueckInArbeit(id, felder) {
      // Nach einer abgelaufenen Frist bleibt ihr Zeitpunkt (die Karte bleibt überfällig), nach einer Klärung fällt er weg.
      if (!felder.fristBleibt) await db.ausfuehren(`UPDATE vorgaenge SET frist_bis = NULL WHERE id = $1 AND ${filter("mandant", "$2")}`, [id, wer]);
      await db.ausfuehren(
        `UPDATE vorgaenge
            SET status = 'in arbeit', lauf = NULL, flow = $4, entschieden_von = NULL, begruendung = NULL, bemerkung = NULL, hinweis = $1
          WHERE id = $2 AND ${filter("mandant", "$3")}`,
        [felder.hinweis ?? null, id, wer, felder.flow ?? null]
      );
      return ablage.eines(id);
    },
  };
  return ablage;
}
