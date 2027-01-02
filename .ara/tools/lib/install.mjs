/**
 * Arasul auf ein Gerät bringen, und den Schlüssel holen, mit dem das Kit
 * danach Apps darauf rollt.
 *
 * Der Weg in vier Schritten, und jeder hat einen Grund:
 *
 * 1. **Der Spiegel ist das Artefakt.** `mirror.mjs` holt es mit dem Token aus
 *    dem Portal über `arasul.de/api/download` und legt es nach `.ara/mirror/`,
 *    mit Stand und Quelle in `STATE.json`. Genau hier entsteht der Spiegel und
 *    sonst nirgends.
 * 2. **Der Installer läuft am Gerät.** Das Artefakt geht über die bestehende
 *    SSH-Verbindung dorthin, in einen Ordner mit der Fassung im Namen. Das Token
 *    bleibt auf dem Rechner des Partners: es wird zum Herunterladen gebraucht,
 *    nicht zum Installieren, und was das Gerät nie gesehen hat, kann von dort
 *    auch nicht abfließen.
 * 3. **Wie er heißt, sagt das Artefakt selbst**, in `arasul-release.json`.
 *    Gerufen wird er mit Startpasswort und Netzname, denn nur dabei entstehen
 *    Netzname, Fassung, Startpasswort und die Erstausgabe am Gerät.
 * 4. **Der Kit-Schlüssel entsteht am Gerät.** Er trägt den Bereich `app:deploy`,
 *    erscheint genau einmal und liegt danach in der Geheimnis-Ablage des Kits.
 *    Die Geräteakte trägt nur seinen Namen. Im Portal steht er nie.
 */

import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, mirrorDir } from "./kit.mjs";
import { t } from "./i18n.mjs";

/**
 * Wohin das Artefakt am Gerät ausgepackt wird.
 *
 * **Nicht nach `$HOME/arasul`.** Genau diesen Ordner wertet die Spurensuche des
 * Kits als Hinweis auf eine vorhandene Plattform (`lib/device.mjs`). Lag das
 * Artefakt dort, hielt der nächste Lauf das eigene Paket für eine Installation
 * und verweigerte die Arbeit: der Fremdtest am 28.08.2026 kam auf einem frisch
 * zurückgesetzten Gerät nicht mehr weiter, weil das Kit sich selbst gefunden
 * hatte. Der Ordner trägt darum die Fassung im Namen, und das hat einen zweiten
 * Nutzen: zwei Stände liegen nebeneinander, und man sieht, womit installiert
 * wurde.
 */
export function installTarget(version) {
  const clean = String(version || "").trim().replace(/[^A-Za-z0-9._-]/g, "-");
  return `"$HOME/arasul-${clean || "installer"}"`;
}

/**
 * Die Datei, in der das Artefakt selbst sagt, wie es installiert wird.
 *
 * Der Einstiegspunkt steht **dort** und nicht hier: das Kit liest den Namen aus
 * dieser Datei, prüft, dass es die genannte Datei im Artefakt wirklich gibt,
 * und hört sonst auf. Bis zum 28.08.2026 rief es stattdessen einen Namen auf,
 * den es auswendig kannte, und der war falsch: der Installer legt Netzname,
 * Fassung, Startpasswort und die Erstausgabe an, und nichts davon entstand.
 */
const RELEASE_FILE = "arasul-release.json";

/**
 * Unter welchen Feldnamen der Einstiegspunkt in `arasul-release.json` stehen
 * kann, und die zwei Schalter, mit denen er gerufen wird.
 *
 * Das ist die eine Stelle im Kit, an der etwas über die Form des Artefakts
 * steht, und es ist bewusst wenig: der Dateiname kommt aus der Datei, nur der
 * Weg dorthin steht hier. Findet das Kit kein Feld, das es kennt, rät es nicht,
 * sondern sagt, was es gesucht hat.
 */
const ENTRY_FIELDS = [
  "einstiegspunkt",
  "einstieg",
  "entrypoint",
  "entry",
  "installer",
  "install",
  "installation",
  "skript",
  "script",
  "datei",
  "file",
];

/**
 * Unter welchen Feldnamen das Artefakt seine eigene Fassung nennt.
 *
 * Bis zum 28.08.2026 las das Kit die Fassung nur aus einer Datei `VERSION`.
 * Das Artefakt bringt keine mit, also stand danach überall „Fassung unbekannt":
 * im Spiegel, in der Geräteakte und im Ordnernamen am Gerät. Die Zahl lag die
 * ganze Zeit in `arasul-release.json`, direkt neben dem Einstiegspunkt.
 */
const VERSION_FIELDS = ["fassung", "version", "produktversion", "stand", "release"];
const OPTION_PASSWORD = "--passwort";
const OPTION_NAME = "--name";
/** Mit oder ohne Sprachmodelle am Gerät. Ältere Fassungen kennen beide Schalter nicht. */
const OPTION_LOCAL_AI = "--mit-lokaler-ki";
const OPTION_NO_LOCAL_AI = "--ohne-lokale-ki";

/** Der Name der Datei, die am Gerät den Kit-Schlüssel ausstellt. */
const KEY_SCRIPT = "kit-schluessel.sh";

/**
 * Beim Packen bleiben die Beiwerkdateien von macOS draußen.
 *
 * `COPYFILE_DISABLE=1` hält `tar` davon ab, die erweiterten Attribute einer
 * Datei als zweite Datei `._name` mitzuschreiben. `--exclude` fängt die, die
 * schon auf der Platte liegen. Am 28.08.2026 kamen so 1124 Dateien `._*` mit
 * dem Artefakt an das Gerät, und Traefik stieg an `dynamic/._middlewares.yml`
 * aus: eine Datei, die niemand geschrieben hat, hielt die ganze Installation an.
 */
export const APPLEDOUBLE = "._*";
export const packEnv = () => ({ ...process.env, COPYFILE_DISABLE: "1" });

/**
 * Steuerzeichen des Terminals: Farbe, Fettdruck, Cursor, Fenstertitel.
 *
 * Sie kommen vor dem Maskieren heraus. Der Installer druckt den Kit-Schlüssel
 * fett, als `ESC[1m` direkt davor, und das `m` davor ist ein Wortzeichen: die
 * Wortgrenze vor `aras_` fiel weg, die Maske griff nicht, und am 25.09.2026 stand
 * der Schlüssel am Orin im Klartext zwei Zeilen unter dem Satz, dass sein
 * Klartext nicht angezeigt wird. Die Farbe ist dabei das Einzige, was verloren
 * geht, und die trägt nichts, was der Mensch lesen muss.
 */
const ANSI = /\x1B(?:\[[0-9;?]*[ -\/]*[@-~]|\][^\x07\x1B]*(?:\x07|\x1B\\)|[@-Z\\-_])/g;

export function stripAnsi(text) {
  return String(text || "").replace(ANSI, "");
}

/** Ein Kit-Schlüssel, so wie das Gerät ihn schreibt. Nach dem Entfernen der Steuerzeichen. */
const KEY_PATTERN = /\baras_[A-Za-z0-9_-]{4,}/g;

/** Der Wiederherstellungscode der Sicherungen, Gruppen zu vier. Er öffnet jede Sicherung und gehört in keinen Chat. */
const RECOVERY_PATTERN = /\b[A-Z0-9]{4}(?:-[A-Z0-9]{4}){5,}\b/g;

/** Nennt der Installer einen Wiederherstellungscode, dann die Datei am Gerät, in der er steht, sonst `null`. */
export function recoveryFileFrom(text) {
  const plain = stripAnsi(text);
  if (!/^\s*Wiederherstellungscode\b/m.test(plain)) return null;
  return (plain.match(/steht auch in (\S+)/) || [])[1] || null;
}

/** Alle Kit-Schlüssel in einem Text, auch fett oder farbig gedruckte. Nur zum Weiterreichen, nie zum Zeigen. */
export function findKeys(text) {
  return [...new Set(stripAnsi(text).match(KEY_PATTERN) || [])];
}

