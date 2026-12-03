/**
 * Muster Mandanten: die Wege. HTTP und sonst nichts.
 *
 * Liegt in einer App aus der Vorlage unter `backend/wege/mandanten.mjs`.
 * Eingehängt wird sie mit `node .ara/tools/app.mjs --app <app> --add-pattern clients`;
 * das setzt diese Zeilen in `server.mjs` ein (dazu `melden` an den Kern):
 *
 *   import { mandantAblage } from "./ablage/mandanten.mjs";
 *   import { mandanten as mandantenKern, verwaltungsRolle } from "./kern/mandanten.mjs";
 *   import { mandantenWege } from "./wege/mandanten.mjs";
 *
 *   const mandantenFall = mandantenKern({
 *     ablage: mandantAblage(db),
 *     verwaltung: verwaltungsRolle(vereinbarung),
 *     // true: die Verwaltung sieht alle Mandanten, ohne zugeordnet zu sein. Das Interview fragt danach.
 *     alleSehen: false,
 *   });
 *   const mandanten = mandantenWege({
 *     mandanten: mandantenFall,
 *     // `sicht` ist ein Name, oder `{ benutzer, alle }` für eine Verwaltung, die alle sieht.
 *     vorgaenge: (sicht) =>
 *       kern({
 *         ablage: vorgangsAblage(db, sicht),
 *         geraet,
 *         name: NAME,
 *         regel: mandantenFall.regel,
 *         zustaendig: mandantenFall.zustaendig,
 *         // Was fehlt, bevor eingereicht wird: true oder der Satz dazu.
 *         bereit: () => true,
 *       }),
 *     angemeldet: (anfrage) => geraet.angemeldet(anfrage.headers),
 *   });
 *
 *   // im Server, vor den Wegen der Vorgänge:
 *   if (await mandanten(anfrage, antwort, pfad)) return;
 *
 * Die beiden Wege `/vorgaenge` der Vorlage in `server.mjs` fallen damit weg:
 * dieser hier antwortet vorher. Wer sie stehen lässt, lässt Wege stehen, die
 * nie jemand erreicht; die Ablage ohne Namen sähe dort ohnehin nichts.
 *
 * Die Wege, hinter `/apps/<id>/api/`:
 *
 *   GET    /mandanten         die Mandanten, die dieser Mensch sieht, und ob er verwaltet
 *   POST   /mandanten         einen anlegen. Nur die Verwaltung
 *   GET    /zuordnungen       alle Mandanten, gesehenen Konten, Zuordnungen. Nur die Verwaltung
 *   POST   /zuordnungen       `{ benutzer, mandant, entscheidet }` zuordnen, auch ein Konto,
 *                              das die App noch nie geöffnet hat (vorgemerkt). Nur die Verwaltung
 *   DELETE /zuordnungen       `?benutzer=…&mandant=…` lösen. Nur die Verwaltung
 *   GET    /vorgaenge                   die Vorgänge der eigenen Mandanten
 *   POST   /vorgaenge                   `{ titel, text, mandant }` anlegen, in Arbeit.
 *                                       Ein fremder Mandant: 404
 *   GET    /vorgaenge/<id>              ein Vorgang. Ein fremder: 404
 *   PUT    /vorgaenge/<id>              `{ titel, text }` ändern. Nach dem Einreichen 409
 *   POST   /vorgaenge/<id>/einreichen   einreichen, wenn `bereit` ja sagt, sonst 409
 *                                       mit dem Satz. Schon eingereicht: 409
 *   GET    /vorgaenge/<id>/original.png das Blatt der Vorlage für die Freigabe. Ein fremder: 404
 *
 * **Angelegt ist nicht eingereicht.** Ein Vorgang entsteht in Arbeit, Belege
 * kommen dazu, und erst `einreichen` startet die Freigabe. Danach ändert sich
 * nichts mehr an ihm, und jeder Weg, der es versucht, bekommt 409.
 *
 * **Jeder Name, der hier vorbeikommt, wird vermerkt**, auch auf einem Weg, den
 * diese Datei nicht bedient. Daraus wählt die Verwaltung beim Zuordnen, und
 * eine Vormerkung für diesen Namen gilt ab da als gesehen.
 *
 * **Fremd heißt 404, nicht 403.** Ein 403 sagte, dass es den Vorgang oder den
 * Mandanten gibt. 403 bekommt nur, wer die Verwaltung aufruft, ohne sie zu
 * haben: dass es sie gibt, ist kein Geheimnis.
 */

import { blatt } from "../kern/blatt.mjs";
import { gross, mit } from "../kern/akte.mjs";

function json(antwort, status, daten) {
  antwort.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  antwort.end(JSON.stringify(daten));
}

async function rumpfLesen(anfrage) {
  const teile = [];
  for await (const stueck of anfrage) teile.push(stueck);
  if (!teile.length) return {};
  try {
    return JSON.parse(Buffer.concat(teile).toString("utf8"));
  } catch {
    return null;
  }
}

