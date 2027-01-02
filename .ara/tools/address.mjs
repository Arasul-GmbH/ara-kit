#!/usr/bin/env node
/**
 * The own address of a rented server: from the private network to https://arasul.your-company.com,
 * with a certificate every browser trusts. And the way back.
 *
 *   node .ara/tools/address.mjs --device vps                                where it stands, and the next step
 *   node .ara/tools/address.mjs --device vps --domain arasul.firma.de       check everything for this name, changes nothing
 *   node .ara/tools/address.mjs --device vps --domain arasul.firma.de --open        what would change, to be confirmed
 *   node .ara/tools/address.mjs --device vps --domain arasul.firma.de --open --yes  switch, get the certificate, check from outside
 *   node .ara/tools/address.mjs --device vps --back --yes                   back into the private network
 *   node .ara/tools/address.mjs --device vps --decline                      the company does not want it, the kit stops offering it
 *   node .ara/tools/address.mjs --customer mueller --device vps             a customer's server
 *
 *   --public-address <address>   the address on the internet, when the hoster only redirects one
 *   --close                      with --back: close even though no private network is there. Nobody
 *                                reaches Arasul in the browser then until one is set up
 *   --json                       the same as JSON, for the check
 *
 * **It opens nothing that is not ready.** The switch only runs when the device knows it, the name
 * points to this server, nobody has a start password any more and every administrator has a second
 * factor. What is missing it names, with the next step. Every line can be called again at any time.
 *
 * The DNS entry is created by the human at their own provider. The kit asks for no access to it.
 * The switch and the certificate are done by the device itself. Procedure: .ara/knowledge/own-address.md
 *
 * === deutsch ===
 *
 * Die eigene Adresse eines gemieteten Servers: vom privaten Netz zu https://arasul.eure-firma.de,
 * mit einem Zertifikat, dem jeder Browser vertraut. Und der Weg zurück.
 *
 *   node .ara/tools/address.mjs --device vps                                wo es steht, und der nächste Schritt
 *   node .ara/tools/address.mjs --device vps --domain arasul.firma.de       alles für diesen Namen prüfen, ändert nichts
 *   node .ara/tools/address.mjs --device vps --domain arasul.firma.de --open        was sich ändern würde, zum Bestätigen
 *   node .ara/tools/address.mjs --device vps --domain arasul.firma.de --open --yes  umschalten, Zertifikat holen, von außen prüfen
 *   node .ara/tools/address.mjs --device vps --back --yes                   zurück ins private Netz
 *   node .ara/tools/address.mjs --device vps --decline                      die Firma will es nicht, das Kit bietet es nicht mehr an
 *   node .ara/tools/address.mjs --customer mueller --device vps             der Server eines Kunden
 *
 *   --public-address <adresse>   die Adresse im Internet, wenn der Hoster sie nur umleitet
 *   --close                      mit --back: auch schließen, wenn kein privates Netz da ist. Dann
 *                                erreicht niemand Arasul im Browser, bis eines eingerichtet ist
 *   --json                       dasselbe als JSON, für die Prüfung
 *
 * **Es öffnet nichts, was nicht bereit ist.** Umgeschaltet wird erst, wenn das Gerät es kann, der Name
 * auf diesen Server zeigt, niemand mehr ein Startpasswort hat und jeder Administrator einen zweiten
 * Faktor. Was fehlt, nennt es, mit dem nächsten Schritt. Jede Zeile lässt sich jederzeit wiederholen.
 *
 * Den DNS-Eintrag setzt der Mensch beim eigenen Anbieter. Das Kit fragt nicht nach einem Zugang dazu.
 * Umschalten und Zertifikat macht das Gerät selbst. Verfahren: .ara/knowledge/own-address.de.md
 */

import { spawn } from "node:child_process";
import { appendFileSync } from "node:fs";
import { placeOf, reaches, usablePrivate } from "./lib/access.mjs";
import {
  certificateButSilent,
  certificateFailure,
  deviceCall,
  deviceProbe,
  domainName,
  firewallLine,
  fromOutside,
  judgeEntry,
  knocks,
  lastWords,
  lookUp,
  noticeLines,
  openFailure,
  outsideLine,
  peopleLines,
  publicAddresses,
  readProbe,
  wayBack,
} from "./lib/address.mjs";
import { stopInCloud } from "./lib/cloud.mjs";
import { t } from "./lib/i18n.mjs";
import { fail, helpOnly, now, parseArgs, readDevice, sshArgs, writeFrontmatter } from "./lib/kit.mjs";

