/**
 * Zwei Abschnitte des Plans, aus denen das Kit Code der App schreibt: „Stände am Board“ (die Spalten des Boards,
 * `backend/kern/stufen.mjs`) und „Sicht je Feld“ (wer welches Feld sieht und ändert, `backend/kern/sicht.mjs`).
 *
 * Bis 0.106.0 kamen beide aus der Vorlage: das Board hatte immer Entwurf, Freigabe, Freigegeben, Erledigt, und jedes
 * Feld sah jeder mit Zugang. In allen drei Fremdtests der Runde 4 nach K34 fehlte genau das: „Kosten sehen nur Büro,
 * Qualitätsbeauftragte und Inhaber“ stand im Blatt und nirgends in der App, und ein „Behoben“ oder „Geliefert“ am Board
 * wäre Handarbeit im App-Code gewesen.
 *
 * Wie beim Formular („Felder je Formular“, `lib/formular.mjs`) ist der Plan die Quelle: `--plan-aktiv` und `--formular`
 * schreiben die Dateien der App, `--build` hält an, solange beide auseinanderliegen. Reine Funktionen, bis auf das Lesen
 * und Schreiben der Dateien der App.
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { t } from "./i18n.mjs";
import { slug } from "./felder.mjs";
import { arbeitstageAusWann, fristAusWann } from "./process.mjs";

export const STUFEN_DATEI = join("backend", "kern", "stufen.mjs");
export const SICHT_DATEI = join("backend", "kern", "sicht.mjs");
export const STAENDE_KOPF = { de: "Stände am Board", en: "States on the board" };
export const SICHT_KOPF = { de: "Sicht je Feld", en: "Visibility per field" };

// „nicht gesagt, siehe Offen“ ist wie leer: sonst würden „nicht gesagt“ und „siehe Offen“ zwei Rollen (Fremdtest 11 nach K35).
const leer = (x) => /^\s*(?:-+|\u2013|\u2014|n\/a|)?\s*$/i.test(String(x ?? "")) || /^\s*(?:nicht gesagt|not said|offen|open)\b/i.test(String(x ?? ""));
const flach = (x) =>
  String(x ?? "")
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Die Zeilen unter einer Überschrift des Plans: Tabellenzeilen (ohne Kopf und Trenner) und Spiegelstriche. */
function abschnitt(planText, koepfe) {
  const zeilen = String(planText).split("\n");
  const start = zeilen.findIndex((z) => /^##\s/.test(z) && koepfe.includes(z.replace(/^##\s+/, "").trim()));
  if (start < 0) return null;
  let ende = zeilen.findIndex((z, i) => i > start && /^##\s/.test(z));
  if (ende < 0) ende = zeilen.length;
  const teil = zeilen.slice(start + 1, ende);
  const reihen = teil
    .filter((z) => /^\s*\|/.test(z))
    .map((z) => z.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim()));
  const tabelle = reihen.filter((r, i) => i > 0 && !r.every((c) => /^:?-{2,}:?$/.test(c)));
  const striche = teil.map((z) => z.match(/^\s*[-*]\s+(.*\S)\s*$/)?.[1]).filter(Boolean);
  return { tabelle, striche, text: teil.join("\n") };
}

// --- Stände am Board ---------------------------------------------------------------------------------------------

/** Die Art einer Spalte aus den Worten der Spalte „Art“. */
function artVon(wort) {
  const w = flach(wort);
  if (/^(?:anfang|start|beginn|erster?)\b/.test(w)) return "anfang";
  if (/^(?:freigabe|entscheidung|approval|decision)\b/.test(w)) return "freigabe";
  if (/^(?:abgelehnt|ablehnung|rejected)\b/.test(w)) return "abgelehnt";
  if (/^(?:daneben|neben|aside|beside)\b/.test(w)) return "daneben";
  if (/^(?:danach|nach|after|weiter|ende|end|schluss)\b/.test(w)) return "danach";
  return null;
}

/**
 * Wohin ein Nein in dieser App führt, aus `BEI_NEIN` in `backend/kern/weiter.mjs`: `{ klaeren, ablehnen, ausKlaerung }`, oder `null`
 * ohne lesbaren Block. `klaeren`: ein Nein gibt den Fall zurück in Arbeit; `ablehnen`: ein Nein (oder ein Nein-Ausgang)
 * legt ihn unter Abgelehnt.
 */
export function neinWege(dir) {
  const datei = join(dir, "backend", "kern", "weiter.mjs");
  if (!existsSync(datei)) return null;
  const m = readFileSync(datei, "utf8").match(/^export const BEI_NEIN = \{([\s\S]*?)^\};/m);
  if (!m) return null;
  const werte = [...m[1].matchAll(/^\s*[A-Za-z0-9_]+\s*:\s*"([^"]*)"/gm)].map((x) => x[1]);
  // Aus der Klärung führt ein Weg nach „Abgelehnt“, mit Grund (ab Kit 0.125.0, `klaerungAblehnbar` in server.mjs): dann braucht es die
  // Spalte, auch wenn kein Nein selbst ablehnt (Fremdtests 13 und 15 nach K38).
  const server = join(dir, "backend", "server.mjs");
  const ausKlaerung = werte.includes("klaeren") && existsSync(server) && /klaerungAblehnbar:\s*true/.test(readFileSync(server, "utf8"));
  return { klaeren: werte.includes("klaeren"), ausKlaerung, ablehnen: ausKlaerung || werte.some((w) => w === "abgelehnt" || w.startsWith("ausgang:")) };
}

/**
 * Die Stände aus dem Plan: `{ staende: { ablauf, aus }, fehler, hinweise }`, `staende` `null` ohne Tabelle (dann bleiben
 * die der App). Eine Zeile je Spalte, in der Reihenfolge des Ablaufs, Spalten „Stand“, „Art“, „Was dort geschieht“.
 * Genau eine Freigabe im Ablauf (dort entscheidet die Stufe), davor der Anfang, danach mindestens eine Spalte (dorthin
 * rückt ein entschiedener Vorgang von selbst); daneben genau eine „abgelehnt“.
 */
export function staendeAusPlan(planText, { bisher = null, wege = null, felder = null } = {}) {
  const teil = abschnitt(planText, [STAENDE_KOPF.de, STAENDE_KOPF.en]);
  const ergebnis = { staende: null, fehler: [], hinweise: [] };
  if (!teil || !teil.tabelle.length) return ergebnis;
  const ablauf = [];
  const aus = [];
  const ids = new Set();
  // Eine Kennung bleibt, wie sie war, wenn die Spalte schon so hieß: sie steht in der Datenbank.
  const alteId = (name) => [...(bisher?.ablauf ?? []), ...(bisher?.aus ?? [])].find((s) => s.name === name)?.id ?? null;
  for (const [name, artWort, was, zieherZelle, erstZelle, fristZelle] of teil.tabelle) {
    if (leer(name)) continue;
    const art = artVon(artWort);
    const sauber = String(name).replace(/\*\*/g, "").trim();
    if (!art) {
      ergebnis.fehler.push(
        t(
          `"${sauber}": the kind "${artWort}" is not known. Write start, approval, after, aside or rejected.`,
          `„${sauber}“: die Art „${artWort}“ ist nicht bekannt. Schreib Anfang, Freigabe, danach, daneben oder abgelehnt.`
        )
      );
      continue;
    }
    let id = alteId(sauber) ?? (slug(sauber) || `stand_${ids.size + 1}`);
    if (ids.has(id)) {
      ergebnis.fehler.push(t(`The state "${sauber}" stands twice.`, `Der Stand „${sauber}“ steht zweimal.`));
      continue;
    }
    ids.add(id);
    const eintrag = { id, name: sauber, ...(leer(was) ? {} : { was: String(was).trim() }) };
    // Wer einen Fall in diese Spalte zieht, und was dafür eingetragen sein muss (Fremdtests 12 und 13 nach K35: jeder mit
    // Zugang zog nach „Erledigt“, auch ohne die Bestätigung des Mieters). Nur hinter der Freigabe und daneben: in die
    // Freigabe kommt ein Fall durch Einreichen, nach „abgelehnt“ durch ein Nein.
    // Je Weg ein anderer Mensch: „Objektleitung bei Nachreinigung; Buchhaltung bei Gutschrift“ (Fremdtest 14 nach K36). Dann
    // zieht je Ausgang nur seine Rolle; ein Teil ohne „bei“ gilt für jeden Weg.
    const teileBei = leer(zieherZelle) ? [] : String(zieherZelle).split(/\s*;\s*/).map((teil) => teil.match(/^(.+?)\s+(?:bei|for|on)\s+(.+)$/i)).filter(Boolean);
    const zieherBei = {};
    for (const [, rollen, wege] of teileBei) {
      for (const weg of String(wege).split(/\s*,\s*|\s+(?:und|oder|and|or)\s+/)) {
        const w = weg.replace(/^[„"]|[“"]$/g, "").trim();
        if (w) zieherBei[w] = [...new Set([...(zieherBei[w] ?? []), ...rollenAus(rollen)])];
      }
    }
    const zelleOhneBei = ohneWeg(zieherZelle);
    const zieher = rollenAus(zelleOhneBei).filter((r) => !/^(?:jede[rsm]?|alle|everybody|anyone)$/i.test(r));
    if (zieher.length && (art === "danach" || art === "daneben")) eintrag.ziehen = zieher;
    if (Object.keys(zieherBei).length && (art === "danach" || art === "daneben")) eintrag.ziehenBei = zieherBei;
    if (!leer(erstZelle) && (art === "danach" || art === "daneben")) {
      const worte = String(erstZelle).split(/\s*[,;]\s*|\s+(?:und|and)\s+/).map((w) => w.replace(/^[„"]|[“"]$/g, "").trim()).filter((w) => w && !leer(w));
      const namen = [];
      for (const w of worte) {
        const f = flach(w);
        const treffer = (felder ?? []).find((x) => flach(x.bezeichnung) === f || flach(x.name) === f) ?? (felder ?? []).find((x) => flach(x.bezeichnung).includes(f) || (f.length >= 5 && f.includes(flach(x.bezeichnung))));
        if (treffer) namen.push(treffer.name);
        else if (felder) {
          ergebnis.fehler.push(
            t(
              `"${sauber}": "${w}" under "only when entered" is no field of the form. Name it like the form does.`,
              `„${sauber}“: „${w}“ unter „Erst wenn eingetragen“ ist kein Feld des Formulars. Nenn es wie das Formular.`
            )
          );
        }
      }
      if (namen.length) eintrag.erstWenn = [...new Set(namen)];
    }
    // „Frist“: bis wann ein Fall aus dieser Spalte weiter sein soll, ab dem Tag, an dem er hineinkam (Fremdtests 11 bis 14 nach K38).
    // In der Freigabe gilt die Frist der Stufe aus dem Blatt.
    if (!leer(fristZelle)) {
      const tage = arbeitstageAusWann(fristZelle);
      const minuten = tage === null ? fristAusWann(fristZelle) : null;
      if (!["danach", "daneben", "abgelehnt"].includes(art)) {
        ergebnis.hinweise.push(t(`"${sauber}": a deadline counts only after the decision or beside; for the stage it comes from the process sheet.`, `„${sauber}“: eine Frist zählt am Board nur nach der Entscheidung und daneben; für die Stufe kommt sie aus dem Prozessblatt.`));
      } else if (tage !== null) eintrag.frist = { arbeitstage: tage };
      else if (minuten) eintrag.frist = { minuten };
      else ergebnis.fehler.push(t(`"${sauber}": the deadline "${String(fristZelle).trim()}" is not readable. Write "3 Arbeitstage", "2 Stunden" or "eine Woche".`, `„${sauber}“: die Frist „${String(fristZelle).trim()}“ ist nicht lesbar. Schreib „3 Arbeitstage“, „2 Stunden“ oder „eine Woche“.`));
    }
    if (art === "freigabe") eintrag.freigabe = true;
    if (art === "abgelehnt") eintrag.abgelehnt = true;
    (art === "daneben" || art === "abgelehnt" ? aus : ablauf).push({ ...eintrag, art });
  }
  // Was ein Nein in dieser App tut, braucht seine Spalte, und eine Spalte, in die nichts führt, steht nur leer da
  // (Fremdtest 11, 12, 13 und 14 nach K35, Runde 2: ohne Spalte daneben stand der Fall nach dem Nein wieder im Entwurf,
  // „Abgelehnt“ blieb leer, weil kein Nein ablehnt).
  // Die Spalte der Klärung: daneben, und ihr Name oder ihr Satz sagt Klärung oder Nein. Nur dorthin legt die App einen Fall
  // nach dem Nein, und von Hand zieht niemand hinein (Fremdtest 12, 13 und 14 nach K35, Runde 3: der Fall stand unter
  // „Zurückgestellt“, und „In Klärung“ ließ sich schon aus dem Entwurf erreichen).
  const klaerungsWort = /kl[äa]r|clarif|nein|no|zurückgegeben|returned/i;
  if (wege?.klaeren) {
    const da = aus.find((s) => s.art === "daneben" && (klaerungsWort.test(s.name) || klaerungsWort.test(s.was ?? "")));
    if (da) da.klaerung = true;
    else {
      const name = t("In clarification", "In Klärung");
      aus.unshift({ id: alteId(name) ?? "in_klaerung", name, klaerung: true, was: t("back after a no, with the reason; resubmitted it goes to the stage again", "nach einem Nein zurück in Arbeit, mit dem Grund; neu eingereicht geht der Fall wieder an die Stufe"), art: "daneben", vomKit: true });
      ergebnis.hinweise.push(t(`After a no the case goes back for clarification; the plan has no column beside for it, so the kit adds "${name}".`, `Nach einem Nein geht der Fall zur Klärung zurück; der Plan hat dafür keine Spalte daneben, das Kit setzt „${name}“ dazu.`));
    }
  }
  if (wege?.ausKlaerung && !aus.some((s) => s.abgelehnt)) {
    const name = t("Rejected", "Abgelehnt");
    aus.push({ id: alteId(name) ?? "abgelehnt", name, abgelehnt: true, was: t("rejected, from the clarification too, with the reason", "abgelehnt, auch aus der Klärung, mit dem Grund"), art: "abgelehnt", vomKit: true });
    ergebnis.hinweise.push(t(`From the clarification a case can be rejected, with a reason; the plan has no column for it, so the kit adds "${name}".`, `Aus der Klärung lässt sich ein Fall ablehnen, mit Grund; der Plan hat dafür keine Spalte, das Kit setzt „${name}“ dazu.`));
  }
  if (wege && !wege.ablehnen) {
    for (const s of aus.filter((x) => x.abgelehnt)) {
      aus.splice(aus.indexOf(s), 1);
      ergebnis.hinweise.push(t(`No no in this app rejects a case, so the column "${s.name}" would stay empty; the board leaves it out.`, `Kein Nein in dieser App lehnt einen Fall ab, die Spalte „${s.name}“ bliebe leer; das Board lässt sie weg.`));
    }
  }
  const freigaben = ablauf.filter((s) => s.freigabe);
  if (freigaben.length !== 1) {
    ergebnis.fehler.push(
      t(
        `Exactly one column has the kind "approval" (there the stage decides); here ${freigaben.length}.`,
        `Genau eine Spalte hat die Art „Freigabe“ (dort entscheidet die Stufe); hier ${freigaben.length}.`
      )
    );
  }
  const i = ablauf.findIndex((s) => s.freigabe);
  if (i === 0) ergebnis.fehler.push(t("Before the approval stands the start, where a case is created.", "Vor der Freigabe steht der Anfang, in dem ein Vorgang angelegt wird."));
  if (i >= 0 && i === ablauf.length - 1) {
    ergebnis.fehler.push(t("After the approval at least one column follows: there a decided case moves by itself.", "Nach der Freigabe kommt mindestens eine Spalte: dorthin rückt ein entschiedener Vorgang von selbst."));
  }
  if (ablauf.some((s, k) => s.art === "anfang" && k > i && i >= 0)) ergebnis.fehler.push(t("The start stands before the approval.", "Der Anfang steht vor der Freigabe."));
  if (!(wege && !wege.ablehnen) && aus.filter((s) => s.abgelehnt).length !== 1) {
    ergebnis.fehler.push(
      t(
        `Exactly one column beside has the kind "rejected" (there a rejected case stands, with the reason); here ${aus.filter((s) => s.abgelehnt).length}.`,
        `Genau eine Spalte daneben hat die Art „abgelehnt“ (dort steht ein abgelehnter Vorgang, mit dem Grund); hier ${aus.filter((s) => s.abgelehnt).length}.`
      )
    );
  }
  if (ablauf.length + aus.length > 10) ergebnis.hinweise.push(t("More than ten columns: on a laptop the board then scrolls sideways.", "Mehr als zehn Spalten: am Laptop läuft das Board dann seitwärts."));
  const ohneArt = (s) => {
    const { art, vomKit, ...rest } = s;
    return rest;
  };
  ergebnis.staende = { ablauf: ablauf.map(ohneArt), aus: aus.map(ohneArt) };
  return ergebnis;
}

/** Die Stände, wie sie in der App liegen (`export const STUFEN = {…}`), oder `null`. */
export function appStaende(dir) {
  const datei = join(dir, STUFEN_DATEI);
  if (!existsSync(datei)) return null;
  const text = readFileSync(datei, "utf8");
  const m = text.match(/^export const STUFEN = (\{[\s\S]*?^\});/m);
  if (!m) return null;
  try {
    // Die eigene Datei der App, ein Objekt aus Zeichenketten und Wahrheitswerten.
    return new Function(`return (${m[1]});`)();
  } catch {
    return null;
  }
}

/** Die Stände in die App schreiben: der Block `STUFEN` in `backend/kern/stufen.mjs`, der Kopf der Datei bleibt. */
export function staendeSchreiben(dir, staende, quelle) {
  const datei = join(dir, STUFEN_DATEI);
  if (!existsSync(datei)) return false;
  const zeile = (s) =>
    `    { id: ${JSON.stringify(s.id)}, name: ${JSON.stringify(s.name)}${s.freigabe ? ", freigabe: true" : ""}${s.abgelehnt ? ", abgelehnt: true" : ""}${s.klaerung ? ", klaerung: true" : ""}${s.ziehen?.length ? `, ziehen: ${JSON.stringify(s.ziehen)}` : ""}${s.ziehenBei ? `, ziehenBei: ${JSON.stringify(s.ziehenBei)}` : ""}${s.erstWenn?.length ? `, erstWenn: ${JSON.stringify(s.erstWenn)}` : ""}${s.frist ? `, frist: ${JSON.stringify(s.frist)}` : ""} },${s.was ? ` // ${s.was.replace(/\s+/g, " ")}` : ""}`;
  const block = [
    "export const STUFEN = {",
    `  // Aus dem Plan ${quelle}, Abschnitt „${STAENDE_KOPF.de}“: --plan-aktiv und --formular schreiben ihn, --build hält beide zusammen.`,
    "  ablauf: [",
    ...staende.ablauf.map(zeile),
    "  ],",
    "  aus: [",
    ...staende.aus.map(zeile),
    "  ],",
    "};",
  ].join("\n");
  const text = readFileSync(datei, "utf8");
  writeFileSync(datei, text.replace(/^export const STUFEN = \{[\s\S]*?^\};/m, block));
  return true;
}

/** Wo die Stände der App vom Plan abweichen, je Unterschied ein Satz. */
export function staendeAbweichungen(plan, app) {
  if (!plan) return [];
  if (!app) return [t(`The app has no readable ${STUFEN_DATEI}.`, `Die App hat keine lesbare ${STUFEN_DATEI}.`)];
  const form = (x) => JSON.stringify({ ablauf: (x.ablauf ?? []).map((s) => [s.name, Boolean(s.freigabe)]), aus: (x.aus ?? []).map((s) => [s.name, Boolean(s.abgelehnt)]) });
  const regeln = (x) => JSON.stringify([...(x.ablauf ?? []), ...(x.aus ?? [])].map((s) => [s.name, s.ziehen ?? [], s.ziehenBei ?? {}, s.erstWenn ?? [], s.frist ?? null]));
  if (form(plan) === form(app) && regeln(plan) !== regeln(app)) {
    return [t(`Who drags into which column, what must be entered first, or the deadline differs from the plan (${STUFEN_DATEI}).`, `Wer in welche Spalte zieht, was vorher eingetragen sein muss, oder die Frist weicht vom Plan ab (${STUFEN_DATEI}).`)];
  }
  if (form(plan) === form(app)) return [];
  const namen = (x) => [...(x.ablauf ?? []).map((s) => s.name), "|", ...(x.aus ?? []).map((s) => s.name)].join(", ").replace(", |, ", " · daneben: ").replace(/, \|$/, "");
  return [t(`The board has ${namen(app)}; the plan says ${namen(plan)}.`, `Das Board hat ${namen(app)}; der Plan sagt ${namen(plan)}.`)];
}

/** Wer laut Text nichts in der App sieht („Mechaniker sehen nichts in der App“, „Fahrer bekommen keinen Zugang“): dem gibt niemand sie frei. */
export function ohneZugangAusText(text) {
  const out = [];
  for (const satz of String(text ?? "").replace(/\*\*/g, "").split(/(?<=[.;])\s+|[\n|;]/)) {
    const m = satz.match(/^\s*(?:[-*]\s*)?(.{3,80}?)\s+(?:sieht|sehen|bekommt|bekommen|hat|haben)\s+(?:(?:in|von) der App\s+|dort\s+)?(?:gar\s+)?(?:nichts(?=\s*(?:$|[.,:)]|in der App|davon|von der App|zu sehen))|keinen Zugang\b|die App nicht\b)/i) ?? satz.match(/^\s*(?:[-*]\s*)?(.{3,80}?)\s+(?:sees?|gets?|have|has)\s+(?:nothing in the app|no access)\b/i);
    if (!m) continue;
    const wer = m[1].split(/\b(?:sieht|sehen|sees|see)\b[^,]*,\s*/i).at(-1).replace(/^.*:\s*/, "").replace(/^(?:und|aber|and|but)\s+/i, "");
    if (/^(?:wer|er|sie|es|niemand|jeder|who|nobody|man)\b|\bnicht\b/i.test(wer)) continue;
    for (const r of rollenAus(wer)) if (r.length <= 40 && !out.includes(r)) out.push(r);
  }
  return out;
}

