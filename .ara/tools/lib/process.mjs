/**
 * Das Prozessblatt: der Ablauf eines Hauses, bevor eine App daraus wird.
 *
 * Eine Markdown-Datei mit festen Abschnitten und zwei Tabellen. Dieses Modul liest sie, prueft, ob
 * sie vollstaendig ist, und leitet daraus die Angaben ab, die `app.mjs --new` braucht. Es fragt
 * nichts und schreibt nichts: das Gespraech fuehrt `/process`, den Bau `/app`.
 *
 * **Das Blatt steht in der Sprache des Hauses.** Die Ueberschriften gibt es englisch und deutsch,
 * gelesen werden beide, damit ein Blatt nach einem Wechsel der Sprache im Profil nicht unlesbar
 * wird. Reine Funktionen, bis auf `sheetPath` und `findSheet`.
 */

import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { BUSINESS, customerPath, readFrontmatter } from "./kit.mjs";
import { t } from "./i18n.mjs";
import { describeSheetConnections, planSheetConnections, servicesFromSheet } from "./connections.mjs";
import { conditionalFlowName, parseAenderbar, parseAusloeser, parseFelder, parseStufen } from "./felder.mjs";
import { validName } from "./appfile.mjs";
import { akteAusText, parseAkte } from "./akte.mjs";
import { schwelleLesen } from "./bedingung.mjs";
import { SICHT_KOPF, STAENDE_KOPF, sichtEntwurf, staendeEntwurf } from "./planteile.mjs";

/** Abschnitt zu Kennung, mit den Ueberschriften beider Sprachen. */
const SECTIONS = Object.freeze({
  aim: ["Aim", "Ziel"],
  trigger: ["Trigger", "Auslöser"],
  steps: ["Steps", "Schritte"],
  papers: ["Papers", "Papiere"],
  decisions: ["Decisions", "Entscheidungen"],
  services: ["Outside services", "Dienste von außen"],
  exceptions: ["Exceptions", "Ausnahmen"],
  visibility: ["Who sees what", "Wer sieht was"],
  excluded: ["Not part of it", "Gehört nicht dazu"],
  open: ["Open", "Offen"],
});

/** Spalten der beiden Tabellen: Kennung zu den Kopfzeilen beider Sprachen. */
const COLUMNS = Object.freeze({
  steps: { no: ["No", "Nr"], who: ["Who", "Wer"], does: ["Does what", "Tut was"], paper: ["With which paper", "Mit welchem Papier"], when: ["When", "Wann"] },
  papers: {
    paper: ["Paper", "Papier"],
    contents: ["What stands on it", "Was darauf steht"],
    read: ["Fields to read", "Zu lesende Felder"],
    changeable: ["May be corrected", "Änderbar"],
    personal: ["Personal data", "Personenbezogen"],
    lies: ["Lies today", "Liegt heute"],
  },
  decisions: {
    after: ["After step", "Nach Schritt"],
    stage: ["Stage", "Stufe"],
    who: ["Who decides", "Wer entscheidet"],
    cases: ["In which cases", "In welchen Fällen"],
    basis: ["Based on what", "Worauf es sich stützt"],
    no: ["If no", "Bei Nein"],
    outcomes: ["Outcomes", "Ausgänge"],
    deadline: ["Deadline", "Frist"],
  },
  // „Wer sieht was“ darf eine Tabelle tragen: je Feld, wer es sieht und wer es ändert (K35, Fremdtests 11 bis 13 nach K34).
  sicht: {
    feld: ["Field", "Feld"],
    sehen: ["Who sees it", "Wer sieht es"],
    aendern: ["Who changes it", "Wer ändert es"],
  },
});

/**
 * Spalten, die ein Blatt tragen darf und nicht muss: ohne „Ausgänge“ ist jede Entscheidung ein Ja oder Nein, ohne
 * „Frist“ kommt sie aus dem Schritt des Entscheiders. Wer entscheidet, hat oft keinen eigenen Schritt (das
 * Entscheiden ist keiner), und die Frist landete dann in „Wer entscheidet“ und von dort in jedem Text (Fremdtests 11, 12 nach K34).
 */
const OPTIONAL_COLUMNS = new Set(["outcomes", "deadline"]);

/** Die Schluessel der Zeilen im Abschnitt Ausloeser. */
const TRIGGER_KEYS = Object.freeze({
  what: ["What sets it off", "Was es anstößt"],
  often: ["How often", "Wie oft"],
  who: ["Who starts it", "Wer es anstößt"],
  kit: ["Starts by", "Startet durch"],
});

const lower = (s) => String(s).trim().toLowerCase();
const is = (names, text) => names.some((n) => lower(n) === lower(text));

/** Eine Zelle ohne Inhalt: leer oder ein Strich. "nein" ist hier eine Antwort, kein Nichts. */
export const isNothing = (cell) => /^\s*(?:-+|\u2013|\u2014|n\/a)?\s*$/i.test(String(cell ?? ""));

/** Eine Zelle, die "keine" sagt, wo eine Liste steht (zu lesende, aenderbare Felder). */
export const isNone = (cell) =>
  isNothing(cell) || /^\s*(?:none|no|keine?r?s?|nein)\s*$/i.test(String(cell)) || /^\s*(?:not said|nicht gesagt)\b.*(?:see open|siehe offen)\s*$/i.test(String(cell));

/**
 * Kommt eine Entscheidung immer, nur in manchen Faellen, oder sagt die Zelle es nicht klar?
 *
 * Die Vorlage fragt „<immer, oder nur wenn ...>“, und Menschen schreiben frei: „immer, bei jedem
 * neuen Rezept“ ist immer, „immer wenn ein Auftrag storniert wird“ ist nur manchmal (Fremdtest 5,
 * 03.12.2026). Was weder so noch so zu lesen ist, ist `unclear`: `--check` fragt nach, statt zu raten.
 * Gibt `always`, `some`, `unclear` oder `null` (leere Zelle).
 */
const COND_WORD = /^(?:nur|wenn|falls|sofern|sobald|soweit|außer|ausser|ausgenommen|ausnahmsweise|manchmal|selten|gelegentlich|bei bedarf|im ausnahmefall|ab|über|ueber|unter|mehr als|weniger als|only|if|when|whenever|unless|except|sometimes|rarely|occasionally|on demand|in case|above|below|over|under|more than|less than|from)\b/;
const ALWAYS_HEAD = /^(?:immer|stets|grundsätzlich|grundsaetzlich|ausnahmslos|jedes ?mal|in allen fällen|in allen faellen|(?:(?:bei|für|fuer|nach|zu|vor|in|an|auf|mit)\s+)?(?:jede[mnrs]?|alle[mn]?)\b(?:\s+fall)?|pro\b|always|every ?time|(?:(?:for|in|on|at|after|with|before)\s+)?(?:every|each|all)\b)/;
const EXCEPT_WORD = /\b(?:nur|außer|ausser|ausgenommen|wenn|falls|sofern|only|except|unless|if|when|whenever)\b/;
const THRESHOLD = /(?:^|\s)(?:ab|über|ueber|unter|mehr als|weniger als|bis|above|over|below|under|more than|less than|up to|from)\s+[\d.,]+/;
export function caseKind(cell) {
  if (isNothing(cell)) return null;
  const text = String(cell).trim().toLowerCase().replace(/^[„"'(]+/, "");
  const head = text.match(ALWAYS_HEAD);
  if (head) {
    // Was nach dem Wort fuer „immer“ steht: eine Erlaeuterung, oder eine Bedingung („immer, wenn ...“, „jedes Mal außer ...“).
    const rest = text.slice(head[0].length).replace(/^[\s,;:.()\u2013\u2014-]+/, "");
    // „jede Rechnung ab 5.000 Euro“: eine Schwelle mit Zahl macht aus jedem Fall nur manche.
    return EXCEPT_WORD.test(rest) || THRESHOLD.test(rest) ? "some" : "always";
  }
  if (COND_WORD.test(text)) return "some";
  // „bei Verträgen“, „bei Neukunden“: eine Gruppe von Faellen, nicht jeder Fall.
  if (/^(?:bei|für|fuer|for|with|on)\s+\S/.test(text)) return "some";
  return "unclear";
}

/** Eine Entscheidung, die in jedem Fall kommt, und nicht nur in manchen. */
export const isAlways = (cell) => caseKind(cell) === "always";

/** Eine Entscheidung, die nur in manchen Faellen kommt. */
export const isSometimes = (cell) => caseKind(cell) === "some";

/**
 * Die Bedingung als Satzteil nach „Die Stufe kommt …“: „nur wenn ein Rezept abgesetzt wurde“ wird
 * „nur, wenn ein Rezept abgesetzt wurde“, „ab 5.000 Euro“ wird „nur in diesen Fällen: ab 5.000 Euro“.
 * `de` erzwingt Deutsch (Flow und README einer App sind deutsch), sonst die Sprache des Hauses.
 */
export function onlyWhen(cell, { de = false } = {}) {
  const raw = String(cell ?? "").trim().replace(/[.\s]+$/, "");
  const lang = (en, deText) => (de ? deText : t(en, deText));
  const wenn = raw.match(/^(?:nur,?\s+)?(?:wenn|falls|sofern)\s+(.+)$/i);
  if (wenn) return lang(`only if ${wenn[1]}`, `nur, wenn ${wenn[1]}`);
  const ifs = raw.match(/^(?:only\s+)?(?:if|when|whenever)\s+(.+)$/i);
  if (ifs) return lang(`only if ${ifs[1]}`, `nur, wenn ${ifs[1]}`);
  // „nur ab 500 Euro“ steht schon richtig, „ab 10.000 Euro“ und „bei Verträgen“ bekommen ihr „nur“, alles andere einen Doppelpunkt.
  if (/^(?:nur|only)\b/i.test(raw)) return raw.charAt(0).toLowerCase() + raw.slice(1);
  if (/^(?:ab|über|ueber|unter|bis|bei|für|fuer|mehr als|weniger als)\s/i.test(raw)) return lang(`only ${raw}`, `nur ${raw.charAt(0).toLowerCase()}${raw.slice(1)}`);
  if (/^(?:above|over|under|below|from|for|with|more than|less than|up to)\s/i.test(raw)) return lang(`only ${raw}`, `nur ${raw}`);
  return lang(`only in these cases: ${raw}`, `nur in diesen Fällen: ${raw}`);
}

/** Was „nicht gesagt, siehe Offen“ am Ende einer Zelle anhaengt, ohne den Teil davor. */
export const stated = (cell) => {
  if (isNothing(cell)) return "";
  const text = String(cell).trim().replace(/[,;.]?\s*(?:sonst |otherwise |else )?(?:nicht gesagt|not said)\b[^|]*$/i, "").trim();
  return isNothing(text) ? "" : text;
};

/**
 * Der erste Satzteil: bis zum ersten Komma oder Semikolon außerhalb einer Klammer, ohne eine Klammer, die
 * darin aufgeht und nicht zugeht. „betroffen ist (Dach, Treppenhaus)“ blieb sonst „betroffen ist (Dach“
 * (Fremdtest 3 nach Fremdtest 5).
 */
export function firstClause(text) {
  const s = String(text ?? "").trim();
  let tiefe = 0;
  let ende = s.length;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "(" || c === "[") tiefe++;
    else if ((c === ")" || c === "]") && tiefe > 0) tiefe--;
    else if ((c === "," || c === ";") && tiefe === 0) {
      ende = i;
      break;
    }
  }
  let teil = s.slice(0, ende).trim();
  const offen = teil.lastIndexOf("(");
  if (offen >= 0 && teil.indexOf(")", offen) < 0) teil = teil.slice(0, offen).trim();
  return teil;
}

/** Hoechstens so viele Zeichen traegt der Titel: er ist der Name der App in der Seitenleiste. */
export const TITLE_MAX = 30;

/** Ein Kurzname aus einem langen deutschen Titel: die Hauptwoerter vor dem ersten Verb („Heilmittelverordnungen prüfen“ zu „Heilmittelverordnungen“). */
function shortTitle(title) {
  const words = String(title).trim().split(/\s+/);
  const lead = [];
  for (const w of words) {
    if (!/^[A-ZÄÖÜ]/.test(w) && lead.length) break;
    lead.push(w);
  }
  const kurz = lead.join(" ").replace(/[,;:]+$/, "");
  return kurz && kurz.length <= TITLE_MAX && kurz !== title ? kurz : null;
}

/** Ein Platzhalter der Vorlage, der stehen geblieben ist. */
const PLACEHOLDER = /<[^<>\n]{2,}>/;

/** Wo Blaetter liegen: im Kundenordner, sonst im Ordner des Hauses. */
export function sheetDir(customer = null) {
  return customer ? join(customerPath(customer), "processes") : join(BUSINESS, "processes");
}

/** Pfad eines Blattes. Prueft nicht, ob es existiert. */
export function sheetPath(name, customer = null) {
  return join(sheetDir(customer), `${name}.md`);
}

/** Alle Blaetter an einem Ort, nach Kennung. */
export function listSheets(customer = null) {
  const dir = sheetDir(customer);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && /^[a-z0-9][a-z0-9-]*\.md$/.test(e.name))
    .map((e) => e.name.replace(/\.md$/, ""))
    .sort();
}

/** Die Zeilen einer Markdown-Tabelle als Zellenlisten, ohne Kopf und Trennzeile. */
function tableRows(lines) {
  const rows = lines
    .filter((l) => l.trim().startsWith("|"))
    .map((l) =>
      l
        .trim()
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((c) => c.trim())
    );
  const head = rows[0] ?? [];
  const body = rows.slice(1).filter((r) => !r.every((c) => /^:?-{2,}:?$/.test(c)));
  return { head, body };
}

/** Eine Tabelle als Liste von Objekten nach den Kennungen von `columns`. */
function tableObjects(lines, columns) {
  const { head, body } = tableRows(lines);
  const index = {};
  for (const [key, names] of Object.entries(columns)) {
    const at = head.findIndex((h) => is(names, h));
    if (at >= 0) index[key] = at;
  }
  const missing = Object.keys(columns).filter((k) => !(k in index) && !OPTIONAL_COLUMNS.has(k));
  const rows = body.map((cells) => Object.fromEntries(Object.keys(index).map((k) => [k, cells[index[k]] ?? ""])));
  return { rows, missing, head };
}

