/**
 * Die Sicherung außer Haus: verlässt sie den Server, und was ist der nächste Schritt?
 *
 * An einem gemieteten Server steckt kein Datenträger. Seine Sicherung liegt auf derselben Platte wie
 * das Original, bis ein Administrator in Arasul ein Ziel einträgt (ab 0.16.0, SFTP oder S3). Das Kit
 * liest nur den Stand. Ein Zugang oder ein Schlüssel geht hier weder hinein noch heraus.
 *
 * Gelesen wird über SSH, mit derselben Funktion, aus der die Verwaltung des Geräts ihre Anzeige baut
 * (`GET /api/backup/status`). Über die Schnittstelle bräuchte es dafür die Sitzung eines Administrators.
 *
 * Der Ablauf steht in `offsite.mjs`, das Verfahren in `.ara/knowledge/off-site-backup.md`.
 */

import { PLACE_PROBE, placeOf } from "./access.mjs";
import { t } from "./i18n.mjs";
import { now } from "./kit.mjs";

/** Ab dieser Fassung trägt Arasul ein Ziel außer Haus. Nur für den Satz: geurteilt wird am Gerät. */
export const OFFSITE_SINCE = "0.16.0";

/** So alt darf eine Kopie auf einem abgezogenen Datenträger sein, damit sie noch als Kopie gilt. */
const DISK_HOURS = 7 * 24;

/**
 * Läuft im Backend-Container und gibt eine Zeile aus. Es reicht nur weiter, was hier steht: weder
 * Adresse noch Benutzer des Ziels. `target: null` heißt, diese Fassung kennt kein Ziel. Ohne `'`, weil
 * es in einem Shell-Wort steht.
 */
const READ_STATE = `
const age = (at) => (at && Date.parse(at) ? Math.round((Date.now() - Date.parse(at)) / 36e5) : null);
require("./src/services/betrieb/sicherungsdienst").status().then((s) => {
  const l = s.letzteSicherung || {}, a = s.ausserhalb || {}, z = s.ziel, f = (z && z.fehler) || null;
  console.log("\\n@state=" + JSON.stringify({
    last: { at: l.zeitpunkt || null, stale: l.veraltet === true },
    disk: { copied: a.vorhanden === true, at: a.zeitpunkt || null, age: age(a.zeitpunkt), attached: !!(a.datentraeger && a.datentraeger.angesteckt) },
    target: z ? {
      set: z.eingerichtet === true, kind: z.ziel ? z.ziel.art : null, status: z.status || null,
      last: z.letzte ? z.letzte.zeitpunkt : null, count: z.staende, stale: z.veraltet === true,
      error: f ? { kind: f.art, since: f.seit || f.zeitpunkt } : null,
      cleanup: z.aufraeumenOffen === true, key: z.schluesselVerwahrt === true,
    } : null,
  }));
  process.exit(0);
}).catch(() => process.exit(1));
`;

/** Was das Kit dafür am Gerät nachsieht. Liest nur. */
export const OFFSITE_PROBE = `
PATH="$PATH:/usr/local/bin:/usr/sbin:/sbin:/snap/bin"
p() { printf '@%s=%s\\n' "$1" "$2"; }
d=docker
docker ps >/dev/null 2>&1 || { sudo -n docker ps >/dev/null 2>&1 && d="sudo -n docker"; }
${PLACE_PROBE}
c="$($d ps --filter label=com.docker.compose.service=dashboard-backend --format '{{.Names}}' 2>/dev/null | head -1)"
if [ -n "$c" ]; then
  p backend yes
  w=""; command -v timeout >/dev/null 2>&1 && w="timeout 60"
  $w $d exec "$c" node -e '${READ_STATE}' </dev/null 2>/dev/null | grep '^@state='
fi
p offsite done
`;

/** Die Ausgabe der Prüfung. `state` fehlt, wenn das Gerät nichts Lesbares sagte. */
export function readOffsite(output) {
  const facts = { net: [], wg: [], state: null };
  for (const line of String(output || "").split(/\r?\n/)) {
    const m = line.match(/^@([a-z_]+)=(.*)$/);
    const value = m?.[2].trim();
    if (!value) continue;
    if (m[1] === "net" || m[1] === "wg") facts[m[1]].push(value);
    else if (m[1] === "state") {
      try { facts.state = JSON.parse(value); } catch { /* keine lesbare Zeile ist keine Auskunft */ }
    } else facts[m[1]] = value;
  }
  return facts;
}