/** Rollen, die laut Text jede Akte sehen: „Technik und Sachbearbeitung sehen alles“ zu Technik, Sachbearbeitung. */
export function alleAusText(text) {
  const out = [];
  for (const satz of String(text ?? "").split(/(?<=[.;])\s+|\n/)) {
    const m = satz.match(/^\s*(?:-\s*)?(.+?)\s+(?:sieht|sehen)\s+(?:auch\s+)?(?:alle|alles)\b(?!\s+(?:Felder|Beträge|Betrage))/i) ?? satz.match(/^\s*(?:-\s*)?(.+?)\s+(?:sees|see)\s+(?:all|every|everything)\b/i);
    if (!m || /\bnur\b|\bonly\b|\bnicht\b|\bniemand\b|\bjeder\b|\balle\b/i.test(m[1])) continue;
    for (const r of rollenAus(m[1])) if (!out.includes(r)) out.push(r);
  }
  return out;
}

/**
 * Der Entwurf des Abschnitts aus dem Blatt, für `--new --prozess`: der Anfang, die Spalte der ersten Stufe, eine Spalte
 * für den entschiedenen Fall (nach einer Weiche „Entschieden“), Erledigt, daneben Zurückgestellt und Abgelehnt. Was nach
 * der Entscheidung am Board geschieht, sagen die Schritte des Blattes; sie stehen darunter als Vorschlag fürs Interview.
 */
