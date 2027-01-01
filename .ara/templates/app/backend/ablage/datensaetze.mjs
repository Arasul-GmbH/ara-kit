/**
 * Die Ablage der Datensätze: Stufe, Auswahl, Zuständig, Fälligkeit und
 * Positionen eines Vorgangs, dazu seine Notizen und Anhänge.
 *
 * Wie `ablage/vorgaenge.mjs` die eine Naht zur Datenbank für diese Dinge und
 * der einzige Ort mit ihrem SQL. Der Kern darüber (`kern/datensatz.mjs`)
 * kennt keine Tabelle. Der Schlüssel ist die Nummer des Vorgangs: ein
 * Datensatz ist kein zweites Ding, sondern das, was eine Fach-App über einen
 * Vorgang mehr weiß als die Vorlage.
 *
 * Positionen kommen als Liste herein und gehen als Liste hinaus, die Angaben
 * aus dem Formular als Objekt; dass beide als JSON-Text in einer Spalte
 * liegen, sieht nur diese Datei.
 *
 * Im Text der Angaben liegt neben den Feldern, was beim letzten Nein galt (`nein`, kern/nachdemnein.mjs), unter einem
 * Schlüssel, den kein Feld tragen kann: nach draußen geht es als eigene Eigenschaft, nie als Angabe.
 */

const NEIN = "#nein";
/** Seit wann der Datensatz in seiner Stufe steht (`seit`), für die Frist einer Spalte; wie `nein` neben den Angaben. */
const SEIT = "#seit";
const FELDER = "vorgang, stufe, grund, auswahl, zustaendig, faellig, positionen, angaben, geaendert";

function alsListe(text) {
  try {
    const liste = JSON.parse(text || "[]");
    return Array.isArray(liste) ? liste : [];
  } catch {
    return [];
  }
}

/** Die Angaben aus dem Formular, ein Objekt aus Feld und Wert; was keines ist, wird ein leeres. */
function alsAngaben(text) {
  try {
    const angaben = JSON.parse(text || "{}");
    return angaben && typeof angaben === "object" && !Array.isArray(angaben) ? angaben : {};
  } catch {
    return {};
  }
}

function alsDatensatz(zeile) {
  if (!zeile) return null;
  const { [NEIN]: nein = null, [SEIT]: seit = null, ...angaben } = alsAngaben(zeile.angaben);
  return { ...zeile, vorgang: Number(zeile.vorgang), positionen: alsListe(zeile.positionen), angaben, nein, seit };
}

function alsNotiz(zeile) {
  return { id: Number(zeile.id), vorgang: Number(zeile.vorgang), von: zeile.von, am: zeile.am, text: zeile.text, nur_fuer: alsListe(zeile.nur_fuer) };
}

function alsAnhang(zeile) {
  return {
    id: Number(zeile.id),
    vorgang: Number(zeile.vorgang),
    name: zeile.name,
    typ: zeile.typ,
    groesse: Number(zeile.groesse),
    von: zeile.von,
    am: zeile.am,
    nur_fuer: alsListe(zeile.nur_fuer),
  };
}

