/**
 * Die Bedingung einer Stufe, die nur manchmal kommt, als Code: aus Feld und Schwelle.
 *
 * „nur wenn der Betrag über 1.000 Euro liegt“ ist vollständig bekannt, sobald das Formular ein Feld
 * für den Betrag hat. Bis 0.104.0 schrieb das Kit sie trotzdem nicht, und `--build` hielt an, bis ein
 * Mensch oder Agent die Zeile in `backend/kern/weiter.mjs` schrieb (Fremdtests 6 und 7 nach PR 141).
 * Jetzt schreibt das Kit sie selbst, samt Test, sobald es das Feld eindeutig findet; sonst sagt es,
 * welche Zeile mit welchem Feld zu schreiben ist.
 *
 * Gelesen wird eine Schwelle mit Zahl: „über“, „mehr als“, „ab“, „mindestens“, „unter“, „weniger
 * als“, „bis“, „höchstens“. Mit Euro (€, EUR) hängt sie an einem Feld vom Typ `betrag` (in Cent
 * gespeichert), ohne an einem vom Typ `zahl`. Andere Bedingungen („wenn das Dach betroffen ist“)
 * bleiben Code der App. Reine Funktionen bis auf `bedingungenSchreiben`.
 */

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bedingungenLesen } from "../../templates/app/backend/kern/bezug.mjs";
import { eilMerkmal } from "../../templates/app/backend/kern/eilfall.mjs";
import { t } from "./i18n.mjs";

const VERGLEICH = [
  [/^(?:mehr als|über|ueber|höher als|hoeher als|größer als|groesser als|oberhalb von|more than|over|above|greater than|exceeding)$/, ">"],
  [/^(?:ab|mindestens|at least)$/, ">="],
  [/^(?:weniger als|unter|unterhalb von|niedriger als|kleiner als|less than|under|below)$/, "<"],
  [/^(?:bis|höchstens|hoechstens|maximal|up to|at most)$/, "<="],
];
const WORT = "mehr als|über|ueber|höher als|hoeher als|größer als|groesser als|oberhalb von|ab|mindestens|weniger als|unter|unterhalb von|niedriger als|kleiner als|bis|höchstens|hoechstens|maximal|more than|over|above|greater than|exceeding|at least|less than|under|below|up to|at most";
const SCHWELLE = new RegExp(`(?:^|[\\s(,])(${WORT})\\s+(?:(?:€|eur|euro)\\s*)?(\\d{1,3}(?:[.\\s ]\\d{3})+|\\d+)(?:,(\\d{1,2}))?\\s*(tsd\\.?|tausend|k\\b)?\\s*(€|eur\\b|euro\\b)?`, "i");

/**
 * Die Schwelle aus der Zelle „In welchen Fällen“: `{ vergleich, wert, euro, text }` oder `null`.
 * `wert` ist bei Euro in Cent (1.000 Euro sind 100000), sonst die Zahl selbst.
 */
export function schwelleLesen(zelle) {
  const text = String(zelle ?? "").replace(/\s+/g, " ");
  const m = text.match(SCHWELLE);
  if (!m) return null;
  const vergleich = VERGLEICH.find(([re]) => re.test(m[1].toLowerCase()))?.[1];
  if (!vergleich) return null;
  // Ein Anteil („über 15 % Mehrkosten“) oder eine Dauer („länger als drei Tage“) ist kein Wert eines Feldes, den das Kit vergleicht.
  const danach = text.slice(m.index + m[0].length).trimStart();
  if (/^(?:%|prozent|percent|tage?n?\b|wochen?\b|monate?n?\b|jahre?n?\b|stunden?\b|minuten?\b|days?\b|weeks?\b|months?\b|years?\b|hours?\b)/i.test(danach) && !m[5]) return null;
  let zahl = Number(m[2].replace(/[.\s ]/g, "")) + (m[3] ? Number(m[3].padEnd(2, "0")) / 100 : 0);
  if (m[4]) zahl *= 1000;
  const vorn = /(?:€|eur|euro)\s*$/i.test(text.slice(0, m.index + m[0].indexOf(m[2])));
  const euro = Boolean(m[5]) || vorn || /\b(?:euro|eur)\b|€/i.test(text.slice(m.index, m.index + m[0].length + 8));
  return { vergleich, wert: euro ? Math.round(zahl * 100) : zahl, euro, text: m[0].trim() };
}

/** Worte, an denen ein Feld zur Bedingung passt: klein, ohne Umlaut, ab vier Buchstaben, auf ihren Anfang gekürzt. */
function stamm(text) {
  return String(text)
    .toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !/^(?:nur|wenn|falls|sofern|mehr|ueber|unter|euro|netto|brutto|liegt|kostet|betraegt|sind|ist|wird|einer|eines|einem|eine|der|die|das|dem|den)$/.test(w))
    .map((w) => w.slice(0, 5));
}