export function staendeEntwurf({ ersteStufe, wer = null, weiche = false, danach = [], erledigt = null, klaeren = false }) {
  const de = t("en", "de") === "de";
  const kopf = de ? "| Stand | Art | Was dort geschieht | Wer zieht hierher | Erst wenn eingetragen | Frist |" : "| State | Kind | What happens there | Who drags here | Only when entered | Deadline |";
  const zeilen = de
    ? [
        "| Entwurf | Anfang | angelegt, noch nicht eingereicht | - | - |",
        `| ${ersteStufe || "Freigabe"} | Freigabe | ${wer ? `${wer} entscheidet` : "die Stufe entscheidet"} | - | - |`,
        `| ${weiche ? "Entschieden" : "Freigegeben"} | danach | ${weiche ? "entschieden; es geht weiter wie nach dem gewählten Ausgang" : "freigegeben, die Arbeit danach beginnt"} | - | - |`,
        `| Erledigt | danach | ${erledigt ? String(erledigt).replace(/\|/g, "/").replace(/\s+/g, " ") : "fertig"} | - | - |`,
        klaeren ? "| In Klärung | daneben | nach einem Nein zurück in Arbeit, mit dem Grund | - | - |" : "| Zurückgestellt | daneben | ruht, mit Grund | - | - |",
        "| Abgelehnt | abgelehnt | abgelehnt, mit der Begründung | - | - |",
      ]
    : [
        "| Draft | start | created, not submitted yet | - | - |",
        `| ${ersteStufe || "Approval"} | approval | ${wer ? `${wer} decides` : "the stage decides"} | - | - |`,
        `| ${weiche ? "Decided" : "Approved"} | after | ${weiche ? "decided; it goes on as after the chosen outcome" : "approved, the work after it begins"} | - | - |`,
        `| Done | after | ${erledigt ? String(erledigt).replace(/\|/g, "/").replace(/\s+/g, " ") : "finished"} | - | - |`,
        klaeren ? "| In clarification | aside | back after a no, with the reason | - | - |" : "| On hold | aside | resting, with a reason | - | - |",
        "| Rejected | rejected | rejected, with the reason | - | - |",
      ];
  const vorschlag = danach.length
    ? de
      ? `\n\nNach der Entscheidung tut das Haus laut Blatt: ${danach.join("; ")}. Soll einer dieser Schritte eine eigene Spalte bekommen (etwa „Gemeldet“, „Behoben“, „Geliefert“), kommt sie als Zeile mit der Art „danach“ vor Erledigt; das fragt das Interview.`
      : `\n\nAfter the decision the house does, by the sheet: ${danach.join("; ")}. Should one of these steps get a column of its own, it comes as a row of kind "after" before Done; the interview asks.`
    : "";
  return [
    de
      ? "Eine Zeile je Spalte des Boards, in der Reihenfolge des Ablaufs. Art: „Anfang“ (dort wird angelegt), „Freigabe“ (genau eine: dort entscheidet die Stufe, über sie hinaus kommt ein Vorgang nur durch die Entscheidung), „danach“ (dorthin rückt ein entschiedener Vorgang, die erste von selbst, die weiteren zieht ein Mensch), „daneben“ (neben dem Ablauf, mit Grund) und „abgelehnt“ (genau eine daneben). „Wer zieht hierher“: die Rollen, die einen Fall in diese Spalte ziehen dürfen (ihre Konten unter „Sicht je Feld“), „-“ heißt jeder mit Zugang; je Weg verschieden mit „bei“ und dem Ausgang: „Objektleitung bei Nachreinigung; Buchhaltung bei Gutschrift“. „Erst wenn eingetragen“: die Felder, ohne die kein Fall in diese Spalte kommt (etwa „Bestätigung des Mieters“ vor „Erledigt“); sie werden erst nach der Entscheidung eingetragen. Beides nur bei „danach“ und „daneben“. „Frist“: bis wann ein Fall aus dieser Spalte weiter sein soll („3 Arbeitstage“), auch bei „abgelehnt“; danach trägt die Karte „überfällig“, „-“ heißt keine. Jede Stufe, die nach der ersten entscheidet, bekommt am Board von selbst eine Spalte gleich hinter der Freigabe. Das Kit schreibt daraus das Board (backend/kern/stufen.mjs)."
      : "One row per column of the board, in the order of the process. Kind: \"start\" (cases are created there), \"approval\" (exactly one: the stage decides there, past it a case comes only by the decision), \"after\" (a decided case moves there, the first by itself, the others a person drags), \"aside\" (beside the process, with a reason) and \"rejected\" (exactly one aside). \"Who drags here\": the roles allowed to drag a case into this column (their accounts under \"Visibility per field\"), \"-\" means everybody with access; different per way with \"bei\" and the outcome: \"Objektleitung bei Nachreinigung; Buchhaltung bei Gutschrift\". \"Only when entered\": the fields without which no case comes into this column (say \"confirmation of the tenant\" before \"Done\"); they are entered only after the decision. Both only for \"after\" and \"aside\". \"Deadline\": by when a case should have left this column (\"3 Arbeitstage\"), for \"rejected\" too; after it the card says \"overdue\", \"-\" means none. Every stage that decides after the first gets a column of its own on the board, right behind the approval. The kit writes the board from it (backend/kern/stufen.mjs).",
    "",
    kopf,
    "| --- | --- | --- | --- | --- | --- |",
    ...zeilen.map((z) => `${z} - |`),
  ].join("\n") + vorschlag;
}