/** Zerlegt ein Blatt in Frontmatter, Titel und Abschnitte (Zeilen ohne Zitat- und Leerzeilen am Rand). */
export function parseSheet(path) {
  const { fields, body, exists } = readFrontmatter(path);
  const sections = {};
  const unknown = [];
  let key = null;
  let title = "";
  for (const raw of body.split(/\r?\n/)) {
    const h1 = raw.match(/^#\s+(.+?)\s*$/);
    if (h1 && !title) {
      title = h1[1];
      continue;
    }
    const h2 = raw.match(/^##\s+(.+?)\s*$/);
    if (h2) {
      key = Object.keys(SECTIONS).find((k) => is(SECTIONS[k], h2[1])) ?? null;
      if (key) sections[key] ??= [];
      else unknown.push(h2[1]);
      continue;
    }
    if (key && !raw.trim().startsWith(">")) sections[key].push(raw);
  }
  const text = (k) => (sections[k] ?? []).filter((l) => l.trim()).join("\n");
  const bullets = (k) =>
    (sections[k] ?? [])
      .map((l) => l.match(/^\s*[-*]\s+(.*\S)\s*$/))
      .filter(Boolean)
      .map((m) => m[1]);
  const trigger = {};
  for (const line of bullets("trigger")) {
    const pair = line.match(/^([^:]+):\s*(.*)$/);
    if (!pair) continue;
    const k = Object.keys(TRIGGER_KEYS).find((x) => is(TRIGGER_KEYS[x], pair[1]));
    if (k) trigger[k] = pair[2].trim();
  }
  return {
    exists,
    fields,
    title: title || fields.title || "",
    sections,
    unknown,
    text,
    trigger,
    steps: tableObjects(sections.steps ?? [], COLUMNS.steps),
    papers: tableObjects(sections.papers ?? [], COLUMNS.papers),
    decisions: tableObjects(sections.decisions ?? [], COLUMNS.decisions),
    exceptions: bullets("exceptions"),
    services: bullets("services"),
    open: bullets("open"),
    // Je Feld, wer es sieht und ändert, aus der Tabelle unter „Wer sieht was“; leer, wenn das Blatt keine trägt.
    sicht: tableObjects(sections.visibility ?? [], COLUMNS.sicht).rows.filter((r) => !isNothing(r.feld)),
    // Wie die Akte im Haus heißt („das Haus, die Häuser“), für Muster 7; `null`, wenn das Blatt es nicht sagt.
    akte: ((w) => (w && !isNothing(w) ? w : null))(akteAusText(text("visibility"))),
  };
}

const names = (key) => `"${t(SECTIONS[key][0], SECTIONS[key][1])}"`;

/**
 * Prueft, ob das Blatt vollstaendig ist. Ein Befund hat `level`: `error` stoppt (daraus laesst sich
 * keine App ableiten), `hint` sagt nur etwas. Jeder Satz sagt, was fehlt und wo.
 */
export function checkSheet(sheet) {
  const out = [];
  const err = (en, de) => out.push({ level: "error", message: t(en, de) });
  const hint = (en, de) => out.push({ level: "hint", message: t(en, de) });
  if (!sheet.exists) return [{ level: "error", message: t("The sheet does not exist.", "Das Blatt gibt es nicht.") }];

  if (!validName(sheet.fields.process)) {
    err(
      'The head needs "process:" with an id of lower case letters, digits and hyphens.',
      'Im Kopf fehlt „process:“ mit einer Kennung aus Kleinbuchstaben, Ziffern und Bindestrichen.'
    );
  }
  // Das Wort des Hauses für eine Akte (Muster 7) nur mit Artikel und Mehrzahl: ohne sie gibt es keine Sätze.
  if (sheet.akte && parseAkte(sheet.akte).error) {
    err(`"${t(SECTIONS.visibility[0], SECTIONS.visibility[1])}": ${parseAkte(sheet.akte).error}`, `„${t(SECTIONS.visibility[0], SECTIONS.visibility[1])}“: ${parseAkte(sheet.akte).error}`);
  }
  if (!sheet.title || PLACEHOLDER.test(sheet.title)) err("The sheet has no title.", "Das Blatt hat keinen Titel.");
  else if (sheet.title.length > TITLE_MAX) {
    const kurz = shortTitle(sheet.title);
    err(
      `The title "${sheet.title}" has ${sheet.title.length} characters. It becomes the name of the app in the sidebar, at most ${TITLE_MAX}: a short name for the thing, like "Holiday requests". Change it in the head (title:) and in the first heading.`,
      `Der Titel „${sheet.title}“ hat ${sheet.title.length} Zeichen. Er wird der Name der App in der Seitenleiste, höchstens ${TITLE_MAX}: ein Kurzname für die Sache, etwa ${kurz ? `„${kurz}“` : "„Urlaubsanträge“"}. Ändere ihn im Kopf (title:) und in der ersten Überschrift.`
    );
  }

  for (const key of Object.keys(SECTIONS)) {
    if (key === "open" || key === "services") continue;
    if (!(key in sheet.sections)) {
      err(`The section ${names(key)} is missing.`, `Der Abschnitt ${names(key)} fehlt.`);
    }
  }
  for (const key of Object.keys(SECTIONS)) {
    const body = (sheet.sections[key] ?? []).join("\n");
    if (PLACEHOLDER.test(body)) {
      err(
        `In ${names(key)} a placeholder is still there: ${body.match(PLACEHOLDER)[0]}. Say what the house really does, or move it to Open.`,
        `In ${names(key)} steht noch ein Platzhalter: ${body.match(PLACEHOLDER)[0]}. Sag, was das Haus wirklich tut, oder schieb es nach Offen.`
      );
    }
  }
  for (const key of ["aim", "visibility", "excluded"]) {
    if (key in sheet.sections && !sheet.text(key)) {
      err(`The section ${names(key)} is empty.`, `Der Abschnitt ${names(key)} ist leer.`);
    }
  }
  // „Kosten sehen nur Büro und Inhaber“ ohne Tabelle: welche Felder, sagt erst eine Zeile je Feld; sonst geht die Einschränkung
  // still verloren und jeder mit Zugang sieht den Betrag (Fremdtests 11 bis 13 nach K34, Runde 4).
  const sichtText = (sheet.sections.visibility ?? []).filter((l) => !l.trim().startsWith("|")).join(" ");
  if (!sheet.sicht?.length && /\b(?:sehen|sieht|sees|see)\s+nur\b|\bnur\b[^.\n]*\b(?:sehen|sieht)\b|\bonly\b[^.\n]*\bsees?\b/i.test(sichtText)) {
    hint(
      `${names("visibility")} restricts what some see, and names no fields in a table. Add one row per field: "| Field | Who sees it | Who changes it |", e.g. "| Costs | office, quality officer, owner | office |"; the app then filters it in the backend.`,
      `${names("visibility")} schränkt ein, was manche sehen, und nennt die Felder in keiner Tabelle. Eine Zeile je Feld dazu: „| Feld | Wer sieht es | Wer ändert es |“, etwa „| Kosten | Büro, Qualitätsbeauftragte, Inhaber | Büro |“; die App filtert es dann im Backend.`
    );
  }
  if ("exceptions" in sheet.sections && !sheet.exceptions.length && !sheet.text("exceptions")) {
    err(`The section ${names("exceptions")} is empty. "None known" is an answer, then write it.`, `Der Abschnitt ${names("exceptions")} ist leer. „Keine bekannt“ ist eine Antwort, dann schreib sie hin.`);
  }

  // Auslöser
  for (const k of ["what", "often", "who"]) {
    if ("trigger" in sheet.sections && !sheet.trigger[k]) {
      err(`The trigger lacks the line "${TRIGGER_KEYS[k][0]}".`, `Beim Auslöser fehlt die Zeile „${TRIGGER_KEYS[k][1]}“.`);
    }
  }
  if (sheet.trigger.kit) {
    const parsed = parseAusloeser(sheet.trigger.kit);
    if (parsed.error) out.push({ level: "error", message: parsed.error });
  }

  // Schritte
  const steps = sheet.steps;
  if ("steps" in sheet.sections) {
    if (steps.missing.length) {
      err(`The table of steps lacks columns: ${steps.missing.join(", ")}.`, `Der Tabelle der Schritte fehlen Spalten: ${steps.missing.join(", ")}.`);
    } else if (steps.rows.length < 2) {
      err("A process has at least two steps, otherwise nobody hands anything on.", "Ein Ablauf hat mindestens zwei Schritte, sonst gibt niemand etwas weiter.");
    }
    steps.rows.forEach((row, i) => {
      if (Number(row.no) !== i + 1) err(`Step ${i + 1} is numbered "${row.no}". Number them 1, 2, 3 without gaps.`, `Schritt ${i + 1} trägt die Nummer „${row.no}“. Nummeriere 1, 2, 3 ohne Lücke.`);
      for (const k of ["who", "does", "when"]) {
        if (isNothing(row[k])) err(`Step ${i + 1} has no "${COLUMNS.steps[k][0]}".`, `Schritt ${i + 1} hat kein „${COLUMNS.steps[k][1]}“.`);
      }
    });
  }

  // Papiere
  const papers = sheet.papers;
  const paperNames = new Set(papers.rows.map((r) => lower(r.paper)));
  if ("papers" in sheet.sections) {
    if (papers.missing.length) {
      err(`The table of papers lacks columns: ${papers.missing.join(", ")}.`, `Der Tabelle der Papiere fehlen Spalten: ${papers.missing.join(", ")}.`);
    }
    for (const row of papers.rows) {
      if (isNothing(row.paper)) {
        err("A row of the papers has no name.", "Eine Zeile der Papiere hat keinen Namen.");
        continue;
      }
      if (isNothing(row.personal)) {
        err(`The paper "${row.paper}": say whether personal data stands on it, yes or no.`, `Das Papier „${row.paper}“: sag, ob personenbezogene Daten darauf stehen, ja oder nein.`);
      }
      if (!isNone(row.read)) {
        const felder = parseFelder(row.read);
        if (felder.error) out.push({ level: "error", message: `${row.paper}: ${felder.error}` });
        else if (!isNone(row.changeable)) {
          const änderbar = parseAenderbar(row.changeable, felder.felder);
          if (änderbar.error) out.push({ level: "error", message: `${row.paper}: ${änderbar.error}` });
        }
      }
    }
    // Jedes Papier, das ein Schritt nennt, steht in der Tabelle.
    for (const [i, row] of steps.rows.entries()) {
      if (isNothing(row.paper)) continue;
      for (const p of row.paper.split(",").map((x) => x.trim()).filter(Boolean)) {
        if (!paperNames.has(lower(p))) {
          err(`Step ${i + 1} names the paper "${p}", which is not in the table of papers.`, `Schritt ${i + 1} nennt das Papier „${p}“, das nicht in der Tabelle der Papiere steht.`);
        }
      }
    }
  }

  // Entscheidungen
  const decisions = sheet.decisions;
  if ("decisions" in sheet.sections) {
    if (decisions.rows.length === 0 && !decisions.missing.length && decisions.head.length === 0 && !sheet.text("decisions")) {
      err(`The section ${names("decisions")} is empty. If nobody decides, write that sentence.`, `Der Abschnitt ${names("decisions")} ist leer. Entscheidet niemand, schreib diesen Satz hin.`);
    }
    if (decisions.head.length && decisions.missing.length) {
      err(`The table of decisions lacks columns: ${decisions.missing.join(", ")}.`, `Der Tabelle der Entscheidungen fehlen Spalten: ${decisions.missing.join(", ")}.`);
    }
    const stages = [];
    for (const [i, row] of decisions.rows.entries()) {
      const after = Number(row.after);
      if (!Number.isInteger(after) || after < 1 || after > steps.rows.length) {
        err(`Decision ${i + 1} follows step "${row.after}", and there is no such step.`, `Entscheidung ${i + 1} folgt auf Schritt „${row.after}“, den es nicht gibt.`);
      }
      for (const k of ["stage", "who", "cases"]) {
        if (isNothing(row[k])) err(`Decision ${i + 1} has no "${COLUMNS.decisions[k][0]}".`, `Entscheidung ${i + 1} hat kein „${COLUMNS.decisions[k][1]}“.`);
      }
      stages.push(row.stage);
      if (caseKind(row.cases) === "unclear") {
        err(
          `Decision ${i + 1} (${row.stage}): "${row.cases}" does not say whether it comes always or only in some cases. Write "always" (an explanation may follow, "always, for every new order") or "only if ...".`,
          `Entscheidung ${i + 1} (${row.stage}): „${row.cases}“ sagt nicht, ob sie immer kommt oder nur in manchen Fällen. Schreib „immer“ (gern mit Erläuterung, „immer, bei jedem neuen Auftrag“) oder „nur wenn …“.`
        );
      }
      // Die Frist der Entscheidung: lesbar, sonst gälte still die Vorgabe von 24 Stunden.
      if (stated(row.deadline)) {
        const eil = eilFristAusText(row.deadline);
        const rest = eil ? String(row.deadline).replace(/\s+/g, " ").replace(eil.text, " ") : row.deadline;
        if (!fristAusWann(rest) && !eil) {
          err(
            `Decision ${i + 1} (${row.stage}): "${row.deadline}" is no deadline the kit can read. Write it like "within two working days", "the same day" or "within 4 hours", for urgent cases add "in an emergency at once".`,
            `Entscheidung ${i + 1} (${row.stage}): „${row.deadline}“ ist keine Frist, die das Kit lesen kann. Schreib sie wie „innerhalb von zwei Arbeitstagen“, „am selben Tag“ oder „innerhalb von 4 Stunden“, für eilige Fälle dazu „bei Notfall sofort“.`
          );
        }
      }
      // Kontrakt 16: eine Weiche mit benannten Ausgängen, je Ausgang der Schritt, mit dem es weitergeht.
      if (!isNothing(row.outcomes)) {
        const ausgaenge = parseAusgaenge(row.outcomes);
        if (ausgaenge?.error) err(`Decision ${i + 1} (${row.stage}): ${ausgaenge.error}`, `Entscheidung ${i + 1} (${row.stage}): ${ausgaenge.error}`);
        else if (Array.isArray(ausgaenge)) {
          if (ausgaenge.length < 2 || ausgaenge.length > 5) {
            err(
              `Decision ${i + 1} (${row.stage}) has ${ausgaenge.length} outcome(s). A branch has two to five; a plain yes or no needs none ("-").`,
              `Entscheidung ${i + 1} (${row.stage}) hat ${ausgaenge.length} Ausgang/Ausgänge. Eine Weiche hat zwei bis fünf; ein schlichtes Ja oder Nein braucht keine („-“).`
            );
          }
          const kennungen = ausgaenge.map((a) => a.kennung);
          if (new Set(kennungen).size !== kennungen.length) {
            err(`Decision ${i + 1} (${row.stage}): two outcomes have the same name.`, `Entscheidung ${i + 1} (${row.stage}): zwei Ausgänge heißen gleich.`);
          }
          for (const a of ausgaenge) {
            if (a.schritt === "ende") continue;
            if (a.schritt > steps.rows.length || a.schritt <= after) {
              err(
                `Decision ${i + 1} (${row.stage}): the outcome "${a.wort}" goes on with step ${a.schritt}, and that is no step after step ${row.after}.`,
                `Entscheidung ${i + 1} (${row.stage}): der Ausgang „${a.wort}“ geht mit Schritt ${a.schritt} weiter, und das ist kein Schritt nach Schritt ${row.after}.`
              );
            }
          }
        }
      }
      // Eine Stufe nach einer Weiche: an welchem Ausgang hängt sie? Zwei Ausgänge zugleich sind ein Widerspruch.
      const zweig = zweigVon(sheet, row);
      if (zweig?.mehrdeutig) {
        err(
          `Decision ${i + 1} (${row.stage}) hangs on more than one outcome (${zweig.mehrdeutig.map((z) => `${z.stufe}: ${z.ausgang.wort}`).join(", ")}). Name exactly one in "${COLUMNS.decisions.cases[0]}".`,
          `Entscheidung ${i + 1} (${row.stage}) hängt an mehr als einem Ausgang (${zweig.mehrdeutig.map((z) => `${z.stufe}: ${z.ausgang.wort}`).join(", ")}). Nenne genau einen in „${COLUMNS.decisions.cases[1]}“.`
        );
      } else if (!zweig && isSometimes(row.cases)) {
        const weiche = decisions.rows.find((w) => w !== row && Number(w.after) <= Number(row.after) && Array.isArray(parseAusgaenge(w.outcomes)));
        if (weiche) {
          hint(
            `Decision ${i + 1} (${row.stage}) comes after the branch "${weiche.stage}" and names none of its outcomes. Then it comes in every branch when its condition holds. If it belongs to one branch, name the outcome in "${COLUMNS.decisions.cases[0]}" ("only for ${parseAusgaenge(weiche.outcomes)[0].wort}, if ...").`,
            `Entscheidung ${i + 1} (${row.stage}) kommt nach der Weiche „${weiche.stage}“ und nennt keinen ihrer Ausgänge. Dann kommt sie in jedem Zweig, wenn ihre Bedingung gilt. Gehört sie zu einem Zweig, nenne den Ausgang in „${COLUMNS.decisions.cases[1]}“ („nur bei ${parseAusgaenge(weiche.outcomes)[0].wort}, wenn …“).`
          );
        }
      }
      // Geht ein Nein zur Klärung an eine Weiche zurück, entscheidet sie neu eingereicht wieder nur zwischen ihren
      // Ausgängen. Sagt „Bei Nein“ ein anderes Ergebnis („ob eine Nacharbeit reicht“), fehlt es dort als Ausgang
      // (Fremdtest 11 nach K34, Runde 2: das Nein des Inhabers ließ sich nur mit „Labor“ oder „Praxis“ beantworten).
      const klaert = klaerenAn(sheet, row);
      const klaertWeiche = klaert && klaert !== "weiter" ? decisions.rows.find((w) => !isNothing(w.stage) && w.stage.trim() === klaert && Array.isArray(parseAusgaenge(w.outcomes))) : null;
      // Nennt die Weiche das Ergebnis schon („ob eine Nacharbeit reicht“, und „Nacharbeit“ ist ein Ausgang), schweigt er (Runde 4).
      const nachOb = String(row.no ?? "").split(/\bob\b|\bwhether\b/i).slice(1).join(" ");
      const schonDa = klaertWeiche && parseAusgaenge(klaertWeiche.outcomes).some((a) => nachOb && new RegExp(`(?<![\\p{L}])${a.wort.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "iu").test(nachOb));
      const dazu = klaertWeiche && !schonDa ? klaerungsAusgaenge(sheet).get(klaertWeiche) : null;
      if (dazu) {
        hint(
          `After a no from "${row.stage}", the case goes back to the branch "${klaertWeiche.stage}" (${String(row.no).replace(/\s+/g, " ")}). The kit adds "${dazu.wort}" as an outcome there, without a stage after it, so the clarification can end that way. If it goes on with a step of its own, add it to the row of "${klaertWeiche.stage}" yourself.`,
          `Nach einem Nein von „${row.stage}“ geht der Fall an die Weiche „${klaertWeiche.stage}“ zurück (${String(row.no).replace(/\s+/g, " ")}). Das Kit nimmt dort „${dazu.wort}“ als Ausgang dazu, ohne Stufe danach, damit die Klärung so enden kann. Geht es danach mit einem eigenen Schritt weiter, trag ihn selbst in die Zeile von „${klaertWeiche.stage}“ ein.`
        );
      } else if (klaertWeiche && !schonDa) {
        const worte = parseAusgaenge(klaertWeiche.outcomes).map((a) => a.wort);
        hint(
          `After a no from "${row.stage}", the case goes back to the branch "${klaertWeiche.stage}" (${String(row.no).replace(/\s+/g, " ")}). Submitted again, it decides only between ${worte.join(", ")}. If the clarification can end differently (a repair instead of a new piece, say), add that as an outcome in the row of "${klaertWeiche.stage}" with its next step.`,
          `Nach einem Nein von „${row.stage}“ geht der Fall an die Weiche „${klaertWeiche.stage}“ zurück (${String(row.no).replace(/\s+/g, " ")}). Neu eingereicht entscheidet sie nur zwischen ${worte.join(", ")}. Kann die Klärung anders enden (etwa „Nacharbeit“ statt einer neuen Arbeit), nimm das als Ausgang in die Zeile von „${klaertWeiche.stage}“, mit seinem nächsten Schritt.`
        );
      }
      // Eine Schwelle mit Betrag: gilt sie netto oder brutto? Das Blatt soll es sagen, nicht /app raten (Fremdtest 2).
      // Steht die Frage schon unter Offen, ist sie gestellt, und der Hinweis wiederholt sie nicht (Fremdtest 12).
      const offenNetto = sheet.open.some((o) => /(?:netto|brutto|mwst|ust\b|mehrwertsteuer|\bnet\b|gross|vat)/i.test(o));
      if (!offenNetto && /\d/.test(row.cases) && /(?:euro|eur\b|€)/i.test(row.cases) && !/(?:netto|brutto|mwst|ust|mehrwertsteuer|net\b|gross|vat)/i.test(row.cases)) {
        hint(
          `Decision ${i + 1} (${row.stage}) depends on an amount (${row.cases}). Say whether it is net or gross, in the cell or under Open.`,
          `Entscheidung ${i + 1} (${row.stage}) hängt an einem Betrag (${row.cases}). Sag, ob er netto oder brutto gilt, in der Zelle oder unter Offen.`
        );
      }
      if (isSometimes(row.cases)) {
        hint(
          `Decision ${i + 1} (${row.stage}) comes only in some cases (${row.cases}). It is built as a flow of its own that the app starts only then; the condition is code in the backend that /app writes, and --build stops until it starts the flow.`,
          `Entscheidung ${i + 1} (${row.stage}) kommt nur in manchen Fällen (${row.cases}). Sie wird als eigener Flow gebaut, den die App nur dann startet; die Bedingung ist Code im Backend, den /app schreibt, und --build hält an, bis er den Flow startet.`
        );
      }
    }
    if (stages.length) {
      const parsed = parseStufen(stages.filter((s) => !isNothing(s)).join(","));
      if (parsed.error) out.push({ level: "error", message: parsed.error });
    }
    if (!decisions.rows.length) {
      hint("No decision: the app still has the one approval of the scaffold, the plan says so.", "Keine Entscheidung: die App behält die eine Freigabe der Vorlage, der Plan sagt es.");
    }
  }

  if (!("services" in sheet.sections) || (!sheet.services.length && !sheet.text("services"))) {
    hint(
      `The section ${names("services")} is missing or empty. Ask whether the process calls on anything outside the device (a mail provider, a tax portal, a bank, a lookup on the internet); "None" is an answer. Until then no connection is suggested.`,
      `Der Abschnitt ${names("services")} fehlt oder ist leer. Frag, ob der Ablauf etwas außerhalb des Geräts in Anspruch nimmt (Mail-Anbieter, Steuerportal, Bank, Nachschlagen im Internet); „Keine“ ist eine Antwort. Bis dahin wird keine Verbindung vorgeschlagen.`
    );
  }
  if (!sheet.open.length) {
    hint("Nothing under Open. Is everything really clear?", "Unter Offen steht nichts. Ist wirklich alles klar?");
  }
  for (const heading of sheet.unknown) {
    hint(`The heading "${heading}" is not one of the sheet's sections and is not read.`, `Die Überschrift „${heading}“ gehört nicht zu den Abschnitten des Blattes und wird nicht gelesen.`);
  }
  return out;
}

/**
 * Was `app.mjs --new` aus dem Blatt macht. Nur das, was im Blatt steht; ein Wert, den das Blatt nicht
 * traegt, fehlt hier und die Vorlage behaelt ihren.
 *
 * - `stufen`: die Stufen der Entscheidungen, in der Reihenfolge der Schritte.
 * - `felder`, `aenderbar`: die Vereinigung der Papiere, die das Geraet lesen soll.
 * - `arten`: wird gelesen, so bestaetigt ein Mensch das Ergebnis.
 * - `ausloeser`: die Zeile "Startet durch".
 */
export function deriveApp(sheet) {
  const out = { titel: sheet.title };
  out.beschreibung = describeApp(sheet);

  if (sheet.trigger.kit) {
    const parsed = parseAusloeser(sheet.trigger.kit);
    if (!parsed.error && !(parsed.ausloeser.length === 1 && parsed.ausloeser[0].typ === "hand")) out.ausloeser = sheet.trigger.kit;
  }

  const decided = [...sheet.decisions.rows].filter((r) => !isNothing(r.stage)).sort((a, b) => Number(a.after) - Number(b.after));
  // Eine Stufe, die nur manchmal kommt, steht nicht im Flow `freigabe` (der fragt jede Stufe in jedem
  // Lauf), sondern in einem eigenen Flow, den die App nur bei erfuellter Bedingung startet.
  // Eine Stufe am Zweig einer Weiche kommt nur dort, auch wenn sie dort immer kommt: ein eigener Flow, den die
  // App nach diesem Ausgang startet (Kontrakt 16, Fremdtests 11 und 12).
  const zweigVonRow = new Map(decided.map((r) => [r, ((z) => (z && !z.mehrdeutig ? z : null))(zweigVon(sheet, r))]));
  const always = decided.filter((r) => isAlways(r.cases) && !zweigVonRow.get(r));
  const some = decided.filter((r) => isSometimes(r.cases) || zweigVonRow.get(r));
  const faelleVon = (r) => (isSometimes(r.cases) ? String(r.cases) : `bei Ausgang „${zweigVonRow.get(r).ausgang.wort}“ der Stufe „${zweigVonRow.get(r).stufe}“`);
  if (always.length) out.stufen = always.map((r) => r.stage).join(",");
  if (some.length) out.bedingt = some.map((r) => `${r.stage}=${faelleVon(r).replace(/[|]/g, "/")}`).join("|");
  const weichen = decided.filter((r) => Array.isArray(parseAusgaenge(r.outcomes)));
  // Der Ausgang gleichen Sinns wie „Ablehnen“ ist seit Kontrakt 17 ein Knopf wie jeder andere: eine Weiche ohne Ausgang
  // `nein` zeigt keinen Knopf „Ablehnen“ mehr, und zu jedem Ausgang geht eine Begründung mit (J65). Die App behandelt ihn
  // wie ein Nein, das diesen Ausgang wählt (`nein: true` in AUSGAENGE).
  const klaerung = klaerungsAusgaenge(sheet);
  if (weichen.length) out.weiche = weichen.map((r) => `${r.stage}=${[...parseAusgaenge(r.outcomes).map((a) => a.wort), ...(klaerung.has(r) ? [klaerung.get(r).wort] : [])].join(",")}`).join("|");
  const zweige = decided.filter((r) => zweigVonRow.get(r));
  if (zweige.length) out.zweig = zweige.map((r) => `${r.stage}=${zweigVonRow.get(r).stufe}:${zweigVonRow.get(r).ausgang.wort}`).join("|");
  const eilige = decided.map((r) => [r, eilFrist(sheet, r)]).filter(([, e]) => e);
  if (eilige.length) out.eilig = eilige.map(([r, e]) => `${r.stage}=${e.wort}:${e.arbeitstage === 0 ? "tagesende" : e.minuten}`).join("|");

  const felder = [];
  const aenderbar = [];
  for (const row of sheet.papers.rows) {
    if (isNone(row.read)) continue;
    const parsed = parseFelder(row.read);
    if (parsed.error) continue;
    for (const f of parsed.felder) if (!felder.includes(f)) felder.push(f);
    if (!isNone(row.changeable)) {
      const c = parseAenderbar(row.changeable, parsed.felder);
      if (!c.error) for (const f of c.aenderbar) if (!aenderbar.includes(f)) aenderbar.push(f);
    }
  }
  if (felder.length) {
    out.felder = felder.slice(0, 10).join(",");
    out.aenderbar = aenderbar.length ? aenderbar.filter((f) => felder.slice(0, 10).includes(f)).join(",") : "keine";
    out.arten = "ergebnis_bestaetigen";
  }
  return out;
}

/**
 * Was die App tut, in einem Satz fuer den Store: nicht der Endzustand aus dem Ziel („ist erledigt,
 * wenn …“), sondern was sie mit einem Fall macht (Fremdtest 5, 03.12.2026). Gebaut aus dem, was das
 * Blatt sagt: was den Fall anstoesst, und welche Entscheidungen die App einholt, die bedingten mit
 * ihrer Bedingung. Hoechstens 200 Zeichen, gekuerzt wird zuerst der Ausloeser, dann am Wortende.
 */
export function describeApp(sheet) {
  const what = String(sheet.trigger.what ?? "").replace(/\s+/g, " ").trim().replace(/[.!]+$/, "");
  const rows = [...sheet.decisions.rows].filter((r) => !isNothing(r.stage)).sort((a, b) => Number(a.after) - Number(b.after));
  // Wer entscheidet, bis zum ersten Komma („der andere Meister, nicht der, der kalkuliert hat“ zu „der andere
  // Meister“), und gar nicht, wenn es die Stufe selbst ist („Inhaberin (Inhaberin)“, Fremdtest 2).
  const who = (r) => {
    const kurz = isNothing(r.who) ? "" : firstClause(r.who);
    // „Kunde (nicht in der Firma)“ in der Stufe „Kunde“: nur die Klammer, sonst stünde „Kunde (Kunde (…))“ da.
    const ohneKlammer = kurz.replace(/\s*\([^)]*\)/g, "").trim();
    if (kurz && lower(ohneKlammer) === lower(r.stage)) return kurz.match(/\(([^)]*)\)/)?.[1]?.trim() ?? "";
    return kurz && lower(kurz) !== lower(r.stage) ? kurz : "";
  };
  // Die Bedingung bis zum ersten Komma: „nur wenn ein Rezept abgesetzt wurde, etwa zweimal im Quartal“ zu „nur, wenn ein Rezept abgesetzt wurde“.
  // Folgt danach das „wenn“ mit der Schwelle („nur bei Kulanz, wenn der Schadenswert über 500 Euro liegt“), gehört es dazu, solange
  // der Satz passt: ohne sie las der Administrator, bei Kulanz stimme immer jemand zu (Fremdtests 11 bis 13 nach K38, Runde 1).
  const when = (r, ganz) => {
    const kurz = firstClause(r.cases);
    const danach = String(r.cases ?? "").trim().slice(kurz.length).replace(/^[,;]\s*/, "");
    const schwelle = ganz && /^(?:wenn|falls|sofern|if|when)\b/i.test(danach) ? firstClause(danach).replace(/[.\s]+$/, "") : "";
    return onlyWhen(schwelle ? `${kurz}, ${schwelle}` : kurz);
  };
  // Eine Klammer im Namen dessen, der entscheidet, wird ein Komma: sonst stünde „Qualitätsleitung (Frau Nowak oder Herr Demir, …)“
  // in einer zweiten Klammer (Fremdtest 14 nach K35).
  const flachWer = (x) => x.replace(/\s*\(([^)]*)\)/g, ", $1").replace(/\s+/g, " ").trim();
  const part = (r, mitWer, ganz) => `${r.stage}${mitWer && who(r) ? ` (${flachWer(who(r))})` : ""}${isSometimes(r.cases) ? ` ${when(r, ganz)}` : ""}`;
  const people = [...new Set(sheet.steps.rows.map((r) => (isNothing(r.who) ? "" : r.who.trim())).filter(Boolean))];
  const rest = (mitWer, ganz) =>
    rows.length
      ? t(`collects the decisions: ${rows.map((r) => part(r, mitWer, ganz)).join("; ")}`, `holt die Entscheidungen ein: ${rows.map((r) => part(r, mitWer, ganz)).join("; ")}`)
      : t(`takes it through the steps: ${people.join("; ")}`, `führt ihn durch die Schritte: ${people.join("; ")}`);
  const mit = (anstoss, mitWer, ganz) => t(`Records each case as soon as it starts (${anstoss}) and ${rest(mitWer, ganz)}.`, `Hält jeden Fall fest, sobald er beginnt (${anstoss}), und ${rest(mitWer, ganz)}.`);
  const ohne = (mitWer, ganz) => t(`Records each case and ${rest(mitWer, ganz)}.`, `Hält jeden Fall fest und ${rest(mitWer, ganz)}.`);
  // Der längste Satz, der in 200 Zeichen passt: mit dem Anstoß, dann ohne, dann ohne die Entscheider. Nie mitten im Satz abgeschnitten, solange ein ganzer passt.
  // Der Anstoß bis zum ersten Komma, aber nicht, wenn danach erst kommt, worum es geht („Der Monteur sieht auf der Baustelle, dass
  // mehr zu tun ist“: ohne den Nebensatz sagt er nichts, Fremdtest 8 nach PR 141). Ein Artikel am Anfang wird klein, er steht mitten im Satz.
  const nebensatz = /^[,;]\s*(?:dass|daß|ob|wie|was|wo|wann|weil|damit|that|whether|what|how)\b/i.test(what.slice(firstClause(what).length));
  const klein = (x) => x.replace(/^(Der|Die|Das|Ein|Eine|Einer|Jemand|Ein|The|A|An)\b/, (w) => w.toLowerCase());
  const kurzWas = nebensatz ? "" : klein(firstClause(what));
  const kandidaten = [true, false].flatMap((ganz) => [...(what ? [mit(klein(what), true, ganz)] : []), ...(kurzWas ? [mit(kurzWas, true, ganz)] : []), ohne(true, ganz), ...(what ? [mit(klein(what), false, ganz)] : []), ...(kurzWas ? [mit(kurzWas, false, ganz)] : []), ohne(false, ganz)]);
  const satz = kandidaten.find((x) => x.length <= 200) ?? kandidaten.at(-1);
  // Passt keiner: am letzten Wortende vor 200 Zeichen kürzen, mit Auslassungspunkten, nicht mitten im Wort.
  return satz.length <= 200 ? satz : `${satz.slice(0, 199).replace(/[\s,;:]+\S*$/, "")}…`;
}

/**
 * Die Entscheidungen des Blattes fuer Flow und README: Stufe, wer entscheidet, worauf es sich stuetzt,
 * was bei Nein geschieht, und ob sie nur manchmal kommt. „nicht gesagt, siehe Offen“ faellt weg.
 */
/**
 * Eine Frist in Minuten aus der Spalte „Wann“, oder `null`: „innerhalb einer Woche“, „binnen 2 Tagen“,
 * „etwa einmal im Monat“. Ohne Frist im Blatt blieb jede Freigabe bei den 24 Stunden der Vorlage,
 * auch für einen Vorstand, der einmal im Monat tagt (Fremdtest B nach PR 140).
 */
const ZAHLWORT = { ein: 1, eine: 1, einer: 1, einem: 1, eines: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, zehn: 10, vierzehn: 14, a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, seven: 7, ten: 10 };
const EINHEIT = [
  [/^(?:minute|minuten|minutes?)$/, 1],
  [/^(?:stunde|stunden|hours?)$/, 60],
  [/^(?:(?:werk|arbeits|geschäfts)?tag(?:e|en|e?s)?|days?|working days?|business days?)$/, 1440],
  [/^(?:woche|wochen|weeks?)$/, 10080],
  [/^(?:monat|monate|monaten|monats|months?)$/, 43200],
];
export function fristAusWann(text) {
  const s = String(text ?? "").toLowerCase();
  const m = s.match(/(?<![\p{L}\d])(\d+|ein|eine|einer|einem|eines|zwei|drei|vier|fünf|sechs|sieben|acht|zehn|vierzehn|a|an|one|two|three|four|five|seven|ten)\s+(minuten?|minutes?|stunden?|hours?|tage[ns]?|tag(?:e?s)?|werktag(?:e|en|e?s)?|arbeitstag(?:e|en|e?s)?|geschäftstag(?:e|en|e?s)?|working days?|business days?|days?|wochen?|weeks?|monate?[ns]?|months?)(?![\p{L}])/u);
  const pro = s.match(/\b(?:einmal (?:im|pro|in der) (monat|woche)|monatlich|wöchentlich|täglich|once a (month|week))\b/);
  if (m) {
    const zahl = /^\d+$/.test(m[1]) ? Number(m[1]) : ZAHLWORT[m[1]];
    const faktor = EINHEIT.find(([re]) => re.test(m[2]))?.[1];
    // Ein Arbeitstag ist ein Tag. Bis 0.106.0 kamen je angefangene fünf zwei Tage Wochenende dazu, weil eine abgelaufene
    // Frist den Vorgang ablehnte (Fremdtest 9 nach PR 141); seit K34 geht er dann zurück in Arbeit, und die Frist soll
    // so kurz sein, wie das Haus sie nennt (Fremdtests 11 bis 13 nach K34: „innerhalb eines Arbeitstags“ waren drei Tage).
    if (zahl && faktor) return zahl * faktor;
  }
  // „am selben oder nächsten Arbeitstag“ (Fremdtest 11): bis zum Ende des nächsten Arbeitstags.
  if (/\b(?:(?:nächsten|naechsten|folgenden|darauffolgenden)\s+(?:arbeits|werk|geschäfts|geschaefts)tag\w*|next (?:working|business) day)\b/.test(s)) return 2 * 1440;
  if (/\b(?:(?:am|bis zum|zum) (?:nächsten|naechsten|folgenden) tag|next day)\b/.test(s)) return 2 * 1440;
  if (/\b(?:am (?:selben|gleichen) tag|noch am selben tag|same day)\b/.test(s)) return 480;
  // „am selben Tag“ ist ein Arbeitstag von acht Stunden, nicht 24 (Fremdtest 13 nach K34, Kühlware); „binnen eines Tages“ bleibt ein Tag.
  if (/\bbinnen eines tages\b/.test(s)) return 1440;
  // Ein Gremium, das zu festen Zeiten tagt: die Frist reicht bis zur nächsten Sitzung (Fremdtest 7 nach PR 141, „Monatssitzung“).
  if (/(?:monatssitzung|monatlichen? (?:sitzung|besprechung|versammlung)|tagt (?:einmal )?(?:im|pro|jeden) monat|tagt monatlich|monthly (?:meeting|board meeting)|meets (?:once )?a month|meets monthly)/.test(s)) return 43200;
  if (/(?:quartalssitzung|vierteljährlich|vierteljaehrlich|tagt (?:einmal )?(?:im|pro|jedes) quartal|quarterly (?:meeting|board meeting)|meets (?:once )?a quarter)/.test(s)) return 129600;
  // „in der Wochenrunde am Montag“, „Montagsrunde“ (Fremdtest 10 nach PR 141): auch eine Runde, die jede Woche tagt.
  if (/(?:wochensitzung|wochenrunde|wochenbesprechung|(?:montags|dienstags|mittwochs|donnerstags|freitags)(?:runde|besprechung|sitzung)|wöchentlichen? (?:sitzung|besprechung|teamsitzung|runde)|jour fixe|weekly (?:meeting|call))/.test(s)) return 10080;
  if (pro) {
    const wort = pro[1] || pro[2] || (/(monatlich)/.test(pro[0]) ? "monat" : /wöchentlich/.test(pro[0]) ? "woche" : "tag");
    return { monat: 43200, month: 43200, woche: 10080, week: 10080, tag: 1440 }[wort] ?? null;
  }
  return null;
}

/**
 * Wie viele Arbeitstage (Montag bis Freitag) eine Frist meint: „innerhalb von zwei Arbeitstagen“ 2, „am selben oder
 * nächsten Arbeitstag“ 1, sonst `null` (Stunden, Kalendertage, eine Sitzung).
 */
export function arbeitstageAusWann(text) {
  const s = String(text ?? "").toLowerCase();
  const m = s.match(/(?<![\p{L}\d])(\d+|ein|eine|einer|einem|eines|zwei|drei|vier|fünf|sechs|sieben|acht|zehn|vierzehn|a|an|one|two|three|four|five|seven|ten)\s+(werktag(?:e|en|e?s)?|arbeitstag(?:e|en|e?s)?|geschäftstag(?:e|en|e?s)?|working days?|business days?)(?![\p{L}])/u);
  if (m) {
    const zahl = /^\d+$/.test(m[1]) ? Number(m[1]) : ZAHLWORT[m[1]];
    return zahl || null;
  }
  if (/\b(?:(?:nächsten|naechsten|folgenden|darauffolgenden)\s+(?:arbeits|werk|geschäfts|geschaefts)tag\w*|next (?:working|business) day)\b/.test(s)) return 1;
  // „am selben Tag“ heißt bis zum Ende dieses Arbeitstags, nicht acht Stunden ab jetzt (Fremdtest 13 nach K34, Runde 4:
  // eine Meldung um 16 Uhr wäre um Mitternacht fällig gewesen, eine um 9 Uhr schon um 17 Uhr).
  if (/\b(?:am (?:selben|gleichen) tag|noch am selben tag|same day)\b/.test(s)) return 0;
  return null;
}

/** Die Frist am Gerät für `n` Arbeitstage: so viele Kalendertage, dass jedes Wochenende dazwischen Platz hat. */
export function geraeteMinutenFuerArbeitstage(n) {
  // „Am selben Tag“ (0): das Gerät fragt nach acht Stunden neu an, statt erst nach drei Tagen; „überfällig“ ab Tagesende
  // rechnet die App (Fremdtests 13 und 14 nach K35: der OP-Flur war rot, eine neue Anfrage kam nicht).
  if (n === 0) return 480;
  const tage = n;
  return (tage + 2 * Math.ceil(tage / 5)) * 1440;
}

/**
 * „Bei Notfall sofort“: eine kürzere Frist für eine Art von Fällen, aus den Worten der Stufe. Zurück kommt
 * `{ wort, minuten, text }` oder `null`. „sofort“, „umgehend“, „unverzüglich“ sind eine Stunde: eine Freigabe
 * am Gerät braucht eine Frist in Minuten, und schneller als eine Stunde liest niemand sicher mit. Bis
 * 0.105.0 änderte der Satz keine Frist, ein Notfall wartete wie jede Meldung (Fremdtest 12).
 */
const EIL_WORT = /\b(?:bei|im|in|für|fuer|for|in case of|on)\s+(?:einem\s+|einer\s+|an?\s+)?(notf[aä]ll(?:e|en|es)?|notfälle|eilf[aä]ll(?:e|en)?|dringende[nm]?\s+f[aä]ll(?:e|en)?|dringend\w*|emergenc(?:y|ies)|urgent(?:\s+cases?)?)\b/i;
const SOFORT = /\b(?:sofort|umgehend|unverzüglich|unverzueglich|gleich|immediately|at once|right away)\b/i;
/** „bei Kühlware am selben Tag“: ein eigenes Wort des Hauses vor einer Frist, nur dort, wo eine Frist steht (Fremdtest 13 nach K34). */
const EIL_FREI = /\b(?:bei|im|für|fuer|for)\s+(?:einem\s+|einer\s+)?([A-ZÄÖÜ][\wäöüßÄÖÜ-]{2,})\b/;
export function eilFristAusText(text, { frei = false } = {}) {
  const s = String(text ?? "").replace(/\s+/g, " ");
  const m = s.match(EIL_WORT) ?? (frei ? s.match(EIL_FREI) : null);
  if (!m) return null;
  let rest = s.slice(m.index + m[0].length).split(/[.;]/)[0];
  // „bei einem Auto, das nicht mehr fährt, am selben Tag“: der Nebensatz gehört zum Wort, sonst gälte jedes „Auto“ als eilig,
  // auch eines, das noch fährt (Fremdtest 15 nach K38). Das Verb rückt nach vorn: „Auto fährt nicht mehr“.
  let satz = "";
  const neben = rest.match(/^,\s*(?:das|der|die|dem|den|welche[rsmn]?|which|that|who)\s+([^,]+?)\s*,/i);
  if (neben && !/^(?:bei|im|in|für|am|innerhalb|bis|sofort)\b/i.test(neben[1])) {
    const worte = neben[1].trim().split(/\s+/);
    satz = worte.length > 1 && /^(?:das|der|die|dem|den|welche[rsmn]?)$/i.test(neben[0].match(/^,\s*(\S+)/)[1]) ? [worte[worte.length - 1], ...worte.slice(0, -1)].join(" ") : worte.join(" ");
    rest = rest.slice(neben[0].length);
  }
  const wort = m[1].replace(/^dringende[nm]?\s+f[aä]ll\w*$/i, "dringend").replace(/^(notf[aä]ll|eilf[aä]ll)\w*$/i, (_, w) => `${w.charAt(0).toUpperCase()}${w.slice(1)}`);
  const sofort = SOFORT.test(rest);
  const arbeitstage = sofort ? null : arbeitstageAusWann(rest);
  const minuten = sofort ? 60 : arbeitstage !== null ? geraeteMinutenFuerArbeitstage(arbeitstage) : fristAusWann(rest);
  if (!minuten) return null;
  return { wort: /^notf/i.test(wort) ? "Notfall" : /^eilf/i.test(wort) ? "Eilfall" : satz ? `${wort} ${satz}` : wort, minuten, ...(arbeitstage !== null ? { arbeitstage } : {}), text: `${m[0]}${neben ? neben[0] : ""}${rest}`.trim() };
}

/** Die kürzere Frist einer Stufe aus dem, was das Blatt zu ihr sagt (Schritt des Entscheiders, Zeile der Entscheidung). */
export function eilFrist(sheet, r) {
  const wer = firstClause(stated(r.who) || "").toLowerCase();
  const eigen = wer
    ? sheet.steps.rows.filter((x) => {
        const w = firstClause(String(x.who ?? "")).toLowerCase();
        return w && (w.includes(wer) || wer.includes(w));
      })
    : [];
  // Nicht aus dem Schritt davor: dort steht die Frist eines anderen, und eine spätere Stufe erbte sonst den Eilfall der ersten (Fremdtest 13 nach K34).
  for (const [quelle, frei] of [[stated(r.deadline), true], ...eigen.map((x) => [x.when, true]), ...eigen.map((x) => [x.does, false]), [stated(r.who), false], [r.cases, false]]) {
    const eil = quelle ? eilFristAusText(quelle, { frei }) : null;
    if (eil) return eil;
  }
  return null;
}

/**
 * Was ein Nein heißt, aus der Spalte „Bei Nein“: `"genehmigt"` (das Ja davor gilt weiter), `"klaeren"`
 * (der Vorgang bleibt offen und wird nach einer Klärung neu eingereicht) oder `"abgelehnt"`.
 *
 * „Bei Nein klären sie eine günstigere Lösung“ passte bis 0.104.0 in keins von beiden und wurde
 * abgelehnt (Fremdtest 6 nach PR 141). Eine Absage oder „gilt als abgelehnt“ bleibt abgelehnt, auch
 * wenn sie begründet wird; im Zweifel abgelehnt, und der Kommentar in `weiter.mjs` zitiert das Blatt.
 */
export function beiNeinArt(text) {
  const s = String(text ?? "").toLowerCase().replace(/\s+/g, " ");
  if (isNothing(s)) return "abgelehnt";
  if (/\bnur (?:das|die|der) (?:vereinbarte|bereits genehmigte|vorher genehmigte|bisher vereinbarte)\b|\bdas (?:vereinbarte|genehmigte) (?:wird|bleibt) (?:gemacht|bestehen)/.test(s)) return "genehmigt";
  if (/\b(?:absage|abgelehnt|ablehnung|endgültig|endgueltig|entfällt|entfaellt|wird nicht (?:gemacht|bezahlt|gefördert|gefoerdert|bestellt)|rejected|declined|cancel\w*)\b/.test(s)) return "abgelehnt";
  if (/(?:klär|klaer|rücksprache|ruecksprache|rückfrage|rueckfrage|nachbesser|überarbeit|ueberarbeit|nachfrag|fragt nach|neu (?:einreich|vorleg|angebot)|zurück an|zurueck an|zurück zu[mr]?\b|zurueck zu[mr]?\b|günstiger|guenstiger|andere lösung|andere loesung|alternative|ändert|aendert|korrigier|noch einmal|nochmal|erneut|neu an\b|spricht\b[^.;]*\bmit\b|bespricht|besprechen|verhandel|kleinere[nrs]?\b|reduzier|clarif|rework|revise|resubmit|back to|discuss)/.test(s)) return "klaeren";
  // „holt einen zweiten Kostenvoranschlag ein“ (Fremdtest 12): ein neues Angebot, dann geht der Fall wieder an dieselbe Stufe.
  if (/\b(?:zweite[nrs]?|weitere[nrs]?|neue[nrs]?|andere[nrs]?|second|another|new)\s+(?:kostenvoranschl\w*|angebot\w*|offerte\w*|kostenschätzung\w*|kostenschaetzung\w*|quote|quotation|estimate|offer)\b/.test(s)) return "klaeren";
  // „Frau Brückner prüft mit der Praxis, ob eine Nacharbeit reicht“ (Fremdtest 11 nach K38, Runde 2): wer prüft, ob etwas anderes
  // geht, lehnt nicht ab. Ohne diese Zeile endete der Fall still unter „Abgelehnt“.
  if (/\b(?:prüft|prueft|schaut|sieht nach|sucht|überlegt|ueberlegt|versucht|checks?|looks? for)\b[^.;]*\b(?:mit|ob|nach|whether|with)\b|\bob\b[^.;]*\b(?:reicht|geht|genügt|genuegt|möglich|moeglich)\b|\bnacharbeit/.test(s)) return "klaeren";
  return "abgelehnt";
}

/** Wörter klein und ohne Umlaut, zum Vergleich eines Ausgangs mit einer Zelle. */
const flach = (x) => String(x ?? "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");

/** Eine Zelle „Ausgänge“, die Ja und Nein meint und keine Weiche: leer, ein Strich, „Ja/Nein“. */
const JA_NEIN = /^\s*(?:ja\s*(?:\/|oder|und)\s*nein|yes\s*(?:\/|or|and)\s*no|ja,?\s*nein)\s*$/i;

/**
 * Die Ausgänge einer Entscheidung aus der Spalte „Ausgänge“ (Kontrakt 16): „Labor: Schritt 4; Praxis:
 * Schritt 3“. Je Ausgang das Wort, das an einem Knopf steht, seine Kennung (wie das Gerät sie bildet)
 * und der Schritt des Blattes, mit dem es danach weitergeht (`ende`, wenn der Fall damit erledigt ist).
 * `null` heißt Ja oder Nein; `{ error }`, wenn ein Teil nicht zu lesen ist.
 *
 * Bis 0.105.0 kannte das Blatt nur Ja und Nein. „Labor oder Praxis“ wurde ein Ja/Nein, der zweite Ausgang
 * lehnte den Fall ab, und die Stufe danach hing am Ja statt am Zweig Labor (Fremdtests 11 und 12).
 */
export function parseAusgaenge(cell) {
  if (isNothing(cell) || JA_NEIN.test(String(cell))) return null;
  const teile = String(cell).split(/\s*;\s*|\s+\/\s+/).map((x) => x.trim()).filter(Boolean);
  const out = [];
  for (const teil of teile) {
    const m = teil.match(/^(.+?)\s*(?::|→|->|=>|=)\s*(.+)$/);
    if (!m) {
      return {
        error: t(
          `"${teil}": write each outcome as "word: step N", e.g. "Lab: step 4; Practice: step 3".`,
          `„${teil}“: schreib jeden Ausgang als „Wort: Schritt N“, etwa „Labor: Schritt 4; Praxis: Schritt 3“.`
        ),
      };
    }
    const wort = m[1].replace(/^[„"'“]+|[“"'”]+$/g, "").trim();
    const ziel = m[2].trim();
    const nr = ziel.match(/(?:schritt|step)\s*(\d+)/i)?.[1] ?? ziel.match(/^(\d+)\b/)?.[1];
    const ende = /\b(?:ende|erledigt|abgeschlossen|fertig|end|done|closed)\b/i.test(ziel);
    if (!nr && !ende) {
      return {
        error: t(
          `The outcome "${wort}" says no step it goes on with ("${ziel}"). Name the step of the table: "${wort}: step N", or "${wort}: end".`,
          `Der Ausgang „${wort}“ nennt keinen Schritt, mit dem es weitergeht („${ziel}“). Nenne den Schritt der Tabelle: „${wort}: Schritt N“, oder „${wort}: Ende“.`
        ),
      };
    }
    out.push({ wort, kennung: slugAusgang(wort), schritt: nr ? Number(nr) : "ende" });
  }
  if (!out.length) return null;
  // Ein Ausgang, der „ablehnen“ heißt, wäre ein zweiter Knopf neben „Ablehnen“, das jede Freigabe hat (Fremdtest 13 nach K34,
  // Runde 4: „Ablehnung“ und „Ablehnen“ nebeneinander, das eine entschied, das andere gab zurück). Bleiben ohne ihn zwei
  // Ausgänge, ist „Ablehnen“ dieser Weg: mit Begründung, und danach geht es weiter wie an seinem Schritt.
  // Seit Kontrakt 17 bleibt er ein Knopf wie die anderen (eine Weiche ohne Nein zeigt kein „Ablehnen“); `nein` sagt nur noch,
  // dass der Fall danach als abgelehnt gilt, wenn keine Stufe mehr kommt. Darum auch bei nur zwei Ausgängen.
  const nein = out.filter((a) => ABLEHN_WORT.test(flach(a.wort).trim()));
  if (nein.length === 1) nein[0].nein = true;
  return out;
}

/** Ein Ausgang gleichen Sinns wie der Knopf „Ablehnen“. */
const ABLEHN_WORT = /^(?:ablehn\w*|abgelehnt\w*|absage\w*|abweis\w*|zurueckweis\w*|reject\w*|decline\w*|refus\w*)$/;

/** Die Kennung eines Ausgangs, wie das Gerät sie bildet (Kontrakt 16): klein, Umlaute ausgeschrieben, sonst `_`. */
function slugAusgang(wort) {
  return flach(wort).replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}

/** Klein, Umlaute ausgeschrieben, andere Zeichen ohne Akzent: „Ilić“ zu „ilic“, „Brückner“ zu „brueckner“. */
export function kontoForm(text) {
  return String(text ?? "")
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l")
    .replace(/[^a-z0-9._@-]+/g, "");
}

/**
 * Die Nachnamen, die das Blatt in „Wer entscheidet“ nennt: „Frau Brückner (Qualitätsbeauftragte)“ zu
 * `["Brückner"]`, „eine Technikerin (Frau Graf oder Frau Ilić)“ zu `["Graf", "Ilić"]`, „die Leiterin Technik“
 * zu `[]`. Ohne „Frau“ oder „Herr“ davor ist ein großes Wort ein Amt, kein Name.
 */
export function namenAusBlatt(wer) {
  const text = String(wer ?? "").replace(/\bnicht\b.*$/i, "");
  const namen = [];
  for (const m of text.matchAll(/\b(?:Frau|Herrn?|Fr\.|Hr\.|Mrs?\.?|Ms\.?)\s+((?:Dr\.\s+)?[\p{Lu}][\p{L}'-]+(?:\s+[\p{Lu}][\p{L}'-]+)?)/gu)) {
    const name = m[1].replace(/^Dr\.\s+/, "").trim().split(/\s+/).pop();
    if (!namen.includes(name)) namen.push(name);
  }
  return namen;
}

/**
 * Heißen im Blatt zwei Personen so? „Frau Albers“ und „Herr Albers senior“ ja, „Herr Albers“ an drei Stellen nein. Dann schlägt das
 * Kit kein Konto „albers“ vor und ordnet keines zu: es könnte das der anderen sein (Fremdtest 13 nach K38, Runde 2).
 */
export function nameDoppelt(sheet, name) {
  const text = [...Object.values(sheet?.sections ?? {})].flat().join("\n");
  const wer = new Set();
  for (const m of text.matchAll(new RegExp(`(Frau|Herrn?|Fr\\.|Hr\\.|Mrs?\\.?|Ms\\.?)\\s+(?:Dr\\.\\s+)?(?:\\p{Lu}[\\p{L}'-]+\\s+)?${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}-])(\\s+(?:senior|junior|sen\\.|jun\\.))?`, "gu"))) {
    wer.add(`${/^(?:Frau|Fr|Mrs|Ms)/.test(m[1]) ? "w" : "m"}`);
    if (m[2]) wer.add(`m:${m[2].trim().slice(0, 3)}`);
  }
  // Ein Zusatz wie „senior“ allein zählt nicht als zweite Person, zwei verschiedene Anreden oder senior und junior schon.
  return (wer.has("w") && wer.has("m")) || (wer.has("m:sen") && wer.has("m:jun"));
}

/**
 * Wer entscheidet, eine Person oder eine Rolle: „Frau Brückner (Qualitätsbeauftragte)“ und „der Inhaber“
 * sind eine Person, „eine Technikerin (Frau Graf oder Frau Ilić)“ und „jede Teamleitung“ eine Rolle, die
 * mehrere Menschen haben. Am Gerät entscheidet so oder so nur, wen der Plan mit seinem Konto nennt.
 */
export function entscheiderArt(who) {
  const text = String(stated(who) || "").trim();
  if (!text) return null;
  const kopf = firstClause(text).replace(/\s*\([^)]*\)/g, " ").trim();
  const rolle =
    /^(?:eine?r?|einem|einer der|eine der|eines der|jede[rsmn]?|alle|jemand|irgendein\w*|mehrere|one of|any|anyone|someone|each|every|a|an)\b/i.test(kopf) ||
    /\b(?:oder|or)\b/i.test(text.replace(/\bnicht\b.*$/i, "")) ||
    /\b(?:innen|team|teams|kolleg\w*|mitarbeiter(?:innen)?|leute)\b/i.test(kopf);
  return { art: rolle ? "rolle" : "person", wer: text };
}

/**
 * Geht ein Nein zur Klärung an eine Weiche zurück und sagt „Bei Nein“, wie die Klärung enden kann („ob eine Nacharbeit
 * reicht“), bekommt die Weiche diesen Ausgang dazu, ohne Stufe danach: sonst kann der Klärende nur wieder zwischen den
 * alten wählen, und es dreht sich im Kreis (Fremdtest 11 nach K35). Der Plan nennt ihn als Annahme. Zurück: Zeile der
 * Weiche zu ihrem zusätzlichen Ausgang.
 */
export function klaerungsAusgaenge(sheet, rows = sheet.decisions.rows.filter((r) => !isNothing(r.stage))) {
  const ergaenzt = new Map();
  for (const r of rows) {
    const ziel = klaerenAn(sheet, r);
    if (!ziel || ziel === "weiter") continue;
    const w = rows.find((x) => x.stage.trim() === ziel && Array.isArray(parseAusgaenge(x.outcomes)));
    if (!w) continue;
    const nachOb = String(r.no ?? "").split(/\bob\b|\bwhether\b/i).slice(1).join(" ");
    const wort = nachOb.match(/(?<![\p{L}])(?!(?:Ein|Eine|Einen|Der|Die|Das)\b)([A-ZÄÖÜ][\p{L}-]{2,})/u)?.[1];
    if (!wort || parseAusgaenge(w.outcomes).some((a) => flach(a.wort) === flach(wort))) continue;
    ergaenzt.set(w, { wort, kennung: slugAusgang(wort), schritt: "ende", ergaenzt: true, weiter: `der Fall ist nach dem Nein von „${r.stage.trim()}“ so geklärt, ohne weitere Stufe; es geht am Board weiter` });
  }
  return ergaenzt;
}

/**
 * An welchem Ausgang welcher Weiche eine Entscheidung hängt: `{ stufe, ausgang }` oder `null`. Sie hängt
 * daran, wenn „In welchen Fällen“ das Wort des Ausgangs nennt („nur bei Labor, wenn …“), oder wenn sie
 * nach genau dem Schritt kommt, zu dem der Ausgang führt. Nur Weichen, die vorher entscheiden.
 */
export function zweigVon(sheet, row) {
  const rows = sheet.decisions.rows.filter((r) => !isNothing(r.stage));
  const weichen = rows
    .filter((w) => w !== row && Number(w.after) <= Number(row.after))
    .map((w) => ({ w, ausgaenge: parseAusgaenge(w.outcomes) }))
    .filter((x) => Array.isArray(x.ausgaenge));
  const faelle = ` ${flach(row.cases).replace(/[^a-z0-9]+/g, " ")} `;
  const treffer = [];
  for (const { w, ausgaenge } of weichen) {
    for (const a of ausgaenge) {
      const wort = flach(a.wort).replace(/[^a-z0-9]+/g, " ").trim();
      if ((wort && faelle.includes(` ${wort} `)) || (a.schritt !== "ende" && a.schritt === Number(row.after) && Number(w.after) < Number(row.after))) {
        treffer.push({ stufe: w.stage.trim(), ausgang: a });
      }
    }
  }
  return treffer.length === 1 ? treffer[0] : treffer.length > 1 ? { mehrdeutig: treffer } : null;
}

export function sheetDecisions(sheet) {
  const schritt = (nr) => sheet.steps.rows.find((x) => Number(x.no) === Number(nr));
  // Die Frist einer Stufe: aus „Wann“ des Schrittes, den der Entscheider selbst tut, sonst aus der Zeile der
  // Entscheidung selbst („Vorstand in seiner Monatssitzung“, ohne eigenen Schritt: Fremdtest 7 nach PR 141),
  // zuletzt aus dem, was sein Schritt tut („stimmt in der Monatssitzung zu“).
  const fristVon = (r) => {
    const wer = firstClause(stated(r.who) || "").toLowerCase();
    const eigen = wer
      ? sheet.steps.rows.filter((x) => {
          const w = firstClause(String(x.who ?? "")).toLowerCase();
          return w && (w.includes(wer) || wer.includes(w));
        })
      : [];
    // Nicht aus „In welchen Fällen“ oder „Worauf es sich stützt“: „länger als zwei Wochen“ dort ist eine Bedingung, keine Frist.
    const quellen = [stated(r.deadline), ...eigen.map((x) => x.when), stated(r.who), ...eigen.map((x) => x.does)].filter(Boolean);
    for (const quelle of quellen) {
      // „bei Notfall sofort“ ist die kürzere Frist einer Art von Fällen (`eilFrist`), nicht die Frist der Stufe.
      const eil = quelle ? eilFristAusText(quelle) : null;
      const rein = quelle ? (eil ? String(quelle).replace(/\s+/g, " ").replace(eil.text, " ") : quelle) : null;
      const minuten = rein ? fristAusWann(rein) : null;
      if (minuten) {
        // Arbeitstage zählt die App selbst (Montag bis Freitag, `FRIST` in kern/weiter.mjs) und zeigt die Karte danach
        // rot; das Gerät rechnet nur Minuten, seine Frist deckt die Wochenenden ab, sonst lief eine Meldung vom Freitag
        // am Samstag ab (Fremdtests 11 bis 13 nach K34, Runde 2).
        const arbeitstage = arbeitstageAusWann(rein);
        const zaehlt = arbeitstage !== null;
        return { minuten: zaehlt ? geraeteMinutenFuerArbeitstage(arbeitstage) : minuten, ...(zaehlt ? { arbeitstage } : {}), text: String(quelle).replace(/\s+/g, " ").trim() };
      }
    }
    return null;
  };
  const geordnet = [...sheet.decisions.rows].filter((r) => !isNothing(r.stage)).sort((a, b) => Number(a.after) - Number(b.after));
  // Wann eine Stufe kommt: nach dem Schritt des Blattes, ganz zitiert, und nach dem Ja jeder Stufe, die immer
  // kommt und nicht später steht. Zwei Entscheidungen „nach Schritt 3“ verloren sonst ihre Reihenfolge, und
  // „nach Schritt 3“ hieß in der App dasselbe wie beim Einreichen (Fremdtest 2 nach Fremdtest 5).
  const zeitpunkt = (r) => {
    const x = schritt(r.after);
    if (!x) return null;
    const tut = String(x.does).replace(/\s+/g, " ").trim();
    // Am Zweig einer Weiche kommt sie nach deren Ausgang, nicht nach ihrem Ja.
    const z = ((w) => (w && !w.mehrdeutig ? w : null))(zweigVon(sheet, r));
    const davor = geordnet.filter((d) => d !== r && isAlways(d.cases) && Number(d.after) <= Number(r.after) && !(z && d.stage.trim() === z.stufe)).map((d) => `„${d.stage.trim()}“`);
    const ja = davor.length ? t(`, after the yes at ${davor.join(" and ")}`, `, nach dem Ja bei ${davor.join(" und ")}`) : "";
    const amAusgang = z ? t(`, at the outcome „${z.ausgang.wort}“ of „${z.stufe}“`, `, am Ausgang „${z.ausgang.wort}“ der Stufe „${z.stufe}“`) : "";
    return t(`after step ${r.after} (${x.who}: ${tut})${ja}${amAusgang}`, `nach Schritt ${r.after} (${x.who}: ${tut})${ja}${amAusgang}`);
  };
  const ergaenzt = klaerungsAusgaenge(sheet, geordnet);
  return geordnet
    .map((r) => ({
      zeitpunkt: zeitpunkt(r),
      stufe: r.stage.trim(),
      wer: stated(r.who),
      grundlage: stated(r.basis),
      beiNein: stated(r.no),
      bedingung: isSometimes(r.cases) ? String(r.cases).trim() : null,
      nurWenn: isSometimes(r.cases) ? onlyWhen(r.cases, { de: true }) : null,
      faelle: String(r.cases ?? "").trim(),
      frist: fristVon(r),
      // Kontrakt 16: die Ausgänge einer Weiche, der Zweig, an dem eine Stufe hängt, und wer entscheidet.
      ausgaenge: Array.isArray(parseAusgaenge(r.outcomes))
        ? parseAusgaenge(r.outcomes).map((a) => {
            const x = a.schritt === "ende" ? null : schritt(a.schritt);
            // Deutsch wie Flow, README und App: der Satz steht dort, nicht im Gespräch.
            // Eine Klammer hinter dem Namen wird ein Komma: der Satz steht im Flow selbst in einer Klammer (Fremdtest 11 nach K38, Runde 2).
            const wer = x ? firstClause(x.who).replace(/\s*\(([^)]*)\)/g, ", $1,").trim() : "";
            const weiter = a.schritt === "ende" ? "der Fall ist erledigt" : x ? `Schritt ${a.schritt}, ${wer} ${String(x.does).replace(/\s+/g, " ").trim()}` : `Schritt ${a.schritt}`;
            // Hängt an diesem Ausgang eine spätere Stufe, kommt sie vor dem Schritt: ohne sie las der Entscheidende „Kulanz (danach:
            // Schritt 4 …)“, und die Zustimmung über 1.000 Euro fehlte im Satz (Fremdtest 15 nach K38, Runde 1).
            const davor = geordnet.filter((s) => s !== r && isSometimes(s.cases)).filter((s) => {
              const z = zweigVon(sheet, s);
              return z && !z.mehrdeutig && z.stufe === r.stage.trim() && z.ausgang.wort === a.wort;
            });
            // „Nach Schritt 3“ kommt die Stufe nach dem Schritt des Ausgangs: erst holt er den Kostenvoranschlag ein, dann stimmt die
            // Leiterin zu (Fremdtest 12 nach K38, Runde 2).
            const satz = (liste) => liste.map((s) => `„${s.stage.trim()}“, ${onlyWhen(s.cases, { de: true })}`).join("; ");
            const danach = davor.filter((s) => a.schritt !== "ende" && Number(s.after) >= Number(a.schritt));
            const zuerst = davor.filter((s) => !danach.includes(s));
            return { ...a, weiter: `${zuerst.length ? `zuerst die Stufe ${satz(zuerst)}; dann ` : ""}${weiter}${danach.length ? `; danach die Stufe ${satz(danach)}` : ""}` };
          }).concat(ergaenzt.has(r) ? [ergaenzt.get(r)] : [])
        : null,
      zweig: ((z) => (z && !z.mehrdeutig ? z : null))(zweigVon(sheet, r)),
      entscheider: entscheiderArt(r.who),
      eilig: eilFrist(sheet, r),
      klaerenAn: klaerenAn(sheet, r),
    }));
}

/**
 * Wer nach einem Nein klärt, und ob er eine frühere Stufe entscheidet: „Frau Brückner prüft noch einmal mit der
 * Praxis“ nach dem Nein des Inhabers heißt, der Fall geht neu an ihre Prüfung, nicht an den Inhaber (Fremdtest 11
 * nach K34). Zurück kommt der Name dieser Stufe oder `null`. Erkannt wird ein Name mit Frau/Herr, nie eine Rolle.
 */
export function klaerenAn(sheet, r) {
  if (beiNeinArt(r.no) !== "klaeren") return null;
  const text = String(r.no ?? "");
  const namen = (wer) => [...String(wer ?? "").matchAll(/\b(?:Frau|Herr|Herrn|Ms|Mr|Mrs)\.?\s+(?:Dr\.\s+)?([A-ZÄÖÜ][\wäöüßÄÖÜ-]+)/g)].map((m) => m[1]);
  for (const d of sheet.decisions.rows) {
    if (d === r || isNothing(d.stage) || Number(d.after) > Number(r.after)) continue;
    if (namen(d.who).some((n) => new RegExp(`\\b${n}\\b`).test(text))) return d.stage.trim();
  }
  // „dann geht es neu an den Geschäftsführer“ (Fremdtest 10 nach PR 141): dieselbe Stufe, auch unter der Schwelle.
  // Sonst entscheidet nach der Klärung wieder die Bedingung: ein zweiter Kostenvoranschlag unter 1.500 Euro braucht
  // die Leiterin nicht mehr (Fremdtests 12 und 13 nach K34).
  if (/\b(?:neu|wieder|erneut|noch einmal|nochmal)\s+an\b|\bgoes (?:back|again) to\b|\bagain to\b/i.test(text)) return null;
  return "weiter";
}

/**
 * Die Worte des Blattes, aus denen das Symbol der App gewaehlt wird, das Wichtigste zuerst: Titel,
 * Ziel, Papiere, dann die Schritte. Das Bild soll zum Prozess passen, nicht nur zum Kurznamen.
 */
export function symbolWords(sheet) {
  const rows = (list, key) => list.map((r) => r[key]).filter((w) => w && !isNothing(w));
  return [sheet.title, sheet.text("aim"), ...rows(sheet.papers.rows, "paper"), ...rows(sheet.steps.rows, "does")];
}

/** Die Dienste, die das Blatt nennt (und nur sie), samt der Antwort fuer den Menschen. */
export function sheetServices(sheet) {
  const entries = servicesFromSheet(sheet.services);
  return { entries, text: describeSheetConnections(entries), answered: "services" in sheet.sections && (entries.length > 0 || sheet.services.length > 0 || Boolean(sheet.text("services"))) };
}

/** Findet ein Blatt: ein Pfad, sonst die Kennung im Ordner des Kunden oder des Hauses. */
export function findSheet(ref, customer = null) {
  if (!ref) return null;
  if (/[\\/]/.test(ref) || /\.md$/.test(ref)) return existsSync(ref) ? ref : null;
  const path = sheetPath(ref, customer);
  return existsSync(path) ? path : null;
}

/**
 * Entscheidet hier jemand von außerhalb des Hauses? Ein Beirat, ein Kunde, eine Eigentümerin, eine
 * Behörde: sie haben meist kein Konto am Gerät, und eine Freigabe am Gerät erreicht sie dann nicht
 * (Fremdtest 3 nach Fremdtest 5, Verwaltungsbeirat). An den Worten der Spalte „Wer entscheidet“
 * erkannt; was nicht erkannt wird, fragt `/app` trotzdem nach der Liste in `app.md`.
 *
 * **Vorstand, Verein, ehrenamtlich und „nicht im Büro“ sind nicht außen** (Fremdtest 7 nach PR 141):
 * in einem Verein ist der Vorstand das Haus, und wer nicht im Büro sitzt, gehört trotzdem dazu. Ein
 * Trägerverein, ein Aufsichtsrat oder ein Beirat sind ein Gremium neben dem Haus und bleiben außen.
 */
const AUSSEN = /\b(?:nicht (?:im|in der|in unserem|bei uns im) (?:haus|betrieb|firma|praxis|kanzlei|team)\b|nicht angestellt|trägerverein\w*|traegerverein\w*|extern\w*|au(?:ß|ss)erhalb|beirat\w*|verwaltungsbeirat\w*|eigentümer\w*|eigentuemer\w*|eigentümergemeinschaft|kund(?:e|in|en|innen)\b|auftraggeber\w*|bauherr\w*|behörde\w*|behoerde\w*|amt\b|gutachter\w*|versicherung\w*|bank\b|vermieter\w*|mieter\w*|lieferant\w*|gericht\w*|patient\w*|eltern\b|mandant\w*|aufsichtsrat\w*|notar\w*|external|outside|customer\w*|client\w*|owner\w*|landlord\w*|tenant\w*|insurer\w*|authority|authorities|supplier\w*|supervisory board|parents?\b)/i;
export const isOutside = (who) => !isNothing(who) && AUSSEN.test(String(who));

/** Eine Frist in Worten: „8 Stunden“, „1 Tag“, „2 Tage“. */
function dauer(minuten, sprache) {
  const de = sprache === "de";
  if (minuten % 1440 !== 0) {
    const h = Math.round(minuten / 60);
    return de ? `${h} ${h === 1 ? "Stunde" : "Stunden"}` : `${h} ${h === 1 ? "hour" : "hours"}`;
  }
  const d = minuten / 1440;
  return de ? `${d} ${d === 1 ? "Tag" : "Tage"}` : `${d} ${d === 1 ? "day" : "days"}`;
}

/**
 * Die Abschnitte des Plans, die das Blatt schon beantwortet: Ueberschrift des Plans (englisch,
 * deutsch) und der Text darunter. Der Rest des Plans bleibt dem Gespraech von `/app`.
 */
/** Der Entwurf der Stände am Board aus dem Blatt: die erste Stufe, eine Weiche, und was nach der letzten Entscheidung geschieht. */
function staendeEntwurfAusBlatt(sheet, entscheidungen) {
  const erste = entscheidungen.find((e) => isAlways(e.faelle) && !e.zweig) ?? entscheidungen[0] ?? null;
  const letzte = Math.max(0, ...sheet.decisions.rows.filter((r) => !isNothing(r.stage)).map((r) => Number(r.after) || 0));
  const danach = sheet.steps.rows.filter((r) => Number(r.no) > letzte && !isNothing(r.does)).map((r) => `${t("step", "Schritt")} ${r.no} (${firstClause(r.who)}: ${String(r.does).replace(/\s+/g, " ").trim()})`);
  const erledigt = sheet.text("aim").match(/(?:erledigt|fertig|abgeschlossen|done|finished)[^.]*\b(?:wenn|sobald|when|once)\b([^.]*)/i)?.[1]?.trim() ?? null;
  return staendeEntwurf({
    ersteStufe: erste?.stufe ?? null,
    wer: erste?.wer ? firstClause(erste.wer) : null,
    weiche: entscheidungen.some((e) => e.ausgaenge?.length),
    danach,
    erledigt: erledigt ? t(`when ${erledigt}`, `wenn ${erledigt}`) : null,
    // Geht ein Nein zur Klärung zurück, heißt die Spalte daneben so, nicht „Zurückgestellt“ (Fremdtest 12 und 13 nach K35, Runde 3).
    // Eine Weiche ohne Nein hat seit Kontrakt 17 keinen Knopf „Ablehnen“ mehr, also auch keine Klärung danach.
    klaeren: entscheidungen.some((e) => e.klaerenAn || (!e.ausgaenge?.length && /kl[äa]r|noch einmal|nochmal|again|clarif/i.test(String(e.beiNein ?? "")))),
  });
}

export function planSections(sheet, sheetRef) {
  const steps = sheet.steps.rows.map((r) => `${r.no}. ${r.who}: ${r.does}${isNothing(r.paper) ? "" : ` (${r.paper})`}, ${r.when}`);
  const personal = sheet.papers.rows.filter((r) => !isNothing(r.paper));
  // Jede Rolle einmal: „Vorstand“ aus den Schritten und „Vorstand, ehrenamtlich“ aus den Entscheidungen sind dieselbe.
  const people = [];
  for (const w of [...sheet.steps.rows, ...sheet.decisions.rows].map((r) => String(r.who ?? "").trim()).filter((w) => !isNothing(w))) {
    // „Qualitätsleitung (Frau Nowak oder Herr Demir)“ ist dieselbe Rolle wie „Qualitätsleitung“ (Fremdtest 14 nach K35).
    const kern = (x) => firstClause(x).replace(/\s*\([^)]*\)?.*$/, "").trim().toLowerCase();
    const kurz = kern(w);
    if (!people.some((p) => kern(p) === kurz)) people.push(w);
  }
  // Wer von außen entscheidet, bekommt die Frage nach dem Konto: `--plan-aktiv` nimmt den Plan erst, wenn sie beantwortet ist.
  const konto = (r) =>
    isOutside(r.who)
      ? t(
          `. Account on the device: open (asks /app: does ${firstClause(r.who)} get an account on the device and decide there, or does somebody in the house enter the decision?)`,
          `. Konto am Gerät: offen (fragt /app: bekommt ${firstClause(r.who)} ein Konto am Gerät und entscheidet dort, oder trägt jemand im Haus die Entscheidung ein?)`
        )
      : "";
  // Eine Weiche nennt ihre Ausgänge und wohin jeder führt (Kontrakt 16).
  const entscheidungen = sheetDecisions(sheet);
  const ausgaenge = (r) => {
    const e = entscheidungen.find((x) => x.stufe === r.stage.trim());
    return e?.ausgaenge?.length
      ? t(
          `. Outcomes: ${e.ausgaenge.map((a) => `${a.wort} (${a.weiter}${a.nein ? `; counts as rejected afterwards` : ""})`).join("; ")}; with each a reason can go along`,
          `. Ausgänge: ${e.ausgaenge.map((a) => `${a.wort} (${a.weiter}${a.nein ? `; der Fall gilt danach als abgelehnt` : ""})`).join("; ")}; zu jedem lässt sich eine Begründung mitgeben`
        )
      : "";
  };
  // Wer im Haus entscheidet, entscheidet am Gerät unter einem Konto: /app fragt es, --plan-aktiv schreibt es in ENTSCHEIDER.
  const konten = (r) => {
    if (isOutside(r.who)) return "";
    const art = entscheiderArt(r.who);
    if (!art) return "";
    // Nennt das Blatt eine Person oder Rolle, entscheiden nicht die Administratoren oder jeder: das Kit hält sonst an
    // (K38). Die Namen aus dem Blatt sind der Vorschlag für die Frage, nicht schon die Antwort.
    const vorschlag = namenAusBlatt(r.who).some((n) => nameDoppelt(sheet, n)) ? "" : namenAusBlatt(r.who).map(kontoForm).filter(Boolean).join(", ");
    const nur = art.art === "rolle" ? t("the accounts of exactly those who have this role", "die Konten genau derer, die diese Rolle haben") : t("the account of this one person", "das Konto dieser einen Person");
    return t(
      `. Decides: ${art.art === "rolle" ? "role" : "person"}, accounts on the device: open. Question for /app: under which account does ${firstClause(r.who)} decide on the device; ${nur}, several with commas, not admin or alle (that would be more than the sheet names)${vorschlag ? `. Proposal from the sheet: ${vorschlag}` : ""}`,
      `. Entscheidet: ${art.art === "rolle" ? "Rolle" : "Person"}, Konten am Gerät: offen. Frage für /app: unter welchem Konto entscheidet ${firstClause(r.who)} am Gerät; ${nur}, mehrere mit Komma, nicht admin oder alle (das wären mehr, als das Blatt nennt)${vorschlag ? `. Vorschlag aus dem Blatt: ${vorschlag}` : ""}`
    );
  };
  const decisions = sheet.decisions.rows.map((r) => `- ${t("After step", "Nach Schritt")} ${r.after}, ${r.stage}: ${r.who}${isAlways(r.cases) ? "" : t(`; comes ${onlyWhen(r.cases)}`, `; kommt ${onlyWhen(r.cases)}`)}${isNothing(r.basis) ? "" : `, ${r.basis}`}${isNothing(r.no) ? "" : t(`. If no: ${r.no}`, `. Bei Nein: ${r.no}`)}${ausgaenge(r)}${konto(r)}${konten(r)}`);
  const lines = (list) => list.join("\n");
  const from = t(`From the process sheet ${sheetRef}.`, `Aus dem Prozessblatt ${sheetRef}.`);
  return [
    { en: "What for", de: "Wozu", body: `${from}\n\n${sheet.text("aim")}\n\n${t("Trigger", "Auslöser")}: ${[[null, sheet.trigger.what], [t("how often", "wie oft"), sheet.trigger.often], [t("set off by", "angestoßen von"), sheet.trigger.who]].filter(([, x]) => x && !isNothing(x) && !/^\s*(?:nicht gesagt|not said)\b/i.test(x)).map(([label, x]) => `${label ? `${label}: ` : ""}${String(x).trim().replace(/[.;,\s]+$/, "")}`).join("; ")}.` },
    { en: "Who uses it", de: "Wer es benutzt", body: `${t("Roles in the process", "Rollen im Ablauf")}: ${people.join("; ")}.\n\n${(sheet.sections.visibility ?? []).filter((l) => l.trim() && !l.trim().startsWith("|")).join("\n")}` },
    // Das Board aus den Ständen des Plans, und wer welches Feld sieht (K35): beides schreibt --plan-aktiv in die App.
    { en: STAENDE_KOPF.en, de: STAENDE_KOPF.de, body: staendeEntwurfAusBlatt(sheet, entscheidungen) },
    {
      en: SICHT_KOPF.en,
      de: SICHT_KOPF.de,
      body: sichtEntwurf({
        zeilen: sheet.sicht ?? [],
        text: (sheet.sections.visibility ?? []).filter((l) => l.trim() && !l.trim().startsWith("|") && !/^\s*[-*]\s+(?:Die Akte heißt|The file is called)/i.test(l)).join(" "),
        stufen: entscheidungen.map((e) => e.stufe),
        mitAkte: Boolean(sheet.akte),
      }),
    },
    {
      en: "Which data",
      de: "Welche Daten",
      body: lines(personal.map((r) => `- ${r.paper}: ${r.contents}; ${t("personal data", "personenbezogen")}: ${r.personal}; ${t("lies today", "liegt heute")}: ${r.lies}`)),
    },
    { en: "The steps", de: "Die Schritte", body: lines(steps) },
    { en: "Where a flow is needed", de: "Wo ein Flow gebraucht wird", body: flowDraft(sheet) },
    { en: "Models per flow", de: "Modelle je Flow", body: modelDraft(sheet) },
    { en: "Connections", de: "Verbindungen", body: sheetServices(sheet).answered ? planSheetConnections(sheetServices(sheet).entries) : "" },
    { en: "Where a human decides", de: "Wo ein Mensch entscheidet", body: decisions.length ? lines(decisions) : t("Nobody decides in the process sheet. The scaffold's one approval stays.", "Im Prozessblatt entscheidet niemand. Die eine Freigabe der Vorlage bleibt.") },
    { en: "What expressly does not belong to it", de: "Was ausdrücklich nicht dazugehört", body: sheet.text("excluded") },
    {
      en: "Assumptions",
      de: "Annahmen",
      body: lines([
        // „Keine offenen Punkte“ und „Keine bekannt“ sind Antworten, keine Annahmen (Fremdtest C nach PR 140).
        ...sheet.open.filter((o) => !/^\s*(?:keine?|none|nichts)\b/i.test(o)).map((o) => `- ${o}`),
        ...sheet.exceptions.filter((e) => !/^\s*(?:keine?|none|nichts)\b/i.test(e)).map((e) => `- ${t("Exception, to be handled in the app or by hand", "Ausnahme, in der App oder von Hand zu behandeln")}: ${e}`),
        // Was das Kit aus der Vorlage mitbringt und das Blatt nicht sagt, steht hier, nicht still im Code.
        ...sheetDecisions(sheet).map((e) =>
          e.frist
            ? e.frist.arbeitstage === 0
              ? `- ${t(`Deadline of the stage ${e.stufe}: the same day from the sheet ("${e.frist.text}"), until the end of that working day (a case on a Saturday is due Monday). Afterwards the app marks the card overdue (\`FRIST\` in backend/kern/weiter.mjs); the device counts only minutes, \`frist_minuten: ${e.frist.minuten}\` in its flow, then the app asks the stage again.`, `Frist der Stufe ${e.stufe}: am selben Tag aus dem Blatt („${e.frist.text}“), bis zum Ende dieses Arbeitstags (ein Fall vom Samstag ist Montag fällig). Danach markiert die App die Karte als überfällig (\`FRIST\` in backend/kern/weiter.mjs); das Gerät rechnet nur Minuten, \`frist_minuten: ${e.frist.minuten}\` in ihrem Flow, danach fragt die App die Stufe neu an.`)}`
              : e.frist.arbeitstage
              ? `- ${t(`Deadline of the stage ${e.stufe}: ${e.frist.arbeitstage} working day${e.frist.arbeitstage === 1 ? "" : "s"} from the sheet ("${e.frist.text}"). The app counts Monday to Friday (public holidays not) and marks the card overdue afterwards (the count "overdue" above the board turns red) (\`FRIST\` in backend/kern/weiter.mjs); the device counts only minutes, \`frist_minuten: ${e.frist.minuten}\` in its flow (${dauer(e.frist.minuten, "en")}) leaves room for every weekend; when that runs out, the app asks the stage again. Whether the device takes so long a deadline, its contract says (--contract).`, `Frist der Stufe ${e.stufe}: ${e.frist.arbeitstage} ${e.frist.arbeitstage === 1 ? "Arbeitstag" : "Arbeitstage"} aus dem Blatt („${e.frist.text}“). Die App zählt Montag bis Freitag (Feiertage nicht) und markiert die Karte danach als überfällig (die Zahl „überfällig“ über dem Board steht rot) (\`FRIST\` in backend/kern/weiter.mjs); das Gerät rechnet nur Minuten, \`frist_minuten: ${e.frist.minuten}\` in ihrem Flow (${dauer(e.frist.minuten, "de")}) lässt jedem Wochenende Platz; läuft sie ab, fragt die App die Stufe neu an. Ob das Gerät so lange Fristen nimmt, sagt sein Kontrakt (--contract).`)}`
              : `- ${t(`Deadline of the stage ${e.stufe}: ${dauer(e.frist.minuten, "en")} from the sheet ("${e.frist.text}"), \`frist_minuten: ${e.frist.minuten}\` in its flow; afterwards the app marks the card overdue. Whether the device takes so long a deadline, its contract says (--contract).`, `Frist der Stufe ${e.stufe}: ${dauer(e.frist.minuten, "de")} aus dem Blatt („${e.frist.text}“), \`frist_minuten: ${e.frist.minuten}\` in ihrem Flow; danach markiert die App die Karte als überfällig. Ob das Gerät so lange Fristen nimmt, sagt sein Kontrakt (--contract).`)}`
            : `- ${t(`The sheet names no deadline for the stage ${e.stufe}: its step has no \`frist_minuten\`, the approval page of the app shows no deadline, and the app marks nothing overdue there. How long the device keeps the request open is the device's own setting (the contract names it); when that runs out, the app asks the same stage again.`, `Das Blatt nennt für die Stufe ${e.stufe} keine Frist: ihr Schritt hat kein \`frist_minuten\`, die Freigabeseite der App zeigt keine Frist, und die App markiert dort nichts als überfällig. Wie lange das Gerät die Anfrage offen hält, ist seine eigene Vorgabe (der Kontrakt nennt sie); läuft sie ab, fragt die App dieselbe Stufe neu an.`)}`
        ),
        ...(sheet.decisions.rows.length
          ? [
              `- ${t(
                `The scaffold keeps from every approval whoever created the case in the app. By the sheet the case is set off by: ${stated(sheet.trigger.who) || "not said"}. If somebody else must not decide (say whoever did the work), that is code in the backend (backend/kern/, \`einreicher\`).`,
                `Die Vorlage schließt von jeder Freigabe aus, wer den Vorgang in der App angelegt hat. Laut Blatt stößt ihn an: ${stated(sheet.trigger.who) || "nicht gesagt"}. Soll jemand anderes nicht entscheiden dürfen (etwa wer die Arbeit gemacht hat), ist das Code im Backend (backend/kern/, \`einreicher\`).`
              )}`,
            ]
          : []),
        // Eilige Fälle: ein Zwilling mit kürzerer Frist, den die App an einer Angabe des Falls erkennt.
        ...entscheidungen
          .filter((e) => e.eilig)
          .map(
            (e) =>
              `- ${t(
                `"${e.eilig.text}" at the stage ${e.stufe}: such cases run in a twin of its flow (\`_eilig\`) with \`frist_minuten: ${e.eilig.minuten}\`${/sofort|umgehend|unverz/i.test(e.eilig.text) ? " (\"immediately\" taken as one hour)" : ""}${e.eilig.arbeitstage === 0 ? " (\"the same day\": the card turns overdue at the end of that working day, the device asks again after eight hours)" : ""}. The app recognises the case by a detail of the form that reads "${e.eilig.wort}" (a choice with that value, or a yes in a field of that name${/\b(?:nicht|kein\w*|not|no)\b/i.test(e.eilig.wort) ? ", or a no in a field that asks the same without the negation" : ""}).`,
                `„${e.eilig.text}“ bei der Stufe ${e.stufe}: solche Fälle laufen in einem Zwilling ihres Flows (\`_eilig\`) mit \`frist_minuten: ${e.eilig.minuten}\`${/sofort|umgehend|unverz/i.test(e.eilig.text) ? " („sofort“ als eine Stunde gelesen)" : ""}${e.eilig.arbeitstage === 0 ? " („am selben Tag“: die Karte wird am Ende dieses Arbeitstags überfällig, das Gerät fragt nach acht Stunden neu an)" : ""}. Die App erkennt den Fall an einer Angabe des Formulars, die „${e.eilig.wort}“ lautet (eine Auswahl mit diesem Wert, oder ein Ja in einem Feld dieses Namens${/\b(?:nicht|kein\w*|not|no)\b/i.test(e.eilig.wort) ? ", oder ein Nein in einem Feld, das dasselbe ohne Verneinung fragt" : ""}).`
              )}`
          ),
        // Ein zweiter Betrag nach einem Nein („spricht über eine kleinere Gutschrift“, „holt einen zweiten Kostenvoranschlag ein“):
        // ein eigenes Feld, das erst in der Klärung eingetragen wird, und an dem die Schwelle neu eingereicht gilt (Fremdtest 13 nach K34).
        ...sheet.decisions.rows
          .filter((r) => !isNothing(r.stage) && beiNeinArt(r.no) === "klaeren" && schwelleLesen(r.cases))
          .map((r) => [r, String(r.no).match(/\b(?:kleinere[nrs]?|niedrigere[nrs]?|geringere[nrs]?|reduzierte[nrs]?|zweite[nrs]?|neue[nrs]?|andere[nrs]?|smaller|lower|reduced|second|new|another)\s+([A-ZÄÖÜ][\wäöüßÄÖÜ-]+)/)])
          .filter(([, m]) => m)
          .map(
            ([r, m]) =>
              `- ${t(
                `If no at ${r.stage.trim()}, the sheet names a second amount ("${m[0]}"): in the form a field of type amount with required "nach Nein" (e.g. "${m[0].charAt(0).toUpperCase()}${m[0].slice(1)} | Betrag | nach Nein"), a field of its own beside the first amount, never the field the regular way fills (Fremdtest 13 nach K36). It is entered in the clarification, the first amount stays as it was, and submitted again the threshold (${schwelleLesen(r.cases).text}) holds at the second one if it is the same kind of amount. If it is another one (a credit note beside a damage value), the threshold stays at the first and the stage is asked again, unless the sheet says that the second "counts instead of" the first.`,
                `Bei Nein der ${r.stage.trim()} nennt das Blatt einen zweiten Betrag („${m[0]}“): im Formular ein Feld vom Typ Betrag mit Pflicht „nach Nein“ (etwa „${m[0].charAt(0).toUpperCase()}${m[0].slice(1)} | Betrag | nach Nein“), ein eigenes Feld neben dem ersten Betrag, nie das Feld, das der gewöhnliche Weg füllt (Fremdtest 13 nach K36). Es wird in der Klärung eingetragen, der erste Betrag bleibt, wie er war, und neu eingereicht gilt die Schwelle (${schwelleLesen(r.cases).text}) am zweiten, wenn er dasselbe meint. Meint er etwas anderes (eine Gutschrift neben einem Schadenswert), bleibt sie am ersten, und die Stufe wird wieder gefragt, außer das Blatt sagt, dass der zweite statt des ersten zählt.`
              )}`
          ),
        // Ein Ausgang ohne Stufe danach: der Vorgang ist entschieden, und der nächste Schritt geschieht am Board.
        ...entscheidungen
          .filter((e) => e.ausgaenge?.length)
          .flatMap((e) =>
            e.ausgaenge
              .filter((a) => !entscheidungen.some((x) => x.zweig?.stufe === e.stufe && x.zweig.ausgang.kennung === a.kennung))
              .map((a) =>
                // Der Ausgang, den erst die Klärung bringt, hat keinen Schritt danach: ein eigener Satz, sonst zerbrach er
                // („… dann kommt keine Stufe mehr geschieht am Board“, Fremdtest 11 nach K35, Runde 4).
                a.ergaenzt
                  ? `- ${t(
                      `Outcome "${a.wort}" of ${e.stufe}: only ${a.weiter.replace(/^erst /, "")}. Then no further approval follows, and the case counts as decided.`,
                      `Ausgang „${a.wort}“ der ${e.stufe}: gilt ${a.weiter}. Danach kommt keine Freigabe mehr, und der Vorgang gilt als entschieden.`
                    )}`
                  : `- ${t(
                      `Outcome "${a.wort}" of ${e.stufe}: no further approval follows; the case counts as decided${a.nein ? " and stands under rejected" : ""}, and ${a.weiter} happens on the board.`,
                      `Ausgang „${a.wort}“ der ${e.stufe}: danach kommt keine Freigabe mehr; der Vorgang gilt als entschieden${a.nein ? " und steht unter Abgelehnt" : ""}, und ${a.weiter} geschieht am Board.`
                    )}`
              )
          ),
        ...sheet.decisions.rows
          .filter((r) => isOutside(r.who) && !sheetDecisions(sheet).find((e) => e.stufe === r.stage.trim())?.frist)
          .map(
            (r) =>
              `- ${t(
                `${firstClause(r.who)} decides from outside the house: the scaffold's deadline of 24 hours is likely too short for them; how long they get is asked in the interview.`,
                `${firstClause(r.who)} entscheidet von außerhalb des Hauses: die Frist der Vorlage von 24 Stunden ist dafür vermutlich zu kurz; wie lange, fragt das Interview.`
              )}`
          ),
        ...(sheet.decisions.rows.length
          ? [
              `- ${t(
                "If nobody decides within the deadline, the app asks the same stage again: the case stays with the decider and is marked overdue; nothing is rejected. Whether somebody should be told as well is asked in the interview.",
                "Entscheidet niemand innerhalb der Frist, fragt die App dieselbe Stufe neu an: der Vorgang bleibt beim Entscheider und ist als überfällig markiert; abgelehnt wird nichts. Ob dann zusätzlich jemand Bescheid bekommen soll, fragt das Interview."
              )}`,
            ]
          : []),
        `- ${t("The selection list of the scaffold (backend/kern/auswahl.mjs) carries sample companies: --plan-aktiv empties it when the form asks no selection; otherwise it is replaced with the house's entries (--auswahl \"<title>: <a>; <b>\") or emptied (--auswahl ohne).", "Die Auswahlliste der Vorlage (backend/kern/auswahl.mjs) trägt Beispielfirmen: --plan-aktiv leert sie, wenn das Formular keine Auswahl fragt; sonst wird sie durch die Einträge des Hauses ersetzt (--auswahl \"<Titel>: <a>; <b>\") oder geleert (--auswahl ohne).")}`,
      ]),
    },
  ];
}

/**
 * Wo im Entwurf ein Sprachmodell arbeitet: nach jeder Entscheidung schreibt der Flow der Vorlage einen
 * Satz darüber (Fremdtest 2 nach Fremdtest 5: unklar, ob dort ein Modell arbeitet). Eine Zeile je Flow,
 * die Art als Vorschlag, kein Modellname; welche Modelle das Gerät hat, sagt es selbst.
 */
function modelDraft(sheet) {
  const d = deriveApp(sheet);
  // Ohne Stufe, die immer kommt, gibt es den Flow `freigabe` nur, wenn er ein Papier liest (wie `--new --prozess` ihn anlegt).
  const flows = [...(d.stufen || !d.bedingt || d.felder ? ["freigabe"] : []), ...sheet.decisions.rows.filter((x) => isSometimes(x.cases)).map((x) => conditionalFlowName(x.stage))];
  return [
    t(
      "Draft out of the scaffold, to be confirmed in the interview: after every decision the flow writes one sentence about who decided and how. That is a small task for a language model.",
      "Entwurf aus der Vorlage, im Interview zu bestätigen: nach jeder Entscheidung schreibt der Flow einen Satz darüber, wer entschieden hat und wie. Das ist eine kleine Aufgabe für ein Sprachmodell."
    ),
    "",
    t("| Flow | Task | Suggestion (kind) | Why | Who may switch |", "| Flow | Aufgabe | Vorschlag (Art) | Grund | Wer umstellen darf |"),
    "| --- | --- | --- | --- | --- |",
    ...flows.map((f) =>
      t(
        `| ${f} | one sentence on the decision | a small language model of the device | one sentence needs no large model | the administrator on the device |`,
        `| ${f} | ein Satz über die Entscheidung | ein kleines Sprachmodell des Geräts | ein Satz braucht kein großes Modell | der Administrator am Gerät |`
      )
    ),
    ...(d.felder
      ? [
          t(
            "Reading the paper is a task for a model with vision; which one the device has, its contract says.",
            "Das Lesen des Papiers ist eine Aufgabe für ein Modell, das Bilder liest; welches das Gerät hat, sagt sein Kontrakt."
          ),
        ]
      : []),
  ].join("\n");
}

/**
 * Der Entwurf des Flows in Worten, aus dem, was das Blatt hergibt. Er ist ein Vorschlag fuer das
 * Gespraech, kein Beschluss: ob ein Sprachmodell hier wirklich arbeitet, entscheidet `/app`.
 */
function flowDraft(sheet) {
  const d = deriveApp(sheet);
  const ohneImmer = !d.stufen && d.bedingt && !d.felder;
  const lines = [
    ohneImmer
      ? t("Draft of the flows out of the process sheet, to be confirmed in the interview:", "Entwurf der Flows aus dem Prozessblatt, im Interview zu bestätigen:")
      : t("Draft of the flow `freigabe` out of the process sheet, to be confirmed in the interview:", "Entwurf des Flows `freigabe` aus dem Prozessblatt, im Interview zu bestätigen:"),
  ];
  lines.push(`- ${t("Starts by", "Startet durch")}: ${d.ausloeser ?? "hand"}`);
  if (ohneImmer) {
    lines.push(
      `- ${t(
        "No stage comes in every case, so there is no flow `freigabe`: on submitting, only the stage whose condition holds comes; otherwise the case is approved without an approval.",
        "Keine Stufe kommt in jedem Fall, also gibt es keinen Flow `freigabe`: beim Einreichen kommt nur die Stufe, deren Bedingung gilt; sonst ist der Vorgang ohne Freigabe genehmigt."
      )}`
    );
  } else {
    lines.push(`- ${t("Stages, in this order", "Stufen, in dieser Reihenfolge")}: ${d.stufen ?? (d.bedingt ? t("none; the flow only has the paper read and confirmed", "keine; der Flow lässt nur das Papier lesen und bestätigen") : t("one, from the scaffold", "eine, aus der Vorlage"))}`);
  }
  if (d.stufen?.includes(",")) {
    lines.push(`- ${t("Every stage here is asked in every run.", "Jede Stufe hier wird in jedem Lauf gefragt.")}`);
  }
  for (const r of sheet.decisions.rows.filter((x) => isSometimes(x.cases))) {
    const selbst = schwelleLesen(r.cases);
    const code = selbst
      ? t(
          `The condition (${selbst.text}) is written by the kit itself into backend/kern/weiter.mjs, with a test, as soon as the form below has a field of type ${selbst.euro ? "amount" : "number"} for it.`,
          `Die Bedingung (${selbst.text}) schreibt das Kit selbst nach backend/kern/weiter.mjs, mit Test, sobald das Formular unten ein Feld vom Typ ${selbst.euro ? "Betrag" : "Zahl"} dafür hat.`
        )
      : t("The condition is code in the backend that is written in the interview; the check says while it is missing.", "Die Bedingung ist Code im Backend, der im Interview geschrieben wird; die Prüfung meldet es, solange er fehlt.");
    const nein = { klaeren: t("A no sends the case back for clarification; it stays open and is submitted again.", "Ein Nein gibt den Vorgang zur Klärung zurück; er bleibt offen und wird neu eingereicht."), genehmigt: t("A no leaves the yes before standing.", "Ein Nein lässt das Ja davor stehen."), abgelehnt: t("A no rejects the case.", "Ein Nein lehnt den Vorgang ab.") }[beiNeinArt(r.no)];
    lines.push(
      `- ${t(`The stage ${r.stage} comes ${onlyWhen(r.cases)}. It is a flow of its own, \`${conditionalFlowName(r.stage)}\`, which the app starts only then.`, `Die Stufe ${r.stage} kommt ${onlyWhen(r.cases)}. Sie ist ein eigener Flow, \`${conditionalFlowName(r.stage)}\`, den die App nur dann startet.`)} ${code} ${nein}`
    );
  }
  if (d.felder) {
    lines.push(`- ${t("The device reads", "Das Gerät liest")}: ${d.felder}; ${t("a person may correct", "ein Mensch darf ändern")}: ${d.aenderbar}`);
    lines.push(`- ${t("A person confirms the reading before it goes on", "Ein Mensch bestätigt die Erkennung, bevor es weitergeht")}`);
  } else {
    lines.push(`- ${t("No paper is read by the device: the flow only waits for the decisions", "Das Gerät liest kein Papier: der Flow wartet nur auf die Entscheidungen")}`);
  }
  return lines.join("\n");
}

/** Ersetzt den Text unter einer Ueberschrift des Plans. Eine fehlende Ueberschrift bleibt fehlend. */
export function putSection(planText, heading, body) {
  const lines = planText.split("\n");
  const at = lines.findIndex((l) => l.trim() === `## ${heading}`);
  if (at < 0 || !body.trim()) return planText;
  let end = lines.findIndex((l, i) => i > at && /^##\s/.test(l));
  if (end < 0) end = lines.length;
  return [...lines.slice(0, at + 1), "", body.trim(), "", ...lines.slice(end)].join("\n");
}
