/**
 * Das Backend von {{name}}: der Einstieg.
 *
 * Hier steht HTTP und sonst nichts. Was passiert, steht im Kern; wo es liegt,
 * in der Ablage; wie das Gerät erreicht wird, in `arasul.mjs`. Diese Datei
 * setzt die drei zusammen und übersetzt zwischen Anfrage und Aufruf.
 *
 *   `server.mjs`            Wege, Kopfzeilen, Statuscodes
 *   `kern/vorgaenge.mjs`    was mit einem Vorgang passiert
 *   `kern/abschluss.mjs`    was passiert, wenn das Gerät das Ergebnis eines Flows übergibt
 *   `kern/feldlisten.mjs`   die Listen für Felder einer Freigabe, etwa die Konten (`GET /feldlisten`)
 *   `kern/suche.mjs`        was die Suche des Geräts findet (`GET /suche`)
 *   `kern/stufen.mjs`       die Stufen der Fach-App: Ablauf und Stufen daneben
 *   `kern/weiter.mjs`       was nach dem Ja einer Stufe kommt: eine weitere Stufe oder nichts
 *   `kern/formular.json`    die Felder des Formulars „Neu“, aus dem Plan (`kern/formular.mjs` prüft sie)
 *   `kern/sicht.mjs`        wer welches Feld sieht und ändert, aus dem Plan
 *   `kern/auswahl.mjs`      die Liste, aus der man beim Anlegen wählt
 *   `kern/datensatz.mjs`    Stufe, Auswahl, Zuständig, Fälligkeit, Positionen, Notizen, Anhänge
 *   `wege/datensaetze.mjs`  die Wege dazu (`/stufen`, `/auswahl`, `/datensaetze/…`)
 *   `ablage/vorgaenge.mjs`  wo er liegt. Die eine Naht zur Datenbank
 *   `ablage/abschluesse.mjs` wo das übergebene Ergebnis eines Laufs liegt
 *   `ablage/datensaetze.mjs` wo die Datensätze, Notizen und Anhänge liegen
 *   `ablage/db.mjs`         die Datenbank und ihre Migrationen
 *   `arasul.mjs`            die Naht zum Gerät
 *
 * Mit dem eingebauten `http`-Modul und einer einzigen Abhängigkeit, `pg`, für
 * die Datenbank, die das Gerät der App gibt. Ohne Gerät läuft sie auf dem
 * eingebauten SQLite und braucht gar kein Paket.
 *
 * **Wo die Daten liegen, sagt die Vereinbarung.** Nennt sie unter
 * `umgebung.datenbank` einen Namen, liegt in diesem Umgebungswert die Adresse
 * der Datenbank dieser App und dieses Standes, und nur sie überlebt das
 * nächste Einspielen. Nennt sie einen und der Wert ist leer, startet die App
 * nicht: sie schriebe sonst still in eine Datei, die das nächste Einspielen
 * löscht. Nennt sie keinen, ist kein Gerät da, und `/lage` sagt, dass nichts
 * davon bleibt.
 *
 * Es sieht seine Pfade **ohne** das Präfix der Plattform: was vor dem
 * Container hängt, schneidet sie ab. Deshalb weiß diese Datei nicht, unter
 * welchem Namen die App läuft, und muss es auch nicht.
 *
 * **`GET /agent` sagt, was diese App Agenten anbietet.** Die Antwort ist ihr Manifest, das Feld
 * `agent` samt Kennung, Name und Version, und sonst nichts. Das CLI in der Wurzel eines Hauses
 * ruft nur auf, was dort steht. Die Route liest, sie ist kein Weg, etwas zu ändern.
 *
 * **`GET /suche` beantwortet die Suche in der Kopfleiste des Geräts.** `?q=<text>&limit=<n>`, die
 * Antwort `{ data: [{ titel, unterzeile, art, pfad }] }`, höchstens zehn Treffer, unter zwei Zeichen
 * keine. Gesucht wird in derselben Sicht wie in der Liste: wer einen Vorgang nicht sieht, findet ihn
 * auch nicht. Die Route steht im Feld `agent` der `app.json`, daran erkennt das Gerät, dass diese
 * App etwas zu finden hat. Wie sie aussieht und warum, steht in `kern/suche.mjs`.
 *
 * **`api/me` beantwortet diese App nicht.** Wer angemeldet ist, sagt die
 * Plattform selbst, unter genau diesem Weg vor dem Container, damit auch eine
 * App ohne Backend ihren Benutzer anzeigen kann. Was hier ankommt, sind die
 * Kopfzeilen, die sie davor gesetzt hat, und aus ihnen wird `von`. Ihre Namen
 * stehen in der Vereinbarung, gelesen werden sie in `arasul.mjs`.
 */

