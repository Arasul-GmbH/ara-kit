/**
 * Die Tests der Vorlage: der Kern der App, ohne Datenbank und ohne Gerät.
 *
 * Gestartet werden sie mit `npm test` in diesem Ordner, und das Kit lässt sie bei jedem Bau
 * laufen (`node .ara/tools/app.mjs --app <name> --build`): ohne grüne Tests geht kein Paket ans
 * Gerät. Der Kern kennt keine Welt außer seinen Argumenten, deshalb braucht jeder Fall hier nur
 * ein paar Zeilen. Neue Regeln der App bekommen ihren Fall neben diesen.
 */

import assert from "node:assert/strict";
import { test } from "node:test";
import { BOM, csv, zahl, zelle } from "../kern/csv.mjs";
import { blatt, umbrechen } from "../kern/blatt.mjs";
import { IN_ARBEIT, darfAendern } from "../kern/vorgaenge.mjs";
import { HOECHSTENS, grenze, suchbegriff, suchen } from "../kern/suche.mjs";

test("eine Zahl steht mit Komma und ohne Tausenderpunkt", () => {
  assert.equal(zahl(1234.5, 2), "1234,50");
  assert.equal(zahl(Number.NaN), "");
});

test("eine Zelle, die mit einer Formel beginnt, bleibt Text", () => {
  assert.equal(zelle("=SUMME(A1)"), "'=SUMME(A1)");
  assert.equal(zelle('sagt "ja"; dann'), '"sagt ""ja""; dann"');
});

test("die CSV beginnt mit der Kopfzeile und trennt mit Semikolon", () => {
  const text = csv([{ id: 7, titel: "Antrag" }], [
    { titel: "Nummer", wert: (v) => v.id },
    { titel: "Titel", wert: (v) => v.titel },
  ]);
  assert.equal(text, `${BOM}Nummer;Titel\r\n7;Antrag\r\n`);
});

test("ein Text bricht an Wortgrenzen um und ein zu langes Wort wird zerteilt", () => {
  assert.deepEqual(umbrechen("ein kurzer Satz", 8), ["ein", "kurzer", "Satz"]);
  assert.deepEqual(umbrechen("abcdefghij", 4), ["abcd", "efgh", "ij"]);
});

test("das Blatt eines Vorgangs ist ein Bild", () => {
  const bild = blatt({ id: 1, titel: "Urlaub", text: "Zwei Tage im Mai" });
  assert.ok(bild && (bild.length ?? bild.byteLength ?? 0) > 0);
});

test("ändern darf nur, wer noch in Arbeit ist", () => {
  assert.equal(darfAendern({ status: IN_ARBEIT }), true);
  assert.equal(darfAendern({ status: "genehmigt" }), false);
  assert.equal(darfAendern(null), false);
});

test("die Suche fragt erst ab zwei Zeichen und gibt höchstens zehn Treffer", () => {
  assert.equal(suchbegriff(""), null);
  assert.equal(suchbegriff("  a "), null);
  assert.equal(suchbegriff(" Mü  ller "), "Mü ller");
  assert.equal(grenze(undefined), HOECHSTENS);
  assert.equal(grenze("3"), 3);
  assert.equal(grenze(50), HOECHSTENS);
  assert.equal(grenze(0), HOECHSTENS);
});

test("die Suche nimmt die Quellen der Reihe nach, bis die Grenze voll ist", async () => {
  const quelle = (art, anzahl) => async (wer, begriff, rest) =>
    Array.from({ length: Math.min(anzahl, rest) }, (_, i) => ({ titel: `${begriff} ${i}`, unterzeile: wer, art, pfad: `/?nr=${i}` }));
  const antwort = await suchen({ quellen: [quelle("Vorgang", 8), quelle("Dokument", 8)], wer: "anna", q: "Po", limit: "50" });
  assert.equal(antwort.data.length, HOECHSTENS);
  assert.deepEqual(antwort.data[8], { titel: "Po 0", unterzeile: "anna", art: "Dokument", pfad: "/?nr=0" });
  assert.deepEqual(await suchen({ quellen: [quelle("Vorgang", 8)], wer: "anna", q: "P" }), { data: [] });
});

// Die Fach-App: Stufen, Positionen, Fälligkeit. Ablage und Vorgänge sind gespielt, wie oben das Gerät.
import { datensatz, positionenLesen, summeCent } from "../kern/datensatz.mjs";
import { STUFEN as STUFEN_DER_APP } from "../kern/stufen.mjs";
import { AUSWAHL as AUSWAHL_DER_APP } from "../kern/auswahl.mjs";
// Leert der Plan die Beispielliste (kein Feld wählt aus ihr), prüft der Test die Auswahl an einer eigenen.
const AUSWAHL = AUSWAHL_DER_APP.eintraege.length ? AUSWAHL_DER_APP : { titel: "Auswahl", eintraege: [{ wert: "probe", name: "Probe" }] };

// Der Kern wird an festen Stufen geprüft, nicht an denen der App: wer in kern/stufen.mjs die Stände
// seines Ablaufs festlegt, soll dafür keinen Test des Kerns umschreiben müssen. Ob die Stufen der App
// gültig sind, prüft der Test gleich darunter.
const STUFEN = {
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

test("die Stufen der App sind gültig: genau eine Freigabe im Ablauf, höchstens eine Ablehnung daneben, jede Kennung einmal", () => {
  const ablauf = STUFEN_DER_APP.ablauf ?? [];
  const aus = STUFEN_DER_APP.aus ?? [];
  assert.equal(ablauf.filter((s) => s.freigabe).length, 1, "genau eine Stufe des Ablaufs trägt freigabe");
  assert.ok(ablauf.findIndex((s) => s.freigabe) < ablauf.length - 1, "nach der Freigabe kommt noch eine Stufe, in die eine genehmigte Karte rückt");
  // Lehnt kein Nein der App ab, lässt das Kit die Spalte weg (Fremdtest 11 und 12 nach K35, Runde 2).
  assert.ok(aus.filter((s) => s.abgelehnt).length <= 1, "höchstens eine Stufe daneben trägt abgelehnt");
  const ids = [...ablauf, ...aus].map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length, "jede Kennung steht einmal");
  for (const s of [...ablauf, ...aus]) {
    assert.match(s.id, /^[a-z][a-z0-9_]*$/, `die Kennung ${s.id} ist ASCII`);
    assert.ok(typeof s.name === "string" && s.name.trim(), `die Stufe ${s.id} hat einen Namen`);
  }
});

function gespielt() {
  const zeilen = new Map();
  const notizen = [];
  const anhaenge = [];
  const ablage = {
    alle: async () => [...zeilen.values()],
    eines: async (id) => zeilen.get(id) ?? null,
    schreiben: async (d) => (zeilen.set(d.vorgang, { ...d }), zeilen.get(d.vorgang)),
    zaehlen: async () => new Map(),
    notizen: async (id) => notizen.filter((n) => n.vorgang === id),
    notieren: async (n) => (notizen.push({ id: notizen.length + 1, am: "jetzt", ...n }), notizen.at(-1)),
    anhaenge: async (id) => anhaenge.filter((a) => a.vorgang === id),
    anhaengen: async (a) => (anhaenge.push({ id: anhaenge.length + 1, ...a }), anhaenge.at(-1)),
    entfernen: async () => true,
  };
  const eingereicht = [];
  const einreichen = async (id) => (eingereicht.push(id), { status: 200, vorgang: { id, status: "wartet" }, fehler: null });
  const kern = datensatz({ ablage, stufen: STUFEN, auswahl: AUSWAHL });
  return { ablage, eingereicht, kern: { ...kern, verschieben: (v, r, wer) => kern.verschieben(v, r, wer, einreichen) } };
}

test("die Summe der Positionen rechnet in Cent und rundet je Zeile", () => {
  assert.equal(summeCent([{ menge: 3, preis_cent: 1999 }, { menge: 0.5, preis_cent: 101 }]), 5997 + 51);
  assert.equal(summeCent([]), 0);
  assert.deepEqual(positionenLesen([{ text: "", menge: 1, preis_cent: 0 }]), { positionen: [] });
  assert.match(positionenLesen([{ text: "Montage", menge: 0, preis_cent: 100 }]).fehler, /Position 1/);
  assert.match(positionenLesen([{ text: "Montage", menge: 1, preis_cent: 1.5 }]).fehler, /Cent/);
});

test("ein neuer Vorgang steht im Entwurf und darf nur bis zur Freigabe gezogen werden", async () => {
  const { kern } = gespielt();
  const [d] = await kern.auflisten([{ id: 1, status: "in arbeit" }]);
  assert.equal(d.stufe, "entwurf");
  assert.deepEqual(d.darf.nach, ["freigabe", "zurueckgestellt"]);
  const weiter = await kern.verschieben({ id: 1, status: "in arbeit" }, { stufe: "erledigt" }, "anna");
  assert.equal(weiter.status, 409);
  assert.match(weiter.fehler, /erst, wenn er freigegeben ist/);
});

test("in die Freigabe ziehen reicht ein, daneben braucht einen Grund", async () => {
  const { kern, eingereicht } = gespielt();
  const ohne = await kern.verschieben({ id: 2, status: "in arbeit" }, { stufe: "zurueckgestellt" }, "anna");
  assert.equal(ohne.status, 400);
  const mit = await kern.verschieben({ id: 2, status: "in arbeit" }, { stufe: "zurueckgestellt", grund: "Kunde im Urlaub" }, "anna");
  assert.equal(mit.datensatz.stufe, "zurueckgestellt");
  assert.equal(mit.datensatz.grund, "Kunde im Urlaub");
  const frei = await kern.verschieben({ id: 2, status: "in arbeit" }, { stufe: "freigabe" }, "anna");
  assert.equal(frei.status, 200);
  assert.deepEqual(eingereicht, [2]);
});

test("kommt beim Einreichen kein Lauf zustande, bleibt die Karte im Entwurf und der Satz des Geräts steht da", async () => {
  const kern = datensatz({ ablage: gespielt().ablage, stufen: STUFEN, auswahl: AUSWAHL });
  const zurueck = [];
  const ohne = async (id) => ({ status: 200, vorgang: { id, status: "ohne lauf", lauf: null, hinweis: "der Kreis ist leer" }, fehler: null });
  const antwort = await kern.verschieben({ id: 7, status: "in arbeit" }, { stufe: "freigabe" }, "anna", ohne, async (id, satz) => zurueck.push([id, satz]));
  assert.equal(antwort.status, 409);
  assert.equal(antwort.fehler, "der Kreis ist leer");
  assert.deepEqual(zurueck, [[7, "der Kreis ist leer"]]);
});

test("der Stand des Geräts setzt die Stufe: genehmigt rückt weiter, abgelehnt mit Begründung", async () => {
  const { kern } = gespielt();
  await kern.verschieben({ id: 3, status: "in arbeit" }, { stufe: "freigabe" }, "anna");
  const [genehmigt] = await kern.auflisten([{ id: 3, status: "genehmigt" }]);
  assert.equal(genehmigt.stufe, "freigegeben");
  // Entschieden, und dann kam es anders: auch daneben, mit Grund (Fremdtest 11 nach K34).
  assert.deepEqual(genehmigt.darf.nach, ["erledigt", "zurueckgestellt"]);
  const [abgelehnt] = await kern.auflisten([{ id: 4, status: "abgelehnt", begruendung: "zu teuer" }]);
  assert.equal(abgelehnt.stufe, "abgelehnt");
  assert.equal(abgelehnt.grund, "zu teuer");
  // Abgelehnt und dann abgeschlossen („erledigt, sobald der Brief raus ist“): in die letzte Spalte, und von dort zurück.
  assert.deepEqual(abgelehnt.darf.nach, ["erledigt"]);
  const zu = await kern.verschieben({ id: 4, status: "abgelehnt", begruendung: "zu teuer" }, { stufe: "erledigt" }, "anna");
  assert.equal(zu.status, 200);
  assert.equal(zu.datensatz.stufe, "erledigt");
  assert.equal(zu.datensatz.grund, "zu teuer");
  assert.deepEqual(zu.datensatz.darf.nach, ["abgelehnt"]);
  assert.equal((await kern.verschieben({ id: 4, status: "abgelehnt", begruendung: "zu teuer" }, { stufe: "abgelehnt" }, "anna")).status, 200);
});

test("Auswahl und Positionen nur in Arbeit, Fälligkeit jederzeit und als Datum", async () => {
  const { kern } = gespielt();
  const gut = await kern.speichern({ id: 5, status: "in arbeit" }, { auswahl: AUSWAHL.eintraege[0].wert, positionen: [{ text: "Montage", menge: 2, preis_cent: 5000 }], faellig: "2026-12-24" });
  assert.equal(gut.status, 200);
  assert.equal(gut.datensatz.summe_cent, 10000);
  assert.equal(gut.datensatz.auswahl_name, AUSWAHL.eintraege[0].name);
  assert.equal((await kern.speichern({ id: 5, status: "in arbeit" }, { auswahl: "gibt-es-nicht" })).status, 400);
  assert.equal((await kern.speichern({ id: 5, status: "wartet" }, { positionen: [] })).status, 409);
  assert.equal((await kern.speichern({ id: 5, status: "wartet" }, { faellig: "2027-01-10" })).status, 200);
  assert.equal((await kern.speichern({ id: 5, status: "wartet" }, { faellig: "morgen" })).status, 400);
});

test("ein Anhang kommt nicht dazu, solange entschieden wird, und nur als Bild oder PDF", async () => {
  const { kern } = gespielt();
  const bytes = Buffer.from("%PDF-1.4");
  assert.equal((await kern.anhaengen({ id: 6, status: "wartet" }, { name: "a.pdf", typ: "application/pdf", inhalt: bytes }, "anna")).status, 409);
  assert.equal((await kern.anhaengen({ id: 6, status: "in arbeit" }, { name: "a.exe", typ: "application/x-msdownload", inhalt: bytes }, "anna")).status, 415);
  const gut = await kern.anhaengen({ id: 6, status: "in arbeit" }, { name: "../a.pdf", typ: "application/pdf", inhalt: bytes }, "anna");
  assert.equal(gut.status, 201);
  assert.equal(gut.anhang.name, ".._a.pdf");
  assert.equal((await kern.entfernen({ id: 6, status: "genehmigt" }, 1)).status, 409);
});

// Das Formular „Neu“ (kern/formular.json, aus dem Plan) und was nach dem Ja einer Stufe kommt (kern/weiter.mjs).
import { FORMULAR, TYPEN, formular, wertLesen } from "../kern/formular.mjs";
import { ERSTER_FLOW, weiter } from "../kern/weiter.mjs";
import { vorgaenge } from "../kern/vorgaenge.mjs";

test("das Formular der App ist gültig: jeder Name ASCII und einmal, jeder Typ bekannt, jede Auswahl mit Werten", () => {
  const namen = FORMULAR.felder.map((f) => f.name);
  assert.ok(namen.length > 0, "das Formular hat Felder");
  assert.equal(new Set(namen).size, namen.length, "jeder Name steht einmal");
  for (const feld of FORMULAR.felder) {
    assert.match(feld.name, /^[a-z][a-z0-9_]*$/, `der Name ${feld.name} ist ASCII`);
    assert.ok(TYPEN.includes(feld.typ), `den Typ ${feld.typ} von ${feld.name} kennt die Vorlage`);
    assert.ok(typeof feld.bezeichnung === "string" && feld.bezeichnung.trim(), `${feld.name} hat eine Bezeichnung`);
    if (feld.typ === "auswahl") assert.ok(Array.isArray(feld.werte) && feld.werte.length >= 2, `die Auswahl ${feld.name} hat Werte`);
  }
});

test("ein Wert im Formular wird nach seinem Typ gelesen, und vollständig heißt: jedes Pflichtfeld hat einen", () => {
  assert.deepEqual(wertLesen({ typ: "betrag" }, "1.234,50"), { wert: 123450 });
  assert.match(wertLesen({ typ: "datum", bezeichnung: "Termin" }, "morgen").fehler, /Termin/);
  assert.match(wertLesen({ typ: "auswahl", bezeichnung: "Art", werte: ["Dach", "Keller"] }, "Garten").fehler, /Dach, Keller/);
  assert.deepEqual(wertLesen({ typ: "janein" }, "Ja"), { wert: "ja" });
  const probe = formular({ felder: [{ name: "ort", bezeichnung: "Ort", typ: "text", pflicht: true }, { name: "kosten", bezeichnung: "Kosten", typ: "betrag", pflicht: false }] });
  assert.match(probe.vollstaendig({ angaben: {} }), /Ort/);
  assert.equal(probe.vollstaendig({ angaben: { ort: "Keller" } }), true);
  assert.deepEqual(probe.angabenLesen({ ort: "Keller", kosten: "12", fremd: "x" }), { angaben: { ort: "Keller", kosten: 1200 } });
});

test("weiter: beim Einreichen entscheidet der erste Flow, nach seinem Ja kommt in der Vorlage nichts mehr", async () => {
  assert.equal(await weiter({ vorgang: { id: 1 }, nach: null, angaben: {} }), ERSTER_FLOW);
  assert.equal(await weiter({ vorgang: { id: 1 }, nach: ERSTER_FLOW, angaben: {} }), null);
});

/** Eine Ablage und ein Gerät zum Spielen: das Gerät nummeriert die Läufe und entscheidet, wie `stand` es sagt. */
function zweiStufen() {
  const zeilen = new Map();
  const ablage = {
    zeilen,
    anlegen: async (v) => (zeilen.set(1, { ...v, id: 1, flow: null }), zeilen.get(1)),
    alle: async () => [...zeilen.values()],
    wartende: async () => [...zeilen.values()].filter((v) => v.lauf && (v.status === "wartet" || (v.status === "genehmigt" && v.bemerkung == null))),
    eines: async (id) => zeilen.get(id) ?? null,
    fortschreiben: async (id, f) => (zeilen.set(id, { ...zeilen.get(id), ...f, lauf: zeilen.get(id).lauf ?? f.lauf ?? null, flow: zeilen.get(id).flow ?? f.flow ?? null }), zeilen.get(id)),
    weiterLaufen: async (id, { lauf, flow }) => (zeilen.set(id, { ...zeilen.get(id), status: "wartet", lauf, flow, entschieden_von: null, begruendung: null, bemerkung: null }), zeilen.get(id)),
    entscheiderMerken: async (id, flow, konto) => (zeilen.set(id, { ...zeilen.get(id), entschieden_je: { ...(zeilen.get(id).entschieden_je ?? {}), [flow]: konto } }), zeilen.get(id)),
  };
  let nummer = 0;
  const stand = new Map();
  const gestartet = [];
  const anschluss = (flow) => ({
    warumKeinRahmen: () => null,
    flowStarten: async () => (gestartet.push(flow), { lauf: String(++nummer), fehler: null }),
    freigaben: async () => ({ eintraege: [...stand].map(([lauf, status]) => ({ lauf, status, entschieden_von: `berta${lauf}` })), fehler: null }),
    lauf: async () => ({ status: "fertig", result: "Satz" }),
  });
  return { ablage, stand, gestartet, anschluss };
}

test("nach dem Ja der ersten Stufe startet die zweite, wenn weiter sie nennt, und erst ihr Ja genehmigt", async () => {
  const { ablage, stand, gestartet, anschluss } = zweiStufen();
  const kern = vorgaenge({
    ablage,
    geraet: anschluss("freigabe"),
    geraete: { freigabe_beirat: anschluss("freigabe_beirat") },
    name: "Probe",
    weiter: ({ nach }) => (nach === null ? "freigabe" : nach === "freigabe" ? "freigabe_beirat" : null),
  });
  await kern.anlegen({ titel: "Dach", text: "", von: "anna" });
  assert.equal((await kern.einreichen(1)).vorgang.status, "wartet");
  stand.set("1", "genehmigt");
  let [v] = await kern.auflisten();
  assert.equal(v.status, "wartet", "nach dem ersten Ja wartet der Vorgang auf die zweite Stufe");
  assert.equal(v.flow, "freigabe_beirat");
  assert.deepEqual(gestartet, ["freigabe", "freigabe_beirat"]);
  stand.set("2", "abgelehnt");
  [v] = await kern.auflisten();
  assert.equal(v.status, "abgelehnt", "ein Nein in der zweiten Stufe beendet den Vorgang");
});

test("nennt weiter nach dem Ja keinen Flow, ist der Vorgang genehmigt, und beim Einreichen ohne Flow ist keine Freigabe fällig", async () => {
  const { ablage, stand, gestartet, anschluss } = zweiStufen();
  const kern = vorgaenge({ ablage, geraet: anschluss("freigabe"), name: "Probe" });
  await kern.anlegen({ titel: "Dach", text: "", von: "anna" });
  await kern.einreichen(1);
  stand.set("1", "genehmigt");
  const [v] = await kern.auflisten();
  assert.equal(v.status, "genehmigt");
  assert.deepEqual(gestartet, ["freigabe"]);
  const ohne = zweiStufen();
  const frei = vorgaenge({ ablage: ohne.ablage, geraet: ohne.anschluss("freigabe"), name: "Probe", weiter: () => null });
  await frei.anlegen({ titel: "klein", text: "", von: "anna" });
  assert.equal((await frei.einreichen(1)).vorgang.status, "genehmigt");
  assert.deepEqual(ohne.gestartet, []);
});

test("ein Nein in einer späteren Stufe lässt das Ja davor stehen, wenn BEI_NEIN es sagt", async () => {
  const { ablage, stand, anschluss } = zweiStufen();
  const kern = vorgaenge({
    ablage,
    geraet: anschluss("freigabe"),
    geraete: { freigabe_kunde: anschluss("freigabe_kunde") },
    name: "Probe",
    weiter: ({ nach }) => (nach === null ? "freigabe" : nach === "freigabe" ? "freigabe_kunde" : null),
    beiNein: { freigabe_kunde: "genehmigt" },
  });
  await kern.anlegen({ titel: "Bremse", text: "", von: "anna" });
  await kern.einreichen(1);
  stand.set("1", "genehmigt");
  await kern.auflisten();
  stand.set("2", "abgelehnt");
  const [v] = await kern.auflisten();
  assert.equal(v.status, "genehmigt", "das Ja des Meisters bleibt");
  assert.match(v.bemerkung, /„freigabe_kunde“ hat abgelehnt.*Es gilt, was vorher genehmigt war/);
});

