#!/usr/bin/env node
/**
 * The proof on a fresh server: from an empty Ubuntu to the login in Arasul and an app that is live,
 * with the kit alone (K53).
 *
 *   node .github/scripts/fresh-server.mjs --part <way|counter> --place <firma|miete> --archive <file> --version <v> --out <folder>
 *
 *   --part way      the whole way, without a wrong turn
 *   --part counter  the wrong turns up to the installation, which never starts: a wrong code, an ended
 *                   subscription, sudo with a password, a code withdrawn in between
 *
 * It stands where Ara and the human stand. It takes a fresh clone of the kit, calls its tools in the
 * order the procedures name, and answers every question. Everything else it has to take from what
 * the kit prints: the next call, the address, the account. What it has to know on its own counts as a
 * fault. The record `protocol.md` shows every step, every question and every answer.
 *
 * The server is a VM (fresh-server-vm.sh), the portal a stand-in with the real archive
 * (portal-stand-in.mjs). No real installation code, no account, nothing that costs money.
 *
 * === deutsch ===
 *
 * Die Probe auf einem frischen Server: vom leeren Ubuntu bis zur Anmeldung in Arasul und einer App,
 * die live ist, allein mit dem Kit. Das Skript steht dort, wo sonst Ara und der Mensch stehen: es
 * ruft die Werkzeuge in der Reihenfolge der Verfahren und beantwortet jede Frage. Alles andere muss
 * es dem entnehmen, was das Kit ausgibt: den nächsten Aufruf, die Adresse, das Konto. Was es von
 * sich aus wissen müsste, zählt als Fehler. Das Protokoll steht in `protocol.md`.
 */

import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { startPortal } from "./portal-stand-in.mjs";

const arg = Object.fromEntries(process.argv.slice(2).join(" ").split(/\s*--/).filter(Boolean).map((part) => part.trim().split(/\s+/)));
const rented = arg.place === "miete";
const counter = arg.part === "counter";
const host = rented ? "203.0.113.10" : "192.168.77.10";
const user = rented ? "root" : "arasul";
const PRIVATE = "10.99.0.1";
const source = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const out = resolve(arg.out);
const kit = join(out, "..", "kit");
mkdirSync(out, { recursive: true });

// --- Das Protokoll ---------------------------------------------------------------

const PROTOCOL = join(out, "protocol.md");
const faults = [];
const secrets = new Set();
const seconds = (since) => Math.round((Date.now() - since) / 1000);
const plain = (text) => text.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "").replace(/\r/g, "");
const hide = (text) => [...secrets].reduce((sum, value) => sum.split(value).join("<geheim>"), text);
const write = (text) => appendFileSync(PROTOCOL, hide(text) + "\n");
const say = (text) => console.log(hide(text));
writeFileSync(PROTOCOL, `# Frischer Server, ${rented ? "gemietet, nur root" : "in der Firma"}: Arasul ${arg.version} allein über das Kit${counter ? ", Gegenproben" : ""}\n`);

let number = 0;
function chapter(title) {
  write(`\n## ${title}\n`);
  say(`\n===== ${title}`);
}
function check(what, ok, detail = "") {
  const line = `${ok ? "grün" : "ROT "}  ${what}${detail ? `  (${detail})` : ""}`;
  say(line);
  write(`- ${line}`);
  if (!ok) faults.push(what);
  return ok;
}
function human(what, why) {
  write(`- **Mensch:** ${what}${why ? ` (${why})` : ""}`);
  say(`Mensch: ${what}`);
}

function run(command, args, { cwd = kit, input = null, env = {} } = {}) {
  return new Promise((done) => {
    const child = spawn(command, args, { cwd, env: { ...process.env, ...env } });
    let text = "";
    const take = (chunk) => {
      text += chunk;
      process.stdout.write(hide(plain(String(chunk))));
    };
    child.stdout.on("data", take);
    child.stderr.on("data", take);
    child.stdin.on("error", () => {});
    child.stdin.end(input ?? "");
    child.on("close", (status) => done({ status, text: plain(text) }));
  });
}

/** Alles, was das Kit bisher ausgegeben hat. Darin muss der nächste Aufruf stehen. */
let heard = "";
/** Woran man im Text des Kits eine Frage an den Menschen erkennt. */
const QUESTION = /interview-werkzeug|interview tool/i;

/**
 * Ein Aufruf des Kits. `answers` sind die Antworten auf die Fragen, die dieser Aufruf hinlegt: jede
 * Zeile, die eine Frage ist, muss auf eine passen. `named: false` sagt, dass der Aufruf aus dem
 * Verfahren kommt und nicht aus einer Ausgabe davor.
 */
