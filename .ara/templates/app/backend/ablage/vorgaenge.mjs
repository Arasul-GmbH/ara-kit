/**
 * Die Ablage der Vorgänge: die eine Naht zwischen dieser App und ihrer
 * Datenbank.
 *
 * **Eine Ablage je Entität, und in ihr steht das einzige SQL der App.** Der
 * Kern darüber kennt die Tabelle nicht, kennt die Datenbank nicht und würde
 * es nicht merken, wenn hier morgen etwas anderes stünde. Das ist der Zweck
 * der Naht: wer die Ablage austauscht, tauscht sie an einer Stelle aus.
 *
 * Kommt eine zweite Entität dazu, bekommt sie eine zweite Datei wie diese und
 * nicht eine zweite Art, die Datenbank zu rufen. Eine Abfrage, die im Kern
 * steht, ist die erste von zehn.
 *
 * Das SQL ist das von PostgreSQL, mit `$1` als Platzhalter: am Gerät ist es
 * dessen Datenbank, ohne Gerät übersetzt `db.mjs` für SQLite. Jeder Aufruf
 * ist asynchron, denn am Gerät geht er übers Netz.
 *
 * Die Aussenwelt sieht einen Vorgang immer gleich, egal was in der Tabelle
 * steht: `lauf` ist eine Zeichenkette oder `null`, und die Spalte ist TEXT,
 * weil die Nummer eines Laufs ein Wert des Geräts ist. Wer hier INTEGER
 * schriebe, legte sich auf eine Form fest, die ihm niemand versprochen hat.
 */

import { likeMuster } from "./db.mjs";

const FELDER = "id, titel, text, von, gestellt, status, lauf, entschieden_von, begruendung, bemerkung, hinweis, flow, ausgaenge, frist_bis, entschieden_je";

/** Die Ausgänge der Weichen (je Flow die Kennung) stehen als JSON in einer Spalte TEXT. */
function alsAusgaenge(wert) {
  if (!wert) return {};
  try {
    const gelesen = typeof wert === "string" ? JSON.parse(wert) : wert;
    return gelesen && typeof gelesen === "object" ? gelesen : {};
  } catch {
    return {};
  }
}

/** Was die Zeile ist, wenn niemand mehr auf die Tabelle sieht. */
function alsVorgang(zeile) {
  return zeile ? { ...zeile, id: Number(zeile.id), lauf: zeile.lauf ?? null, ausgaenge: alsAusgaenge(zeile.ausgaenge), entschieden_je: alsAusgaenge(zeile.entschieden_je) } : null;
}

/** Die Nummer eines Laufs, wie sie in der Spalte steht. */
function alsLauf(lauf) {
  return lauf === null || lauf === undefined ? null : String(lauf);
}

