#!/usr/bin/env node
/**
 * The backup outside of a rented server: where it stands, and the next step.
 *
 *   node .ara/tools/offsite.mjs --device vps                    where it stands, and the way to a target
 *   node .ara/tools/offsite.mjs --device vps --decline          the company does not want one, the kit stops offering it
 *   node .ara/tools/offsite.mjs --customer mueller --device vps  a customer's server
 *   --json                                                      the same as JSON, for the check
 *
 * **It only reads.** The storage is entered by an administrator in Arasul itself, in the browser. The
 * kit neither asks for that access nor for the recovery code, and its output names neither of them.
 * Procedure: .ara/knowledge/off-site-backup.md
 *
 * === deutsch ===
 *
 * Die Sicherung außerhalb eines gemieteten Servers: wo sie steht, und der nächste Schritt.
 *
 *   node .ara/tools/offsite.mjs --device vps                    wo es steht, und der Weg zu einem Ziel
 *   node .ara/tools/offsite.mjs --device vps --decline          die Firma will keines, das Kit bietet es nicht mehr an
 *   node .ara/tools/offsite.mjs --customer mueller --device vps  der Server eines Kunden
 *   --json                                                      dasselbe als JSON, für die Prüfung
 *
 * **Es liest nur.** Den Speicher trägt ein Administrator in Arasul selbst ein, im Browser. Das Kit fragt
 * weder nach diesem Zugang noch nach dem Wiederherstellungscode, und seine Ausgabe nennt keinen davon.
 * Verfahren: .ara/knowledge/off-site-backup.de.md
 */

import { spawnSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { stopInCloud } from "./lib/cloud.mjs";
import { t } from "./lib/i18n.mjs";
import { fail, helpOnly, now, parseArgs, readDevice, sshArgs, writeFrontmatter } from "./lib/kit.mjs";
import { isRented, judgeOffsite, lastBackup, OFFSITE_PROBE, PAGE, readOffsite, settled, wayLines } from "./lib/offsite.mjs";

helpOnly(import.meta.url);
const arg = parseArgs();
stopInCloud({ json: Boolean(arg.json) });
const text = (v) => (typeof v === "string" && v ? v : null);
if (!text(arg.device) && !text(arg.customer)) fail(t("Which server? --device <device>, for a customer --customer <customer> as well.", "Welcher Server? --device <gerät>, bei einem Kunden dazu --customer <kunde>."));

let device;
try {
  device = readDevice(text(arg.customer), text(arg.device));
} catch (error) {
  fail(error.message);
}
const { fields, file } = device;
const place = device.customer ? `${device.customer}/${device.device}` : device.device;
const who = `${device.customer ? ` --customer ${device.customer}` : ""} --device ${device.device}`;
const call = `node .ara/tools/offsite.mjs${who}`;

/** Ein Feld in die Akte und ein Eintrag unter die Prüfungen, nur wenn sich etwas ändert. */
function record(value, sentence) {
  if ((fields.offsite || "") === value) return;
  writeFrontmatter(file, { offsite: value });
  appendFileSync(file, `\n### ${now()} · ${t("backup outside", "Sicherung außer Haus")}\n${sentence}\n`);
}

if (arg.decline) {
  record("declined", t("The company does not want a target outside. The backup stays on the server.", "Die Firma will kein Ziel außerhalb. Die Sicherung bleibt auf dem Server."));
  console.log(t(`Noted: the backup of ${place} stays on the server, and the kit does not offer a target again. The maintenance report keeps naming it as a note. If that changes: ${call}`, `Notiert: die Sicherung von ${place} bleibt auf dem Server, und das Kit bietet kein Ziel mehr an. Der Wartungsbericht nennt es weiter als Hinweis. Ändert sich das: ${call}`));
  process.exit(0);
}

let ssh;
try {
  ssh = sshArgs(fields, { batch: true });
} catch (error) {
  fail(error.message);
}
const run = spawnSync("ssh", [...ssh.args, "sh -s"], { input: OFFSITE_PROBE, encoding: "utf8" });
const facts = readOffsite(run.stdout);
if (facts.offsite !== "done") {
  fail(
    t(`No connection to ${ssh.label} (${place}).`, `Keine Verbindung zu ${ssh.label} (${place}).`) +
      `${(run.stderr || "").trim() ? `\n${run.stderr.trim().split("\n").slice(-2).join("\n")}` : ""}\n` +
      t(`Without SSH an administrator sees the same in Arasul: ${PAGE}`, `Ohne SSH sieht ein Administrator dasselbe in Arasul: ${PAGE}`)
  );
}

const judged = judgeOffsite({ facts, rented: isRented(fields, facts), declined: fields.offsite === "declined", call, update: `node .ara/tools/upgrade.mjs${who}` });
if (arg.json) {
  console.log(JSON.stringify({ device: place, ...judged, settled: settled(judged), state: facts.state }, null, 2));
  process.exit(0);
}

const here = lastBackup(facts);
console.log([t(`# Backup outside: ${place}`, `# Sicherung außer Haus: ${place}`), "", ...(here ? [t(`- Last backup ${here}`, `- Letzte Sicherung ${here}`)] : []), `- ${judged.text}`].join("\n"));
// „missing“ nennt nur den Aufruf, der gerade läuft. Der Weg steht gleich darunter.
for (const f of judged.findings.filter((f) => f.id !== "missing")) console.log(`- ${f.level === "achtung" ? t("OPEN", "OFFEN") : t("note", "Hinweis")}: ${f.text}`);
console.log("");

if (judged.stand === "unmeasured") {
  fail(t(`Look at the server first: node .ara/tools/maintain.mjs${who}`, `Erst nach dem Server sehen: node .ara/tools/maintain.mjs${who}`));
}
if (judged.stand === "missing") {
  console.log(wayLines({ call }).join("\n"));
} else if (judged.stand === "none" && facts.state.target) {
  console.log([t("A target outside works as well, for example when nobody changes the drive:", "Ein Ziel außer Haus geht auch, etwa wenn niemand den Datenträger wechselt:"), ...wayLines({ call })].join("\n"));
} else if (settled(judged)) {
  if (judged.stand === "ok") record("yes", judged.text);
  console.log(t("Nothing is open. Whether a backup comes back is only known once somebody has fetched it back with the procedure: .ara/knowledge/off-site-backup.md", "Es ist nichts offen. Ob eine Sicherung zurückkommt, weiß man erst, wenn sie einmal zurückgeholt wurde: .ara/knowledge/off-site-backup.de.md"));
} else if (judged.findings.some((f) => ["failed", "stale", "waiting", "key"].includes(f.id))) {
  console.log(t(`The page in Arasul: ${PAGE}. Afterwards: ${call}`, `Die Seite in Arasul: ${PAGE}. Danach: ${call}`));
}