/** Steht dieser Server im Internet? Die Akte sagt es, sonst seine Karten. */
export const isRented = (fields, facts) => ["private", "public"].includes(fields.access) || placeOf(facts).rented;

/** Ein Zeitpunkt des Geräts, in der Zeit dieses Rechners. Was keiner ist, wird nicht gedruckt. */
const when = (at) => {
  const date = new Date(at || NaN);
  return Number.isNaN(date.getTime()) ? t("at an unknown time", "zu unbekannter Zeit") : now(date);
};

/** Wo ein Administrator das in Arasul macht. Die Oberfläche ist deutsch, auch für englische Häuser. */
export const PAGE = "Verwaltung → Daten → Sicherung → Ziel außer Haus";

/**
 * Was eine Störung heißt, und was der Mensch tut. Die Arten sind die des Geräts. Eine unbekannte wird
 * nicht gedruckt: die Seite in Arasul nennt sie dem Administrator.
 */
function trouble(kind) {
  const again = t("then \"Jetzt übertragen\" on that page", "danach auf der Seite „Jetzt übertragen“");
  const redo = t("enter it anew on that page (\"Ziel ändern\")", "auf der Seite neu eintragen („Ziel ändern“)");
  const table = {
    nicht_erreichbar: [t("The target does not answer.", "Das Ziel antwortet nicht."), t(`The administrator checks with the provider whether the storage runs and its address still holds, ${again}.`, `Der Administrator prüft beim Anbieter, ob der Speicher läuft und die Adresse noch gilt, ${again}.`)],
    anmeldung: [t("The target refuses the login.", "Das Ziel lehnt die Anmeldung ab."), t(`Mostly a password was changed or the access was blocked. The administrator gets a valid one from the provider, ${redo}.`, `Meist wurde ein Passwort geändert oder der Zugang gesperrt. Der Administrator holt beim Anbieter einen gültigen Zugang, ${redo}.`)],
    hostschluessel: [t("The target shows a different fingerprint than at the setup. Nothing was sent, no password either.", "Das Ziel zeigt einen anderen Fingerabdruck als beim Einrichten. Es ging nichts hinaus, auch kein Passwort."), t(`The administrator asks the provider whether the key was changed. Only when the provider confirms it: ${redo}. Never confirm it unseen.`, `Der Administrator fragt beim Anbieter, ob der Schlüssel gewechselt wurde. Erst wenn der es bestätigt: ${redo}. Nie ungesehen bestätigen.`)],
    voll: [t("The target is full. What lies there stays, new backups do not arrive.", "Am Ziel ist kein Platz mehr. Was dort liegt, bleibt, neue Sicherungen kommen nicht an."), t(`The company enlarges the storage, ${again}. Delete nothing there by hand.`, `Die Firma vergrößert den Speicher, ${again}. Dort nichts von Hand löschen.`)],
    abgelehnt: [t("The target refuses to write, mostly because it is full.", "Das Ziel lehnt das Schreiben ab, meist weil es voll ist."), t(`The administrator checks space and rights with the provider, ${again}.`, `Der Administrator prüft beim Anbieter Platz und Rechte, ${again}.`)],
    ordner: [t("Nothing can be created in the folder at the target.", "Im Ordner am Ziel lässt sich nichts anlegen."), t(`The administrator checks path and rights, ${redo}.`, `Der Administrator prüft Pfad und Rechte, ${redo}.`)],
    zeitlimit: [t("The transfer did not finish in time.", "Die Übertragung wurde nicht rechtzeitig fertig."), t("It goes on there the next night by itself. If it stays like this for three nights, the line is too slow for the amount.", "In der nächsten Nacht geht es dort von selbst weiter. Bleibt es drei Nächte dabei, ist die Leitung für die Menge zu langsam.")],
    abgebrochen: [t("The last transfer broke off.", "Die letzte Übertragung brach ab."), t("On that page \"Jetzt übertragen\". It goes on where it stopped.", "Auf der Seite „Jetzt übertragen“. Es geht dort weiter, wo es stehen blieb.")],
    repo_unlesbar: [t("In the folder at the target lies something the key of this server does not open.", "Im Ordner am Ziel liegt etwas, das der Schlüssel dieses Servers nicht öffnet."), t("The administrator takes another folder on that page. Delete nothing in the old one: it can be an earlier backup.", "Der Administrator nimmt auf der Seite einen anderen Ordner. Im alten nichts löschen: es kann eine frühere Sicherung sein.")],
    zugang_unlesbar: [t("The server can no longer read the stored access.", "Der Server kann den gespeicherten Zugang nicht mehr lesen."), t(`The administrator has to ${redo}.`, `Der Administrator muss das Ziel ${redo}.`)],
    schluessel_fehlt: [t("The server lacks its backup key, so nothing goes out.", "Dem Server fehlt sein Sicherungsschlüssel, darum geht nichts hinaus."), t("That is a fault of the server and not of the target: .ara/knowledge/diagnostics.md.", "Das ist eine Störung am Server und nicht am Ziel: .ara/knowledge/diagnostics.de.md.")],
    kein_stand: [t("The server has no backup yet that could go out.", "Auf dem Server gibt es noch keine Sicherung, die hinausgehen könnte."), t("The first one comes at night. Or make one on the backup page now.", "Die erste entsteht in der Nacht. Oder jetzt auf der Seite Sicherung eine anlegen.")],
  };
  return Object.hasOwn(table, kind) ? table[kind] : [t("The last transfer failed.", "Die letzte Übertragung ist gescheitert."), t("The page in Arasul names the reason to the administrator.", "Den Grund nennt die Seite in Arasul dem Administrator.")];
}