/**
 * Das Feld des Formulars, an dem die Bedingung hängt: `{ feld }` oder `{ kandidaten, grund }`.
 * Mit Euro nur Felder vom Typ `betrag`, sonst `zahl`. Genau eines: das. Mehrere: das, dessen
 * Bezeichnung als einziges Worte mit der Bedingung teilt („Betrag“, „Preis netto“ zu „netto“). Steht es
 * danach gleich, fällt weg, was erst nach der Entscheidung entsteht: ein Feld aus `spaet` („Erst wenn eingetragen“
 * an einer Spalte hinter der Freigabe) oder eines, das sich gebucht oder bezahlt nennt („Gebuchte Gutschrift“ neben
 * „Gutschriftbetrag“, Fremdtest 14 nach K38, Runde 4). Sonst rät das Kit nicht; `gewaehlt` nennt das Feld ausdrücklich.
 */
const ERST_DANACH = /^(?:gebucht|bezahlt|gezahlt|ausgezahlt|ueberwiesen|überwiesen|erstattet|abgerechnet|tatsaechlich|tatsächlich|booked|paid|refunded|actual)/i;
export function feldFinden(zelle, schwelle, felder, { spaet = [], gewaehlt = null } = {}) {
  const typ = schwelle.euro ? "betrag" : "zahl";
  // Der zweite Betrag nach einem Nein (`nachNein`) ist nicht das Feld der Bedingung, er ersetzt es erst neu eingereicht.
  const passend = (felder ?? []).filter((f) => f.typ === typ && !f.nachNein);
  const genannt = gewaehlt ? passend.find((f) => f.name === gewaehlt) : null;
  if (genannt) return { feld: genannt, typ };
  if (!passend.length) return { kandidaten: [], grund: "kein-feld", typ };
  // Nennt der Satz vor der Schwelle genau ein Feld beim Namen („wenn der Gutschriftbetrag über 300 Euro liegt“), ist es das, auch
  // wenn ein anderes Feld das Wort des Ausgangs trägt („bei Gutschrift“, Fremdtest 14 nach K38, Runde 4).
  const flach = (x) => ` ${String(x ?? "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(" ")} `;
  const stelle = schwelle.text ? String(zelle).replace(/\s+/g, " ").indexOf(schwelle.text) : -1;
  const vorSchwelle = flach((stelle > 0 ? String(zelle).replace(/\s+/g, " ").slice(0, stelle) : String(zelle)).split(/[,;:]|\b(?:wenn|falls|sofern|sobald|if|when)\b/i).pop());
  const beimNamen = passend.filter((f) => vorSchwelle.includes(flach(f.bezeichnung || f.name)));
  const laengste = Math.max(0, ...beimNamen.map((f) => flach(f.bezeichnung || f.name).length));
  const genau = beimNamen.filter((f) => flach(f.bezeichnung || f.name).length === laengste);
  if (genau.length === 1 && passend.length > 1) return { feld: genau[0], typ };
  const worte = new Set(stamm(zelle));
  // Ein Betrag ist ein Betrag; eine bloße Zahl („mehr als 10“) nur an einem Feld, dessen Name zur Bedingung passt („Anzahl Paletten“).
  if (passend.length === 1 && (schwelle.euro || stamm(passend[0].bezeichnung || passend[0].name).some((w) => worte.has(w)))) return { feld: passend[0], typ };
  const netto = /\bnetto\b/i.test(zelle) ? "netto" : /\bbrutto\b/i.test(zelle) ? "brutto" : null;
  const punkte = passend.map((f) => {
    const eigene = stamm(f.bezeichnung || f.name);
    let p = eigene.filter((w) => worte.has(w)).length;
    if (netto && new RegExp(`\\b${netto}\\b`, "i").test(f.bezeichnung || f.name)) p += 1;
    return { f, p };
  });
  const best = Math.max(...punkte.map((x) => x.p));
  const beste = punkte.filter((x) => x.p === best);
  if (best > 0 && beste.length === 1) return { feld: beste[0].f, typ };
  const davor = beste.filter(({ f }) => !spaet.includes(f.name) && !String(f.bezeichnung || f.name).split(/\s+/).some((w) => ERST_DANACH.test(w)));
  if (best > 0 && davor.length === 1) return { feld: davor[0].f, typ };
  return { kandidaten: passend, grund: "mehrdeutig", typ };
}

/** Der Ausdruck an `angaben`, der die Bedingung prüft. Ein leeres Feld erfüllt keine Schwelle. */
export function ausdruck(feld, schwelle, zweit = null) {
  const a = `angaben.${feld.name}`;
  // Nach einem Nein ein zweiter Betrag („eine kleinere Gutschrift“): neu eingereicht gilt die Schwelle an ihm, der erste bleibt, wie er war.
  if (zweit) return `typeof ${a} === "number" && (typeof angaben.${zweit.name} === "number" ? angaben.${zweit.name} : ${a}) ${schwelle.vergleich} ${schwelle.wert}`;
  return `typeof ${a} === "number" && ${a} ${schwelle.vergleich} ${schwelle.wert}`;
}