test("ein Nein mit BEI_NEIN „klaeren“ gibt den Vorgang zurück in Arbeit, auch in der ersten Stufe, und er lässt sich neu einreichen", async () => {
  const { ablage, stand, gestartet, anschluss } = zweiStufen();
  ablage.zurueckInArbeit = async (id, { hinweis, flow = null }) => {
    ablage.zeilen.set(id, { ...ablage.zeilen.get(id), status: "in arbeit", lauf: null, flow, hinweis });
    return ablage.zeilen.get(id);
  };
  const kern = vorgaenge({ ablage, geraet: anschluss("freigabe_kalkulation"), flow: "freigabe_kalkulation", name: "Probe", weiter: ({ nach }) => (nach === null ? "freigabe_kalkulation" : null), beiNein: { freigabe_kalkulation: "klaeren" } });
  await kern.anlegen({ titel: "Pflaster", text: "", von: "anna" });
  await kern.einreichen(1);
  stand.set("1", "abgelehnt");
  let [v] = await kern.auflisten();
  assert.equal(v.status, "in arbeit", "das Nein schickt den Vorgang zur Klärung zurück");
  assert.equal(v.lauf, null);
  assert.match(v.hinweis, /zurück in Arbeit/);
  assert.equal((await kern.einreichen(1)).vorgang.status, "wartet", "nach der Klärung wird neu eingereicht");
  assert.deepEqual(gestartet, ["freigabe_kalkulation", "freigabe_kalkulation"]);
});

test("ein Nein mit „klaeren“ in der zweiten Stufe: neu eingereicht, geht er wieder an diese Stufe, auch unter der Schwelle, und das erste Ja bleibt", async () => {
  const { ablage, stand, gestartet, anschluss } = zweiStufen();
  ablage.zurueckInArbeit = async (id, { hinweis, flow = null }) => {
    ablage.zeilen.set(id, { ...ablage.zeilen.get(id), status: "in arbeit", lauf: null, flow, hinweis });
    return ablage.zeilen.get(id);
  };
  let gutschrift = 38000;
  const kern = vorgaenge({
    ablage,
    geraet: anschluss("freigabe"),
    geraete: { freigabe_geschaeftsfuehrung: anschluss("freigabe_geschaeftsfuehrung") },
    name: "Probe",
    weiter: ({ nach }) => (nach === null ? "freigabe" : nach === "freigabe" && gutschrift > 25000 ? "freigabe_geschaeftsfuehrung" : null),
    beiNein: { freigabe_geschaeftsfuehrung: "klaeren" },
  });
  await kern.anlegen({ titel: "Briefbögen", text: "", von: "anna" });
  await kern.einreichen(1);
  stand.set("1", "genehmigt");
  await kern.auflisten();
  stand.set("2", "abgelehnt");
  let [v] = await kern.auflisten();
  assert.equal(v.status, "in arbeit");
  assert.equal(v.flow, "freigabe_geschaeftsfuehrung", "der Vorgang merkt sich, welche Stufe ihn zur Klärung schickte");
  assert.match(v.hinweis, /Dann geht er wieder an „freigabe_geschaeftsfuehrung“; das Ja von „freigabe“ bleibt/);
  v = (await kern.einreichen(1)).vorgang;
  assert.equal(v.status, "wartet");
  assert.equal(v.flow, "freigabe_geschaeftsfuehrung", "neu eingereicht geht er wieder an die Stufe, die Nein sagte");
  assert.deepEqual(gestartet, ["freigabe", "freigabe_geschaeftsfuehrung", "freigabe_geschaeftsfuehrung"]);
  // Zweites Nein, danach eine kleinere Gutschrift unter der Schwelle: wer Nein sagte, sieht sie trotzdem
  // (Fremdtest 10 nach PR 141: 7.900 statt 14.800 Euro ging sonst ohne die Inhaberin durch).
  stand.set("3", "abgelehnt");
  [v] = await kern.auflisten();
  assert.equal(v.flow, "freigabe_geschaeftsfuehrung", "auch nach dem zweiten Nein bleibt die Stufe am Vorgang");
  gutschrift = 20000;
  v = (await kern.einreichen(1)).vorgang;
  assert.equal(v.status, "wartet");
  assert.equal(v.flow, "freigabe_geschaeftsfuehrung");
  assert.deepEqual(gestartet, ["freigabe", "freigabe_geschaeftsfuehrung", "freigabe_geschaeftsfuehrung", "freigabe_geschaeftsfuehrung"], "die erste Stufe entscheidet nicht noch einmal");
});

test("ein Nachtrag an einem Vorgang, für den beim Einreichen keine Stufe fällig war, fragt weiter wie beim Einreichen", async () => {
  const { ablage, gestartet, anschluss } = zweiStufen();
  let preis = null;
  const kern = vorgaenge({
    ablage,
    geraet: anschluss("freigabe_kalkulation"),
    flow: "freigabe_kalkulation",
    name: "Probe",
    weiter: ({ nach }) => (nach === null && preis > 200000 ? "freigabe_kalkulation" : null),
  });
  await kern.anlegen({ titel: "Pflaster", text: "", von: "anna" });
  assert.equal((await kern.einreichen(1)).vorgang.status, "genehmigt", "ohne Preis ist keine Freigabe fällig");
  preis = 240000;
  const v = await kern.nachgetragen(1);
  assert.equal(v.status, "wartet", "der nachgetragene Preis über der Schwelle startet die Stufe");
  assert.deepEqual(gestartet, ["freigabe_kalkulation"]);
});

test("fehlt nach dem Ja noch der Wert, an dem die nächste Stufe hängt, ist der Vorgang nicht freigegeben, bis er nachgetragen ist", async () => {
  const { ablage, stand, gestartet, anschluss } = zweiStufen();
  let preis = null;
  const kern = vorgaenge({
    ablage,
    geraet: anschluss("freigabe"),
    geraete: { freigabe_kunde: anschluss("freigabe_kunde") },
    name: "Probe",
    weiter: ({ nach }) => (nach === null ? "freigabe" : nach === "freigabe" && preis > 50000 ? "freigabe_kunde" : null),
    wartetAuf: async (vorgang, nach) => (nach === "freigabe" && preis === null ? ["Preis netto"] : []),
    namen: { freigabe: "Bauleiter", freigabe_kunde: "Kunde" },
  });
  await kern.anlegen({ titel: "Steckdosen", text: "", von: "lindner" });
  await kern.einreichen(1);
  stand.set("1", "genehmigt");
  let [v] = await kern.auflisten();
  assert.equal(v.status, "angabe fehlt", "nach dem Ja des Bauleiters ist der Nachtrag ohne Preis noch nicht freigegeben");
  assert.match(v.hinweis, /Bauleiter hat zugestimmt\. Ob noch eine Freigabe nötig ist, steht erst mit Preis netto fest/);
  preis = 64000;
  v = await kern.nachgetragen(1);
  assert.equal(v.status, "wartet", "der Preis über der Schwelle startet die Stufe Kunde");
  assert.deepEqual(gestartet, ["freigabe", "freigabe_kunde"]);
  // Ein zweiter Nachtrag unter der Schwelle: dann ist er freigegeben.
  const zwei = zweiStufen();
  preis = null;
  const klein = vorgaenge({ ablage: zwei.ablage, geraet: zwei.anschluss("freigabe"), name: "Probe", weiter: ({ nach }) => (nach === null ? "freigabe" : nach === "freigabe" && preis > 50000 ? "freigabe_kunde" : null), wartetAuf: async (vorgang, nach) => (nach === "freigabe" && preis === null ? ["Preis netto"] : []) });
  await klein.anlegen({ titel: "Dose", text: "", von: "lindner" });
  await klein.einreichen(1);
  zwei.stand.set("1", "genehmigt");
  await klein.auflisten();
  preis = 12000;
  v = await klein.nachgetragen(1);
  assert.equal(v.status, "genehmigt");
  assert.match(v.bemerkung, /keine weitere Freigabe ist fällig/);
});

test("ein Nachtrag am genehmigten Vorgang fragt weiter noch einmal, und kommt eine Stufe, wartet er wieder", async () => {
  const { ablage, stand, gestartet, anschluss } = zweiStufen();
  let neueKosten = null;
  const kern = vorgaenge({
    ablage,
    geraet: anschluss("freigabe"),
    geraete: { freigabe_kunde: anschluss("freigabe_kunde") },
    name: "Probe",
    weiter: ({ nach }) => (nach === null ? "freigabe" : nach === "freigabe" && neueKosten > 115 ? "freigabe_kunde" : null),
  });
  await kern.anlegen({ titel: "Bremse", text: "", von: "anna" });
  await kern.einreichen(1);
  stand.set("1", "genehmigt");
  let [v] = await kern.auflisten();
  assert.equal(v.status, "genehmigt", "ohne Mehrkosten kommt keine zweite Stufe");
  neueKosten = 100;
  assert.equal((await kern.nachgetragen(1)).status, "genehmigt", "ein Nachtrag unter der Schwelle startet nichts");
  neueKosten = 130;
  v = await kern.nachgetragen(1);
  assert.equal(v.status, "wartet");
  assert.equal(v.flow, "freigabe_kunde");
  assert.deepEqual(gestartet, ["freigabe", "freigabe_kunde"]);
});

test("die Grenzen aus der Prüfregel gelten, und eine Pflicht bei einem Wert auch", () => {
  assert.match(wertLesen({ typ: "zahl", bezeichnung: "Prozent", min: 1, max: 100 }, "250").fehler, /höchstens 100/);
  assert.match(wertLesen({ typ: "betrag", bezeichnung: "Kosten", min: 0 }, "-480").fehler, /mindestens 0/);
  assert.match(wertLesen({ typ: "zahl", bezeichnung: "Anzahl", groesserAls: 0 }, "0").fehler, /größer als 0/);
  assert.match(wertLesen({ typ: "text", bezeichnung: "Kennzeichen", maxLaenge: 12 }, "HH-AB 1234567890").fehler, /höchstens 12 Zeichen/);
  assert.deepEqual(wertLesen({ typ: "zahl", min: 1, max: 100 }, "20"), { wert: 20 });
  const probe = formular({
    felder: [
      { name: "grund", bezeichnung: "Grund", typ: "auswahl", pflicht: true, werte: ["Geschwister", "Härtefall"] },
      { name: "begruendung", bezeichnung: "Begründung", typ: "langtext", pflicht: false, pflichtWenn: { feld: "grund", wert: "Härtefall" } },
    ],
  });
  assert.equal(probe.vollstaendig({ angaben: { grund: "Geschwister" } }), true);
  assert.match(probe.vollstaendig({ angaben: { grund: "Härtefall" } }), /Begründung/);
});

// Kontrakt 16: eine Weiche wählt einen Ausgang, je Stufe entscheidet, wen das Blatt nennt, ein Notfall läuft schneller.
function mitWeiche() {
  const basis = zweiStufen();
  basis.ablage.ausgangMerken = async (id, stufe, wahl) => basis.ablage.zeilen.set(id, { ...basis.ablage.zeilen.get(id), ausgaenge: { ...(basis.ablage.zeilen.get(id).ausgaenge ?? {}), [stufe]: wahl } });
  const ausgang = new Map();
  // Wer je Lauf entscheidet: an der Weiche Frau Brückner, an jeder späteren Stufe der Inhaber (vier Augen, K37).
  const wer = new Map();
  const starts = [];
  const anschluss = (flow) => ({
    warumKeinRahmen: () => null,
    flowStarten: async (argumente, rahmen) => (basis.gestartet.push(flow), starts.push({ flow, rahmen }), { lauf: String(basis.gestartet.length), fehler: null }),
    freigaben: async () => ({ eintraege: [...basis.stand].map(([lauf, status]) => ({ lauf, status, entschieden_von: wer.get(lauf) ?? (/^freigabe(_eilig|_klaerung)?$/.test(basis.gestartet[Number(lauf) - 1] ?? "freigabe") ? "brueckner" : "inhaber"), ausgang: ausgang.get(lauf) ?? (status === "genehmigt" ? "ja" : null) })), fehler: null }),
    lauf: async () => ({ status: "fertig", result: "Satz" }),
  });
  return { ...basis, ausgang, wer, starts, anschluss };
}
const WEICHE = {
  weiter: ({ nach, ausgang }) => (nach === null ? "freigabe" : nach === "freigabe" && ausgang === "labor" ? "freigabe_inhaber" : null),
  ausgaenge: { freigabe: { labor: { wort: "Labor", weiter: "Schritt 4" }, praxis: { wort: "Praxis", weiter: "Schritt 3" } } },
};

test("eine Weiche: am Ausgang „Labor“ startet die nächste Stufe, am Ausgang „Praxis“ ist der Vorgang entschieden, und der Ausgang bleibt am Vorgang", async () => {
  for (const [gewaehlt, status, gestartet] of [["labor", "wartet", ["freigabe", "freigabe_inhaber"]], ["praxis", "genehmigt", ["freigabe"]]]) {
    const w = mitWeiche();
    const kern = vorgaenge({ ablage: w.ablage, geraet: w.anschluss("freigabe"), geraete: { freigabe_inhaber: w.anschluss("freigabe_inhaber") }, name: "Probe", ...WEICHE });
    await kern.anlegen({ titel: "Krone", text: "", von: "anna" });
    await kern.einreichen(1);
    w.stand.set("1", "genehmigt");
    w.ausgang.set("1", gewaehlt);
    const [v] = await kern.auflisten();
    assert.equal(v.status, status, `am Ausgang ${gewaehlt}`);
    assert.deepEqual(w.gestartet, gestartet);
    assert.equal(w.ablage.zeilen.get(1).ausgaenge?.freigabe, gewaehlt, "der Ausgang steht am Vorgang");
  }
});

test("wer entscheidet: die Stufe nennt ihre Konten dem Gerät, eine Regel mit Konten wird auf beide enger, und bleibt niemand, startet kein Lauf", async () => {
  const w = mitWeiche();
  const kern = vorgaenge({ ablage: w.ablage, geraet: w.anschluss("freigabe"), name: "Probe", entscheider: { freigabe: { konten: ["brueckner"] } } });
  await kern.anlegen({ titel: "Krone", text: "", von: "anna" });
  await kern.einreichen(1);
  assert.deepEqual(w.starts[0].rahmen.freigabe.entscheider, { konten: ["brueckner"] });
  const leer = mitWeiche();
  const eng = vorgaenge({ ablage: leer.ablage, geraet: leer.anschluss("freigabe"), name: "Probe", entscheider: { freigabe: { konten: ["brueckner"] } }, regel: () => ({ entscheider: { konten: ["seidel"] } }) });
  await eng.anlegen({ titel: "Krone", text: "", von: "anna" });
  const antwort = await eng.einreichen(1);
  assert.notEqual(antwort.vorgang.status, "wartet");
  assert.deepEqual(leer.gestartet, [], "ohne Entscheider startet kein Lauf");
});

test("ein eiliger Fall läuft im Zwilling mit kürzerer Frist und ist danach dieselbe Stufe", async () => {
  const w = mitWeiche();
  const kern = vorgaenge({
    ablage: w.ablage,
    geraet: w.anschluss("freigabe"),
    geraete: { freigabe_eilig: w.anschluss("freigabe_eilig"), freigabe_inhaber: w.anschluss("freigabe_inhaber") },
    name: "Probe",
    ...WEICHE,
    eilig: { freigabe: { flow: "freigabe_eilig", wort: "Notfall" } },
    eilFall: async () => true,
  });
  await kern.anlegen({ titel: "Rohrbruch", text: "", von: "anna" });
  await kern.einreichen(1);
  assert.deepEqual(w.gestartet, ["freigabe_eilig"]);
  w.stand.set("1", "genehmigt");
  w.ausgang.set("1", "labor");
  const [v] = await kern.auflisten();
  assert.equal(v.status, "wartet");
  assert.deepEqual(w.gestartet, ["freigabe_eilig", "freigabe_inhaber"], "nach dem Ja im Zwilling fragt weiter wie nach der Stufe");
});

test("eine abgelaufene Frist ist kein Nein: dieselbe Stufe wird neu angefragt, und nur ohne neuen Lauf geht der Vorgang zurück in Arbeit", async () => {
  const w = mitWeiche();
  w.ablage.zurueckInArbeit = async (id, f) => (w.ablage.zeilen.set(id, { ...w.ablage.zeilen.get(id), status: "in arbeit", lauf: null, flow: f.flow, hinweis: f.hinweis }), w.ablage.zeilen.get(id));
  const kern = vorgaenge({ ablage: w.ablage, geraet: w.anschluss("freigabe"), name: "Probe", namen: { freigabe: "Prüfung" } });
  await kern.anlegen({ titel: "Krone", text: "", von: "anna" });
  await kern.einreichen(1);
  w.stand.set("1", "abgelaufen");
  const [v] = await kern.auflisten();
  assert.equal(v.status, "wartet");
  assert.deepEqual(w.gestartet, ["freigabe", "freigabe"], "die Stufe ist neu angefragt");
  assert.match(v.hinweis, /Frist von „Prüfung“ ist abgelaufen.*neu angefragt/);
  const ohne = mitWeiche();
  ohne.ablage.zurueckInArbeit = async (id, f) => (ohne.ablage.zeilen.set(id, { ...ohne.ablage.zeilen.get(id), status: "in arbeit", lauf: null, flow: f.flow, hinweis: f.hinweis }), ohne.ablage.zeilen.get(id));
  let einmal = true;
  const k2 = vorgaenge({ ablage: ohne.ablage, geraet: ohne.anschluss("freigabe"), name: "Probe", namen: { freigabe: "Prüfung" }, regel: () => (einmal ? ((einmal = false), null) : "niemand ist zuständig") });
  await k2.anlegen({ titel: "Krone", text: "", von: "anna" });
  await k2.einreichen(1);
  ohne.stand.set("1", "abgelaufen");
  const [x] = await k2.auflisten();
  assert.equal(x.status, "in arbeit");
  assert.match(x.hinweis, /Frist von „Prüfung“ ist abgelaufen/);
  // Nennt das Blatt keine Frist (FRIST mit null), ist nach der Wartezeit des Geräts nichts überfällig.
  const keine = mitWeiche();
  const k3 = vorgaenge({ ablage: keine.ablage, geraet: keine.anschluss("freigabe"), name: "Probe", namen: { freigabe: "Leitung" }, frist: { freigabe: null } });
  await k3.anlegen({ titel: "Dach", text: "", von: "vogt" });
  await k3.einreichen(1);
  keine.stand.set("1", "abgelaufen");
  const [y] = await k3.auflisten();
  assert.equal(y.status, "wartet");
  assert.doesNotMatch(y.hinweis, /überfällig/);
});

test("die Frist der Stufe zählt Arbeitstage ohne Wochenende bis zum Abend und bleibt nach dem Ablauf am neu angefragten Vorgang", async () => {
  const w = mitWeiche();
  w.ablage.fristSetzen = async (id, bis) => (w.ablage.zeilen.set(id, { ...w.ablage.zeilen.get(id), frist_bis: bis }), w.ablage.zeilen.get(id));
  w.ablage.zurueckInArbeit = async (id, f) => (w.ablage.zeilen.set(id, { ...w.ablage.zeilen.get(id), status: "in arbeit", lauf: null, flow: f.flow, hinweis: f.hinweis, ...(f.fristBleibt ? {} : { frist_bis: null }) }), w.ablage.zeilen.get(id));
  let uhr = new Date(2026, 11, 4, 10, 0); // Freitag, 4. Dezember 2026, 10 Uhr
  const kern = vorgaenge({ ablage: w.ablage, geraet: w.anschluss("freigabe"), name: "Probe", frist: { freigabe: { arbeitstage: 1 } }, jetzt: () => uhr });
  await kern.anlegen({ titel: "Krone", text: "", von: "anna" });
  await kern.einreichen(1);
  const bis = new Date(w.ablage.zeilen.get(1).frist_bis);
  assert.deepEqual([bis.getDay(), bis.getDate(), bis.getHours()], [1, 7, 23], "ein Arbeitstag ab Freitag 10 Uhr reicht bis Montag abend");
  w.stand.set("1", "abgelaufen");
  const [v] = await kern.auflisten();
  assert.equal(v.status, "wartet", "nach dem Ablauf ist die Stufe neu angefragt");
  assert.equal(v.frist_bis, bis.toISOString(), "nach dem Ablauf bleibt die alte Frist, die Karte ist überfällig");
  // Nach einer Klärung (zurück in Arbeit) fällt die Frist weg, neu eingereicht beginnt sie neu.
  await w.ablage.zurueckInArbeit(1, { flow: "freigabe", hinweis: "geklärt" });
  assert.equal(w.ablage.zeilen.get(1).frist_bis, null);
  uhr = new Date(2026, 11, 8, 9, 0);
  await kern.einreichen(1);
  assert.equal(new Date(w.ablage.zeilen.get(1).frist_bis).getDate(), 9, "neu eingereicht beginnt die Frist neu");
});

test("am selben Tag: fragt das Gerät nach seinen Minuten neu an, ist der Vorgang erst nach Tagesende überfällig", async () => {
  const w = mitWeiche();
  w.ablage.fristSetzen = async (id, bis) => (w.ablage.zeilen.set(id, { ...w.ablage.zeilen.get(id), frist_bis: bis }), w.ablage.zeilen.get(id));
  let uhr = new Date(2026, 11, 7, 8, 0); // Montag, 8 Uhr
  const kern = vorgaenge({ ablage: w.ablage, geraet: w.anschluss("freigabe"), name: "Probe", namen: { freigabe: "Prüfung" }, frist: { freigabe: { arbeitstage: 0 } }, jetzt: () => uhr });
  await kern.anlegen({ titel: "Kühlware", text: "", von: "anna" });
  await kern.einreichen(1);
  uhr = new Date(2026, 11, 7, 16, 0);
  w.stand.set("1", "abgelaufen");
  const [v] = await kern.auflisten();
  assert.equal(v.status, "wartet");
  assert.doesNotMatch(v.hinweis, /überfällig/, "um 16 Uhr läuft der Tag noch");
  assert.match(v.hinweis, /Frist läuft noch/);
});