// --- Sicht je Feld -----------------------------------------------------------------------------------------------

/** Rollen aus einer Zelle: „Büro, Qualitätsbeauftragte und Inhaber“ zu drei Rollen. */
/** Die Zelle „Wer zieht hierher“ ohne die Wege: „Objektleitung bei Nachreinigung; Buchhaltung bei Gutschrift“ zu den Rollen. */
export function ohneWeg(zelle) {
  return leer(zelle) ? zelle : String(zelle).split(/\s*;\s*/).map((teil) => teil.replace(/\s+(?:bei|for|on)\s+.+$/i, "")).join("; ");
}

export function rollenAus(zelle) {
  if (leer(zelle)) return [];
  return String(zelle)
    .replace(/\([^)]*\)/g, " ")
    .split(/\s*[,;/]\s*|\s+(?:und|oder|sowie|and|or)\s+/)
    .map((x) => x.replace(/^(?:nur|only|die|der|das|the)\s+/i, "").replace(/[.\s]+$/, "").trim())
    .filter((x) => x && !/^(?:nur|only)$/i.test(x));
}

/** Die Konten einer Rolle aus ihrer Zeile: `null` offen, sonst `{ konten }`, `{ rolle: "admin" }`, `{ alle: true }`, `{ zugeordnet: true }` oder `{ stufe }`. */
function kontenWert(antwort) {
  const a = String(antwort ?? "").replace(/^(?:Annahme|Assumption):\s*/i, "").replace(/\s*\((?:fragt|asks)[^)]*\)\s*$/i, "").replace(/[.\s]+$/, "").trim();
  if (!a || /^(?:offen|open)\b/i.test(a)) return null;
  if (/^(?:alle|jeder|jede|all|everybody|anyone)\b/i.test(a)) return { alle: true };
  // „die Zugeordneten“: wer die Akte des Falls über seine Zuordnung sieht (Muster 7), die Objektleitung des Objekts, nicht ein Konto
  // für alle (Fremdtest 14 nach K38).
  if (/^(?:(?:die |der |the )?zugeordneten?|(?:the )?assigned(?: accounts)?|wer (?:der akte |ihr |ihm )?zugeordnet ist)$/i.test(a)) return { zugeordnet: true };
  if (/^(?:admin|administrator(?:en)?|die administratoren|the administrators)$/i.test(a)) return { rolle: "admin" };
  const stufe = a.match(/^(?:wie (?:die )?)?(?:stufe|like (?:the )?stage|stage)\s+[„"]?(.+?)[“"]?$/i)?.[1];
  if (stufe) return { stufe: stufe.trim() };
  const konten = a
    .replace(/\([^)]*\)/g, " ")
    .split(/\s*[,;]\s*|\s+(?:und|oder|and|or)\s+/)
    .map((x) => x.trim().replace(/^[„"']|[“"']$/g, ""))
    .filter((x) => /^[A-Za-z0-9._@-]{1,100}$/.test(x));
  return konten.length ? { konten } : { fehler: a };
}

/**
 * Die Sicht aus dem Plan, gegen die Felder des Formulars: `{ regeln, rollen, offen, fehler, hinweise }`. `regeln` je
 * Feldname `{ sehen, aendern }` (Rollen), `rollen` je Rolle ihr Wert, `offen` die Rollen ohne Konten. Ein Feld der
 * Tabelle, das nicht im Formular steht, ist ein Hinweis, kein Fehler: dann ist nichts zu verbergen. `null` ohne Tabelle.
 */
export function sichtAusPlan(planText, felder = [], anhaenge = []) {
  const teil = abschnitt(planText, [SICHT_KOPF.de, SICHT_KOPF.en]);
  // „- Alle Akten sehen: Sachbearbeitung“: Rollen, die in Muster 7 jede Akte sehen, ohne zugeordnet zu sein und ohne eine
  // Stufe zu entscheiden (Fremdtest 12 nach K35: „Technik und Sachbearbeitung sehen alles“, Herr Vogt sah kein Haus).
  const alleZeile = (teil?.striche ?? []).map((x) => x.match(/^(?:Alle Akten sehen|See every file)\s*:\s*(.*)$/i)?.[1]).find((x) => x !== undefined);
  const alleAkten = alleZeile === undefined ? [] : rollenAus(alleZeile);
  // Wer in eine Spalte des Boards zieht („Wer zieht hierher“ unter „Stände am Board“): diese Rollen brauchen ihre Konten hier.
  const staende = abschnitt(planText, [STAENDE_KOPF.de, STAENDE_KOPF.en]);
  const zieher = [...new Set((staende?.tabelle ?? []).flatMap((r) => (["danach", "daneben"].includes(artVon(r[1])) ? rollenAus(ohneWeg(r[3])) : [])).filter((r) => !/^(?:jede[rsm]?|alle|everybody|anyone)$/i.test(r)))];
  if (!teil && !zieher.length) return null;
  if (teil && !teil.tabelle.filter(([f]) => !leer(f)).length && !alleAkten.length && !zieher.length) return null;
  const regeln = {};
  const hinweise = [];
  const fehler = [];
  const genannt = new Set();
  for (const [feld, sehen, aendern] of teil?.tabelle ?? []) {
    if (leer(feld)) continue;
    const wort = String(feld).replace(/\*\*/g, "").trim();
    const f = flach(wort);
    // Erst genau, dann enthalten: „Schadenswert“ trifft „Geschätzter Schadenswert“, „Kosten“ jedes Feld mit Kosten.
    let treffer = felder.filter((x) => flach(x.bezeichnung) === f || flach(x.name) === f);
    if (!treffer.length) treffer = felder.filter((x) => flach(x.bezeichnung).includes(f) || (f.length >= 5 && f.includes(flach(x.bezeichnung))));
    // Ein Anhang des Plans („Kostenvoranschlag“ als PDF) steht in derselben Tabelle: ihn liest und legt dazu, wer dort steht, egal
    // wann er hochgeladen wird (Fremdtest 15 nach K38, Runde 1: ohne Feld dieses Namens galt die Zeile nicht, und jeder las ihn).
    if (!treffer.some((x) => flach(x.bezeichnung) === f || flach(x.name) === f)) {
      const dateien = anhaenge.filter((x) => flach(x.bezeichnung) === f || flach(x.name) === f || (f.length >= 5 && (flach(x.bezeichnung).includes(f) || f.includes(flach(x.bezeichnung)))));
      treffer = [...treffer, ...dateien.filter((x) => !treffer.some((y) => y.name === x.name))];
    }
    if (!treffer.length) {
      hinweise.push(
        t(
          `"${wort}" under "${SICHT_KOPF.en}" is no field of the form: nothing to hide there. If it is a field, name it like the form does.`,
          `„${wort}“ unter „${SICHT_KOPF.de}“ ist kein Feld des Formulars: dort ist nichts zu verbergen. Ist es eines, nenn es wie das Formular.`
        )
      );
      continue;
    }
    const s = rollenAus(sehen);
    const a = rollenAus(aendern);
    if (!s.length && !a.length) continue;
    for (const x of treffer) {
      regeln[x.name] = { bezeichnung: x.bezeichnung, wort, sehen: s, aendern: a };
      for (const r of [...s, ...a]) genannt.add(r);
    }
  }
  // Der zweite Betrag nach einem Nein („Zweiter Kostenvoranschlag“, „Kleinere Gutschrift“) sieht, wer den ersten sieht, wenn
  // die Tabelle ihn nicht eigens nennt (Fremdtest 12 und 14 nach K35, Runde 3: der Hausmeister sah den zweiten Voranschlag).
  for (const x of felder.filter((y) => y.nachNein && !regeln[y.name])) {
    const eigen = flach(x.bezeichnung || x.name);
    const worte = (w) => String(w ?? "").toLowerCase().split(/[^\p{L}0-9]+/u).filter((y) => y.length >= 5).map((y) => y.replace(/(?:betrag|betraege|beträge|e|en|s)$/u, ""));
    const verwandt = Object.entries(regeln).find(([name, r]) => {
      const erstes = felder.find((y) => y.name === name);
      if (!erstes || erstes.typ !== x.typ) return false;
      return eigen.includes(flach(r.wort)) || worte(x.bezeichnung).some((w) => w.length >= 5 && worte(r.bezeichnung ?? r.wort).some((v) => v.includes(w) || w.includes(v)));
    });
    if (!verwandt) continue;
    regeln[x.name] = { ...verwandt[1], bezeichnung: x.bezeichnung, wort: verwandt[1].wort };
    hinweise.push(t(`"${x.bezeichnung || x.name}" (after a no) is seen and changed like "${verwandt[1].bezeichnung || verwandt[0]}".`, `„${x.bezeichnung || x.name}“ (nach einem Nein) sieht und ändert, wer „${verwandt[1].bezeichnung || verwandt[0]}“ sieht und ändert.`));
  }
  const rollen = {};
  for (const strich of teil?.striche ?? []) {
    const m = strich.match(/^(?:Konten der Rolle|Konten von|Accounts of the role|Accounts of)\s+[„"]?(.+?)[“"]?\s*:\s*(.*)$/i);
    if (!m) continue;
    const wert = kontenWert(m[2]);
    if (wert?.fehler) {
      fehler.push(t(`Role ${m[1]}: "${wert.fehler}" names no account; write account names, "admin", "alle", "die Zugeordneten" or "like stage <name>".`, `Rolle ${m[1]}: „${wert.fehler}“ nennt kein Konto; schreib Kontonamen, „admin“, „alle“, „die Zugeordneten“ oder „wie Stufe <Name>“.`));
      continue;
    }
    rollen[m[1].trim()] = wert;
  }
  for (const r of [...alleAkten, ...zieher]) genannt.add(r);
  const offen = [...genannt].filter((r) => !(r in rollen) || rollen[r] === null);
  return { regeln, rollen, offen, fehler, hinweise, alleAkten, zieher };
}

/**
 * Der Entwurf des Abschnitts aus dem Blatt, für `--new --prozess`: die Tabelle „Wer sieht was“ des Blattes, darunter je
 * Rolle die Zeile ihrer Konten. Ohne Tabelle im Blatt, aber mit einem „sehen nur“ im Text: eine leere Tabelle und die
 * Frage dazu, damit die Einschränkung nicht still verloren geht (Fremdtests 11 bis 13 nach K34, Runde 4).
 */
export function sichtEntwurf({ zeilen = [], text = "", stufen = [], mitAkte = false }) {
  const de = t("en", "de") === "de";
  const einleitung = de
    ? "Eine Zeile je Feld, das nicht jeder mit Zugang sieht. „Wer sieht es“ und „Wer ändert es“ nennen Rollen des Hauses oder Stufen; ändern heißt eintragen, auch im Formular „Neu“ („-“: wer es sieht). Ein Feld, das hier fehlt, sieht und ändert jeder mit Zugang. Darunter je Rolle ihre Konten am Gerät: Kontonamen mit Komma, „admin“, „alle“, „wie Stufe <Name>“ oder, mit einer Akte je Haus oder Kunde, „die Zugeordneten“ (wer diese Akte über seine Zuordnung sieht). Die App filtert im Backend: ein verborgenes Feld kommt bei der Person gar nicht an."
    : 'One row per field that not everybody with access sees. "Who sees it" and "Who changes it" name roles of the house or stages; changing means entering, also in the form "Neu" ("-": whoever sees it). A field missing here is seen and changed by everybody with access. Below, per role its accounts on the device: account names with commas, "admin", "alle", "like stage <name>" or, with a file per house or client, "die Zugeordneten" (whoever sees that file by assignment). The app filters in the backend: a hidden field never reaches the person.';
  const kopf = de ? "| Feld | Wer sieht es | Wer ändert es |" : "| Field | Who sees it | Who changes it |";
  const tabelle = zeilen.map((z) => `| ${z.feld} | ${leer(z.sehen) ? "-" : z.sehen} | ${leer(z.aendern) ? "-" : z.aendern} |`);
  // „Technik und Sachbearbeitung sehen alles“, „Die Qualitätsleitung sieht alle“: Rollen, die jede Akte sehen (Muster 7).
  const alleAkten = mitAkte ? alleAusText(text) : [];
  const rollen = [...new Set([...zeilen.flatMap((z) => [...rollenAus(z.sehen), ...rollenAus(z.aendern)]), ...alleAkten])];
  const istStufe = (r) => stufen.find((s) => flach(s) === flach(r));
  const kontenZeilen = rollen.map((r) =>
    istStufe(r)
      ? de
        ? `- Konten der Rolle ${r}: wie Stufe ${istStufe(r)}`
        : `- Accounts of the role ${r}: like stage ${istStufe(r)}`
      : de
        ? `- Konten der Rolle ${r}: offen (fragt /app: unter welchen Konten arbeitet ${r} am Gerät?)`
        : `- Accounts of the role ${r}: open (asks /app: under which accounts does ${r} work on the device?)`
  );
  const nurImText = !zeilen.length && /\b(?:sehen|sieht|sees|see)\s+nur\b|\bnur\b[^.\n]*\b(?:sehen|sieht)\b|\bonly\b[^.\n]*\bsees?\b/i.test(text);
  const frage = nurImText
    ? [
        "",
        de
          ? `Annahme, bis das Interview es klärt: das Blatt sagt „${text.replace(/\s+/g, " ").trim()}“ und nennt die Felder nicht in einer Tabelle. Welche Felder des Formulars das sind und wer sie sieht, fragt /app; bis dahin sieht jeder mit Zugang jedes Feld.`
          : `Assumption until the interview settles it: the sheet says "${text.replace(/\s+/g, " ").trim()}" and names the fields in no table. Which fields of the form these are and who sees them, /app asks; until then everybody with access sees every field.`,
      ]
    : [];
  const alleZeilen = alleAkten.length ? ["", de ? `- Alle Akten sehen: ${alleAkten.join(", ")}` : `- See every file: ${alleAkten.join(", ")}`] : [];
  if (!zeilen.length && !nurImText && !alleAkten.length) {
    return de ? "Jeder mit Zugang sieht und ändert jedes Feld; das Blatt schränkt keines ein." : "Everybody with access sees and changes every field; the sheet restricts none.";
  }
  return [einleitung, "", kopf, "| --- | --- | --- |", ...tabelle, ...alleZeilen, ...(kontenZeilen.length ? ["", ...kontenZeilen] : []), ...frage].join("\n");
}

/** Die Sicht, wie sie in der App liegt (`SICHT`, `ROLLEN` aus `backend/kern/sicht.mjs`), oder `null`. */
export function appSicht(dir) {
  const datei = join(dir, SICHT_DATEI);
  if (!existsSync(datei)) return null;
  const text = readFileSync(datei, "utf8");
  const lies = (name) => {
    const m = text.match(new RegExp(`^export const ${name} = (\\{[\\s\\S]*?^\\});`, "m"));
    if (!m) return null;
    try {
      return new Function(`return (${m[1]});`)();
    } catch {
      return null;
    }
  };
  const sicht = lies("SICHT");
  const rollen = lies("ROLLEN");
  let alleAkten = [];
  try {
    alleAkten = JSON.parse(text.match(/^export const ALLE_AKTEN = (.*);$/m)?.[1] ?? "[]");
  } catch {
    alleAkten = [];
  }
  return sicht && rollen ? { sicht, rollen, alleAkten } : null;
}

/** `SICHT` und `ROLLEN` in die App schreiben; `stufeZuFlow` macht aus „wie Stufe X“ den Flow, dessen Entscheider gelten. */
export function sichtSchreiben(dir, sicht, quelle, { stufeZuFlow = () => null } = {}) {
  const datei = join(dir, SICHT_DATEI);
  if (!existsSync(datei)) return false;
  const regelZeilen = Object.entries(sicht.regeln).map(
    ([name, r]) => `  ${name}: { sehen: ${JSON.stringify(r.sehen)}, aendern: ${JSON.stringify(r.aendern)} }, // ${r.bezeichnung}${r.wort !== r.bezeichnung ? ` (im Plan „${r.wort}“)` : ""}`
  );
  const rollenZeilen = [...new Set([...Object.values(sicht.regeln).flatMap((r) => [...r.sehen, ...r.aendern]), ...(sicht.alleAkten ?? []), ...(sicht.zieher ?? [])])].map((rolle) => {
    const w = sicht.rollen[rolle];
    if (!w) return `  ${JSON.stringify(rolle)}: null, // Konten offen: bis der Plan sie nennt, gehört niemand zu dieser Rolle`;
    if (w.stufe) {
      const flow = stufeZuFlow(w.stufe);
      return flow ? `  ${JSON.stringify(rolle)}: { stufe: ${JSON.stringify(flow)} }, // wer die Stufe ${w.stufe} entscheidet (ENTSCHEIDER)` : `  ${JSON.stringify(rolle)}: null, // die Stufe ${w.stufe} gibt es in dieser App nicht`;
    }
    return `  ${JSON.stringify(rolle)}: ${JSON.stringify(w)},`;
  });
  let text = readFileSync(datei, "utf8");
  text = text.replace(/^export const SICHT = \{[\s\S]*?^\};/m, `export const SICHT = {\n  // Aus dem Plan ${quelle}, Abschnitt „${SICHT_KOPF.de}“.\n${regelZeilen.join("\n")}\n};`);
  text = text.replace(/^export const ROLLEN = \{[\s\S]*?^\};/m, `export const ROLLEN = {\n${rollenZeilen.join("\n")}\n};`);
  const alle = `export const ALLE_AKTEN = ${JSON.stringify(sicht.alleAkten ?? [])};`;
  text = /^export const ALLE_AKTEN = .*;$/m.test(text) ? text.replace(/^export const ALLE_AKTEN = .*;$/m, alle) : text;
  writeFileSync(datei, text);
  return true;
}

/** Wo die Sicht der App vom Plan abweicht. */
export function sichtAbweichungen(plan, app) {
  if (!plan) return [];
  if (!app) return [t(`The plan restricts fields, and the app has no readable ${SICHT_DATEI}.`, `Der Plan schränkt Felder ein, und die App hat keine lesbare ${SICHT_DATEI}.`)];
  const funde = [];
  for (const [name, r] of Object.entries(plan.regeln)) {
    const a = app.sicht[name];
    if (!a) funde.push(t(`"${r.bezeichnung}" is restricted in the plan and not in the app.`, `„${r.bezeichnung}“ ist im Plan eingeschränkt und in der App nicht.`));
    else if (JSON.stringify(a.sehen) !== JSON.stringify(r.sehen) || JSON.stringify(a.aendern ?? []) !== JSON.stringify(r.aendern)) {
      funde.push(t(`"${r.bezeichnung}": who sees or changes it differs from the plan.`, `„${r.bezeichnung}“: wer es sieht oder ändert, weicht vom Plan ab.`));
    }
  }
  if (JSON.stringify(plan.alleAkten ?? []) !== JSON.stringify(app.alleAkten ?? [])) funde.push(t(`Who sees every file (pattern 7) differs from the plan.`, `Wer alle Akten sieht (Muster 7), weicht vom Plan ab.`));
  for (const name of Object.keys(app.sicht)) if (!plan.regeln[name]) funde.push(t(`The app restricts "${name}", the plan does not.`, `Die App schränkt „${name}“ ein, der Plan nicht.`));
  for (const [rolle, w] of Object.entries(plan.rollen)) {
    const a = app.rollen[rolle];
    if (w && !w.stufe && JSON.stringify(a ?? null) !== JSON.stringify(w)) funde.push(t(`Role ${rolle}: the accounts differ from the plan.`, `Rolle ${rolle}: die Konten weichen vom Plan ab.`));
  }
  return funde;
}