/** Zwei Werte für den Test: einer, der die Bedingung erfüllt, und einer, der es knapp nicht tut. */
function probewerte(schwelle) {
  const w = schwelle.wert;
  const schritt = schwelle.euro ? 100 : 1;
  switch (schwelle.vergleich) {
    case ">":
      return { mit: w + schritt, ohne: w };
    case ">=":
      return { mit: w, ohne: Math.max(0, w - schritt) };
    case "<":
      return { mit: Math.max(0, w - schritt), ohne: w };
    default:
      return { mit: w, ohne: w + schritt };
  }
}

/** Ein Wert in Worten für Kommentar und Test: 200000 Cent sind „2.000,00 Euro“. */
function inWorten(wert, euro) {
  if (!euro) return String(wert);
  return `${(wert / 100).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Euro`;
}

/** Die Zeile für `weiter`: `if (nach === … [&& ausgang === …] [&& <Ausdruck>]) return "<flow>";`. */
export function codeZeile({ flow, nach, feld = null, schwelle = null, ausgang = null, zweit = null }) {
  const teile = [`nach === ${nach ? JSON.stringify(nach) : "null"}`];
  if (ausgang) teile.push(`ausgang === ${JSON.stringify(ausgang)}`);
  if (feld && schwelle) teile.push(ausdruck(feld, schwelle, zweit));
  return `  if (${teile.join(" && ")}) return ${JSON.stringify(flow)};`;
}

/** Der Test zu einer geschriebenen Bedingung: knapp darüber und knapp daneben, und ohne Wert. */
export function testText({ flow, nach, feld = null, schwelle = null, bedingung, ausgang = null, andere = [], zweit = null }) {
  const n = nach ? JSON.stringify(nach) : "null";
  const a = ausgang ? `, ausgang: ${JSON.stringify(ausgang)}` : "";
  // Nur der Zweig einer Weiche: am gewählten Ausgang kommt die Stufe, an jedem anderen nicht.
  if (!feld || !schwelle) {
    return [
      "// Geschrieben vom Ara-Kit aus dem Prozessblatt: die Stufe am Zweig der Weiche, am Ausgang und an den anderen.",
      'import { test } from "node:test";',
      'import assert from "node:assert/strict";',
      'import { weiter } from "../kern/weiter.mjs";',
      "",
      `test(${JSON.stringify(`${flow}: ${bedingung.replace(/[.\s]+$/, "")}`)}, async () => {`,
      "  const vorgang = { id: 1 };",
      `  assert.equal(await weiter({ vorgang, nach: ${n}, angaben: {}${a} }), ${JSON.stringify(flow)});`,
      ...(andere.length ? andere : ["anderer_ausgang"]).map((x) => `  assert.notEqual(await weiter({ vorgang, nach: ${n}, angaben: {}, ausgang: ${JSON.stringify(x)} }), ${JSON.stringify(flow)});`),
      "});",
      "",
    ].join("\n");
  }
  const { mit, ohne } = probewerte(schwelle);
  return [
    "// Geschrieben vom Ara-Kit aus dem Prozessblatt: die Bedingung der Stufe, mit und ohne. Ändert sich die",
    "// Bedingung in kern/weiter.mjs, ändert sich dieser Test mit ihr.",
    'import { test } from "node:test";',
    'import assert from "node:assert/strict";',
    'import { weiter } from "../kern/weiter.mjs";',
    "",
    `test(${JSON.stringify(`${flow}: ${bedingung.replace(/[.\s]+$/, "")}`)}, async () => {`,
    "  const vorgang = { id: 1 };",
    `  // ${feld.bezeichnung || feld.name}: ${inWorten(mit, schwelle.euro)}, die Bedingung gilt.`,
    `  assert.equal(await weiter({ vorgang, nach: ${n}, angaben: { ${feld.name}: ${mit} }${a} }), ${JSON.stringify(flow)});`,
    `  // ${feld.bezeichnung || feld.name}: ${inWorten(ohne, schwelle.euro)}, die Bedingung gilt nicht.`,
    `  assert.notEqual(await weiter({ vorgang, nach: ${n}, angaben: { ${feld.name}: ${ohne} }${a} }), ${JSON.stringify(flow)});`,
    ...(zweit
      ? [
          `  // Nach einem Nein trägt jemand ${zweit.bezeichnung || zweit.name} ein: neu eingereicht gilt die Schwelle an diesem Betrag.`,
          `  assert.notEqual(await weiter({ vorgang, nach: ${n}, angaben: { ${feld.name}: ${mit}, ${zweit.name}: ${ohne} }${a} }), ${JSON.stringify(flow)});`,
          `  assert.equal(await weiter({ vorgang, nach: ${n}, angaben: { ${feld.name}: ${ohne}, ${zweit.name}: ${mit} }${a} }), ${JSON.stringify(flow)});`,
        ]
      : []),
    "  // Ohne Wert (noch nicht nachgetragen) kommt die Stufe nicht.",
    `  assert.notEqual(await weiter({ vorgang, nach: ${n}, angaben: {}${a} }), ${JSON.stringify(flow)});`,
    ...(ausgang
      ? [
          "  // Am anderen Zweig der Weiche kommt sie auch mit dem Wert nicht.",
          ...(andere.length ? andere : ["anderer_ausgang"]).map((x) => `  assert.notEqual(await weiter({ vorgang, nach: ${n}, angaben: { ${feld.name}: ${mit} }, ausgang: ${JSON.stringify(x)} }), ${JSON.stringify(flow)});`),
        ]
      : []),
    "});",
    "",
  ].join("\n");
}