import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { oeffnen } from "./ablage/db.mjs";
import { abschlussAblage } from "./ablage/abschluesse.mjs";
import { datensatzAblage } from "./ablage/datensaetze.mjs";
import { vorgangsAblage } from "./ablage/vorgaenge.mjs";
import { abschluss as abschlussKern } from "./kern/abschluss.mjs";
import { AUSWAHL } from "./kern/auswahl.mjs";
import { datensatz as datensatzKern } from "./kern/datensatz.mjs";
import { blatt } from "./kern/blatt.mjs";
import { FELDLISTEN } from "./kern/feldlisten.mjs";
import { STUFEN, jeStufe } from "./kern/stufen.mjs";
import { angabenQuelle, suchen, vorgangsQuelle } from "./kern/suche.mjs";
import { vorgaenge as kern, vorgangsMerker } from "./kern/vorgaenge.mjs";
import { istEilig } from "./kern/eilfall.mjs";
import { AUSGAENGE, BEI_NEIN, EILIG, ENTSCHEIDER, ERSTER_FLOW, FRIST, KLAEREN_AN, KLAERUNG, NAMEN, WARTET_AUF, weiter } from "./kern/weiter.mjs";
import { FORMULAR } from "./kern/formular.mjs";
import { SICHT, alleAktenKonten, feldSicht } from "./kern/sicht.mjs";
import { erwaehnteFelder, stufenBezug } from "./kern/bezug.mjs";
import { nachDemNein } from "./kern/nachdemnein.mjs";
import { datensatzWege } from "./wege/datensaetze.mjs";
import { geraet as anschluss, vereinbarungLesen } from "./arasul.mjs";

const HIER = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8080);
const NAME = process.env.ARASUL_APP_NAME || "{{name}}";
const FLOW = "freigabe";
// Die Route, die der Kopf des Flows als `abschluss.route` nennt. Das Gerät ruft sie nach der letzten
// Stufe; erst ihre 2xx-Antwort macht den Lauf fertig. Sie steht hier als ganze Zeichenkette, damit
// `--check` sie im Quelltext findet.
const ABSCHLUSS = "/abschluss/freigabe";
// Ohne Gerät: wo die SQLite-Datei liegt. Ohne Angabe neben dem Quelltext, und
// das ist im Container die schreibbare Schicht: sie überlebt einen Neustart
// und nicht das nächste Einspielen.
const DATEN = process.env.APP_DATEN || join(HIER, "daten");

// Wer mitschreibt, was mit einem Vorgang geschieht: niemand, bis das Muster Verlauf sich hier
// einträgt (`mitschreiber.push`). Kern und Abschluss melden jedes Ereignis an `melden`.
const mitschreiber = [];
const melden = async (ereignis) => {
  for (const schreiben of mitschreiber) await schreiben(ereignis);
};

const vereinbarung = vereinbarungLesen();
const geraet = anschluss(vereinbarung, process.env, { name: NAME, flow: FLOW });
// Jeder weitere Flow dieser App, Name zu Anschluss: eine Stufe, die nur manchmal kommt, ist ein
// eigener Flow (flows/), und ob er kommt, sagt `weiter` in kern/weiter.mjs. Je Flow eine Zeile:
//   freigabe_beirat: anschluss(vereinbarung, process.env, { name: NAME, flow: "freigabe_beirat" }),
const geraete = {
};