helpOnly(import.meta.url);
const arg = parseArgs();
stopInCloud({ json: Boolean(arg.json) });
const text = (v) => (typeof v === "string" && v ? v : null);

if (!text(arg.device) && !text(arg.customer)) fail(t("Which server? --device <device>, for a customer --customer <customer> as well.", "Welcher Server? --device <gerät>, bei einem Kunden dazu --customer <kunde>."));
for (const name of ["domain", "public-address"]) {
  if (arg[name] === true) fail(t(`--${name} needs a value.`, `--${name} braucht einen Wert.`));
}
if (arg.open && arg.back) fail(t("--open and --back exclude each other.", "--open und --back schließen sich aus."));

let device;
let ssh;
try {
  device = readDevice(text(arg.customer), text(arg.device));
  ssh = sshArgs(device.fields, { batch: true });
} catch (error) {
  fail(error.message);
}
const { fields, file } = device;
const place = device.customer ? `${device.customer}/${device.device}` : device.device;
const who = `${device.customer ? ` --customer ${device.customer}` : ""} --device ${device.device}`;
const named = text(arg["public-address"]);
const call = `node .ara/tools/address.mjs${who}`;
const backCall = `${call} --back --yes`;
const deviceTool = `node .ara/tools/device.mjs${device.customer ? ` --customer ${device.customer}` : ""} --name ${device.device}`;

/** Wie lange auf den Neustart des Reverse Proxy gewartet wird. */
const WAIT_MS = Number(process.env.ARA_ADDRESS_WAIT_MS) || 90_000;
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const say = (...lines) => { if (!arg.json) console.log(lines.flat().join("\n")); };

// --- Am Gerät ------------------------------------------------------------------

function onDevice(command, input = null) {
  return new Promise((done) => {
    const child = spawn("ssh", [...ssh.args, command], { stdio: [input === null ? "ignore" : "pipe", "pipe", "pipe"] });
    let output = "";
    let trouble = "";
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (trouble += chunk));
    child.on("error", (error) => done({ status: 1, output, trouble: error.message }));
    child.on("close", (status) => done({ status, output, trouble }));
    if (input !== null) {
      child.stdin.on("error", () => {});
      child.stdin.end(input);
    }
  });
}

async function probe(name) {
  const run = await onDevice("sh -s", deviceProbe(name));
  const facts = readProbe(run.output);
  if (facts.done !== "yes") {
    fail(
      t(`No connection to ${ssh.label} (${place}), nothing was changed.`, `Keine Verbindung zu ${ssh.label} (${place}), geändert wurde nichts.`) +
        `${run.trouble.trim() ? `\n${run.trouble.trim().split("\n").slice(-2).join("\n")}` : ""}\n` +
        t(`Next: ${deviceTool} says what is wrong with the access.`, `Als Nächstes: ${deviceTool} sagt, was am Zugang fehlt.`)
    );
  }
  return facts;
}

/** Schreibt Felder in die Akte und einen Eintrag unter die Prüfungen. */
function record(changes, sentence) {
  writeFrontmatter(file, changes);
  Object.assign(fields, changes);
  if (sentence) appendFileSync(file, `\n### ${now()} · ${t("own address", "eigene Adresse")}\n${sentence}\n`);
}

/** Wiederholt eine Frage von außen, bis sie ein Ja gibt oder die Zeit um ist. */
async function patiently(ask, good) {
  const end = Date.now() + WAIT_MS;
  for (;;) {
    const answer = await ask();
    if (good(answer) || Date.now() >= end) return answer;
    await pause(Math.min(3000, WAIT_MS / 5));
  }
}

const privateOn = (facts) => placeOf(facts).network?.address || null;

// --- Ohne Gerät: das Nein ----------------------------------------------------------

