/**
 * Wer ein Gerät erreicht: Firmennetz, privates Netz, Internet. Und der Weg eines gemieteten
 * Servers, der nur `root` und eine öffentliche Adresse hat, bis zur ersten Anmeldung.
 *
 * Seit Arasul 0.11.0 hört die Plattform auf einem Server im Internet von selbst nur auf ein
 * privates Netz. Das Kit richtet es vorher ein, ruft den Installer mit den passenden Schaltern,
 * liest Zugang und Adresse aus seiner Ausgabe und spricht Arasul danach nur unter dieser Adresse
 * an. **Öffentlich schlägt es nie vor**: nach einer Installation gilt noch das Startpasswort.
 *
 * Ein Gerät im Firmennetz merkt von alldem nichts: kein Schalter, kein Feld, kein Satz.
 *
 * Verfahren: `.ara/knowledge/server.md`, „Renting".
 */

import { readFileSync } from "node:fs";
import { connect } from "node:net";
import { join } from "node:path";
import { t } from "./i18n.mjs";
import { mirrorDir } from "./kit.mjs";
import { stripAnsi } from "./install.mjs";

export const NETWORK = "private-network";

/** Die Schalter des Installers, wie `install.sh` sie seit 0.11.0 nennt. Ob eine Fassung sie kennt, wird gelesen. */
const OPTION_ACCESS = "--zugang";
const OPTION_ADDRESS = "--private-adresse";
const OPTION_USER = "--benutzer-anlegen";

// --- Adressen ------------------------------------------------------------------

/**
 * `private`, `public` oder `null`, wenn es keine IPv4 oder IPv6 ist. Privat ist eine Positivliste:
 * ein vergessener Bereich gilt dann als öffentlich und schließt zu viel statt zu wenig.
 */
export function addressKind(address) {
  const text = String(address || "").toLowerCase();
  if (text.includes(":")) {
    if (!/^[0-9a-f:.]+$/.test(text)) return null;
    return /^(::1$|fe[89ab][0-9a-f]:|f[cd][0-9a-f]{2}:)/.test(text) ? "private" : "public";
  }
  if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(text)) return null;
  const [a, b, ...rest] = text.split(".").map(Number);
  if ([a, b, ...rest].some((part) => part > 255)) return null;
  const isPrivate =
    a === 10 || a === 127 || (a === 192 && b === 168) || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 100 && b >= 64 && b <= 127);
  return isPrivate ? "private" : "public";
}

const loopback = (address) => /^127\./.test(String(address || ""));
/** Eine IPv4 eines privaten Netzes, unter der ein anderer Rechner anklopfen kann. */
export const usablePrivate = (address) => !String(address).includes(":") && addressKind(address) === "private" && !loopback(address);

// --- Die Lage eines Geräts -------------------------------------------------------

const HOSTERS = /amazon|google|hetzner|digitalocean|alibaba|vultr|linode|akamai|ovh|scaleway|upcloud|exoscale|netcup|contabo|ionos|strato|openstack/i;
const NO_HOSTER = /^(none|nocloud.*|configdrive|ovf|vmware|maas|lxd|wsl|unknown)$/i;
const PRIVATE_NETWORKS = /^(tailscale|zt|wg|wt)/;

/** Was `placeOf` vom Gerät wissen muss, als Stück eines Prüfskripts mit `p <schlüssel> <wert>`. */
export const PLACE_PROBE = `ip -o addr show scope global 2>/dev/null | awk '{ split($4, a, "/"); print $2, a[1] }' \\
  | grep -vE '^(lo|docker[0-9]*|docker_gwbridge|br-[0-9a-f]+|veth[^ ]*|virbr[0-9]*) ' | while read -r line; do p net "$line"; done
ip -o link show type wireguard 2>/dev/null | awk -F': ' '{ sub(/@.*/, "", $2); print $2 }' | while read -r line; do p wg "$line"; done
[ -r /run/cloud-init/cloud-id ] && p cloud_id "$(head -1 /run/cloud-init/cloud-id)"
p dmi_vendor "$(cat /sys/class/dmi/id/sys_vendor 2>/dev/null)"
p dmi_asset "$(cat /sys/class/dmi/id/chassis_asset_tag 2>/dev/null)"`;