/** Eine Antwort des Kerns mit `status`, ohne den Status im Rumpf. */
function antworten(antwort, { status, ...rest }) {
  json(antwort, status, rest);
}

export function mandantenWege({ mandanten, vorgaenge, angemeldet }) {
  return async function bedienen(anfrage, antwort, pfad) {
    const wer = angemeldet(anfrage);
    await mandanten.gesehen(wer);

    const teile = pfad.split("/").filter(Boolean);
    const verb = anfrage.method;

    if (teile[0] === "mandanten" && teile.length === 1) {
      if (verb === "GET") {
        json(antwort, 200, await mandanten.uebersicht(wer));
        return true;
      }
      if (verb === "POST") {
        const rumpf = await rumpfLesen(anfrage);
        if (!rumpf) json(antwort, 400, { fehler: `${gross(mit("der"))} war nicht lesbar.` });
        else antworten(antwort, await mandanten.anlegen(wer, rumpf));
        return true;
      }
    }

    if (teile[0] === "zuordnungen" && teile.length === 1) {
      if (verb === "GET") {
        antworten(antwort, await mandanten.verwalten(wer));
        return true;
      }
      if (verb === "POST") {
        const rumpf = await rumpfLesen(anfrage);
        if (!rumpf) json(antwort, 400, { fehler: "Die Zuordnung war nicht lesbar." });
        else antworten(antwort, await mandanten.zuordnen(wer, rumpf));
        return true;
      }
      if (verb === "DELETE") {
        const suche = new URL(anfrage.url, "http://app").searchParams;
        antworten(antwort, await mandanten.loesen(wer, { benutzer: suche.get("benutzer"), mandant: suche.get("mandant") }));
        return true;
      }
    }

    if (teile[0] !== "vorgaenge") return false;
    const kern = vorgaenge(mandanten.sicht(wer));

    if (teile.length === 1 && verb === "GET") {
      json(antwort, 200, { vorgaenge: await kern.auflisten() });
      return true;
    }

    if (teile.length === 1 && verb === "POST") {
      const rumpf = await rumpfLesen(anfrage);
      if (!rumpf) {
        json(antwort, 400, { fehler: "Der Vorgang war nicht lesbar." });
        return true;
      }
      const titel = String(rumpf.titel || "").trim().slice(0, 200);
      if (!titel) {
        json(antwort, 400, { fehler: "Ohne Titel gibt es keinen Vorgang." });
        return true;
      }
      const vorgang = await kern.anlegen({
        titel,
        text: String(rumpf.text || "").trim().slice(0, 2000),
        von: wer.benutzer,
        mandant: Number(rumpf.mandant),
      });
      if (!vorgang) json(antwort, 404, { fehler: `${gross(mit("dies", "akk"))} gibt es nicht.` });
      else json(antwort, 201, { vorgang });
      return true;
    }

    const id = Number(teile[1]);
    const nummer = Number.isInteger(id) && id > 0;
    if (teile.length === 2 && verb === "GET" && nummer) {
      const vorgang = await kern.holen(id);
      if (!vorgang) json(antwort, 404, { fehler: `Vorgang ${id} gibt es nicht.` });
      else json(antwort, 200, { vorgang });
      return true;
    }

    if (teile.length === 2 && verb === "PUT" && nummer) {
      const rumpf = await rumpfLesen(anfrage);
      if (!rumpf) {
        json(antwort, 400, { fehler: "Der Vorgang war nicht lesbar." });
        return true;
      }
      antworten(
        antwort,
        await kern.aendern(id, {
          titel: String(rumpf.titel || "").trim().slice(0, 200),
          text: String(rumpf.text || "").trim().slice(0, 2000),
        })
      );
      return true;
    }

    if (teile.length === 3 && teile[2] === "einreichen" && verb === "POST" && nummer) {
      antworten(antwort, await kern.einreichen(id, { wer: wer.benutzer }));
      return true;
    }

    // Das Blatt der Vorlage, das die Freigabe links zeigt (`original.png`), in derselben Sicht:
    // das Gerät holt es im Namen dessen, der eingereicht hat. Bis 0.77.0 antwortete hier 404,
    // und der Flow einer App mit Mandanten hielt mit „Original fehlt“.
    if (teile.length === 3 && teile[2] === "original.png" && verb === "GET" && nummer) {
      const vorgang = await kern.holen(id);
      if (!vorgang) {
        json(antwort, 404, { fehler: `Vorgang ${id} gibt es nicht.` });
        return true;
      }
      antwort.writeHead(200, { "content-type": "image/png", "cache-control": "no-store" });
      antwort.end(blatt(vorgang));
      return true;
    }

    json(antwort, 404, { fehler: `${verb} ${pfad} gibt es an den Vorgängen nicht.` });
    return true;
  };
}