/**
 * Das Urteil. `stand` ist eine Kennung, `short` steht in der Statuszeile (leer: dort steht nichts),
 * `text` im Bericht, `findings` sind Befunde mit Stufe und nächstem Schritt.
 *
 * Ein Gerät in der Firma bekommt ohne Ziel keinen Befund: dort ist der Datenträger der Weg, und ob
 * einer fehlt, sagt eine Zeile. Auf einem gemieteten Server ist ein fehlendes Ziel einer.
 */
export function judgeOffsite({ facts, rented, declined = false, call, update }) {
  const state = facts.state;
  const result = (stand, short, text, findings = []) => ({ stand, short, text, findings, rented });
  const finding = (id, level, text, next) => ({ id, level, text: `${text} ${next}` });

  if (!state) {
    return result("unmeasured", rented ? t("unmeasured", "ungemessen") : "", facts.backend
      ? t("Arasul on the device did not say whether the backup leaves it.", "Arasul am Gerät hat nicht gesagt, ob die Sicherung es verlässt.")
      : t("The part of Arasul that knows about the backup does not run, or the login name may not ask Docker.", "Der Teil von Arasul, der die Sicherung kennt, läuft nicht, oder der Anmeldename darf Docker nicht fragen."));
  }

  const { disk, target } = state;
  const onDisk = disk.copied && (disk.attached || (disk.age !== null && disk.age <= DISK_HOURS));

  if (!target?.set) {
    if (disk.copied && (onDisk || !rented)) {
      const since = when(disk.at);
      return result("disk", t(`on a storage device, ${since}`, `auf einem Datenträger, ${since}`), t(`The last copy outside of the device lies on a storage device, from ${since}.`, `Die letzte Kopie außerhalb des Geräts liegt auf einem Datenträger, vom ${since}.`) + (disk.attached ? "" : t(" It is not attached right now.", " Er steckt gerade nicht.")));
    }
    if (!rented) {
      return result("none", "", t("No copy outside of the device. A USB drive on the device is enough for that, Arasul uses it by itself.", "Keine Kopie außerhalb des Geräts. Dafür genügt ein USB-Datenträger am Gerät, Arasul nutzt ihn von selbst."));
    }
    const lies = t("The backup lies on the same server as the original. If the server is lost, the backup is lost with it.", "Die Sicherung liegt auf demselben Server wie das Original. Ist der Server weg, ist die Sicherung mit weg.");
    const level = declined ? "hinweis" : "achtung";
    const no = declined ? t(" The company decided against a target.", " Die Firma hat sich gegen ein Ziel entschieden.") : "";
    return target
      ? result("missing", t("missing", "fehlt"), lies + no, [finding("missing", level, lies + no, t(`The way to a target outside: ${call}`, `Der Weg zu einem Ziel außerhalb: ${call}`))])
      : result("too_old", t("missing", "fehlt"), lies + no, [finding("too_old", level, lies + no, t(`Arasul sends it to a target outside from ${OFFSITE_SINCE} on. First update, the plan changes nothing yet: ${update}`, `Arasul schickt sie ab ${OFFSITE_SINCE} an ein Ziel außerhalb. Erst aktualisieren, der Plan ändert noch nichts: ${update}`))]);
  }

  const findings = [];
  const kind = { sftp: "SFTP", s3: "S3" }[target.kind] || "?";
  const arrived = target.last ? t(`last arrived ${when(target.last)}`, `zuletzt angekommen ${when(target.last)}`) : t("nothing arrived yet", "noch nichts angekommen");
  const count = Number.isInteger(target.count) ? t(`, ${target.count} backups there`, `, ${target.count} Sicherungen dort`) : "";
  let stand = "ok";
  let word = "";
  if (target.status === "wartet") {
    [stand, word] = ["waiting", t("waits for a decision", "wartet auf eine Entscheidung")];
    findings.push(finding("waiting", "achtung",
      t("At the target lie backups this server does not know, so it sends nothing.", "Am Ziel liegen Sicherungen, die dieser Server nicht kennt, darum schickt er nichts."),
      t("If this server replaces an earlier one: fetch the backups of the old server back first, .ara/knowledge/off-site-backup.md, \"Back onto an empty server\".", "Ersetzt dieser Server einen früheren: erst zurückholen, .ara/knowledge/off-site-backup.de.md, „Zurück auf einen leeren Server“.") +
        t(" If not, the administrator chooses \"Ohne Zurückholen weiter sichern\" on that page.", " Wenn nicht, wählt der Administrator auf der Seite „Ohne Zurückholen weiter sichern“.")));
  } else if (target.error && target.status !== "laeuft") {
    [stand, word] = ["failed", t("fails", "gestört")];
    const [what, next] = trouble(target.error.kind);
    findings.push(finding("failed", "achtung", t(`The transfer to the target outside has been failing since ${when(target.error.since)}, ${arrived}. ${what}`, `Die Übertragung an das Ziel außer Haus scheitert seit ${when(target.error.since)}, ${arrived}. ${what}`), next));
  } else if (target.stale) {
    [stand, word] = ["stale", t("out of date", "veraltet")];
    findings.push(finding("stale", "achtung", t(`For more than 48 hours no backup has arrived at the target outside, ${arrived}.`, `Seit mehr als 48 Stunden ist am Ziel außer Haus keine Sicherung angekommen, ${arrived}.`), state.last.stale
      ? t("The server itself does not back up at the moment. That comes first: .ara/knowledge/diagnostics.md.", "Der Server selbst sichert gerade nicht. Das kommt zuerst: .ara/knowledge/diagnostics.de.md.")
      : t("The administrator presses \"Jetzt übertragen\" on that page and reads what it says.", "Der Administrator drückt auf der Seite „Jetzt übertragen“ und liest, was sie sagt.")));
  } else if (!target.last) {
    [stand, word] = ["first", t("the first transfer is open", "die erste Übertragung steht aus")];
    findings.push(finding("first", "hinweis", t("The target outside is entered, but nothing has arrived there yet.", "Das Ziel außer Haus ist eingetragen, angekommen ist dort noch nichts."), target.status === "laeuft"
      ? t(`The first transfer is running, depending on the line it takes hours. Look again later: ${call}`, `Die erste Übertragung läuft, je nach Leitung dauert sie Stunden. Später noch einmal nachsehen: ${call}`)
      : t(`It starts by itself, the next time at night. Look again later: ${call}`, `Sie beginnt von selbst, spätestens in der Nacht. Später noch einmal nachsehen: ${call}`)));
  }
  if (!target.key) {
    findings.push(finding("key", "achtung",
      t("Nobody has confirmed that the recovery code is kept outside of the server. Without it nothing comes back from the target.", "Niemand hat bestätigt, dass der Wiederherstellungscode außerhalb des Servers liegt. Ohne ihn kommt vom Ziel nichts zurück."),
      t("The administrator opens \"Code anzeigen\" on that page, puts the code into the company's password manager or prints it, and confirms it there. It never goes into this chat.", "Der Administrator öffnet auf der Seite „Code anzeigen“, legt den Code in den Passwortmanager der Firma oder druckt ihn aus und bestätigt es dort. In diesen Chat kommt er nie.")));
  }
  if (target.cleanup) {
    findings.push(finding("cleanup", "hinweis", t("Older backups at the target could not be removed.", "Ältere Sicherungen am Ziel ließen sich nicht entfernen."), t("New ones still arrive. Whether the access may delete there, the provider says.", "Neue kommen weiter an. Ob der Zugang dort löschen darf, sagt der Anbieter.")));
  }
  return result(stand, [kind, word || arrived, ...(target.key ? [] : [t("code not confirmed as kept", "Code nicht als verwahrt bestätigt")])].join(", "), t(`Target outside over ${kind}, ${arrived}${count}.`, `Ziel außer Haus über ${kind}, ${arrived}${count}.`), findings);
}

