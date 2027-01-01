/**
 * Die Suche dieser App: was die Kopfleiste des Geräts findet, wenn jemand dort tippt.
 *
 * Das Gerät fragt jede App, die die Route `suche` in ihrem Feld `agent` nennt, mit
 * `GET suche?q=<text>&limit=<n>`, im Namen dessen, der sucht. Die Antwort ist immer dieselbe Form:
 *
 *   { "data": [ { "titel": "…", "unterzeile": "…", "art": "Vorgang", "pfad": "/?nr=17" } ] }
 *
 *   `titel`       was in der Leiste fett dasteht
 *   `unterzeile`  ein Satz darunter: Stand, wer, wann
 *   `art`         was für ein Datensatz es ist, in Worten der App ("Vorgang", "Dokument")
 *   `pfad`        wo er sich öffnet, unter der Adresse der App: beginnt mit `/`, und das Gerät
 *                 setzt `/apps/<id>/` davor, im Teststand `/apps/<id>/test/`
 *
 * **Höchstens zehn Treffer**, auch wenn `limit` mehr verlangt; ohne `limit` zehn. **Unter zwei
 * Zeichen gibt es nichts**: ein leeres oder einbuchstabiges `q` ist keine Frage, und die Antwort
 * ist eine leere Liste, kein Fehler.
 *
 * **Niemand findet, was er nicht sehen darf.** Jede Quelle sucht in derselben Sicht wie die Liste,
 * aus der der Datensatz stammt. Eine Quelle bekommt dafür den, der sucht (`wer`, aus den
 * Kopfzeilen des Geräts), und baut ihre Ablage mit ihm, so wie der Weg der Liste es tut. Ein
 * Muster, das die Liste enger zieht (Mandanten), zieht hier dieselbe Ablage enger, an einer Zeile
 * in `server.mjs`.
 *
 * Eine Quelle ist eine Funktion `(wer, begriff, grenze) => Promise<Treffer[]>`. Die Vorlage hat
 * zwei, die Vorgänge (Titel und Text) und ihre Angaben aus dem Formular; ein Muster mit eigener Liste hängt seine an (`suchquellen.push`). Der Kern
 * hier kennt weder HTTP noch SQL.
 */

/** Mehr gibt keine App zurück, egal was `limit` sagt. */
export const HOECHSTENS = 10;

/** Kürzer ist keine Frage. */
export const MINDESTENS = 2;

/** Der Suchtext, bereinigt, oder `null`, wenn er zu kurz ist. */
export function suchbegriff(q) {
  const text = String(q ?? "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
  return [...text].length >= MINDESTENS ? text : null;
}

/** Wie viele Treffer: eine ganze Zahl von 1 bis zehn, ohne Angabe zehn. */
export function grenze(limit) {
  const zahl = Number.parseInt(String(limit ?? ""), 10);
  if (!Number.isFinite(zahl) || zahl < 1) return HOECHSTENS;
  return Math.min(zahl, HOECHSTENS);
}

/** Ein Datum als Tag, wie ein Mensch es liest. */
function tag(zeitpunkt) {
  const datum = new Date(zeitpunkt);
  return Number.isNaN(datum.getTime()) ? "" : datum.toLocaleDateString("de-DE", { timeZone: "Europe/Berlin" });
}

/** Ein Vorgang als Treffer: geöffnet wird er in der Liste, mit seiner Nummer in der Adresse. */
export function vorgangAlsTreffer(vorgang) {
  const teile = [`Vorgang ${vorgang.id}`, vorgang.status, vorgang.von ? `von ${vorgang.von}` : "", tag(vorgang.gestellt)];
  return {
    titel: String(vorgang.titel ?? ""),
    unterzeile: teile.filter(Boolean).join(" · "),
    art: "Vorgang",
    pfad: `/?nr=${vorgang.id}`,
  };
}

/** Eine Quelle über eine Ablage mit `suchen`: die Ablage kommt je Anfrage, in der Sicht dessen, der sucht. */
export function vorgangsQuelle(ablageFuer) {
  return async (wer, begriff, anzahl) => (await ablageFuer(wer).suchen(begriff, anzahl)).map(vorgangAlsTreffer);
}

/** Was in einem Feld als Text zu finden ist; ein Betrag nicht, seine Zahl sagt niemandem, welcher Fall es ist. */
function feldText(feld, wert) {
  if (wert === undefined || wert === null || ["betrag", "positionen", "janein"].includes(feld.typ)) return "";
  return Array.isArray(wert) ? wert.join(", ") : String(wert);
}

/**
 * Eine Quelle über die Angaben aus dem Formular: die Wohnung, die Patientennummer, „Notfall“ (Fremdtests 11 und 12 nach K38: die
 * Suche fand nur Titel und Text). `vorgaenge(wer)` gibt die Ablage der Liste in der Sicht des Suchenden, `sichtVon(wer)` seine
 * Sicht je Feld: in einem Feld, das er nicht sieht, findet er nichts, auch keinen Treffer ohne Text.
 */
export function angabenQuelle({ vorgaenge, datensaetze, felder = [], sichtVon }) {
  return async (wer, begriff, anzahl) => {
    const sicht = sichtVon(wer);
    const seine = felder.filter((f) => !["titel", "text"].includes(f.name) && sicht.sieht(f.name));
    if (!seine.length) return [];
    const je = new Map((await datensaetze().alle()).map((d) => [d.vorgang, d.angaben ?? {}]));
    const gesucht = begriff.toLowerCase();
    const aus = [];
    for (const vorgang of await vorgaenge(wer).alle()) {
      const feld = seine.find((f) => feldText(f, je.get(vorgang.id)?.[f.name]).toLowerCase().includes(gesucht));
      if (!feld) continue;
      const treffer = vorgangAlsTreffer(vorgang);
      aus.push({ ...treffer, unterzeile: `${feld.bezeichnung || feld.name}: ${feldText(feld, je.get(vorgang.id)[feld.name]).slice(0, 80)} · ${treffer.unterzeile}` });
      if (aus.length >= anzahl) break;
    }
    return aus;
  };
}

/**
 * Die Suche: alle Quellen, in ihrer Reihenfolge, bis die Grenze voll ist. Zurück kommt die Antwort,
 * wie die Route sie gibt.
 */
export async function suchen({ quellen, wer, q, limit }) {
  const begriff = suchbegriff(q);
  const anzahl = grenze(limit);
  if (!begriff) return { data: [] };
  const treffer = [];
  // Findet eine zweite Quelle denselben Datensatz noch einmal, steht er einmal da.
  const schon = new Set();
  for (const quelle of quellen) {
    if (treffer.length >= anzahl) break;
    for (const eintrag of await quelle(wer, begriff, anzahl)) {
      if (treffer.length >= anzahl) break;
      const pfad = String(eintrag.pfad ?? "/");
      const schluessel = `${eintrag.art ?? ""} ${pfad}`;
      if (schon.has(schluessel)) continue;
      schon.add(schluessel);
      treffer.push({
        titel: String(eintrag.titel ?? "").slice(0, 200),
        unterzeile: String(eintrag.unterzeile ?? "").slice(0, 200),
        art: String(eintrag.art ?? ""),
        pfad,
      });
    }
  }
  return { data: treffer };
}
