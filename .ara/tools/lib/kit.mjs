/**
 * Gemeinsame Grundlagen der Kit-Werkzeuge.
 * Bezeichner englisch, Ausgaben in der Sprache des Profils. Keine Abhängigkeiten
 * außer Node.
 */

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { isatty } from "node:tty";
import { language, t } from "./i18n.mjs";
import { EXIT_CODE_NEEDED, ownCall } from "./second-factor.mjs";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
// Der Selbsttest legt seine Kunden in einem Wegwerfordner an und nicht im Kit:
// ARA_CUSTOMERS zeigt dorthin. Ohne die Variable gilt customers/ im Kit.
export const CUSTOMERS = process.env.ARA_CUSTOMERS || join(ROOT, "customers");
export const BUSINESS = join(ROOT, "business");

const pad = (n) => String(n).padStart(2, "0");

/**
 * Ein Kalendertag vor Ort, um `offset` Tage verschoben: 2026-08-16
 *
 * Hier steht mit Absicht kein `toISOString()`. Das rechnet in UTC, und wer in
 * Mitteleuropa nach 22 Uhr danach fragt, bekommt das Datum von gestern. Am
 * 29.08.2026 um 01:05 fiel der Selbsttest in einem frischen Klon genau daran:
 * er legte eine Wartung "in zehn Tagen" an, das Werkzeug las neun daraus, und
 * die Leistungsbeschreibung suchte ihr Papier unter dem Datum des Vortags.
 * Ein Datum im Kit ist der Tag, den der Mensch vor dem Rechner sieht.
 *
 * Der Umweg über die Bestandteile statt über Millisekunden ist ebenso
 * beabsichtigt: an einem Tag der Zeitumstellung hat der Tag nicht 24 Stunden,
 * und `Date.now() + n * 86_400_000` landet dann einen Tag daneben.
 */
export function day(offset = 0, from = new Date()) {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + Number(offset || 0));
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Zeitstempel in lesbarer lokaler Form: 2026-08-16 15:42 */
export function now(from = new Date()) {
  return `${day(0, from)} ${pad(from.getHours())}:${pad(from.getMinutes())}`;
}

/** Datum allein: 2026-08-16 */
export function today() {
  return day(0);
}

