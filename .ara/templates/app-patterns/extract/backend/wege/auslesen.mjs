/**
 * Muster Dokument auslesen: die Wege. HTTP und sonst nichts.
 *
 * Setzt das Muster Dokumente voraus: dessen Tabelle, Ablage und Wege liegen
 * schon in der App. Liegt unter `backend/wege/auslesen.mjs` und wird mit
 * `app.mjs --add-pattern documents,extract` eingehängt; das setzt diese Zeilen in
 * `server.mjs`, unter die des Musters Dokumente:
 *
 *   import { auslesungsAblage } from "./ablage/auslesungen.mjs";
 *   import { auslesen as auslesenKern } from "./kern/auslesen.mjs";
 *   import { auslesenWege } from "./wege/auslesen.mjs";
 *
 *   const auslesen = auslesenWege({
 *     kern: auslesenKern({ dokumente: dokumentAblage(db), auslesungen: auslesungsAblage(db), geraet }),
 *     von: (anfrage) => geraet.angemeldet(anfrage.headers).benutzer,
 *   });
 *
 *   // im Server, VOR den Wegen der Dokumente und vor dem 404:
 *   if (await auslesen(anfrage, antwort, pfad)) return;
 *
 * Vor den Dokumenten, weil beide unter `dokumente/` antworten und das Muster
 * Dokumente einen Weg, den es nicht kennt, mit 405 beantwortet.
 *
 * Die Wege, hinter `/apps/<id>/api/`:
 *
 *   GET  /auslesen                     kann das Gerät auslesen, und wenn nicht, warum
 *   GET  /dokumente/<id>/auslesungen   das Protokoll eines Dokuments. Eines, das es
 *                                      nicht gibt und nie gab: 404
 *   POST /dokumente/<id>/auslesen      auslesen lassen. Wartet, bis das Modell
 *                                      geantwortet hat: eine halbe Minute ist
 *                                      normal, mehrere Minuten sind es, wenn
 *                                      das Modell erst geladen wird
 *   POST /dokumente/<id>/felder        die Felder von Hand, `{ "felder": { … } }`. Geht
 *                                      auch ohne KI am Gerät und berichtigt, was ein
 *                                      Modell falsch las
 */

function json(antwort, status, daten) {
  antwort.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  antwort.end(JSON.stringify(daten));
}

/** Die Felder aus dem Rumpf, oder `null`. Mehr als ein paar Seiten Text trägt kein Formular ein. */
async function felderLesen(anfrage) {
  const teile = [];
  let groesse = 0;
  for await (const stueck of anfrage) {
    groesse += stueck.length;
    if (groesse <= 200_000) teile.push(stueck);
  }
  if (groesse > 200_000) return null;
  try {
    const felder = JSON.parse(Buffer.concat(teile).toString("utf8"))?.felder;
    return felder && typeof felder === "object" && !Array.isArray(felder) ? felder : null;
  } catch {
    return null;
  }
}

export function auslesenWege({ kern, von }) {
  return async function bedienen(anfrage, antwort, pfad) {
    const teile = pfad.split("/").filter(Boolean);

    if (teile.length === 1 && teile[0] === "auslesen" && anfrage.method === "GET") {
      json(antwort, 200, await kern.lage());
      return true;
    }

    if (teile[0] !== "dokumente" || teile.length !== 3 || !["auslesen", "auslesungen", "felder"].includes(teile[2])) return false;
    const id = Number(teile[1]);
    if (!Number.isInteger(id) || id <= 0) {
      json(antwort, 404, { fehler: `${pfad} ist kein Dokument.` });
      return true;
    }

    if (teile[2] === "auslesungen" && anfrage.method === "GET") {
      const auslesungen = await kern.protokoll(id);
      if (!auslesungen) json(antwort, 404, { fehler: `Dokument ${id} gibt es nicht.` });
      else json(antwort, 200, { auslesungen });
      return true;
    }

    if (teile[2] === "auslesen" && anfrage.method === "POST") {
      const lage = await kern.lage();
      if (!lage.kann) {
        json(antwort, 503, { fehler: lage.grund });
        return true;
      }
      const auslesung = await kern.anstossen(id, von(anfrage));
      if (!auslesung) json(antwort, 404, { fehler: `Dokument ${id} gibt es nicht.` });
      else json(antwort, 201, { auslesung });
      return true;
    }

    if (teile[2] === "felder" && anfrage.method === "POST") {
      const felder = await felderLesen(anfrage);
      if (!felder) {
        json(antwort, 400, { fehler: "Die Angaben waren nicht lesbar. Bitte noch einmal eintragen." });
        return true;
      }
      const auslesung = await kern.eintragen(id, felder, von(anfrage));
      if (!auslesung) json(antwort, 404, { fehler: `Dokument ${id} gibt es nicht.` });
      else if (auslesung.leer) json(antwort, 400, { fehler: "Es ist noch kein Feld ausgefüllt." });
      else json(antwort, 201, { auslesung });
      return true;
    }

    json(antwort, 405, { fehler: `${anfrage.method} ${pfad} gibt es am Auslesen nicht.` });
    return true;
  };
}