test("nach einem Nein mit Klärung geht der Fall an die Stufe, die das Blatt als klärend nennt, und ein Weg mit fehlender Angabe nennt den gewählten Ausgang", async () => {
  const w = mitWeiche();
  w.ablage.zurueckInArbeit = async (id, f) => (w.ablage.zeilen.set(id, { ...w.ablage.zeilen.get(id), status: "in arbeit", lauf: null, flow: f.flow, hinweis: f.hinweis }), w.ablage.zeilen.get(id));
  const kern = vorgaenge({
    ablage: w.ablage,
    geraet: w.anschluss("freigabe"),
    geraete: { freigabe_inhaber: w.anschluss("freigabe_inhaber") },
    name: "Probe",
    ...WEICHE,
    beiNein: { freigabe_inhaber: "klaeren" },
    klaerenAn: { freigabe_inhaber: "freigabe" },
    namen: { freigabe: "Prüfung", freigabe_inhaber: "Inhaber" },
  });
  await kern.anlegen({ titel: "Krone", text: "", von: "anna" });
  await kern.einreichen(1);
  w.stand.set("1", "genehmigt");
  w.ausgang.set("1", "labor");
  await kern.auflisten();
  w.stand.set("2", "abgelehnt");
  const [v] = await kern.auflisten();
  // Wer klärt, entscheidet eine frühere Stufe: der Fall liegt gleich wieder bei ihr, ohne neu eingereicht zu werden.
  assert.equal(v.status, "wartet");
  assert.equal(w.ablage.zeilen.get(1).flow, "freigabe");
  assert.deepEqual(w.gestartet, ["freigabe", "freigabe_inhaber", "freigabe"]);
  assert.match(v.hinweis, /zur Klärung wieder bei „Prüfung“/);
  const warten = mitWeiche();
  const k2 = vorgaenge({ ablage: warten.ablage, geraet: warten.anschluss("freigabe"), name: "Probe", ...WEICHE, weiter: ({ nach }) => (nach === null ? "freigabe" : null), wartetAuf: async (v, nach) => (nach ? ["Materialkosten"] : []), namen: { freigabe: "Prüfung" } });
  await k2.anlegen({ titel: "Krone", text: "", von: "anna" });
  await k2.einreichen(1);
  warten.stand.set("1", "genehmigt");
  warten.ausgang.set("1", "labor");
  const [x] = await k2.auflisten();
  assert.match(x.hinweis, /Prüfung: „Labor“ gewählt/);
});

test("nach der Klärung ohne Stufe im Blatt entscheidet die Regel neu, unter der Schwelle ohne die Stufe, darüber wieder mit ihr", async () => {
  for (const [betrag, erwartet] of [[90000, "genehmigt"], [200000, "wartet"]]) {
    const w = mitWeiche();
    w.ablage.zurueckInArbeit = async (id, f) => (w.ablage.zeilen.set(id, { ...w.ablage.zeilen.get(id), status: "in arbeit", lauf: null, flow: f.flow, hinweis: f.hinweis }), w.ablage.zeilen.get(id));
    let angaben = { kosten: 200000 };
    const kern = vorgaenge({
      ablage: w.ablage,
      geraet: w.anschluss("freigabe"),
      geraete: { freigabe_leitung: w.anschluss("freigabe_leitung") },
      name: "Probe",
      ausgaenge: WEICHE.ausgaenge,
      weiter: ({ nach, ausgang }) => (nach === null ? "freigabe" : nach === "freigabe" && ausgang === "labor" && angaben.kosten > 150000 ? "freigabe_leitung" : null),
      beiNein: { freigabe_leitung: "klaeren" },
      klaerenAn: { freigabe_leitung: "weiter" },
    });
    await kern.anlegen({ titel: "Rohr", text: "", von: "vogt" });
    await kern.einreichen(1);
    w.stand.set("1", "genehmigt");
    w.ausgang.set("1", "labor");
    await kern.auflisten();
    w.stand.set("2", "abgelehnt");
    await kern.auflisten();
    assert.equal(w.ablage.zeilen.get(1).status, "in arbeit");
    angaben = { kosten: betrag };
    const antwort = await kern.einreichen(1);
    assert.equal(antwort.vorgang.status, erwartet, `zweiter Kostenvoranschlag ${betrag}`);
    assert.notEqual(w.ablage.zeilen.get(1).flow, "weiter:freigabe");
  }
});

test("an einer Weiche ist das Nein ein Ausgang, wenn BEI_NEIN es sagt: der Ausgang steht am Vorgang, und ohne Stufe danach ist er abgelehnt", async () => {
  const w = mitWeiche();
  const ausgaenge = { freigabe: { versicherung: { wort: "Versicherung", weiter: "Schritt 2" }, kulanz: { wort: "Kulanz", weiter: "Schritt 3" }, ablehnung: { wort: "Ablehnung", weiter: "Schritt 4", nein: true } } };
  const kern = vorgaenge({ ablage: w.ablage, geraet: w.anschluss("freigabe"), name: "Probe", weiter: ({ nach }) => (nach === null ? "freigabe" : null), ausgaenge, beiNein: { freigabe: "ausgang:ablehnung" } });
  await kern.anlegen({ titel: "Joghurt", text: "", von: "dispo1" });
  await kern.einreichen(1);
  w.stand.set("1", "abgelehnt");
  const [v] = await kern.auflisten();
  assert.equal(v.status, "abgelehnt", "ohne Stufe danach steht der Vorgang unter Abgelehnt");
  assert.equal(w.ablage.zeilen.get(1).ausgaenge?.freigabe, "ablehnung", "der Ausgang Ablehnung steht am Vorgang");
});

test("eine Frist „am selben Tag“ (0 Arbeitstage) reicht bis zum Ende dieses Tages, am Wochenende bis Montag abend", async () => {
  for (const [uhr, erwartet] of [[new Date(2026, 11, 4, 10, 0), [5, 4, 23]], [new Date(2026, 11, 5, 10, 0), [1, 7, 23]]]) {
    const w = mitWeiche();
    w.ablage.fristSetzen = async (id, bis) => (w.ablage.zeilen.set(id, { ...w.ablage.zeilen.get(id), frist_bis: bis }), w.ablage.zeilen.get(id));
    const kern = vorgaenge({ ablage: w.ablage, geraet: w.anschluss("freigabe"), name: "Probe", frist: { freigabe: { arbeitstage: 0 } }, jetzt: () => uhr });
    await kern.anlegen({ titel: "Kühlware", text: "", von: "dispo1" });
    await kern.einreichen(1);
    const bis = new Date(w.ablage.zeilen.get(1).frist_bis);
    assert.deepEqual([bis.getDay(), bis.getDate(), bis.getHours()], erwartet, `ab ${uhr.toString()}`);
  }
});

import { feldSicht } from "../kern/sicht.mjs";

test("die Sicht je Feld: wer nicht dazugehört, bekommt das Feld nicht, ändern kann enger oder weiter sein, ohne Namen nur Felder ohne Einschränkung", () => {
  const sicht = { schadenswert: { sehen: ["Buchhaltung", "Schadensprüfung"], aendern: ["Disposition", "Buchhaltung"] }, gutschrift: { sehen: ["Buchhaltung"] } };
  const rollen = { Buchhaltung: { konten: ["petersen"] }, Disposition: { konten: ["dispo1"] }, Schadensprüfung: { stufe: "freigabe" } };
  const entscheider = { freigabe: { konten: ["kowalczyk"] } };
  const angaben = { kunde: "Frischmarkt", schadenswert: 124000, gutschrift: 40000 };
  const dispo = feldSicht({ benutzer: "dispo1" }, { entscheider, sicht, rollen });
  assert.deepEqual(dispo.angaben(angaben), { kunde: "Frischmarkt" });
  assert.equal(dispo.aendert("schadenswert"), true, "die Disposition trägt den Schadenswert ein, ohne ihn danach zu sehen");
  assert.deepEqual(dispo.verboten({ gutschrift: 1, kunde: "x" }), ["gutschrift"]);
  assert.deepEqual(feldSicht({ benutzer: "kowalczyk" }, { entscheider, sicht, rollen }).angaben(angaben), { kunde: "Frischmarkt", schadenswert: 124000 }, "wer die Stufe entscheidet, gehört zu ihr");
  assert.deepEqual(feldSicht({ benutzer: "petersen" }, { entscheider, sicht, rollen }).angaben(angaben), angaben);
  assert.deepEqual(feldSicht({ benutzer: null }, { entscheider, sicht, rollen }).angaben(angaben), { kunde: "Frischmarkt" });
  assert.deepEqual(feldSicht({ benutzer: "dispo1" }, { entscheider, sicht, rollen: { ...rollen, Buchhaltung: null } }).verboten({ gutschrift: 1 }), ["gutschrift"], "eine offene Rolle lässt niemanden hinein");
});

test("zurück zur Klärung steht ein Vorgang daneben, mit dem Satz dazu, nicht im Entwurf; ein neuer bleibt im Entwurf", async () => {
  const { kern } = gespielt();
  const [klaerung] = await kern.auflisten([{ id: 5, status: "in arbeit", flow: "freigabe_leitung", hinweis: "Die Stufe „Leitung“ hat abgelehnt." }]);
  assert.equal(klaerung.stufe, "zurueckgestellt");
  assert.equal(klaerung.grund, "Die Stufe „Leitung“ hat abgelehnt.");
  assert.ok(klaerung.darf.nach.includes("freigabe"), "neu einreichen geht von dort");
  const [neu] = await kern.auflisten([{ id: 6, status: "in arbeit", flow: null, hinweis: null }]);
  assert.equal(neu.stufe, "entwurf");
  // Gespeichert ist oft noch die Spalte der Freigabe (beim Einreichen geschrieben): auch dann daneben (Fremdtest 14 nach K35, Runde 2).
  await kern.verschieben({ id: 7, status: "in arbeit" }, { stufe: "freigabe" }, "anna");
  const [zurueck] = await kern.auflisten([{ id: 7, status: "in arbeit", flow: "freigabe", hinweis: "Die Stufe „Prüfung“ hat abgelehnt." }]);
  assert.equal(zurueck.stufe, "zurueckgestellt");
});

test("zurück aus der Klärung einer späteren Stufe startet die Weiche als Zwilling mit dem Ausgang der Klärung", async () => {
  const w = mitWeiche();
  w.ablage.zurueckInArbeit = async (id, f) => (w.ablage.zeilen.set(id, { ...w.ablage.zeilen.get(id), status: "in arbeit", lauf: null, flow: f.flow, hinweis: f.hinweis }), w.ablage.zeilen.get(id));
  const kern = vorgaenge({ ablage: w.ablage, geraet: w.anschluss("freigabe"), geraete: { freigabe_inhaber: w.anschluss("freigabe_inhaber"), freigabe_klaerung: w.anschluss("freigabe_klaerung") }, name: "Probe", ...WEICHE, klaerung: { freigabe: "freigabe_klaerung" }, beiNein: { freigabe_inhaber: "klaeren" }, klaerenAn: { freigabe_inhaber: "freigabe" }, namen: { freigabe: "Prüfung", freigabe_inhaber: "Inhaber" } });
  await kern.anlegen({ titel: "Krone", text: "", von: "anna" });
  await kern.einreichen(1);
  w.stand.set("1", "genehmigt");
  w.ausgang.set("1", "labor");
  await kern.auflisten();
  w.stand.set("2", "abgelehnt");
  const [v] = await kern.auflisten();
  assert.deepEqual(w.gestartet, ["freigabe", "freigabe_inhaber", "freigabe_klaerung"]);
  assert.equal(v.status, "wartet");
  assert.match(v.hinweis, /zur Klärung wieder bei „Prüfung“/);
});

test("K38: neu angefragt bleibt der Zwilling nach der Klärung der Zwilling, nach Ablauf und nach einem nicht genannten Konto", async () => {
  // Fremdtest 11 nach K38, Runde 3: die neue Anfrage startete die gewöhnliche Prüfung, „Nacharbeit“ fehlte, und der Fall trug
  // eine Frist, die die Klärung nicht hat.
  const w = mitWeiche();
  w.ablage.zurueckInArbeit = async (id, f) => (w.ablage.zeilen.set(id, { ...w.ablage.zeilen.get(id), status: "in arbeit", lauf: null, flow: f.flow, hinweis: f.hinweis }), w.ablage.zeilen.get(id));
  const kern = vorgaenge({ ablage: w.ablage, geraet: w.anschluss("freigabe"), geraete: { freigabe_inhaber: w.anschluss("freigabe_inhaber"), freigabe_klaerung: w.anschluss("freigabe_klaerung") }, name: "Probe", ...WEICHE, klaerung: { freigabe: "freigabe_klaerung" }, beiNein: { freigabe_inhaber: "klaeren" }, klaerenAn: { freigabe_inhaber: "freigabe" }, entscheider: { freigabe: { konten: ["brueckner"] }, freigabe_inhaber: { konten: ["inhaber"] } }, namen: { freigabe: "Prüfung", freigabe_inhaber: "Inhaber" } });
  await kern.anlegen({ titel: "Krone", text: "", von: "anna" });
  await kern.einreichen(1);
  w.stand.set("1", "genehmigt");
  w.ausgang.set("1", "labor");
  w.wer.set("1", "brueckner");
  await kern.auflisten();
  w.stand.set("2", "abgelehnt");
  w.wer.set("2", "inhaber");
  const [klaerung] = await kern.auflisten();
  assert.equal(klaerung.flow, "freigabe_klaerung");
  w.stand.set("3", "abgelaufen");
  const [abgelaufen] = await kern.auflisten();
  assert.equal(abgelaufen.flow, "freigabe_klaerung", "nach Ablauf wieder der Zwilling");
  assert.doesNotMatch(abgelaufen.hinweis, /überfällig/, "die Klärung hat keine Frist");
  w.stand.set(String(abgelaufen.lauf), "genehmigt");
  w.ausgang.set(String(abgelaufen.lauf), "labor");
  w.wer.set(String(abgelaufen.lauf), "graf");
  const [fremd] = await kern.auflisten();
  assert.equal(fremd.flow, "freigabe_klaerung", "nach einem nicht genannten Konto wieder der Zwilling");
  assert.deepEqual(w.gestartet, ["freigabe", "freigabe_inhaber", "freigabe_klaerung", "freigabe_klaerung", "freigabe_klaerung"]);
});

test("ein Ausgang erst nach der Klärung gilt beim ersten Mal an der Weiche nicht, beim zweiten Mal schon", async () => {
  const w = mitWeiche();
  w.ablage.zurueckInArbeit = async (id, f) => (w.ablage.zeilen.set(id, { ...w.ablage.zeilen.get(id), status: "in arbeit", lauf: null, flow: f.flow, hinweis: f.hinweis }), w.ablage.zeilen.get(id));
  const ausgaenge = { freigabe: { ...WEICHE.ausgaenge.freigabe, nacharbeit: { wort: "Nacharbeit", weiter: null, nachKlaerung: true } } };
  const kern = vorgaenge({ ablage: w.ablage, geraet: w.anschluss("freigabe"), geraete: { freigabe_inhaber: w.anschluss("freigabe_inhaber") }, name: "Probe", ...WEICHE, ausgaenge, beiNein: { freigabe_inhaber: "klaeren" }, klaerenAn: { freigabe_inhaber: "freigabe" }, namen: { freigabe: "Prüfung", freigabe_inhaber: "Inhaber" } });
  await kern.anlegen({ titel: "Krone", text: "", von: "anna" });
  await kern.einreichen(1);
  w.stand.set("1", "genehmigt");
  w.ausgang.set("1", "nacharbeit");
  const [zuFrueh] = await kern.auflisten();
  assert.equal(zuFrueh.status, "in arbeit", "beim ersten Mal ginge der Inhaber nie: zurück, neu einreichen");
  assert.match(zuFrueh.hinweis, /„Nacharbeit“ gilt erst nach der Klärung.*„Labor“ oder „Praxis“/);
  await kern.einreichen(1);
  w.stand.set("2", "genehmigt");
  w.ausgang.set("2", "labor");
  await kern.auflisten();
  w.stand.set("3", "abgelehnt");
  await kern.auflisten();
  w.stand.set("4", "genehmigt");
  w.ausgang.set("4", "nacharbeit");
  const [danach] = await kern.auflisten();
  assert.equal(danach.status, "genehmigt", "nach dem Nein des Inhabers gilt „Nacharbeit“");
});

test("Kontrakt 17: ein ablehnender Ausgang ist ein Knopf wie die anderen; gewählt gilt er als Nein, mit der Begründung als Notiz", async () => {
  const w = mitWeiche();
  const gemeldet = [];
  const ausgaenge = { freigabe: { nachreinigung: { wort: "Nachreinigung", weiter: "Schritt 2" }, gutschrift: { wort: "Gutschrift", weiter: "Schritt 3" }, zurueckweisung: { wort: "Zurückweisung", weiter: "Schritt 5", nein: true } } };
  const kern = vorgaenge({ ablage: w.ablage, geraet: w.anschluss("freigabe"), name: "Probe", weiter: ({ nach }) => (nach === null ? "freigabe" : null), ausgaenge, beiNein: { freigabe: "ausgang:zurueckweisung" }, namen: { freigabe: "Qualitätsleitung" }, melden: async (e) => gemeldet.push(e) });
  await kern.anlegen({ titel: "Flur", text: "", von: "nowak" });
  await kern.einreichen(1);
  w.stand.set("1", "genehmigt");
  w.ausgang.set("1", "zurueckweisung");
  const [v] = await kern.auflisten();
  assert.equal(v.status, "abgelehnt", "die Zurückweisung legt den Fall unter Abgelehnt, auch wenn das Gerät sie als Ausgang meldet");
  assert.equal(w.ablage.zeilen.get(1).ausgaenge?.freigabe, "zurueckweisung");
  // Ein gewöhnlicher Ausgang meldet seine Begründung mit: der Mitschreiber in server.mjs legt sie als Notiz an.
  const n = mitWeiche();
  const notiert = [];
  const kern2 = vorgaenge({ ablage: n.ablage, geraet: { ...n.anschluss("freigabe"), freigaben: async () => ({ eintraege: [{ lauf: "1", status: "genehmigt", entschieden_von: "brueckner", ausgang: "labor", begruendung: "Passung am Stumpf falsch" }], fehler: null }) }, name: "Probe", ...WEICHE, namen: { freigabe: "Prüfung" }, melden: async (e) => notiert.push(e) });
  await kern2.anlegen({ titel: "Krone", text: "", von: "anna" });
  await kern2.einreichen(1);
  await kern2.auflisten();
  const ausgang = notiert.find((e) => e.was === "ausgang");
  assert.equal(ausgang?.angaben?.begruendung, "Passung am Stumpf falsch");
  assert.equal(ausgang?.angaben?.name, "Prüfung");
});

import { jeStufe } from "../kern/stufen.mjs";

test("je Stufe nach der ersten eine Spalte: die Karte steht dort, solange diese Stufe entscheidet, ein Zwilling in der Spalte seines Flows", async () => {
  const board = jeStufe(STUFEN, { namen: { freigabe: "Bewertung", freigabe_leitung: "Leitung", freigabe_eilig: "Bewertung" }, erster: "freigabe", zwillinge: { freigabe_eilig: "freigabe", freigabe_leitung_eilig: "freigabe_leitung" } });
  assert.deepEqual(board.ablauf.map((s) => s.id), ["entwurf", "freigabe", "freigabe_leitung", "freigegeben", "erledigt"]);
  assert.deepEqual(board.ablauf[2].wartet, ["freigabe_leitung", "freigabe_leitung_eilig"]);
  const kern = datensatz({ ablage: gespielt().ablage, stufen: board, auswahl: AUSWAHL });
  const [erste, leitung, eilig, genehmigt] = await kern.auflisten([
    { id: 1, status: "wartet", flow: "freigabe" },
    { id: 2, status: "wartet", flow: "freigabe_leitung" },
    { id: 3, status: "wartet", flow: "freigabe_leitung_eilig" },
    { id: 4, status: "genehmigt", flow: "freigabe_leitung" },
  ]);
  assert.equal(erste.stufe, "freigabe");
  assert.equal(leitung.stufe, "freigabe_leitung", "während die Leitung entscheidet, steht die Karte unter „Leitung“");
  assert.equal(eilig.stufe, "freigabe_leitung");
  assert.equal(genehmigt.stufe, "freigegeben", "nach der letzten Entscheidung rückt die Karte hinter alle Spalten der Stufen");
  assert.deepEqual(genehmigt.darf.nach, ["erledigt", "zurueckgestellt"], "in die Spalte einer Stufe zieht niemand von Hand");
  const zurueck = await kern.verschieben({ id: 4, status: "genehmigt" }, { stufe: "freigabe_leitung" }, "anna", async () => ({}));
  assert.equal(zurueck.status, 409);
});

test("zurück zur Klärung nach dem Nein einer späteren Stufe steht die Karte unter „In Klärung“, auch während die frühere noch einmal entscheidet", async () => {
  const stufen = { ...STUFEN, aus: [{ id: "in_klaerung", name: "In Klärung", klaerung: true }, ...STUFEN.aus] };
  const kern = datensatz({ ablage: gespielt().ablage, stufen, auswahl: AUSWAHL, klaerungsFlows: ["freigabe_klaerung"] });
  const [zwilling, erneut, neu] = await kern.auflisten([
    { id: 1, status: "wartet", flow: "freigabe_klaerung", hinweis: "Die Stufe „Inhaber“ hat abgelehnt." },
    { id: 2, status: "wartet", flow: "freigabe", hinweis: "Die Stufe „Inhaber“ hat abgelehnt: zu teuer. Der Vorgang liegt zur Klärung wieder bei „Prüfung“." },
    { id: 3, status: "wartet", flow: "freigabe", hinweis: null },
  ]);
  assert.equal(zwilling.stufe, "in_klaerung");
  assert.equal(zwilling.grund, "Die Stufe „Inhaber“ hat abgelehnt.");
  assert.equal(erneut.stufe, "in_klaerung");
  assert.equal(neu.stufe, "freigabe");
});

test("„Erst wenn eingetragen“: nach Erledigt erst mit der Angabe, und die Angabe nicht schon, solange entschieden wird", async () => {
  const stufen = { ...STUFEN, ablauf: STUFEN.ablauf.map((s) => (s.id === "erledigt" ? { ...s, erstWenn: ["bestaetigung"] } : s)) };
  const formular = { titel: "Meldung", felder: [{ name: "bestaetigung", bezeichnung: "Bestätigung des Mieters", typ: "text", nachher: true }], angabenLesen: (roh) => ({ angaben: roh }), vollstaendig: () => true };
  const { ablage } = gespielt();
  const kern = datensatz({ ablage, stufen, auswahl: AUSWAHL, formular });
  const [ohne] = await kern.auflisten([{ id: 1, status: "genehmigt" }]);
  assert.ok(!ohne.darf.nach.includes("erledigt"), "ohne Bestätigung steht Erledigt nicht offen");
  const versuch = await kern.verschieben({ id: 1, status: "genehmigt" }, { stufe: "erledigt" }, "meier", async () => ({}));
  assert.equal(versuch.status, 409);
  assert.match(versuch.fehler, /Bestätigung des Mieters/);
  const frueh = await kern.speichern({ id: 1, status: "wartet", flow: "freigabe" }, { angaben: { bestaetigung: "Anruf" } });
  assert.equal(frueh.status, 409, "die Bestätigung kommt nicht, solange noch entschieden wird");
  const spaeter = await kern.speichern({ id: 1, status: "genehmigt" }, { angaben: { bestaetigung: "Anruf" } });
  assert.equal(spaeter.status, 200);
  const fertig = await kern.verschieben({ id: 1, status: "genehmigt" }, { stufe: "erledigt" }, "meier", async () => ({}));
  assert.equal(fertig.status, 200);
  // Wartet eine Entscheidung auf dasselbe Feld (WARTET_AUF), geht der Nachtrag auch vorher: sonst hinge der Fall (Fremdtest 11 nach K36).
  const beides = datensatz({ ablage: gespielt().ablage, stufen, auswahl: AUSWAHL, formular, wartetAuf: ["bestaetigung"] });
  assert.equal((await beides.speichern({ id: 1, status: "angabe fehlt", flow: "freigabe" }, { angaben: { bestaetigung: "Anruf" } })).status, 200);
});

