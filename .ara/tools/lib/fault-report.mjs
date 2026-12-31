/**
 * Der Bericht zu einem offenen Fehler: das, was ein Fremder zum Helfen braucht, und nichts über
 * den Kunden.
 *
 * **Hinein kommt nur, was in einer festen Liste steht oder eine Zahl ist.** Kein Text wird
 * übernommen und danach geschwärzt: ein Filter übersieht, was er nicht kennt, ein Name in einer
 * Protokollzeile etwa. Aus einer Protokollzeile wird darum höchstens eine Kennung (`classify`), aus
 * einem Container der Name seines Dienstes, und auch der nur, wenn er zur Plattform gehört. Was
 * sonst läuft, eine App des Hauses zum Beispiel, steht als Zahl darin.
 *
 * Gesendet wird hier nichts. Der Bericht liegt im Ordner des Geräts, die Hilfe beginnt im Kit, und
 * hinaus geht er erst, wenn ein Mensch ihn gelesen und Ja gesagt hat (`telemetry.mjs --text`).
 *
 * `faultReport`, `serviceNames` und `faultKinds` sind rein, `fileFaultReport` schreibt.
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { t } from "./i18n.mjs";
import { ensureDir, today } from "./kit.mjs";
import { CONTACT_MAIL } from "./server.mjs";
import { ARCHITECTURES, RAM_CLASSES, SYSTEMS, classify, kitVersion, versionOnly } from "./telemetry.mjs";

const STATES = ["created", "restarting", "removing", "paused", "exited", "dead", "running"];
const HEALTH = ["healthy", "unhealthy", "starting"];
const RESULTS = ["fixed", "failed"];
const MODES = ["lokal", "extern", "ohne"];

const inList = (list, value) => (list.includes(value) ? value : null);
const count = (value) => (Number.isInteger(value) && value >= 0 ? value : null);

/**
 * Wie der Dienst eines Containers heißt, wenn er zur Plattform gehört, sonst `null`.
 *
 * Zur Plattform gehört, was im selben Compose-Projekt läuft wie ihre Oberfläche. Der Name des
 * Containers taugt dafür nicht: eine App des Hauses trägt ihren eigenen darin.
 */
export function serviceNames(containers) {
  const project = containers.find((c) => c.service === "dashboard-backend" && c.project)?.project;
  return new Map(containers.map((c) => [c, project && c.project === project && /^[a-z][a-z0-9-]{1,40}$/.test(c.service || "") ? c.service : null]));
}

/** Aus Protokollzeilen je Kennung eine Zahl. Eine Zeile, die auf keine passt, zählt nur mit. */
export function faultKinds(lines) {
  const kinds = {};
  for (const line of lines || []) {
    const id = classify(line);
    kinds[id] = (kinds[id] ?? 0) + 1;
  }
  return kinds;
}

/**
 * Der Text. `containers` sind die, die nicht in Ordnung sind: `{ name, service, project, state, health, tried }`,
 * `all` alle des Geräts, damit sich die Plattform erkennen lässt. `tried` ist das Ergebnis eines
 * Eingriffs des Kits.
 */