export function vorgangsAblage(db) {
  const ablage = {
    /** Ein neuer Vorgang. Zurück kommt er so, wie er jetzt in der Ablage steht. */
    async anlegen(vorgang) {
      return alsVorgang(
        await db.eine(
          `INSERT INTO vorgaenge (titel, text, von, gestellt, status, lauf, hinweis)
           VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING ${FELDER}`,
          [vorgang.titel, vorgang.text, vorgang.von, vorgang.gestellt, vorgang.status, alsLauf(vorgang.lauf), vorgang.hinweis ?? null]
        )
      );
    },

    /** Alle, das Neueste oben. */
    async alle() {
      return (await db.abfrage(`SELECT ${FELDER} FROM vorgaenge ORDER BY id DESC`)).map(alsVorgang);
    },

    /**
     * Die, bei denen am Gerät noch etwas offen ist: wer noch wartet, und wer
     * genehmigt ist, solange der Satz des Laufs danach noch fehlt.
     */
    async wartende() {
      return (
        await db.abfrage(
          `SELECT ${FELDER} FROM vorgaenge
            WHERE lauf IS NOT NULL AND (status = 'wartet' OR (status = 'genehmigt' AND bemerkung IS NULL))
            ORDER BY id DESC`
        )
      ).map(alsVorgang);
    },

    /**
     * Die, deren Titel oder Text den Suchtext enthält, das Neueste oben, höchstens `grenze`.
     * Dieselben Vorgänge wie in `alle`, nur weniger: wer die Liste enger zieht, zieht auch das
     * hier enger (Muster Mandanten).
     */
    async suchen(begriff, grenze) {
      return (
        await db.abfrage(
          `SELECT ${FELDER} FROM vorgaenge
            WHERE LOWER(titel) LIKE $1 ESCAPE '\\' OR LOWER(COALESCE(text, '')) LIKE $1 ESCAPE '\\'
            ORDER BY id DESC LIMIT $2`,
          [likeMuster(begriff), grenze]
        )
      ).map(alsVorgang);
    },

    async eines(id) {
      return alsVorgang(await db.eine(`SELECT ${FELDER} FROM vorgaenge WHERE id = $1`, [id]));
    },

    /**
     * Titel und Text eines Vorgangs, der noch in Arbeit ist. Der Stand steht
     * im WHERE: ein Vorgang, der eben eingereicht wurde, ändert sich nicht
     * mehr, auch wenn zwei Anfragen sich kreuzen. `null`, wenn nichts geändert
     * wurde.
     */
    async aendern(id, { titel, text }) {
      const geaendert = await db.ausfuehren(
        "UPDATE vorgaenge SET titel = $1, text = $2 WHERE id = $3 AND status = 'in arbeit'",
        [titel, text, id]
      );
      return geaendert > 0 ? ablage.eines(id) : null;
    },

    /**
     * Den Stand eines Vorgangs fortschreiben. Titel, Text und Einreicher
     * ändert hier niemand; die Nummer des Laufs kommt einmal dazu, sobald es
     * ihn gibt, und bleibt dann.
     */
    async fortschreiben(id, felder) {
      await db.ausfuehren(
        `UPDATE vorgaenge
            SET status = $1, lauf = COALESCE(lauf, $2), entschieden_von = $3, begruendung = $4, bemerkung = $5, hinweis = $6,
                flow = COALESCE(flow, $8)
          WHERE id = $7`,
        [
          felder.status,
          alsLauf(felder.lauf),
          felder.entschieden_von ?? null,
          felder.begruendung ?? null,
          felder.bemerkung ?? null,
          felder.hinweis ?? null,
          id,
          felder.flow ?? null,
        ]
      );
      return ablage.eines(id);
    },

    /**
     * Nach dem Ja einer Stufe kommt die nächste (`kern/weiter.mjs`): der Vorgang wartet wieder, mit dem
     * Lauf und dem Flow dieser Stufe. Wer zuletzt entschieden hat, steht dann im Verlauf, nicht hier.
     */
    async weiterLaufen(id, { lauf, flow }) {
      await db.ausfuehren(
        `UPDATE vorgaenge
            SET status = 'wartet', lauf = $1, flow = $2, entschieden_von = NULL, begruendung = NULL, bemerkung = NULL, hinweis = NULL
          WHERE id = $3`,
        [alsLauf(lauf), flow, id]
      );
      return ablage.eines(id);
    },

    /**
     * An einer Weiche (Kontrakt 16) hat der Entscheider einen Ausgang gewählt: der Vorgang behält ihn je Flow,
     * denn `weiter` braucht ihn nach dem Ja, nach einem Nachtrag und nach einer Klärung noch einmal.
     */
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

    /** Bis wann die Stufe entscheiden soll, an der der Vorgang jetzt wartet (ISO-Zeitpunkt), oder `null`. */
    async fristSetzen(id, bis) {
      await db.ausfuehren("UPDATE vorgaenge SET frist_bis = $1 WHERE id = $2", [bis ?? null, id]);
      return ablage.eines(id);
    },

    /**
     * Nach einem Nein, das geklärt wird (`BEI_NEIN` „klaeren“ in kern/weiter.mjs): der Vorgang ist wieder in
     * Arbeit, ohne Lauf, und lässt sich ändern und neu einreichen. Der Satz, warum, steht als Hinweis. `flow`
     * ist dann die Stufe, die Nein sagte; neu eingereicht, geht der Vorgang wieder an sie.
     */
    async zurueckInArbeit(id, felder) {
      // Nach einer abgelaufenen Frist bleibt ihr Zeitpunkt (die Karte bleibt überfällig), nach einer Klärung fällt er weg.
      if (!felder.fristBleibt) await db.ausfuehren("UPDATE vorgaenge SET frist_bis = NULL WHERE id = $1", [id]);
      await db.ausfuehren(
        `UPDATE vorgaenge
            SET status = 'in arbeit', lauf = NULL, flow = $3, entschieden_von = NULL, begruendung = NULL, bemerkung = NULL, hinweis = $1
          WHERE id = $2`,
        [felder.hinweis ?? null, id, felder.flow ?? null]
      );
      return ablage.eines(id);
    },
  };
  return ablage;
}