/**
 * Nichts, was wie ein Schlüssel oder ein Passwort aussieht, geht in eine
 * Ausgabe oder ein Protokoll. `--passwort` steht im Aufruf des Installers, und
 * der Aufruf wird angezeigt, damit der Mensch mitliest.
 *
 * `secrets` sind Werte, die dieser Lauf selbst kennt: das gewürfelte
 * Startpasswort steht in keiner erkennbaren Form, es sieht aus wie beliebiger
 * Text. Wer es hier hineingibt, bekommt es auch dann maskiert, wenn der
 * Installer es allein auf eine Zeile schreibt.
 */
export function scrub(text, secrets = []) {
  let out = stripAnsi(text)
    .replace(KEY_PATTERN, "aras_…")
    .replace(RECOVERY_PATTERN, "…")
    .replace(new RegExp(`(${OPTION_PASSWORD}\\s+)('[^']*'|"[^"]*"|\\S+)`, "g"), "$1…");
  for (const secret of secrets) {
    if (typeof secret !== "string" || secret.length < 4) continue;
    out = out.split(secret).join("…");
  }
  return out;
}

/**
 * Ein Strom, der mitgelesen und dabei maskiert wird.
 *
 * Der Fremdtest am 28.08.2026 sah den Kit-Schlüssel im Klartext auf dem
 * Bildschirm: der Installer druckt ihn in seine Erstausgabe, und das Kit reichte
 * diese Ausgabe unverändert durch. Danach schrieb es „Klartext wird nicht
 * angezeigt", und das stimmte in dem Moment schon nicht mehr.
 *
 * Maskiert wird zeilenweise, denn ein Geheimnis kann über zwei Stücke des Stroms
 * verteilt ankommen. Ein angefangenes Stück wird trotzdem sofort gezeigt, solange
 * daraus kein Geheimnis mehr werden kann: sonst bliebe die Frage des Installers
 * nach dem sudo-Passwort unsichtbar, bis jemand blind Enter drückt.
 *
 * Was an Kit-Schlüsseln vorbeikam, merkt sich der Masker (`keys()`). Der
 * Installer legt einen an, und das Kit übernimmt ihn, statt einen zweiten
 * danebenzulegen.
 */
export function createMasker(secrets = []) {
  const known = secrets.filter((value) => typeof value === "string" && value.length >= 4);
  const seen = new Set();
  let carry = "";

  /** Kann aus diesem Rest noch ein Geheimnis werden? Dann wartet er auf mehr. */
  const growing = (raw) => {
    // Ein halbes Steuerzeichen am Ende: erst wenn es ganz ist, weiß man, ob ein
    // Schlüssel dahinter beginnt.
    if (/\x1B(\[[0-9;?]*[ -\/]*|\][^\x07\x1B]*)?$/.test(raw)) return true;
    const tail = stripAnsi(raw);
    if (/(^|[^A-Za-z0-9_-])a(r(a(s(_[A-Za-z0-9_-]*)?)?)?)?$/.test(tail)) return true;
    if (/(^|[^A-Za-z0-9-])[A-Z0-9]{1,4}(-[A-Z0-9]{0,4})*$/.test(tail)) return true;
    return known.some((secret) => {
      for (let length = 1; length < secret.length; length++) {
        if (tail.endsWith(secret.slice(0, length))) return true;
      }
      return false;
    });
  };

  const mask = (text) => {
    for (const key of findKeys(text)) seen.add(key);
    return scrub(text, known);
  };

  return {
    /** Was von diesem Stück jetzt schon gezeigt werden darf, maskiert. */
    push(chunk) {
      carry += String(chunk);
      let out = "";
      const cut = carry.lastIndexOf("\n");
      if (cut >= 0) {
        out = mask(carry.slice(0, cut + 1));
        carry = carry.slice(cut + 1);
      }
      if (carry && !growing(carry)) {
        out += mask(carry);
        carry = "";
      }
      return out;
    },
    /** Der Rest am Ende. Danach ist nichts mehr zurückgehalten. */
    flush() {
      const rest = carry ? mask(carry) : "";
      carry = "";
      return rest;
    },
    /** Die Kit-Schlüssel, die im Klartext vorbeikamen. Nie gezeigt, nur weitergereicht. */
    keys() {
      return [...seen];
    },
  };
}

/**
 * Was der Installer nicht konnte.
 *
 * Am 28.08.2026 lief „SSH-Hardening fehlgeschlagen" und „Firewall-Setup
 * fehlgeschlagen (nicht kritisch), must be run as root" durch das Kit, ohne dass
 * es sie noch einmal genannt hätte. Sie standen irgendwo in mehreren hundert
 * Zeilen Installerausgabe, und das Gerät ging danach als fertig durch.
 *
 * Gesucht wird nach den Worten, mit denen ein Installer eine Absage schreibt.
 * Das Kit deutet sie nicht: es sammelt die Zeilen und legt sie am Ende noch
 * einmal hin. Eine Zeile zu viel ist besser als eine verschwiegene.
 */
const TROUBLE =
  /(fehlgeschlagen|schlug fehl|nicht kritisch|übersprungen|uebersprungen|konnte nicht|verweigert|warnung|warning|failed|failure|skipped|skipping|not critical|must be run as root|permission denied|no such file)/i;

/**
 * Eine Absage sagt, dass ein Schritt nicht stattgefunden hat. Eine Warnung sagt,
 * dass etwas auffiel. Beides kommt in die Liste, die Absagen zuerst: wenn
 * abgeschnitten werden muss, faellt die Warnung und nicht die Absage.
 */
const REFUSAL =
  /(fehlgeschlagen|schlug fehl|nicht kritisch|übersprungen|uebersprungen|konnte nicht|verweigert|failed|failure|skipped|skipping|not critical|must be run as root|permission denied|no such file)/i;

/**
 * Der Schluessel, an dem zwei Zeilen als dieselbe gelten. Der Installer schreibt
 * dieselbe Warnung mit einem Zeitstempel davor, und ohne diesen Schritt steht
 * sie achtmal in der Liste und draengt heraus, worauf es ankommt.
 */
