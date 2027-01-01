/**
 * Der Datensatz einer Fach-App: in welcher Stufe ein Vorgang steht, was zu ihm
 * gewählt ist, wer zuständig ist, bis wann, welche Positionen er hat, und was
 * Menschen dazu notiert und angehängt haben.
 *
 * Wie `kern/vorgaenge.mjs` kennt er nur Anschlüsse, die als Argument kommen:
 *
 *   `ablage`     die Datensätze, Notizen und Anhänge (`ablage/datensaetze.mjs`)
 *   `stufen`     Ablauf und Stufen daneben (`kern/stufen.mjs`)
 *   `auswahl`    die Liste, aus der man beim Anlegen wählt (`kern/auswahl.mjs`)
 *
 * **Die Stufe folgt dem Stand, wo der Stand entscheidet.** Ein Vorgang, der
 * wartet, steht in der Freigabe, egal was gespeichert ist; einer, den das
 * Gerät genehmigt hat, rückt aus der Freigabe eine Stufe weiter; einer, den es
 * abgelehnt hat, steht unter Abgelehnt, mit der Begründung als Grund (läuft
 * eine Frist ab, fragt die App die Stufe neu an, kern/vorgaenge.mjs). Das schreibt der Kern beim Auflisten fort, damit ein
 * späteres Ziehen vom richtigen Platz aus beginnt.
 *
 * **Ziehen ist eine Bitte, keine Behauptung.** `verschieben` prüft jede Stufe
 * gegen den Stand: in die Freigabe heißt einreichen, mit dem `einreichen`, das
 * der Weg mitgibt (der Kern der Vorgänge in der Sicht dessen, der zieht, samt
 * der Regel, wer entscheidet), und scheitert, wie Einreichen scheitert; hinter die Freigabe nur nach der Genehmigung des
 * Geräts; neben den Ablauf nur mit einem Grund und nur vor der Freigabe. Die
 * Oberfläche fragt dieselbe Regel vorher ab (`darf.nach`), damit eine
 * gesperrte Stufe beim Ziehen blass steht und nicht erst danach rot wird.
 *
 * **Was eingereicht ist, ändert niemand mehr**, wie in `kern/vorgaenge.mjs`:
 * Auswahl und Positionen nur in Arbeit; Zuständig und Fälligkeit jederzeit,
 * denn sie sagen, wer sich kümmert, nicht was entschieden wird. Ein Anhang
 * kommt nicht dazu, solange jemand entscheidet, und geht nur in Arbeit wieder.
 * Notizen gehen immer: sie sind, was Menschen einander sagen.
 */

import { darfAendern } from "./vorgaenge.mjs";
import { erwaehnteFelder, sprichtVonGeld } from "./bezug.mjs";
import { EILIG, ERSTER_FLOW } from "./weiter.mjs";
import { wegeAus } from "./formular.mjs";
import { eilName, istEilig } from "./eilfall.mjs";
import { bisWann } from "./frist.mjs";
import { nachEinemNein } from "./vorgaenge.mjs";

/** So groß darf ein Anhang sein. Ein Foto vom Handy passt, ein Film nicht. */
export const ANHANG_GRENZE_BYTES = 2_000_000;
/** Was als Anhang angenommen wird: Bilder, die jeder Browser zeigt, und PDF. */
const ANHANG_TYPEN = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"]);
const HOECHSTENS_POSITIONEN = 100;
const DATUM = /^\d{4}-\d{2}-\d{2}$/;

/** Die Summe der Positionen in Cent. Gerundet je Zeile, wie auf einer Rechnung. */
export function summeCent(positionen) {
  return (positionen ?? []).reduce((summe, zeile) => summe + Math.round(Number(zeile.menge) * Number(zeile.preis_cent)), 0);
}

/**
 * Positionen aus einer Anfrage, geprüft. Zurück kommt `{ positionen }` oder `{ fehler }` mit einem Satz,
 * der sagt, welche Zeile was falsch hat. Eine Zeile ohne Text und ohne Preis fällt still weg: das
 * Formular hält immer eine leere bereit.
 */
export function positionenLesen(roh) {
  if (roh === undefined || roh === null) return { positionen: [] };
  if (!Array.isArray(roh)) return { fehler: "Die Positionen kamen nicht als Liste." };
  const zeilen = roh.filter((z) => z && (String(z.text ?? "").trim() || Number(z.preis_cent)));
  if (zeilen.length > HOECHSTENS_POSITIONEN) return { fehler: `Mehr als ${HOECHSTENS_POSITIONEN} Positionen nimmt diese App nicht an.` };
  const positionen = [];
  for (const [i, z] of zeilen.entries()) {
    const text = String(z.text ?? "").trim().slice(0, 200);
    const menge = Number(z.menge);
    const preis = Number(z.preis_cent);
    if (!text) return { fehler: `Position ${i + 1} hat keine Leistung.` };
    if (!Number.isFinite(menge) || menge <= 0 || menge > 1_000_000) return { fehler: `Position ${i + 1}: die Menge muss größer als null sein.` };
    if (!Number.isInteger(preis) || Math.abs(preis) > 100_000_000_00) return { fehler: `Position ${i + 1}: der Preis ist keine Zahl in Cent.` };
    positionen.push({ text, menge, preis_cent: preis });
  }
  return { positionen };
}

/** Ohne Formular (eine App von vor 0.104.0): keine Angaben, und vollständig ist jeder Vorgang. */
const OHNE_FORMULAR = { titel: "Neuer Vorgang", felder: [], angabenLesen: () => ({ angaben: {} }), vollstaendig: () => true };