test("„Wer zieht hierher“: die Rolle aus dem Plan, sonst nicht", () => {
  const rollen = { Buchhaltung: { konten: ["petersen"] } };
  assert.equal(feldSicht({ benutzer: "petersen" }, { rollen }).inRolle(["Buchhaltung"]), true);
  assert.equal(feldSicht({ benutzer: "dispo1" }, { rollen }).inRolle(["Buchhaltung"]), false);
});

import { formular as formularAus, anhangArt } from "../kern/formular.mjs";

test("Anhänge aus dem Plan: ein Pflichtanhang hält das Einreichen an, bis eine Datei seiner Art da ist; anhängen geht auch, während entschieden wird", async () => {
  const f = formularAus({ titel: "Schaden", felder: [], anhaenge: [{ name: "fotos", bezeichnung: "Fotos", pflicht: true }, { name: "frachtbrief", bezeichnung: "Frachtbrief", pflicht: true }] });
  assert.match(f.vollstaendig({}, []), /Fotos \(Anhang\), Frachtbrief \(Anhang\)/);
  assert.match(f.vollstaendig({}, [{ name: "Fotos: palette.jpg" }, { name: "lieferschein.pdf" }]), /Frachtbrief \(Anhang\)/, "eine Datei ohne Art zählt nicht als Frachtbrief");
  assert.equal(f.vollstaendig({}, [{ name: "Fotos: palette.jpg" }, { name: "Frachtbrief: fb.pdf" }]), true);
  assert.equal(anhangArt("frachtbrief: x.pdf", f.anhaenge)?.name, "frachtbrief");
  const { ablage } = gespielt();
  const kern = datensatz({ ablage, stufen: STUFEN, auswahl: AUSWAHL, formular: f });
  const waehrend = await kern.anhaengen({ id: 1, status: "wartet" }, { name: "fb.pdf", typ: "application/pdf", inhalt: Buffer.from("x"), art: "frachtbrief" }, "dispo1");
  assert.equal(waehrend.status, 201, "nennt der Plan Anhänge, kommen sie auch während der Entscheidung dazu");
  assert.equal(waehrend.anhang.name, "Frachtbrief: fb.pdf");
  const fremd = await kern.anhaengen({ id: 1, status: "in arbeit" }, { name: "a.pdf", typ: "application/pdf", inhalt: Buffer.from("x"), art: "rechnung" }, "dispo1");
  assert.equal(fremd.status, 400);
  const ohnePlan = datensatz({ ablage, stufen: STUFEN, auswahl: AUSWAHL });
  assert.equal((await ohnePlan.anhaengen({ id: 1, status: "wartet" }, { name: "a.pdf", typ: "application/pdf", inhalt: Buffer.from("x") }, "x")).status, 409, "ohne Anhänge im Plan bleibt es wie bisher");
});

test("Eine Spalte, die einen Ausgang nennt, nimmt nur Fälle mit diesem Ausgang; ein Feld nach der Entscheidung nicht, solange entschieden wird", async () => {
  // Fremdtest 13 nach K36: ein Kulanzfall ließ sich nach „Bei der Versicherung“ ziehen, und die Gutschrift ging, während noch geprüft wurde.
  const stufen = { ...STUFEN, ablauf: [...STUFEN.ablauf.filter((s) => s.id !== "erledigt"), { id: "versicherung", name: "Bei der Versicherung" }, ...STUFEN.ablauf.filter((s) => s.id === "erledigt")] };
  const ausgaenge = { freigabe: { versicherung: { wort: "Versicherung" }, kulanz: { wort: "Kulanz" } } };
  const formular = { titel: "Schaden", felder: [{ name: "gutschrift", bezeichnung: "Gutschrift", typ: "betrag", nachher: true }, { name: "schaetzung", bezeichnung: "Schätzung", typ: "betrag", nachher: true }], angabenLesen: (roh) => ({ angaben: roh }), vollstaendig: () => true };
  const kern = datensatz({ ablage: gespielt().ablage, stufen, auswahl: AUSWAHL, formular, ausgaenge, wartetAuf: ["schaetzung"] });
  const kulanz = await kern.verschieben({ id: 1, status: "genehmigt", ausgaenge: { freigabe: "kulanz" } }, { stufe: "versicherung" }, "kowalczyk", async () => ({}));
  assert.equal(kulanz.status, 409);
  assert.match(kulanz.fehler, /gehört zu „Versicherung“; Vorgang 1 ist auf „Kulanz“ entschieden/);
  const passt = await kern.verschieben({ id: 2, status: "genehmigt", ausgaenge: { freigabe: "versicherung" } }, { stufe: "versicherung" }, "kowalczyk", async () => ({}));
  assert.equal(passt.status, 200);
  const frueh = await kern.speichern({ id: 3, status: "wartet", flow: "freigabe" }, { angaben: { gutschrift: 640 } });
  assert.notEqual(frueh.status, 200, "die Gutschrift kommt erst nach der Entscheidung");
  const fuerEntscheidung = await kern.speichern({ id: 3, status: "wartet", flow: "freigabe" }, { angaben: { schaetzung: 400 } });
  assert.equal(fuerEntscheidung.status, 200, "was die Entscheidung braucht, geht auch während sie läuft");
});

test("Nach der Entscheidung Spalte für Spalte; ein Feld nur auf seinem Weg; genehmigt nicht mehr „In Klärung“", async () => {
  // Fremdtests 11, 13 und 14 nach K36, Runde 3.
  const stufen = {
    ablauf: [
      { id: "entwurf", name: "Entwurf" },
      { id: "freigabe", name: "Prüfung", freigabe: true },
      { id: "entschieden", name: "Entschieden" },
      { id: "versicherung", name: "Bei der Versicherung" },
      { id: "geliefert", name: "Geliefert" },
      { id: "erledigt", name: "Erledigt", erstWenn: ["gutschrift"] },
    ],
    aus: [{ id: "in_klaerung", name: "In Klärung", klaerung: true }],
  };
  const ausgaenge = { freigabe: { versicherung: { wort: "Versicherung" }, kulanz: { wort: "Kulanz" } } };
  const formular = { titel: "Schaden", felder: [{ name: "gutschrift", bezeichnung: "Gutschrift", typ: "betrag", nachher: true, nurWeg: "Kulanz" }], angabenLesen: (roh) => ({ angaben: roh }), vollstaendig: () => true };
  const { ablage } = gespielt();
  const kern = datensatz({ ablage, stufen, auswahl: AUSWAHL, formular, ausgaenge, wartetAuf: [] });
  const kulanz = { id: 1, status: "genehmigt", ausgaenge: { freigabe: "kulanz" } };
  const [k] = await kern.auflisten([kulanz]);
  assert.deepEqual(k.darf.nach, ["geliefert"], "von „Entschieden“ nur in die nächste Spalte auf dem Weg, nicht gleich nach „Erledigt“");
  assert.deepEqual(k.darf.nachtragen, ["gutschrift"]);
  assert.deepEqual(k.wege, ["Kulanz"]);
  const versicherung = { id: 2, status: "genehmigt", ausgaenge: { freigabe: "versicherung" } };
  const [v] = await kern.auflisten([versicherung]);
  assert.deepEqual(v.darf.nach, ["versicherung"]);
  assert.deepEqual(v.darf.nachtragen, [], "die Gutschrift gibt es auf dem Weg Versicherung nicht");
  const falsch = await kern.speichern(versicherung, { angaben: { gutschrift: 200 } });
  assert.equal(falsch.status, 409);
  assert.match(falsch.fehler, /gehört zum Weg „Kulanz“/);
  // Auf dem Weg Versicherung verlangt „Erledigt“ keine Gutschrift.
  await ablage.schreiben({ vorgang: 2, stufe: "geliefert", positionen: [], angaben: {} });
  assert.equal((await kern.verschieben(versicherung, { stufe: "erledigt" }, "x", async () => ({}))).status, 200);
  // Genehmigt nach dem neuen Einreichen, die Spalte stand noch auf „In Klärung“: wieder im Ablauf.
  await ablage.schreiben({ vorgang: 3, stufe: "in_klaerung", grund: "Nein", positionen: [], angaben: {} });
  const [g] = await kern.auflisten([{ id: 3, status: "genehmigt", ausgaenge: { freigabe: "kulanz" } }]);
  assert.equal(g.stufe, "entschieden");
});

import { erwaehnteFelder, stufenBezug } from "../kern/bezug.mjs";

// K37: Rechte auch in der Klärung und an Begründungen und Anhängen (Fremdtests 11 bis 14 nach K36, Runde 4).
const SCHWELLE = (nach, angaben, ausgang) => {
  if (nach === "freigabe" && ausgang === "kulanz" && (typeof angaben.gutschrift === "number" ? angaben.gutschrift : angaben.schadenswert) > 50000) return "freigabe_zustimmung";
  return null;
};
const BEZUG_PROBE = stufenBezug({
  weiter: `export async function weiter({ vorgang, nach, angaben = {}, ausgang = null }) {
  if (nach === "freigabe" && ausgang === "kulanz" && (typeof angaben.gutschrift === "number" ? angaben.gutschrift : angaben.schadenswert) > 50000) return "freigabe_zustimmung";
  if (nach === null) return ERSTER_FLOW;
  return null;
}`,
  wartetAuf: { "freigabe:kulanz": ["betrag"] },
  beiNein: { freigabe_zustimmung: "klaeren" },
  felder: [{ name: "gutschrift", typ: "betrag", nachNein: true }, { name: "schadenswert", typ: "betrag" }, { name: "betrag", typ: "betrag" }],
  sicht: { schadenswert: { sehen: ["Buchhaltung"] }, gutschrift: { sehen: ["Buchhaltung"] }, betrag: { sehen: ["Buchhaltung"] } },
  eilig: { freigabe: { flow: "freigabe_eilig", wort: "Kühlware" } },
});

test("K37: je Stufe die eingeschränkten Felder, auf die sie sich bezieht, aus Bedingung, Warten und dem Wert nach dem Nein", () => {
  assert.deepEqual(BEZUG_PROBE.felderDerStufe("freigabe_zustimmung").sort(), ["gutschrift", "schadenswert"]);
  assert.deepEqual(BEZUG_PROBE.felderDerStufe("freigabe"), ["betrag"], "was für die Entscheidung nachgetragen wird, gehört zur Stufe");
  assert.deepEqual(BEZUG_PROBE.felderDerStufe("freigabe_eilig"), ["betrag"], "der Zwilling hat die Felder seines Flows");
  assert.deepEqual(BEZUG_PROBE.felderDerStufe("weiter:freigabe"), ["betrag"]);
  assert.deepEqual(BEZUG_PROBE.felderDerStufe(null), []);
  assert.deepEqual(BEZUG_PROBE.bedingungsFelder.sort(), ["betrag", "gutschrift", "schadenswert"]);
  const felder = [{ name: "schadenswert", bezeichnung: "Schadenswert", typ: "betrag" }];
  const sicht = { schadenswert: { sehen: ["Buchhaltung"] } };
  assert.deepEqual(erwaehnteFelder("zu teuer, 800 Euro", { felder, sicht, angaben: { schadenswert: 80000 } }), ["schadenswert"]);
  assert.deepEqual(erwaehnteFelder("Der Schadenswert passt nicht", { felder, sicht }), ["schadenswert"]);
  assert.deepEqual(erwaehnteFelder("Lieferung 18000 Stück", { felder, sicht, angaben: { schadenswert: 80000 } }), [], "eine Zahl zählt nur ganz");
  assert.deepEqual(erwaehnteFelder("Kunde angerufen", { felder, sicht, angaben: { schadenswert: 80000 } }), []);
});

test("K37: in der Klärung bleibt der Betrag, über den entschieden wurde; es ändert sich der Wert nach dem Nein, und darüber kommt die Stufe wieder", async () => {
  const formular = {
    titel: "Schaden",
    felder: [
      { name: "schadenswert", bezeichnung: "Schadenswert", typ: "betrag", pflicht: true },
      { name: "gutschrift", bezeichnung: "Kleinere Gutschrift", typ: "betrag", nachNein: true },
      { name: "ware", bezeichnung: "Ware", typ: "text" },
    ],
    angabenLesen: (roh) => ({ angaben: roh }),
    vollstaendig: () => true,
  };
  const { ablage } = gespielt();
  await ablage.schreiben({ vorgang: 1, stufe: "zurueckgestellt", positionen: [], angaben: { schadenswert: 80000 } });
  const kern = datensatz({ ablage, stufen: STUFEN, auswahl: AUSWAHL, formular, bezug: BEZUG_PROBE, eingeschraenkt: { schadenswert: {}, gutschrift: {} } });
  const klaerung = { id: 1, status: "in arbeit", flow: "weiter:freigabe", ausgaenge: { freigabe: "kulanz" } };
  const [d] = await kern.auflisten([klaerung]);
  assert.deepEqual(d.darf.nachtragen, ["gutschrift"], "in der Klärung ändert sich nur der Wert nach dem Nein");
  const umgehen = await kern.speichern(klaerung, { angaben: { schadenswert: 10000 } });
  assert.equal(umgehen.status, 409, "der Schadenswert geht in der Klärung nicht von 800 auf 100 Euro");
  assert.match(umgehen.fehler, /Schadenswert bleibt, worüber entschieden wurde.*„Kleinere Gutschrift“/);
  assert.equal((await kern.speichern(klaerung, { angaben: { schadenswert: 80000 } })).status, 200, "derselbe Wert noch einmal ändert nichts");
  assert.equal((await kern.speichern(klaerung, { angaben: { ware: "Joghurt" } })).status, 409, "auch ohne Bedingung bleibt, was die Stufe davor genehmigt hat (Fremdtest 15 nach K38, Runde 2)");
  assert.equal((await kern.speichern(klaerung, { angaben: { gutschrift: 60000 } })).status, 200);
  // Neu eingereicht fragt `weiter` mit dem Wert nach dem Nein: über der Schwelle kommt die Zustimmung wieder, darunter nicht.
  assert.equal(SCHWELLE("freigabe", { schadenswert: 80000, gutschrift: 60000 }, "kulanz"), "freigabe_zustimmung");
  assert.equal(SCHWELLE("freigabe", { schadenswert: 80000, gutschrift: 40000 }, "kulanz"), null);
  // Ohne Wert nach dem Nein bleibt der Betrag auch: neu eingereicht entscheidet die Stufe auf demselben Weg noch einmal
  // (Fremdtest 11 nach K37, Runde 1: 450 auf 350 Euro, und der Inhaber wurde nicht mehr gefragt).
  const ohne = datensatz({ ablage, stufen: STUFEN, auswahl: AUSWAHL, formular: { ...formular, felder: formular.felder.filter((f) => !f.nachNein) }, bezug: BEZUG_PROBE, eingeschraenkt: { schadenswert: {} } });
  const [o] = await ohne.auflisten([klaerung]);
  assert.deepEqual(o.darf.nachtragen, []);
  const kleiner = await ohne.speichern(klaerung, { angaben: { schadenswert: 35000 } });
  assert.equal(kleiner.status, 409, "der Betrag geht ohne Wert nach dem Nein in der Klärung nicht herunter");
  assert.match(kleiner.fehler, /noch einmal darüber/);
  // Das Ja der Stufe davor gilt weiter, also bleibt auch, was sie gesehen hat (Fremdtests 14 und 15 nach K38, Runde 2).
  const anders = await ohne.speichern(klaerung, { angaben: { ware: "Zirkon" } });
  assert.equal(anders.status, 409, "der Inhalt bleibt, wie die Stufe davor ihn genehmigt hat");
  assert.match(anders.fehler, /Stufe davor hat den Fall so genehmigt/);
  // Sagte die erste Stufe Nein, entscheidet sie über den geänderten Fall neu: dann ändert sich der Inhalt.
  const vorn = { id: 1, status: "in arbeit", flow: "weiter:" };
  assert.equal((await ohne.speichern(vorn, { angaben: { ware: "Zirkon" } })).status, 200, "nach dem Nein der ersten Stufe bleibt der Inhalt änderbar");
});

test("K37: was erst nach der Freigabe entsteht, geht in der Klärung nicht, und danach nicht über den entschiedenen Betrag", async () => {
  const formular = {
    titel: "Schaden",
    felder: [
      { name: "schadenswert", bezeichnung: "Schadenswert", typ: "betrag", pflicht: true },
      { name: "gutschrift", bezeichnung: "Kleinere Gutschrift", typ: "betrag", nachNein: true },
      { name: "gebucht", bezeichnung: "Gutschrift", typ: "betrag", nachher: true },
    ],
    angabenLesen: (roh) => ({ angaben: roh }),
    vollstaendig: () => true,
  };
  const { ablage } = gespielt();
  await ablage.schreiben({ vorgang: 1, stufe: "zurueckgestellt", positionen: [], angaben: { schadenswert: 80000 } });
  const kern = datensatz({ ablage, stufen: STUFEN, auswahl: AUSWAHL, formular, bezug: BEZUG_PROBE, eingeschraenkt: { schadenswert: {}, gutschrift: {} } });
  const klaerung = { id: 1, status: "in arbeit", flow: "weiter:freigabe", ausgaenge: { freigabe: "kulanz" } };
  const vorbei = await kern.speichern(klaerung, { angaben: { gebucht: 80000 } });
  assert.equal(vorbei.status, 409, "die gebuchte Gutschrift entsteht nicht in der Klärung (Fremdtest 13 nach K37, Runde 1)");
  assert.equal((await kern.speichern(klaerung, { angaben: { gutschrift: 40000 } })).status, 200);
  const genehmigt = { id: 1, status: "genehmigt", flow: "freigabe", ausgaenge: { freigabe: "kulanz" } };
  const drueber = await kern.speichern(genehmigt, { angaben: { gebucht: 80000 } });
  assert.equal(drueber.status, 409, "800 Euro gebucht, nachdem nach dem Nein 400 vereinbart waren");
  assert.match(drueber.fehler, /über dem Betrag, über den entschieden wurde/);
  assert.doesNotMatch(drueber.fehler, /400/, "die Meldung nennt den Betrag nicht");
  assert.equal((await kern.speichern(genehmigt, { angaben: { gebucht: 40000 } })).status, 200);
});

test("K38: nennt ENTSCHEIDER Konten, zählt nur deren Entscheidung; ein anderes Konto zählt nicht, die Stufe wird neu angefragt", async () => {
  const w = mitWeiche();
  const gemeldet = [];
  const kern = vorgaenge({ ablage: w.ablage, geraet: w.anschluss("freigabe"), geraete: { freigabe_inhaber: w.anschluss("freigabe_inhaber") }, name: "Probe", ...WEICHE, entscheider: { freigabe: { konten: ["brueckner"] }, freigabe_inhaber: { konten: ["inhaber"] } }, namen: { freigabe: "Prüfung", freigabe_inhaber: "Zustimmung" }, melden: async (e) => gemeldet.push(e) });
  await kern.anlegen({ titel: "Krone", text: "", von: "seidel" });
  await kern.einreichen(1);
  w.stand.set("1", "genehmigt");
  w.ausgang.set("1", "labor");
  await kern.auflisten();
  w.stand.set("2", "genehmigt");
  w.wer.set("2", "graf");
  const [fremd] = await kern.auflisten();
  assert.equal(fremd.status, "wartet", "die Zustimmung einer Technikerin zählt nicht");
  assert.equal(fremd.lauf, "3", "die Zustimmung ist neu angefragt");
  assert.match(fremd.hinweis, /graf hat „Zustimmung“ entschieden, entscheiden soll laut Plan inhaber\. Die Entscheidung zählt nicht; die Stufe ist neu angefragt/);
  assert.ok(gemeldet.some((e) => e.was === "nicht gezählt" && e.angaben?.grund === "nicht genannt"));
  w.stand.set("3", "genehmigt");
  const [v] = await kern.auflisten();
  assert.equal(v.status, "genehmigt", "der Inhaber stimmt zu");
});

test("K38: unter Muster 7 geht „nicht genannt“ vor „nicht zuständig“, und ein nicht genanntes Konto fragt die Stufe neu an", async () => {
  // Fremdtests 12 und 14 nach K38, Runde 2: die Zuständigkeit der Mandanten fragt dieselben Konten; sie griff zuerst, der Fall
  // stand auf „ohne entscheidung“ statt neu angefragt.
  const w = mitWeiche();
  const gemeldet = [];
  const konten = { freigabe: ["brueckner"], freigabe_inhaber: ["inhaber"] };
  const ausgezogen = new Set();
  const zustaendig = async (_v, konto, { flow }) => (konten[flow.split(":").pop().replace(/_eilig$/, "")] ?? []).includes(konto) && !ausgezogen.has(konto);
  const kern = vorgaenge({ ablage: w.ablage, geraet: w.anschluss("freigabe"), geraete: { freigabe_inhaber: w.anschluss("freigabe_inhaber") }, name: "Probe", ...WEICHE, zustaendig, entscheider: { freigabe: { konten: konten.freigabe }, freigabe_inhaber: { konten: konten.freigabe_inhaber } }, namen: { freigabe: "Prüfung", freigabe_inhaber: "Zustimmung" }, melden: async (e) => gemeldet.push(e) });
  await kern.anlegen({ titel: "Krone", text: "", von: "seidel" });
  await kern.einreichen(1);
  w.stand.set("1", "genehmigt");
  w.ausgang.set("1", "labor");
  w.wer.set("1", "admin2");
  const [fremd] = await kern.auflisten();
  assert.equal(fremd.status, "wartet");
  assert.equal(fremd.lauf, "2", "die Prüfung ist neu angefragt");
  assert.match(fremd.hinweis, /entscheiden soll laut Plan brueckner/);
  assert.ok(gemeldet.some((e) => e.angaben?.grund === "nicht genannt"));
  assert.ok(!gemeldet.some((e) => e.angaben?.grund === "nicht mehr zuständig"));
  // Wer laut Zuordnung nicht mehr zuständig ist, zählt weiter nicht. Bis K38 blieb der Fall danach auf „ohne entscheidung“ liegen.
  ausgezogen.add("brueckner");
  w.stand.set("2", "genehmigt");
  w.ausgang.set("2", "labor");
  w.wer.set("2", "brueckner");
  const [weg] = await kern.auflisten();
  assert.equal(weg.status, "wartet");
  assert.match(weg.hinweis, /nicht mehr zuständig. Die Entscheidung zählt nicht; die Stufe ist neu angefragt/);
  assert.match(weg.hinweis, /nicht mehr zuständig/);
});