/** Wann die Stufe kommt, aus dem Kopf ihres Flows: am Zweig einer Weiche, nach dem Ja im Flow `freigabe`, sonst beim Einreichen. */
export function nachAusFlow(flowText) {
  const zweig = zweigAusFlow(flowText);
  if (zweig) return zweig.nach;
  const zeitpunkt = String(flowText).match(/^# Zeitpunkt: (.+)$/m)?.[1] ?? "";
  return /nach dem Ja|after the yes/.test(zeitpunkt) ? "freigabe" : null;
}

/**
 * Der Zweig aus dem Kopf des Flows (`# Zweig: freigabe=labor; andere: praxis`): nach welchem Flow und an welchem
 * Ausgang seiner Weiche die Stufe kommt, und die anderen Ausgänge (für den Test). `null` ohne Zweig.
 */
export function zweigAusFlow(flowText) {
  const m = String(flowText).match(/^# Zweig: ([a-z0-9_]+)=([a-z0-9_]+)(?:; andere: ([a-z0-9_, ]+))?/m);
  return m ? { nach: m[1], ausgang: m[2], andere: (m[3] ?? "").split(",").map((x) => x.trim()).filter(Boolean) } : null;
}

/**
 * Ist die Bedingung nichts als der Zweig („nur bei Labor“, „bei Ausgang „Labor“ der Stufe „Prüfung““)? Dann
 * steht sie ganz im Ausgang, und das Kit schreibt sie selbst.
 */
export function nurZweig(bedingung, ausgangWort) {
  const flach = (x) => String(x ?? "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
  let rest = ` ${flach(bedingung).replace(/[„“"'.,;:()]/g, " ")} `;
  rest = rest.replace(/ der stufe \S+/g, " ");
  for (const w of flach(ausgangWort).split(/[^a-z0-9]+/).filter(Boolean)) rest = rest.replace(new RegExp(` ${w} `, "g"), " ");
  rest = rest.replace(/ (?:nur|immer|bei|im|in|am|zweig|ausgang|ausgangs|fall|faellen|wenn|falls|der|die|das|dem|den|only|always|for|on|at|branch|outcome|if|when|the)(?= )/g, " ");
  return !/[a-z0-9]{2,}/.test(rest);
}

/** Die Bedingung aus dem Kopf des Flows (`# Bedingung: …`). */
export function bedingungAusFlow(flowText) {
  return String(flowText).match(/^# Bedingung: (.+?)\. Diesen Flow startet die App nur dann, im Backend\.$/m)?.[1] ?? null;
}

/** Steht in `weiter.mjs` schon Code, der den Flow zurückgibt (kein Kommentar)? */
export function bedingungImCode(weiterText, flow) {
  const ohne = String(weiterText ?? "").replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((z) => !/^\s*\/\//.test(z)).join("\n");
  return new RegExp(`return\\s*(["'\`])${flow}\\1`).test(ohne);
}

/**
 * Der zweite Wert nach einem Nein („Kleinere Gutschrift“), an dem die Schwelle neu eingereicht gilt, oder `null`. Er tritt nur an
 * die Stelle von `erst`, wenn beide dasselbe meinen („Gutschriftbetrag“ und „Kleinere Gutschrift“) oder das Blatt sagt, dass er
 * statt des ersten zählt (`zaehltStatt`, „der zählt dann statt der Reparaturkosten“). Sonst bleibt die Schwelle, wo das Blatt sie
 * nennt: bei 800 Euro Schadenswert gingen nach dem Nein 450 Euro Gutschrift ohne den Geschäftsführer durch, obwohl er über 500 Euro
 * Schadenswert zustimmen muss (Fremdtest 13 nach K38, Runde 3). Im Zweifel fragt die App die Stufe noch einmal.
 */
const sinnWorte = (f) => String(f?.bezeichnung || f?.name || "").toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length >= 5 && !/^(?:kleiner|geringer|niedrig|günstig|zweite|neuer|neues|neue[nm]|smaller|lower|second)/.test(w));
const gleicherSinn = (a, b) => sinnWorte(a).some((x) => sinnWorte(b).some((y) => x.includes(y) || y.includes(x)));
const zweitesFeld = (felder, typ, erst) => (felder ?? []).find((f) => f.nachNein && f.typ === typ && (f.zaehltStatt || gleicherSinn(erst, f))) ?? null;

/** Muss der Vorgang auf dieses Feld warten, weil es beim Einreichen leer sein darf? */
const wartetAufFeld = (feld) => Boolean(feld && (feld.nachher || feld.nurWeg || !feld.pflicht));

/** Die Stelle in `WARTET_AUF`, an der `weiter` den Wert braucht. */
const stelleVon = (nach, ausgang) => (ausgang ? `${nach}:${ausgang}` : nach ?? "einreichen");

/**
 * Mehrere Felder passen gleich gut. Zuerst der Weg, auf dem das Kit alles selbst schreibt (Zeile, Warten, Test); dann, wer es
 * von Hand tun will, beide Stellen vollständig: bis K38 nannte der Satz nur die Zeile, ohne `WARTET_AUF` und ohne den Wert nach
 * dem Nein, und die Zustimmung ließ sich mit einem leeren Betrag umgehen (Fremdtest 14 nach K38, Runde 4).
 */
function mehrdeutigSatz({ flow, nach, ausgang, schwelle, typWort, welche, kandidaten, zweit }) {
  const beispiel = kandidaten[0];
  const zeile = codeZeile({ flow, nach, feld: beispiel, schwelle, ausgang, zweit }).trim();
  const warten = kandidaten.some(wartetAufFeld);
  return (
    `welches Feld vom Typ ${typWort} gemeint ist, ist nicht eindeutig (${welche}). Nenn es, dann schreibt das Kit Zeile, Warten und Test selbst: node .ara/tools/app.mjs --app <app> --formular --bedingung ${flow}=<feld>. ` +
    `Von Hand, am Beispiel ${beispiel.name}: in backend/kern/weiter.mjs ${zeile}` +
    (warten ? ` und dort in WARTET_AUF ${JSON.stringify(stelleVon(nach, ausgang))}: [${JSON.stringify(beispiel.name)}], sonst gilt der Vorgang ohne den Betrag als genehmigt, und die Stufe kommt nie` : "") +
    (zweit ? `. Nach einem Nein zählt „${zweit.bezeichnung || zweit.name}“ (${zweit.name}), deshalb steht es in der Zeile` : "") +
    "."
  );
}

/**
 * Was an den Bedingungen einer App fehlt, auch wenn ein Mensch oder Agent sie schrieb: ein Feld, das leer sein darf und in
 * `WARTET_AUF` fehlt (dann gilt der Vorgang ohne den Wert als genehmigt, und die Stufe kommt nie), und eine Schwelle, die den
 * Wert nach dem Nein nicht liest (dann kommt die Stufe nach jeder kleineren Gutschrift wieder). Je Fund ein Satz, der sagt, was
 * zu schreiben ist. `--build` und `--check` halten daran an (Fremdtest 14 nach K38, Runde 4).
 */
export function bedingungFunde({ weiterText, flows, felder, wartetAuf = {}, beiNein = {} }) {
  const ab = String(weiterText ?? "").search(/function\s+weiter\b/);
  if (ab < 0 || !(felder ?? []).length) return [];
  const je = new Map(felder.map((f) => [f.name, f]));
  const funde = [];
  for (const { flow, nach, ausgang, felder: gelesen } of bedingungenLesen(weiterText.slice(ab))) {
    if (!flows.includes(flow) || nach === undefined) continue;
    const stelle = stelleVon(nach, ausgang);
    const da = new Set([...(wartetAuf[nach ?? "einreichen"] ?? []), ...(wartetAuf[stelle] ?? [])]);
    const bekannt = gelesen.map((n) => je.get(n)).filter(Boolean);
    const fehlt = bekannt.filter((f) => !f.nachNein && !f.pflichtWenn && wartetAufFeld(f) && !da.has(f.name));
    if (fehlt.length) {
      const namen = fehlt.map((f) => `„${f.bezeichnung || f.name}“`).join(", ");
      const eintrag = `${JSON.stringify(stelle)}: ${JSON.stringify([...new Set([...(wartetAuf[stelle] ?? []), ...fehlt.map((f) => f.name)])])},`;
      funde.push(
        t(
          `The stage ${flow} hangs on ${namen}, and the field may be empty: without the value the case counts as approved and the stage never comes. Write into WARTET_AUF in backend/kern/weiter.mjs: ${eintrag} The case then waits until somebody enters it.`,
          `Die Stufe ${flow} hängt an ${namen}, und das Feld darf leer bleiben: ohne den Wert gilt der Vorgang als genehmigt, und die Stufe kommt nie. Schreib in backend/kern/weiter.mjs in WARTET_AUF: ${eintrag} Dann wartet der Vorgang, bis ihn jemand einträgt.`
        )
      );
    }
    if ((beiNein[flow] ?? "abgelehnt") !== "klaeren") continue;
    for (const typ of ["betrag", "zahl"]) {
      const erst = bekannt.find((f) => f.typ === typ && !f.nachNein);
      const zweit = erst ? zweitesFeld(felder, typ, erst) : null;
      if (!erst || !zweit || gelesen.includes(zweit.name)) continue;
      const neu = `(typeof angaben.${zweit.name} === "number" ? angaben.${zweit.name} : angaben.${erst.name})`;
      funde.push(
        t(
          `The stage ${flow} reads only "${erst.bezeichnung || erst.name}", and after its no somebody enters "${zweit.bezeichnung || zweit.name}": submitted again, the stage would come back whatever that value is. Compare in backend/kern/weiter.mjs ${neu} instead of angaben.${erst.name} alone.`,
          `Die Stufe ${flow} liest nur „${erst.bezeichnung || erst.name}“, und nach ihrem Nein trägt jemand „${zweit.bezeichnung || zweit.name}“ ein: neu eingereicht käme die Stufe wieder, egal wie klein der Wert ist. Vergleich in backend/kern/weiter.mjs ${neu} statt nur angaben.${erst.name}.`
        )
      );
    }
  }
  return [...new Set(funde)];
}

/**
 * Eilige Fälle, die die App nicht erkennen kann: kein Feld des Formulars fragt nach dem Merkmal des Blattes („Notfall“), oder
 * das Feld darf leer bleiben. Dann liefe der eilige Fall mit der gewöhnlichen Frist, und niemand merkte es.
 */
export function eilFunde({ eilig = {}, felder = [] }) {
  if (!(felder ?? []).length) return [];
  return Object.values(eilig ?? {}).flatMap(({ wort }) => {
    const merkmale = eilMerkmal(wort, felder);
    if (!merkmale.length) {
      return [
        t(
          `The sheet gives "${wort}" a shorter deadline, and no field of the form asks for it: the app would never recognise such a case. Add a yes/no field "${wort}" under "Fields per form" in the plan, or a choice with the value "${wort}", required yes, then --formular.`,
          `Das Blatt gibt „${wort}“ eine kürzere Frist, und kein Feld des Formulars fragt danach: die App erkennt so einen Fall nicht. Nimm im Plan unter „Felder je Formular“ ein Ja/Nein-Feld „${wort}“ auf, oder eine Auswahl mit dem Wert „${wort}“, Pflicht ja, dann --formular.`
        ),
      ];
    }
    const offen = merkmale.map((m) => felder.find((f) => f.name === m.feld)).filter((f) => f && (!f.pflicht || f.nachher));
    if (offen.length < merkmale.length) return [];
    const namen = offen.map((f) => `„${f.bezeichnung || f.name}“`).join(", ");
    return [
      t(
        `${namen} says whether a case is urgent ("${wort}"), and may stay empty: an urgent case would run with the ordinary deadline. Set it to required "yes" in the plan under "Fields per form", then --formular.`,
        `${namen} sagt, ob ein Fall eilig ist („${wort}“), und darf leer bleiben: ein eiliger Fall liefe mit der gewöhnlichen Frist. Setz es im Plan unter „Felder je Formular“ auf Pflicht „ja“, dann --formular.`
      ),
    ];
  });
}

/**
 * Was für einen bedingten Flow zu tun ist: `{ zeile, test, feld, schwelle, nach }`, wenn das Kit die
 * Bedingung schreiben kann, sonst `{ fehlt }` mit dem Satz, was ein Mensch schreibt.
 */
export function bedingungPlanen({ flow, flowText, felder, spaet = [], gewaehlt = null }) {
  const bedingung = bedingungAusFlow(flowText);
  if (!bedingung) return null;
  const nach = nachAusFlow(flowText);
  const zweig = zweigAusFlow(flowText);
  const ausgang = zweig?.ausgang ?? null;
  const andere = zweig?.andere ?? [];
  const schwelle = schwelleLesen(bedingung);
  const nachText = nach ? `"${nach}"` : "null";
  const amAusgang = ausgang ? ` && ausgang === "${ausgang}"` : "";
  if (!schwelle) {
    // Nichts als der Zweig: die Bedingung steht ganz im Ausgang der Weiche.
    if (ausgang && nurZweig(bedingung, String(flowText).match(/^# Ausgang: (.+)$/m)?.[1] ?? ausgang)) {
      return { bedingung, nach, ausgang, zeile: codeZeile({ flow, nach, ausgang }), test: testText({ flow, nach, bedingung, ausgang, andere }), feld: null };
    }
    return { bedingung, nach, ausgang, fehlt: `if (nach === ${nachText}${amAusgang} && <Bedingung an angaben: ${bedingung}>) return "${flow}";` };
  }
  const gefunden = feldFinden(bedingung, schwelle, felder, { spaet, gewaehlt });
  if (!gefunden.feld) {
    const typWort = gefunden.typ === "betrag" ? "Betrag" : "Zahl";
    const welche = gefunden.kandidaten.map((f) => `${f.name} (${f.bezeichnung})`).join(", ");
    return {
      bedingung,
      nach,
      schwelle,
      fehlt:
        gefunden.grund === "kein-feld"
          ? `das Formular hat kein Feld vom Typ ${typWort}, an dem „${schwelle.text}“ hängt. Nimm es in den Plan unter „Felder je Formular“ (Typ ${typWort}; entsteht der Wert erst später: Pflicht „nachtragen“), dann --plan-aktiv oder --formular; das Kit schreibt die Bedingung dann selbst.`
          : mehrdeutigSatz({ flow, nach, ausgang, schwelle, typWort, welche, kandidaten: gefunden.kandidaten, zweit: zweitesFeld(felder, gefunden.typ, gefunden.kandidaten[0]) }),
    };
  }
  const zweit = zweitesFeld(felder, gefunden.typ, gefunden.feld);
  return {
    bedingung,
    nach,
    ausgang,
    schwelle,
    feld: gefunden.feld,
    zweit,
    zeile: codeZeile({ flow, nach, feld: gefunden.feld, schwelle, ausgang, zweit }),
    test: testText({ flow, nach, feld: gefunden.feld, schwelle, bedingung, ausgang, andere, zweit }),
  };
}

/**
 * Schreibt, was das Kit schreiben kann, in eine App: je bedingtem Flow, dessen Bedingung in
 * `kern/weiter.mjs` noch fehlt, die Zeile anstelle ihres Platzhalters und den Test unter
 * `backend/test/`. Was schon da ist, bleibt. Zurück kommt je Flow `{ flow, geschrieben, feld, fehlt }`.
 */
export function bedingungenSchreiben({ backendDir, flows, felder, spaet = [], wahl = {} }) {
  const weiterDatei = join(backendDir, "kern", "weiter.mjs");
  if (!existsSync(weiterDatei)) return [];
  let text = readFileSync(weiterDatei, "utf8");
  const out = [];
  for (const [flow, flowText] of Object.entries(flows)) {
    const plan = bedingungPlanen({ flow, flowText, felder, spaet, gewaehlt: wahl[flow] ?? null });
    if (!plan) continue;
    // Hat das Kit die Zeile geschrieben, und gibt es ihr Feld nicht mehr (das Formular wurde mit --formular neu
    // geschrieben, „materialkosten_der“ heißt jetzt „materialkosten_netto“), schreibt es sie neu, samt Test und
    // Warten; sonst blieb der Bau grün, und die Stufe kam nie (Fremdtest 11 nach K34, Runde 2).
    const alt = kitZeileVon(text, flow);
    // Ebenso, wenn das Formular inzwischen einen zweiten Betrag nach einem Nein hat, den die Zeile nicht kennt (oder nicht mehr).
    const zweitNeu = plan.zweit ? !alt?.block.includes(`angaben.${plan.zweit.name}`) : /\? angaben\.[a-z0-9_]+ :/.test(alt?.block ?? "");
    if (alt && alt.feld && (!felder.some((x) => x.name === alt.feld) || zweitNeu)) {
      text = text.replace(alt.block, "");
      text = wartetAufEntfernen(text, alt.feld);
      const testDatei = join(backendDir, "test", `bedingung_${flow}.test.mjs`);
      if (existsSync(testDatei)) rmSync(testDatei);
      if (/^ {2}\/\/ Die Bedingungen der Stufen, die nur manchmal kommen, stehen hier\.$/m.test(text)) {
        text = text.replace(/^ {2}\/\/ Die Bedingungen der Stufen, die nur manchmal kommen, stehen hier\.\n/m, (m) => `${m}  // ${flow}: kommt nach dem neuen Formular. Noch zu schreiben, mit Test in test/.\n`);
      }
    } else if (bedingungImCode(text, flow)) {
      // Darf das Feld jetzt leer bleiben („Pflicht nein“ statt „ja“), wartet der Vorgang auf es, auch wenn die Zeile schon steht
      // (Fremdtest 15 nach K38, Runde 2: --build verlangte die Zeile in WARTET_AUF von Hand).
      if (alt?.feld && plan.feld?.name === alt.feld && wartetAufFeld(plan.feld)) text = wartetAufEintragen(text, stelleVon(plan.nach, plan.ausgang), plan.feld.name);
      out.push({ flow, geschrieben: false, schon: true });
      continue;
    }
    if (!plan.zeile) {
      out.push({ flow, geschrieben: false, fehlt: plan.fehlt });
      continue;
    }
    const platzhalter = new RegExp(`^  // ${flow}: kommt [^\\n]*Noch zu schreiben[^\\n]*\\n`, "m");
    const kommentar = plan.feld
      ? `  // ${flow}: kommt ${plan.bedingung.replace(/[.\s]+$/, "")}. Vom Kit aus ${plan.ausgang ? `dem Ausgang „${plan.ausgang}“, ` : ""}Feld „${plan.feld.bezeichnung || plan.feld.name}“${plan.zweit ? ` (nach einem Nein „${plan.zweit.bezeichnung || plan.zweit.name}“)` : ""} und Schwelle ${inWorten(plan.schwelle.wert, plan.schwelle.euro)} geschrieben, Test in test/bedingung_${flow}.test.mjs.\n`
      : `  // ${flow}: kommt ${plan.bedingung.replace(/[.\s]+$/, "")}. Vom Kit aus dem Ausgang „${plan.ausgang}“ der Weiche in ${plan.nach} geschrieben, Test in test/bedingung_${flow}.test.mjs.\n`;
    if (platzhalter.test(text)) text = text.replace(platzhalter, () => `${kommentar}${plan.zeile}\n`);
    else if (/^ {2}if \(nach === null\) return ERSTER_FLOW;$/m.test(text)) text = text.replace(/^ {2}if \(nach === null\) return ERSTER_FLOW;$/m, (m) => `${kommentar}${plan.zeile}\n${m}`);
    else {
      out.push({ flow, geschrieben: false, fehlt: `Die Stelle für die Bedingung in backend/kern/weiter.mjs ist nicht mehr die der Vorlage. Schreib dort: ${plan.zeile.trim()}` });
      continue;
    }
    // Wird der Wert erst nachgetragen, wartet der Vorgang an dieser Stelle auf ihn, statt als genehmigt durchzurutschen.
    // Am Zweig nur an seinem Ausgang: am Ausgang „Hausmeister“ gibt es keinen Kostenvoranschlag, auf den der Vorgang warten könnte.
    if (wartetAufFeld(plan.feld)) text = wartetAufEintragen(text, stelleVon(plan.nach, plan.ausgang), plan.feld.name);
    const testDir = join(backendDir, "test");
    mkdirSync(testDir, { recursive: true });
    const testDatei = join(testDir, `bedingung_${flow}.test.mjs`);
    if (!existsSync(testDatei) || plan.zweit) writeFileSync(testDatei, plan.test);
    out.push({ flow, geschrieben: true, feld: plan.feld, schwelle: plan.schwelle, zeile: plan.zeile.trim() });
  }
  writeFileSync(weiterDatei, text);
  return out;
}

/** Die Zeile, die das Kit für `flow` geschrieben hat: Kommentar und Code, mit dem Feld, an dem sie hängt. */
function kitZeileVon(text, flow) {
  const m = text.match(new RegExp(`^ {2}// ${flow}: kommt [^\\n]*Vom Kit aus[^\\n]*\\n( {2}if \\(nach === [^\\n]*return "${flow}";)\\n`, "m"));
  if (!m) return null;
  return { block: m[0], feld: m[1].match(/angaben\.([a-z0-9_]+)/)?.[1] ?? null };
}

/** Nimmt ein Feld aus `WARTET_AUF`; eine Stelle ohne Feld fällt weg. */
function wartetAufEntfernen(text, feld) {
  const block = text.match(/^export const WARTET_AUF = \{\n([\s\S]*?)^\};$/m);
  if (!block) return text;
  const zeilen = block[1]
    .split("\n")
    .filter(Boolean)
    .map((z) => {
      const m = z.match(/^(\s*(?:"[^"]*"|[^:]+):\s*)(\[.*\]),?\s*$/);
      if (!m) return z;
      const liste = JSON.parse(m[2]).filter((x) => x !== feld);
      return liste.length ? `${m[1]}${JSON.stringify(liste)},` : null;
    })
    .filter(Boolean);
  return text.replace(block[0], `export const WARTET_AUF = {\n${zeilen.length ? `${zeilen.join("\n")}\n` : ""}};`);
}

/** Trägt in `WARTET_AUF` (kern/weiter.mjs) unter `stelle` ein Feld ein; eine Datei ohne den Block bleibt, wie sie ist. */
export function wartetAufEintragen(text, stelle, feld) {
  const block = text.match(/^export const WARTET_AUF = \{\n([\s\S]*?)^\};$/m);
  if (!block) return text;
  const zeilen = block[1].split("\n").filter(Boolean);
  const schluessel = /^[a-z_][a-z0-9_]*$/.test(stelle) ? stelle : JSON.stringify(stelle);
  const da = zeilen.findIndex((z) => z.trim().startsWith(`${schluessel}:`));
  if (da >= 0) {
    const liste = JSON.parse(zeilen[da].replace(/^\s*(?:"[^"]*"|[^:]+):\s*/, "").replace(/,\s*$/, ""));
    if (liste.includes(feld)) return text;
    zeilen[da] = `  ${schluessel}: ${JSON.stringify([...liste, feld])},`;
  } else {
    zeilen.push(`  ${schluessel}: ${JSON.stringify([feld])},`);
  }
  return text.replace(block[0], `export const WARTET_AUF = {\n${zeilen.join("\n")}\n};`);
}
