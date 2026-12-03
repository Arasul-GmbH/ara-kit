/**
 * Die Wege der Fach-App: Stufen, Auswahl und Datensätze.
 *
 *   GET    /stufen                              Ablauf und Stufen daneben (`kern/stufen.mjs`)
 *   GET    /auswahl                             die Liste, aus der man beim Anlegen wählt
 *   GET    /formular                            die Felder des Formulars „Neu“ (`kern/formular.json`)
 *   GET    /datensaetze                         je sichtbarem Vorgang Stufe, Summe, Fälligkeit, Zahlen
 *   GET    /datensaetze/{id}                    einer, mit Positionen
 *   PUT    /datensaetze/{id}                    Auswahl, Zuständig, Fälligkeit, Positionen, Angaben speichern
 *   POST   /datensaetze/{id}/stufe              in eine Stufe ziehen, `{ stufe, grund }`
 *   GET    /datensaetze/{id}/notizen            die Notizen, die älteste oben
 *   POST   /datensaetze/{id}/notizen            eine Notiz, `{ text }`
 *   GET    /datensaetze/{id}/anhaenge           die Anhänge, ohne Bytes
 *   POST   /datensaetze/{id}/anhaenge           Bytes im Rumpf, Name in `x-dateiname`, Typ in `content-type`
 *   GET    /datensaetze/{id}/anhaenge/{nr}      die Bytes eines Anhangs
 *   DELETE /datensaetze/{id}/anhaenge/{nr}      einen Anhang entfernen, nur in Arbeit
 *
 * **Ein eigener Pfad und nicht `/vorgaenge/{id}/…`**: Muster wie Mandanten
 * bedienen `/vorgaenge` selbst, und diese Wege sollen daneben bestehen.
 *
 * **Wer was sieht, sagt die Sicht.** `sicht(anfrage)` gibt die Ablage der
 * Vorgänge in der Sicht dessen, der fragt; ein Vorgang, den sie nicht kennt,
 * ist hier 404, auch wenn es seinen Datensatz gibt. `einreichen(anfrage, id,
 * wer)` reicht in derselben Sicht ein, mit der Regel, wer entscheidet. Die
 * Vorlage sieht alle und reicht über ihren Kern ein; das Muster Mandanten
 * setzt beides auf seine Sicht und seine Regel.
 */

function json(antwort, status, daten) {
  antwort.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  antwort.end(JSON.stringify(daten));
}

async function rumpfLesen(anfrage, grenze = 200_000) {
  const teile = [];
  let laenge = 0;
  for await (const stueck of anfrage) {
    laenge += stueck.length;
    if (laenge > grenze) return null;
    teile.push(stueck);
  }
  if (!teile.length) return {};
  try {
    const rumpf = JSON.parse(Buffer.concat(teile).toString("utf8"));
    return rumpf && typeof rumpf === "object" && !Array.isArray(rumpf) ? rumpf : null;
  } catch {
    return null;
  }
}

/** Die Bytes eines Anhangs, oder `null` über der Grenze. Wie im Muster Dokumente. */
function bytesLesen(anfrage, grenze) {
  return new Promise((fertig, gescheitert) => {
    let teile = [];
    let laenge = 0;
    let zuViel = false;
    anfrage.on("data", (stueck) => {
      if (zuViel) return;
      laenge += stueck.length;
      if (laenge > grenze) {
        zuViel = true;
        teile = [];
        return;
      }
      teile.push(stueck);
    });
    anfrage.on("end", () => fertig(zuViel ? null : Buffer.concat(teile)));
    anfrage.on("error", gescheitert);
  });
}

function dateiname(anfrage) {
  const roh = anfrage.headers["x-dateiname"];
  if (!roh) return "";
  try {
    return decodeURIComponent(String(roh));
  } catch {
    return String(roh);
  }
}