const datenbankName = vereinbarung.umgebung?.datenbank || null;
const adresse = datenbankName ? process.env[datenbankName] || "" : null;
if (datenbankName && !adresse) {
  process.stderr.write(
    `${NAME} startet nicht: die Vereinbarung nennt ${datenbankName}, und das Gerät hat den Wert nicht in den Container gelegt. ` +
      "Ohne ihn schriebe die App in eine Datei, die das nächste Einspielen löscht.\n"
  );
  process.exit(1);
}
const { db, angewandt, stand } = await oeffnen({ adresse, datei: join(DATEN, "{{id}}.db") });
// Wo die Suche sucht (`GET /suche`): je Quelle eine Ablage in der Sicht dessen, der sucht, so eng wie
// seine Liste. Die Vorlage sieht alle Vorgänge, also findet jeder alle. Ein Muster mit eigener Liste
// hängt seine Quelle an (`suchquellen.push`); eines, das die Liste enger zieht, ersetzt diese Zeile.
const suchquellen = [vorgangsQuelle(() => vorgangsAblage(db))];
// Wer welches Feld sieht (kern/sicht.mjs, aus dem Plan); Muster 7 sagt dazu, wer seine Akte über die Zuordnung sieht.
const sichtVon = (wer) => feldSicht(wer, { entscheider: ENTSCHEIDER });
// Dazu die Angaben aus dem Formular: „3. OG links“, „Notfall“, eine Patientennummer. Nur Felder, die der Suchende sieht.
suchquellen.push(angabenQuelle({
  vorgaenge: () => vorgangsAblage(db),
  datensaetze: () => datensatzAblage(db),
  felder: FORMULAR.felder,
  sichtVon: (wer) => sichtVon(wer),
}));
// Das Board: die Stände aus dem Plan (kern/stufen.mjs), und je Stufe, die nach der ersten entscheidet, eine Spalte gleich
// hinter der Freigabe. Ein Zwilling (eilig, nach der Klärung) steht in der Spalte seines Flows.
const ZWILLINGE = Object.fromEntries([
  ...Object.entries(EILIG ?? {}).map(([flow, e]) => [e.flow, flow]),
  ...Object.entries(KLAERUNG ?? {}).map(([flow, zwilling]) => [zwilling, flow]),
]);
// Worauf eine Entscheidung wartet, wenn es beim Einreichen noch fehlen darf: dafür gibt es die Spalte „Wartet auf …“.
const aufEntscheidung = new Set(Object.values(WARTET_AUF ?? {}).flat());
const NACHTRAG = [...FORMULAR.felder.filter((f) => !f.nachNein && (f.vorEntscheidung || (aufEntscheidung.has(f.name) && !f.pflicht))), ...(FORMULAR.anhaenge ?? []).filter((a) => a.vorEntscheidung)].map((f) => f.bezeichnung || f.name);
const BOARD = jeStufe(STUFEN, { namen: NAMEN, erster: ERSTER_FLOW, zwillinge: ZWILLINGE, nachtrag: NACHTRAG });
// Die Begründung zu einem Ausgang (Kontrakt 17) steht danach am Vorgang, als Notiz dessen, der entschieden hat: dort liest
// sie, wer in der nächsten Stufe entscheidet (Fremdtest 11 nach K35: „Worauf es sich stützt: die Begründung von Frau Brückner“).
// Ebenso die Begründung eines Neins, an jeder Stufe: wer klärt oder nachverhandelt, liest sie unter „Notizen“ (Fremdtests
// 11, 12 und 14 nach K36: das Nein der späteren Stufe stand nur als Grund an der Karte und war nach dem Nachtrag weg).
// Je Stufe die eingeschränkten Felder, auf die sie sich bezieht (kern/bezug.mjs, K37): eine Begründung aus ihr sieht nur,
// wer diese Felder sieht. Ebenso das Ja mit Begründung, denn auch „genehmigt, 450 Euro angemessen“ nennt den Betrag.
const BEZUG = stufenBezug({ weiter, wartetAuf: WARTET_AUF, beiNein: BEI_NEIN, felder: FORMULAR.felder, sicht: SICHT, eilig: EILIG, klaerung: KLAERUNG });
// Was nach einem Nein zur Klärung gilt: „kleiner“ heißt kleiner, und neu eingereicht wird mit einem neuen Wert.
const NACH_NEIN = nachDemNein({ felder: FORMULAR.felder, bezug: BEZUG, beiNein: BEI_NEIN, klaerung: KLAERUNG, eilig: EILIG, ersterFlow: ERSTER_FLOW, ausgaenge: AUSGAENGE, namen: NAMEN });
mitschreiber.push(async ({ vorgang, was, angaben }) => {
  if (was !== "abgelehnt" || angaben?.es_gilt !== "klaeren" || !vorgang?.id) return;
  const da = await datensatzAblage(db).eines(vorgang.id);
  const nein = da && NACH_NEIN.merken(angaben.flow ?? vorgang.flow, da.angaben);
  if (nein) await datensatzAblage(db).neinMerken(vorgang.id, nein);
});
const bezeichnungVon = (name) => [...FORMULAR.felder, ...(FORMULAR.anhaenge ?? [])].find((f) => f.name === name)?.bezeichnung ?? name;
mitschreiber.push(async ({ vorgang, was, wer, angaben }) => {
  if (!["ausgang", "abgelehnt", "genehmigt"].includes(was) || !angaben?.begruendung || !vorgang?.id) return;
  const wort = was === "ausgang" ? `„${angaben.wort ?? angaben.ausgang}“` : was === "genehmigt" ? "Ja" : "Nein";
  const text = `${angaben.name ? `${angaben.name}: ` : ""}${wort}. Begründung: ${angaben.begruendung}`.slice(0, 2000);
  // An einer Weiche, deren Ausgang der letzte Schritt ist, kommen „ausgang“ und „genehmigt“ mit derselben Begründung: sie steht
  // einmal da, als Ausgang (Fremdtests 11 bis 14 nach K37, Runde 3: die zweite hieß „Ja“, und ein Ja gibt es an der Weiche nicht).
  if (was === "genehmigt") {
    const letzte = (await datensatzAblage(db).notizen(vorgang.id)).at(-1);
    if (letzte && letzte.von === (wer || "unbekannt") && String(letzte.text ?? "").endsWith(`Begründung: ${angaben.begruendung}`.slice(0, 2000)) && /^(.*: )?„/.test(String(letzte.text ?? ""))) return;
  }
  const gespeichert = (await datensatzAblage(db).eines(vorgang.id))?.angaben ?? {};
  // Nur, was der Mensch schrieb: der Name des Ausgangs („Gutschrift“) verbirgt keine Begründung (Fremdtests 11, 14 und 15 nach K38).
  const nur_fuer = [...new Set([...BEZUG.felderDesTextes(angaben.flow ?? vorgang.flow, angaben.begruendung), ...erwaehnteFelder(angaben.begruendung, { felder: FORMULAR.felder, sicht: SICHT, angaben: gespeichert })])];
  await datensatzAblage(db).notieren({ vorgang: vorgang.id, von: wer || "unbekannt", text, nur_fuer });
});
// Was nach dem Ja einer Stufe kommt (kern/weiter.mjs), mit den Angaben aus dem Formular „Neu“, und
// ob jedes Pflichtfeld des Formulars einen Wert hat, bevor ein Vorgang in die Freigabe geht.
const angabenVon = async (vorgang) => (await datensatzAblage(db).eines(vorgang.id))?.angaben ?? {};
/** Die eingeschränkten Felder, auf die sich die Begründung einer Stufe bezieht: die der Stufe und die, die ihr Text nennt (K37). */
const geheimeFelder = async (flow, text = "", vorgang = null) =>
  [...new Set([...BEZUG.felderDesTextes(flow, text), ...(text && vorgang ? erwaehnteFelder(text, { felder: FORMULAR.felder, sicht: SICHT, angaben: await angabenVon(vorgang) }) : [])])].map(bezeichnungVon);