async function ara(title, call, { fails = false, input = null, answers = [], named = true, env = {} } = {}) {
  number += 1;
  const shown = `node .ara/tools/${call.map((part) => (/[\s"]/.test(part) ? JSON.stringify(part) : part)).join(" ")}`;
  say(`\n--- ${number}. ${title}\n$ ${shown}`);
  write(`\n### ${number}. ${title}\n\n\`${shown}\`\n`);
  if (named) {
    // Nur Werkzeug und Schalter: Werte wie Namen und Texte setzt der Mensch ein.
    const needed = [call[0], ...call.filter((part) => part.startsWith("--"))];
    // „derselbe Aufruf mit --free“ nennt einen Schalter zu einem Aufruf, der schon dasteht.
    const same = needed.filter((word) => word.startsWith("--") && heard.includes(`derselbe Aufruf mit ${word}`));
    const line = heard.split(/\n|(?=node \.ara\/tools\/)/).some((part) => needed.every((word) => part.includes(word) || same.includes(word)));
    check("das Kit hat diesen Aufruf vorher selbst genannt", line);
  }
  const since = Date.now();
  const result = await run("node", [join(".ara", "tools", call[0]), ...call.slice(1)], { input, env });
  heard += `\n${result.text}`;
  write(`Rückgabe ${result.status}, ${seconds(since)} s.\n\n<details><summary>Ausgabe</summary>\n\n\`\`\`\n${result.text.trim().replaceAll("```", "'''")}\n\`\`\`\n\n</details>\n`);
  check(fails ? "hält an" : "läuft durch", fails ? result.status !== 0 : result.status === 0, `Rückgabe ${result.status}`);
  check("kein Absturz in der Ausgabe", !/\n\s+at .+:\d+:\d+\)?|UnhandledPromise|TypeError|ReferenceError/.test(result.text));
  for (const secret of secrets) if (result.text.includes(secret)) check("kein Geheimnis in der Ausgabe", false);
  const open = result.text.split("\n").filter((text) => QUESTION.test(text));
  for (const { asks, question, answer } of answers) {
    const hit = open.some((text) => asks.test(text)) || asks.test(result.text);
    write(`- **Frage:** ${question}\n  **Antwort:** ${answer}`);
    say(`Frage: ${question} -> ${answer}`);
    check("diese Frage steht in der Ausgabe", hit, question);
  }
  for (const text of open.filter((line) => !answers.some(({ asks }) => asks.test(line)))) check("jede Frage ist beantwortet", false, text.trim().slice(0, 200));
  return result;
}
function stop(reason) {
  check(reason, false);
  finish();
}
function finish() {
  write(`\n## Ergebnis\n\n${faults.length ? `ROT, ${faults.length} Prüfung(en):\n\n${faults.map((fault) => `- ${fault}`).join("\n")}` : "GRÜN"}\n`);
  say(`\n${faults.length ? `ROT, ${faults.length}:\n${faults.join("\n")}` : "GRÜN"}`);
  process.exit(faults.length ? 1 : 0);
}

// --- Der Server, von außen angesehen -----------------------------------------------

let login = { user, port: "22" };
const SSH = ["-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=no", "-o", "UserKnownHostsFile=/dev/null", "-o", "LogLevel=ERROR", "-o", "ConnectTimeout=8"];
const onServer = (command, { as = login, input = "" } = {}) => spawnSync("ssh", [...SSH, "-p", as.port, `${as.user}@${host}`, command], { encoding: "utf8", input });
/** Was eine Installation hinterließe: Dateien, Container, Images, Volumes, offene Ports. */
const footprint = () =>
  // Was das System selbst anlegt (ein Zwischenspeicher, der Merker des ersten sudo), gehört nicht dazu.
  onServer("ls -A ~ | grep -vxE '\\.cache|\\.sudo_as_admin_successful'; ls -A /home /opt /srv; (docker ps -aq; docker images -q; docker volume ls -q) 2>/dev/null; ss -Hltn | awk '{print $4}' | sort").stdout;
const stored = (name) => (readFileSync(join(kit, ".env"), "utf8").match(new RegExp(`^${name}=(.*)$`, "m")) || [])[1]?.replace(/^["']|["']$/g, "");
const frontmatter = (name) => (readFileSync(join(kit, "devices", "server", "device.md"), "utf8").match(new RegExp(`^${name}:[ \\t]*(.*)$`, "m")) || [])[1]?.replace(/^["']|["']$/g, "").trim() || "";

// --- Los -------------------------------------------------------------------------

const code = () => `ara_${randomBytes(16).toString("hex")}`;
const good = code();
const ended = code();
const unknown = code();
for (const value of [good, ended, unknown]) secrets.add(value);
const codes = new Map([[good, "active"], [ended, "ended"]]);
const portal = await startPortal({ archive: resolve(arg.archive), version: `v${arg.version}`, codes });
const handIn = (value) => writeFileSync(join(kit, "business", ".installation-code"), value);

chapter("Ein frischer Klon des Kits");
spawnSync("git", ["clone", "-q", source, kit], { stdio: "inherit" });
write(`- Kit ${readFileSync(join(kit, ".ara", "VERSION"), "utf8").trim()}, Stand ${spawnSync("git", ["-C", kit, "rev-parse", "--short", "HEAD"], { encoding: "utf8" }).stdout.trim()}`);
const profile = JSON.parse(readFileSync(join(kit, ".ara", "templates", "init-answers-company.de.json"), "utf8"));
writeFileSync(join(out, "..", "answers.json"), JSON.stringify(profile));
human("füllt die Antwortdatei aus, mit den Werten des Beispiels", "der zweite Weg durch /init, ohne Interview");
await ara("Das Kit einrichten", ["init.mjs", "--answers", join(out, "..", "answers.json")], { named: false });
// Nur für die Probe: das Portal ist die Gegenstelle und nicht www.arasul.de.
await ara("Nur für die Probe: das Portal umlenken", ["secrets.mjs", "--set", "ARASUL_BASIS"], { named: false, input: portal.base });

chapter("Worauf Arasul laufen soll");
await ara("Die Frage nach dem Server", ["device.mjs", "--where"], {
  named: false,
  answers: [{ asks: /Interview-Werkzeug, als eine Frage/, question: "Worauf soll Arasul laufen?", answer: rented ? "Einen mieten" : "Ein Server ist da" }],
});
await ara("Was aus der Antwort folgt", ["device.mjs", "--where", rented ? "rent" : "have"]);
human(`nennt Adresse und Anmeldenamen: ${user}@${host}`, "der SSH-Schlüssel liegt dort seit der Einrichtung des Servers");
const before = footprint();
await ara("Den Server prüfen", ["device.mjs", "--host", host, "--user", user, "--name", "server"], {
  answers: [
    { asks: /Stell die Frage unter „Arasul kaufen“/, question: "Arasul auf diesem Gerät?", answer: "ja" },
    { asks: /Interview-Werkzeug, als eine Frage/, question: "Arasul braucht ein Abo. Welche Stufe passt?", answer: "die drei Gratismonate" },
  ],
});
check("Urteil: passt", frontmatter("verdict") === "fits", frontmatter("verdict"));
const after = footprint();
check("die Prüfung hat am Server nichts verändert", after === before, after === before ? "" : `vorher ${before.replace(/\s+/g, " ")} nachher ${after.replace(/\s+/g, " ")}`);

chapter("Der Installationscode");
await ara("Der Link zu den Gratismonaten", ["device.mjs", "--licence", "--stage", "start", "--free"], {
  answers: [{ asks: /ob du ihn im Browser öffnen sollst/, question: "Soll ich den Link im Browser öffnen?", answer: "nein, in dieser Probe wird nichts bestellt" }],
});
let said;
if (counter) {
human("fügt einen abgeschnittenen Code ein", "Gegenprobe");
handIn(good.slice(0, 20));
said = await ara("Gegenprobe: abgeschnittener Code", ["device.mjs", "--licence", "--store", "--free"], { fails: true });
check("sagt, was nicht stimmt und was hilft", /32 Zeichen, hier sind es 16/.test(said.text) && /Als Nächstes/.test(said.text));
human("fügt einen Code ein, den es nicht gibt", "Gegenprobe");
handIn(unknown);
said = await ara("Gegenprobe: falscher Code", ["device.mjs", "--licence", "--store", "--free"], { fails: true });
check("sagt, was nicht stimmt, was hilft und dass nichts hinterlegt ist", /nimmt diesen Installationscode nicht an/.test(said.text) && /Als Nächstes/.test(said.text) && /Hinterlegt wurde nichts/.test(said.text));
check("der Zettel mit dem Code ist weg", !existsSync(join(kit, "business", ".installation-code")));
// Antwortet das echte Portal auf denselben falschen Code genauso? Ein Abruf je Lauf, nur lesend.
try {
  const real = await fetch(`https://www.arasul.de/api/download?token=${unknown}&pruefen=1`, { signal: AbortSignal.timeout(20_000) });
  const theirs = `${real.status} ${(await real.json()).fehler}`;
  const mine = await fetch(`${portal.base}/api/download?token=${unknown}&pruefen=1`);
  const ours = `${mine.status} ${(await mine.json()).fehler}`;
  check("die Gegenstelle lehnt ab wie das echte Portal", theirs === ours, `echt ${theirs}, hier ${ours}`);
} catch (error) {
  write(`- nicht gemessen: das echte Portal antwortete nicht lesbar (${error.message})`);
}
human("fügt den Code abgelaufener Gratismonate ein", "Gegenprobe");
handIn(ended);
said = await ara("Gegenprobe: abgelaufene Gratismonate", ["device.mjs", "--licence", "--store", "--free"], { fails: true });
check("nennt das Ende und den Weg, und nichts zum Erneuern", /Gratismonate .* sind zu Ende/.test(said.text) && /--licence --buy/.test(said.text) && !/erneuer/.test(said.text));
}
human("fügt den gültigen Code ein");
handIn(good);
await ara("Der gültige Code", ["device.mjs", "--licence", "--store", "--free"], {
  answers: [{ asks: /Interview-Werkzeug/, question: "Darf das Kit technische Daten an Arasul senden?", answer: "nein" }],
});
await ara("Die Antwort zur Rückmeldung", ["telemetry.mjs", "--no"]);

chapter("Den Server vorbereiten");
await ara("Was jetzt dran ist", ["device.mjs", "--name", "server"]);
if (counter) {
  // Ein Ubuntu Server von der CD verlangt für sudo ein Passwort. Ara hat kein Terminal, um es einzugeben.
  const password = randomBytes(9).toString("hex");
  secrets.add(password);
  onServer("sudo sh -c 'chpasswd; mv /etc/sudoers.d/90-cloud-init-users /root/; echo \"Defaults timestamp_timeout=0\" > /etc/sudoers.d/99-probe'", { input: `arasul:${password}\n` });
  check("für die Gegenprobe verlangt sudo ein Passwort", onServer("sudo -n true").status !== 0);
  said = await ara("Gegenprobe: sudo verlangt ein Passwort", ["device.mjs", "--name", "server", "--install", "docker"], { named: false, fails: true });
  check("sagt, dass sudo ein Passwort will, und nennt den einen Befehl dagegen", /sudo/.test(said.text) && /ssh -t .*sudoers\.d/.test(said.text));
  onServer("sudo -S -p '' sh -c 'mv /root/90-cloud-init-users /etc/sudoers.d/; rm /etc/sudoers.d/99-probe'", { input: `${password}\n` });
  check("die Gegenprobe ist zurückgenommen", onServer("sudo -n true").status === 0);
}
await ara("Docker aufsetzen", ["device.mjs", "--name", "server", "--install", "docker"]);
if (rented) {
  // Der eine Umweg, der hier bleibt: er zeigt, dass der Server nie ohne privates Netz installiert wird.
  said = await ara("Ohne privates Netz installieren", ["device.mjs", "--name", "server", "--install", "arasul"], { named: false, fails: true });
  check("nennt das private Netz als nächsten Schritt", /--install private-network/.test(said.text));
  // Tailscale bräuchte ein Konto. Die Firma in dieser Probe hat ein eigenes Netz, wie server.md es vorsieht.
  human("nimmt den Server in das WireGuard-Netz der Firma auf", "statt der Anmeldung bei Tailscale, für die es ein Konto bräuchte");
  const keyOf = (secret) => spawnSync("wg", ["pubkey"], { input: secret, encoding: "utf8" }).stdout.trim();
  const mine = spawnSync("wg", ["genkey"], { encoding: "utf8" }).stdout.trim();
  const theirs = spawnSync("wg", ["genkey"], { encoding: "utf8" }).stdout.trim();
  secrets.add(mine).add(theirs);
  const joined = onServer("export DEBIAN_FRONTEND=noninteractive; apt-get -o DPkg::Lock::Timeout=300 install -y -qq wireguard-tools >/dev/null && umask 077 && cat > /etc/wireguard/wg0.conf && systemctl enable --now wg-quick@wg0", {
    input: `[Interface]\nAddress = ${PRIVATE}/24\nPrivateKey = ${theirs}\nListenPort = 51820\n[Peer]\nPublicKey = ${keyOf(mine)}\nAllowedIPs = 10.99.0.2/32\n`,
  });
  check("der Server ist im Netz der Firma", joined.status === 0, joined.stderr.trim().split("\n").pop());
  const here = spawnSync("sudo", ["sh", "-c", `ip link add kitwg type wireguard && umask 077 && cat > /run/kitwg.key && wg set kitwg private-key /run/kitwg.key && rm /run/kitwg.key && wg set kitwg peer ${keyOf(theirs)} allowed-ips ${PRIVATE}/32 endpoint ${host}:51820 persistent-keepalive 5 && ip addr add 10.99.0.2/24 dev kitwg && ip link set kitwg up`], { input: mine, encoding: "utf8" });
  check("dieser Rechner auch", here.status === 0, here.stderr.trim());
  await ara("Das Kit sieht das private Netz", ["device.mjs", "--name", "server", "--install", "private-network"]);
}
if (!counter) await ara("Den Laufzettel anlegen", ["runsheet.mjs", "--create", "--device", "server"]);

chapter("Die Installation");
if (counter) {
codes.set(good, "revoked");
const untouched = footprint();
said = await ara("Gegenprobe: der hinterlegte Code gilt nicht mehr", ["device.mjs", "--name", "server", "--install", "arasul"], {
  fails: true,
  answers: [{ asks: /Interview-Werkzeug/, question: "Welche Stufe passt?", answer: "keine, der Code wird geprüft" }],
});
check("sagt, was nicht stimmt und was hilft", /nimmt diesen Installationscode nicht an/.test(said.text) && /Als Nächstes/.test(said.text));
check("am Server hat sich nichts verändert", footprint() === untouched);
portal.close();
const silent = footprint();
said = await ara("Gegenprobe: das Portal antwortet nicht", ["device.mjs", "--name", "server", "--install", "arasul"], { fails: true });
check("sagt, dass es am Portal liegt und was hilft", /Portal/.test(said.text) && /Als Nächstes/.test(said.text), said.text.trim().split("\n").slice(-3).join(" ").slice(0, 300));
check("am Server hat sich nichts verändert", footprint() === silent);
finish();
}
// In der Firma liegt schon ein Startpasswort da, das der Installer abwiese: der Rest eines gescheiterten
// Versuchs mit einem Kit bis 0.128.0. Auf dem gemieteten Server würfelt das Kit selbst.
const UNFIT = "nur-kleine-buchstaben-und-7";
const startEntry = () => stored("ARASUL_START_SERVER") || "";
if (!rented) {
  secrets.add(UNFIT);
  await ara("Nur für die Probe: ein unpassendes Startpasswort ablegen", ["secrets.mjs", "--set", "ARASUL_START_SERVER", "--confirm-env"], { named: false, input: UNFIT });
  check("es liegt in der Ablage", startEntry() === UNFIT);
}
human("bestätigt die Installation");
const began = Date.now();
const installed = await ara("Arasul installieren", ["device.mjs", "--name", "server", "--install", "arasul"]);
write(`- Dauer der Installation: ${Math.round(seconds(began) / 60)} Minuten`);
if (existsSync(join(kit, ".env"))) for (const line of readFileSync(join(kit, ".env"), "utf8").split("\n")) {
  const value = (line.match(/^ARASUL_(?:START|KEY)_[A-Z0-9_]+=(.+)$/) || [])[1]?.replace(/^["']|["']$/g, "");
  if (value) secrets.add(value);
}
if ([...secrets].some((secret) => secret.length > 12 && installed.text.includes(secret))) check("kein Geheimnis in der Ausgabe der Installation", false);
if (installed.status !== 0) stop("die Installation ist durch");
if (!rented) check("das Kit hat das unpassende Startpasswort ersetzt und sagt es", startEntry() !== UNFIT && /noch kein Konto entstanden, darum ersetzt/.test(installed.text));
check("das Startpasswort hat Großbuchstabe, Kleinbuchstabe und Ziffer", [/[A-Z]/, /[a-z]/, /[0-9]/].every((kind) => kind.test(startEntry())));
login = { user: frontmatter("ssh_user"), port: frontmatter("ssh_port") };
check("die Akte sagt: installiert, Arasul läuft", frontmatter("status") === "installed" && frontmatter("arasul") === "running", `${frontmatter("status")}, ${frontmatter("arasul")}`);
check("ohne lokale KI", frontmatter("ai") === "provider", frontmatter("ai"));
const release = onServer(`cat ~/arasul*/arasul-release.json`).stdout;
check(`am Server liegt ${arg.version}`, release.includes(`"${arg.version}"`), (release.match(/"(?:fassung|version)": *"[^"]+"/) || ["nicht gelesen"])[0]);
const containers = onServer("docker ps --format '{{.Names}} {{.Status}}'").stdout.trim().split("\n");
check("alle Container laufen, keiner ist krank", containers.length > 5 && containers.every((line) => / Up /.test(line) && !/unhealthy/.test(line)), `${containers.length} Container`);
// Von außen gefragt: was bietet der Server jemandem ohne Schlüssel an?
const offered = spawnSync("ssh", [...SSH, "-o", "PubkeyAuthentication=no", "-p", login.port, `${login.user}@${host}`, "true"], { encoding: "utf8" }).stderr.trim();
check("SSH nimmt nur noch den Schlüssel", /\(publickey\)/.test(offered), offered.split("\n").pop());
if (rented) check("unter der öffentlichen Adresse antwortet Arasul nicht", spawnSync("curl", ["-sk", "--max-time", "8", `https://${host}/`]).status !== 0);
check("der Installer konnte alles, und das Kit sagt nichts anderes", !/## Was der Installer nicht konnte/.test(installed.text));
await ara("Noch einmal prüfen", ["device.mjs", "--name", "server"]);
await ara("Der Kontrakt", ["app.mjs", "--device", "server", "--contract"]);

chapter("Die erste Anmeldung im Browser");
// Adresse, Konto und Ort des Startpassworts kommen aus dem, was das Kit dem Menschen sagt.
const first = installed.text.split("\n").find((line) => /erste Anmeldung: https:/.test(line)) || "";
const url = (first.match(/https:\/\/[^\s/]+\//) || [])[0];
const account = (first.match(/Benutzernamen? „?([a-z0-9._-]+)/i) || [])[1];
const ref = (first.match(/ARASUL_START_[A-Z0-9_]+/) || [])[0];
check("das Kit nennt Adresse, Benutzername und wo das Startpasswort liegt", Boolean(url && account && ref), `${url}, ${account}, ${ref}`);
const address = url || `https://${rented ? PRIVATE : host}/`;
const admin = account || "admin";
const start = stored(ref || "ARASUL_START_SERVER");
// Arasul erlaubt als eigenes Passwort auch eines ohne Großbuchstaben, der Installer nicht. In der Firma
// wählt der Mensch so eines: daran zeigt sich, dass das Kit das Passwort eines Kontos nie ersetzt.
const own = `${rented ? "Probe" : "probe"}-${randomBytes(8).toString("hex")}-9`;
secrets.add(own);

const { chromium } = createRequire(join(process.env.PLAYWRIGHT_HOME || out, "x.js"))("playwright");
const browser = await chromium.launch({ channel: "chrome" });
const page = await (await browser.newContext({ ignoreHTTPSErrors: true, locale: "de-DE", viewport: { width: 1280, height: 800 } })).newPage();
const picture = (name) => page.screenshot({ path: join(out, `${name}.png`) });
const logIn = async (password) => {
  await page.goto(address);
  await page.fill("#username", admin);
  await page.fill("#password", password);
  await page.click("button[type=submit]");
};
try {
  human(`öffnet ${address} und meldet sich als ${admin} mit dem Startpasswort an`);
  await logIn(start);
  await page.waitForSelector("#passwort-neu", { timeout: 60_000 });
  await picture("1-neues-passwort");
  check("die Anmeldung mit dem Startpasswort geht, Arasul verlangt ein neues", true);
  human("setzt ein eigenes Passwort und meldet sich damit an");
  await page.fill("#passwort-alt", start);
  await page.fill("#passwort-neu", own);
  await page.fill("#passwort-wiederholung", own);
  await page.click("[data-testid=passwort-wechseln] button[type=submit]");
  await page.waitForSelector("#username", { timeout: 60_000 });
  await logIn(own);
  await page.waitForSelector("#password", { state: "detached", timeout: 60_000 });
  await page.waitForTimeout(4000);
  await picture("2-angemeldet");
  check("angemeldet im Frontend mit dem eigenen Passwort", true);
} catch (error) {
  await picture("anmeldung-fehler").catch(() => {});
  check("die Anmeldung im Frontend gelingt", false, error.message.split("\n")[0]);
}

chapter("Eine App aus der Vorlage, bis live");
/** Der Plan, wie Ara ihn nach dem Gespräch schreibt: unter jeder Überschrift eine Antwort oder eine Annahme. */
function answered(text) {
  const said = {
    "Wozu": "Ein Urlaubsantrag geht heute auf Papier durch das Büro. Künftig stellt ihn jeder in der App.",
    "Wer es benutzt": "Alle Beschäftigten stellen Anträge, das Büro entscheidet.",
    "Die Schritte": "Antrag ausfüllen.\nDas Büro sagt Ja oder Nein.\nDer Antrag steht auf genehmigt oder abgelehnt.",
    "Verbindungen": "Nichts verlässt das Gerät.",
    "KI über einen Anbieter": "- Antwort: nein\n\nEin Mensch füllt die Felder aus.",
    "Woran man erkennt, dass es fertig ist": "Ein Antrag geht durch, jemand bestätigt ihn, er steht auf genehmigt.",
  };
  return text.split(/^## /m).map((part, at) => {
    if (!at) return part;
    const title = part.split("\n")[0].trim();
    return `${title}\n\n${said[title] || "Annahme: wie in der Vorlage."}\n\n`;
  }).join("## ");
}
await ara("Die App anlegen", ["app.mjs", "--app", "antrag", "--new", "--titel", "Urlaubsantrag"], { named: false });
await ara("Den Plan anlegen", ["app.mjs", "--app", "antrag", "--plan", "Urlaub beantragen"]);
human("beantwortet die Fragen von Ara zum Plan, was er offen lässt, steht als Annahme da");
const plans = join(kit, "apps", "antrag", "plans", "offen");
const plan = readdirSync(plans)[0];
writeFileSync(join(plans, plan), answered(readFileSync(join(plans, plan), "utf8")));
await ara("Der Plan gilt", ["app.mjs", "--app", "antrag", "--plan-aktiv", plan]);
await ara("Die App bauen", ["app.mjs", "--app", "antrag", "--build"]);
await ara("Gegen das Gerät prüfen", ["app.mjs", "--device", "server", "--app", "antrag", "--check"]);
await ara("In den Teststand", ["app.mjs", "--device", "server", "--app", "antrag", "--deploy", "--aenderungstext", "Die erste Fassung: einen Urlaub beantragen und freigeben."]);
// Das Startpasswort gilt nicht mehr. Der Mensch legt sein eigenes selbst ab, am Terminal.
said = await ara("Gegenprobe: freigeben mit dem alten Startpasswort", ["app.mjs", "--device", "server", "--app", "antrag", "--share", admin], { fails: true });
check("sagt, dass das Startpasswort geändert sein kann, und nennt den Weg", /geändert/.test(said.text) && /--password-ref|secrets\.mjs --set/.test(said.text));
human("legt das eigene Passwort in der Ablage des Kits ab", "in dieser Probe die .env des Wegwerf-Klons, ausdrücklich bestätigt");
await ara("Das Passwort ablegen", ["secrets.mjs", "--set", ref || "ARASUL_START_SERVER", "--confirm-env"], { named: false, input: own });
await ara("Freigeben, Teststand", ["app.mjs", "--device", "server", "--app", "antrag", "--share", admin]);
human("sieht sich die App im Teststand an und sagt: live");
const live = await ara("Live schalten", ["app.mjs", "--device", "server", "--app", "antrag", "--live"]);
await ara("Freigeben, live", ["app.mjs", "--device", "server", "--app", "antrag", "--share", admin, "--stand", "live"]);
const state = await ara("Welche Fassung wo steht", ["app.mjs", "--device", "server", "--app", "antrag", "--status"], { named: false });
check("die App steht live", /live.*0\.1\.0/i.test(state.text));
const appUrl = (live.text.match(/https:\/\/[^\s)„“"]*\/apps\/antrag[^\s)„“",.]*/) || [])[0];
check("das Kit nennt die Adresse der App", Boolean(appUrl), appUrl);
try {
  await page.goto(appUrl || `${address}apps/antrag/`);
  await page.waitForTimeout(6000);
  await picture("3-app-live");
  const text = await page.evaluate(() => document.body.innerText);
  write(`- Auf der Seite steht: ${text.replace(/\s+/g, " ").slice(0, 300)}`);
  check("die App öffnet sich live im Browser", /Urlaubsantrag|Neu/.test(text) && !/403|502|nicht freigegeben|nur ihre Tester/i.test(text));
} catch (error) {
  await picture("app-fehler").catch(() => {});
  check("die App öffnet sich live im Browser", false, error.message.split("\n")[0]);
}
await browser.close();

if (!rented) {
  chapter("Gegenprobe: das Passwort eines Kontos bleibt");
  // Die Firewall von Arasul weist ab der sechsten Verbindung in 30 Sekunden ab.
  await new Promise((done) => setTimeout(done, 30_000));
  human("hält Arasul am Server an", "die Datenbank mit dem Konto bleibt liegen");
  onServer("docker stop $(docker ps -q)");
  check("am Server läuft nichts mehr", onServer("docker ps -q").stdout.trim() === "");
  await new Promise((done) => setTimeout(done, 30_000));
  said = await ara("Noch einmal installieren, über das Vorhandene", ["device.mjs", "--name", "server", "--install", "arasul", "--despite-traces"], { named: false });
  check("sagt, dass das Passwort bleibt und warum", /Es bleibt, wie es ist/.test(said.text) && /arasul-postgres/.test(said.text));
  check("in der Ablage liegt noch das Passwort des Menschen", startEntry() === own);
  await new Promise((done) => setTimeout(done, 30_000));
  await ara("Und es gilt noch: noch einmal freigeben", ["app.mjs", "--device", "server", "--app", "antrag", "--share", admin, "--stand", "live"]);
}

if (rented) {
  // Ab Arasul 0.23.0 nennt das Gerät selbst, wer vor dem Öffnen noch etwas tun muss, und merkt sich eine
  // von Hand genannte private Adresse. Hier antwortet ein echtes Arasul, keine Attrappe.
  chapter("Eine Adresse im Internet, und zurück");
  // Eine Verbindung für alles: die Firewall von Arasul weist ab der sechsten in 30 Sekunden ab.
  const shared = ["-o", "ControlPath=/tmp/kit-probe-%C", "-p", login.port, `${login.user}@${host}`];
  await new Promise((done) => setTimeout(done, 30_000));
  check("eine Verbindung zum Server steht", spawnSync("ssh", [...SSH, "-o", "ControlMaster=yes", "-fN", ...shared], { stdio: "ignore" }).status === 0);
  const there = (command) => spawnSync("ssh", [...SSH, ...shared, command], { encoding: "utf8", input: "" });
  const arasul = (call) => there(`cd ~/arasul* && ./arasul ${call}`);
  const setting = (name) => there(`sed -n 's/^${name}=//p' ~/arasul*/.env`).stdout.trim();
  const knows = there("grep -q '^zugang_pruefen()' ~/arasul*/arasul").status === 0;
  write(`- Dieses Arasul ${knows ? "kennt" : "kennt noch nicht"}: zugang pruefen`);
  said = await ara("Wer noch etwas tun muss", ["address.mjs", "--device", "server"], {
    answers: [{ asks: /unter welchem Namen Arasul erreichbar/, question: "Unter welchem Namen soll Arasul erreichbar sein?", answer: "noch unter keinem, erst einmal im privaten Netz" }],
  });
  check("nennt den Administrator ohne zweiten Faktor", said.text.includes(`ohne zweiten Faktor: ${admin}.`));
  check("und niemanden mit Startpasswort", !/jemand anderes gesetzt hat/.test(said.text));
  if (knows) {
    const line = arasul("zugang pruefen --json").stdout.trim();
    let device = {};
    try { device = JSON.parse(line); } catch { /* die Prüfung darunter sagt es */ }
    check("das Gerät sagt dasselbe", [device.startpasswort, device.ohne_zweiten_faktor].map(String).join("|") === `|${admin}`, line);
    const HAND = "10.77.0.1";
    there(`sudo sh -c 'ip link add probe0 type dummy && ip addr add ${HAND}/24 dev probe0 && ip link set probe0 up'`);
    human(`nennt am Server die private Adresse ${HAND} von Hand und öffnet ihn`, "neben dem Netz der Firma, das Arasul von selbst fände");
    const now = () => `${setting("ARASUL_ZUGANG")} ${setting("ARASUL_BIND_ADRESSE")}`;
    /** Was ein Befehl am Server am Ende sagte, für das Protokoll. */
    const last = (run) => plain(`${run.stdout}${run.stderr}`).trim().split("\n").slice(-3).join(" ");
    let done = arasul(`zugang privat ${HAND}`);
    check("privat auf der genannten Adresse", done.status === 0 && now() === `privat ${HAND}`, `${now()}; ${last(done)}`);
    done = arasul("zugang oeffentlich");
    check("geöffnet", done.status === 0 && now().startsWith("oeffentlich "), `${now()}; ${last(done)}`);
    // Ohne diese Antwort bewiese der Rückweg darunter nichts.
    let open = false;
    for (let i = 0; i < 20 && !open; i += 1) {
      open = spawnSync("curl", ["-sk", "-o", "/dev/null", "--max-time", "5", `https://${host}/`]).status === 0;
      if (!open) await new Promise((next) => setTimeout(next, 3000));
    }
    check("unter der öffentlichen Adresse antwortet Arasul", open);
    said = await ara("Was der Rückweg ändert", ["address.mjs", "--device", "server", "--back"], { named: false });
    check("nennt vorher die genannte Adresse", said.text.includes(`https://${HAND}/`) && !said.text.includes(PRIVATE));
    human("bestätigt den Rückweg");
    await ara("Zurück ins private Netz", ["address.mjs", "--device", "server", "--back", "--yes"]);
    check("das Gerät fand zur genannten Adresse zurück", now() === `privat ${HAND}`, now());
    check("unter der öffentlichen Adresse antwortet Arasul nicht mehr", spawnSync("curl", ["-sk", "--max-time", "8", `https://${host}/`]).status !== 0);
  }
}

chapter("Was die Gegenstelle des Portals gesehen hat");
for (const entry of portal.calls) write(`- ${entry}`);
check("nur die zwei bekannten Wege", portal.calls.every((entry) => /^(GET \/api\/download|POST \/api\/license\/issue)/.test(entry)));
finish();