/** Tage bis zu einem Datum. Negativ heißt überfällig. */
export function daysUntil(dateString) {
  if (!dateString) return null;
  const target = new Date(`${String(dateString).trim().slice(0, 10)}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const start = new Date(`${today()}T00:00:00`);
  return Math.round((target - start) / 86_400_000);
}

/**
 * Zerlegt eine Markdown-Datei mit Frontmatter.
 * Flache Schlüssel-Wert-Paare, keine Listen, genau das nutzen die Vorlagen.
 */
export function readFrontmatter(path) {
  if (!existsSync(path)) return { fields: {}, body: "", exists: false };
  const content = readFileSync(path, "utf8");
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { fields: {}, body: content, exists: true };

  const fields = {};
  for (const line of match[1].split(/\r?\n/)) {
    const pair = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(.*)$/);
    if (!pair) continue;
    // Erläuternde Kommentare abschneiden, auch wenn das Feld leer ist und der
    // Kommentar direkt hinter dem Doppelpunkt steht. Sonst wird der Erklärtext
    // der Vorlage als Wert gelesen.
    let value = pair[2].trim().replace(/(^|\s+)#.*$/, "").trim();
    value = value.replace(/^["']|["']$/g, "");
    fields[pair[1]] = value;
  }
  return { fields, body: match[2], exists: true };
}

/** Eine Frontmatter-Zeile. Ein leerer Wert lässt kein Leerzeichen am Zeilenende zurück. */
function field(key, value) {
  const text = value === undefined || value === null ? "" : String(value);
  return text === "" ? `${key}:` : `${key}: ${text}`;
}

/** Schreibt Frontmatter-Felder zurück, ohne Reihenfolge oder Rumpf zu verlieren. */
export function writeFrontmatter(path, changes) {
  const content = readFileSync(path, "utf8");
  const match = content.match(/^(---\r?\n)([\s\S]*?)(\r?\n---\r?\n?)([\s\S]*)$/);
  if (!match) throw new Error(t(`${path} has no frontmatter block.`, `${path} hat keinen Frontmatter-Block.`));

  const pending = new Set(Object.keys(changes));
  const lines = match[2].split(/\r?\n/).map((line) => {
    const pair = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(.*)$/);
    if (!pair || !pending.has(pair[1])) return line;
    pending.delete(pair[1]);
    return field(pair[1], changes[pair[1]]);
  });
  for (const key of pending) lines.push(field(key, changes[key]));

  writeFileSync(path, match[1] + lines.join("\n") + match[3] + match[4]);
}

/**
 * Geräte ohne Kunden liegen unter devices/<gerät>/, in beiden Zweigen: beim
 * Unternehmen ist das der Normalfall, beim Partner sind es die eigenen Geräte
 * (Vorführung, Übung). Kundengeräte liegen unter customers/<kunde>/devices/<gerät>/.
 * Überall dort, wo ein Kunde stehen kann, heißt "kein Kunde" darum: devices/.
 */
// Wie ARA_CUSTOMERS: der Selbsttest lenkt die Geräteakten in einen leeren Wegwerfordner,
// damit eine Akte des Menschen unter devices/ keinen Fall verändert.
export const DEVICES = process.env.ARA_DEVICES || join(ROOT, "devices");

/** Pfad zum Kundenordner. Prüft nicht, ob er existiert. */
export function customerPath(customer) {
  return join(CUSTOMERS, customer);
}

/** Ordner eines Geräts, mit oder ohne Kunden. Prüft nicht, ob er existiert. */
export function devicePath(customer, device) {
  return customer ? join(customerPath(customer), "devices", device) : join(DEVICES, device);
}

/** Alle angelegten Kunden. */
export function listCustomers() {
  if (!existsSync(CUSTOMERS)) return [];
  return readdirSync(CUSTOMERS, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith("."))
    .map((e) => e.name)
    .sort();
}

/** Alle Geräte eines Kunden, oder ohne Kunden die unter devices/. */
export function listDevices(customer) {
  const dir = customer ? join(customerPath(customer), "devices") : DEVICES;
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith("."))
    .map((e) => e.name)
    .sort();
}

/**
 * Löst Kunde und Gerät auf. Ohne Kunden wird unter devices/ gesucht. Fehlt die
 * Gerätebezeichnung und es gibt genau eines, wird dieses genommen: bei mehreren
 * ist Raten nicht erlaubt.
 */
export function resolveDevice(customer, device) {
  customer = customer || null;
  const where = customer
    ? t(`Under "${customer}"`, `Bei "${customer}"`)
    : t("Under devices/", "Unter devices/");

  if (customer && !existsSync(customerPath(customer))) {
    const known = listCustomers();
    throw new Error(
      t(`There is no customer "${customer}".`, `Den Kunden "${customer}" gibt es nicht.`) +
        (known.length
          ? t(` Known: ${known.join(", ")}`, ` Vorhanden: ${known.join(", ")}`)
          : t(" No customer has been created yet.", " Es ist noch kein Kunde angelegt."))
    );
  }

  const devices = listDevices(customer);
  if (device) {
    if (!devices.includes(device)) {
      throw new Error(
        t(`${where} there is no device "${device}".`, `${where} gibt es kein Gerät "${device}".`) +
          (devices.length
            ? t(` Known: ${devices.join(", ")}`, ` Vorhanden: ${devices.join(", ")}`)
            : t(" No device has been created yet.", " Es ist noch kein Gerät angelegt."))
      );
    }
    return { customer, device, path: devicePath(customer, device) };
  }

  if (devices.length === 0) {
    throw new Error(
      customer
        ? t(`"${customer}" has no device yet.`, `Bei "${customer}" ist noch kein Gerät angelegt.`)
        : t(
            "There is no device under devices/ yet. Create one with /device <name>.",
            "Unter devices/ ist noch kein Gerät angelegt. Anlegen mit /device <name>."
          )
    );
  }
  if (devices.length > 1) {
    throw new Error(
      t(
        `${customer ? `"${customer}" has` : "There are"} several devices (${devices.join(", ")}). Say which one you mean.`,
        `${customer ? `"${customer}" hat` : "Es gibt"} mehrere Geräte (${devices.join(", ")}). Sag, um welches es geht.`
      )
    );
  }
  return { customer, device: devices[0], path: devicePath(customer, devices[0]) };
}

/** Liest die Gerätedaten und ergänzt die Pfade der Nachbardateien. */
export function readDevice(customer, device) {
  const target = resolveDevice(customer, device);
  const file = join(target.path, "device.md");
  const { fields } = readFrontmatter(file);
  return { ...target, file, runsheet: join(target.path, "runsheet.md"), fields };
}

/**
 * Unter welcher Adresse Arasul antwortet: `api_base`, sonst die Adresse, über die SSH läuft.
 *
 * Ein Server im Internet ist die Ausnahme (`access: private`): dort läuft SSH über die öffentliche
 * Adresse, und Arasul antwortet nur im privaten Netz. Fehlt dessen Adresse noch, gibt es keine, und
 * die öffentliche ist kein Ersatz: das Kit klopft dort nie an.
 */
export function apiAddress(fields) {
  if (fields.api_base) return String(fields.api_base);
  if (fields.access === "private") {
    throw new Error(
      t(
        "Arasul on this server only answers in a private network, and the file does not name its address there yet. node .ara/tools/device.mjs --name <device> reads it from the server and says what is missing.",
        "Arasul antwortet auf diesem Server nur im privaten Netz, und dessen Adresse steht noch nicht in der Akte. node .ara/tools/device.mjs --name <gerät> liest sie vom Server und sagt, was fehlt."
      )
    );
  }
  return String(fields.address || fields.hostname || "");
}

/**
 * Mehrere Aufrufe über eine Verbindung. Hat Arasul ein Gerät gehärtet, liegt SSH nicht mehr auf 22, und
 * die Firewall weist nach fünf neuen Verbindungen in 30 Sekunden ab (gemessen am 31.12.2026): der
 * nächste Befehl stand vor „Connection refused“ und sah aus wie eine fehlende Datei. Auf 22 bleibt es,
 * wie es war. Windows kann es nicht. Die Verbindung schließt sich nach einer Minute Ruhe von selbst.
 */
export function shareConnection(port) {
  if (String(port) === "22" || process.platform === "win32") return [];
  return ["-o", "ControlMaster=auto", "-o", "ControlPath=~/.ssh/ara-%C", "-o", "ControlPersist=60", "-o", "ServerAliveInterval=15"];
}

/**
 * Die Aufrufzeile für `ssh` aus einer Geräteakte.
 *
 * Die Verbindungsdaten stehen in der Akte und nicht im Befehl: damit kann kein
 * Gerät mit den Daten eines anderen Kunden angesprochen werden. Der private
 * Schlüssel bleibt in `~/.ssh`, im Kit steht nur sein Name.
 *
 * `batch` heißt: keine Passwortfrage. Für eine Prüfung, die niemand beobachtet,
 * ist eine Eingabeaufforderung, die auf niemanden trifft, nur eine Wartezeit.
 */
export function sshArgs(fields, { batch = false } = {}) {
  const host = fields.address || fields.hostname;
  if (!host) throw new Error(t("The device file names no address.", "In der Geräteakte steht keine Adresse."));
  const user = fields.ssh_user || "arasul";
  const port = fields.ssh_port || "22";
  const args = [
    "-o",
    "ConnectTimeout=8",
    ...(batch ? ["-o", "BatchMode=yes"] : []),
    "-o",
    "StrictHostKeyChecking=accept-new",
    "-p",
    String(port),
    ...shareConnection(port),
  ];
  if (fields.ssh_key) {
    const path = isAbsolute(fields.ssh_key)
      ? fields.ssh_key
      : join(homedir(), ".ssh", fields.ssh_key);
    if (!existsSync(path)) {
      throw new Error(
        t(
          `The key ${fields.ssh_key} is not at ${path}.\n` +
            "Check the name in the device file: the kit only stores the name, the key itself stays in ~/.ssh.",
          `Der Schlüssel ${fields.ssh_key} liegt nicht unter ${path}.\n` +
            "Prüf den Namen in der Geräteakte, im Kit steht nur der Name, der Schlüssel selbst bleibt in ~/.ssh."
        )
      );
    }
    args.push("-i", path);
  }
  args.push(`${user}@${host}`);
  return { args, label: `${user}@${host}:${port}` };
}

/** Einfache Auswertung von --key value und --flag. */
export function parseArgs(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const part = argv[i];
    if (!part.startsWith("--")) {
      out._.push(part);
      continue;
    }
    const name = part.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) {
      out[name] = true;
    } else {
      out[name] = next;
      i++;
    }
  }
  return out;
}

/**
 * Die Trennlinie im Kopf eines Werkzeugs. Darüber steht die englische Hilfe,
 * darunter dieselbe auf Deutsch.
 */
export const HELP_SPLIT = "=== deutsch ===";

/**
 * Die Kopfhilfe eines Werkzeugs: der Kommentarblock am Anfang seiner Datei.
 *
 * Gelesen wird die Datei selbst und keine zweite Fassung daneben. Damit können
 * Hilfe und Erklärung nicht auseinanderlaufen: wer den Kopf ändert, ändert die
 * Hilfe. Aus demselben Grund stehen beide Sprachen in demselben Kopf, getrennt
 * durch `=== deutsch ===`, und nicht in zwei Dateien nebeneinander.
 *
 * Fehlt der deutsche Teil, gibt es den englischen. Ein Werkzeug ohne Hilfe wäre
 * schlimmer als eines mit Hilfe in der falschen Sprache. Dass keiner fehlt,
 * prüft der Selbsttest.
 */
export function headerHelp(url, lang = language()) {
  const path = fileURLToPath(url);
  const block = readFileSync(path, "utf8").match(/^(?:#![^\n]*\r?\n)?\s*\/\*\*([\s\S]*?)\*\//);
  if (!block) {
    return t(
      `${basename(path)} has no header that could become a help text.`,
      `${basename(path)} hat keinen Kopf, aus dem eine Hilfe entstehen könnte.`
    );
  }
  const text = block[1]
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*\* ?/, ""))
    .join("\n");
  const parts = text.split(new RegExp(`^${HELP_SPLIT}$`, "m"));
  return (lang === "de" ? parts[1] ?? parts[0] : parts[0]).trim();
}

/**
 * `--help` beantwortet jedes Werkzeug mit seiner Kopfhilfe, und dann ist Schluss.
 *
 * Der Fremdtest am 28.08.2026 rief `device.mjs --help` auf und bekam eine
 * Geräteprüfung, `mirror.mjs --help` lud den Spiegel. Ein Hilfeflag, das
 * arbeitet, ist eine Falle: wer wissen will, was ein Werkzeug tut, hat sich
 * gerade nicht dafür entschieden, dass es etwas tut. Darum steht der Aufruf in
 * jedem Werkzeug vor der ersten Zeile Arbeit, und er sieht in `process.argv`
 * nach statt in `parseArgs`: `--help` mit etwas dahinter bliebe dort ein Wert.
 */
export function helpOnly(url, argv = process.argv.slice(2)) {
  if (!argv.some((part) => part === "--help" || part === "-h")) return;
  console.log(headerHelp(url));
  process.exit(0);
}

/**
 * Die vier Ordner, die dem Nutzer gehoeren und die ein Update nie anfasst.
 *
 * Sie stehen in der `.gitignore` des Kits, und der Klon eines Partners
 * verfolgt keinen davon: eine Kundenakte hat in einem Repository nichts
 * verloren, das jemand anders klonen kann.
 */
export const USER_FOLDERS = Object.freeze(["business", "customers", "devices", "apps"]);

/**
 * Welche der vier Ordner dieser Klon mit Absicht verfolgt.
 *
 * Es gibt Klone, fuer die das richtig ist: ein Betrieb, der mit dem Kit seine
 * EIGENEN Geraete und Apps fuehrt, will genau das in seiner Sicherung haben.
 * Fuer so einen Betrieb waere "verfolgt" ein Fehler: Selbsttest und `--plan-aktiv` duerfen ihn
 * nicht dafuer anhalten.
 *
 * Es geht um zwei verschiedene Fragen. Gemeint ist "kam diese Datei mit dem
 * Kit", geprueft wurde "verfolgt git sie". Fuer den Klon eines Partners ist das
 * dasselbe, fuer den eigenen Betrieb nicht. Das Feld `versioned:` im Profil
 * sagt es, und ohne das Feld bleibt alles, wie es war: der Schutz fuer
 * Partnerklone bleibt scharf.
 *
 *     versioned: business, devices, apps
 *
 * Das Feld ist eine Aussage ueber DIESEN Klon und keine Erlaubnis: es aendert
 * nichts an der `.gitignore`, wer die Ordner verfolgen will, traegt dort selbst
 * eine Ausnahme ein. Es sagt den Werkzeugen nur, dass sie das nicht fuer einen
 * Unfall halten sollen.
 */
export function ownFolders(profile = join(BUSINESS, "profile.md")) {
  const value = readFrontmatter(profile).fields.versioned || "";
  return value
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter((part) => USER_FOLDERS.includes(part));
}

/** Verfolgt git diese Datei? Ohne Repository: nein. */
export function tracked(path) {
  const run = spawnSync("git", ["ls-files", "--error-unmatch", "--", path], {
    cwd: ROOT,
    stdio: ["ignore", "ignore", "ignore"],
  });
  return run.status === 0;
}

/** Liegt dieser Pfad in einem der Ordner, die der Klon mit Absicht verfolgt? */
export function inOwnFolder(path, own = ownFolders()) {
  if (!own.length) return false;
  const inside = relative(ROOT, path);
  if (!inside || inside.startsWith("..")) return false;
  return own.includes(inside.split(sep)[0]);
}

/**
 * Kam diese Datei mit dem Kit?
 *
 * Die Frage, die die Werkzeuge wirklich stellen wollen. Eine Datei, die mit
 * dem Klon kam, verschiebt das Kit nicht: der Arbeitsordner waere danach
 * schmutzig, und das naechste Update stolperte darueber. Eine Datei, die der
 * Mensch selbst angelegt und mit Absicht eingetragen hat, ist seine.
 */
export function fromKit(path) {
  return tracked(path) && !inOwnFolder(path);
}

/** Legt einen Ordner an, falls er fehlt. */
export function ensureDir(path) {
  mkdirSync(path, { recursive: true });
  return path;
}

/** Bricht mit einer verständlichen Meldung ab. */
export function fail(message) {
  console.error(message);
  process.exit(1);
}

/** Wo der Merker liegt: woran zuletzt gearbeitet wurde, mehr nicht. */
const STATE = join(ROOT, ".ara", "state.json");

/** Der Merker. Fehlt die Datei oder ist sie kaputt, ist er leer. */
export function readState() {
  try {
    return JSON.parse(readFileSync(STATE, "utf8"));
  } catch {
    return {};
  }
}

export function writeState(changes) {
  writeFileSync(STATE, JSON.stringify({ ...readState(), ...changes }, null, 2) + "\n");
}

/**
 * Wo der Spiegel liegt. Als Funktion und nicht als Konstante, damit ein Lauf
 * ihn umlenken kann (ARA_MIRROR), ohne einen echten Spiegel zu überschreiben.
 */
export function mirrorDir() {
  return process.env.ARA_MIRROR || join(ROOT, ".ara", "mirror");
}

/**
 * Eine Sitzung als Administrator, aus `device.mjs --admin-login`.
 *
 * Nicht nachgebaut: die Anmeldung, ihre Quelle für Weg und Felder und die Sätze bei einer
 * Abweisung stehen dort. Alle fünf Anmelde-Schalter und `--insecure` gehen durch, das Passwort
 * bleibt im anderen Prozess, und zurück kommt nur der Ausweis, über Dateideskriptor 3. `arg` sind die Schalter des
 * Aufrufers, `device` seine Akte (`device`, `customer`).
 *
 * Verlangt das Gerät einen Code (zweiter Faktor), fragt der andere Prozess danach an diesem
 * Terminal: er erbt dessen Eingabe und schreibt die Frage über Dateideskriptor 4. Ohne Terminal
 * kommt `codeNeeded` zurück, mit der Zeile, die der Mensch selbst ausführt. `ask: false` fragt nie,
 * für eine Auskunft, die auch fehlen darf.
 */
export function adminSession(device, arg, { ask = true } = {}) {
  const text = (v) => (typeof v === "string" && v ? v : null);
  const args = [join(ROOT, ".ara", "tools", "device.mjs"), ...(device.customer ? ["--customer", device.customer] : []), "--name", device.device, "--admin-login", "--token"];
  for (const name of ["password-ref", "login-user", "login-path", "login-user-field", "login-password-field"]) {
    if (text(arg[name])) args.push(`--${name}`, text(arg[name]));
  }
  if (arg.insecure) args.push("--insecure");
  if (ask && arg["code-stdin"]) args.push("--code-stdin");
  const terminal = ask && !arg["code-stdin"] && isatty(0) && isatty(2);
  // Der Ausweis kommt über einen eigenen Kanal (Dateideskriptor 3), nie über die Standardausgabe:
  // `device.mjs --token` schreibt ihn nur dorthin und bringt ihn so auf keinen Bildschirm.
  const run = spawnSync(process.execPath, args, {
    encoding: "utf8",
    env: { ...process.env, ARA_TOKEN_CHANNEL: "3", ARA_ASK_CHANNEL: terminal ? "4" : "", ARA_CALL: ownCall() },
    stdio: [terminal || (ask && arg["code-stdin"]) ? "inherit" : "ignore", "pipe", "pipe", "pipe", ...(terminal ? [2] : [])],
  });
  const bearer = String(run.output?.[3] ?? "").trim();
  if (run.status !== 0 || !bearer) {
    return { ok: false, codeNeeded: run.status === EXIT_CODE_NEEDED, reason: (run.stderr || run.stdout || "").trim() };
  }
  return { ok: true, bearer };
}