export function datensatzAblage(db) {
  const ablage = {
    /** Alle Datensätze. Wer davon was sehen darf, entscheidet der Kern mit der Liste der Vorgänge. */
    async alle() {
      return (await db.abfrage(`SELECT ${FELDER} FROM datensaetze`)).map(alsDatensatz);
    },

    async eines(vorgang) {
      return alsDatensatz(await db.eine(`SELECT ${FELDER} FROM datensaetze WHERE vorgang = $1`, [vorgang]));
    },

    /**
     * Einen Datensatz schreiben, ganz. Gibt es noch keine Zeile, entsteht sie; sonst wird sie
     * überschrieben. Zwei Wege statt `ON CONFLICT`, weil beide Datenbanken das gleich verstehen
     * und der Kern ohnehin den ganzen Datensatz hält.
     */
    async schreiben(datensatz) {
      const werte = [
        datensatz.stufe,
        datensatz.grund ?? null,
        datensatz.auswahl ?? null,
        datensatz.zustaendig ?? null,
        datensatz.faellig ?? null,
        JSON.stringify(datensatz.positionen ?? []),
        new Date().toISOString(),
        datensatz.vorgang,
        JSON.stringify({ ...(datensatz.angaben ?? {}), ...(datensatz.nein ? { [NEIN]: datensatz.nein } : {}), ...(datensatz.seit ? { [SEIT]: datensatz.seit } : {}) }),
      ];
      const geaendert = await db.ausfuehren(
        `UPDATE datensaetze
            SET stufe = $1, grund = $2, auswahl = $3, zustaendig = $4, faellig = $5, positionen = $6, geaendert = $7, angaben = $9
          WHERE vorgang = $8`,
        werte
      );
      if (!geaendert) {
        await db.ausfuehren(
          `INSERT INTO datensaetze (stufe, grund, auswahl, zustaendig, faellig, positionen, geaendert, vorgang, angaben)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          werte
        );
      }
      return ablage.eines(datensatz.vorgang);
    },

    /** Was beim Nein einer Stufe galt (`{ flow, werte }`, kern/nachdemnein.mjs). Ohne Datensatz gibt es nichts zu merken. */
    async neinMerken(vorgang, nein) {
      const da = await ablage.eines(vorgang);
      return da ? ablage.schreiben({ ...da, nein }) : null;
    },

    /** Die Notizen eines Vorgangs, die älteste oben. */
    async notizen(vorgang) {
      return (await db.abfrage("SELECT id, vorgang, von, am, text, nur_fuer FROM notizen WHERE vorgang = $1 ORDER BY id", [vorgang])).map(alsNotiz);
    },

    /**
     * Wie viele Notizen und Anhänge je Vorgang liegen, für die Zahlen an den Reitern: je Schreiber und Bezug (`nur_fuer`), damit
     * der Kern nur zählt, was der Fragende sehen darf (Fremdtests 13 und 14 nach K37, Runde 1: „2 Notizen“, die Liste leer).
     */
    async zaehlen() {
      const zahlen = new Map();
      // Die Namen der Anhänge dazu: ihre Art steht vorn („Kostenvoranschlag: scan.pdf“), und daran sieht die Karte, ob einer fehlt.
      for (const zeile of await db.abfrage("SELECT vorgang, name FROM anhaenge")) {
        const da = zahlen.get(Number(zeile.vorgang)) ?? { notizen: [], anhaenge: [], namen: [] };
        da.namen.push(zeile.name);
        zahlen.set(Number(zeile.vorgang), da);
      }
      for (const art of ["notizen", "anhaenge"]) {
        for (const zeile of await db.abfrage(`SELECT vorgang, von, nur_fuer, COUNT(*) AS anzahl FROM ${art} GROUP BY vorgang, von, nur_fuer`)) {
          const da = zahlen.get(Number(zeile.vorgang)) ?? { notizen: [], anhaenge: [], namen: [] };
          da[art].push({ von: zeile.von, nur_fuer: alsListe(zeile.nur_fuer), anzahl: Number(zeile.anzahl) });
          zahlen.set(Number(zeile.vorgang), da);
        }
      }
      return zahlen;
    },

    /** `nur_fuer`: die eingeschränkten Felder, auf die sich die Notiz bezieht (K37); leer sieht sie jeder mit dem Vorgang. */
    async notieren({ vorgang, von, text, nur_fuer = [] }) {
      return alsNotiz(
        await db.eine("INSERT INTO notizen (vorgang, von, am, text, nur_fuer) VALUES ($1, $2, $3, $4, $5) RETURNING id, vorgang, von, am, text, nur_fuer", [
          vorgang,
          von,
          new Date().toISOString(),
          text,
          nur_fuer?.length ? JSON.stringify(nur_fuer) : null,
        ])
      );
    },

    /** Die Anhänge eines Vorgangs, ohne ihre Bytes. */
    async anhaenge(vorgang) {
      return (await db.abfrage("SELECT id, vorgang, name, typ, groesse, von, am, nur_fuer FROM anhaenge WHERE vorgang = $1 ORDER BY id", [vorgang])).map(alsAnhang);
    },

    /** Ein Anhang mit seinen Bytes, oder `null`. */
    async anhang(vorgang, id) {
      const zeile = await db.eine("SELECT id, vorgang, name, typ, groesse, inhalt, von, am, nur_fuer FROM anhaenge WHERE vorgang = $1 AND id = $2", [vorgang, id]);
      return zeile ? { ...alsAnhang(zeile), inhalt: Buffer.from(zeile.inhalt) } : null;
    },

    async anhaengen({ vorgang, name, typ, inhalt, von, nur_fuer = [] }) {
      return alsAnhang(
        await db.eine(
          `INSERT INTO anhaenge (vorgang, name, typ, groesse, inhalt, von, am, nur_fuer)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id, vorgang, name, typ, groesse, von, am, nur_fuer`,
          [vorgang, name, typ, inhalt.length, inhalt, von, new Date().toISOString(), nur_fuer?.length ? JSON.stringify(nur_fuer) : null]
        )
      );
    },

    /** Einen Anhang entfernen. `true`, wenn es ihn gab. */
    async entfernen(vorgang, id) {
      return (await db.ausfuehren("DELETE FROM anhaenge WHERE vorgang = $1 AND id = $2", [vorgang, id])) > 0;
    },
  };
  return ablage;
}