test("K37: vier Augen, wer an einem Vorgang eine Stufe entschied, entscheidet eine andere nicht; die Stufe wird neu angefragt", async () => {
  const w = mitWeiche();
  const gemeldet = [];
  const kern = vorgaenge({ ablage: w.ablage, geraet: w.anschluss("freigabe"), geraete: { freigabe_inhaber: w.anschluss("freigabe_inhaber") }, name: "Probe", ...WEICHE, entscheider: { freigabe: { rolle: "admin" }, freigabe_inhaber: { rolle: "admin" } }, namen: { freigabe: "Prüfung", freigabe_inhaber: "Zustimmung" }, melden: async (e) => gemeldet.push(e) });
  await kern.anlegen({ titel: "Krone", text: "", von: "seidel" });
  await kern.einreichen(1);
  w.stand.set("1", "genehmigt");
  w.ausgang.set("1", "labor");
  await kern.auflisten();
  w.stand.set("2", "genehmigt");
  w.wer.set("2", "brueckner");
  const [selbst] = await kern.auflisten();
  assert.equal(selbst.status, "wartet", "die Zustimmung von der, die geprüft hat, zählt nicht");
  assert.equal(selbst.lauf, "3", "die Zustimmung ist neu angefragt");
  assert.match(selbst.hinweis, /brueckner hat an diesem Vorgang schon „Prüfung“ entschieden; „Zustimmung“ entscheidet jemand anderes/);
  assert.ok(gemeldet.some((e) => e.was === "nicht gezählt" && e.angaben?.grund === "vier augen"));
  w.stand.set("3", "genehmigt");
  const [v] = await kern.auflisten();
  assert.equal(v.status, "genehmigt", "der Inhaber stimmt zu");
  // Nennt das Blatt für die Stufe genau dieses eine Konto, gilt es.
  const w2 = mitWeiche();
  const kern2 = vorgaenge({ ablage: w2.ablage, geraet: w2.anschluss("freigabe"), geraete: { freigabe_inhaber: w2.anschluss("freigabe_inhaber") }, name: "Probe", ...WEICHE, entscheider: { freigabe_inhaber: { konten: ["brueckner"] } } });
  await kern2.anlegen({ titel: "Krone", text: "", von: "seidel" });
  await kern2.einreichen(1);
  w2.stand.set("1", "genehmigt");
  w2.ausgang.set("1", "labor");
  await kern2.auflisten();
  w2.stand.set("2", "genehmigt");
  w2.wer.set("2", "brueckner");
  assert.equal((await kern2.auflisten())[0].status, "genehmigt");
});

test("K37: Notizen und Anhänge mit Bezug auf ein eingeschränktes Feld sieht nur, wer es sieht, und wer sie schrieb", async () => {
  const formular = { titel: "Schaden", felder: [{ name: "schadenswert", bezeichnung: "Schadenswert", typ: "betrag" }, { name: "kostenvoranschlag", bezeichnung: "Kostenvoranschlag", typ: "betrag" }], anhaenge: [], angabenLesen: (roh) => ({ angaben: roh }), vollstaendig: () => true };
  const { ablage } = gespielt();
  ablage.anhang = async (vorgang, id) => (await ablage.anhaenge(vorgang)).find((a) => a.id === id) ?? null;
  await ablage.schreiben({ vorgang: 1, stufe: "freigabe", positionen: [], angaben: { schadenswert: 80000 } });
  const eingeschraenkt = { schadenswert: {}, kostenvoranschlag: {} };
  const kern = datensatz({ ablage, stufen: STUFEN, auswahl: AUSWAHL, formular, bezug: BEZUG_PROBE, eingeschraenkt });
  const buero = (feld) => true;
  const dispo = (feld) => !(feld in eingeschraenkt);
  const offen = { id: 1, status: "in arbeit" };
  await kern.notieren(offen, "Kunde angerufen, Fotos kommen", "dispo1", { sieht: dispo });
  const mitBetrag = await kern.notieren(offen, "800 Euro sind zu viel für Kulanz", "kowalczyk", { sieht: buero });
  assert.deepEqual(mitBetrag.notiz.nur_fuer, ["Schadenswert"]);
  await kern.notieren({ id: 1, status: "wartet", flow: "freigabe_zustimmung" }, "Rückfrage beim Kunden, zu teuer", "albers", { sieht: buero });
  const ohneGeld = await kern.notieren({ id: 1, status: "wartet", flow: "freigabe_zustimmung" }, "Palette bitte trocken lagern", "albers", { sieht: buero });
  assert.deepEqual(ohneGeld.notiz.nur_fuer, [], "K38: wer danach arbeitet, liest, was nicht vom Geld spricht");
  const blind = await kern.notieren(offen, "Kunde sagt, Schaden 950 Euro", "dispo2", { sieht: dispo });
  assert.deepEqual(blind.notiz.nur_fuer, ["Schadenswert", "Kostenvoranschlag"], "K38: auch wer das Feld nicht sieht, schreibt den Betrag nicht für alle");
  const ausdruecklich = await kern.notieren(offen, "Siehe Telefonat", "kowalczyk", { felder: ["schadenswert"], sieht: buero });
  assert.deepEqual(ausdruecklich.notiz.nur_fuer, ["Schadenswert"]);
  const fuerDispo = await kern.notizen(offen, { wer: "dispo2", sieht: dispo });
  assert.deepEqual(fuerDispo.map((n) => n.text), ["Kunde angerufen, Fotos kommen", "Palette bitte trocken lagern", "Kunde sagt, Schaden 950 Euro"], "die Disposition liest keine Notiz zum Betrag");
  assert.equal((await kern.notizen(offen, { wer: "kowalczyk", sieht: buero })).length, 6);
  // Wer nichts Eingeschränktes sieht, sperrt sich nicht selbst aus.
  const eigene = await kern.notieren({ id: 1, status: "wartet", flow: "freigabe_zustimmung" }, "Palette fotografiert", "dispo1", { sieht: dispo });
  assert.deepEqual(eigene.notiz.nur_fuer, []);
  // Anhänge: der Name nennt das Feld, oder er kommt in einer Stufe mit eingeschränkter Sicht dazu.
  const kv = await kern.anhaengen(offen, { name: "Kostenvoranschlag Firma Bau.pdf", typ: "application/pdf", inhalt: Buffer.from("x") }, "vogt", { sieht: buero });
  assert.deepEqual(kv.anhang.nur_fuer, ["Kostenvoranschlag"]);
  const foto = await kern.anhaengen(offen, { name: "palette.jpg", typ: "image/jpeg", inhalt: Buffer.from("x") }, "dispo1", { sieht: dispo });
  assert.deepEqual(foto.anhang.nur_fuer, []);
  assert.deepEqual((await kern.anhaenge(offen, { wer: "hausmeister1", sieht: dispo })).map((a) => a.name), ["palette.jpg"]);
  assert.equal(await kern.anhang(offen, kv.anhang.id, { wer: "hausmeister1", sieht: dispo }), null, "die Bytes gibt es für ihn auch nicht");
  assert.ok(await kern.anhang(offen, kv.anhang.id, { wer: "vogt", sieht: dispo }), "wer ihn anhängte, sieht ihn");
});

test("K37: die Begründung einer Stufe mit eingeschränkter Sicht steht nicht in Hinweis, Bemerkung oder Begründung des Vorgangs", async () => {
  const { ablage, stand, anschluss } = zweiStufen();
  ablage.zurueckInArbeit = async (id, { hinweis, flow = null }) => {
    ablage.zeilen.set(id, { ...ablage.zeilen.get(id), status: "in arbeit", lauf: null, flow, hinweis });
    return ablage.zeilen.get(id);
  };
  const mitGrund = (flow) => ({
    ...anschluss(flow),
    freigaben: async () => ({ eintraege: [...stand].map(([lauf, status]) => ({ lauf, status, entschieden_von: lauf === "1" ? "kowalczyk" : "albers", begruendung: "zu teuer, 800 Euro" })), fehler: null }),
  });
  const gemeldet = [];
  const kern = vorgaenge({
    ablage,
    geraet: mitGrund("freigabe"),
    geraete: { freigabe_zustimmung: mitGrund("freigabe_zustimmung") },
    name: "Probe",
    weiter: ({ nach }) => (nach === null ? "freigabe" : nach === "freigabe" ? "freigabe_zustimmung" : null),
    beiNein: { freigabe_zustimmung: "klaeren" },
    namen: { freigabe_zustimmung: "Zustimmung" },
    geheim: (flow) => (flow === "freigabe_zustimmung" ? ["Schadenswert"] : []),
    melden: async (e) => gemeldet.push(e),
  });
  await kern.anlegen({ titel: "Joghurt", text: "", von: "dispo1" });
  await kern.einreichen(1);
  stand.set("1", "genehmigt");
  await kern.auflisten();
  stand.set("2", "abgelehnt");
  const [v] = await kern.auflisten();
  assert.equal(v.status, "in arbeit");
  assert.doesNotMatch(`${v.hinweis} ${v.bemerkung ?? ""} ${v.begruendung ?? ""}`, /800/, "der Grund an der Karte nennt den Betrag nicht");
  assert.match(v.hinweis, /die Begründung steht unter „Notizen“ \(sichtbar für alle, die „Schadenswert“ sehen\)/);
  assert.ok(gemeldet.some((e) => e.was === "abgelehnt" && e.angaben?.begruendung === "zu teuer, 800 Euro" && e.angaben?.flow === "freigabe_zustimmung"), "die Begründung geht mit der Stufe an den Mitschreiber, der sie als gefilterte Notiz ablegt");
});

test("K37: ein Betrag, an dem eine spätere Stufe hängt, lässt sich berichtigen, solange die erste Stufe entscheidet, danach nicht", async () => {
  // Ohne Stufe in jedem Fall (`ERSTER_FLOW` null) entscheidet keine erste Stufe, die berichtigen könnte.
  if (!ERSTER_FLOW) return;
  const formular = {
    titel: "Reklamation",
    felder: [{ name: "schadenswert", bezeichnung: "Materialkosten", typ: "betrag", pflicht: true }],
    angabenLesen: (roh) => ({ angaben: roh }),
    vollstaendig: () => true,
  };
  const { ablage } = gespielt();
  await ablage.schreiben({ vorgang: 1, stufe: "freigabe", positionen: [], angaben: { schadenswert: 0 } });
  const kern = datensatz({ ablage, stufen: STUFEN, auswahl: AUSWAHL, formular, bezug: BEZUG_PROBE });
  const pruefung = { id: 1, status: "wartet", flow: ERSTER_FLOW };
  const [d] = await kern.auflisten([pruefung]);
  assert.ok(d.darf.nachtragen.includes("schadenswert"), "die Prüfung bekommt die Materialkosten angeboten");
  assert.equal((await kern.speichern(pruefung, { angaben: { schadenswert: 45000 } })).status, 200, "0 Euro vom Anlegen lässt sich in der Prüfung berichtigen (Fremdtest 11 nach K37, Runde 2)");
  // Nach unten nicht: der Prüfer senkte 800 auf 450 Euro, wählte Kulanz, und der Geschäftsführer wurde nicht gefragt
  // (Fremdtest 13 nach K38, Runde 2). Nach oben schon.
  const tiefer = await kern.speichern(pruefung, { angaben: { schadenswert: 30000 } });
  assert.equal(tiefer.status, 409, "450 auf 300 Euro, während die Prüfung entscheidet");
  assert.match(tiefer.fehler, /nicht nach unten/);
  assert.equal((await kern.speichern(pruefung, { angaben: { schadenswert: null } })).status, 409, "leeren ist auch nach unten");
  assert.equal((await kern.speichern(pruefung, { angaben: { schadenswert: 80000 } })).status, 200, "450 auf 800 Euro geht");
  const zustimmung = { id: 1, status: "wartet", flow: "freigabe_zustimmung" };
  assert.equal((await kern.speichern(zustimmung, { angaben: { schadenswert: 30000 } })).status, 409, "während der Zustimmung bleibt der Betrag");
});

test("K37: bevor jemand an einem wartenden Vorgang etwas ändert, holt `aktuell` den Stand vom Gerät; ohne Auskunft heißt es unsicher", async () => {
  const w = mitWeiche();
  const kern = vorgaenge({ ablage: w.ablage, geraet: w.anschluss("freigabe"), geraete: { freigabe_inhaber: w.anschluss("freigabe_inhaber") }, name: "Probe", ...WEICHE });
  await kern.anlegen({ titel: "Krone", text: "", von: "seidel" });
  await kern.einreichen(1);
  // Am Gerät ist „Labor“ gewählt, die App hat es noch nicht abgeholt (Fremdtest 11 nach K37, Runde 3).
  w.stand.set("1", "genehmigt");
  w.ausgang.set("1", "labor");
  const { vorgang, unsicher } = await kern.aktuell(1);
  assert.equal(unsicher, false);
  assert.notEqual(vorgang.lauf, "1", "die Entscheidung der Prüfung ist abgeholt, bevor jemand den Betrag ändert");
  const stumm = vorgaenge({ ablage: w.ablage, geraet: { ...w.anschluss("freigabe"), freigaben: async () => ({ fehler: "Gerät nicht erreichbar" }) }, name: "Probe", ...WEICHE });
  const wartend = (await w.ablage.alle()).find((v) => v.status === "wartet");
  if (wartend) assert.equal((await stumm.aktuell(wartend.id)).unsicher, true, "ohne Auskunft des Geräts weiß die App nicht, ob entschieden ist");
});

// Lokal, über einen Anbieter, ohne KI: dieselbe App, dieselben Dateien, nur die Auskunft des Geräts ist eine andere.
import { createServer as geraetServer } from "node:http";
import { geraet as geraetAnschluss } from "../arasul.mjs";

/** Bricht dieses Gerät den Lauf ab? Ohne KI jeden, und nennt es `flows_ohne_ki`, nur die Flows mit KI-Schritt. */
const brichtAb = (ki, kiFlows) => ki?.betriebsart === "ohne" && (!ki.flows_ohne_ki || kiFlows.includes("freigabe"));

/**
 * Ein Gerät zum Spielen, das seine Betriebsart unter `models` nennt; `ki: undefined` ist eines von früher.
 * `stand` sind die Freigabe und der Lauf, wie das Gerät sie gerade führt: der Test entscheidet darüber.
 */
async function mitGeraet(ki, tun, { kiStand = ki !== undefined, anbieter = null, modelsStatus = 200, kiFlows = [], imHaus = false, stand = { freigabe: { status: "offen" }, lauf: { status: "laeuft" } } } = {}) {
  const rufe = [];
  const server = geraetServer((anfrage, antwort) => {
    anfrage.resume();
    anfrage.on("end", () => {
      const pfad = new URL(anfrage.url, "http://geraet").pathname;
      rufe.push(pfad);
      const json = (status, daten) => (antwort.writeHead(status, { "content-type": "application/json" }), antwort.end(JSON.stringify(daten)));
      if (pfad === "/models") return json(modelsStatus, { success: true, models: [], ...(ki === undefined ? {} : { ki }) });
      if (pfad === "/auslesen") return json(200, { data: { aussteller: "Muster GmbH" }, model: "probe" });
      if (pfad === "/fragen") return json(200, { response: "gut", model: "probe" });
      if (pfad === "/lauf") return json(200, { run_id: 7 });
      if (pfad === "/laeufe/7") return json(200, { id: 7, ...(brichtAb(ki, kiFlows) ? { status: "fehler", error: "Kein KI-Modell eingerichtet." } : stand.lauf) });
      if (pfad === "/entscheide") return json(200, { freigaben: brichtAb(ki, kiFlows) ? [] : [{ run_id: 7, ...stand.freigabe }] });
      return json(404, {});
    });
  });
  await new Promise((offen) => server.listen(0, "127.0.0.1", offen));
  const weg = (verb, pfad) => ({ verb, pfad });
  const vereinbarung = {
    umgebung: { basis: "BASIS", schluessel: "SCHLUESSEL" },
    kopf: "x-probe",
    ki_stand: kiStand,
    ki_flows: kiFlows,
    ki_ohne_schritt_im_haus: imHaus,
    wege: {
      flow_starten: weg("POST", "/lauf"), lauf_lesen: weg("GET", "/laeufe/{lauf}"), freigaben_lesen: weg("GET", "/entscheide"),
      dokument_auslesen: weg("POST", "/auslesen"), modell_fragen: weg("POST", "/fragen"), modelle_lesen: weg("GET", "/models"),
    },
  };
  try {
    return await tun(geraetAnschluss(vereinbarung, { BASIS: `http://127.0.0.1:${server.address().port}`, SCHLUESSEL: "s" }, { name: "Probe", flow: "freigabe", nochmalNachMs: [], anbieter }), rufe);
  } finally {
    server.closeAllConnections();
    await new Promise((zu) => server.close(zu));
  }
}

const LOKAL = { betriebsart: "lokal", text: true, bild: true, anbieter: null };
const EXTERN = { betriebsart: "extern", text: true, bild: false, anbieter: "Beispiel KI" };
const OHNE = { betriebsart: "ohne", text: false, bild: false, anbieter: null };
const OHNE_NEU = { ...OHNE, flows_ohne_ki: true };
const DATEI = { datei: Buffer.from("x"), name: "a.pdf", art: "application/pdf", schema: {}, anweisung: "" };

test("Betriebsart: lokal und an einem Gerät von früher liest das Modell, ohne dass jemand etwas erlauben muss", async () => {
  for (const ki of [LOKAL, undefined]) {
    for (const anbieter of [null, "nein", "kein KI-Schritt"]) {
      const { felder, fehler } = await mitGeraet(ki, (g) => g.auslesen(DATEI), { anbieter });
      assert.equal(fehler, null);
      assert.equal(felder.aussteller, "Muster GmbH");
    }
  }
});

test("Betriebsart extern: Inhalte gehen nur mit einem Ja nach draußen, sonst verlässt nichts die App", async () => {
  assert.equal((await mitGeraet(EXTERN, (g) => g.auslesen(DATEI), { anbieter: "ja" })).felder.aussteller, "Muster GmbH");
  for (const anbieter of [null, "nein", "kein KI-Schritt"]) {
    await mitGeraet(EXTERN, async (g, rufe) => {
      assert.match((await g.auslesen(DATEI)).fehler, /Beispiel KI.*Es wurde nichts gesendet.*von Hand/);
      assert.match((await g.fragen({ prompt: "x" })).fehler, /nichts gesendet/);
      assert.deepEqual(rufe.filter((p) => p !== "/models"), []);
    }, { anbieter });
  }
  assert.match((await mitGeraet(EXTERN, (g) => g.fragen({ prompt: "x", bilder: ["b"] }), { anbieter: "ja" })).fehler, /kein Modell für Bilder/);
});

test("Betriebsart extern: ein Flow mit KI-Schritt startet nur mit einem Ja, einer ohne nach dem, was das Gerät dabei hinausschickt", async () => {
  const faelle = [
    // [Flow mit KI-Schritt, das Gerät schickt ohne KI-Schritt nichts hinaus, Antworten, mit denen er startet]
    [["freigabe"], true, ["ja"]],
    [["freigabe"], false, ["ja"]],
    // Beim Einspielen hat niemand nachgesehen, welche Flows eine KI brauchen: dann gilt dieser als einer davon.
    [null, true, ["ja"]],
    [[], true, ["ja", "nein", "kein KI-Schritt", null]],
    [[], false, ["ja", "kein KI-Schritt"]],
  ];
  for (const [kiFlows, imHaus, erlaubt] of faelle) {
    for (const anbieter of ["ja", "nein", "kein KI-Schritt", null]) {
      await mitGeraet(EXTERN, async (g, rufe) => {
        const start = await g.flowStarten({});
        const fall = `${kiFlows} ${imHaus} ${anbieter}`;
        assert.equal(start.lauf, erlaubt.includes(anbieter) ? 7 : null, fall);
        assert.equal(rufe.includes("/lauf"), erlaubt.includes(anbieter), fall);
        if (erlaubt.includes(anbieter)) return assert.ok(!rufe.includes("/models"), `${fall}: gefragt, obwohl nichts davon abhängt`);
        assert.equal(start.gesperrt, true, fall);
        assert.match(start.fehler, anbieter === "nein" ? /Beispiel KI.*nicht freigegeben.*nichts gesendet/ : /Beispiel KI.*noch niemand freigegeben.*nichts gesendet/);
        assert.match(start.fehler, kiFlows?.length === 0 ? /Schlusssatz.*aktualisiert Arasul/ : /arbeitet eine KI.*neu ein/);
      }, { anbieter, kiFlows, imHaus });
      // Dieselbe App an einem Gerät, das selbst rechnet, und an einem von früher: nichts hält auf.
      for (const ki of [LOKAL, undefined]) assert.equal((await mitGeraet(ki, (g) => g.flowStarten({}), { anbieter, kiFlows, imHaus })).lauf, 7);
    }
  }
});

test("wechselt das Gerät zu einem Anbieter, bleibt ein neuer Vorgang in Arbeit, mit allen Angaben, und läuft nach dem Ja oder dem Weg zurück", async () => {
  const ki = { ...LOKAL };
  await mitGeraet(ki, async (g, rufe) => {
    const { ablage } = zweiStufen();
    const kern = vorgaenge({ ablage, geraet: g, name: "Probe" });
    await kern.anlegen({ titel: "Beleg", text: "alles da", von: "anna" });
    Object.assign(ki, EXTERN);
    const { status, vorgang, fehler } = await kern.einreichen(1);
    assert.equal(status, 409);
    assert.equal(vorgang.status, "in arbeit");
    assert.equal(vorgang.text, "alles da");
    assert.equal(vorgang.lauf, null);
    assert.match(vorgang.hinweis, /Beispiel KI.*noch niemand freigegeben.*alle Angaben sind noch da.*neu einreichen/);
    assert.equal(fehler, vorgang.hinweis);
    assert.ok(!rufe.includes("/lauf"), "es ging etwas ans Gerät");
    Object.assign(ki, LOKAL);
    const danach = await kern.einreichen(1);
    assert.equal(danach.status, 200);
    assert.equal(danach.vorgang.status, "wartet");
    assert.equal(danach.vorgang.hinweis, null);
  }, { kiFlows: ["freigabe"] });
});