/** Welche Stufen mit diesen Angaben noch kämen, an jeder Stelle und jedem Ausgang: woran `speichern` eine Änderung misst, die eine Stufe fernhielte. */
const stufenBei = async (vorgang, angaben) => {
  const stellen = [null, ERSTER_FLOW, ...Object.keys(geraete), ...Object.keys(AUSGAENGE ?? {})];
  const aus = [];
  for (const nach of new Set(stellen.filter((x) => x !== undefined))) {
    for (const ausgang of [null, ...Object.keys(AUSGAENGE?.[nach] ?? {})]) {
      const stufe = await weiter({ vorgang, nach, ausgang, angaben });
      if (stufe) aus.push(`${nach ?? ""}:${ausgang ?? ""}>${stufe}`);
    }
  }
  return aus;
};
const weiterNachJa = async ({ vorgang, nach, ausgang = null }) => weiter({ vorgang, nach, ausgang, angaben: await angabenVon(vorgang) });
// Ein eiliger Fall („bei Notfall sofort“, EILIG in kern/weiter.mjs): welches Feld darüber entscheidet, sagt das Formular (kern/eilfall.mjs).
const eilFall = async (vorgang, wort) => istEilig(wort, { felder: FORMULAR.felder, angaben: await angabenVon(vorgang) });
const pflichtfelderDa = async (vorgang) => {
  const da = (await datensatzAblage(db).eines(vorgang.id)) ?? {};
  return NACH_NEIN.fehlt(vorgang, da) ?? FORMULAR.vollstaendig(da, await datensatzAblage(db).anhaenge(vorgang.id));
};
// Welche Werte noch fehlen, bevor `weiter` an dieser Stelle entscheiden kann (WARTET_AUF in kern/weiter.mjs), mit ihrer Bezeichnung.
const wartetAufAngaben = async (vorgang, nach) => {
  const angaben = await angabenVon(vorgang);
  const leer = (wert) => wert === undefined || wert === null || wert === "";
  // An einer Weiche zählt auch, was nur an ihrem gewählten Ausgang fehlt („freigabe:handwerker“).
  const stelle = nach ?? "einreichen";
  const ausgang = nach ? vorgang?.ausgaenge?.[nach] : null;
  return [...new Set([...(WARTET_AUF[stelle] ?? []), ...(ausgang ? WARTET_AUF[`${stelle}:${ausgang}`] ?? [] : [])])].filter((name) => leer(angaben[name])).map((name) => FORMULAR.felder.find((f) => f.name === name)?.bezeichnung ?? name);
};
const vorEntscheidungFehlt = (vorgang) => datensatzFall.vorEntscheidungFehlt(vorgang);
const nachNeinFelder = (vorgang) => datensatzFall.nachNeinFelder(vorgang);
// Ein Merker für jeden Kern dieser App, auch wenn ein Muster ihn je Anfrage baut.
const merker = vorgangsMerker();
const vorgangsKern = kern({
  merker,
  ablage: vorgangsAblage(db),
  geraet,
  name: NAME,
  flow: FLOW,
  geraete,
  weiter: weiterNachJa,
  beiNein: BEI_NEIN,
  vollstaendig: pflichtfelderDa,
  wartetAuf: wartetAufAngaben,
  // Was der Plan vor der Entscheidung verlangt, und was nach einem Nein einzutragen ist, in Worten (kern/datensatz.mjs).
  vorEntscheidung: vorEntscheidungFehlt,
  nachNeinFelder,
  namen: NAMEN,
  // Kontrakt 16: die Ausgänge der Weichen, wer je Stufe entscheidet, und der Zwilling für eilige Fälle.
  ausgaenge: AUSGAENGE,
  entscheider: ENTSCHEIDER,
  eilig: EILIG,
  frist: FRIST,
  klaerenAn: KLAEREN_AN,
  klaerung: KLAERUNG,
  davor: BEZUG.davor,
  eilFall,
  // Die Begründung einer Stufe mit eingeschränkter Sicht steht nur in der gefilterten Notiz, nicht am Vorgang (K37).
  geheim: geheimeFelder,
  // Wer einreicht, entscheidet nie selbst: das setzt das Gerät durch, ohne Regel der App (der
  // Kontrakt sagt es unter `freigaben`). `regel` zieht den Kreis nur enger, mit `entscheider`;
  // eine Fach-App nennt dort die Zuständigen eines Vorgangs (Muster 7).
  regel: () => null,
  melden,
});
// Das Geheimnis legt das Gerät beim Einspielen in den Container, je App und Stand, unter dem Namen aus
// der Vereinbarung; dort steht auch die Form der Kennung. Fehlt eines davon, nimmt die Route nichts an,
// und das sagt sie.
// Die Fach-App: Stufen, Auswahl, Positionen, Fälligkeit, Notizen und Anhänge je Vorgang. In die
// Freigabe ziehen heißt einreichen, über den Kern der Vorgänge. `sicht` gibt die Vorgänge, die der
// Fragende sieht; die Vorlage sieht alle, ein Muster mit eigener Sicht setzt sie hier ein.
const datensatzFall = datensatzKern({ ablage: datensatzAblage(db), stufen: BOARD, auswahl: AUSWAHL, formular: FORMULAR, melden, nachgetragen: (vorgang) => vorgangsKern.nachgetragen(vorgang.id), klaerungsFlows: Object.values(KLAERUNG ?? {}), wartetAuf: Object.values(WARTET_AUF ?? {}).flat(), ausgaenge: AUSGAENGE, bezug: BEZUG, eingeschraenkt: SICHT, stufenBei, nachNein: NACH_NEIN, klaerungAblehnbar: true });
const datensaetze = datensatzWege({
  kern: datensatzFall,
  sicht: () => vorgangsAblage(db),
  einreichen: (anfrage, id, wer) => vorgangsKern.einreichen(id, { wer }),
  // Aus der Klärung nach einem Nein nach „Abgelehnt“, mit Grund.
  ablehnen: (anfrage, id, wer, grund) => vorgangsKern.klaerungAblehnen(id, { wer, grund }),
  von: (anfrage) => geraet.angemeldet(anfrage.headers).benutzer,
  // Wer welches Feld sieht und ändert (kern/sicht.mjs, aus dem Plan): wer es ist, sagen die Kopfzeilen des Geräts.
  felder: (anfrage) => sichtVon(geraet.angemeldet(anfrage.headers)),
  // Bevor jemand an einem wartenden Vorgang etwas ändert, der Stand vom Gerät (Fremdtest 11 nach K37, Runde 3).
  aktuell: (id) => vorgangsKern.aktuell(id),
});
const abschlussToken = vereinbarung.umgebung?.abschluss_token || null;
const abschlussAnnahme = abschlussKern({
  ablage: abschlussAblage(db),
  geheimnis: (abschlussToken && process.env[abschlussToken]) || "",
  kennung: vereinbarung.abschluss?.kennung || null,
  melden,
});

