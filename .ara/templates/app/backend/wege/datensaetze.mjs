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
 *   POST   /datensaetze/{id}/notizen            eine Notiz, `{ text, felder? }` (`felder`: eingeschränkte Felder, auf die sie sich bezieht)
 *   GET    /datensaetze/{id}/anhaenge           die Anhänge, ohne Bytes
 *   POST   /datensaetze/{id}/anhaenge           Bytes im Rumpf, Name in `x-dateiname`, Typ in `content-type`, Art aus dem Plan in `x-anhang-art`, `x-nur-fuer` Felder, `x-fuer-alle: ja` (ein PDF ohne Beträge)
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
 *
 * **Wer welches Feld sieht, sagt `felder`** (`kern/sicht.mjs`, aus dem Plan):
 * jeder Datensatz verlässt diese Wege nur mit den Angaben, die der Fragende
 * sehen darf, und ein Feld, das er nicht ändern darf, weist `PUT` mit 403 ab.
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

/** Wer alles sieht und ändert: ohne `felder` (eine App von vor 0.107.0) bleibt jede Angabe, wie sie ist. */
const ALLE_FELDER = { sieht: () => true, aendert: () => true, eingeschraenkt: () => false, angaben: (a) => a ?? {}, verboten: () => [], wer: () => "", werSieht: () => "", inRolle: () => true, entscheidet: () => true };