if (arg.decline) {
  if (fields.access === "public") fail(t(`${place} is open on the internet. Back into the private network: ${backCall}`, `${place} ist im Internet offen. Zurück ins private Netz: ${backCall}`));
  record({ domain: "declined" }, t("The company does not want an own address. It stays with the private network.", "Die Firma will keine eigene Adresse. Es bleibt beim privaten Netz."));
  say(t(`Noted: ${place} stays in the private network, and the kit does not offer it again. If that changes: ${call}`, `Notiert: ${place} bleibt im privaten Netz, und das Kit bietet es nicht wieder an. Ändert sich das: ${call}`));
  process.exit(0);
}

// --- Der Name -----------------------------------------------------------------------

const noted = fields.domain && fields.domain !== "declined" ? String(fields.domain) : null;
let wanted = null;
if (text(arg.domain)) {
  const checked = domainName(arg.domain);
  if (!checked.ok) fail(checked.reason);
  wanted = checked.name;
}

const facts = await probe(wanted || noted);
// Ohne Docker liefe die Umstellung am Gerät halb: dann lieber gar nicht.
if (!facts.dir || facts.rights === "no") {
  fail(
    facts.rights === "no"
      ? t(`${ssh.label} may not use Docker, so Arasul cannot be found. The user who runs Arasul belongs into the file as ssh_user.`, `${ssh.label} darf Docker nicht benutzen, darum ist Arasul nicht zu finden. Der Benutzer, unter dem Arasul läuft, gehört als ssh_user in die Akte.`)
      : t(`No Arasul was found on ${place}. First: ${deviceTool}`, `Auf ${place} ist kein Arasul zu finden. Erst: ${deviceTool}`)
  );
}

// --- Zurück --------------------------------------------------------------------------