/**
 * Was die App über sich sagt: das Feld `agent` ihres Manifests, mit Kennung, Name und Version.
 *
 * Es gibt keine zweite Liste. Im Container liegt `app.json` neben diesem Einstieg, der Bau legt
 * sie dorthin; beim Entwickeln liegt sie einen Ordner darüber. Findet sich keine, sagt die App
 * das, statt eine leere Liste zu behaupten: ein Agent, der "nichts anzubieten" liest, sucht
 * nicht weiter.
 */
function beschreibungLesen() {
  for (const datei of [join(HIER, "app.json"), join(HIER, "..", "app.json")]) {
    try {
      const manifest = JSON.parse(readFileSync(datei, "utf8"));
      return { id: manifest.id, name: manifest.name, version: manifest.version, agent: manifest.agent ?? [] };
    } catch {
      // die nächste Stelle
    }
  }
  return null;
}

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

const server = createServer(async (anfrage, antwort) => {
  const pfad = new URL(anfrage.url, "http://app").pathname;

  // Der Gesundheitscheck. Er steht als `backend.gesundheit` im Manifest, und
  // Docker fragt ihn; er darf nichts voraussetzen.
  if (pfad === "/gesund") return json(antwort, 200, { status: "ok" });

  if (pfad === "/agent" && anfrage.method === "GET") {
    const beschreibung = beschreibungLesen();
    return beschreibung
      ? json(antwort, 200, beschreibung)
      : json(antwort, 503, { fehler: "Neben dem Backend liegt keine app.json: die App kann nicht sagen, was sie anbietet." });
  }

  if (pfad === "/lage") {
    const fehlt = geraet.warumKeinRahmen();
    return json(antwort, 200, {
      app: NAME,
      // Ob die Plattform da ist, behauptet diese App nicht: sie sagt, ob das
      // Gerät ihr eine Schnittstelle und einen Schlüssel gegeben hat, und
      // wenn nicht, woran es liegt.
      arasul: !fehlt,
      hinweis: fehlt,
      geraet: geraet.geraetename(),
      // Und ob bleibt, was sie ablegt. Nur die Datenbank des Geräts bleibt.
      ablage: { art: db.art, dauerhaft: db.dauerhaft },
      // Womit das Gerät gerade rechnet: selbst, über einen Anbieter oder gar nicht. `null`, wenn es das nicht sagt.
      ki: await geraet.betriebsart(),
    });
  }

  // Die Listen, aus denen ein Feld einer Freigabe seine Werte nimmt, siehe `kern/feldlisten.mjs`.
  if (pfad === "/feldlisten" && anfrage.method === "GET") return json(antwort, 200, { listen: FELDLISTEN });

  // Das Gerät übergibt das Ergebnis eines Laufs. Was geprüft wird und warum, steht in `kern/abschluss.mjs`.
  if (pfad === ABSCHLUSS && anfrage.method === "POST") {
    const { status, antwort: inhalt } = await abschlussAnnahme.annehmen({ kopf: anfrage.headers, rumpf: await rumpfLesen(anfrage) });
    return json(antwort, status, inhalt);
  }

  // Die Suche der Kopfleiste des Geräts, siehe `kern/suche.mjs`. Vor den Wegen der Muster, und in
  // jeder Quelle die Sicht dessen, der fragt.
  if (pfad === "/suche" && anfrage.method === "GET") {
    const frage = new URL(anfrage.url, "http://app").searchParams;
    return json(antwort, 200, await suchen({ quellen: suchquellen, wer: geraet.angemeldet(anfrage.headers), q: frage.get("q"), limit: frage.get("limit") }));
  }

  // Stufen, Auswahl und Datensätze der Fach-App, siehe `wege/datensaetze.mjs`.
  if (await datensaetze(anfrage, antwort, pfad)) return;

  if (pfad === "/vorgaenge" && anfrage.method === "GET") {
    return json(antwort, 200, { vorgaenge: await vorgangsKern.auflisten() });
  }

  if (pfad === "/vorgaenge" && anfrage.method === "POST") {
    const rumpf = await rumpfLesen(anfrage);
    if (!rumpf) return json(antwort, 400, { fehler: "Der Vorgang war nicht lesbar." });
    const titel = String(rumpf.titel || "").trim().slice(0, 200);
    if (!titel) return json(antwort, 400, { fehler: "Ohne Titel gibt es keinen Vorgang." });
    const angelegt = await vorgangsKern.anlegen({
      titel,
      text: String(rumpf.text || "").trim().slice(0, 2000),
      von: geraet.angemeldet(anfrage.headers).benutzer,
    });
    // `entwurf: true` (das Formular „Neu“): der Vorgang bleibt im Entwurf, Positionen und Anhänge
    // kommen dazu, und eingereicht wird er, wenn jemand ihn in die Freigabe zieht. Ohne (ein Agent,
    // ein Aufruf von außen) ist er mit dem Titel vollständig und wird gleich eingereicht.
    if (rumpf.entwurf === true) return json(antwort, 201, { vorgang: angelegt });
    const { vorgang } = await vorgangsKern.einreichen(angelegt.id, { wer: angelegt.von });
    return json(antwort, 201, { vorgang });
  }

  // Das Original zu einem Vorgang, das die Freigabe links zeigt (Flow `freigabe`,
  // Schritt `lesen`). Der Pfad endet auf `.png`: die Freigabe erkennt Bild und PDF am Ende des Pfades, und das Bildmodell liest
  // kein SVG. Die Vorlage zeichnet es aus dem Text des Vorgangs, siehe `kern/blatt.mjs`; eine App mit echten Dokumenten liefert hier deren Bytes.
  const original = /^\/vorgaenge\/(\d+)\/original\.png$/.exec(pfad);
  if (original && anfrage.method === "GET") {
    const vorgang = await vorgangsKern.holen(Number(original[1]));
    if (!vorgang) return json(antwort, 404, { fehler: `Vorgang ${original[1]} gibt es nicht.` });
    antwort.writeHead(200, { "content-type": "image/png", "cache-control": "no-store" });
    return antwort.end(blatt(vorgang));
  }

  json(antwort, 404, { fehler: `${NAME} kennt ${pfad} nicht.` });
});