function typ(anfrage) {
  return String(anfrage.headers["content-type"] || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
}

export function datensatzWege({ kern, sicht, einreichen, von }) {
  return async function bedienen(anfrage, antwort, pfad) {
    const teile = pfad.split("/").filter(Boolean);
    const methode = anfrage.method;

    if (pfad === "/stufen" && methode === "GET") {
      json(antwort, 200, kern.stufen);
      return true;
    }
    if (pfad === "/auswahl" && methode === "GET") {
      json(antwort, 200, kern.auswahl);
      return true;
    }
    if (pfad === "/formular" && methode === "GET") {
      json(antwort, 200, kern.formular ?? { titel: "Neuer Vorgang", felder: [] });
      return true;
    }
    if (teile[0] !== "datensaetze") return false;

    const ablage = sicht(anfrage);
    if (teile.length === 1 && methode === "GET") {
      json(antwort, 200, { datensaetze: await kern.auflisten(await ablage.alle()), grenze_bytes: kern.grenzeBytes });
      return true;
    }

    const id = Number(teile[1]);
    const vorgang = Number.isInteger(id) && id > 0 ? await ablage.eines(id) : null;
    if (!vorgang) {
      json(antwort, 404, { fehler: `Einen Vorgang ${teile[1]} gibt es hier nicht.` });
      return true;
    }
    const wer = von(anfrage);

    if (teile.length === 2 && methode === "GET") {
      json(antwort, 200, { datensatz: await kern.holen(vorgang) });
      return true;
    }
    if (teile.length === 2 && methode === "PUT") {
      const rumpf = await rumpfLesen(anfrage);
      if (!rumpf) {
        json(antwort, 400, { fehler: "Der Datensatz war nicht lesbar." });
        return true;
      }
      const { status, datensatz, fehler } = await kern.speichern(vorgang, rumpf);
      json(antwort, status, fehler ? { fehler } : { datensatz });
      return true;
    }
    if (teile.length === 3 && teile[2] === "stufe" && methode === "POST") {
      const rumpf = await rumpfLesen(anfrage);
      if (!rumpf || typeof rumpf.stufe !== "string") {
        json(antwort, 400, { fehler: "Welche Stufe, stand nicht in der Anfrage." });
        return true;
      }
      const { status, datensatz, vorgang: danach, fehler } = await kern.verschieben(vorgang, rumpf, wer, (id, wer) => einreichen(anfrage, id, wer), (id, satz) =>
        ablage.fortschreiben(id, { status: "in arbeit", hinweis: satz })
      );
      json(antwort, status, fehler ? { fehler, vorgang: danach } : { datensatz, vorgang: danach });
      return true;
    }
    if (teile.length === 3 && teile[2] === "notizen" && methode === "GET") {
      json(antwort, 200, { notizen: await kern.notizen(vorgang) });
      return true;
    }
    if (teile.length === 3 && teile[2] === "notizen" && methode === "POST") {
      const rumpf = await rumpfLesen(anfrage);
      const { status, notiz, fehler } = await kern.notieren(vorgang, rumpf?.text, wer);
      json(antwort, status, fehler ? { fehler } : { notiz });
      return true;
    }
    if (teile.length === 3 && teile[2] === "anhaenge" && methode === "GET") {
      json(antwort, 200, { anhaenge: await kern.anhaenge(vorgang), grenze_bytes: kern.grenzeBytes });
      return true;
    }
    if (teile.length === 3 && teile[2] === "anhaenge" && methode === "POST") {
      const inhalt = await bytesLesen(anfrage, kern.grenzeBytes);
      if (inhalt === null) {
        json(antwort, 413, { fehler: `Größer als ${(kern.grenzeBytes / 1_000_000).toLocaleString("de-DE")} MB nimmt diese App nicht an.` });
        return true;
      }
      const { status, anhang, fehler } = await kern.anhaengen(vorgang, { name: dateiname(anfrage), typ: typ(anfrage), inhalt }, wer);
      json(antwort, status, fehler ? { fehler } : { anhang });
      return true;
    }
    const nr = Number(teile[3]);
    if (teile.length === 4 && teile[2] === "anhaenge" && Number.isInteger(nr) && nr > 0) {
      if (methode === "GET") {
        const anhang = await kern.anhang(vorgang, nr);
        if (!anhang) {
          json(antwort, 404, { fehler: `Anhang ${nr} gibt es an Vorgang ${vorgang.id} nicht.` });
          return true;
        }
        antwort.writeHead(200, {
          "content-type": anhang.typ,
          "content-length": anhang.inhalt.length,
          "content-disposition": `inline; filename*=UTF-8''${encodeURIComponent(anhang.name)}`,
          "cache-control": "private, no-store",
          "x-content-type-options": "nosniff",
        });
        antwort.end(anhang.inhalt);
        return true;
      }
      if (methode === "DELETE") {
        const { status, fehler } = await kern.entfernen(vorgang, nr);
        json(antwort, status, fehler ? { fehler } : { entfernt: nr });
        return true;
      }
    }

    json(antwort, 405, { fehler: `${methode} ${pfad} gibt es an den Datensätzen nicht.` });
    return true;
  };
}