export function datensatz({ ablage, stufen, auswahl, formular = OHNE_FORMULAR, melden = () => {}, nachgetragen = async () => {}, klaerungsFlows = [], wartetAuf = null, ausgaenge = {}, sicht = null, bezug = null, eingeschraenkt = {}, stufenBei = null, nachNein: regelNachNein = null, ersterFlow = ERSTER_FLOW, eilig = EILIG, klaerungAblehnbar = false, jetzt = () => new Date() }) {
  /** Entscheidet gerade die erste Stufe (oder ihr Zwilling für eilige Fälle)? Dann ist über die Angaben noch nichts entschieden. */
  const ersteStufeEntscheidet = (vorgang) => Boolean(vorgang.flow && ersterFlow) && (vorgang.flow === ersterFlow || eilig?.[ersterFlow]?.flow === vorgang.flow);
  const ablauf = stufen.ablauf;
  /** Der Flow, dessen Zwilling (eilig, nach der Klärung) `flow` ist. */
  const stammFlow = (flow) => Object.entries(eilig ?? {}).find(([, z]) => z?.flow === flow)?.[0] ?? (klaerungsFlows.includes(flow) ? ersterFlow ?? flow : flow);
  const freigabeIndex = ablauf.findIndex((stufe) => stufe.freigabe);
  const freigabe = ablauf[freigabeIndex];
  // Hinter der Freigabe die Spalten der Stufen, die danach entscheiden (`wartet`, aus `jeStufe` in kern/stufen.mjs): wie die
  // Freigabe selbst kommt eine Karte über sie nur durch die Entscheidung hinaus.
  let letzteFreigabe = freigabeIndex;
  while (ablauf[letzteFreigabe + 1]?.wartet) letzteFreigabe += 1;
  // Was eingetragen sein muss, bevor ein Fall in eine Spalte kommt (`erstWenn`, aus „Erst wenn eingetragen“ im Plan), und
  // was deshalb erst nach der Entscheidung eingetragen wird: die Bestätigung des Mieters gehört zum Erledigen, nicht zur
  // Entscheidung über den Handwerker (Fremdtest 12 nach K35, Runde 4).
  const leerWert = (w) => w === undefined || w === null || w === "";
  // Ein Ja/Nein, das davor eingetragen sein muss („Gutschrift gebucht“), ist es mit „ja“: „nein“ heißt, es ist noch nicht so weit, und
  // lässt sich später auf „ja“ setzen (Fremdtest 14 nach K38, Runde 1: mit „nein“ galt der Fall als erledigt).
  const nochNicht = (name, wert) => wert === "nein" && (formular.felder ?? []).some((f) => f.name === name && f.typ === "janein") && ablauf.some((s) => (s.erstWenn ?? []).includes(name));
  const fehltFuer = (stufe, gespeichert, vorgang = null) => (stufe?.erstWenn ?? []).filter((name) => (leerWert(gespeichert?.angaben?.[name]) || nochNicht(name, gespeichert.angaben[name])) && (!vorgang || (vorgang.status === "abgelehnt" ? gehoertZurAblehnung(name, vorgang) : aufWeg(name, vorgang))));
  // Ein Feld, auf das eine Entscheidung wartet (`WARTET_AUF` in kern/weiter.mjs), gehört nicht dazu: es wird gerade für die
  // Entscheidung nachgetragen, sonst hinge der Fall auf „Angabe fehlt“ für immer (Fremdtest 11 nach K36).
  // Ebenso, was der Plan vor der Entscheidung verlangt (`vorEntscheidung`, Pflicht „vor der Entscheidung“).
  const fuerEntscheidung = new Set([...(wartetAuf ?? []), ...(formular.felder ?? []).filter((f) => f.vorEntscheidung).map((f) => f.name)]);
  const erstNachEntscheidung = new Set(ablauf.slice(letzteFreigabe + 1).flatMap((s) => s.erstWenn ?? []).filter((name) => !fuerEntscheidung.has(name)));
  // Eine Spalte, deren Name den Ausgang einer Weiche nennt („Bei der Versicherung“ zum Ausgang „Versicherung“), nimmt nur Fälle
  // mit diesem Ausgang (Fremdtest 13 nach K36: ein Kulanzfall ließ sich nach „Bei der Versicherung“ ziehen). `{ flow, kennungen, worte }` oder null.
  const flachWort = (x) => ` ${String(x ?? "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(" ")} `;
  const ausgangDerSpalte = (stufe) => {
    if (!stufe) return null;
    for (const [flow, je] of Object.entries(ausgaenge ?? {})) {
      const treffer = Object.entries(je ?? {}).filter(([, a]) => a?.wort && flachWort(stufe.name).includes(flachWort(a.wort)));
      if (treffer.length) return { flow, kennungen: treffer.map(([k]) => k), worte: treffer.map(([, a]) => a.wort) };
    }
    return null;
  };
  // Ein Feld nur auf einem Weg („nachtragen bei Kulanz“, `nurWeg` im Formular): auf einem anderen Weg trägt es niemand ein, und
  // „Erst wenn eingetragen“ verlangt es dort nicht (Fremdtest 13 nach K36: die Gutschrift bei „Versicherung“, Kulanz ohne Gutschrift erledigt).
  // „nachtragen bei Garantie oder Kulanz“ nennt zwei Wege.
  const istWeg = (nurWeg, wort) => [nurWeg, ...wegeAus(nurWeg)].some((w) => flachWort(w) === flachWort(wort));
  const wegeVon = (vorgang) => Object.entries(vorgang?.ausgaenge ?? {}).filter(([, kennung]) => kennung).map(([flow, kennung]) => ausgaenge?.[flow]?.[kennung]?.wort ?? kennung);
  const aufWeg = (name, vorgang) => {
    const feld = (formular.felder ?? []).find((f) => f.name === name);
    if (!feld?.nurWeg) return true;
    const wege = wegeVon(vorgang);
    return !wege.length ? !["genehmigt", "angabe fehlt", "abgelehnt"].includes(vorgang?.status) : wege.some((w) => istWeg(feld.nurWeg, w));
  };
  // An einem abgelehnten Fall gilt nur, was ausdrücklich zu seinem Ausgang gehört („Brief raus“, „nachtragen bei Ablehnung“): das
  // lässt sich dort eintragen und wird vor „Erledigt“ verlangt, „Reparatur gemacht“ nicht (Fremdtests 13 bis 15 nach K38, Runde 2).
  const gehoertZurAblehnung = (name, vorgang) => Boolean((formular.felder ?? []).find((f) => f.name === name)?.nurWeg) && aufWeg(name, vorgang);
  const bezeichnungVon = (name) => [...(formular.felder ?? []), ...(formular.anhaenge ?? [])].find((f) => f.name === name)?.bezeichnung ?? name;
  // Ein solches Feld steht nicht im Formular „Neu“ und wird erst nach der Entscheidung nachgetragen, wie ein Feld mit `nachher`.
  if (erstNachEntscheidung.size) formular = { ...formular, felder: (formular.felder ?? []).map((f) => (erstNachEntscheidung.has(f.name) ? { ...f, nachher: true } : f)) };
  const abgelehnt = stufen.aus.find((stufe) => stufe.abgelehnt);
  const nebenAblauf = new Set(stufen.aus.map((stufe) => stufe.id));
  const index = (id) => ablauf.findIndex((stufe) => stufe.id === id);
  const nameVon = (id) => [...ablauf, ...stufen.aus].find((stufe) => stufe.id === id)?.name ?? id;

  async function melde(vorgang, was, wer, angaben = null) {
    try {
      await melden({ vorgang, was, wer: wer || null, angaben });
    } catch (fehler) {
      process.stderr.write(`Verlauf: "${was}" an Vorgang ${vorgang?.id} nicht mitgeschrieben: ${fehler.message}\n`);
    }
  }

  /** Wo ein Vorgang steht, aus seinem Stand und dem, was gespeichert ist. Zurück kommt `{ stufe, grund }`. */
  function stufeVon(vorgang, gespeichert) {
    const stufe = gespeichert?.stufe;
    const grund = gespeichert?.grund ?? null;
    switch (vorgang.status) {
      case "in arbeit":
        // Vor der Freigabe: der erste Schritt des Ablaufs, oder eine Stufe daneben mit Grund.
        if (stufe && index(stufe) >= 0 && index(stufe) < freigabeIndex) return { stufe, grund: null };
        if (stufe && nebenAblauf.has(stufe) && stufe !== abgelehnt?.id) return { stufe, grund };
        // Zurück zur Klärung nach einem Nein (oder nach einer abgelaufenen Frist): nicht im Entwurf, als wäre nie entschieden
        // worden, sondern daneben, mit dem Satz dazu (Fremdtest 13 nach K35: nach dem Nein des Geschäftsführers stand
        // der Schaden wieder unter „Entwurf“, obwohl auf Kulanz entschieden war).
        // Gespeichert ist dann oft noch die Spalte der Freigabe (beim Einreichen geschrieben): auch sie heißt „nach dem Nein“
        // (Fremdtest 14 nach K35, Runde 2: nach dem Nein der Geschäftsführerin stand der Fall wieder im Entwurf).
        if ((!stufe || index(stufe) >= freigabeIndex) && vorgang.flow && vorgang.hinweis) {
          const daneben = stufen.aus.find((s) => s.klaerung) ?? stufen.aus.find((s) => !s.abgelehnt);
          if (daneben) return { stufe: daneben.id, grund: vorgang.hinweis };
        }
        return { stufe: ablauf[0].id, grund: null };
      case "genehmigt":
        if (stufe && index(stufe) > letzteFreigabe) return { stufe, grund: null };
        // Entschieden, und dann kam es anders („die Praxis will die Neuanfertigung gegen Rechnung nicht“): daneben, mit Grund.
        // Nicht aber „In Klärung“: dort stand er vor dem neuen Einreichen, und genehmigt ist er wieder im Ablauf, auch wenn der Knopf
        // „Einreichen“ am Vorgang die Spalte nicht mitschreibt (Fremdtest 14 nach K36, Runde 3).
        if (stufe && nebenAblauf.has(stufe) && stufe !== abgelehnt?.id && !stufen.aus.find((s) => s.id === stufe)?.klaerung) return { stufe, grund };
        return { stufe: ablauf[letzteFreigabe + 1]?.id ?? freigabe.id, grund: null };
      case "abgelehnt":
      case "abgelaufen":
        // Abgelehnt und dann abgeschlossen („erledigt, sobald der Ablehnungsbrief raus ist“): in der letzten Spalte, mit dem Grund.
        if (stufe && stufe === ablauf.at(-1)?.id) return { stufe, grund: vorgang.begruendung || grund };
        return {
          stufe: abgelehnt?.id ?? freigabe.id,
          grund: vorgang.begruendung || (vorgang.status === "abgelaufen" ? "Die Frist der Freigabe ist abgelaufen." : grund),
        };
      default: {
        // wartet, ohne entscheidung, ohne lauf: der Vorgang liegt in der Spalte der Stufe, die gerade entscheidet (die Freigabe,
        // oder die Spalte einer späteren Stufe), mit seinem Hinweis.
        const jetzt = vorgang.flow || null;
        // Zurück zur Klärung nach dem Nein einer späteren Stufe, und die frühere entscheidet noch einmal (der Zwilling nach der
        // Klärung, oder „liegt zur Klärung wieder bei“): in der Spalte der Klärung, mit dem Satz dazu. Der Plan sagt „In Klärung:
        // nach dem Nein des Inhabers“, und dort suchte der Inhaber den Fall (Fremdtest 11 nach K35, Runde 4).
        const klaerung = stufen.aus.find((s) => s.klaerung);
        if (vorgang.status === "wartet" && klaerung && jetzt && (klaerungsFlows.includes(jetzt) || /zur Klärung wieder bei/.test(vorgang.hinweis ?? ""))) {
          return { stufe: klaerung.id, grund: vorgang.hinweis ?? null };
        }
        // Die Stufe hat entschieden, und es fehlt eine Angabe: in der Spalte „Wartet auf …“, nicht mehr bei ihr.
        const nachtrag = vorgang.status === "angabe fehlt" ? ablauf.find((s) => s.nachtrag) : null;
        if (nachtrag) return { stufe: nachtrag.id, grund: null };
        const spalte = jetzt ? ablauf.find((s) => Array.isArray(s.wartet) && s.wartet.includes(jetzt)) : null;
        return { stufe: (spalte ?? freigabe).id, grund: null };
      }
    }
  }

  /** Die nächste Spalte nach der Entscheidung auf dem Weg dieses Falls; eine Spalte eines anderen Ausgangs zählt nicht. */
  function naechsteSpalte(vorgang, aktuell) {
    const anders = (stufe) => {
      const gebunden = ausgangDerSpalte(stufe);
      const gewaehlt = gebunden ? vorgang.ausgaenge?.[gebunden.flow] : null;
      return Boolean(gebunden && gewaehlt && !gebunden.kennungen.includes(gewaehlt));
    };
    const hier = Math.max(index(aktuell), letzteFreigabe);
    return ablauf.find((stufe) => index(stufe.id) > hier && !anders(stufe));
  }

  /** Wohin dieser Vorgang gezogen werden darf. Dieselbe Regel wie in `verschieben`, ohne Grund. */
  function erlaubteZiele(vorgang, aktuell, gespeichert = null, { angabenPruefen = true } = {}) {
    const ziele = [];
    // Nach der Entscheidung geht es Spalte für Spalte: vorwärts nur in die nächste Spalte auf dem Weg des Falls (eine Spalte eines
    // anderen Ausgangs zählt nicht), zurück in jede frühere. Sonst käme ein Fall von „Entschieden“ gleich nach „Erledigt“, ohne
    // „Geliefert“ (Fremdtest 11 nach K36, Runde 3).
    const hier = Math.max(index(aktuell), letzteFreigabe);
    const naechste = naechsteSpalte(vorgang, aktuell);
    for (const stufe of ablauf) {
      const i = index(stufe.id);
      if (stufe.id === aktuell) continue;
      // Aus der Klärung nach einem Nein geht es nur neu an die Stufe, nicht zurück in den Entwurf: dort stünde der Fall, als wäre nie
      // entschieden worden, ohne den Satz des Neins (Fremdtest 12 nach K38, Runde 2).
      const inKlaerung = Boolean(vorgang.flow) && stufen.aus.find((s) => s.id === aktuell)?.klaerung;
      if (vorgang.status === "in arbeit" && (inKlaerung ? i === freigabeIndex : i <= freigabeIndex)) ziele.push(stufe.id);
      if (vorgang.status === "genehmigt" && i > letzteFreigabe && (i < hier || stufe.id === naechste?.id)) ziele.push(stufe.id);
    }
    // Ein abgelehnter Vorgang lässt sich abschließen: von „Abgelehnt“ in die letzte Spalte, und zurück (Fremdtest 13 und 14
    // nach K35, Runde 2: eine Zurückweisung, deren Brief raus ist, kam nie nach „Erledigt“).
    if (vorgang.status === "abgelehnt") {
      const ende = ablauf.at(-1)?.id;
      if (ende && aktuell !== ende && index(ende) > letzteFreigabe) ziele.push(ende);
      if (abgelehnt && aktuell !== abgelehnt.id) ziele.push(abgelehnt.id);
    }
    if (vorgang.status === "in arbeit" || vorgang.status === "genehmigt") {
      // In die Klärung kommt ein Fall nur durch ein Nein, nicht von Hand (Fremdtest 13 und 14 nach K35, Runde 3).
      for (const stufe of stufen.aus) if (!stufe.abgelehnt && !stufe.klaerung && stufe.id !== aktuell) ziele.push(stufe.id);
    }
    // Aus der Klärung nach einem Nein führt ein Weg zu „Abgelehnt“, mit Grund (Fremdtests 13 und 15 nach K38): der Kunde will nicht.
    if (klaerungAblehnbar && abgelehnt && nachEinemNein(vorgang, stammFlow)) ziele.push(abgelehnt.id);
    // Eine Spalte, die zu einem anderen Ausgang gehört, bietet das Board gar nicht erst an (Fremdtest 13 nach K36).
    const passend = ziele.filter((id) => {
      const gebunden = ausgangDerSpalte([...ablauf, ...stufen.aus].find((s) => s.id === id && !s.freigabe && !s.abgelehnt && !s.klaerung));
      const gewaehlt = gebunden ? vorgang.ausgaenge?.[gebunden.flow] : null;
      return !(gebunden && gewaehlt && !gebunden.kennungen.includes(gewaehlt));
    });
    return angabenPruefen ? passend.filter((id) => !fehltFuer([...ablauf, ...stufen.aus].find((s) => s.id === id), gespeichert, vorgang).length) : passend;
  }

  function auswahlName(wert) {
    if (!wert) return null;
    return auswahl.eintraege.find((eintrag) => eintrag.wert === wert)?.name ?? wert;
  }

  /**
   * Welche Felder sich an diesem Vorgang jetzt nachtragen lassen, damit die Oberfläche nur sie anbietet (Fremdtest 13 nach K36:
   * die Karte bot die Gutschrift an, während entschieden wurde, und das Backend wies sie ab).
   */
  function nachtragbar(vorgang, gespeichert = null) {
    const felder = (formular.felder ?? []).filter((f) => aufWeg(f.name, vorgang));
    // Ein Wert, über den schon entschieden wurde, bleibt, sobald eine spätere Stufe fragt (Fremdtest 14 nach K36, Runde 4).
    const offen = (f) => ersteStufeEntscheidet(vorgang) || leerWert(gespeichert?.angaben?.[f.name]);
    if (vorgang.status === "wartet") return felder.filter((f) => (f.nachher && (wartetAuf === null || fuerEntscheidung.has(f.name)) && offen(f)) || vorErsterEntscheidung(f.name, vorgang) || (f.nachNein && klaertGerade(vorgang))).map((f) => f.name);
    // Nur was noch leer ist oder sich berichtigen lässt: gefüllte Felder, die das Backend abwiese, bietet die App nicht an.
    const leer = (f) => leerWert(gespeichert?.angaben?.[f.name]) || nochNicht(f.name, gespeichert.angaben[f.name]);
    if (vorgang.status === "angabe fehlt") return felder.filter((f) => !f.nachNein && !erstNachEntscheidung.has(f.name) && leer(f)).map((f) => f.name);
    if (vorgang.status === "genehmigt") return felder.filter((f) => (!f.nachNein && leer(f)) || nachObenOffen(f.name, vorgang, gespeichert) || zuruecknehmbar(f.name, vorgang, gespeichert)).map((f) => f.name);
    if (vorgang.status === "abgelehnt") return felder.filter((f) => gehoertZurAblehnung(f.name, vorgang) && (leer(f) || zuruecknehmbar(f.name, vorgang, gespeichert))).map((f) => f.name);
    if (vorgang.status === "in arbeit" && vorgang.flow) return klaerbar(vorgang);
    return [];
  }

  /**
   * Ein Betrag, an dem die Bedingung einer späteren Stufe hängt, lässt sich berichtigen, solange die erste Stufe noch
   * entscheidet: wer prüft, sieht ihn und entscheidet mit dem richtigen Wert; danach zählt, was dann stand. Sonst stünde eine
   * Schätzung vom Anlegen (0 Euro) fest, und die Zustimmung käme nie (Fremdtest 11 nach K37, Runde 2).
   */
  function vorErsterEntscheidung(name, vorgang) {
    if (vorgang.status !== "wartet" || !ersteStufeEntscheidet(vorgang)) return false;
    const feld = (formular.felder ?? []).find((f) => f.name === name);
    return Boolean(feld && !feld.nachNein && !erstNachEntscheidung.has(name) && (bezug?.bedingungsFelder ?? []).includes(name));
  }

  /**
   * Ein Betrag, an dem eine spätere Stufe hängt, die an diesem genehmigten Fall nicht entschieden hat: er lässt sich nach oben
   * berichtigen, und liegt er dann über ihrer Schwelle, kommt sie noch. Sonst bliebe „300“ statt „3.000“ stehen, und die Leiterin
   * würde nie gefragt (Fremdtests 11 und 12 nach K38, Runde 2). Hat sie zugestimmt, gilt der Betrag, den sie sah.
   */
  function nachObenOffen(name, vorgang, gespeichert) {
    if (vorgang?.status !== "genehmigt" || typeof gespeichert?.angaben?.[name] !== "number") return false;
    const feld = (formular.felder ?? []).find((f) => f.name === name);
    if (!feld || !["betrag", "zahl"].includes(feld.typ) || !aufWeg(name, vorgang)) return false;
    // Gibt es einen Wert nach dem Nein, zählt er; der Betrag davor bleibt, wie er entschieden ist.
    if (!feld.nachNein && (formular.felder ?? []).some((f) => f.nachNein && typeof gespeichert.angaben[f.name] === "number")) return false;
    return (bezug?.stufenMit?.(name) ?? []).some((flow) => bezug.kommtNach(flow, vorgang.flow ?? null));
  }

  /**
   * Was nach der Entscheidung eingetragen wurde („Gutschrift gebucht“, „Brief raus“), lässt sich ändern und zurücknehmen, solange der
   * Fall nicht in der Spalte steht, die es verlangt, oder dahinter: ein Haken am falschen Fall blieb sonst für immer (Fremdtests 13
   * bis 15 nach K38). Steht er dort, geht er erst zurück. Kein Feld, über das entschieden wurde.
   */
  function zuruecknehmbar(name, vorgang, gespeichert) {
    if (!erstNachEntscheidung.has(name) || !["genehmigt", "abgelehnt"].includes(vorgang?.status) || leerWert(gespeichert?.angaben?.[name])) return false;
    const feld = (formular.felder ?? []).find((f) => f.name === name);
    if (!feld || feld.nachNein || (bezug?.bedingungsFelder ?? []).includes(name)) return false;
    const hier = index(stufeVon(vorgang, gespeichert).stufe);
    return !ablauf.some((s, i) => i <= hier && (s.erstWenn ?? []).includes(name));
  }

  /**
   * Was an diesem Fall als Nächstes fehlt, in Worten, für die Karte: nach der Entscheidung, was die nächste Spalte verlangt
   * („Brief raus“), auch nach einer Ablehnung; davor, was der Plan vor der Entscheidung verlangt. Daran zählt die Übersicht eine
   * Zurückweisung, deren Brief noch nicht raus ist, als offen (Fremdtest 14 nach K38).
   */
  function offenVon(vorgang, gespeichert, stufe, dateien = null) {
    if (["wartet", "angabe fehlt"].includes(vorgang.status)) return formular.vorEntscheidungFehlt?.(gespeichert ?? {}, dateien ?? [], (f) => aufWeg(f.name, vorgang)).filter((x) => dateien || !/ \(Anhang\)$/.test(x)) ?? [];
    if (!["genehmigt", "abgelehnt"].includes(vorgang.status)) return [];
    const weiter = vorgang.status === "abgelehnt" ? (stufe === ablauf.at(-1)?.id ? null : ablauf.at(-1)) : naechsteSpalte(vorgang, stufe);
    return fehltFuer(weiter, gespeichert, vorgang).map(bezeichnungVon);
  }

  /** Klärt eine frühere Stufe gerade selbst (ihr Zwilling, `KLAERUNG`), trägt sie den Wert nach dem Nein dort ein. */
  const klaertGerade = (vorgang) => vorgang.status === "wartet" && klaerungsFlows.includes(vorgang.flow);

  /**
   * Was sich in der Klärung nach einem Nein ändern lässt (K37, Fremdtest 13 nach K36, Runde 4). Gibt es einen Wert nach dem
   * Nein („Kleinere Gutschrift“), ist er es; der Betrag, über den entschieden wurde, bleibt, sonst ließe sich die Stufe, die
   * Nein sagte, mit einem kleineren Betrag umgehen. Ohne solchen Wert ändert die Klärung keinen Betrag, an dem eine Bedingung
   * hängt: neu eingereicht kommt die Stufe, die Nein sagte, auf demselben Weg wieder, und ein anderer Weg („Nacharbeit“)
   * ist eine neue Wahl an der Weiche, kein kleinerer Betrag (Fremdtest 11 nach K37, Runde 1: 450 auf 350 Euro, und der
   * Inhaber wurde nicht mehr gefragt).
   */
  function klaerbar(vorgang) {
    const felder = (formular.felder ?? []).filter((f) => aufWeg(f.name, vorgang));
    return felder.filter((f) => f.nachNein).map((f) => f.name);
  }

  /**
   * Steht in der Klärung das Ja einer früheren Stufe, das neu eingereicht weiter gilt? Ja nach dem Nein einer späteren Stufe
   * („weiter:<stufe davor>“ oder die spätere Stufe selbst); nein, wenn die erste Stufe Nein sagte oder eine frühere Stufe
   * selbst klärt (ihr Zwilling, `KLAERUNG`): dann entscheidet sie über den geänderten Fall neu.
   */
  function fruehesJaBleibt(vorgang) {
    const f = vorgang.flow;
    if (!f || vorgang.status !== "in arbeit") return false;
    if (f.startsWith("weiter:")) return f.length > "weiter:".length;
    if (klaerungsFlows.includes(f)) return false;
    // Nach welcher Stufe diese kommt, sagt der Code von `weiter`, auch in einer App, in der keine Stufe immer kommt (ERSTER_FLOW `null`).
    const davor = bezug?.davor?.(f) ?? null;
    if (davor) return davor.every((nach) => nach !== null) || davor.some((nach) => nach !== null && vorgang.entschieden_je?.[nach]);
    return Boolean(ersterFlow) && !ersteStufeEntscheidet(vorgang);
  }

  /**
   * In der Klärung gesperrt: die Felder einer Bedingung, außer dem Wert nach dem Nein, und was erst nach der Freigabe
   * nachgetragen wird (`nachher`, „die Buchhaltung bucht die Gutschrift“): das entsteht, wenn entschieden ist, nicht in der
   * Klärung davor (Fremdtest 13 nach K37, Runde 1: die Gutschrift ging in der Klärung auf 800 Euro, nach dem Nein zu 800).
   */
  function inKlaerungGesperrt(vorgang, namen) {
    const offen = new Set(klaerbar(vorgang));
    // Bleibt das Ja einer früheren Stufe stehen, bleibt auch, was sie gesehen hat: Kunde, Kennzeichen, Beanstandung (Fremdtests
    // 14 und 15 nach K38, Runde 2: in der Klärung wurde der Antrag zu einem anderen Auto, und die Prüfung sah ihn nicht wieder).
    if (fruehesJaBleibt(vorgang)) return namen.filter((name) => !offen.has(name));
    const bedingung = new Set(bezug?.bedingungsFelder ?? []);
    const nachher = new Set((formular.felder ?? []).filter((f) => f.nachher).map((f) => f.name));
    return namen.filter((name) => (bedingung.has(name) || nachher.has(name)) && !offen.has(name));
  }

  /**
   * Die Obergrenze eines Betrags, der nach der Freigabe nachgetragen wird (`nachher`, kein Feld einer Bedingung): der Betrag,
   * über den entschieden wurde, nach einem Nein der Wert danach. Eine Gutschrift über 800 Euro, nachdem der Geschäftsführer
   * 600 zugestimmt hat oder keine Stufe bei 400 fällig war, ginge an der Schwelle vorbei (Fremdtest 13 nach K37, Runde 1).
   * `null`, wenn es keinen solchen Betrag gibt.
   */
  function hoechstens(gespeichert, vorgang) {
    const bedingung = new Set(bezug?.bedingungsFelder ?? []);
    const felder = (formular.felder ?? []).filter((f) => f.typ === "betrag" && aufWeg(f.name, vorgang));
    const wert = (f) => gespeichert?.angaben?.[f.name];
    const danach = felder.filter((f) => f.nachNein && typeof wert(f) === "number").map(wert);
    if (danach.length) return Math.max(...danach);
    const entschieden = felder.filter((f) => bedingung.has(f.name) && !f.nachNein && typeof wert(f) === "number").map(wert);
    return entschieden.length ? Math.max(...entschieden) : null;
  }

  /**
   * Auf welche eingeschränkten Felder sich etwas bezieht, das an diesem Vorgang jetzt entsteht (K37): die Felder der Stufe,
   * die gerade entscheidet oder deren Nein zur Klärung führte, die Felder, die der Text nennt (Bezeichnung oder Wert), und
   * was der Schreibende ausdrücklich nennt. Was der Text sagt, zählt auch, wenn der Schreibende das Feld nicht sieht: „Kunde
   * sagt, Schaden 950 Euro“ schrieb eine Disponentin, und die andere las es (Fremdtest 13 nach K38, Runde 1). Seinen eigenen
   * Eintrag liest er immer. Ein Anhang (`datei`) hat keinen lesbaren Text: siehe `anhangBezug`.
   */
  function bezugVon(vorgang, { text = "", ausdruecklich = [], angaben = {}, sieht = () => true, datei = false } = {}) {
    const namen = new Set(Object.keys(eingeschraenkt ?? {}));
    if (!namen.size) return [];
    const felder = new Set();
    const stufe = vorgang?.status === "wartet" || (vorgang?.status === "in arbeit" && vorgang?.flow) || vorgang?.status === "angabe fehlt" ? vorgang.flow : null;
    const derStufe = datei ? [] : bezug?.felderDesTextes?.(stufe, text) ?? bezug?.felderDerStufe(stufe) ?? [];
    for (const name of derStufe) felder.add(name);
    // In der Klärung: der Wert nach dem Nein gehört dazu, auch wenn der Vorgang schon an der nächsten Stufe hängt.
    if (vorgang?.status === "in arbeit" && vorgang?.flow && !datei && sprichtVonGeld(text)) for (const f of formular.felder ?? []) if (f.nachNein && namen.has(f.name)) felder.add(f.name);
    for (const name of erwaehnteFelder(text, { felder: formular.felder ?? [], sicht: eingeschraenkt, angaben })) felder.add(name);
    for (const name of ausdruecklich ?? []) if (namen.has(name) && sieht(name)) felder.add(name);
    return [...felder].filter((name) => namen.has(name));
  }
  /**
   * Auf welche eingeschränkten Felder sich ein Anhang bezieht. Nennt der Plan seine Art („Fotos“, „Kostenvoranschlag“), sagt sie es.
   * Ein Bild ohne Art liest jeder mit dem Vorgang. Ein PDF ohne Art, das jemand dazulegt, der eingeschränkte Beträge sieht, kann ein
   * Kostenvoranschlag sein, auch wenn er „scan.pdf“ heißt: es ist nur für die, die den Betrag sehen, und der Eintrag sagt das.
   * Bis K38 zählte nur die Stufe: Fotos der Werkstatt aus der Prüfung sah die Beratung nicht, und „KV Meier.pdf“ aus dem Entwurf
   * las der Hausmeister (Fremdtests 11, 12 und 15 nach K38, Runde 2).
   */
  function anhangBezug(name, typ, { art = null, felder = [], sieht = () => true, fuerAlle = false } = {}) {
    const genannt = bezugVon(null, { text: `${art?.bezeichnung ?? ""} ${name}`, ausdruecklich: art && eingeschraenkt?.[art.name] ? [...felder, art.name] : felder, sieht, datei: true });
    if (genannt.length || art) return genannt;
    const betraege = (formular.felder ?? []).filter((f) => f.typ === "betrag" && eingeschraenkt?.[f.name]).map((f) => f.name);
    const dateien = (formular.anhaenge ?? []).filter((a) => eingeschraenkt?.[a.name]).map((a) => a.name);
    const papier = /(?:^|[^\p{L}])(?:kv|kva|angebot|offerte|rechnung|gutachten|quote|invoice)(?:[^\p{L}]|$)|voranschlag/iu.test(name.replace(/_/g, " "));
    if (papier) return [...dateien, ...betraege];
    // Wer die Beträge sieht, kann beim Anhängen sagen, dass keine darin stehen: dann liest auch der Hausmeister die Anleitung
    // (Fremdtest 11 nach K38). Ein Name, der nach Angebot oder Rechnung klingt, bleibt geschützt.
    if (fuerAlle) return [];
    return typ === "application/pdf" ? [...dateien, ...betraege].filter(sieht) : [];
  }
  /** Ob jemand eine Notiz oder einen Anhang mit diesen Feldern sehen darf: wer jedes Feld sieht, und wer es selbst schrieb. */
  const darfSehen = (eintrag, wer, sieht) => !(eintrag?.nur_fuer ?? []).length || (wer && eintrag.von === wer) || eintrag.nur_fuer.every((name) => sieht(name));
  const bezeichnungen = (namen) => (namen ?? []).map((name) => bezeichnungVon(name));

  /** Wer in der Klärung den Wert nach dem Nein einträgt: die Rollen aus dem Plan („Sicht je Feld“), sonst niemand mit Namen. */
  const klaerende = (vorgang) => [...new Set(klaerbar(vorgang).flatMap((name) => (eingeschraenkt?.[name]?.aendern?.length ? eingeschraenkt[name].aendern : eingeschraenkt?.[name]?.sehen ?? [])))];

  /** Ein Datensatz in seiner Stufe: kommt er eben hinein, mit dem Zeitpunkt, ab dem ihre Frist zählt. */
  const inStufe = (da, neu) => ({ ...neu, seit: da?.seit && da.stufe === neu.stufe ? da.seit : new Date(jetzt()).toISOString() });
  const hatFrist = [...ablauf, ...stufen.aus].some((s) => s.frist);

  /** Ein Datensatz, wie die Oberfläche ihn liest. */
  function zeigen(vorgang, gespeichert, zahlen, fuer = null) {
    // Ohne Eintrag in den Zahlen hat der Vorgang keinen Anhang; eine ältere Ablage nennt keine Namen, dann fehlt auch keiner.
    const dateien = !zahlen ? [] : Array.isArray(zahlen.namen) ? zahlen.namen.map((name) => ({ name })) : null;
    // Gezählt wird, was der Fragende sehen darf; eine Zahl (eine ältere Ablage) bleibt, wie sie ist.
    const zaehle = (je) => (Array.isArray(je) ? je.filter((g) => !fuer || darfSehen(g, fuer.wer, fuer.sieht ?? (() => true))).reduce((n, g) => n + g.anzahl, 0) : je ?? 0);
    const { stufe, grund } = stufeVon(vorgang, gespeichert);
    const positionen = gespeichert?.positionen ?? [];
    return {
      vorgang: vorgang.id,
      stufe,
      grund,
      // Was die Weichen gewählt haben, in Worten: danach richtet sich, wer je Weg zieht (`ziehenBei`, Fremdtest 14 nach K36).
      wege: wegeVon(vorgang),
      auswahl: gespeichert?.auswahl ?? null,
      auswahl_name: auswahlName(gespeichert?.auswahl),
      zustaendig: gespeichert?.zustaendig ?? null,
      faellig: gespeichert?.faellig ?? null,
      // Bis wann die Stufe entscheiden soll (`FRIST` in kern/weiter.mjs): solange der Vorgang wartet, und nach einer
      // abgelaufenen Frist (neu angefragt, oder ohne neuen Lauf zurück in Arbeit). Danach trägt die Karte „überfällig“.
      // Auch, solange nach ihrem Ja eine Angabe fehlt: der Notfall ohne Kostenvoranschlag bleibt eilig (Fremdtest 12 nach K38). Nach
      // der Entscheidung gilt die Frist der Spalte aus dem Plan, ab dem Tag, an dem der Fall hineinkam.
      frist_bis: ["wartet", "in arbeit", "angabe fehlt"].includes(vorgang.status) ? vorgang.frist_bis ?? null : bisWann([...ablauf, ...stufen.aus].find((s) => s.id === stufe)?.frist, gespeichert?.seit),
      offen: offenVon(vorgang, gespeichert, stufe, dateien),
      // Das Wort, an dem der Fall eilig ist („Notfall“), und wer in der Klärung einträgt (die Rollen aus dem Plan), für die Karte.
      eilig: Object.values(eilig ?? {}).map((z) => z?.wort).filter((wort) => wort && istEilig(wort, { felder: formular.felder ?? [], angaben: gespeichert?.angaben ?? {} })).map((wort) => eilName(wort, { felder: formular.felder ?? [], angaben: gespeichert?.angaben ?? {} }))[0] ?? null,
      klaert: vorgang.status === "in arbeit" && vorgang.flow ? klaerende(vorgang) : [],
      positionen,
      summe_cent: summeCent(positionen),
      // Was im Formular „Neu“ eingetragen wurde, je Feld aus `kern/formular.json`.
      angaben: gespeichert?.angaben ?? {},
      notizen: zaehle(zahlen?.notizen),
      anhaenge: zaehle(zahlen?.anhaenge),
      darf: {
        aendern: darfAendern(vorgang),
        nach: erlaubteZiele(vorgang, stufe, gespeichert),
        nachtragen: nachtragbar(vorgang, gespeichert),
        // Was sich davon berichtigen lässt, auch von dem, der die Stufe entscheidet (wege/datensaetze.mjs), und was zurücknehmen.
        berichtigen: (formular.felder ?? []).filter((f) => vorErsterEntscheidung(f.name, vorgang) || nachObenOffen(f.name, vorgang, gespeichert)).map((f) => f.name),
        zuruecknehmen: (formular.felder ?? []).filter((f) => zuruecknehmbar(f.name, vorgang, gespeichert)).map((f) => f.name),
      },
    };
  }

  /** Was gespeichert ist, oder ein leerer Anfang in der Stufe, die der Stand sagt. */
  async function gespeichertOderLeer(vorgang) {
    return (await ablage.eines(vorgang.id)) ?? { vorgang: vorgang.id, stufe: stufeVon(vorgang, null).stufe, positionen: [], angaben: {} };
  }

  const kern = {
    stufen,
    auswahl,
    formular: { titel: formular.titel, quelle: formular.quelle, felder: formular.felder, anhaenge: formular.anhaenge ?? [] },
    grenzeBytes: ANHANG_GRENZE_BYTES,
    // Die Felder, an denen die Bedingung einer späteren Stufe hängt (kern/bezug.mjs): vor dem Ändern holt der Weg den Stand vom Gerät.
    bezug: { bedingungsFelder: [...(bezug?.bedingungsFelder ?? [])] },
    // Was erst nach der Entscheidung eingetragen wird, weil eine Spalte es verlangt („Erst wenn eingetragen“).
    erstNachEntscheidung: [...erstNachEntscheidung],
    /** Was der Plan vor der Entscheidung verlangt und hier fehlt, in Worten, und die Felder nach einem Nein: für `kern/vorgaenge.mjs`. */
    vorEntscheidungFehlt: async (vorgang) => formular.vorEntscheidungFehlt?.((await ablage.eines(vorgang.id)) ?? {}, await ablage.anhaenge(vorgang.id), (f) => aufWeg(f.name, vorgang)) ?? [],
    nachNeinFelder: (vorgang) => klaerbar(vorgang).map(bezeichnungVon),

    /**
     * Die Datensätze zu den Vorgängen, die der Fragende sieht. Die Liste der Vorgänge kommt herein,
     * denn wer was sieht, sagt deren Ablage (Muster Mandanten), nicht diese. Wo der Stand die Stufe
     * verschoben hat, wird das fortgeschrieben.
     */
    async auflisten(sichtbar, fuer = null) {
      const gespeichert = new Map((await ablage.alle()).map((d) => [d.vorgang, d]));
      const zahlen = await ablage.zaehlen();
      const aus = [];
      for (const vorgang of sichtbar) {
        const da = gespeichert.get(vorgang.id);
        const { stufe, grund } = stufeVon(vorgang, da);
        if (da && (da.stufe !== stufe || (da.grund ?? null) !== (grund ?? null))) {
          gespeichert.set(vorgang.id, await ablage.schreiben(inStufe(da, { ...da, stufe, grund })));
        } else if (hatFrist && !da?.seit) {
          // Ein Fall ohne Zeitpunkt (von vor dieser Fassung, oder nie geändert): seine Frist zählt ab jetzt.
          gespeichert.set(vorgang.id, await ablage.schreiben(inStufe(null, { ...(da ?? { vorgang: vorgang.id, positionen: [], angaben: {} }), stufe, grund })));
        }
        aus.push(zeigen(vorgang, gespeichert.get(vorgang.id), zahlen.get(vorgang.id), fuer));
      }
      return aus;
    },

    /** Einer, zum Vorgang, der schon geprüft ist (gibt es, sieht der Fragende). */
    async holen(vorgang, fuer = null) {
      const zahlen = await ablage.zaehlen();
      return zeigen(vorgang, await ablage.eines(vorgang.id), zahlen.get(vorgang.id), fuer);
    },

    /**
     * Auswahl, Zuständig, Fälligkeit und Positionen speichern. Was nicht im Rumpf steht, bleibt.
     * Zurück kommt `{ status, datensatz, fehler }`.
     */
    async speichern(vorgang, rumpf) {
      const da = await gespeichertOderLeer(vorgang);
      const neu = { ...da };
      const inhalt = "auswahl" in rumpf || "positionen" in rumpf || "angaben" in rumpf;
      // Nachtragen: am genehmigten Vorgang nur Angaben, und nur in Felder, die noch leer sind. Was
      // genehmigt wurde, bleibt; was erst später entsteht (ein neuer Voranschlag), kommt dazu.
      // Auch auf „angabe fehlt“: dort wartet der Vorgang genau auf diesen Nachtrag (kern/weiter.mjs, WARTET_AUF).
      // Solange eine Stufe entscheidet, gehen nur die Felder, die ohnehin nachgetragen werden (`nachher`): wer an der Weiche
      // entscheidet, trägt die Materialkosten vor seiner Wahl ein, wie heute auf dem Laufzettel (Fremdtest 11 nach K34, Runde 4).
      // Kennt die App ihre Felder für die Entscheidung (`WARTET_AUF`), gehen während der Entscheidung nur diese: ein Feld, das erst
      // nach der Entscheidung entsteht („die Buchhaltung bucht die Gutschrift“), trägt niemand ein, solange noch geprüft wird
      // (Fremdtest 13 nach K36: die Gutschrift ging, während der Geschäftsführer noch zustimmen sollte).
      const waehrendEntscheidung = (name) => wartetAuf === null || fuerEntscheidung.has(name);
      const nurNachher = (angaben) => Object.keys(angaben).length > 0 && Object.keys(angaben).every((name) => ((formular.felder ?? []).some((f) => f.name === name && f.nachher) && waehrendEntscheidung(name)) || vorErsterEntscheidung(name, vorgang) || (klaertGerade(vorgang) && istNachNein(name)));
      const istNachNein = (name) => (formular.felder ?? []).some((f) => f.name === name && f.nachNein);
      const nachtrag =
        inhalt &&
        !darfAendern(vorgang) &&
        !("auswahl" in rumpf) &&
        !("positionen" in rumpf) &&
        rumpf.angaben &&
        typeof rumpf.angaben === "object" &&
        (vorgang.status === "genehmigt" || vorgang.status === "angabe fehlt" || (vorgang.status === "abgelehnt" && Object.keys(rumpf.angaben).length > 0 && Object.keys(rumpf.angaben).every((name) => gehoertZurAblehnung(name, vorgang))) || (vorgang.status === "wartet" && nurNachher(rumpf.angaben)));
      const fremderWeg = rumpf.angaben && typeof rumpf.angaben === "object" ? Object.keys(rumpf.angaben).filter((name) => !leerWert(rumpf.angaben[name]) && !aufWeg(name, vorgang)) : [];
      if (fremderWeg.length) {
        const wege = wegeVon(vorgang);
        return { status: 409, datensatz: null, fehler: `${fremderWeg.map((name) => `${bezeichnungVon(name)} gehört zum Weg „${(formular.felder ?? []).find((f) => f.name === name)?.nurWeg}“`).join(", ")}${wege.length ? `; Vorgang ${vorgang.id} ist auf „${wege.join(", ")}“ entschieden` : `; über Vorgang ${vorgang.id} ist noch nicht entschieden`}.` };
      }
      if (nachtrag && vorgang.status !== "genehmigt" && vorgang.status !== "abgelehnt") {
        const zuFrueh = Object.keys(rumpf.angaben).filter((name) => erstNachEntscheidung.has(name) && !leerWert(rumpf.angaben[name]));
        if (zuFrueh.length) {
          return { status: 409, datensatz: null, fehler: `${zuFrueh.map(bezeichnungVon).join(", ")} wird erst nach der Entscheidung eingetragen, wenn der Fall weitergeht.` };
        }
      }
      if (nachtrag) {
        // Der zweite Betrag nach einem Nein entsteht erst in der Klärung: vorher eingetragen, prüfte die Schwelle ihn statt des
        // ersten, und die spätere Stufe käme nicht vorher (Fremdtest 13 nach K35, Runde 2).
        const zuFrueh = (formular.felder ?? []).filter((f) => f.nachNein && !klaertGerade(vorgang) && !nachObenOffen(f.name, vorgang, da) && rumpf.angaben[f.name] !== undefined && rumpf.angaben[f.name] !== null && rumpf.angaben[f.name] !== "");
        if (zuFrueh.length) {
          return { status: 409, datensatz: null, fehler: `${zuFrueh.map((f) => f.bezeichnung || f.name).join(", ")} wird erst nach einem Nein eingetragen, in der Klärung.` };
        }
        // Solange noch entschieden wird, lässt sich ein nachgetragenes Feld berichtigen (ein vertippter Schätzbetrag, Fremdtest 14
        // nach K35, Runde 2); nach der Entscheidung bleibt, was entschieden wurde.
        // Nur solange die erste Stufe entscheidet: hat sie entschieden und fragt eine spätere, gilt der Betrag, über den sie
        // entschied (Fremdtest 14 nach K35, Runde 3: der Betrag ging von 450 auf 200, während die Geschäftsführerin entschied).
        const berichtigen = (name) => (vorgang.status === "wartet" && ersteStufeEntscheidet(vorgang) && (formular.felder ?? []).some((f) => f.name === name && f.nachher)) || vorErsterEntscheidung(name, vorgang) || nachObenOffen(name, vorgang, da) || (klaertGerade(vorgang) && istNachNein(name)) || zuruecknehmbar(name, vorgang, da);
        const belegt = Object.keys(rumpf.angaben).filter((name) => !berichtigen(name) && !(vorgang.status === "genehmigt" && nochNicht(name, da.angaben?.[name])) && da.angaben?.[name] !== undefined && da.angaben?.[name] !== null && da.angaben?.[name] !== "");
        if (belegt.length) {
          const wie = vorgang.status === "wartet" ? "eingereicht" : vorgang.status === "genehmigt" ? "genehmigt" : "in der Freigabe";
          return { status: 409, datensatz: null, fehler: `Vorgang ${vorgang.id} ist ${wie}; was dabei schon angegeben war, ändert sich nicht mehr (${belegt.map(bezeichnungVon).join(", ")}). Nachtragen geht nur in leere Felder${belegt.some((name) => erstNachEntscheidung.has(name)) ? "; was nach der Entscheidung eingetragen wurde, lässt sich zurücknehmen, sobald der Fall wieder vor der Spalte steht, die es verlangt" : ""}.` };
        }
      }
      // Berichtigen, solange die erste Stufe entscheidet, geht bei einem Betrag, an dem eine spätere Stufe hängt, nur nach oben
      // (Fremdtest 13 nach K38, Runde 2: der Prüfer senkte den Schadenswert von 800 auf 450 Euro, wählte Kulanz, und der
      // Geschäftsführer wurde nicht gefragt). Ein zu hoher Betrag fragt die spätere Stufe einmal zu viel; ein zu niedriger umginge sie.
      if (nachtrag && vorgang.status === "wartet") {
        const gelesen = formular.angabenLesen(rumpf.angaben).angaben ?? {};
        const tiefer = Object.keys(rumpf.angaben).filter((name) => vorErsterEntscheidung(name, vorgang) && typeof da.angaben?.[name] === "number" && da.angaben[name] > 0 && (leerWert(rumpf.angaben[name]) || (typeof gelesen[name] === "number" && gelesen[name] < da.angaben[name])));
        if (tiefer.length) {
          return { status: 409, datensatz: null, fehler: `${tiefer.map(bezeichnungVon).join(", ")} lässt sich berichtigen, solange entschieden wird, aber nicht nach unten: ein kleinerer Betrag hielte eine spätere Stufe fern. Ist er zu hoch, entscheidet die spätere Stufe mit; ein kleinerer Betrag geht über ein Nein und die Klärung.` };
        }
      }
      // Nach der Entscheidung ebenso nur nach oben: liegt der richtige Betrag über der Schwelle, kommt die spätere Stufe noch.
      if (nachtrag && vorgang.status === "genehmigt") {
        const gelesen = formular.angabenLesen(rumpf.angaben).angaben ?? {};
        const tiefer = Object.keys(rumpf.angaben).filter((name) => nachObenOffen(name, vorgang, da) && (leerWert(rumpf.angaben[name]) || (typeof gelesen[name] === "number" && gelesen[name] < da.angaben[name])));
        if (tiefer.length) {
          return { status: 409, datensatz: null, fehler: `${tiefer.map(bezeichnungVon).join(", ")} ist entschieden und lässt sich nur noch nach oben berichtigen; ist der Betrag dann so hoch, dass eine weitere Stufe entscheidet, fragt die App sie.` };
        }
      }
      // Jede andere Berichtigung, solange entschieden wird, darf ebenso keine spätere Stufe fernhalten: ein Ja/Nein („betrifft das
      // Dach“), eine Auswahl, oder ein Betrag, dessen Stufe unter einer Schwelle kommt und der nach oben ginge. Gefragt wird die
      // Regel der App selbst (`stufenBei`): welche Stufen kämen mit den alten Angaben, welche mit den neuen.
      if (nachtrag && vorgang.status === "wartet" && !klaertGerade(vorgang) && typeof stufenBei === "function") {
        const neue = { ...(da.angaben ?? {}), ...(formular.angabenLesen(rumpf.angaben).angaben ?? {}) };
        for (const name of Object.keys(rumpf.angaben)) if (leerWert(rumpf.angaben[name])) delete neue[name];
        const vorher = await stufenBei(vorgang, da.angaben ?? {});
        const nachher = new Set(await stufenBei(vorgang, neue));
        if (vorher.some((stufe) => !nachher.has(stufe))) {
          const welche = Object.keys(rumpf.angaben).filter((name) => JSON.stringify(neue[name] ?? null) !== JSON.stringify(da.angaben?.[name] ?? null));
          return { status: 409, datensatz: null, fehler: `${welche.map(bezeichnungVon).join(", ")} bleibt, solange entschieden wird: mit dieser Änderung käme eine spätere Stufe nicht mehr, die jetzt vorgesehen ist.` };
        }
      }
      // Ein Betrag nach der Freigabe liegt nicht über dem, worüber entschieden wurde (`hoechstens`).
      if (nachtrag && vorgang.status === "genehmigt") {
        const grenze = hoechstens(da, vorgang);
        const bedingung = new Set(bezug?.bedingungsFelder ?? []);
        const gelesen = formular.angabenLesen(rumpf.angaben).angaben ?? {};
        const drueber = grenze === null ? [] : (formular.felder ?? []).filter((f) => f.typ === "betrag" && f.nachher && !f.nachNein && !bedingung.has(f.name) && typeof gelesen[f.name] === "number" && gelesen[f.name] > grenze);
        if (drueber.length) {
          // Ohne den Betrag selbst: wer die Gutschrift bucht, sieht den Schadenswert vielleicht nicht.
          return { status: 409, datensatz: null, fehler: `${drueber.map((f) => f.bezeichnung || f.name).join(", ")} liegt über dem Betrag, über den entschieden wurde. Ein höherer Betrag braucht eine neue Entscheidung: einen neuen Vorgang.` };
        }
      }
      // Ein Feld, das erst nach der Freigabe entsteht (`nachher`), setzt nicht, wer einreicht: sonst setzte er die Bedingung einer Stufe selbst.
      // Nach einer Klärung (in Arbeit, mit dem Flow, dessen Ja davor stand) ist es der Wert, um den es ging: er darf sich ändern
      // („eine kleinere Gutschrift“, Fremdtest 9 nach PR 141).
      const ausKlaerung = vorgang.status === "in arbeit" && Boolean(vorgang.flow);
      // Was die Stufe davor genehmigt hat, sind auch Auswahl und Positionen, nicht nur die Angaben.
      if (ausKlaerung && fruehesJaBleibt(vorgang)) {
        const anders = [
          ["auswahl" in rumpf && (rumpf.auswahl || null) !== (da.auswahl ?? null), auswahl.titel],
          ["positionen" in rumpf && JSON.stringify(positionenLesen(rumpf.positionen).positionen ?? null) !== JSON.stringify(da.positionen ?? []), "Die Positionen"],
        ].filter(([ja]) => ja);
        if (anders.length) {
          return { status: 409, datensatz: null, fehler: `${anders.map(([, name]) => name).join(", ")}: das bleibt, worüber entschieden wurde. Die Stufe davor hat den Fall so genehmigt, und ihr Ja gilt neu eingereicht weiter. Ist der Fall selbst ein anderer, legen Sie ihn neu an.` };
        }
      }
      if (ausKlaerung && rumpf.angaben && typeof rumpf.angaben === "object") {
        // Verglichen wird der gelesene Wert („800,00“ ist 80000 Cent): wer dasselbe noch einmal schickt, ändert nichts.
        const gelesen = formular.angabenLesen(rumpf.angaben).angaben ?? {};
        const anders = (name) => (leerWert(rumpf.angaben[name]) ? !leerWert(da.angaben?.[name]) : JSON.stringify(gelesen[name] ?? null) !== JSON.stringify(da.angaben?.[name] ?? null));
        const gesperrt = inKlaerungGesperrt(vorgang, Object.keys(rumpf.angaben).filter(anders));
        if (gesperrt.length) {
          const statt = klaerbar(vorgang).map(bezeichnungVon);
          return {
            status: 409,
            datensatz: null,
            fehler: `${gesperrt.map(bezeichnungVon).join(", ")} bleibt, worüber entschieden wurde${fruehesJaBleibt(vorgang) ? ": die Stufe davor hat den Fall so genehmigt, und ihr Ja gilt neu eingereicht weiter. Ist der Fall selbst ein anderer, legen Sie ihn neu an" : ""}.${statt.length ? ` In der Klärung ändert sich ${statt.map((x) => `„${x}“`).join(", ")}; das zählt neu eingereicht.` : " Neu eingereicht entscheidet die Stufe, die Nein sagte, auf demselben Weg noch einmal darüber."}`,
          };
        }
      }
      // Ein Wert, der kleiner heißt, liegt unter dem, zu dem die Stufe Nein sagte (kern/nachdemnein.mjs). Ohne die Zahl selbst:
      // wer einträgt, sieht den Betrag davor vielleicht nicht.
      if ((ausKlaerung || nachtrag) && rumpf.angaben && typeof rumpf.angaben === "object" && regelNachNein) {
        const gelesen = formular.angabenLesen(rumpf.angaben).angaben ?? {};
        const zuGross = Object.keys(rumpf.angaben).filter((name) => {
          const grenze = regelNachNein.grenze(name, { nein: da.nein, angaben: da.angaben });
          return grenze !== null && typeof gelesen[name] === "number" && gelesen[name] >= grenze;
        });
        if (zuGross.length) {
          return { status: 409, datensatz: null, fehler: `${zuGross.map((name) => `„${bezeichnungVon(name)}“`).join(", ")} muss unter dem Betrag liegen, zu dem zuletzt Nein gesagt wurde. Soll es mehr sein, braucht es einen neuen Vorgang.` };
        }
      }
      if (!nachtrag && !ausKlaerung && rumpf.angaben && typeof rumpf.angaben === "object") {
        const spaeter = (formular.felder ?? []).filter((f) => f.nachher && rumpf.angaben[f.name] !== undefined && rumpf.angaben[f.name] !== null && rumpf.angaben[f.name] !== "");
        if (spaeter.length) {
          return {
            status: 409,
            datensatz: null,
            fehler:
              vorgang.status === "wartet"
                ? `${spaeter.map((f) => f.bezeichnung || f.name).join(", ")} wird erst nach der Entscheidung nachgetragen, nicht solange sie läuft.`
                : `${spaeter.map((f) => f.bezeichnung || f.name).join(", ")} wird erst nach dem Einreichen nachgetragen, nicht beim Anlegen.`,
          };
        }
        // Der zweite Betrag nach einem Nein (`nachNein`) entsteht erst in der Klärung: wer anlegt, setzt ihn nicht selbst.
        const nachNein = (formular.felder ?? []).filter((f) => f.nachNein && rumpf.angaben[f.name] !== undefined && rumpf.angaben[f.name] !== null && rumpf.angaben[f.name] !== "");
        if (nachNein.length) {
          return { status: 409, datensatz: null, fehler: `${nachNein.map((f) => f.bezeichnung || f.name).join(", ")} wird erst nach einem Nein eingetragen, in der Klärung, nicht beim Anlegen.` };
        }
      }
      if (inhalt && !darfAendern(vorgang) && !nachtrag) {
        return { status: 409, datensatz: null, fehler: `Vorgang ${vorgang.id} ist eingereicht; Auswahl, Positionen und Angaben ändern sich nicht mehr.` };
      }
      if ("angaben" in rumpf) {
        const { angaben, fehler } = formular.angabenLesen(rumpf.angaben);
        if (fehler) return { status: 400, datensatz: null, fehler };
        neu.angaben = { ...(da.angaben ?? {}), ...angaben };
        // Ein Feld, das leer geschickt wird, ist danach leer.
        for (const [name, wert] of Object.entries(rumpf.angaben ?? {})) if (wert === null || wert === "") delete neu.angaben[name];
      }
      if ("auswahl" in rumpf) {
        const wert = rumpf.auswahl ? String(rumpf.auswahl) : null;
        if (wert && !auswahl.eintraege.some((eintrag) => eintrag.wert === wert)) {
          return { status: 400, datensatz: null, fehler: `${auswahl.titel}: „${wert}“ steht nicht in der Liste.` };
        }
        neu.auswahl = wert;
      }
      if ("positionen" in rumpf) {
        // Fragt das Formular keine Positionen, gibt es an diesem Vorgang keine: sie stünden an der Sicht je Feld vorbei (Fremdtest 15 nach K38).
        if ((formular.felder ?? []).length && !formular.felder.some((f) => f.typ === "positionen") && positionenLesen(rumpf.positionen).positionen?.length) {
          return { status: 400, datensatz: null, fehler: "Positionen fragt das Formular dieser App nicht." };
        }
        const { positionen, fehler } = positionenLesen(rumpf.positionen);
        if (fehler) return { status: 400, datensatz: null, fehler };
        neu.positionen = positionen;
      }
      if ("zustaendig" in rumpf) neu.zustaendig = String(rumpf.zustaendig ?? "").trim().slice(0, 120) || null;
      if ("faellig" in rumpf) {
        const faellig = rumpf.faellig ? String(rumpf.faellig) : null;
        if (faellig && (!DATUM.test(faellig) || Number.isNaN(Date.parse(faellig)))) {
          return { status: 400, datensatz: null, fehler: "Fällig am: das ist kein Datum." };
        }
        neu.faellig = faellig;
      }
      // Mit dem Grund: wer in der Klärung den neuen Wert einträgt, nimmt der Karte nicht den Satz des Neins.
      Object.assign(neu, stufeVon(vorgang, neu));
      await ablage.schreiben(inStufe(da, neu));
      if (nachtrag) {
        await melde(vorgang, "nachgetragen", null, { felder: Object.keys(rumpf.angaben) });
        // Kommt mit dem Nachtrag eine Stufe (kern/weiter.mjs), wartet der Vorgang wieder.
        const danach = vorgang.status === "abgelehnt" ? null : await nachgetragen(vorgang);
        if (danach) vorgang = danach;
      }
      return { status: 200, datensatz: await kern.holen(vorgang), fehler: null };
    },

    /**
     * Einen Vorgang in eine andere Stufe ziehen; `einreichen(id, wer)` reicht ihn ein, wenn das Ziel die
     * Freigabe ist, `zuruecknehmen(id, satz)` setzt ihn in Arbeit zurück, wenn dabei kein Lauf entstand. Zurück kommt `{ status, datensatz, vorgang, fehler }`;
     * 409 heißt, die Regel lässt es nicht zu, und der Satz sagt, warum.
     */
    async verschieben(vorgang, { stufe: ziel, grund }, wer, einreichen, zuruecknehmen = async () => {}, ablehnen = null) {
      const da = await gespeichertOderLeer(vorgang);
      const { stufe: aktuell } = stufeVon(vorgang, da);
      if (ziel === aktuell) return { status: 200, datensatz: await kern.holen(vorgang), vorgang, fehler: null };
      if (index(ziel) < 0 && !nebenAblauf.has(ziel)) return { status: 400, datensatz: null, vorgang, fehler: `Eine Stufe „${ziel}“ hat diese App nicht.` };
      const gebunden = ausgangDerSpalte([...ablauf, ...stufen.aus].find((s) => s.id === ziel && !s.freigabe && !s.abgelehnt && !s.klaerung));
      const gewaehlt = gebunden ? vorgang.ausgaenge?.[gebunden.flow] : null;
      if (gebunden && gewaehlt && !gebunden.kennungen.includes(gewaehlt)) {
        const wort = ausgaenge[gebunden.flow]?.[gewaehlt]?.wort ?? gewaehlt;
        return { status: 409, datensatz: null, vorgang, fehler: `„${nameVon(ziel)}“ gehört zu ${gebunden.worte.map((w) => `„${w}“`).join(" oder ")}; Vorgang ${vorgang.id} ist auf „${wort}“ entschieden.` };
      }
      const fehlt = fehltFuer([...ablauf, ...stufen.aus].find((s) => s.id === ziel), da, vorgang);
      if (fehlt.length && erlaubteZiele(vorgang, aktuell, da, { angabenPruefen: false }).includes(ziel)) {
        return { status: 409, datensatz: null, vorgang, fehler: `Nach „${nameVon(ziel)}“ erst, wenn eingetragen ist: ${fehlt.map(bezeichnungVon).join(", ")}.` };
      }
      if (!erlaubteZiele(vorgang, aktuell, da).includes(ziel)) {
        const satz =
          index(ziel) > freigabeIndex
            ? `Hinter „${freigabe.name}“ kommt ein Vorgang erst, wenn er freigegeben ist.`
            : ziel === abgelehnt?.id
              ? `Unter „${abgelehnt.name}“ steht ein Vorgang, wenn die Freigabe abgelehnt wurde.`
              : `Vorgang ${vorgang.id} steht auf „${nameVon(aktuell)}“ und lässt sich von dort nicht verschieben.`;
        return { status: 409, datensatz: null, vorgang, fehler: satz };
      }

      if (ziel === freigabe.id) {
        const eingereicht = await einreichen(vorgang.id, wer);
        // Kein Lauf kam zustande (kein Arasul, oder das Gerät nahm ihn nicht an, etwa weil nur ein
        // Konto Zugang hat): der Vorgang geht in Arbeit zurück, die Karte bleibt im Entwurf, und der
        // Satz des Geräts sagt, was zu tun ist. Ohne Lauf ist nichts entschieden, also nichts verloren.
        const ohneLauf = ["ohne lauf", "ohne entscheidung"].includes(eingereicht.vorgang?.status) && !eingereicht.vorgang?.lauf;
        if (eingereicht.status === 200 && ohneLauf) {
          const satz = eingereicht.vorgang.hinweis || "Das Gerät hat keinen Lauf gestartet.";
          await zuruecknehmen(vorgang.id, satz);
          return { status: 409, datensatz: null, vorgang: { ...eingereicht.vorgang, status: "in arbeit" }, fehler: satz };
        }
        if (eingereicht.status !== 200 || eingereicht.vorgang?.status === "in arbeit") {
          return { status: eingereicht.status === 200 ? 409 : eingereicht.status, datensatz: null, vorgang: eingereicht.vorgang, fehler: eingereicht.fehler || eingereicht.vorgang?.hinweis };
        }
        await ablage.schreiben(inStufe(da, { ...da, stufe: freigabe.id, grund: null }));
        return { status: 200, datensatz: await kern.holen(eingereicht.vorgang), vorgang: eingereicht.vorgang, fehler: null };
      }

      const satz = String(grund ?? "").trim().slice(0, 500);
      // Aus der Klärung abgelehnt: den Stand des Vorgangs ändert sein Kern, mit dem Grund (kern/vorgaenge.mjs, `nachNeinAblehnen`).
      if (ziel === abgelehnt?.id && vorgang.status === "in arbeit") {
        if (!satz) return { status: 400, datensatz: null, vorgang, fehler: `Für „${nameVon(ziel)}“ fehlt der Grund.` };
        if (typeof ablehnen !== "function") return { status: 409, datensatz: null, vorgang, fehler: `Unter „${abgelehnt.name}“ steht ein Vorgang, wenn die Freigabe abgelehnt wurde.` };
        const danach = await ablehnen(vorgang.id, wer, satz);
        if (danach.status !== 200) return { status: danach.status, datensatz: null, vorgang: danach.vorgang ?? vorgang, fehler: danach.fehler };
        // Nennt der Grund einen eingeschränkten Betrag, steht er nur in der Notiz, nicht an der Karte.
        await ablage.schreiben(inStufe(da, { ...da, stufe: ziel, grund: danach.vorgang.begruendung ?? danach.vorgang.bemerkung ?? null }));
        await melde(vorgang, "verschoben", wer, { von: aktuell, nach: ziel });
        return { status: 200, datensatz: await kern.holen(danach.vorgang), vorgang: danach.vorgang, fehler: null };
      }
      if (nebenAblauf.has(ziel) && ziel !== abgelehnt?.id && !satz) return { status: 400, datensatz: null, vorgang, fehler: `Für „${nameVon(ziel)}“ fehlt der Grund.` };
      await ablage.schreiben(inStufe(da, { ...da, stufe: ziel, grund: nebenAblauf.has(ziel) ? satz : null }));
      await melde(vorgang, "verschoben", wer, { von: aktuell, nach: ziel, ...(satz ? { grund: satz } : {}) });
      return { status: 200, datensatz: await kern.holen(vorgang), vorgang, fehler: null };
    },

    /**
     * Die Notizen, die `wer` sehen darf (`sieht` aus kern/sicht.mjs): eine Notiz, die sich auf ein eingeschränktes Feld
     * bezieht, nur für den, der es sieht, und für den, der sie schrieb (K37). Ohne `sieht` alle, wie vor K37.
     */
    async notizen(vorgang, { wer = null, sieht = null } = {}) {
      const alle = await ablage.notizen(vorgang.id);
      const sichtbar = sieht ? alle.filter((n) => darfSehen(n, wer, sieht)) : alle;
      return sichtbar.map((n) => ({ ...n, nur_fuer: bezeichnungen(n.nur_fuer) }));
    },

    /** `felder`: die eingeschränkten Felder, auf die sich die Notiz ausdrücklich bezieht; dazu kommt, was `bezugVon` erkennt. */
    async notieren(vorgang, text, von, { felder = [], sieht = () => true } = {}) {
      const satz = String(text ?? "").trim().slice(0, 2000);
      if (!satz) return { status: 400, notiz: null, fehler: "Eine leere Notiz sagt niemandem etwas." };
      const da = await ablage.eines(vorgang.id);
      const nur_fuer = bezugVon(vorgang, { text: satz, ausdruecklich: felder, angaben: da?.angaben ?? {}, sieht });
      const notiz = await ablage.notieren({ vorgang: vorgang.id, von: von || "unbekannt", text: satz, nur_fuer });
      return { status: 201, notiz: { ...notiz, nur_fuer: bezeichnungen(notiz.nur_fuer) }, fehler: null };
    },

    /** Die Anhänge, die `wer` sehen darf, nach derselben Regel wie die Notizen. */
    async anhaenge(vorgang, { wer = null, sieht = null } = {}) {
      const alle = await ablage.anhaenge(vorgang.id);
      const sichtbar = sieht ? alle.filter((a) => darfSehen(a, wer, sieht)) : alle;
      return sichtbar.map((a) => ({ ...a, nur_fuer: bezeichnungen(a.nur_fuer) }));
    },

    /** Ein Anhang mit Bytes, oder `null`, auch wenn `wer` ihn nicht sehen darf: dann gibt es ihn für ihn nicht. */
    async anhang(vorgang, id, { wer = null, sieht = null } = {}) {
      const anhang = await ablage.anhang(vorgang.id, id);
      if (anhang && sieht && !darfSehen(anhang, wer, sieht)) return null;
      return anhang;
    },

    async anhaengen(vorgang, { name, typ, inhalt, art = null, felder = [], fuerAlle = false }, von, { sieht = () => true, aendert = () => true } = {}) {
      // Nennt der Plan Anhänge (Fotos, Frachtbrief), kommen sie auch dazu, während entschieden wird: wer entscheidet, stützt
      // sich darauf, und eine Datei, die erst später kommt, hält niemand an (Fremdtests 13 und 14 nach K35). Sonst nicht.
      const planAnhaenge = formular.anhaenge ?? [];
      if (vorgang.status === "wartet" && !planAnhaenge.length) return { status: 409, anhang: null, fehler: `Über Vorgang ${vorgang.id} wird gerade entschieden; ein Anhang kommt danach dazu.` };
      if (!ANHANG_TYPEN.has(typ)) return { status: 415, anhang: null, fehler: "Angehängt werden Bilder (JPEG, PNG, WebP, GIF) und PDF." };
      if (!inhalt?.length) return { status: 400, anhang: null, fehler: "Die Datei war leer." };
      const gewollt = art ? planAnhaenge.find((a) => a.name === art) : null;
      if (art && !gewollt) return { status: 400, anhang: null, fehler: `Einen Anhang „${art}“ kennt dieses Formular nicht.` };
      if (gewollt && !aendert(gewollt.name)) return { status: 403, anhang: null, fehler: `„${gewollt.bezeichnung}“ legt nur dazu, wer laut Plan dafür zuständig ist.` };
      const roh = String(name || "Anhang").replace(/[\\/\0]/g, "_");
      // Die Art steht vorn im Namen („Frachtbrief: scan.pdf“): daran erkennt die App einen Pflichtanhang.
      const sauber = (gewollt && !roh.toLowerCase().startsWith(`${gewollt.bezeichnung.toLowerCase()}:`) ? `${gewollt.bezeichnung}: ${roh}` : roh).slice(0, 200);
      // Ein Anhang, dessen Art oder Name ein eingeschränktes Feld nennt („Kostenvoranschlag“), oder der in einer Stufe mit
      // eingeschränkter Sicht dazukommt, ist nur für den, der das Feld sieht (K37, Fremdtest 12 nach K36, Runde 4).
      const nur_fuer = anhangBezug(roh, typ, { art: gewollt, felder, sieht, fuerAlle });
      const anhang = await ablage.anhaengen({ vorgang: vorgang.id, name: sauber, typ, inhalt, von: von || "unbekannt", nur_fuer });
      // Fehlte nach dem Ja nur noch dieser Anhang (Pflicht „vor der Entscheidung“), geht der Vorgang jetzt weiter.
      if (vorgang.status === "angabe fehlt") await nachgetragen(vorgang);
      return { status: 201, anhang: { ...anhang, nur_fuer: bezeichnungen(anhang.nur_fuer) }, fehler: null };
    },

    /** Die eingeschränkten Felder, auf die sich eine Begründung bezieht, die in der Stufe `flow` entstand (für den Mitschreiber). */
    bezugDerBegruendung(flow, text, angaben = {}) {
      const namen = new Set(Object.keys(eingeschraenkt ?? {}));
      return [...new Set([...(bezug?.felderDesTextes?.(flow, text) ?? bezug?.felderDerStufe(flow) ?? []), ...erwaehnteFelder(text, { felder: formular.felder ?? [], sicht: eingeschraenkt, angaben })])].filter((name) => namen.has(name));
    },

    async entfernen(vorgang, id, { wer = null, sieht = null } = {}) {
      if (!darfAendern(vorgang)) return { status: 409, fehler: `Vorgang ${vorgang.id} ist eingereicht; seine Anhänge bleiben.` };
      // In der Klärung, solange ein früheres Ja gilt, bleibt auch, worauf es sich stützte: der Kostenvoranschlag, das Foto.
      if (fruehesJaBleibt(vorgang)) return { status: 409, fehler: `Die Anhänge von Vorgang ${vorgang.id} bleiben: die Stufe davor hat den Fall so genehmigt, und ihr Ja gilt weiter. Ein neuer Anhang kommt dazu.` };
      if (sieht && !(await kern.anhang(vorgang, id, { wer, sieht }))) return { status: 404, fehler: `Anhang ${id} gibt es an Vorgang ${vorgang.id} nicht.` };
      return (await ablage.entfernen(vorgang.id, id)) ? { status: 200, fehler: null } : { status: 404, fehler: `Anhang ${id} gibt es an Vorgang ${vorgang.id} nicht.` };
    },
  };
  return kern;
}