/**
 * Steht das Gerät im Internet, und hat es schon ein privates Netz? Aus den Befunden des Prüfskripts,
 * nach denselben Regeln wie der Installer (`scripts/lib/zugang.sh`), damit beide dasselbe sagen:
 * eine öffentliche IPv4, eine öffentliche IPv6 ohne private IPv4, oder ein bekannter Anbieter. Sagt
 * der Installer am Ende etwas anderes, gilt er.
 *
 * Eine private Adresse an einer gewöhnlichen Karte zählt nicht als privates Netz: bei manchem
 * Anbieter teilen sich fremde Kunden dieses Netz. Mit `named` nennt ein Mensch sie ausdrücklich.
 */
export function placeOf(facts, { named = null } = {}) {
  const cards = (facts.net || []).map((line) => line.split(/\s+/)).filter(([, address]) => addressKind(address));
  const wireguard = new Set(facts.wg || []);
  const own = ([card]) => PRIVATE_NETWORKS.test(card) || wireguard.has(card);
  const outside = cards.filter((card) => !own(card));
  const publicV4 = outside.find(([, a]) => !a.includes(":") && addressKind(a) === "public");
  const publicV6 = outside.find(([, a]) => a.includes(":") && addressKind(a) === "public");
  const privateV4 = outside.some(([, a]) => usablePrivate(a));
  const hoster =
    facts.cloud_id && !NO_HOSTER.test(facts.cloud_id) ? facts.cloud_id
    : HOSTERS.test(facts.dmi_vendor || "") ? facts.dmi_vendor
    : /^OracleCloud/.test(facts.dmi_asset || "") ? "Oracle Cloud"
    : facts.dmi_asset === "7783-7084-3265-9085-8269-3286-77" ? "Microsoft Azure"
    : null;

  let reason = null;
  if (publicV4) reason = t(`public address ${publicV4[1]}`, `öffentliche Adresse ${publicV4[1]}`);
  else if (publicV6 && !privateV4) reason = t(`public address ${publicV6[1]}`, `öffentliche Adresse ${publicV6[1]}`);
  else if (hoster) reason = t(`a server at a provider (${hoster})`, `ein Server bei einem Anbieter (${hoster})`);

  const network = named
    ? cards.find(([, a]) => a === named && usablePrivate(a))
    : cards.filter(own).find(([, a]) => usablePrivate(a));
  return {
    rented: Boolean(reason),
    reason,
    root: facts.uid === "0",
    /** Der erste gewöhnliche Benutzer, wenn es ihn gibt. */
    firstUser: facts.first_user || null,
    network: network ? { card: network[0], address: network[1] } : null,
  };
}

/** Was das Gerät über seinen Zugang führt, gelesen aus den zwei Zeilen seiner Einstellungsdatei. `null`: es sagt nichts dazu. */
export function accessOnDevice(facts) {
  return accessResult(facts.access, facts.bind_address);
}

/** Die Wörter des Geräts, und wie die Akte sie schreibt. */
const KINDS = { privat: "private", oeffentlich: "public", firmennetz: "company" };

function accessResult(kind, address) {
  const access = KINDS[kind] || null;
  if (!access) return null;
  return { access, address: access === "private" && usablePrivate(address) ? address : null };
}

/**
 * Zugang und Adresse aus der Ausgabe der Installation. Der Installer druckt sie seit 0.11.0 als
 * eigene Zeile, `ARASUL_ZUGANG=privat ARASUL_ADRESSE=<adresse>`, und nur bei einem Server im
 * Internet. `127.0.0.1` heißt: es gibt noch kein privates Netz, Arasul ist überall zu, und dann
 * steht hier keine Adresse. Es gilt die letzte Zeile. Ohne Zeile: `null`, ein Gerät wie bisher.
 */
export function accessFrom(text) {
  let found = null;
  for (const line of stripAnsi(text).split(/\r?\n/)) {
    const match = line.match(/^\s*ARASUL_ZUGANG=([a-z]+)\s+ARASUL_ADRESSE=(\S+)\s*$/);
    if (match) found = accessResult(match[1], match[2]) || found;
  }
  return found;
}