test("wechselt das Gerät zwischen zwei Stufen, geht der Vorgang zurück in Arbeit und danach an genau diese Stufe", async () => {
  const ki = { ...LOKAL };
  await mitGeraet(ki, async (g, rufe) => {
    const { ablage, stand, gestartet, anschluss } = zweiStufen();
    ablage.zurueckInArbeit = async (id, { hinweis, flow = null }) => (ablage.zeilen.set(id, { ...ablage.zeilen.get(id), status: "in arbeit", lauf: null, flow, hinweis }), ablage.zeilen.get(id));
    const kern = vorgaenge({
      ablage, geraet: anschluss("freigabe"), geraete: { freigabe_mit_ki: g }, name: "Probe",
      weiter: ({ nach }) => (nach === null ? "freigabe" : nach === "freigabe" ? "freigabe_mit_ki" : null),
    });
    await kern.anlegen({ titel: "Dach", text: "undicht", von: "anna" });
    await kern.einreichen(1);
    Object.assign(ki, EXTERN);
    stand.set("1", "genehmigt");
    const [v] = await kern.auflisten();
    assert.equal(v.status, "in arbeit");
    assert.equal(v.text, "undicht");
    assert.equal(v.flow, "freigabe_mit_ki");
    assert.match(v.hinweis, /ist entschieden.*noch nicht gefragt.*Beispiel KI.*neu einreichen/);
    assert.ok(!rufe.includes("/lauf"));
    Object.assign(ki, LOKAL);
    assert.equal((await kern.einreichen(1)).vorgang.status, "wartet");
    assert.deepEqual(gestartet, ["freigabe"], "die erste Stufe wurde noch einmal gefragt");
    assert.ok(rufe.includes("/lauf"));
  }, { kiFlows: ["freigabe"] });
});

test("läuft eine Stufe ab, nachdem das Gerät gewechselt hat, steht am Vorgang auch, warum sie nicht neu angefragt ist", async () => {
  const ki = { ...LOKAL };
  const stand = { freigabe: { status: "offen" }, lauf: { status: "laeuft" } };
  await mitGeraet(ki, async (g) => {
    const { ablage } = zweiStufen();
    ablage.zurueckInArbeit = async (id, { hinweis, flow = null }) => (ablage.zeilen.set(id, { ...ablage.zeilen.get(id), status: "in arbeit", lauf: null, flow, hinweis }), ablage.zeilen.get(id));
    const kern = vorgaenge({ ablage, geraet: g, name: "Probe" });
    await kern.anlegen({ titel: "Dach", von: "anna" });
    await kern.einreichen(1);
    Object.assign(ki, EXTERN);
    stand.freigabe = { status: "abgelaufen" };
    const [v] = await kern.auflisten();
    assert.equal(v.status, "in arbeit");
    assert.match(v.hinweis, /Frist.*abgelaufen.*Beispiel KI.*noch niemand freigegeben/);
  }, { kiFlows: ["freigabe"], stand });
});

test("Betriebsart unbekannt an einem Gerät, das sie nennen müsste: ohne Ja geht nichts hinaus", async () => {
  await mitGeraet(EXTERN, async (g, rufe) => {
    assert.match((await g.auslesen(DATEI)).fehler, /sagt gerade nicht/);
    const start = await g.flowStarten({});
    assert.equal(start.gesperrt, true);
    assert.match(start.fehler, /sagt gerade nicht.*noch einmal einreichen/);
    assert.ok(!rufe.includes("/auslesen") && !rufe.includes("/lauf"));
  }, { modelsStatus: 500, kiFlows: ["freigabe"] });
});

test("ohne KI: das Auslesen sagt es gleich, und ein eingereichter Vorgang ist sofort zurück in Arbeit, mit allen Angaben", async () => {
  await mitGeraet(OHNE, async (g, rufe) => {
    assert.match((await g.auslesen(DATEI)).fehler, /keine KI eingerichtet.*von Hand/);
    assert.ok(!rufe.includes("/auslesen"));
    const { ablage } = zweiStufen();
    ablage.zurueckInArbeit = async (id, { hinweis, flow = null }) => (ablage.zeilen.set(id, { ...ablage.zeilen.get(id), status: "in arbeit", lauf: null, flow, hinweis }), ablage.zeilen.get(id));
    const kern = vorgaenge({ ablage, geraet: g, name: "Probe" });
    await kern.anlegen({ titel: "Dach", text: "undicht", von: "anna" });
    const { status, vorgang } = await kern.einreichen(1);
    assert.equal(status, 409);
    assert.equal(vorgang.status, "in arbeit");
    assert.equal(vorgang.text, "undicht");
    assert.equal(vorgang.flow, null);
    assert.match(vorgang.hinweis, /keine KI eingerichtet/);
  });
});

test("ohne KI, und das Gerät führt Flows ohne KI-Schritt aus: der Vorgang läuft über die Freigabe bis zum Ende, ohne Warten", async () => {
  const stand = { freigabe: { status: "offen" }, lauf: { status: "laeuft" } };
  await mitGeraet(OHNE_NEU, async (g, rufe) => {
    const { ablage } = zweiStufen();
    ablage.zurueckInArbeit = async () => assert.fail("nicht zurück in Arbeit");
    const kern = vorgaenge({ ablage, geraet: g, name: "Probe" });
    await kern.anlegen({ titel: "Urlaub", von: "anna" });
    const { status, vorgang } = await kern.einreichen(1);
    assert.equal(status, 200);
    assert.equal(vorgang.status, "wartet");
    // Gewartet hätte die App, indem sie den Lauf immer wieder fragt: gezählt statt gestoppt, damit ein langsamer Rechner nichts ändert.
    assert.ok(!rufe.includes("/laeufe/7"), `nach dem Einreichen fragte die App den Lauf ab: ${rufe.join(" ")}`);
    stand.freigabe = { status: "bestaetigt", entschieden_von: "ben" };
    // Ohne KI ist das Ergebnis die Ausgabe des Schritts, ohne Schlusssatz.
    stand.lauf = { status: "fertig", result: "Bestätigt von ben" };
    const [fertig] = await kern.auflisten();
    assert.equal(fertig.status, "genehmigt");
    assert.equal(fertig.entschieden_von, "ben");
    assert.equal(fertig.bemerkung, "Bestätigt von ben");
  }, { stand });
});

test("ohne KI an demselben Gerät: ein Flow mit KI-Schritt sagt gleich, was fehlt, und der Vorgang ist zurück in Arbeit", async () => {
  await mitGeraet(OHNE_NEU, async (g) => {
    const { ablage } = zweiStufen();
    ablage.zurueckInArbeit = async (id, { hinweis, flow = null }) => (ablage.zeilen.set(id, { ...ablage.zeilen.get(id), status: "in arbeit", lauf: null, flow, hinweis }), ablage.zeilen.get(id));
    const kern = vorgaenge({ ablage, geraet: g, name: "Probe" });
    await kern.anlegen({ titel: "Beleg", text: "alles da", von: "anna" });
    const { status, vorgang } = await kern.einreichen(1);
    assert.equal(status, 409);
    assert.equal(vorgang.status, "in arbeit");
    assert.equal(vorgang.text, "alles da");
    assert.match(vorgang.hinweis, /keine KI eingerichtet.*diesen Ablauf nicht.*Administrator/);
  }, { kiFlows: ["freigabe"] });
});

test("ohne KI: scheitert ein Lauf, der keine braucht, schiebt die App es nicht auf die KI", async () => {
  await mitGeraet(OHNE_NEU, async (g) => {
    const { ablage } = zweiStufen();
    ablage.zurueckInArbeit = async (id, { hinweis }) => (ablage.zeilen.set(id, { ...ablage.zeilen.get(id), status: "in arbeit", hinweis }), ablage.zeilen.get(id));
    const kern = vorgaenge({ ablage, geraet: { ...g, freigaben: async () => ({ eintraege: [], fehler: null }), lauf: async () => ({ status: "fehler" }) }, name: "Probe" });
    await kern.anlegen({ titel: "Urlaub", von: "anna" });
    await kern.einreichen(1);
    const [danach] = await kern.auflisten();
    assert.match(danach.hinweis, /vorher abgebrochen.*Administrator/);
    assert.doesNotMatch(danach.hinweis, /KI/);
  });
});

test("mit KI wartet derselbe Vorgang wie bisher, lokal und über einen Anbieter", async () => {
  for (const [ki, anbieter] of [[LOKAL, "nein"], [EXTERN, "ja"], [undefined, null]]) {
    await mitGeraet(ki, async (g) => {
      const { ablage } = zweiStufen();
      ablage.zurueckInArbeit = async () => assert.fail("nicht zurück in Arbeit");
      const kern = vorgaenge({ ablage, geraet: g, name: "Probe" });
      await kern.anlegen({ titel: "Dach", von: "anna" });
      assert.equal((await kern.einreichen(1)).vorgang.status, "wartet");
      assert.equal((await kern.auflisten())[0].status, "wartet");
    }, { anbieter });
  }
});

test("K38: solange die erste Stufe entscheidet, hält keine Berichtigung eine spätere Stufe fern, auch kein Ja/Nein und keine Schwelle nach unten", async () => {
  // Gefragt wird die Regel der App (`stufenBei`), nicht nur, ob ein Betrag kleiner wird.
  const felder = [
    { name: "dach", bezeichnung: "Dach betroffen", typ: "janein" },
    { name: "bestand", bezeichnung: "Bestand", typ: "zahl" },
  ];
  const formular = { titel: "Neu", felder, angabenLesen: (a) => ({ angaben: { ...a } }), vollstaendig: () => true };
  const zeilen = new Map([[1, { vorgang: 1, stufe: "freigabe", positionen: [], angaben: { dach: "ja", bestand: 5 } }]]);
  const ablage = { alle: async () => [...zeilen.values()], eines: async (id) => zeilen.get(id) ?? null, schreiben: async (d) => (zeilen.set(d.vorgang, { ...d }), d), zaehlen: async () => new Map() };
  const stufenBei = async (_, a) => [...(a.dach === "ja" ? ["beirat"] : []), ...(typeof a.bestand === "number" && a.bestand < 10 ? ["einkauf"] : [])];
  const kern = datensatz({ ablage, stufen: STUFEN, auswahl: AUSWAHL, formular, wartetAuf: [], bezug: { bedingungsFelder: ["dach", "bestand"], felderDerStufe: () => [] }, stufenBei, ersterFlow: "freigabe", eilig: {} });
  const wartet = { id: 1, status: "wartet", flow: "freigabe" };
  for (const angaben of [{ dach: "nein" }, { dach: "" }, { bestand: 50 }]) {
    const antwort = await kern.speichern(wartet, { angaben });
    assert.equal(antwort.status, 409, JSON.stringify(angaben));
    assert.match(antwort.fehler, /spätere Stufe/);
  }
  assert.equal((await kern.speichern(wartet, { angaben: { bestand: 7 } })).status, 200, "eine Berichtigung, nach der dieselben Stufen kommen, geht");
});

test("K38: in der Klärung nach dem Nein einer späteren Stufe bleiben Titel und Text, solange das Ja davor gilt", async () => {
  for (const [klaerenAn, geht] of [[{ freigabe_inhaber: "weiter" }, false], [{}, false]]) {
    const w = mitWeiche();
    w.ablage.zurueckInArbeit = async (id, f) => (w.ablage.zeilen.set(id, { ...w.ablage.zeilen.get(id), status: "in arbeit", lauf: null, flow: f.flow, hinweis: f.hinweis }), w.ablage.zeilen.get(id));
    w.ablage.aendern = async (id, f) => (w.ablage.zeilen.set(id, { ...w.ablage.zeilen.get(id), ...f }), w.ablage.zeilen.get(id));
    const kern = vorgaenge({ ablage: w.ablage, geraet: w.anschluss("freigabe"), geraete: { freigabe_inhaber: w.anschluss("freigabe_inhaber") }, name: "Probe", ...WEICHE, beiNein: { freigabe_inhaber: "klaeren" }, klaerenAn });
    await kern.anlegen({ titel: "Krone 36", text: "passt nicht", von: "anna" });
    assert.equal((await kern.aendern(1, { titel: "Krone 37" })).status, 200, "im Entwurf geht es");
    await kern.einreichen(1);
    w.stand.set("1", "genehmigt");
    w.ausgang.set("1", "labor");
    await kern.auflisten();
    w.stand.set("2", "abgelehnt");
    await kern.auflisten();
    assert.equal(w.ablage.zeilen.get(1).status, "in arbeit");
    assert.equal((await kern.aendern(1, { titel: "eine andere Krone" })).status, geht ? 200 : 409);
    assert.equal((await kern.aendern(1, { titel: "Krone 37", text: "passt nicht" })).status, 200, "dasselbe noch einmal ist keine Änderung");
  }
});

test("K38: entscheidet ein nicht genanntes Konto und gibt der Plan den KI-Anbieter nicht frei, geht der Fall mit allen Angaben zurück in Arbeit", async () => {
  const w = mitWeiche();
  w.ablage.zurueckInArbeit = async (id, f) => (w.ablage.zeilen.set(id, { ...w.ablage.zeilen.get(id), status: "in arbeit", lauf: null, flow: f.flow, hinweis: f.hinweis }), w.ablage.zeilen.get(id));
  const geraet = w.anschluss("freigabe");
  let gesperrt = false;
  const starten = geraet.flowStarten;
  geraet.flowStarten = async (...a) => (gesperrt ? { lauf: null, gesperrt: true, fehler: "Der Anbieter ist nicht freigegeben." } : starten(...a));
  const kern = vorgaenge({ ablage: w.ablage, geraet, name: "Probe", entscheider: { freigabe: { konten: ["nowak"] } }, namen: { freigabe: "Prüfung" } });
  await kern.anlegen({ titel: "Flur", text: "", von: "brandt" });
  await kern.einreichen(1);
  gesperrt = true;
  w.stand.set("1", "genehmigt"); // entschieden von brueckner, die der Plan nicht nennt
  const [v] = await kern.auflisten();
  assert.equal(v.status, "in arbeit");
  assert.match(v.hinweis, /zählt nicht.*Anbieter ist nicht freigegeben/);
  gesperrt = false;
  assert.equal((await kern.einreichen(1)).vorgang.status, "wartet", "danach lässt er sich neu einreichen");
});

/** Eine Klärung nach dem Nein der zweiten Stufe, deren Bedingung an einem Betrag hängt; `aus: true` heißt, das Gerät nimmt keinen Lauf an. */
function mitBetrag({ klaerenAn = {} } = {}) {
  const w = mitWeiche();
  const lage = { aus: false, zeit: new Date("2027-01-04T09:00:00Z"), betrag: 50000 };
  w.ablage.zurueckInArbeit = async (id, f) => (w.ablage.zeilen.set(id, { ...w.ablage.zeilen.get(id), status: "in arbeit", lauf: null, flow: f.flow, hinweis: f.hinweis }), w.ablage.zeilen.get(id));
  w.ablage.aendern = async (id, f) => (w.ablage.zeilen.set(id, { ...w.ablage.zeilen.get(id), ...f }), w.ablage.zeilen.get(id));
  w.ablage.entscheiderMerken = async (id, stufe, wer) => w.ablage.zeilen.set(id, { ...w.ablage.zeilen.get(id), entschieden_je: { ...(w.ablage.zeilen.get(id).entschieden_je ?? {}), [stufe]: wer } });
  const anschluss = (flow) => {
    const a = w.anschluss(flow);
    return { ...a, flowStarten: async (...x) => (lage.aus ? { lauf: null, fehler: "Das Gerät war nicht erreichbar." } : a.flowStarten(...x)) };
  };
  const kern = vorgaenge({
    ablage: w.ablage,
    geraet: anschluss("freigabe"),
    geraete: { freigabe_inhaber: anschluss("freigabe_inhaber") },
    name: "Probe",
    weiter: ({ nach }) => (nach === null ? "freigabe" : nach === "freigabe" && lage.betrag > 30000 ? "freigabe_inhaber" : null),
    davor: (flow) => (flow === "freigabe_inhaber" ? ["freigabe"] : null),
    beiNein: { freigabe_inhaber: "klaeren" },
    klaerenAn,
    jetzt: () => lage.zeit,
  });
  return { ...w, kern, lage };
}

test("K38: auch wenn der kleinere Betrag unter der Schwelle liegt, bleiben in der Klärung Titel und Text", async () => {
  const { kern, lage, stand, ablage } = mitBetrag();
  await kern.anlegen({ titel: "Flur", text: "nicht gewischt", von: "anna" });
  await kern.einreichen(1);
  stand.set("1", "genehmigt");
  await kern.auflisten();
  stand.set("2", "abgelehnt");
  await kern.auflisten();
  assert.equal(ablage.zeilen.get(1).status, "in arbeit");
  lage.betrag = 25000;
  assert.equal((await kern.aendern(1, { titel: "ein anderes Objekt" })).status, 409);
  assert.equal((await kern.einreichen(1)).vorgang.flow, "freigabe_inhaber", "wer Nein sagte, sieht den kleineren Betrag");
});

test("K38: ist das Gerät zwischen zwei Stufen kurz nicht erreichbar, fragt die App die nächste Stufe selbst noch einmal an, höchstens einmal in der Minute", async () => {
  const { kern, lage, stand, gestartet, ablage } = mitBetrag();
  await kern.anlegen({ titel: "Flur", text: "", von: "anna" });
  await kern.einreichen(1);
  lage.aus = true;
  stand.set("1", "genehmigt");
  assert.equal((await kern.auflisten())[0].status, "ohne lauf");
  lage.aus = false;
  assert.equal((await kern.auflisten())[0].status, "ohne lauf", "in derselben Minute nicht");
  lage.zeit = new Date(lage.zeit.getTime() + 61_000);
  const [v] = await kern.auflisten();
  assert.equal(v.status, "wartet");
  assert.equal(v.flow, "freigabe_inhaber");
  assert.deepEqual(gestartet, ["freigabe", "freigabe_inhaber"], "die erste Stufe wird nicht noch einmal gefragt");
  // Ein Nachtrag, der die Stufe fällig macht, und das Gerät ist weg: ebenso.
  ablage.zeilen.set(1, { ...ablage.zeilen.get(1), status: "genehmigt", flow: "freigabe", lauf: "1", bemerkung: "Satz" });
  lage.aus = true;
  assert.match((await kern.nachgetragen(1)).hinweis, /kam nicht zustande/);
  lage.aus = false;
  lage.zeit = new Date(lage.zeit.getTime() + 61_000);
  assert.equal((await kern.auflisten())[0].status, "wartet");
});

test("K38: ist das Gerät beim Nein kurz weg, fragt die App die klärende Stufe selbst noch einmal an", async () => {
  const { kern, lage, stand, gestartet } = mitBetrag({ klaerenAn: { freigabe_inhaber: "freigabe" } });
  await kern.anlegen({ titel: "Krone", text: "", von: "anna" });
  await kern.einreichen(1);
  stand.set("1", "genehmigt");
  await kern.auflisten();
  lage.aus = true;
  stand.set("2", "abgelehnt");
  let [v] = await kern.auflisten();
  assert.equal(v.status, "in arbeit");
  assert.match(v.hinweis, /ließ sich zur Klärung noch nicht anfragen\. Die App fragt von selbst noch einmal an\./);
  lage.aus = false;
  assert.equal((await kern.auflisten())[0].status, "in arbeit", "in derselben Minute nicht");
  lage.zeit = new Date(lage.zeit.getTime() + 61_000);
  [[v]] = await Promise.all([kern.auflisten(), kern.auflisten(), kern.auflisten()]);
  assert.equal(v.status, "wartet");
  assert.equal(v.flow, "freigabe");
  assert.match(v.hinweis, /hat abgelehnt.*liegt zur Klärung wieder bei/);
  assert.doesNotMatch(v.hinweis, /zurück in Arbeit|von selbst/);
  assert.deepEqual(gestartet, ["freigabe", "freigabe_inhaber", "freigabe"], "genau einmal");
});

test("K38: kommt beim neuen Einreichen nach der Klärung kein Lauf zustande, geht der Fall danach wieder denselben Weg", async () => {
  for (const klaerenAn of [{}, { freigabe_inhaber: "weiter" }]) {
    const { kern, lage, stand, ablage } = mitBetrag({ klaerenAn });
    await kern.anlegen({ titel: "Flur", text: "", von: "anna" });
    await kern.einreichen(1);
    stand.set("1", "genehmigt");
    await kern.auflisten();
    stand.set("2", "abgelehnt");
    await kern.auflisten();
    const davor = ablage.zeilen.get(1).flow;
    lage.aus = true;
    assert.equal((await kern.einreichen(1)).status, 409);
    assert.equal(ablage.zeilen.get(1).status, "in arbeit");
    assert.equal(ablage.zeilen.get(1).flow, davor);
    assert.equal((await kern.aendern(1, { titel: "ein anderes Objekt" })).status, 409);
    lage.aus = false;
    assert.equal((await kern.einreichen(1)).vorgang.flow, "freigabe_inhaber");
  }
});

test("K38: in der Klärung bleiben Anhänge und Angaben, auch in einer App, in der keine Stufe immer kommt", async () => {
  const { stufenBezug } = await import("../kern/bezug.mjs");
  const weiter = 'async function weiter({ nach, angaben }) { if (nach === null && angaben.preis > 5) return "freigabe_a"; if (nach === "freigabe_a" && angaben.preis > 9) return "freigabe_b"; return null; }';
  const felder = [{ name: "preis", typ: "betrag" }, { name: "kunde", bezeichnung: "Kunde", typ: "text" }];
  const bezug = stufenBezug({ weiter, felder });
  assert.deepEqual([bezug.davor("freigabe_a"), bezug.davor("freigabe_b"), bezug.davor("freigabe")], [[null], ["freigabe_a"], null]);
  const zeile = { vorgang: 1, stufe: "entwurf", positionen: [], angaben: { preis: 10, kunde: "Schule Nord" } };
  const ablage = { eines: async () => zeile, schreiben: async (d) => d, zaehlen: async () => new Map(), anhang: async () => ({ id: 1 }), entfernen: async () => true };
  const kern = datensatz({ ablage, stufen: STUFEN, auswahl: AUSWAHL, formular: { titel: "Neu", felder, angabenLesen: (a) => ({ angaben: { ...a } }), vollstaendig: () => true }, bezug, ersterFlow: null, eilig: {} });
  const klaerung = (flow) => ({ id: 1, status: "in arbeit", flow, entschieden_je: { freigabe_a: "nowak" } });
  assert.equal((await kern.speichern(klaerung("freigabe_b"), { angaben: { kunde: "Schule Süd" } })).status, 409);
  assert.equal((await kern.entfernen(klaerung("freigabe_b"), 1)).status, 409);
  assert.equal((await kern.speichern(klaerung("freigabe_a"), { angaben: { kunde: "Schule Süd" } })).status, 200, "nach dem Nein der ersten Stufe ändert sich der Fall");
  assert.equal((await kern.entfernen(klaerung("freigabe_a"), 1)).status, 200);
});