export function datensatzWege({ kern, sicht, einreichen, ablehnen = null, von, felder = () => ALLE_FELDER, aktuell = null }) {
  return async function bedienen(anfrage, antwort, pfad) {
    const teile = pfad.split("/").filter(Boolean);
    const methode = anfrage.method;
    // Wer welches Feld sieht (`kern/sicht.mjs`): jeder Datensatz geht nur mit den Angaben hinaus, die der Fragende sehen darf.
    const seine = felder(anfrage) ?? ALLE_FELDER;
    // Wer in eine Spalte ziehen darf, sagt der Plan (`ziehen` je Stand, „Wer zieht hierher“): eine Spalte ohne die Rolle des
    // Fragenden steht für ihn nicht unter `darf.nach`, und Ziehen dorthin weist der Weg mit 403 ab (Fremdtest 13 nach K35).
    const stufeVon = (id) => [...(kern.stufen?.ablauf ?? []), ...(kern.stufen?.aus ?? [])].find((s) => s.id === id) ?? null;
    // Je Weg ein anderer Mensch (`ziehenBei`, „Objektleitung bei Nachreinigung; Buchhaltung bei Gutschrift“): hat der Fall einen
    // dieser Wege, ziehen nur dessen Rollen (Fremdtest 14 nach K36).
    const flachWort = (x) => String(x ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    const rollenFuer = (s, wege = []) => {
      const je = Object.entries(s?.ziehenBei ?? {}).filter(([weg]) => (wege ?? []).some((w) => flachWort(w) === flachWort(weg)));
      return je.length ? [...new Set(je.flatMap(([, rollen]) => rollen))] : s?.ziehen ?? [];
    };
    const darfZiehen = (id, wege = []) => {
      const rollen = rollenFuer(stufeVon(id), wege);
      return !rollen.length || (typeof seine.inRolle === "function" ? seine.inRolle(rollen) : true);
    };
    // Ein Haken, den eine Spalte verlangt („Gutschrift gebucht“), trägt ein, wer dorthin zieht, sofern der Plan nicht schon je Feld
    // sagt, wer ihn ändert (Fremdtests 13 bis 15 nach K38: jeder mit Zugang setzte ihn).
    const spalteDes = (feld) => (kern.stufen?.ablauf ?? []).find((s) => (s.erstWenn ?? []).includes(feld) && s.ziehen?.length) ?? null;
    const hakenRollen = (feld, wege = []) => {
      if (!(kern.erstNachEntscheidung ?? []).includes(feld) || seine.eingeschraenkt?.(feld)) return [];
      return rollenFuer(spalteDes(feld), wege);
    };
    const darfHaken = (feld, wege) => {
      const rollen = hakenRollen(feld, wege);
      return !rollen.length || (typeof seine.inRolle === "function" ? seine.inRolle(rollen) : true);
    };
    // Einen Betrag berichtigen, solange die erste Stufe entscheidet oder nach oben danach, darf auch, wer ihn sieht und eine Stufe
    // entscheidet: wer ihn eintrug, sieht ihn oft nicht, und sonst berichtigte ihn niemand (Fremdtest 13 nach K38).
    const berichtigt = (feld, d) => (d?.darf?.berichtigen ?? []).includes(feld) && seine.sieht(feld) && Boolean(seine.entscheidet?.());
    // Aus der Klärung ablehnen darf, wer den Wert nach dem Nein einträgt, sonst wer den Fall einreichte, und wer eine Stufe entscheidet.
    const nachNeinNamen = (kern.formular?.felder ?? []).filter((f) => f.nachNein && seine.eingeschraenkt?.(f.name)).map((f) => f.name);
    const darfAblehnen = (vorgang) => Boolean(seine.entscheidet?.()) || (nachNeinNamen.length ? nachNeinNamen.some((f) => seine.aendert(f)) : Boolean(vorgang?.von) && vorgang.von === von(anfrage));
    const istAbgelehnt = (id) => Boolean(stufeVon(id)?.abgelehnt);
    const darfNach = (id, d, vorgang) => darfZiehen(id, d.wege) && (!istAbgelehnt(id) || vorgang?.status !== "in arbeit" || (typeof ablehnen === "function" && darfAblehnen(vorgang)));
    // Positionen und Summe folgen der Sicht je Feld wie jede Angabe (Fremdtest 15 nach K38).
    const posten = (d) => (seine.sieht("positionen") ? {} : { positionen: [], summe_cent: 0 });
    const gefiltert = (d, vorgang) =>
      d
        ? {
            ...d,
            ...posten(d),
            angaben: seine.angaben(d.angaben),
            ...(d.darf
              ? {
                  darf: {
                    ...d.darf,
                    nach: (d.darf.nach ?? []).filter((id) => darfNach(id, d, vorgang)),
                    ...(d.darf.nachtragen ? { nachtragen: d.darf.nachtragen.filter((f) => (seine.aendert(f) || berichtigt(f, d)) && darfHaken(f, d.wege) && !((d.darf.berichtigen ?? []).includes(f) && !seine.sieht(f))) } : {}),
                    ...(d.darf.berichtigen ? { berichtigen: d.darf.berichtigen.filter((f) => seine.sieht(f) && (seine.aendert(f) || berichtigt(f, d))) } : {}),
                    ...(d.darf.zuruecknehmen ? { zuruecknehmen: d.darf.zuruecknehmen.filter((f) => seine.sieht(f) && seine.aendert(f) && darfHaken(f, d.wege)) } : {}),
                  },
                }
              : {}),
          }
        : d;

    if (pfad === "/stufen" && methode === "GET") {
      json(antwort, 200, kern.stufen);
      return true;
    }
    if (pfad === "/auswahl" && methode === "GET") {
      json(antwort, 200, kern.auswahl);
      return true;
    }
    if (pfad === "/formular" && methode === "GET") {
      const formular = kern.formular ?? { titel: "Neuer Vorgang", felder: [] };
      json(antwort, 200, { ...formular, felder: (formular.felder ?? []).map((f) => ({ ...f, sieht: seine.sieht(f.name), aendert: seine.aendert(f.name), eingeschraenkt: Boolean(seine.eingeschraenkt?.(f.name)) })), anhaenge: (formular.anhaenge ?? []).map((a) => ({ ...a, sieht: seine.sieht(a.name), aendert: seine.aendert(a.name) })) });
      return true;
    }
    if (teile[0] !== "datensaetze") return false;

    const ablage = sicht(anfrage);
    if (teile.length === 1 && methode === "GET") {
      const alle = await ablage.alle();
      const je = new Map(alle.map((v) => [v.id, v]));
      json(antwort, 200, { datensaetze: (await kern.auflisten(alle, { wer: von(anfrage), sieht: seine.sieht })).map((d) => gefiltert(d, je.get(d.vorgang))), grenze_bytes: kern.grenzeBytes });
      return true;
    }

    const id = Number(teile[1]);
    let vorgang = Number.isInteger(id) && id > 0 ? await ablage.eines(id) : null;
    if (!vorgang) {
      json(antwort, 404, { fehler: `Einen Vorgang ${teile[1]} gibt es hier nicht.` });
      return true;
    }
    const wer = von(anfrage);

    if (teile.length === 2 && methode === "GET") {
      json(antwort, 200, { datensatz: gefiltert(await kern.holen(vorgang, { wer, sieht: seine.sieht }), vorgang) });
      return true;
    }
    if (teile.length === 2 && methode === "PUT") {
      const rumpf = await rumpfLesen(anfrage);
      if (!rumpf) {
        json(antwort, 400, { fehler: "Der Datensatz war nicht lesbar." });
        return true;
      }
      // Ein Feld eintragen, das die Person nicht ändern darf, weist das Backend ab, nicht nur die Oberfläche.
      // In der Klärung nach einem Nein ändert ein eingeschränktes Feld nur, wer es auch sieht: blind überschrieben, ließe
      // sich die Stufe, die Nein sagte, mit einem kleineren Betrag umgehen (K37, Fremdtest 13 nach K36, Runde 4).
      // Ebenso, solange entschieden wird (Fremdtest 13 nach K38, Runde 2: die Disposition, die den Schadenswert beim Anlegen
      // einträgt und nicht sieht, setzte ihn während der Prüfung von 800 auf 50 Euro). Beim Anlegen bleibt das blinde Eintragen.
      const inKlaerung = vorgang.status === "in arbeit" && Boolean(vorgang.flow);
      const eingereicht = inKlaerung || vorgang.status === "wartet";
      // Nach der Entscheidung trägt man in ein leeres Feld auch blind ein; berichtigen nur, wer den Wert sieht.
      const jetzt = await kern.holen(vorgang);
      const steht = vorgang.status === "genehmigt" ? jetzt?.angaben ?? {} : {};
      const blind = (feld) => (eingereicht || (steht[feld] !== undefined && steht[feld] !== null && steht[feld] !== "")) && seine.eingeschraenkt?.(feld) && !seine.sieht(feld);
      const angegeben = rumpf.angaben && typeof rumpf.angaben === "object" ? Object.keys(rumpf.angaben) : [];
      const verboten = [...new Set(seine.verboten(rumpf.angaben ?? {}))].filter((f) => !berichtigt(f, jetzt));
      const haken = angegeben.filter((f) => !darfHaken(f, jetzt?.wege));
      const fremdePosten = "positionen" in rumpf && !seine.aendert("positionen");
      const blinde = angegeben.filter((f) => blind(f) && !verboten.includes(f));
      if (verboten.length || blinde.length || haken.length || fremdePosten) {
        const bez = (f) => kern.formular?.felder?.find((x) => x.name === f)?.bezeichnung ?? f;
        const saetze = [];
        if (haken.length) saetze.push(`${haken.map(bez).join(", ")} ${haken.length === 1 ? "trägt" : "tragen"} nur ein, wer den Fall danach weiterzieht: ${[...new Set(haken.flatMap((f) => hakenRollen(f, jetzt?.wege)))].join(", ")}.`);
        if (fremdePosten) saetze.push(`Die Positionen trägt nur ein, wer dazu gehört: ${seine.wer("positionen")}.`);
        if (verboten.length) saetze.push(`${verboten.map(bez).join(", ")} ${verboten.length === 1 ? "trägt" : "tragen"} nur ein, wer dazu gehört: ${[...new Set(verboten.map((f) => seine.wer(f)))].join("; ")}.`);
        if (blinde.length) saetze.push(`${blinde.map(bez).join(", ")} ${blinde.length === 1 ? "ändert" : "ändern"} nach dem Einreichen nur, wer es auch sieht${seine.werSieht ? `: ${[...new Set(blinde.map((f) => seine.werSieht(f)))].join("; ")}` : ""}.`);
        json(antwort, 403, { fehler: saetze.join(" ") });
        return true;
      }
      // Wartet der Vorgang, erst den Stand vom Gerät: hat die Stufe schon entschieden und die App es noch nicht abgeholt, gilt
      // der Betrag, über den sie entschied, und ein kleinerer hält die spätere Stufe nicht mehr fern (Fremdtest 11 nach K37,
      // Runde 3). Gibt das Gerät keine Auskunft, bleibt ein Betrag, an dem eine Bedingung hängt, wie er ist.
      if (vorgang.status === "wartet" && typeof aktuell === "function") {
        const stand = await aktuell(vorgang.id);
        if (stand?.vorgang) vorgang = (await ablage.eines(vorgang.id)) ?? vorgang;
        const bedingung = new Set(kern.bezug?.bedingungsFelder ?? []);
        const heikel = Object.keys(rumpf.angaben ?? {}).filter((f) => bedingung.has(f));
        // Findet der Kern den Vorgang nicht (eine Sicht, die ihn nicht kennt), gilt dasselbe wie ohne Auskunft (Fremdtests 12
        // und 14 nach K37, Runde 4: unter Muster 7 sah `aktuell` keinen Vorgang, und die Zustimmung ließ sich umgehen).
        if ((stand?.unsicher || !stand?.vorgang) && heikel.length) {
          const namen = heikel.map((f) => kern.formular?.felder?.find((x) => x.name === f)?.bezeichnung ?? f);
          json(antwort, 409, { fehler: `Ob über Vorgang ${vorgang.id} schon entschieden ist, sagt das Gerät gerade nicht. ${namen.join(", ")} bleibt deshalb, wie es ist; bitte gleich noch einmal versuchen.` });
          return true;
        }
      }
      const { status, datensatz, fehler } = await kern.speichern(vorgang, rumpf);
      // Wer in der Klärung den Wert nach dem Nein einträgt („kleinere Gutschrift“), stimmt ihm nicht selbst zu: er zählt für die
      // vier Augen wie eine Stufe (`entschieden_je`, kern/vorgaenge.mjs; Fremdtest 13 nach K37, Runde 2).
      const nachNein = (kern.formular?.felder ?? []).filter((f) => f.nachNein).map((f) => f.name);
      if (!fehler && inKlaerung && wer && typeof ablage.entscheiderMerken === "function" && Object.keys(rumpf.angaben ?? {}).some((name) => nachNein.includes(name) && rumpf.angaben[name] !== null && rumpf.angaben[name] !== "")) {
        await ablage.entscheiderMerken(vorgang.id, "klaerung", wer);
      }
      // Die Zahlen an den Reitern zählen auch hier nur, was der Fragende liest.
      json(antwort, status, fehler ? { fehler } : { datensatz: gefiltert(datensatz ? await kern.holen(vorgang, { wer, sieht: seine.sieht }) : datensatz, vorgang) });
      return true;
    }
    if (teile.length === 3 && teile[2] === "stufe" && methode === "POST") {
      const rumpf = await rumpfLesen(anfrage);
      if (!rumpf || typeof rumpf.stufe !== "string") {
        json(antwort, 400, { fehler: "Welche Stufe, stand nicht in der Anfrage." });
        return true;
      }
      const wege = (await kern.holen(vorgang))?.wege ?? [];
      if (!darfZiehen(rumpf.stufe, wege)) {
        const s = stufeVon(rumpf.stufe);
        json(antwort, 403, { fehler: `Nach „${s.name}“ zieht ${wege.length && rollenFuer(s, wege) !== s.ziehen ? `bei „${wege.join(", ")}“ ` : ""}nur, wer dazu gehört: ${rollenFuer(s, wege).join(", ")}.` });
        return true;
      }
      if (istAbgelehnt(rumpf.stufe) && vorgang.status === "in arbeit" && typeof ablehnen === "function" && !darfAblehnen(vorgang)) {
        const wer = nachNeinNamen.map((f) => seine.wer(f)).filter(Boolean);
        json(antwort, 403, { fehler: `Aus der Klärung lehnt nur ab, wer sie führt${wer.length ? ` (${[...new Set(wer)].join("; ")})` : ", also wer den Vorgang eingereicht hat"}, oder wer eine Stufe entscheidet.` });
        return true;
      }
      const { status, datensatz, vorgang: danach, fehler } = await kern.verschieben(
        vorgang,
        rumpf,
        wer,
        (id, wer) => einreichen(anfrage, id, wer),
        (id, satz) => ablage.fortschreiben(id, { status: "in arbeit", hinweis: satz }),
        typeof ablehnen === "function" ? (id, wer, grund) => ablehnen(anfrage, id, wer, grund) : null
      );
      // Die Zahlen an den Reitern zählen auch nach dem Ziehen nur, was der Fragende liest (Fremdtests 11, 13 und 15 nach K37, Runde 3).
      const gelesen = !fehler && datensatz ? (await kern.holen((await ablage.eines(vorgang.id)) ?? vorgang, { wer, sieht: seine.sieht })) ?? datensatz : datensatz;
      json(antwort, status, fehler ? { fehler, vorgang: danach } : { datensatz: gefiltert(gelesen, danach), vorgang: danach });
      return true;
    }
    // Notizen und Anhänge, die sich auf ein eingeschränktes Feld beziehen, sieht nur, wer das Feld sieht, und wer sie
    // schrieb (K37): das Backend lässt sie weg, nicht die Oberfläche.
    const fuer = { wer, sieht: seine.sieht };
    if (teile.length === 3 && teile[2] === "notizen" && methode === "GET") {
      json(antwort, 200, { notizen: await kern.notizen(vorgang, fuer) });
      return true;
    }
    if (teile.length === 3 && teile[2] === "notizen" && methode === "POST") {
      const rumpf = await rumpfLesen(anfrage);
      const { status, notiz, fehler } = await kern.notieren(vorgang, rumpf?.text, wer, { felder: Array.isArray(rumpf?.felder) ? rumpf.felder.map(String) : [], sieht: seine.sieht });
      json(antwort, status, fehler ? { fehler } : { notiz });
      return true;
    }
    if (teile.length === 3 && teile[2] === "anhaenge" && methode === "GET") {
      json(antwort, 200, { anhaenge: await kern.anhaenge(vorgang, fuer), grenze_bytes: kern.grenzeBytes });
      return true;
    }
    if (teile.length === 3 && teile[2] === "anhaenge" && methode === "POST") {
      const inhalt = await bytesLesen(anfrage, kern.grenzeBytes);
      if (inhalt === null) {
        json(antwort, 413, { fehler: `Größer als ${(kern.grenzeBytes / 1_000_000).toLocaleString("de-DE")} MB nimmt diese App nicht an.` });
        return true;
      }
      const felderDazu = String(anfrage.headers["x-nur-fuer"] ?? "").split(",").map((x) => x.trim()).filter(Boolean);
      const { status, anhang, fehler } = await kern.anhaengen(vorgang, { name: dateiname(anfrage), typ: typ(anfrage), inhalt, art: anfrage.headers["x-anhang-art"] ? String(anfrage.headers["x-anhang-art"]) : null, felder: felderDazu, fuerAlle: anfrage.headers["x-fuer-alle"] === "ja" }, wer, { sieht: seine.sieht, aendert: seine.aendert });
      json(antwort, status, fehler ? { fehler } : { anhang });
      return true;
    }
    const nr = Number(teile[3]);
    if (teile.length === 4 && teile[2] === "anhaenge" && Number.isInteger(nr) && nr > 0) {
      if (methode === "GET") {
        const anhang = await kern.anhang(vorgang, nr, fuer);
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
        const { status, fehler } = await kern.entfernen(vorgang, nr, fuer);
        json(antwort, status, fehler ? { fehler } : { entfernt: nr });
        return true;
      }
    }

    json(antwort, 405, { fehler: `${methode} ${pfad} gibt es an den Datensätzen nicht.` });
    return true;
  };
}