/**
 * Als wer und wo der Installer weitermacht, nachdem er den Benutzer angelegt hat: „Weiter als
 * <name> in <ordner>". Ab dieser Zeile geht alles über diesen Benutzer, auch wenn der Lauf danach
 * scheitert: die Härtung lässt `root` nicht mehr herein.
 */
export function newUserFrom(text) {
  let found = null;
  for (const line of stripAnsi(text).split(/\r?\n/)) {
    const match = line.match(/^\s*\[INSTALL\]\s+Weiter als ([a-z_][a-z0-9_-]*) in (\/\S+)\s*$/);
    if (match) found = { user: match[1], folder: match[2] };
  }
  return found;
}

/**
 * Der Befehl, mit dem die Härtung nachkommt, wenn der Installer sie ausgelassen hat. Nach einem
 * abgebrochenen ersten Versuch hält er den nächsten für eine Aktualisierung, und die härtet nicht
 * nach: ein Server im Internet stünde dann ohne Firewall da. Den Befehl nennt der Installer selbst.
 */
export function hardeningLeft(text) {
  const match = stripAnsi(text).match(/^.*haertet nicht nach.*\(haerten: (\.\/[\w.-]+ --[a-z-]+)\)/m);
  return match ? match[1] : null;
}

/** Legt eine laufende SSH-Aufrufzeile auf einen anderen Benutzer um, an Ort und Stelle. */
export function moveUser(sshArgs, user) {
  const at = sshArgs.length - 1;
  const [before, ...host] = String(sshArgs[at] || "").split("@");
  if (!user || !host.length || before === user) return null;
  sshArgs[at] = `${user}@${host.join("@")}`;
  return before;
}

// --- Die Schalter für den Installer ----------------------------------------------

/**
 * Welche Schalter ein gemieteter Server braucht. Ein Gerät im Firmennetz mit gewöhnlichem Benutzer
 * bekommt keinen, sein Aufruf bleibt, wie er war.
 *
 * Kennt die geholte Fassung einen davon nicht, wird nichts installiert: ohne `--zugang` hörte
 * Arasul mit seinem Startpasswort auf der öffentlichen Adresse.
 */
export function accessOptions(entry, place, { named = null, dir = mirrorDir() } = {}) {
  const options = [];
  if (place.rented || named) options.push(`${OPTION_ACCESS} privat`);
  if (named) options.push(`${OPTION_ADDRESS} ${named}`);
  if (place.root) options.push(OPTION_USER);
  if (!options.length) return { ok: true, options };
  const text = readFileSync(join(dir, entry.file), "utf8");
  const missing = options.map((option) => option.split(" ")[0]).filter((option) => !text.includes(option));
  if (!missing.length) return { ok: true, options };
  return {
    ok: false,
    reason: t(
      `This version of Arasul is too old for this server: its installer does not know ${missing.join(", ")}. ` +
        (place.rented ? "It would be open on the internet with its start password. " : "") +
        "Nothing was changed on the device. The code stays stored; the same command works as soon as the portal delivers a newer version.",
      `Diese Fassung von Arasul ist für diesen Server zu alt: ihr Installer kennt ${missing.join(", ")} nicht. ` +
        (place.rented ? "Sie stünde mit ihrem Startpasswort offen im Internet. " : "") +
        "Am Gerät wurde nichts verändert. Der Code bleibt hinterlegt; derselbe Befehl geht, sobald das Portal eine neuere Fassung liefert."
    ),
  };
}

// --- SSH nach der Härtung -----------------------------------------------------------

/**
 * Ubuntu startet SSH seit 22.10 über `ssh.socket`. Einen Dienst `sshd` gibt es dann nicht, und die
 * Härtung des Installers startet genau den neu. Gemessen am 31.12.2026 mit Arasul 0.11.0 auf Ubuntu
 * 24.04: der Neustart scheitert, SSH hört weiter auf dem alten Port, und die Firewall lässt nur noch
 * den neuen herein. Der Server ist ausgesperrt, bis ihn jemand über die Konsole neu startet.
 *
 * Darum läuft nach dem Installer, in derselben noch offenen Sitzung, was Ubuntu für einen neuen Port
 * vorsieht: `ssh.socket` neu laden. Nur wenn auf dem eingestellten Port niemand hört, und auch nach
 * einem Abbruch. Vorher umzustellen ging schief: der alte sshd hielt den Port fest.
 */