/** Ob nichts mehr zu tun ist: am Ziel liegt eine Sicherung, und der Code ist verwahrt. */
export const settled = (judged) => judged.stand === "disk" || (judged.stand === "ok" && !judged.findings.some((f) => f.id === "key"));

/** Die letzte Sicherung am Gerät selbst, in einem Satz. `null`, wenn es nichts dazu sagte. */
export function lastBackup(facts) {
  const last = facts?.state?.last;
  if (!last) return null;
  if (!last.at) return t("none yet on the device", "am Gerät noch keine");
  return `${t("on the device", "am Gerät")} ${when(last.at)}${last.stale ? t(", out of date", ", veraltet") : ""}`;
}

/**
 * Nach der Einrichtung, in `/device`: wo die Sicherung liegt, und der Aufruf, der weiterführt. Nur bei
 * einem gemieteten Server, und nur, solange etwas fehlt. Ein Nein steht in der Akte und gilt.
 */
export function offsiteStep(judged, { declined = false, call }) {
  if (!judged.rented || settled(judged) || (declined && ["missing", "too_old"].includes(judged.stand))) return [];
  if (["missing", "too_old"].includes(judged.stand)) return [judged.findings[0].text];
  return [
    judged.stand === "unmeasured"
      ? t(`Whether the backup leaves this server could not be read. On a rented server it lies on the same disk until a target outside is entered: ${call}`, `Ob die Sicherung diesen Server verlässt, war nicht zu lesen. Auf einem gemieteten Server liegt sie auf derselben Platte, bis ein Ziel außerhalb eingetragen ist: ${call}`)
      : t(`The backup outside of the server is not finished yet: ${call}`, `Die Sicherung außerhalb des Servers ist noch nicht fertig: ${call}`),
  ];
}