export function faultReport({ date = today(), kit = kitVersion(), arasul = null, contract = null, device = {}, mode = null, all = [], containers = [], diskPct = null, failedUnits = null, logs = null } = {}) {
  const names = serviceNames([...all, ...containers]);
  const unknown = t("not measured", "nicht gemessen");
  const state = (c) => [inList(STATES, c.state) ?? unknown, inList(HEALTH, c.health)].filter(Boolean).join(", ");
  // Was das Kit wieder zum Laufen brachte, steht nur noch unter den Versuchen.
  const broken = containers.filter((c) => c.tried !== "fixed");
  const platform = broken.filter((c) => names.get(c));
  const other = broken.length - platform.length;
  const tried = containers.filter((c) => inList(RESULTS, c.tried));
  const modeText = {
    lokal: t("computes itself", "rechnet selbst"),
    extern: t("over a provider", "über einen Anbieter"),
    ohne: t("no AI set up, which is an operating mode", "keine KI eingerichtet, das ist eine Betriebsart"),
  }[inList(MODES, mode)];
  const kinds = Object.entries(faultKinds(logs));
  const pct = Number.isFinite(diskPct) ? Math.round(diskPct) : null;
  const triedLine = (c) => {
    const who = names.get(c) ?? t("a container outside the platform", "einen Container außerhalb der Plattform");
    return c.tried === "fixed" ? t(`- Kit started ${who}: it runs`, `- Kit hat ${who} gestartet: läuft`) : t(`- Kit started ${who}: it does not stay up`, `- Kit hat ${who} gestartet: bleibt nicht oben`);
  };
  return [
    t("# Fault report", "# Störungsbericht"),
    "",
    t(
      "Written by the kit, only out of fixed lists and numbers. It names no address, no person, no company, no app and no line of a log.",
      "Vom Kit geschrieben, nur aus festen Listen und Zahlen. Er nennt keine Adresse, keinen Menschen, keine Firma, keine App und keine Zeile aus einem Protokoll."
    ),
    "",
    t(`- Date: ${date}`, `- Datum: ${date}`),
    `- Kit ${versionOnly(kit) ?? unknown}, Arasul ${versionOnly(arasul) ?? unknown}, ${t("contract", "Kontrakt")} ${count(contract) ?? unknown}`,
    t("- Device: ", "- Gerät: ") + [inList(ARCHITECTURES, device.architektur), inList(SYSTEMS, device.system), t(`memory ${inList(RAM_CLASSES, device.ram) ?? "unbekannt"}`, `Speicher ${inList(RAM_CLASSES, device.ram) ?? "unbekannt"}`)].map((x) => x ?? "unbekannt").join(", "),
    t(`- AI: ${modeText ?? unknown}`, `- KI: ${modeText ?? unknown}`),
    t(`- Disk used: ${pct === null ? unknown : `${pct} percent`}`, `- Platte belegt: ${pct === null ? unknown : `${pct} Prozent`}`),
    t(`- Failed system services: ${count(failedUnits) ?? unknown}`, `- Fehlgeschlagene Systemdienste: ${count(failedUnits) ?? unknown}`),
    "",
    t("## What does not run", "## Was nicht läuft"),
    "",
    ...platform.map((c) => `- ${names.get(c)}: ${state(c)}`),
    ...(other ? [t(`- ${other} more, not part of the platform`, `- ${other} weitere, nicht Teil der Plattform`)] : []),
    ...(broken.length ? [] : [t("- every container runs", "- jeder Container läuft")]),
    ...(kinds.length ? ["", t("## Error lines of the last 24 hours, by kind", "## Fehlerzeilen der letzten 24 Stunden, nach Art"), "", ...kinds.map(([id, n]) => `- ${id}: ${n}`)] : []),
    "",
    t("## What was tried", "## Was versucht wurde"),
    "",
    ...tried.map(triedLine),
    t("<!-- One line per attempt: what was changed, what came of it. No names, no addresses. -->", "<!-- Je Versuch eine Zeile: was geändert wurde, was dabei herauskam. Keine Namen, keine Adressen. -->"),
    "",
  ].join("\n");
}

/**
 * Den Bericht in den Ordner des Geräts legen. Zurück kommt der Pfad. Steht derselbe Befund vom
 * selben Tag schon da, bleibt er liegen: jemand hat vielleicht hineingeschrieben, was er versucht hat.
 */
export function fileFaultReport(devicePath, text, date = today()) {
  const dir = ensureDir(join(devicePath, "reports"));
  const befund = (x) => x.split(/^## (?:What was tried|Was versucht wurde)$/m);
  const [kopf, versuche] = befund(text);
  for (let n = 1; ; n++) {
    const file = join(dir, `${date}-${t("fault", "stoerung")}${n > 1 ? `-${n}` : ""}.md`);
    if (!existsSync(file)) {
      writeFileSync(file, text);
      return file;
    }
    const [da, bisher = ""] = befund(readFileSync(file, "utf8"));
    if (da === kopf && versuche.split("\n").every((zeile) => bisher.includes(zeile))) return file;
  }
}

/** Was nach dem Bericht zu sagen ist: die Hilfe beginnt hier, und was der letzte Weg ist. */
export function helpLines(file) {
  return [
    t(`Fault report without customer data: ${file}`, `Störungsbericht ohne Kundendaten: ${file}`),
    t(
      "Help begins here in the kit: establish the cause along .ara/knowledge/diagnostics.md, fix it, and write one line per attempt into the report under \"What was tried\", without names.",
      "Die Hilfe beginnt hier im Kit: Ursache feststellen nach .ara/knowledge/diagnostics.de.md, beheben, und je Versuch eine Zeile in den Bericht unter „Was versucht wurde“, ohne Namen."
    ),
    t(
      `If you get no further: node .ara/tools/telemetry.mjs --text ${file} shows it word for word and sends nothing. It goes to Arasul only after the human's yes, or by mail to ${CONTACT_MAIL}. No answer time is promised.`,
      `Kommt ihr nicht weiter: node .ara/tools/telemetry.mjs --text ${file} zeigt ihn Wort für Wort und sendet nichts. An Arasul geht er erst nach dem Ja des Menschen, oder per Mail an ${CONTACT_MAIL}. Eine Antwortzeit ist nicht zugesagt.`
    ),
  ];
}