const FOLLOW_PORT =
  'als=""; [ "$(id -u)" = 0 ] || als="sudo -n"; ' +
  "soll=\"$($als sshd -T 2>/dev/null | sed -n 's/^port //p' | head -1)\"; " +
  '[ -z "$soll" ] || ss -ltn | grep -q ":$soll " || { $als systemctl daemon-reload; $als systemctl restart ssh.socket; }';

/** Der Aufruf des Installers, auf einem Gerät mit `ssh.socket` samt Nachgang. Sein Rückgabecode bleibt. */
export function withSshPort(command, facts, { keepSsh = false } = {}) {
  if (keepSsh || facts.ssh_socket !== "active") return command;
  return `${command}; code=$?; ${FOLLOW_PORT}; exit $code`;
}

// --- Docker und das private Netz am Gerät ------------------------------------------

/**
 * Was ein frisch gemieteter Server vor Docker braucht, wenn man als `root` kommt: die Einrichtung
 * des Anbieters zu Ende laufen lassen, sonst hält sie die Paketverwaltung besetzt, und die
 * Programme, die der Installer voraussetzt.
 */
const ROOT_FIRST =
  "if command -v cloud-init >/dev/null 2>&1; then cloud-init status --wait >/dev/null 2>&1 || true; fi; " +
  "if command -v apt-get >/dev/null 2>&1; then apt-get update -qq && " +
  "DEBIAN_FRONTEND=noninteractive apt-get -o DPkg::Lock::Timeout=300 install -y -qq curl sudo openssl iproute2 ca-certificates >/dev/null; fi";

export const DOCKER_AS_ROOT = `${ROOT_FIRST} && curl -fsSL https://get.docker.com | sh && systemctl enable --now docker`;

/**
 * Tailscale am Gerät: einrichten, falls es fehlt, und die Anmeldung anstoßen. Kein Konto, kein
 * Schlüssel: Tailscale nennt einen Link, den der Mensch in seinem Browser öffnet. `--timeout`,
 * weil der Befehl sonst wartet, bis jemand sich angemeldet hat; der Dienst wartet danach selbst
 * weiter. Ein zweiter Lauf richtet nichts doppelt ein und sieht, ob die Anmeldung durch ist.
 */
export const JOIN_NETWORK = `
PATH="$PATH:/usr/sbin:/sbin"
p() { printf '@%s=%s\\n' "$1" "$2"; }
als=""
if [ "$(id -u)" != 0 ]; then
  if sudo -n true >/dev/null 2>&1; then als="sudo -n"; else p network sudo; exit 0; fi
fi
if ! command -v tailscale >/dev/null 2>&1; then
  command -v curl >/dev/null 2>&1 || { $als apt-get update -qq && $als apt-get install -y -qq curl; } >&2
  curl -fsSL https://tailscale.com/install.sh | sh >&2 || { p network install; exit 0; }
  command -v tailscale >/dev/null 2>&1 || { p network install; exit 0; }
fi
$als systemctl enable --now tailscaled >/dev/null 2>&1
address="$($als tailscale ip -4 2>/dev/null | head -1)"
state="$($als tailscale status --json 2>/dev/null | sed -n 's/^ *"BackendState": *"\\([A-Za-z]*\\)".*/\\1/p' | head -1)"
if [ "$state" = Running ] && [ -n "$address" ]; then p address "$address"; p network connected; exit 0; fi
said="$($als tailscale up --timeout=15s 2>&1)"
link="$(printf '%s\\n' "$said" | grep -oE 'https?://[^ ]+' | head -1)"
[ -n "$link" ] || link="$($als tailscale status --json 2>/dev/null | sed -n 's/^ *"AuthURL": *"\\([^"]*\\)".*/\\1/p' | head -1)"
address="$($als tailscale ip -4 2>/dev/null | head -1)"
if [ -n "$link" ]; then p link "$link"; p network login
elif [ -n "$address" ]; then p address "$address"; p network connected
else p said "$(printf '%s' "$said" | tail -1)"; p network failed; fi
`;