/** Der Weg zum Ziel, für das Gespräch. Den Zugang gibt der Administrator in Arasul ein, sonst niemand. */
export function wayLines({ call }) {
  return [
    t("Ask through the interview tool: is there a storage of the company outside of this server already (SFTP or S3), does it get one, or is it not wanted now?", "Frag über das Interview-Werkzeug: Gibt es schon einen Speicher der Firma außerhalb dieses Servers (SFTP oder S3), holt sie sich einen, oder soll es jetzt keiner sein?"),
    "",
    t("1. The storage. Best at another provider than the server, then one blocked account does not take both. The company orders it itself, with its own contract, also the one for data processing. Look offers up now and name no price from memory.", "1. Der Speicher. Am besten bei einem anderen Anbieter als der Server, dann trifft ein gesperrtes Konto nicht beides. Die Firma bestellt ihn selbst, mit eigenem Vertrag, auch dem zur Auftragsverarbeitung. Sieh Angebote jetzt nach und nenn keinen Preis aus dem Gedächtnis."),
    t("2. What the administrator has ready. SFTP: server, port, user, password or an SSH key of its own, and the fingerprint the provider publishes. S3: address with https, bucket, region, access ID and secret key.", "2. Was der Administrator bereithält. SFTP: Server, Port, Benutzer, Passwort oder einen eigenen SSH-Schlüssel, und den Fingerabdruck, den der Anbieter nennt. S3: Adresse mit https, Bucket, Region, Zugangs-ID und geheimer Schlüssel."),
    t(`3. The administrator enters it in Arasul, in the browser: ${PAGE}, "Ziel einrichten". With SFTP the page shows a fingerprint: confirm only if it is the one the provider names.`, `3. Der Administrator trägt es in Arasul ein, im Browser: ${PAGE}, „Ziel einrichten“. Bei SFTP zeigt die Seite einen Fingerabdruck: nur bestätigen, wenn der Anbieter genau diesen nennt.`),
    t("4. On the same page \"Code anzeigen\": the recovery code goes into the company's password manager or printed into the cupboard, not onto this server and not to the target.", "4. Auf derselben Seite „Code anzeigen“: der Wiederherstellungscode kommt in den Passwortmanager der Firma oder ausgedruckt in den Schrank, nicht auf diesen Server und nicht ans Ziel."),
    t(`5. Then the same call again, it looks whether something arrived: ${call}`, `5. Danach derselbe Aufruf noch einmal, er sieht nach, ob etwas ankam: ${call}`),
    "",
    t("Access data and code never go into this chat, and you never ask for them. If somebody pastes them here all the same: have them changed at the provider, do not use them.", "Zugangsdaten und Code kommen nie in diesen Chat, und du fragst nie danach. Fügt sie jemand trotzdem hier ein: beim Anbieter ändern lassen, nicht benutzen."),
    t(`Not wanted: ${call} --decline`, `Nicht gewünscht: ${call} --decline`),
  ];
}