server.listen(PORT, "0.0.0.0", () => {
  // Die Nummer aus dem Server und nicht die aus der Umgebung: mit PORT=0 sucht
  // das Betriebssystem eine freie, und dann ist die Zeile hier die einzige
  // Stelle, an der sie überhaupt steht.
  process.stdout.write(`${NAME} hört auf ${server.address().port}\n`);
  process.stdout.write(
    (angewandt.length
      ? `Ablage auf Stand ${stand}, angewandt: ${angewandt.join(", ")}.`
      : `Ablage auf Stand ${stand}, nichts anzuwenden.`) +
      (db.dauerhaft
        ? ` Sie liegt in der Datenbank des Geräts aus ${datenbankName}.\n`
        : " Sie liegt in einer Datei neben dem Backend (am Gerät im Container) und überlebt dort das nächste Einspielen nicht.\n")
  );
  // Beim Start einmal sagen, woran diese App hängt. Wer im Protokoll des
  // Containers nachsieht, soll die Antwort dort finden und nicht raten.
  const fehlt = geraet.warumKeinRahmen();
  process.stdout.write(fehlt ? `${NAME} startet keinen Flow: ${fehlt}\n` : `${geraet.herkunft()}\n`);
});

// Docker schickt SIGTERM. Ohne diese Zeilen wartet es zehn Sekunden und
// schießt dann, bei jedem Einspielen aufs Neue.
for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () =>
    server.close(async () => {
      await db.schliessen();
      process.exit(0);
    })
  );
}