test("K38: öffnen mehrere die Liste im selben Augenblick, startet die nächste Stufe einmal, und der Vorgang gilt nicht ohne sie als genehmigt", async () => {
  const { kern, stand, gestartet, ablage } = mitBetrag();
  // Eine Ablage wie die echte: jede Antwort ist ein eigener Stand und kommt etwas später.
  const spaeter = () => new Promise((f) => setTimeout(f, 2));
  for (const n of ["wartende", "alle", "eines", "fortschreiben", "weiterLaufen"]) {
    const davor = ablage[n];
    ablage[n] = async (...a) => (await spaeter(), structuredClone(await davor(...a)));
  }
  await kern.anlegen({ titel: "Flur", text: "", von: "anna" });
  // Zweimal geklickt ist einmal eingereicht.
  const zweimal = await Promise.all([kern.einreichen(1), kern.einreichen(1)]);
  assert.deepEqual(zweimal.map((a) => a.status).sort(), [200, 409]);
  stand.set("1", "genehmigt");
  await Promise.all([1, 2, 3, 4, 5].map(() => kern.auflisten()));
  const [v] = await kern.auflisten();
  assert.equal(v.status, "wartet");
  assert.equal(v.flow, "freigabe_inhaber");
  assert.deepEqual(gestartet, ["freigabe", "freigabe_inhaber"]);
});

import { nachDemNein } from "../kern/nachdemnein.mjs";
import { sprichtVonGeld } from "../kern/bezug.mjs";

/** Prüfung, dann über 300 Euro die Zustimmung; ihr Nein klärt, und „Kleinere Gutschrift“ ist der Wert danach. */
function mitKleinerer({ bezeichnung = "Kleinere Gutschrift", beiNein = { freigabe_zustimmung: "klaeren" }, klaerung = {} } = {}) {
  const felder = [
    { name: "gutschrift", bezeichnung: "Gutschriftbetrag", typ: "betrag" },
    { name: "schaden", bezeichnung: "Schaden", typ: "betrag" },
    { name: "kleinere", bezeichnung, typ: "betrag", nachNein: true },
  ];
  const weiterText = 'async function weiter({ nach, angaben }) { const b = angaben.kleinere ?? angaben.gutschrift; if (nach === "freigabe" && b > 30000) return "freigabe_zustimmung"; return null; }';
  const bezug = stufenBezug({ weiter: weiterText, beiNein, felder });
  return { felder, bezug, regel: nachDemNein({ felder, bezug, beiNein, klaerung, ersterFlow: "freigabe", namen: { freigabe_zustimmung: "Zustimmung" } }) };
}

test("K38: nach dem Nein liegt „Kleinere Gutschrift“ unter dem abgelehnten Betrag, beim zweiten Nein unter dem letzten", async () => {
  const { felder, bezug, regel } = mitKleinerer();
  let zeile = { vorgang: 1, stufe: "entwurf", positionen: [], angaben: { gutschrift: 45000, schaden: 90000 } };
  const ablage = { eines: async () => zeile, schreiben: async (d) => (zeile = d), zaehlen: async () => new Map() };
  const kern = datensatz({ ablage, stufen: STUFEN, auswahl: AUSWAHL, formular: { titel: "Neu", felder, angabenLesen: (a) => ({ angaben: { ...a } }), vollstaendig: () => true }, bezug, nachNein: regel, ersterFlow: "freigabe", eilig: {} });
  const klaerung = { id: 1, status: "in arbeit", flow: "freigabe_zustimmung", entschieden_je: { freigabe: "nowak" } };
  const setze = async (wert) => (await kern.speichern(klaerung, { angaben: { kleinere: wert } })).status;
  zeile = { ...zeile, nein: regel.merken("freigabe_zustimmung", zeile.angaben) };
  assert.equal(await setze(50000), 409);
  assert.equal(await setze(45000), 409, "gleich ist nicht kleiner");
  assert.equal(await setze(35000), 200);
  assert.equal(await setze(40000), 200, "vertippt: bis zum neuen Einreichen zählt der abgelehnte Betrag");
  zeile = { ...zeile, nein: regel.merken("freigabe_zustimmung", zeile.angaben) };
  assert.equal(await setze(42000), 409, "beim zweiten Nein zählt der Wert davor");
  assert.equal(await setze(20000), 200);
  // Ohne gemerktes Nein (die Frist lief ab) gilt der Betrag der Bedingung, und ein zweiter Voranschlag darf höher sein.
  assert.equal(regel.grenze("kleinere", { angaben: { gutschrift: 45000 } }), 45000);
  assert.equal(mitKleinerer({ bezeichnung: "Zweiter Kostenvoranschlag" }).regel.grenze("kleinere", { nein: { werte: { gutschrift: 45000 } } }), null);
});

test("K38: nach dem Nein geht derselbe Fall nicht ohne neuen Wert noch einmal an die Stufe, die Nein sagte", () => {
  const { regel } = mitKleinerer();
  const v = { id: 1, status: "in arbeit", flow: "freigabe_zustimmung" };
  const nein = regel.merken("freigabe_zustimmung", { gutschrift: 45000, kunde: "Schule" });
  assert.deepEqual(nein, { flow: "freigabe_zustimmung", werte: { gutschrift: 45000 } });
  assert.match(regel.fehlt(v, { angaben: { gutschrift: 45000 }, nein }), /„Zustimmung“ hat Nein gesagt\. Erst „Kleinere Gutschrift“/);
  assert.equal(regel.fehlt(v, { angaben: { gutschrift: 45000, kleinere: 35000 }, nein }), null);
  const zweites = regel.merken("freigabe_zustimmung", { gutschrift: 45000, kleinere: 35000 });
  assert.ok(regel.fehlt(v, { angaben: { gutschrift: 45000, kleinere: 35000 }, nein: zweites }), "der alte Wert ist kein neuer");
  assert.equal(regel.fehlt(v, { angaben: { gutschrift: 45000 } }), null, "ohne Nein (Frist, kein Lauf) fehlt nichts");
  assert.equal(regel.fehlt({ ...v, flow: null }, { angaben: {}, nein }), null, "ein Entwurf ist keine Klärung");
  // Das Nein der ersten Stufe gehört nicht zum Wert nach dem Nein der späteren.
  assert.equal(mitKleinerer({ beiNein: { freigabe: "klaeren", freigabe_zustimmung: "klaeren" } }).regel.merken("freigabe", { gutschrift: 1 }), null);
  assert.equal(mitKleinerer({ klaerung: { freigabe: "freigabe_klaerung" } }).regel.fehlt({ ...v, flow: "freigabe_klaerung" }, { angaben: {}, nein }), null);
});

test("K38: was beim Nein galt, liegt neben den Angaben und geht nie als Angabe hinaus", async () => {
  const { datensatzAblage } = await import("../ablage/datensaetze.mjs");
  let angaben = JSON.stringify({ gutschrift: 45000 });
  const db = {
    eine: async () => ({ vorgang: 1, stufe: "freigabe", positionen: "[]", angaben }),
    abfrage: async () => [{ vorgang: 1, stufe: "freigabe", positionen: "[]", angaben }],
    ausfuehren: async (_, werte) => ((angaben = werte[8]), 1),
  };
  const ablage = datensatzAblage(db);
  await ablage.neinMerken(1, { flow: "freigabe_zustimmung", werte: { gutschrift: 45000 } });
  const da = await ablage.eines(1);
  assert.deepEqual(da.angaben, { gutschrift: 45000 });
  assert.deepEqual(da.nein, { flow: "freigabe_zustimmung", werte: { gutschrift: 45000 } });
  await ablage.schreiben({ ...da, angaben: { gutschrift: 45000, kleinere: 30000 } });
  assert.equal((await ablage.alle())[0].nein.flow, "freigabe_zustimmung", "ein späteres Speichern behält es");
});

test("K38: von Geld spricht ein Betrag oder ein Wort dafür, nicht eine Zimmernummer", () => {
  for (const ja of ["zu teuer", "Materialkosten 380", "wir übernehmen 750 Euro", "viel zu viel", "1.200 angemessen", "die Hälfte reicht", "Reparatur ca. 2500", "Anteil 1.200 angeboten", "Wir übernehmen 60 %", "mit 600 einverstanden", "KVA liegt bei"]) assert.ok(sprichtVonGeld(ja), ja);
  for (const nein of ["Nur die Dichtung wechseln, Wasser vorher abstellen", "Mieter ist ab 14:30 Uhr da", "Zimmer 214 nachreinigen", "Abformung hat Blasen", "Krone ist zu hoch, bitte okklusal nacharbeiten", "Praxis braucht die Krone bis Dienstag, Patient 4711", "Auftrag 24-1187 steht auf Tor 104", "Lieferung 18000 Stück", "Termin 12.01.2027, Telefon 0171 2345678", "gegen Rechnung neu"]) assert.ok(!sprichtVonGeld(nein), nein);
});

test("K38: „Gutschrift gebucht: nein“ ist nicht gebucht, und es lässt sich auf „ja“ setzen; einen Anhang legt nur dazu, wer laut Plan darf", async () => {
  const { ablage } = gespielt();
  const stufen = { ablauf: [{ id: "entwurf", name: "Entwurf" }, { id: "freigabe", name: "Prüfung", freigabe: true }, { id: "entschieden", name: "Entschieden" }, { id: "erledigt", name: "Erledigt", erstWenn: ["gebucht"] }], aus: [{ id: "abgelehnt", name: "Abgelehnt", abgelehnt: true }] };
  const formular = { titel: "Neu", felder: [{ name: "gebucht", bezeichnung: "Gutschrift gebucht", typ: "janein" }], anhaenge: [{ name: "kostenvoranschlag", bezeichnung: "Kostenvoranschlag" }], angabenLesen: (a) => ({ angaben: { ...a } }), vollstaendig: () => true };
  await ablage.schreiben({ vorgang: 1, stufe: "entschieden", positionen: [], angaben: {} });
  const kern = datensatz({ ablage, stufen, auswahl: AUSWAHL, formular, eingeschraenkt: { kostenvoranschlag: {} } });
  const v = { id: 1, status: "genehmigt" };
  assert.equal((await kern.speichern(v, { angaben: { gebucht: "nein" } })).status, 200);
  assert.equal((await kern.verschieben(v, { stufe: "erledigt" }, "lenz", async () => ({}))).status, 409);
  assert.equal((await kern.speichern(v, { angaben: { gebucht: "ja" } })).status, 200);
  assert.equal((await kern.verschieben(v, { stufe: "erledigt" }, "lenz", async () => ({}))).status, 200);
  assert.equal((await kern.speichern(v, { angaben: { gebucht: "nein" } })).status, 409, "was gebucht ist, bleibt");
  const datei = { name: "scan.pdf", typ: "application/pdf", inhalt: Buffer.from("x"), art: "kostenvoranschlag" };
  assert.equal((await kern.anhaengen(v, datei, "sabi", { sieht: () => false, aendert: () => false })).status, 403);
  assert.deepEqual((await kern.anhaengen(v, datei, "yilmaz")).anhang.nur_fuer, ["Kostenvoranschlag"], "auch nach der Entscheidung nur für, wer ihn laut Plan sieht");
});

import { zahlLesen } from "../kern/formular.mjs";

test("K38: „3.200“ sind dreitausendzweihundert Euro, „3.20“ und „3,20“ drei zwanzig, und eine Zahl bleibt, was sie ist", () => {
  const faelle = { "3.200": 3200, "1.800 €": 1800, "1.800,-": 1800, "1.234.567": 1234567, "1.234,56": 1234.56, "3,20": 3.2, "3.20": 3.2, "1234.5": 1234.5, 1500: 1500, "-1.500": -1500, "EUR 1.500": 1500, "1.500 Euro": 1500 };
  for (const [roh, soll] of Object.entries(faelle)) assert.equal(zahlLesen(roh), soll, roh);
  assert.equal(zahlLesen(3.125), 3.125);
  assert.equal(zahlLesen("abc"), null);
  assert.equal(wertLesen({ name: "kv", typ: "betrag" }, "3.200").wert, 320000);
});

test("K38: ein zu niedriger Betrag lässt sich nach der Entscheidung nach oben berichtigen, solange keine spätere Stufe über ihn entschied", async () => {
  const { felder, bezug, regel } = mitKleinerer();
  let zeile = { vorgang: 1, stufe: "entschieden", positionen: [], angaben: { gutschrift: 30000, schaden: 90000 } };
  const ablage = { eines: async () => zeile, schreiben: async (d) => (zeile = d), zaehlen: async () => new Map() };
  const gefragt = [];
  const kern = datensatz({ ablage, stufen: STUFEN, auswahl: AUSWAHL, formular: { titel: "Neu", felder, angabenLesen: (a) => ({ angaben: { ...a } }), vollstaendig: () => true }, bezug, nachNein: regel, nachgetragen: async (v) => (gefragt.push(zeile.angaben), v), ersterFlow: "freigabe", eilig: {} });
  const setze = async (v, angaben) => (await kern.speichern(v, { angaben })).status;
  const nachPruefung = { id: 1, status: "genehmigt", flow: "freigabe", entschieden_je: { freigabe: "nowak" } };
  assert.ok((await kern.holen(nachPruefung)).darf.nachtragen.includes("gutschrift"), "die Oberfläche bietet es an");
  assert.equal(await setze(nachPruefung, { gutschrift: 20000 }), 409, "nach unten nicht");
  assert.equal(await setze(nachPruefung, { schaden: 95000 }), 409, "was an keiner Stufe hängt, bleibt");
  assert.equal(await setze(nachPruefung, { gutschrift: 300000 }), 200);
  assert.deepEqual(gefragt.at(-1), { gutschrift: 300000, schaden: 90000 }, "danach fragt die App, ob eine Stufe kommt");
  // Hat die spätere Stufe zugestimmt, gilt der Betrag, den sie sah.
  const nachZustimmung = { ...nachPruefung, flow: "freigabe_zustimmung" };
  assert.ok(!(await kern.holen(nachZustimmung)).darf.nachtragen.includes("gutschrift"));
  assert.equal(await setze(nachZustimmung, { gutschrift: 400000 }), 409);
  // Nach einem Nein ist es der Wert danach, und er bleibt unter dem abgelehnten.
  zeile = { ...zeile, angaben: { gutschrift: 45000, kleinere: 10000 }, nein: { flow: "freigabe_zustimmung", werte: { gutschrift: 45000 } } };
  assert.equal(await setze(nachPruefung, { gutschrift: 50000 }), 409);
  assert.equal(await setze(nachPruefung, { kleinere: 45000 }), 409);
  assert.equal(await setze(nachPruefung, { kleinere: 40000 }), 200);
});

test("K38: ein abgelehnter Fall kommt nach „Erledigt“, wenn eingetragen ist, was zur Ablehnung gehört; anderes verlangt die App dort nicht", async () => {
  const { ablage } = gespielt();
  const stufen = { ablauf: [{ id: "entwurf", name: "Entwurf" }, { id: "freigabe", name: "Prüfung", freigabe: true }, { id: "entschieden", name: "Entschieden" }, { id: "erledigt", name: "Erledigt", erstWenn: ["brief", "repariert"] }], aus: [{ id: "abgelehnt", name: "Abgelehnt", abgelehnt: true }] };
  const felder = [{ name: "brief", bezeichnung: "Brief raus", typ: "datum", nachher: true, nurWeg: "Ablehnung" }, { name: "repariert", bezeichnung: "Reparatur gemacht", typ: "janein", nachher: true, nurWeg: "Garantie oder Kulanz" }];
  const ausgaenge = { freigabe: { ablehnung: { wort: "Ablehnung", nein: true }, kulanz: { wort: "Kulanz" }, garantie: { wort: "Garantie" } } };
  const kern = datensatz({ ablage, stufen, auswahl: AUSWAHL, formular: { titel: "Neu", felder, angabenLesen: (a) => ({ angaben: { ...a } }), vollstaendig: () => true }, ausgaenge });
  await ablage.schreiben({ vorgang: 1, stufe: "abgelehnt", positionen: [], angaben: {} });
  const v = { id: 1, status: "abgelehnt", flow: "freigabe", ausgaenge: { freigabe: "ablehnung" } };
  const ziehe = async (x) => (await kern.verschieben(x, { stufe: "erledigt" }, "lenz", async () => ({}))).status;
  assert.deepEqual((await kern.holen(v)).darf.nachtragen, ["brief"]);
  assert.equal(await ziehe(v), 409);
  assert.equal((await kern.speichern(v, { angaben: { repariert: "ja" } })).status, 409);
  assert.equal((await kern.speichern(v, { angaben: { brief: "2027-01-02" } })).status, 200);
  assert.equal(await ziehe(v), 200);
  // Auf „Kulanz“ gilt das Feld mit zwei Wegen, der Brief nicht.
  await ablage.schreiben({ vorgang: 2, stufe: "entschieden", positionen: [], angaben: {} });
  const k = { id: 2, status: "genehmigt", flow: "freigabe", ausgaenge: { freigabe: "kulanz" } };
  assert.equal(await ziehe(k), 409);
  assert.equal((await kern.speichern(k, { angaben: { repariert: "ja" } })).status, 200);
  assert.equal(await ziehe(k), 200);
});

test("K38: klärt eine frühere Stufe selbst, trägt sie dort den Wert nach dem Nein ein; aus der Klärung geht es nicht in den Entwurf", async () => {
  const { felder, bezug, regel } = mitKleinerer({ klaerung: { freigabe: "freigabe_klaerung" } });
  let zeile = { vorgang: 1, stufe: "in_klaerung", grund: "Nein", positionen: [], angaben: { gutschrift: 45000 }, nein: { flow: "freigabe_zustimmung", werte: { gutschrift: 45000 } } };
  const ablage = { eines: async () => zeile, schreiben: async (d) => (zeile = d), zaehlen: async () => new Map() };
  const stufen = { ablauf: STUFEN.ablauf, aus: [...STUFEN.aus.filter((s) => s.abgelehnt), { id: "in_klaerung", name: "In Klärung", klaerung: true }] };
  const kern = datensatz({ ablage, stufen, auswahl: AUSWAHL, formular: { titel: "Neu", felder, angabenLesen: (a) => ({ angaben: { ...a } }), vollstaendig: () => true }, bezug, nachNein: regel, wartetAuf: [], klaerungsFlows: ["freigabe_klaerung"], ersterFlow: "freigabe", eilig: {} });
  const klaert = { id: 1, status: "wartet", flow: "freigabe_klaerung" };
  assert.deepEqual((await kern.holen(klaert)).darf.nachtragen, ["kleinere"]);
  assert.equal((await kern.speichern(klaert, { angaben: { kleinere: 50000 } })).status, 409);
  assert.equal((await kern.speichern(klaert, { angaben: { kleinere: 25000 } })).status, 200);
  assert.equal((await kern.speichern({ ...klaert, flow: "freigabe" }, { angaben: { kleinere: 20000 } })).status, 409, "sonst nicht, solange entschieden wird");
  const inKlaerung = { id: 1, status: "in arbeit", flow: "freigabe_zustimmung", hinweis: "Nein" };
  const freigabe = stufen.ablauf.find((s) => s.freigabe).id;
  assert.deepEqual((await kern.holen(inKlaerung)).darf.nach.filter((id) => stufen.ablauf.some((s) => s.id === id)), [freigabe]);
});

test("K38: ein Foto liest jeder mit dem Vorgang, ein Angebot oder ein PDF von dem, der die Kosten sieht, nur wer sie sieht", async () => {
  const { ablage } = gespielt();
  const felder = [{ name: "kosten", bezeichnung: "Reparaturkosten", typ: "betrag" }];
  const kern = datensatz({ ablage, stufen: STUFEN, auswahl: AUSWAHL, formular: { titel: "Neu", felder, anhaenge: [{ name: "fotos", bezeichnung: "Fotos" }], angabenLesen: (a) => ({ angaben: a }), vollstaendig: () => true }, eingeschraenkt: { kosten: {} }, bezug: { bedingungsFelder: [], felderDerStufe: () => ["kosten"], felderDesTextes: () => [] } });
  const haenge = async (name, typ, sieht, art = null) => (await kern.anhaengen({ id: 1, status: "wartet", flow: "freigabe" }, { name, typ, inhalt: Buffer.from("x"), art }, "yilmaz", { sieht: () => sieht })).anhang.nur_fuer;
  assert.deepEqual(await haenge("getriebe.png", "image/png", true, "fotos"), []);
  assert.deepEqual(await haenge("krone.png", "image/png", true), []);
  assert.deepEqual(await haenge("scan.pdf", "application/pdf", true), ["Reparaturkosten"]);
  assert.deepEqual(await haenge("zettel.pdf", "application/pdf", false), []);
  for (const name of ["KV Meier.pdf", "Angebot_Meier.pdf", "Voranschlag Meier.png"]) assert.deepEqual(await haenge(name, "application/pdf", false), ["Reparaturkosten"], name);
});

// K52: die übrigen Funde aus den Fremdtests zu K38, je Fund ein fester Fall.
import { Readable } from "node:stream";
import { datensatzWege } from "../wege/datensaetze.mjs";
import { angabenQuelle } from "../kern/suche.mjs";
import { bisWann } from "../kern/frist.mjs";
import { nachEinemNein } from "../kern/vorgaenge.mjs";

/** Die Wege einer App, gerufen wie vom Gerät: `ruf("lenz", "PUT", "/datensaetze/1", { … })` gibt Status und Antwort. */
function gerufen({ kern, vorgang, sicht = {}, rollen = {}, entscheider = {}, ablehnen = null, zugeordnet = [] }) {
  const ablage = { alle: async () => [vorgang()], eines: async (id) => (id === vorgang().id ? vorgang() : null) };
  const wege = datensatzWege({
    kern,
    sicht: () => ablage,
    einreichen: async () => ({ status: 200, vorgang: { ...vorgang(), status: "wartet" } }),
    ablehnen,
    von: (anfrage) => anfrage.headers["x-wer"],
    felder: (anfrage) => feldSicht({ benutzer: anfrage.headers["x-wer"] }, { sicht, rollen, entscheider, zugeordnet: zugeordnet.includes(anfrage.headers["x-wer"]) }),
  });
  return async (wer, method, pfad, rumpf = null, kopf = {}) => {
    const anfrage = Object.assign(Readable.from(rumpf === null ? [] : [Buffer.from(JSON.stringify(rumpf))]), { method, headers: { "x-wer": wer, ...kopf } });
    let status = 0;
    let text = "";
    await wege(anfrage, { writeHead: (s) => (status = s), end: (t) => (text = t ?? "") }, pfad);
    return { status, ...JSON.parse(text || "{}") };
  };
}

const lese = (a) => ({ angaben: { ...a } });