function troubleKey(line) {
  return line
    .replace(/\btime="[^"]*"\s*/g, "")
    .replace(/\b\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(\.\d+)?([+-]\d{2}:?\d{2}|Z)?/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/**
 * Zeilen mit einem dieser Worte, die trotzdem nichts melden. Auf einem frischen Ubuntu standen elf davon
 * in der Liste und drängten die zwei hinaus, die etwas sagen (K53): das Paket fail2ban übersetzt beim
 * Einrichten seine eigenen Tests, und Python druckt zu jeder Auffälligkeit Ort und Quellzeile. Und eine
 * Zeile, die nur zählt („Warnings: 0“), sagt nicht, was war: die gezählte Warnung steht für sich.
 */
const PYTHON_NOTE = /\.py:\d+: \w*Warning: /;
const ONLY_COUNTS = /^\W*(?:configuration has )?(?:\d+ warning\(?s?\)?(?: found)?|warnings\s*:\s*\d+|(?:failed|failures|skipped)\s*:\s*0(?: checks)?)\W*$/i;

/** Steht in der Liste ein Schritt, der nicht stattfand, oder nur, was dem Installer auffiel? */
export const refused = (lines) => (lines || []).some((line) => REFUSAL.test(line));

export function troubles(text, { limit = 12 } = {}) {
  const refusals = [];
  const warnings = [];
  const seen = new Set();
  let quoted = false;
  for (const raw of String(text || "").split(/\r?\n/)) {
    // Farbcodes sind keine Worte: sie stehen dem Lesen im Weg und sonst nichts.
    const line = scrub(raw)
      .replace(/\x1B\[[0-9;]*m/g, "")
      .replace(/\s+/g, " ")
      .trim();
    // Nach dem Hinweis von Python kommt die Quellzeile, um die es geht, und sonst nichts.
    const isQuote = quoted;
    quoted = PYTHON_NOTE.test(line);
    if (isQuote || quoted || ONLY_COUNTS.test(line)) continue;
    if (!line || !TROUBLE.test(line)) continue;
    const key = troubleKey(line);
    if (seen.has(key)) continue;
    seen.add(key);
    (REFUSAL.test(line) ? refusals : warnings).push(line);
  }
  const found = [...refusals, ...warnings];
  if (found.length <= limit) return found;
  // Abgeschnitten wird gesagt, nicht verschwiegen: sonst sieht die Liste
  // vollstaendig aus und ist es nicht.
  const rest = found.length - limit;
  return [
    ...found.slice(0, limit),
    t(
      `and ${rest} more lines of the same kind, in the installer's output`,
      `und ${rest} weitere Zeilen dieser Art, in der Ausgabe des Installers`
    ),
  ];
}

/**
 * Der SSH-Port, den der Installer nach seiner Härtung meldet.
 *
 * Gelingt die Härtung, liegt SSH danach auf einem anderen Port, und das Kit
 * klopft beim nächsten Befehl auf den alten und steht vor einer Wand. Der
 * Installer sagt es in einer Zeile für eine Maschine, `ARASUL_SSH_PORT=<port>`,
 * gelesen bei `sshd -T` nach der Härtung (`scripts/security/haerten.sh`, J35).
 * Die Zeile steht auch da, wenn sich nichts geändert hat. Gilt die letzte,
 * falls sie mehrfach kommt. Was kein Port ist, ist keine Auskunft: `null`.
 */
const SSH_PORT_LINE = /^\s*ARASUL_SSH_PORT=(\d{1,5})\s*$/;

export function sshPortFrom(text) {
  let port = null;
  for (const raw of String(text || "").split(/\r?\n/)) {
    const found = raw.replace(/\x1B\[[0-9;]*m/g, "").match(SSH_PORT_LINE);
    if (!found) continue;
    const number = Number(found[1]);
    if (number >= 1 && number <= 65535) port = String(number);
  }
  return port;
}

/**
 * Legt eine laufende SSH-Aufrufzeile auf den neuen Port um, an Ort und Stelle.
 * Alles, was danach mit derselben Zeile ans Gerät geht, die zweite Prüfung, der
 * Kit-Schlüssel, die Freischaltung, geht über den Port, den das Gerät gemeldet
 * hat. Zurück kommt der alte Port, wenn umgelegt wurde, sonst `null`.
 */
export function movePort(sshArgs, port) {
  const at = sshArgs.indexOf("-p");
  if (!port || at < 0 || sshArgs[at + 1] === String(port)) return null;
  const before = sshArgs[at + 1];
  sshArgs[at + 1] = String(port);
  return before;
}

/**
 * Kommt man per Schlüssel aufs Gerät? Gefragt, bevor der Installer härtet.
 *
 * Die Härtung (`scripts/security/haerten.sh`) lässt danach nur noch die
 * Anmeldung mit Schlüssel zu. Wer bisher per Passwort aufs Gerät kam, sperrt
 * sich mit der Installation aus. Dass das Kit selbst verbunden ist, beweist das
 * nicht: `BatchMode` verbietet zwar die Passwortfrage, aber eine offene, mit
 * Passwort angemeldete Master-Sitzung (`ControlMaster` in `~/.ssh/config`)
 * trägt jede weitere Verbindung mit. Der Versuch hier lässt darum nur den
 * Schlüssel zu und öffnet eine eigene Verbindung. SSH nimmt je Option den
 * ersten Wert, also stehen diese vor der Aufrufzeile des Kits.
 */
export const KEY_ONLY = [
  "-o", "PreferredAuthentications=publickey",
  "-o", "PasswordAuthentication=no",
  "-o", "KbdInteractiveAuthentication=no",
  "-o", "ControlMaster=no",
  "-o", "ControlPath=none",
];

export function keyLogin(sshArgs, { run = spawnSync } = {}) {
  const probe = run("ssh", [...KEY_ONLY, ...sshArgs, "true"], { encoding: "utf8" });
  const message = String(probe.stderr || "").trim().split("\n").slice(-1)[0] || "";
  return { ok: probe.status === 0, message };
}

/**
 * Die zwei Schalter, mit denen die Härtung ausbleibt.
 *
 * `scripts/security/haerten.sh` liest `ENABLE_SSH_HARDENING` und
 * `ENABLE_FIREWALL` aus der Umgebung vor der `.env`, und der Einstiegspunkt
 * reicht seine Umgebung an den Bootstrap weiter. Bis 0.34.0 hatte das Kit keinen
 * Weg dorthin: am Orin lag SSH nach einem Durchlauf sieben Minuten auf dem neuen
 * Port, ohne dass vorher jemand gefragt worden wäre. Ein Kunde, dessen andere
 * Dienste Port 22, die Anmeldung mit Passwort oder offene Ports brauchen, verlor
 * so ohne Vorwarnung den Zugang. `--keep-ssh` setzt beide auf false.
 */
export const KEEP_SSH_ENV = ["ENABLE_SSH_HARDENING=false", "ENABLE_FIREWALL=false"];

/** Wo das Artefakt die Härtung beschreibt, relativ zum Spiegel. */
const HARDENING_FILE = "scripts/security/haerten.sh";

/**
 * Auf welchen Port die Härtung SSH legt, gelesen aus dem Artefakt.
 *
 * Die Zahl steht im Kit nicht: sie ist ein Wert des Produkts und wandert mit
 * ihm. Gelesen wird die Vorgabe in `haerten.sh`, `env_wert SSH_PORT <zahl>`.
 * Steht sie dort nicht, gibt es keine Zahl, und die Ansage sagt „ein anderer
 * Port" statt einer geratenen.
 */
export function hardeningPort(dir = mirrorDir()) {
  const file = join(dir, HARDENING_FILE);
  if (!existsSync(file)) return null;
  const found = readFileSync(file, "utf8").match(/env_wert\s+SSH_PORT\s+(\d{1,5})\b/);
  return found ? { port: found[1], source: HARDENING_FILE } : null;
}

/**
 * Der Satz vor der Installation: was die Härtung tut, und wie sie ausbleibt.
 *
 * `port` ist die Auskunft aus `hardeningPort`, oder `null`. Mit `keepSsh` sagt
 * der Satz, was stattdessen bleibt, denn auch das ist eine Entscheidung mit
 * Folgen: kein Schlüsselzwang und keine Firewall am Gerät.
 */
export function hardeningNotice({ keepSsh = false, port = null, rented = false } = {}) {
  if (keepSsh) {
    return t(
      "SSH stays as it is (--keep-ssh): the installer gets ENABLE_SSH_HARDENING=false and ENABLE_FIREWALL=false, " +
        "so port, password login and open ports stay unchanged, and the device gets no firewall. " +
        "Harden later along .ara/knowledge/remote-access.md.",
      "SSH bleibt, wie es ist (--keep-ssh): der Installer bekommt ENABLE_SSH_HARDENING=false und ENABLE_FIREWALL=false, " +
        "Port, Anmeldung mit Passwort und offene Ports bleiben unverändert, und das Gerät bekommt keine Firewall. " +
        "Härten später nach .ara/knowledge/remote-access.de.md."
    );
  }
  const where = port
    ? t(`to port ${port.port} (${port.source})`, `auf Port ${port.port} (${port.source})`)
    : t("to another port", "auf einen anderen Port");
  if (rented) {
    return t(
      `The installer hardens the server: SSH moves ${where}, only a key gets in afterwards, and a firewall closes every other port to the internet. Arasul answers only in the private network.`,
      `Der Installer härtet den Server: SSH wandert ${where}, danach kommt nur noch ein Schlüssel herein, und eine Firewall schließt jeden anderen Port zum Internet. Arasul antwortet nur im privaten Netz.`
    );
  }
  return t(
    `The installer hardens the device when it has sudo without a password: SSH moves ${where}, only a key gets in ` +
      "afterwards, and a firewall closes every port but SSH, web and the device's own services. " +
      "Whoever needs port 22, a password login or other open ports on the device leaves it out with --keep-ssh.",
    `Der Installer härtet das Gerät, wenn er sudo ohne Passwort hat: SSH wandert ${where}, danach kommt nur noch ` +
      "ein Schlüssel herein, und eine Firewall schließt jeden Port außer SSH, Web und den Diensten des Geräts. " +
      "Wer am Gerät Port 22, die Anmeldung mit Passwort oder andere offene Ports braucht, lässt sie mit --keep-ssh aus."
  );
}

/**
 * Was der Installer über das Standardmodell sagt.
 *
 * Seit dem 25.09.2026 holt der Bootstrap das Standardmodell selbst, im
 * Hintergrund, und schreibt eine Zeile dazu (`standardmodell_holen` in
 * `./arasul`). Bis 0.34.0 sagte das Kit zwölf Zeilen darunter, auf einem frisch
 * installierten Gerät liege kein Modell, und schickte den Menschen in die
 * Oberfläche, einen zweiten Download anzustoßen. Jetzt liest es die Zeile.
 * Welches Modell es ist, steht in ihr, nicht im Kit.
 *
 * Zurück: `{ state: "background" | "present" | "skipped", model, log, line }`,
 * oder `null`, wenn der Installer nichts dazu gesagt hat.
 */
export function modelFrom(text) {
  let found = null;
  for (const raw of stripAnsi(text).split(/\r?\n/)) {
    const line = raw.replace(/\s+/g, " ").trim();
    let match = line.match(/Standardmodell (\S+) wird im Hintergrund geholt\b(?:.*?tail -f (\S+))?/);
    if (match) {
      found = { state: "background", model: match[1], log: match[2] || null, line };
      continue;
    }
    match = line.match(/Standardmodell (\S+) liegt schon am Ger(?:ae|ä)t/);
    if (match) {
      found = { state: "present", model: match[1], log: null, line };
      continue;
    }
    if (/Standardmodell wird nicht geholt/.test(line)) found = { state: "skipped", model: null, log: null, line };
  }
  return found;
}

/**
 * Hat der Installer abgebrochen, weil schon Daten des Projekts am Gerät liegen?
 *
 * Durchlauf 3, 26.09.2026: zwei Volumes lagen da, der Installer stieg mit
 * Rückgabe 1 aus und nannte selbst zwei Wege, das alte Verzeichnis übernehmen
 * oder das Gerät leeren. Das Kit sah danach nur den liegengebliebenen Ordner
 * und riet zu --despite-traces, das an den Volumes nichts ändert: der Installer
 * prüft sie selbst und bricht wieder ab. Die Wege stehen in seinen Zeilen,
 * nicht im Kit, also werden sie von dort gelesen und wörtlich weitergegeben.
 *
 * Zurück: `{ project, volumes, ways, lines }` oder `null`. `ways` sind die
 * Zeilen, in denen der Installer nach einem Doppelpunkt einen Befehl nennt.
 */
export function existingData(text) {
  const lines = stripAnsi(text)
    .split(/\r?\n/)
    .map((raw) => raw.replace(/\s+$/, ""));
  const start = lines.findIndex((line) => /Daten des Projekts|data of the project/i.test(line));
  if (start < 0) return null;
  const project = (lines[start].match(/(?:Daten des Projekts|data of the project)\s+(\S+?):?$/i) || [])[1] || null;
  const block = [];
  const volumes = [];
  for (const raw of lines.slice(start + 1, start + 30)) {
    const line = raw.replace(/^\s*\[[A-Z]+\]\s?/, "");
    const bare = line.trim();
    // Ohne Vorsilbe und als einzelnes Wort: ein Volume aus der Liste.
    if (!/^\s*\[[A-Z]+\]/.test(raw) && /^\S+$/.test(bare)) {
      volumes.push(bare);
      continue;
    }
    // Die erste Zeile, die weder Liste noch Fehlermeldung ist, schließt den Block.
    if (!/^\s*\[[A-Z]+\]/.test(raw)) break;
    block.push(bare);
  }
  const ways = block
    .map((line) => line.match(/^(.*?):\s{2,}(\S.*)$/))
    .filter(Boolean)
    .map((m) => ({ label: m[1].trim(), command: m[2].trim() }));
  return { project, volumes, ways, lines: [lines[start].replace(/^\s*\[[A-Z]+\]\s?/, "").trim(), ...block.filter(Boolean)] };
}

// --- Der Spiegel -------------------------------------------------------------

export function mirrorState() {
  const file = join(mirrorDir(), "STATE.json");
  if (!existsSync(file)) return null;
  try {
    const state = JSON.parse(readFileSync(file, "utf8"));
    // Ein Spiegel, der vor dieser Fassung des Kits geholt wurde, trägt in seinem
    // Stand keine Zahl. Im Artefakt steht sie trotzdem, und dann gilt sie.
    return state.version ? state : { ...state, version: releaseVersion() };
  } catch {
    return null;
  }
}

/**
 * Holt das Artefakt. Der Aufruf geht über `mirror.mjs`, damit das Token nur an
 * einer einzigen Stelle im Kit gelesen wird und nirgends durch einen zweiten
 * Prozess wandert.
 */
export function fetchMirror() {
  const run = spawnSync("node", [join(ROOT, ".ara", "tools", "mirror.mjs"), "--refresh"], {
    encoding: "utf8",
  });
  const output = `${run.stdout || ""}${run.stderr || ""}`.trim();
  if (run.status !== 0) return { ok: false, message: output };
  return { ok: true, message: output, state: mirrorState() };
}

/** Der erste Wert unter einem der genannten Feldnamen, egal wie tief er liegt. */
function pickField(node, fields, depth = 0) {
  if (typeof node === "string" || typeof node === "number") {
    const value = String(node).trim();
    return value && !value.includes("\n") ? value : null;
  }
  if (!node || typeof node !== "object" || depth > 2) return null;
  for (const field of fields) {
    if (!(field in node)) continue;
    const found = pickField(node[field], fields, depth + 1);
    if (found) return found;
  }
  return null;
}

/** Was in `arasul-release.json` steht, oder null. Das Kit deutet es nicht, es liest. */
export function releaseData(dir = mirrorDir()) {
  const file = join(dir, RELEASE_FILE);
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

/** Die Fassung, die das Artefakt selbst nennt. Nicht geraten, gelesen. */
export function releaseVersion(dir = mirrorDir()) {
  return pickField(releaseData(dir), VERSION_FIELDS) || null;
}

/**
 * Sagt das geholte Artefakt, wie es installiert wird?
 *
 * Die Antwort ist immer beides wert: `{ ok: true, file }` mit dem Einstiegspunkt,
 * oder `{ ok: false, reason }` mit dem Satz, den der Mensch lesen soll. Geraten
 * wird nichts, weder ein Dateiname, wenn `arasul-release.json` fehlt, noch ein
 * Weg, wenn die dort genannte Datei im Artefakt nicht liegt.
 */
export function installerEntry() {
  if (!existsSync(join(mirrorDir(), RELEASE_FILE))) {
    return { ok: false, reason: t(`No ${RELEASE_FILE} lies in the artifact.`, `Im Artefakt liegt kein ${RELEASE_FILE}.`) };
  }
  const data = releaseData();
  if (!data) {
    return { ok: false, reason: t(`${RELEASE_FILE} is not readable.`, `${RELEASE_FILE} ist nicht lesbar.`) };
  }
  const named = pickField(data, ENTRY_FIELDS);
  if (!named) {
    return {
      ok: false,
      reason: t(
        `${RELEASE_FILE} names no entry point. Searched under: ${ENTRY_FIELDS.join(", ")}.`,
        `${RELEASE_FILE} nennt keinen Einstiegspunkt. Gesucht wurde unter: ${ENTRY_FIELDS.join(", ")}.`
      ),
    };
  }
  const file = named.replace(/^\.\//, "");
  if (file.startsWith("/") || file.split("/").includes("..")) {
    return {
      ok: false,
      reason: t(
        `${RELEASE_FILE} names "${named}", and that points out of the artifact.`,
        `${RELEASE_FILE} nennt "${named}", und das zeigt aus dem Artefakt heraus.`
      ),
    };
  }
  if (!existsSync(join(mirrorDir(), file))) {
    return {
      ok: false,
      reason: t(
        `${RELEASE_FILE} names "${named}", but that file does not lie in the artifact.`,
        `${RELEASE_FILE} nennt "${named}", diese Datei liegt aber nicht im Artefakt.`
      ),
    };
  }
  return { ok: true, file, release: data };
}

// --- Docker Compose -------------------------------------------------------------

/**
 * Docker Compose ab 5 gibt die Angaben eines Dienstes in anderer Reihenfolge aus, und eine Prüfung im
 * Installer sucht nur in den ersten Zeilen. Gemessen am 31.12.2026: Arasul 0.11.0 bricht mit Compose
 * 5.8.1 jedes Mal ab, „metrics-collector must depend on postgres-db“, und läuft mit 2.40.3 durch.
 * get.docker.com liefert die neueste. Signierte Dateien fasst das Kit nicht an, also nimmt es dann
 * die jüngste 2er-Fassung aus derselben Paketquelle. Seit Arasul 0.12.1 gibt es die Stelle nicht mehr:
 * dann bleibt Compose, wie Docker es liefert, und nichts hält an.
 */
export const composeTooNew = (version) => Number((String(version || "").match(/^v?(\d+)\./) || [])[1]) >= 5;

export const COMPOSE_2 =
  'als=""; [ "$(id -u)" = 0 ] || als=sudo; ' +
  "if docker compose version --short 2>/dev/null | grep -qE '^v?([5-9]|[1-9][0-9]+)[.]' && command -v apt-cache >/dev/null 2>&1; then " +
  "v=\"$(apt-cache madison docker-compose-plugin | awk '{print $3}' | grep '^2[.]' | head -1)\"; " +
  '[ -z "$v" ] || $als apt-get -o DPkg::Lock::Timeout=300 install -y -qq --allow-downgrades docker-compose-plugin="$v"; fi';

/**
 * Braucht das geholte Artefakt Compose aus der 2er-Reihe? Gelesen an der Stelle selbst, nicht an der
 * Nummer der Fassung. Ohne Spiegel heißt es Nein: `--install arasul` holt ihn, sieht noch einmal nach
 * und hält mit dem Weg heraus an, bevor etwas aufs Gerät geht.
 */
export function needsCompose2(dir = mirrorDir()) {
  const check = join(dir, "scripts", "validate", "validate-dependencies.sh");
  return existsSync(check) && /grep -A 30 "\^ {2}metrics-collector:"/.test(readFileSync(check, "utf8"));
}

/** Hält das geholte Artefakt mit dieser Compose-Fassung an? Dann der Satz dazu, sonst `null`. */
export function composeTrap(version, call, dir = mirrorDir()) {
  if (!composeTooNew(version) || !needsCompose2(dir)) return null;
  return t(
    `Docker Compose ${version} on this device is newer than this version of Arasul can deal with: its installer would stop in the middle. Nothing was changed on the device. Take the version before it from the same source, after a confirmation: ${call} --install docker. Then the same command again.`,
    `Docker Compose ${version} an diesem Gerät ist neuer, als diese Fassung von Arasul verträgt: ihr Installer bräche mittendrin ab. Am Gerät wurde nichts verändert. Die Fassung davor aus derselben Quelle nehmen, nach Bestätigung: ${call} --install docker. Danach derselbe Befehl noch einmal.`
  );
}

/**
 * Kennt der Installer des geholten Artefakts den Schalter für lokale KI?
 *
 * Gelesen, nicht angenommen: eine ältere Fassung weist einen unbekannten Schalter ab, und ohne
 * ihn verlangt sie eine NVIDIA-Grafik. Zurück kommt der Schalter für den Aufruf, `null`, wenn
 * keiner nötig ist, oder der Satz, warum es nicht geht.
 */
export function localAiOption(entry, localAi, dir = mirrorDir()) {
  const text = readFileSync(join(dir, entry.file), "utf8");
  const option = localAi ? OPTION_LOCAL_AI : OPTION_NO_LOCAL_AI;
  if (text.includes(option)) return { ok: true, option };
  if (localAi) return { ok: true, option: null };
  return {
    ok: false,
    reason: t(
      `This version of Arasul cannot be installed without language models yet: its installer does not know ${option}. ` +
        "Nothing was changed on the device. The code stays stored; the same command works as soon as the portal delivers a newer version.",
      `Diese Fassung von Arasul lässt sich noch nicht ohne Sprachmodelle installieren: ihr Installer kennt ${option} nicht. ` +
        "Am Gerät wurde nichts verändert. Der Code bleibt hinterlegt; derselbe Befehl geht, sobald das Portal eine neuere Fassung liefert."
    ),
  };
}

/** Ein Wert für die Shell am Gerät, in einfachen Anführungszeichen. */
function quote(value) {
  return `'${String(value).replace(/'/g, `'\\''`)}'`;
}

/**
 * Der Aufruf am Gerät, so wie das Artefakt ihn dokumentiert.
 *
 * `--passwort` und `--name` sind keine Höflichkeit: **nur dieser Aufruf** legt
 * am Gerät Netzname, Fassung, Startpasswort und die Erstausgabe an. Wer den
 * Einstiegspunkt ohne sie ruft, bekommt ein Gerät ohne Zugang.
 *
 * Zurück kommen zwei Fassungen desselben Befehls: eine zum Ausführen und eine
 * zum Anzeigen. `more` sind die Schalter eines gemieteten Servers (`accessOptions` in
 * lib/access.mjs), bei jedem anderen Gerät leer. Der Mensch soll mitlesen können, ohne dass das Startpasswort
 * über den Bildschirm und in die Geräteakte wandert.
 */
export function installCommand(entry, { password, netName, keepSsh = false, option = null, more = [] } = {}) {
  const parts = [...(keepSsh ? KEEP_SSH_ENV : []), `./${entry.file}`];
  if (password) parts.push(OPTION_PASSWORD, quote(password));
  if (netName) parts.push(OPTION_NAME, quote(netName));
  if (option) parts.push(option);
  parts.push(...more);
  const command = parts.join(" ");
  return { command, shown: scrub(command) };
}

// --- Das Startpasswort --------------------------------------------------------

/**
 * Nimmt der Installer dieses Startpasswort an?
 *
 * Die Regel steht in `validate_password` seines Einrichtungsskripts und ist von 0.1.0 bis 0.24.0
 * Wort für Wort dieselbe: acht Zeichen, ein Großbuchstabe, ein Kleinbuchstabe, eine Ziffer, nur
 * A-Z, a-z und 0-9. Was sie nicht erfüllt, weist er ohne ein Wort ab: er endet bei
 * „Administrator-Konto“. Darum prüft das Kit vorher selbst.
 */
export function startPasswordFits(value) {
  const text = String(value ?? "");
  return text.length >= 8 && /[A-Z]/.test(text) && /[a-z]/.test(text) && /[0-9]/.test(text);
}

/**
 * Würfelt ein Startpasswort, das der Installer annimmt.
 *
 * Passt eine Ziehung nicht, wird sie ganz verworfen und neu gezogen. Es wird kein Zeichen ersetzt
 * oder angehängt: so bleibt jedes passende Passwort gleich wahrscheinlich. Das Verwerfen kostet
 * weniger als ein Hundertstel Bit, und die 21 Bytes (168 Bit) liegen über den 18 von früher.
 * base64url, damit kein Zeichen darin die Shell am Gerät beschäftigt.
 */
export function rollStartPassword(random = randomBytes) {
  for (let draw = 0; draw < 1000; draw += 1) {
    const password = random(21).toString("base64url");
    if (startPasswordFits(password)) return password;
  }
  // Tausend Fehlgriffe hintereinander sind kein Pech, sondern ein kaputter Zufall.
  throw new Error(t("This computer's random generator does not work.", "Der Zufallsgenerator dieses Rechners arbeitet nicht."));
}

/**
 * Liest am Gerät, ob dort schon ein Konto entstanden sein kann. Ändert nichts.
 *
 * Das Konto steht in der Datenbank, also in ihrem Volume, auch wenn nichts läuft. Die `.env` schreibt
 * der Installer erst, nachdem er das Startpasswort angenommen hat; liegt sie da, gilt ihres.
 */
const ACCOUNT_PROBE = `
for d in /opt/arasul "$HOME/arasul" "$HOME"/arasul-* "$(sed -n 1p "$HOME/.arasul/installation" 2>/dev/null)"; do
  [ -n "$d" ] && [ -e "$d/.env" ] && echo "@found=$d/.env"
done
if command -v docker >/dev/null 2>&1; then
  if v="$(docker volume ls -q 2>/dev/null)" || v="$(sudo -n docker volume ls -q 2>/dev/null)"; then
    printf '%s\\n' "$v" | grep -E '(^|_)arasul-postgres$' | sed 's/^/@found=/'
  else
    echo @unread=docker
  fi
fi
echo @done=ja
`;

/**
 * Kann am Gerät schon ein Konto mit einem Passwort entstanden sein?
 *
 * `state` ist `none` (sicher keines), `there` (Spuren davon, `found` nennt sie) oder `unknown`.
 * Ersetzt wird ein abgelegtes Passwort nur bei `none`.
 */
export function accountOnDevice(sshArgs, transport) {
  const run = runRemote(sshArgs, transport, "sh -s", { input: ACCOUNT_PROBE });
  const lines = run.stdout.split(/\r?\n/);
  const found = [...new Set(lines.filter((line) => line.startsWith("@found=")).map((line) => line.slice(7).trim()))];
  if (found.length) return { state: "there", found };
  const read = run.status === 0 && lines.includes("@done=ja") && !lines.includes("@unread=docker");
  return { state: read ? "none" : "unknown", found };
}

// --- Am Gerät ----------------------------------------------------------------

/**
 * Ein Befehl am Gerät. `interactive` reicht Ein- und Ausgabe durch, damit der
 * Installer nach dem sudo-Passwort fragen kann und der Mensch mitliest.
 */
export function runRemote(sshArgs, transport, command, { interactive = false, input } = {}) {
  const options = interactive ? { stdio: "inherit" } : { encoding: "utf8", ...(input === undefined ? {} : { input }) };
  const run =
    transport === "ssh"
      ? spawnSync("ssh", [...(interactive ? ["-t"] : []), ...sshArgs, command], options)
      : spawnSync("sh", ["-c", command], options);
  return { status: run.status, stdout: run.stdout || "", stderr: run.stderr || "" };
}

/**
 * Der Installer, mitgelesen statt durchgereicht.
 *
 * Er läuft minutenlang und will beobachtet werden, also geht seine Ausgabe
 * weiter auf den Bildschirm und seine Eingabe kommt weiter vom Terminal: der
 * Installer fragt nach dem sudo-Passwort, und dort sitzt ein Mensch. Anders als
 * vorher sieht das Kit die Ausgabe dabei selbst. Daraus folgen zwei Dinge, die
 * am 28.08.2026 beide gefehlt haben: der Kit-Schlüssel und das Startpasswort
 * werden maskiert, bevor sie über den Bildschirm gehen, und was der Installer
 * nicht konnte, steht danach noch einmal beisammen.
 *
 * Je Strom ein eigener Masker: stdout und stderr kommen unabhängig an, und ein
 * gemeinsamer Zwischenspeicher würde ihre halben Zeilen ineinander schieben.
 *
 * Zurück kommen auch die Kit-Schlüssel, die im Klartext vorbeikamen (`keys`),
 * für `settleDeployKey` und für nichts sonst, und der SSH-Port, den der
 * Installer nach der Härtung meldet (`sshPort`), oder `null`, und was er zum
 * Standardmodell sagt (`model`), oder `null`.
 */
export function runInstaller(sshArgs, transport, command, { secrets = [] } = {}) {
  return new Promise((done) => {
    const child =
      transport === "ssh"
        ? spawn("ssh", ["-t", ...sshArgs, command], { stdio: ["inherit", "pipe", "pipe"] })
        : spawn("sh", ["-c", command], { stdio: ["inherit", "pipe", "pipe"] });

    let output = "";
    const attach = (stream) => {
      const masker = createMasker(secrets);
      stream.setEncoding("utf8");
      stream.on("data", (chunk) => {
        const text = masker.push(chunk);
        if (!text) return;
        output += text;
        process.stdout.write(text);
      });
      return masker;
    };
    const maskers = [attach(child.stdout), attach(child.stderr)];

    const finish = (status) => {
      for (const masker of maskers) {
        const rest = masker.flush();
        if (!rest) continue;
        output += rest;
        process.stdout.write(rest);
      }
      done({
        status,
        output,
        troubles: troubles(output),
        sshPort: sshPortFrom(output),
        model: modelFrom(output),
        keys: maskers.flatMap((masker) => masker.keys()),
      });
    };
    child.on("close", finish);
    child.on("error", (error) => {
      output += `\n${error.message}`;
      finish(1);
    });
  });
}

/**
 * Schiebt einen Ordner an das Gerät und packt ihn dort aus.
 *
 * Ohne Angabe ist das der Spiegel: das ist der Weg, für den die Funktion
 * entstanden ist. `from` gibt es, weil derselbe Weg noch einmal gebraucht wird,
 * wenn eine App auf ein Gerät ohne Arasul geht: zwei Nachbauten
 * desselben Rohrs liefen auseinander, und der zweite wäre der ungetestete.
 */
export async function ship(sshArgs, transport, target = installTarget(mirrorState()?.version), from = mirrorDir()) {
  // Beide Seiten halten die Beiwerkdateien von macOS heraus: beim Packen, damit
  // sie gar nicht erst entstehen, und beim Auspacken, damit auch ein Artefakt
  // ohne sie ankommt, das schon welche mitbrachte.
  const unpack = `tar -xzf - --exclude '${APPLEDOUBLE}' -C ${target}`;
  if (transport !== "ssh") {
    // Hier in sh: ein Pfad mit Backslash wäre dort ein Escape, ein Laufwerksbuchstabe
    // mit Schrägstrich (C:/...) versteht die sh von Git unter Windows.
    const sh = (pfad) => (process.platform === "win32" ? String(pfad).replaceAll("\\", "/") : pfad);
    const run = spawnSync(
      "sh",
      ["-c", `mkdir -p ${sh(target)} && tar -czf - --exclude '${APPLEDOUBLE}' -C ${JSON.stringify(sh(from))} . | tar -xzf - --exclude '${APPLEDOUBLE}' -C ${sh(target)}`],
      { encoding: "utf8", env: packEnv() }
    );
    return { ok: run.status === 0, message: (run.stderr || "").trim() };
  }
  return new Promise((done) => {
    const pack = spawn("tar", ["-czf", "-", "--exclude", APPLEDOUBLE, "-C", from, "."], {
      stdio: ["ignore", "pipe", "pipe"],
      env: packEnv(),
    });
    const push = spawn("ssh", [...sshArgs, `mkdir -p ${target} && ${unpack}`], {
      stdio: ["pipe", "pipe", "pipe"],
    });
    let message = "";
    pack.stderr.on("data", (d) => (message += d));
    push.stderr.on("data", (d) => (message += d));
    pack.stdout.pipe(push.stdin);
    let offen = 2;
    let failed = false;
    const fertig = (code) => {
      if (code !== 0) failed = true;
      if (--offen === 0) done({ ok: !failed, message: message.trim() });
    };
    pack.on("close", fertig);
    push.on("close", fertig);
    pack.on("error", (error) => ((message += error.message), fertig(1)));
    push.on("error", (error) => ((message += error.message), fertig(1)));
  });
}

/**
 * Wo das Skript am Gerät liegt, das die Kit-Schlüssel führt.
 *
 * Gesucht wird die Datei, nicht ihr Pfad: wo das Repo der Plattform am Gerät
 * liegt, hängt davon ab, wie installiert wurde. Alle drei Handgriffe des Kits
 * (anlegen, auflisten, widerrufen) gehen durch dieselbe Datei, damit es keine
 * zweite Art gibt, an denselben Schlüsseln zu drehen.
 */
export function findKeyScript(sshArgs, transport) {
  const find = runRemote(
    sshArgs,
    transport,
    // Nur unter den Orten, an denen die Plattform liegen kann. Ein find über das
    // ganze Benutzerverzeichnis wäre auf einem vollen Gerät minutenlang unterwegs.
    // `arasul-*` ist der Ordner, in den das Kit selbst das Artefakt legt.
    `for d in "$HOME/arasul" "$HOME"/arasul-* /opt/arasul /arasul; do ` +
      `[ -d "$d" ] && find "$d" -maxdepth 5 -name ${KEY_SCRIPT} -type f 2>/dev/null | head -1; ` +
      `done`
  );
  // Die höchste Fassung gewinnt, wie bei lizenz-geraet.sh. Bis 0.85.0 galt der erste Fund, und am
  // 20.11.2026 war das am Orin der Ordner 0.8.16, dessen Skript den Bereich feedback:agent noch
  // nicht kannte, während 0.8.17 lief.
  const script = newestScript((find.stdout || "").trim().split("\n").filter(Boolean));
  if (script) return { ok: true, script };
  return {
    ok: false,
    message: t(
      `No ${KEY_SCRIPT} can be found on the device. It belongs to the platform: either no Arasul ` +
        "runs there, or the version is older than the deploy over the interface.",
      `Am Gerät ist kein ${KEY_SCRIPT} zu finden. Es gehört zur Plattform: entweder läuft dort ` +
        "kein Arasul, oder die Fassung ist älter als der Deploy über die Schnittstelle."
    ),
  };
}

/**
 * Eine Zeile der Liste, die das Gerät ausgibt.
 *
 * Gelesen wird so wenig wie möglich: der Präfix, weil daran der eigene
 * Schlüssel erkannt wird, und sonst nichts. **Die Zeile selbst bleibt, wie das
 * Gerät sie geschrieben hat.** Was in ihr steht, gehört dem Produkt, und ein
 * Kit, das sie neu setzt, zeigt beim nächsten Feld, das dazukommt, eine
 * veraltete Zeile mit dem Anschein von Genauigkeit.
 */
function keyLine(line, key) {
  const prefix = (line.match(/\baras_[A-Za-z0-9_-]+/) || [null])[0];
  if (!prefix) return null;
  return { prefix, line: line.replace(/\s+$/, ""), mine: Boolean(key) && key.startsWith(prefix) };
}

/**
 * Welche Kit-Schlüssel am Gerät liegen, und welcher davon dieser ist.
 *
 * Erkannt wird der eigene über den Präfix: er ist der Anfang des Schlüssels,
 * und der liegt in der Ablage. Über die Länge des Präfixes wird dabei nichts
 * angenommen, verglichen wird, was das Gerät nennt, mit dem Anfang dessen, was
 * hinterlegt ist. Zwei Schlüssel mit demselben Namen sind so trotzdem zu
 * unterscheiden, und ein fremder wird nie für den eigenen gehalten.
 */
export function listKeys(sshArgs, transport, key = null) {
  const found = findKeyScript(sshArgs, transport);
  if (!found.ok) return found;
  const run = runRemote(sshArgs, transport, `bash ${JSON.stringify(found.script)} liste`);
  if (run.status !== 0) {
    return {
      ok: false,
      message:
        scrub(`${run.stdout}\n${run.stderr}`.trim()) ||
        t("The device gave no list.", "Das Gerät hat keine Liste geliefert."),
    };
  }
  const keys = String(run.stdout)
    .split("\n")
    .map((line) => keyLine(line, key))
    .filter(Boolean);
  return { ok: true, script: found.script, keys, mine: keys.find((entry) => entry.mine) || null };
}

/**
 * Widerruft genau einen Schlüssel, benannt über seinen Präfix.
 *
 * Widerrufen heißt entwerten, nicht löschen: der Eintrag bleibt am Gerät stehen
 * und ist danach ungültig. Das ist der Weg zurück, den es nicht gibt, und
 * deshalb sagt das Werkzeug vorher, welchen es nimmt.
 */
/**
 * Die Laufzeit des Geraets redet dazwischen, und das gehoert nicht in den Beleg.
 *
 * Der Fremdtest am 29.08.2026 bekam mitten in den Nachweis des Widerrufs eine
 * `DeprecationWarning` von Node aus dem Container. Sie sagt nichts ueber den
 * Schluessel und nichts ueber das Geraet, sie sagt etwas ueber eine Bibliothek.
 * Herausgenommen wird nur, was erkennbar von der Laufzeit stammt; jede andere
 * Zeile bleibt stehen, auch eine, die niemand erwartet hat.
 */
function withoutRuntimeNoise(text) {
  return String(text || "")
    .split("\n")
    .filter((line) => !/^\(node:\d+\)/.test(line.trim()) && !/^\(Use `node /.test(line.trim()))
    .join("\n")
    .trim();
}

export function revokeKey(sshArgs, transport, prefix) {
  const found = findKeyScript(sshArgs, transport);
  if (!found.ok) return found;
  const run = runRemote(
    sshArgs,
    transport,
    `bash ${JSON.stringify(found.script)} widerrufen ${JSON.stringify(prefix)}`
  );
  const output = withoutRuntimeNoise(scrub(`${run.stdout}\n${run.stderr}`));
  if (run.status !== 0) {
    return { ok: false, message: output || t("The device refused.", "Das Gerät hat abgelehnt.") };
  }
  return { ok: true, script: found.script, output };
}

/**
 * Legt am Gerät einen Kit-Schlüssel an und gibt ihn genau einmal zurück.
 *
 * Die Ausgabe wird nicht ausgegeben und nicht protokolliert, sie enthält den
 * Schlüssel im Klartext.
 */
export function createKey(sshArgs, transport, name, scope = null) {
  const found = findKeyScript(sshArgs, transport);
  if (!found.ok) return found;
  const script = found.script;
  // Ohne Bereich legt das Skript einen Schlüssel für app:deploy an. Ein anderer Bereich (etwa
  // feedback:agent für die Rückmeldungen) steht als drittes Argument, wie das Skript es nimmt.
  const run = runRemote(
    sshArgs,
    transport,
    `bash ${JSON.stringify(script)} anlegen ${JSON.stringify(name)}${scope ? ` ${JSON.stringify(scope)}` : ""}`
  );
  if (run.status !== 0) {
    return {
      ok: false,
      message:
        scrub(`${run.stdout}\n${run.stderr}`.trim()) ||
        t("The device issued no key.", "Das Gerät hat keinen Schlüssel ausgestellt."),
    };
  }
  // Der Klartext steht auf der Zeile mit dem Wort Schlüssel, der Präfix auf der
  // darunter. Ohne die Beschriftung gilt der längere von beiden: ein Präfix ist
  // per Bauart kürzer als der Schlüssel, zu dem er gehört.
  const answer = stripAnsi(run.stdout);
  const tokens = findKeys(answer);
  if (!tokens.length) {
    return {
      ok: false,
      message: t("The device's answer contains no key.", "Die Antwort des Geräts enthält keinen Schlüssel."),
    };
  }
  const labelled = answer
    .split("\n")
    .find((line) => /schl(ü|ue)ssel/i.test(line) && /\baras_/.test(line));
  const key = labelled
    ? labelled.match(/\baras_[A-Za-z0-9_-]{4,}/)[0]
    : tokens.sort((a, b) => b.length - a.length)[0];
  // Der Präfix steht auf der Zeile „Praefix“ der Ausgabe. Über die Liste ist er nicht immer zu
  // finden: am 20.11.2026 (Plattform 0.8.17) führte die Liste nur app:deploy und system:update.
  const prefixLine = answer.split("\n").find((line) => /pr(ä|ae)fix/i.test(line));
  const prefix = prefixLine && key.startsWith(prefixLine.match(/\baras_[A-Za-z0-9_-]{4,}/)?.[0] || "\0")
    ? prefixLine.match(/\baras_[A-Za-z0-9_-]{4,}/)[0]
    : null;
  return { ok: true, key, script, prefix };
}

/** Gilt diese Zeile der Liste als gültiger Schlüssel? Gelesen wird das erste Wort, wie das Gerät es schreibt. */
export function validLine(line) {
  return /^\s*(gueltig|gültig|valid|active)\b/i.test(String(line || ""));
}

/**
 * Der Kit-Schlüssel nach einer Installation: genau einer, und zwar der des Kits.
 *
 * Der Installer legt selbst einen an („Ara-Kit (Erstinstallation)"), druckt ihn
 * in seine Erstausgabe und schreibt ihn am Gerät in eine Datei. Das Kit legte
 * danach seinen eigenen an, mit dem Namen des Partners, und ließ den ersten
 * liegen: gültig, ungenutzt, im Klartext auf der Platte des Geräts. So am Orin
 * bis zum 25.09.2026, nach jeder Installation.
 *
 * Jetzt gilt: `found` sind die Schlüssel, die der Masker in der Ausgabe des
 * Installers gesehen hat. Ist einer davon am Gerät gültig, legt das Kit seinen
 * eigenen an und widerruft den des Installers, über dessen Präfix. Den hat nie
 * jemand gesehen, das Kit hat ihn maskiert, und die Datei am Gerät trägt danach
 * einen toten Schlüssel statt eines lebenden. Scheitert das Anlegen, übernimmt
 * das Kit den des Installers, statt ohne dazustehen. Gibt es keinen, bleibt es
 * beim Anlegen wie bisher.
 *
 * `stored` ist der hinterlegte Schlüssel des Kits. Gilt er noch, wird nichts angelegt (`reused`).
 *
 * `create` ist der Aufruf, der am Gerät einen Schlüssel ausstellt. Er kommt
 * herein, damit der Selbsttest dieselbe Entscheidung gegen eine Attrappe prüft.
 */
export function settleDeployKey(sshArgs, transport, { name, found = [], stored = null, create = createKey } = {}) {
  // Gilt der hinterlegte Schlüssel am Gerät noch, bleibt er: ein zweiter wäre einer, den niemand widerruft.
  if (stored) {
    const own = listKeys(sshArgs, transport, stored);
    if (own.ok && own.mine && validLine(own.mine.line)) {
      return {
        ok: true,
        key: stored,
        label: null,
        reused: true,
        adopted: false,
        revoked: null,
        revokeFailed: null,
        valid: own.keys.filter((entry) => validLine(entry.line)),
        mineValid: true,
        line: own.mine.line,
      };
    }
  }
  let installer = null;
  for (const key of [...found].sort((a, b) => b.length - a.length)) {
    const list = listKeys(sshArgs, transport, key);
    if (list.ok && list.mine && validLine(list.mine.line)) {
      installer = { key, prefix: list.mine.prefix };
      break;
    }
  }

  const made = create(sshArgs, transport, name);
  let result;
  if (made.ok) {
    result = { ok: true, key: made.key, script: made.script, label: name, adopted: false, revoked: null, revokeFailed: null };
    if (installer && installer.key !== made.key) {
      const gone = revokeKey(sshArgs, transport, installer.prefix);
      if (gone.ok) result.revoked = installer.prefix;
      else result.revokeFailed = { prefix: installer.prefix, message: gone.message };
    }
  } else if (installer) {
    result = { ok: true, key: installer.key, label: null, adopted: true, revoked: null, revokeFailed: null, createFailed: made.message };
  } else {
    return made;
  }

  // Nachgezählt, nicht angenommen: was gilt am Gerät jetzt?
  const after = listKeys(sshArgs, transport, result.key);
  if (after.ok) {
    result.valid = after.keys.filter((entry) => validLine(entry.line));
    result.mineValid = Boolean(after.mine && validLine(after.mine.line));
    result.line = after.mine ? after.mine.line : null;
  }
  return result;
}

// --- Die Lizenz am Gerät ------------------------------------------------------

const LICENCE_SCRIPT = "lizenz-geraet.sh";

/** Die Fassung aus einem Pfad wie ~/arasul-0.8.0/..., als Zahlen zum Vergleichen. */
function folderVersion(path) {
  const match = String(path).match(/\/arasul-(\d+(?:\.\d+)*)\//);
  return match ? match[1].split(".").map(Number) : null;
}

function newer(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return false;
}

/**
 * Wo `lizenz-geraet.sh` am Gerät liegt.
 *
 * Das Skript gehört zur Plattform (seit arasul-jet v0.8.0) und spricht den
 * Container über seinen Namen an, es läuft also aus jedem Fassungsordner gleich.
 * Ein Gerät trägt aber oft mehrere, am 25.09.2026 lagen am Orin 0.3.0, 0.4.0
 * und 0.8.0 nebeneinander. Genommen wird die höchste Fassung, die das Skript
 * führt: eine ältere Kopie könnte einen Vertrag sprechen, den es nicht mehr gibt.
 */
/**
 * Aus mehreren Funden eines Skripts der Plattform den aus der höchsten Fassung. Ein Pfad ohne
 * Fassung im Ordnernamen zählt nur, wenn keiner eine trägt.
 */
export function newestScript(found) {
  let script = found[0] || "";
  let best = null;
  for (const path of found) {
    const version = folderVersion(path);
    if (version && (!best || newer(version, best))) {
      best = version;
      script = path;
    }
  }
  return script;
}

export function findLicenceScript(sshArgs, transport) {
  const find = runRemote(
    sshArgs,
    transport,
    `for d in "$HOME/arasul" "$HOME"/arasul-* /opt/arasul /arasul; do ` +
      `[ -d "$d" ] && find "$d" -maxdepth 4 -name ${LICENCE_SCRIPT} -type f 2>/dev/null | head -1; ` +
      `done`
  );
  const script = newestScript((find.stdout || "").trim().split("\n").filter(Boolean));
  if (script) return { ok: true, script };
  return {
    ok: false,
    message: t(
      `No ${LICENCE_SCRIPT} can be found on the device. It belongs to the platform: either no Arasul ` +
        "runs there, or the version is older than the licence over SSH. Which one it carries: /maintain.",
      `Am Gerät ist kein ${LICENCE_SCRIPT} zu finden. Es gehört zur Plattform: entweder läuft dort ` +
        "kein Arasul, oder die Fassung ist älter als die Lizenz über SSH. Welche es trägt: /maintain."
    ),
  };
}

/**
 * Ein Aufruf von `lizenz-geraet.sh` am Gerät, als Funktion für lib/licence.mjs.
 * Die Lizenz geht über die Standardeingabe hinein, nie als Argument: so steht
 * sie in keinem `ps` am Gerät und in keiner Befehlszeile hier.
 */
export function licenceRunner(sshArgs, transport, script) {
  return (command, input) =>
    runRemote(sshArgs, transport, `bash ${JSON.stringify(script)} ${command}`, input === undefined ? {} : { input });
}