if (arg.back) {
  const way = wayBack(facts, { network: privateOn(facts), kept: fields.private_address });
  if (facts.access === "firmennetz" || !facts.access) fail(t(`${place} is not open through this way, there is nothing to take back.`, `${place} ist nicht auf diesem Weg offen, es gibt nichts zurückzunehmen.`));
  if (!way.address && !arg.close) {
    fail(
      t(
        `${place} has no private network any more. Back now would mean: nobody reaches Arasul in the browser. First set the network up: ${deviceTool} --install private-network, then ${backCall}. If it has to be closed at once all the same: ${backCall} --close`,
        `${place} hat kein privates Netz mehr. Jetzt zurück hieße: niemand erreicht Arasul im Browser. Erst das Netz einrichten: ${deviceTool} --install private-network, dann ${backCall}. Soll er trotzdem sofort zu: ${backCall} --close`
      )
    );
  }
  if (!arg.yes) {
    say(
      t(`Back into the private network: ${place}`, `Zurück ins private Netz: ${place}`),
      t(`- Arasul then only answers at https://${way.address || "127.0.0.1"}/, for computers in the private network.`, `- Arasul antwortet dann nur noch unter https://${way.address || "127.0.0.1"}/, für Rechner im privaten Netz.`),
      ...(facts.domain ? [t(`- https://${facts.domain}/ is off. Whoever works without the private network gets no further.`, `- https://${facts.domain}/ ist aus. Wer ohne das private Netz arbeitet, kommt nicht weiter.`)] : []),
      t("- Accounts, apps and data stay. Second factors stay on.", "- Konten, Apps und Daten bleiben. Zweite Faktoren bleiben an."),
      t(`Nothing has been changed. Have it confirmed, then: ${backCall}${arg.close ? " --close" : ""}`, `Geändert ist nichts. Lass es bestätigen, dann: ${backCall}${arg.close ? " --close" : ""}`)
    );
    process.exit(0);
  }
  const run = await onDevice(deviceCall(facts.dir, "back", way.name));
  const after = await probe(null);
  if (after.access !== "privat") {
    fail([t("The server did not go back, it is still open.", "Der Server ging nicht zurück, er ist noch offen."), ...lastWords(run.output), t("Next: the same command again. If it fails again, /maintain.", "Als Nächstes: derselbe Befehl noch einmal. Scheitert er wieder, /maintain.")].join("\n"));
  }
  const address = usablePrivate(after.bind_address) ? after.bind_address : null;
  const was = facts.domain || noted;
  record(
    { access: "private", domain: "", tls: "selfsigned", api_base: address ? `https://${address}` : "" },
    t(`Back in the private network${address ? `, https://${address}` : ""}.${was ? ` ${was} is off.` : ""}`, `Zurück im privaten Netz${address ? `, https://${address}` : ""}.${was ? ` ${was} ist aus.` : ""}`)
  );
  // Der Befehl kann nach dem Umschreiben noch gescheitert sein: dann hört der alte Dienst weiter.
  const outside = publicAddresses(after, { address: fields.address, named });
  const open = outside.v4 || outside.v6 ? await patiently(() => knocks(outside.v4 || outside.v6), (answer) => !answer) : null;
  if (run.status !== 0 || open) {
    fail([t("The server is set to private, but something still answers from outside.", "Der Server steht auf privat, aber von außen antwortet noch etwas."), ...lastWords(run.output), t(`Next: ${backCall} once more. If it stays, /maintain.`, `Als Nächstes: ${backCall} noch einmal. Bleibt es dabei, /maintain.`)].join("\n"));
  }
  const here = address ? await patiently(() => reaches(address, 443), Boolean) : false;
  say(
    address ? t(`${place} is back in the private network: https://${address}/`, `${place} ist zurück im privaten Netz: https://${address}/`) : t(`${place} is closed. Nobody reaches Arasul in the browser until a private network is there: ${deviceTool} --install private-network`, `${place} ist zu. Niemand erreicht Arasul im Browser, bis ein privates Netz da ist: ${deviceTool} --install private-network`),
    open === null ? t("Whether it is closed from outside could not be checked here.", "Ob er von außen zu ist, ließ sich hier nicht prüfen.") : t("Checked from outside: nothing answers there any more.", "Von außen geprüft: dort antwortet nichts mehr."),
    ...(address && !here ? [t("This computer does not reach the private address, so it is not in the private network. That is no fault of the server.", "Dieser Rechner erreicht die private Adresse nicht, er ist also nicht im privaten Netz. Am Server liegt das nicht.")] : []),
    ...(address ? [t("The browser warns about the certificate there again, the device issued it itself.", "Der Browser warnt dort wieder vor dem Zertifikat, das Gerät hat es selbst ausgestellt.")] : []),
    ...(was ? [t(`The DNS entry for ${was} can go now. Whoever manages the domain deletes it, unless the address is to come back.`, `Der DNS-Eintrag für ${was} kann jetzt weg. Wer die Domain verwaltet, löscht ihn, außer die Adresse soll wiederkommen.`)] : [])
  );
  process.exit(0);
}

// --- Der Stand ohne Namen --------------------------------------------------------------

const isPublic = facts.access === "oeffentlich";
const name = wanted || facts.domain || null;
const server = publicAddresses(facts, { address: fields.address, named });
const suffix = named ? ` --public-address ${named}` : "";
const rented = placeOf(facts).rented || ["privat", "oeffentlich"].includes(facts.access);

/** Was im Weg steht, der Reihe nach. Der erste Punkt ist der nächste Schritt. */
const checks = [];
const check = (id, title, ok, lines = []) => checks.push({ id, title, ok, lines });

if (!rented) {
  fail(
    t(
      `${place} does not stand on the internet, as far as the check sees. An own address with a public certificate is for a rented server. For access to a device in the company from outside: .ara/knowledge/remote-access.md`,
      `${place} steht nicht im Internet, soweit die Prüfung sieht. Eine eigene Adresse mit öffentlichem Zertifikat ist für einen gemieteten Server. Für den Zugriff von außen auf ein Gerät in der Firma: .ara/knowledge/remote-access.de.md`
    )
  );
}

check("version", t("Arasul knows own addresses", "Arasul kann eigene Adressen"), facts.knows === "yes", [
  t("The version of Arasul on this server is too old for it, it needs 0.15.0 or newer. First update, the plan changes nothing yet: ", "Die Fassung von Arasul auf diesem Server ist dafür zu alt, es braucht 0.15.0 oder neuer. Erst aktualisieren, der Plan ändert noch nichts: ") +
    `node .ara/tools/upgrade.mjs${who}`,
]);
if (facts.https_port && facts.https_port !== "443") {
  check("port", t("Arasul listens on port 443", "Arasul hört auf Port 443"), false, [
    t(`Arasul listens on port ${facts.https_port}, the issuer of the certificate always asks on 443. Whoever set that decides whether it can go back (HTTPS_PORT in the settings file of Arasul).`, `Arasul hört auf Port ${facts.https_port}, der Aussteller des Zertifikats fragt immer auf 443. Wer das so gesetzt hat, entscheidet, ob es zurück kann (HTTPS_PORT in der Einstellungsdatei von Arasul).`),
  ]);
}
let found = null;
if (name) {
  found = await lookUp(name);
  const entry = judgeEntry(name, found, server, { docker: facts.docker_server, acme: facts.acme });
  check("dns", t("The name points to this server", "Der Name zeigt auf diesen Server"), entry.ok, entry.lines);
  if (entry.ok && !facts.sees.length) {
    checks.at(-1).ok = false;
    checks.at(-1).lines = [t("The entry is right, but this server itself does not see it yet. Wait half an hour, then the same command again.", "Der Eintrag stimmt, aber dieser Server selbst sieht ihn noch nicht. Eine halbe Stunde warten, dann derselbe Befehl noch einmal.")];
  }
}
if (facts.knows === "yes") {
  const people = peopleLines(facts);
  const title = people?.length && isPublic
    ? t("Somebody still has something to do; until then Arasul lets them no further after the login", "Jemand hat noch etwas zu tun; bis dahin lässt Arasul diese Person nach der Anmeldung nicht weiter")
    : t("Every administrator has a second factor, nobody a start password", "Jeder Administrator hat einen zweiten Faktor, niemand ein Startpasswort");
  if (people === null) {
    check("people", title, false, [t("The database of the server does not answer, so it is open who has a second factor. Nothing gets opened. /maintain looks for the cause.", "Die Datenbank des Servers antwortet nicht, darum ist offen, wer einen zweiten Faktor hat. Geöffnet wird nichts. /maintain sucht die Ursache.")]);
  } else {
    // Ist er schon öffentlich, hält das Gerät die Betroffenen selbst an. Dann ist es ein Hinweis, kein Halt.
    check("people", title, !people.length || isPublic, people);
  }
}
const outside = isPublic && facts.domain && (!wanted || wanted === facts.domain) && (server.v4 || server.v6) ? await fromOutside(facts.domain, server.v4 || server.v6) : null;
const missing = checks.filter((c) => !c.ok);

const openCall = `${call} --domain ${name || "<name>"}${suffix} --open`;
const stand = isPublic
  ? facts.domain ? t(`open on the internet, https://${facts.domain}/`, `im Internet offen, https://${facts.domain}/`) : t("open on the internet, without an own address and with the device's own certificate", "im Internet offen, ohne eigene Adresse und mit dem Zertifikat des Geräts")
  : facts.access === "privat" ? t(`only in the private network${usablePrivate(facts.bind_address) ? `, https://${facts.bind_address}/` : ", and none is connected"}`, `nur im privaten Netz${usablePrivate(facts.bind_address) ? `, https://${facts.bind_address}/` : ", und es ist keines verbunden"}`)
  : t("on all addresses, and this server stands on the internet", "auf allen Adressen, und dieser Server steht im Internet");

if (arg.json && !arg.open) {
  console.log(JSON.stringify({ device: place, access: facts.access || null, domain: facts.domain || null, name, entry: found, server, checks, outside, ready: Boolean(name) && !missing.length }, null, 2));
  process.exit(0);
}

say(t(`# Own address: ${place}`, `# Eigene Adresse: ${place}`), "", t(`- Today: ${stand}`, `- Heute: ${stand}`));
for (const c of checks) say(`- ${!c.ok ? t("OPEN", "OFFEN") : c.id === "people" && c.lines.length ? t("note", "Hinweis") : t("done", "erledigt")}: ${c.title}`, ...c.lines.filter(() => !c.ok || c.id === "dns" || c.id === "people").map((line) => `  ${line}`));
if (outside) say(`- ${outsideLine(outside, facts.domain)}`);
say("");

if (!name) {
  say(
    missing.length
      ? t("That comes first. The name can be settled meanwhile.", "Das kommt zuerst. Der Name lässt sich inzwischen klären.")
      : t("Next: settle the name.", "Als Nächstes: den Namen klären."),
    t("Ask through the interview tool under which name Arasul should be reachable, a name of its own under the company's domain, for example arasul.your-company.com. Staying in the private network is the recommended answer for the beginning.", "Frag über das Interview-Werkzeug, unter welchem Namen Arasul erreichbar sein soll, ein eigener Name unter der Domain der Firma, etwa arasul.eure-firma.de. Im privaten Netz bleiben ist für den Anfang die empfohlene Antwort."),
    t(`With a name: ${call} --domain <name>${suffix}. It only checks. Without: ${call} --decline`, `Mit Namen: ${call} --domain <name>${suffix}. Das prüft nur. Ohne: ${call} --decline`)
  );
  process.exit(0);
}

const finished = isPublic && facts.domain === name && outside?.ok;
if (finished && !arg.open) {
  say(t(`Nothing is open. The way back into the private network: ${backCall}`, `Es ist nichts offen. Der Weg zurück ins private Netz: ${backCall}`));
  if (fields.domain !== name || fields.access !== "public") settle(name);
  process.exit(0);
}

if (missing.length) {
  say(
    t(`Not ready yet, and nothing was changed. The open points above, from the top. Then: ${call} --domain ${name}${suffix}`, `Noch nicht bereit, und geändert wurde nichts. Die offenen Punkte oben, von oben nach unten. Danach: ${call} --domain ${name}${suffix}`),
    ...(isPublic ? [t(`Until then the server stays open as it is. Back into the private network: ${backCall}`, `Bis dahin bleibt der Server offen, wie er ist. Zurück ins private Netz: ${backCall}`)] : [])
  );
  process.exit(arg.open ? 1 : 0);
}

if (!arg.open || !arg.yes) {
  say(
    ...noticeLines(name, { docker: facts.docker_server, back: backCall }),
    "",
    t(`Everything is ready, and nothing has been changed. Read this out and ask through the interview tool: switch now, or stay in the private network (recommended for the beginning). Ask in the same round whether every administrator keeps the recovery codes somewhere else than on the phone. After the yes: ${openCall} --yes`, `Alles ist bereit, und geändert ist nichts. Lies das vor und frag über das Interview-Werkzeug: jetzt umschalten, oder im privaten Netz bleiben (für den Anfang empfohlen). Frag in derselben Runde, ob jeder Administrator die Wiederherstellungscodes woanders hat als auf dem Telefon. Nach dem Ja: ${openCall} --yes`)
  );
  process.exit(0);
}

// --- Umschalten ---------------------------------------------------------------------------

/** Die Akte am Ziel: ab jetzt spricht das Kit Arasul unter dem Namen an, mit voller Prüfung. */
function settle(domain) {
  record(
    { access: "public", domain, api_base: `https://${domain}`, tls: "" },
    t(`Arasul answers at https://${domain}/, checked from outside with a valid certificate. Way back: ${backCall}`, `Arasul antwortet unter https://${domain}/, von außen mit gültigem Zertifikat geprüft. Rückweg: ${backCall}`)
  );
}

const target = server.v4 || server.v6;
const stays = () => t(`The server is open on the internet now, still without a valid certificate, so the browser warns. The private network works as before. Nobody is locked out. If it is not to stay open until this is solved: ${backCall}`, `Der Server ist jetzt im Internet offen, noch ohne gültiges Zertifikat, darum warnt der Browser. Das private Netz geht wie vorher. Ausgesperrt ist niemand. Soll er nicht offen bleiben, bis das gelöst ist: ${backCall}`);

if (!isPublic) {
  say(t("1. Switching the access. Arasul is away for about a minute.", "1. Der Zugang wird umgeschaltet. Arasul ist etwa eine Minute weg."));
  const run = await onDevice(deviceCall(facts.dir, "open", name));
  const after = await probe(name);
  if (after.access === "oeffentlich") {
    record({ access: "public", private_address: usablePrivate(facts.bind_address) ? facts.bind_address : "" }, t(`Access switched to public for ${name}.`, `Zugang für ${name} auf öffentlich umgeschaltet.`));
    Object.assign(facts, after);
  }
  if (run.status !== 0 || after.access !== "oeffentlich") {
    fail(
      [
        after.access === "oeffentlich" ? stays() : t("The server did not switch. It stays in the private network, as it was.", "Der Server hat nicht umgeschaltet. Er bleibt im privaten Netz, wie er war."),
        t("It says:", "Er sagt:"),
        ...lastWords(run.output || run.trouble),
        openFailure(run.output),
      ].join("\n")
    );
  }
}
// Über IPv6 zu, aber im DNS eingetragen: der Aussteller nähme diesen Weg und scheiterte.
if (facts.bind_address === "0.0.0.0" && found.aaaa.length) {
  fail([t(`Arasul opened only IPv4 on this server. Remove the AAAA entry for ${name}, then the same command again.`, `Arasul hat auf diesem Server nur IPv4 geöffnet. Den AAAA-Eintrag für ${name} entfernen, dann derselbe Befehl noch einmal.`), stays()].join("\n"));
}

say(t("2. Looking from outside whether the server answers.", "2. Von außen nachsehen, ob der Server antwortet."));
if (!(await patiently(() => knocks(target), Boolean))) {
  fail([firewallLine(t(`${target} does not answer on port 443. The certificate was not requested yet, so no attempt is used up.`, `${target} antwortet auf Port 443 nicht. Das Zertifikat ist noch nicht angefragt, es ist also kein Versuch verbraucht.`)), stays()].join("\n"));
}

say(t("3. The server gets the certificate. That takes up to six minutes.", "3. Der Server holt das Zertifikat. Das dauert bis zu sechs Minuten."));
const run = await onDevice(deviceCall(facts.dir, "domain", name));
if (run.status !== 0 && certificateButSilent(run.output)) {
  record({ domain: name }, t(`The certificate for ${name} is there, but Arasul does not answer under the name yet.`, `Das Zertifikat für ${name} ist da, aber Arasul antwortet unter dem Namen noch nicht.`));
  fail(
    [
      t(`The certificate for ${name} is there, but Arasul does not answer under this name yet.`, `Das Zertifikat für ${name} ist da, aber Arasul antwortet unter diesem Namen noch nicht.`),
      t(`Mostly Arasul is still starting. Wait two minutes, then the same command again: ${openCall} --yes. It uses up no attempt at the issuer. If it stays like that, /maintain looks for the cause.`, `Meist startet Arasul noch. Zwei Minuten warten, dann derselbe Befehl noch einmal: ${openCall} --yes. Er verbraucht keinen Versuch beim Aussteller. Bleibt es dabei, sucht /maintain die Ursache.`),
      t("The server says:", "Der Server sagt:"),
      ...lastWords(run.output),
      t(`The server is open on the internet, and the name stays set. The private network works as before. Back into the private network: ${backCall}`, `Der Server ist im Internet offen, und der Name bleibt gesetzt. Das private Netz geht wie vorher. Zurück ins private Netz: ${backCall}`),
    ].join("\n")
  );
}
if (run.status !== 0) {
  const why = certificateFailure(run.output);
  record({}, t(`No certificate for ${name}: ${why.id}.`, `Kein Zertifikat für ${name}: ${why.id}.`));
  fail([t(`No certificate came for ${name}.`, `Für ${name} kam kein Zertifikat.`), why.text, t("The server says:", "Der Server sagt:"), ...lastWords(run.output || run.trouble), stays()].join("\n"));
}

say(t("4. Checking the address from outside.", "4. Die Adresse von außen prüfen."));
const seen = await patiently(() => fromOutside(name, target), (answer) => answer.ok);
if (!seen.ok) {
  record({ domain: name }, t(`Certificate there, the check from outside failed: ${seen.status || seen.code}.`, `Zertifikat da, die Prüfung von außen scheiterte: ${seen.status || seen.code}.`));
  fail([t("The server has the certificate, but the check from outside does not succeed.", "Der Server hat das Zertifikat, aber die Prüfung von außen gelingt nicht."), outsideLine(seen, name), t(`Back into the private network: ${backCall}`, `Zurück ins private Netz: ${backCall}`)].join("\n"));
}
settle(name);
say(
  "",
  outsideLine(seen, name),
  t("Now the human checks it with a phone, in the mobile network and without the private network: open the page, log in with password and code.", "Jetzt prüft es der Mensch mit einem Handy, im Mobilfunk und ohne das private Netz: Seite öffnen, mit Passwort und Code anmelden."),
  t("Leave the private network running: it is the way in if something is wrong with the name.", "Das private Netz weiterlaufen lassen: es ist der Weg hinein, wenn mit dem Namen etwas nicht stimmt."),
  t(`The way back: ${backCall}`, `Der Weg zurück: ${backCall}`)
);
if (arg.json) console.log(JSON.stringify({ device: place, access: "oeffentlich", domain: name, outside: seen }, null, 2));