test("K52: den zu niedrigen Schadenswert berichtigt, wer ihn sieht und eine Stufe entscheidet, nicht, wer ihn blind eintrug", async () => {
  const felder = [{ name: "schaden", bezeichnung: "Schadenswert", typ: "betrag" }];
  const weiterText = 'async function weiter({ nach, angaben }) { if (nach === "freigabe" && angaben.schaden > 50000) return "freigabe_gf"; return null; }';
  const { ablage } = gespielt();
  await ablage.schreiben({ vorgang: 1, stufe: "freigabe", positionen: [], angaben: { schaden: 8000 } });
  const kern = datensatz({ ablage, stufen: STUFEN, auswahl: AUSWAHL, formular: { titel: "Neu", felder, angabenLesen: lese, vollstaendig: () => true }, bezug: stufenBezug({ weiter: weiterText, felder }), ersterFlow: "freigabe", eilig: {} });
  const ruf = gerufen({ kern, vorgang: () => ({ id: 1, status: "wartet", flow: "freigabe", von: "dispo" }), sicht: { schaden: { sehen: ["pruefung"], aendern: ["disposition"] } }, rollen: { pruefung: { stufe: "freigabe" }, disposition: { konten: ["dispo"] } }, entscheider: { freigabe: { konten: ["lenz"] } } });
  assert.deepEqual((await ruf("lenz", "GET", "/datensaetze/1")).datensatz.darf.nachtragen, ["schaden"]);
  assert.deepEqual((await ruf("dispo", "GET", "/datensaetze/1")).datensatz.darf.nachtragen, []);
  assert.equal((await ruf("dispo", "PUT", "/datensaetze/1", { angaben: { schaden: 5000 } })).status, 403);
  assert.equal((await ruf("gast", "PUT", "/datensaetze/1", { angaben: { schaden: 80000 } })).status, 403);
  assert.equal((await ruf("lenz", "PUT", "/datensaetze/1", { angaben: { schaden: 5000 } })).status, 409, "nach unten hielte er eine Stufe fern");
  const gut = await ruf("lenz", "PUT", "/datensaetze/1", { angaben: { schaden: 80000 } });
  assert.equal(gut.status, 200, gut.fehler);
  assert.equal((await ablage.eines(1)).angaben.schaden, 80000);
});

test("K52: aus der Klärung nach einem Nein geht es nach „Abgelehnt“, nur mit Grund; der alte Ausgang gilt nicht weiter", async () => {
  const { ablage, stand, anschluss } = zweiStufen();
  const setze = (id, was) => (ablage.zeilen.set(id, { ...ablage.zeilen.get(id), ...was }), ablage.zeilen.get(id));
  ablage.zurueckInArbeit = async (id, { hinweis, flow = null }) => setze(id, { status: "in arbeit", lauf: null, flow, hinweis });
  ablage.entscheiderMerken = async (id, flow, wer) => setze(id, { entschieden_je: { ...ablage.zeilen.get(id).entschieden_je, [flow]: wer } });
  ablage.ausgangMerken = async (id, flow, ausgang) => setze(id, { ausgaenge: { ...ablage.zeilen.get(id).ausgaenge, [flow]: ausgang } });
  const gemeldet = [];
  const kern = vorgaenge({ ablage, geraet: anschluss("freigabe"), flow: "freigabe", name: "Probe", weiter: ({ nach }) => (nach === null ? "freigabe" : null), beiNein: { freigabe: "klaeren" }, ausgaenge: { pruefung: { gutschrift: { wort: "Gutschrift" }, ablehnung: { wort: "Zurückweisung", nein: true } } }, nachNeinFelder: () => ["Kleinere Gutschrift"], melden: async (e) => gemeldet.push(e.was) });
  await kern.anlegen({ titel: "Palette", text: "", von: "anna" });
  assert.equal((await kern.nachNeinAblehnen(1, { wer: "anna", grund: "will nicht" })).status, 409, "ein Entwurf ist keine Klärung");
  await kern.einreichen(1);
  stand.set("1", "abgelehnt");
  const [v] = await kern.auflisten();
  assert.match(v.hinweis, /^„freigabe“ hat abgelehnt.*„Kleinere Gutschrift“ eintragen und neu einreichen\. Dann geht er wieder an „freigabe“/);
  setze(1, { entschieden_je: { freigabe: "gf" }, ausgaenge: { pruefung: "gutschrift" } });
  assert.ok(nachEinemNein(ablage.zeilen.get(1)));
  assert.equal(nachEinemNein({ ...ablage.zeilen.get(1), entschieden_je: {} }), false, "eine abgelaufene Frist ist kein Nein");
  assert.equal((await kern.nachNeinAblehnen(1, { wer: "anna", grund: " " })).status, 400);
  const { status, vorgang } = await kern.nachNeinAblehnen(1, { wer: "anna", grund: "Kunde nimmt keine kleinere Gutschrift." });
  assert.equal(status, 200);
  assert.equal(vorgang.status, "abgelehnt");
  assert.equal(vorgang.begruendung, "Kunde nimmt keine kleinere Gutschrift.");
  assert.equal(ablage.zeilen.get(1).ausgaenge.pruefung, "ablehnung");
  assert.ok(gemeldet.includes("abgelehnt"));
});

test("K52: die zweite Anfrage nach einem Nein nennt den Wert, der jetzt zählt, und die erste nicht", async () => {
  const { ablage, stand, anschluss } = zweiStufen();
  const setze = (id, was) => (ablage.zeilen.set(id, { ...ablage.zeilen.get(id), ...was }), ablage.zeilen.get(id));
  ablage.zurueckInArbeit = async (id, { hinweis, flow = null }) => setze(id, { status: "in arbeit", lauf: null, flow, hinweis });
  ablage.entscheiderMerken = async (id, flow, wer) => setze(id, { entschieden_je: { ...ablage.zeilen.get(id).entschieden_je, [flow]: wer } });
  const geraet = anschluss("freigabe");
  const titel = [];
  const starten = geraet.flowStarten;
  geraet.flowStarten = async (args, mehr) => (titel.push(mehr?.titel ?? ""), starten(args, mehr));
  const kern = vorgaenge({ ablage, geraet, flow: "freigabe", name: "Probe", weiter: ({ nach }) => (nach === null ? "freigabe" : null), beiNein: { freigabe: "klaeren" }, nachNeinFelder: () => ["Anteil am Schaden"] });
  await kern.anlegen({ titel: "Palette", text: "", von: "anna" });
  await kern.einreichen(1);
  stand.set("1", "abgelehnt");
  await kern.auflisten();
  await kern.einreichen(1);
  assert.deepEqual(titel, ["Vorgang 1 von anna", "Vorgang 1 von anna, nach dem Nein: jetzt zählt „Anteil am Schaden“"]);
});

test("K52: am Board führt die Klärung nach „Abgelehnt“ für den, der sie führt oder eine Stufe entscheidet", async () => {
  const { ablage } = gespielt();
  const stufen = { ablauf: STUFEN.ablauf, aus: [STUFEN.aus[1], { id: "in_klaerung", name: "In Klärung", klaerung: true }] };
  const felder = [{ name: "kleinere", bezeichnung: "Kleinere Gutschrift", typ: "betrag", nachNein: true }];
  let v = { id: 1, status: "in arbeit", flow: "freigabe_gf", hinweis: "Nein", von: "anna", entschieden_je: { freigabe_gf: "chef" } };
  const sicht = { kleinere: { sehen: ["qualitaet", "leitung"], aendern: ["qualitaet"] } };
  const kern = datensatz({ ablage, stufen, auswahl: AUSWAHL, formular: { titel: "Neu", felder, angabenLesen: lese, vollstaendig: () => true }, eingeschraenkt: sicht, eilig: {}, klaerungAblehnbar: true });
  const ruf = gerufen({ kern, vorgang: () => v, sicht, rollen: { qualitaet: { konten: ["qs"] }, leitung: { stufe: "freigabe_gf" } }, entscheider: { freigabe_gf: { konten: ["chef"] } }, ablehnen: async (_, id, wer, grund) => ({ status: 200, vorgang: (v = { ...v, status: "abgelehnt", begruendung: grund }) }) });
  for (const [wer, darf] of [["qs", true], ["chef", true], ["anna", false]]) {
    assert.equal((await ruf(wer, "GET", "/datensaetze/1")).datensatz.darf.nach.includes("abgelehnt"), darf, wer);
  }
  assert.deepEqual((await ruf("anna", "GET", "/datensaetze/1")).datensatz.klaert, ["qualitaet"], "wer klärt, steht an der Karte");
  assert.equal((await ruf("anna", "POST", "/datensaetze/1/stufe", { stufe: "abgelehnt", grund: "x" })).status, 403);
  assert.equal((await ruf("qs", "POST", "/datensaetze/1/stufe", { stufe: "abgelehnt" })).status, 400);
  const weg = await ruf("qs", "POST", "/datensaetze/1/stufe", { stufe: "abgelehnt", grund: "Hersteller stimmt nicht zu" });
  assert.equal(weg.status, 200, weg.fehler);
  assert.equal(weg.datensatz.stufe, "abgelehnt");
  assert.equal(weg.datensatz.grund, "Hersteller stimmt nicht zu");
});

test("K52: ein Haken lässt sich zurücknehmen, bis der Fall in der Spalte steht, die ihn verlangt; setzen darf ihn, wer dorthin zieht", async () => {
  const { ablage } = gespielt();
  const stufen = { ablauf: [STUFEN.ablauf[0], STUFEN.ablauf[1], STUFEN.ablauf[2], { id: "erledigt", name: "Erledigt", erstWenn: ["gebucht"], ziehen: ["buchhaltung"] }], aus: STUFEN.aus };
  const felder = [{ name: "gebucht", bezeichnung: "Gutschrift gebucht", typ: "janein", nachher: true }];
  const kern = datensatz({ ablage, stufen, auswahl: AUSWAHL, formular: { titel: "Neu", felder, angabenLesen: lese, vollstaendig: () => true }, eilig: {} });
  await ablage.schreiben({ vorgang: 1, stufe: "freigegeben", positionen: [], angaben: {} });
  const ruf = gerufen({ kern, vorgang: () => ({ id: 1, status: "genehmigt", von: "anna" }), rollen: { buchhaltung: { konten: ["weber"] } } });
  const setze = async (wer, wert) => (await ruf(wer, "PUT", "/datensaetze/1", { angaben: { gebucht: wert } })).status;
  assert.deepEqual((await ruf("weber", "GET", "/datensaetze/1")).datensatz.offen, ["Gutschrift gebucht"]);
  assert.equal(await setze("anna", "ja"), 403);
  assert.deepEqual((await ruf("anna", "GET", "/datensaetze/1")).datensatz.darf.nachtragen, []);
  assert.equal(await setze("weber", "ja"), 200);
  assert.deepEqual((await ruf("weber", "GET", "/datensaetze/1")).datensatz.darf.zuruecknehmen, ["gebucht"]);
  assert.equal(await setze("weber", null), 200);
  assert.equal((await ablage.eines(1)).angaben.gebucht, undefined);
  assert.equal(await setze("weber", "ja"), 200);
  assert.equal((await ruf("weber", "POST", "/datensaetze/1/stufe", { stufe: "erledigt" })).status, 200);
  assert.equal(await setze("weber", null), 409, "in der Spalte bleibt er, erst zieht jemand den Fall zurück");
  assert.equal((await ruf("weber", "POST", "/datensaetze/1/stufe", { stufe: "freigegeben" })).status, 200);
  assert.equal(await setze("weber", null), 200);
});

test("K52: eine Zurückweisung ohne Brief nennt den Brief als offen und wird nach ihrer Frist überfällig", async () => {
  const { ablage } = gespielt();
  const stufen = { ablauf: [...STUFEN.ablauf.slice(0, 3), { id: "erledigt", name: "Erledigt", erstWenn: ["brief"] }], aus: [{ id: "abgelehnt", name: "Abgelehnt", abgelehnt: true, frist: { arbeitstage: 3 } }] };
  const felder = [{ name: "brief", bezeichnung: "Brief raus", typ: "datum", nachher: true, nurWeg: "Zurückweisung" }];
  let uhr = new Date("2027-01-04T09:00:00");
  const kern = datensatz({ ablage, stufen, auswahl: AUSWAHL, formular: { titel: "Neu", felder, angabenLesen: lese, vollstaendig: () => true }, ausgaenge: { freigabe: { nein: { wort: "Zurückweisung", nein: true } } }, eilig: {}, jetzt: () => uhr });
  const v = { id: 1, status: "abgelehnt", flow: "freigabe", ausgaenge: { freigabe: "nein" }, begruendung: "kein Mangel" };
  const [d] = await kern.auflisten([v]);
  assert.deepEqual(d.offen, ["Brief raus"]);
  assert.equal(d.frist_bis, bisWann({ arbeitstage: 3 }, uhr));
  uhr = new Date("2027-01-20T09:00:00");
  const [spaeter] = await kern.auflisten([v]);
  assert.equal(spaeter.frist_bis, d.frist_bis, "die Frist zählt ab dem Tag, an dem der Fall hineinkam");
  assert.ok(Date.parse(spaeter.frist_bis) < uhr.getTime());
  assert.equal((await kern.speichern(v, { angaben: { brief: "2027-01-20" } })).status, 200);
  assert.deepEqual((await kern.holen(v)).offen, []);
});

test("K52: „vor der Entscheidung“: ohne den Kostenvoranschlag geht es nach dem Ja nicht weiter, die Karte wartet in ihrer Spalte, und der Notfall bleibt fristgebunden", async () => {
  const { ablage, stand, gestartet, anschluss } = zweiStufen();
  let fehlt = ["Kostenvoranschlag (Anhang)"];
  const kern = vorgaenge({ ablage, geraet: anschluss("freigabe"), geraete: { freigabe_leitung: anschluss("freigabe_leitung") }, flow: "freigabe", name: "Probe", weiter: ({ nach }) => (nach === null ? "freigabe" : nach === "freigabe" ? "freigabe_leitung" : null), vorEntscheidung: async () => fehlt });
  await kern.anlegen({ titel: "Heizung", text: "", von: "anna" });
  await kern.einreichen(1);
  stand.set("1", "genehmigt");
  let [v] = await kern.auflisten();
  assert.equal(v.status, "angabe fehlt");
  assert.match(v.hinweis, /Vor der Freigabe fehlt noch Kostenvoranschlag/);
  assert.deepEqual(gestartet, ["freigabe"]);
  const board = jeStufe(STUFEN, { namen: { freigabe: "Bewertung", freigabe_leitung: "Leitung" }, erster: "freigabe", nachtrag: ["Kostenvoranschlag"] });
  assert.deepEqual(board.ablauf.map((s) => s.name), ["Entwurf", "Freigabe", "Wartet auf Kostenvoranschlag", "Leitung", "Freigegeben", "Erledigt"]);
  const daten = datensatz({ ablage: gespielt().ablage, stufen: board, auswahl: AUSWAHL, eilig: {} });
  const karte = await daten.holen({ ...v, frist_bis: "2027-01-04T10:00:00.000Z" });
  assert.equal(karte.stufe, "wartet_auf_angabe");
  assert.equal(karte.frist_bis, "2027-01-04T10:00:00.000Z");
  fehlt = [];
  v = await kern.nachgetragen(1);
  assert.equal(v.status, "wartet");
  assert.deepEqual(gestartet, ["freigabe", "freigabe_leitung"]);
  const f = formularAus({ titel: "Neu", felder: [{ name: "schaetzung", bezeichnung: "Schätzung", typ: "betrag", vorEntscheidung: true, nachher: true }], anhaenge: [{ name: "kv", bezeichnung: "Kostenvoranschlag", vorEntscheidung: true }] });
  assert.deepEqual(f.vorEntscheidungFehlt({ angaben: {} }, []), ["Schätzung", "Kostenvoranschlag (Anhang)"]);
  assert.deepEqual(f.vorEntscheidungFehlt({ angaben: { schaetzung: 100 } }, [{ name: "Kostenvoranschlag: a.pdf" }]), []);
});

test("K52: die Geldwort-Regel verbirgt keine Maße und Nummern, aber „2 300 sind viel“", () => {
  for (const nein of ["Das machen wir kostenlos", "Auf ein Hundertstel genau", "Spiel von 0,05 mm am Lager", "Saal 214 ist gesperrt", "Nach 70.000 Kilometern verschlissen"]) assert.ok(!sprichtVonGeld(nein), nein);
  for (const ja of ["2 300 sind viel", "2.300 sind zu viel", "ca. 450 Euro"]) assert.ok(sprichtVonGeld(ja), ja);
  const felder = [{ name: "kosten", bezeichnung: "Kosten", typ: "betrag" }];
  assert.deepEqual(erwaehnteFelder("kostenlos auf Garantie", { felder, sicht: { kosten: {} } }), []);
});

test("K52: eine Fehlermeldung nennt das Feld, wie es im Formular heißt, nie seinen internen Namen", async () => {
  const felder = [{ name: "geschaetzter_schaden", bezeichnung: "Geschätzter Schaden", typ: "betrag" }, { name: "gebuchte_gutschrift", bezeichnung: "Gebuchte Gutschrift", typ: "betrag", nachher: true }];
  const { ablage } = gespielt();
  await ablage.schreiben({ vorgang: 1, stufe: "freigabe", positionen: [], angaben: { geschaetzter_schaden: 8000 } });
  const kern = datensatz({ ablage, stufen: STUFEN, auswahl: AUSWAHL, formular: { titel: "Neu", felder, angabenLesen: lese, vollstaendig: () => true }, eilig: {} });
  const ruf = gerufen({ kern, vorgang: () => ({ id: 1, status: "genehmigt", von: "anna" }), sicht: { gebuchte_gutschrift: { sehen: ["buchhaltung"] } }, rollen: { buchhaltung: { konten: ["lenz"] } } });
  for (const [wer, angaben, status, name] of [["anna", { geschaetzter_schaden: 9000 }, 409, "Geschätzter Schaden"], ["anna", { gebuchte_gutschrift: 1 }, 403, "Gebuchte Gutschrift"]]) {
    const antwort = await ruf(wer, "PUT", "/datensaetze/1", { angaben });
    assert.equal(antwort.status, status, antwort.fehler);
    assert.ok(antwort.fehler.includes(name) && !/[a-z]+_[a-z]+/.test(antwort.fehler), antwort.fehler);
  }
});

test("K52: ein PDF ohne Beträge gibt frei, wer sie sieht; ein Angebot bleibt geschützt", async () => {
  const { ablage } = gespielt();
  const felder = [{ name: "kosten", bezeichnung: "Reparaturkosten", typ: "betrag" }];
  const kern = datensatz({ ablage, stufen: STUFEN, auswahl: AUSWAHL, formular: { titel: "Neu", felder, anhaenge: [{ name: "fotos", bezeichnung: "Fotos" }], angabenLesen: lese, vollstaendig: () => true }, eingeschraenkt: { kosten: {} } });
  const haenge = async (name) => (await kern.anhaengen({ id: 1, status: "in arbeit" }, { name, typ: "application/pdf", inhalt: Buffer.from("x"), fuerAlle: true }, "technik", { sieht: () => true })).anhang.nur_fuer;
  assert.deepEqual(await haenge("anleitung.pdf"), []);
  assert.deepEqual(await haenge("Angebot Meier.pdf"), ["Reparaturkosten"]);
});

test("K52: Positionen und Summe folgen der Sicht je Feld, und ohne Feld „positionen“ gibt es keine", async () => {
  const { ablage } = gespielt();
  await ablage.schreiben({ vorgang: 1, stufe: "entwurf", positionen: [{ text: "Ventil", menge: 1, preis_cent: 5000 }], angaben: {} });
  const mit = (felder) => datensatz({ ablage, stufen: STUFEN, auswahl: AUSWAHL, formular: { titel: "Neu", felder, angabenLesen: lese, vollstaendig: () => true }, eilig: {} });
  const ruf = gerufen({ kern: mit([{ name: "positionen", bezeichnung: "Positionen", typ: "positionen" }]), vorgang: () => ({ id: 1, status: "in arbeit", von: "anna" }), sicht: { positionen: { sehen: ["buero"] } }, rollen: { buero: { konten: ["weber"] } } });
  assert.equal((await ruf("weber", "GET", "/datensaetze/1")).datensatz.summe_cent, 5000);
  const ohne = (await ruf("anna", "GET", "/datensaetze")).datensaetze[0];
  assert.deepEqual([ohne.positionen, ohne.summe_cent], [[], 0]);
  assert.equal((await ruf("anna", "PUT", "/datensaetze/1", { positionen: [] })).status, 403);
  const fremd = await mit([{ name: "ort", bezeichnung: "Ort", typ: "text" }]).speichern({ id: 1, status: "in arbeit" }, { positionen: [{ text: "x", menge: 1, preis_cent: 1 }] });
  assert.equal(fremd.status, 400);
});

test("K52: „die Zugeordneten“ ist, wer die Akte über seine Zuordnung sieht", () => {
  const opt = { sicht: { termin: { sehen: ["objektleitung"] } }, rollen: { objektleitung: { zugeordnet: true } } };
  assert.equal(feldSicht({ benutzer: "meier" }, { ...opt, zugeordnet: true }).aendert("termin"), true);
  assert.equal(feldSicht({ benutzer: "meier" }, opt).aendert("termin"), false);
});

test("K52: die Suche findet die Wohnung und die Patientennummer, aber nichts in einem Feld, das der Suchende nicht sieht", async () => {
  const felder = [{ name: "wohnung", bezeichnung: "Wohnung", typ: "text" }, { name: "diagnose", bezeichnung: "Diagnose", typ: "text" }, { name: "kosten", bezeichnung: "Kosten", typ: "betrag" }];
  const quelle = angabenQuelle({ vorgaenge: () => ({ alle: async () => [{ id: 1, titel: "Wasserschaden", status: "wartet" }, { id: 2, titel: "3. OG", status: "wartet" }] }), datensaetze: () => ({ alle: async () => [{ vorgang: 1, angaben: { wohnung: "3. OG links", diagnose: "Karies", kosten: 4711 } }, { vorgang: 2, angaben: { wohnung: "3. OG links" } }] }), felder, sichtVon: (wer) => ({ sieht: (f) => f !== "diagnose" || wer === "arzt" }) });
  const titel = async () => [{ titel: "3. OG", unterzeile: "", art: "Vorgang", pfad: "/?nr=2" }];
  const { data } = await suchen({ quellen: [titel, quelle], wer: "anna", q: "3. og" });
  assert.deepEqual(data.map((t) => t.pfad), ["/?nr=2", "/?nr=1"], "derselbe Fall steht einmal da");
  assert.match(data[1].unterzeile, /^Wohnung: 3\. OG links · Vorgang 1/);
  assert.equal((await suchen({ quellen: [quelle], wer: "anna", q: "karies" })).data.length, 0);
  assert.equal((await suchen({ quellen: [quelle], wer: "arzt", q: "karies" })).data.length, 1);
  assert.equal((await suchen({ quellen: [quelle], wer: "arzt", q: "4711" })).data.length, 0);
});