/** Die Antwort von JOIN_NETWORK: `{ state, link, address, said }`. */
export function joinResult(text) {
  const value = (key) => (String(text || "").match(new RegExp(`^@${key}=(.*)$`, "m")) || [])[1]?.trim() || null;
  const link = value("link");
  return {
    state: value("network") || "failed",
    link: link && /^https?:\/\/[^\s"'<>]+$/.test(link) ? link : null,
    address: usablePrivate(value("address")) ? value("address") : null,
    said: value("said"),
  };
}

/** Der Satz, warum es ein privates Netz braucht. */
export function whyNetwork(place) {
  return t(
    `This server stands on the internet (${place.reason}). Arasul therefore only answers in a private network: a closed connection between this server and the computers of the company, invisible to everybody else.`,
    `Dieser Server steht im Internet (${place.reason}). Arasul antwortet darum nur in einem privaten Netz: einer geschlossenen Verbindung zwischen diesem Server und den Rechnern der Firma, für alle anderen unsichtbar.`
  );
}

/** Schritt für Schritt, was der Mensch tut. Das Konto legt die Firma selbst an, nie das Kit. */
export function joinLines(result, { again, place }) {
  if (result.state === "connected") {
    return [t(`The server is in the private network, its address there: ${result.address}.`, `Der Server ist im privaten Netz, seine Adresse dort: ${result.address}.`)];
  }
  if (result.state === "login" && result.link) {
    return [
      whyNetwork(place),
      t("The program for it (Tailscale) is on the server. What is missing is the login, and only the human does that, one step after the other:", "Das Programm dafür (Tailscale) ist auf dem Server. Es fehlt die Anmeldung, und die macht nur der Mensch, ein Schritt nach dem anderen:"),
      t(`1. Open this link in the browser: ${result.link}`, `1. Diesen Link im Browser öffnen: ${result.link}`),
      t(
        "2. Log in there. If the company has no account with Tailscale yet, it creates one itself on this page, with an address of the company and not a private one. The provider sees which devices are connected, not what they say to each other. Which plan fits, and what it costs, look up now on tailscale.com.",
        "2. Dort anmelden. Hat die Firma noch kein Konto bei Tailscale, legt sie es auf dieser Seite selbst an, mit einer Adresse der Firma und nicht mit einer privaten. Der Anbieter sieht, welche Geräte verbunden sind, nicht was sie einander sagen. Welcher Tarif passt und was er kostet, jetzt auf tailscale.com nachsehen."
      ),
      t("3. Confirm that this server may join.", "3. Bestätigen, dass dieser Server dazugehören darf."),
      t(
        "4. In the list of devices there, switch off the expiry of the login for this server (\"Disable key expiry\"). Otherwise it drops out of the network after some months, without a word.",
        "4. In der Liste der Geräte dort für diesen Server den Ablauf der Anmeldung ausschalten („Disable key expiry“). Sonst fällt er nach einigen Monaten wortlos aus dem Netz."
      ),
      t(
        "5. Install the Tailscale app on this computer too and log in with the same account. Later every person who works with Arasul does the same on theirs.",
        "5. Auf diesem Rechner auch die App von Tailscale installieren und mit demselben Konto anmelden. Später tut das jeder, der mit Arasul arbeitet, auf seinem Rechner."
      ),
      t(`Then the same command again, it sees whether it worked: ${again}`, `Danach derselbe Befehl noch einmal, er sieht, ob es geklappt hat: ${again}`),
    ];
  }
  if (result.state === "sudo") {
    return [
      t(
        "This user may not install anything without a password. Log in on the server yourself and run these two lines, the second one names the link for the login:",
        "Dieser Benutzer darf ohne Passwort nichts installieren. Melde dich selbst am Server an und führ diese zwei Zeilen aus, die zweite nennt den Link zur Anmeldung:"
      ),
      "  curl -fsSL https://tailscale.com/install.sh | sh",
      "  sudo tailscale up",
      t(`Then the same command again: ${again}`, `Danach derselbe Befehl noch einmal: ${again}`),
    ];
  }
  return [
    t(
      `The private network could not be set up${result.said ? `: ${result.said}` : result.state === "install" ? ": the program for it could not be installed" : ""}. Look whether the server reaches the internet, then the same command again: ${again}`,
      `Das private Netz ließ sich nicht einrichten${result.said ? `: ${result.said}` : result.state === "install" ? ": das Programm dafür ließ sich nicht installieren" : ""}. Sieh nach, ob der Server ins Internet kommt, dann derselbe Befehl noch einmal: ${again}`
    ),
  ];
}

/**
 * Kommt dieser Rechner an die private Adresse? Eine Absage zählt als Antwort: gefragt ist der Weg,
 * nicht der Dienst. Nur Schweigen heißt, dass dieser Rechner nicht im Netz ist.
 */
export function reaches(address, port, { timeout = 5000 } = {}) {
  return new Promise((done) => {
    const socket = connect({ host: address, port: Number(port) });
    const end = (answer) => {
      socket.destroy();
      done(answer);
    };
    socket.setTimeout(timeout, () => end(false));
    socket.on("connect", () => end(true));
    socket.on("error", (error) => end(error.code === "ECONNREFUSED"));
  });
}

/** Der Satz, wenn dieser Rechner die private Adresse nicht erreicht. */
export function notInNetwork(address) {
  return t(
    `This computer does not reach ${address}, so it is not in the private network yet. Install the app of the network here and log in with the same account, then the same command again. That is no fault of the server.`,
    `Dieser Rechner erreicht ${address} nicht, er ist also noch nicht im privaten Netz. Installier hier die App des Netzes und melde dich mit demselben Konto an, dann derselbe Befehl noch einmal. Am Server liegt das nicht.`
  );
}

// --- Bis zur ersten Anmeldung --------------------------------------------------------

/** Die nächsten Schritte eines gemieteten Servers, solange Arasul noch nicht läuft. Der erste ist jetzt dran. */
export function rentedSteps(place, { docker, call }) {
  if (!place.rented) return [];
  const steps = [];
  if (!docker) {
    steps.push(t(`Set up Docker, after a confirmation: ${call} --install docker`, `Docker aufsetzen, nach Bestätigung: ${call} --install docker`));
  }
  if (!place.network) {
    steps.push(
      `${whyNetwork(place)} ` +
        t(
          `Set it up before the installation, after a confirmation: ${call} --install ${NETWORK}. If the company already has one of its own (WireGuard, for example), connect the server to it; if the kit does not see it by itself, name its address with --private-address <address>.`,
          `Vor der Installation einrichten, nach Bestätigung: ${call} --install ${NETWORK}. Hat die Firma schon ein eigenes (etwa WireGuard), den Server dort anschließen; sieht das Kit es nicht von selbst, nenn seine Adresse mit --private-address <adresse>.`
        )
    );
  }
  return steps;
}

/** Was der Installer mit einem Server tut, der nur `root` hat. Steht vor dem Eingriff. */
export function rootNotice(place) {
  if (!place.root) return null;
  const who = place.firstUser;
  return t(
    `Arasul does not run as root. The installer therefore sets up an ordinary user first (${who || "arasul"}), gives it Docker, sudo without a password and the SSH keys of root, and carries on as this user. The kit logs in as this user afterwards and writes it into the file.`,
    `Arasul läuft nicht als root. Der Installer richtet darum zuerst einen gewöhnlichen Benutzer ein (${who || "arasul"}), gibt ihm Docker, sudo ohne Passwort und die SSH-Schlüssel von root und macht als dieser weiter. Das Kit meldet sich danach als dieser Benutzer an und schreibt ihn in die Akte.`
  );
}

/**
 * Die erste Anmeldung im Browser: Adresse, Benutzername und wo das Startpasswort liegt. In der Firma
 * unter der Adresse des Geräts, auf einem gemieteten Server unter der privaten. Bis 0.125.0 stand das
 * nur nach einer Installation auf einem gemieteten Server da, und ohne den Benutzernamen: die Probe auf
 * einem frischen Server (K53) kam ohne Vorwissen nicht hinein.
 */
export function firstLoginLines({ access, url = null, account = "admin", reached, startRef, store = null, call }) {
  const rented = access?.access === "private";
  if (rented && !access.address) {
    return [
      t(
        `Arasul is installed and closed: it stands on the internet and has no private network yet. Set it up, after a confirmation: ${call} --install ${NETWORK}. Arasul then opens there by itself within a minute, and ${call} reads the address.`,
        `Arasul ist installiert und zu: der Server steht im Internet und hat noch kein privates Netz. Einrichten, nach Bestätigung: ${call} --install ${NETWORK}. Arasul öffnet sich dort innerhalb einer Minute von selbst, und ${call} liest die Adresse.`
      ),
    ];
  }
  const page = rented ? `https://${access.address}/` : url ? `${String(url).replace(/\/+$/, "")}/` : null;
  if (!page) return [];
  const from = rented ? t("the private network", "im privaten Netz") : t("the company network", "im Firmennetz");
  const lies = store === "env" ? t(`in the file .env in the folder of the kit, line ${startRef}`, `in der Datei .env im Ordner des Kits, Zeile ${startRef}`) : t(`in the secret store under ${startRef}`, `in der Geheimnis-Ablage unter ${startRef}`);
  return [
    ...(rented && reached === false ? [notInNetwork(access.address)] : []),
    t(
      `The first login: open ${page} in the browser, on a computer in ${from}. The browser warns about the certificate the first time, because the device issued it itself. Log in with the user name ${account} and the start password; Arasul asks for a new one right away.` +
        (startRef ? ` The start password lies ${lies}, and on the device in the first output of the installation. The human reads it there, never you.` : ""),
      `Die erste Anmeldung: ${page} im Browser öffnen, an einem Rechner ${from}. Der Browser warnt beim ersten Mal vor dem Zertifikat, weil das Gerät es selbst ausgestellt hat. Anmelden mit dem Benutzernamen ${account} und dem Startpasswort; Arasul verlangt sofort ein neues.` +
        (startRef ? ` Das Startpasswort liegt ${lies}, und am Gerät in der Erstausgabe der Installation. Dort liest es der Mensch, nie du.` : "")
    ),
  ];
}

/**
 * sudo verlangt ein Passwort, wie nach jeder gewöhnlichen Installation von Ubuntu Server. Ara hat kein
 * Terminal, um es einzugeben, und fragt nicht danach. Der Mensch erlaubt es einmal, mit einer Zeile an
 * seinem eigenen Terminal. Dasselbe richtet der Installer auf einem gemieteten Server selbst ein.
 */
export function sudoLines({ user, host, port = "22", key = "", local = false, again }) {
  const allow = `echo '${user} ALL=(ALL) NOPASSWD:ALL' | sudo tee /etc/sudoers.d/90-arasul >/dev/null && sudo chmod 440 /etc/sudoers.d/90-arasul`;
  const ssh = `ssh -t${String(port) === "22" ? "" : ` -p ${port}`}${key ? ` -i ${key.includes("/") ? key : `~/.ssh/${key}`}` : ""} ${user}@${host}`;
  return [
    t(
      `On this server sudo asks ${user} for a password, and the kit cannot type one. Nothing was changed. Never ask for the password in the chat.`,
      `Auf diesem Server verlangt sudo von ${user} ein Passwort, und das Kit kann keines eingeben. Verändert wurde nichts. Frag nie im Chat nach dem Passwort.`
    ),
    t(
      "Next: the human opens a terminal of their own on this computer, runs this line once and types the password there:",
      "Als Nächstes: der Mensch öffnet auf diesem Rechner ein eigenes Terminal, ruft einmal diese Zeile auf und gibt dort das Passwort ein:"
    ),
    `  ${local ? allow : `${ssh} "${allow}"`}`,
    t(
      `After that ${user} may do everything on this server without a password. Arasul needs that for the firewall and for updates. The way back: delete /etc/sudoers.d/90-arasul.`,
      `Danach darf ${user} auf diesem Server alles ohne Passwort. Arasul braucht das für die Firewall und für Aktualisierungen. Der Weg zurück: /etc/sudoers.d/90-arasul löschen.`
    ),
    t(`Then: ${again}`, `Dann: ${again}`),
  ];
}
