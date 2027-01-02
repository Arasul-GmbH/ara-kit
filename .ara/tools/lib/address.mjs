/**
 * Die eigene Adresse eines Servers im Internet: der Name, der DNS-Eintrag, wer vorher noch etwas tun
 * muss, und was eine Absage des Geräts bedeutet.
 *
 * Das Gerät schaltet um und holt das Zertifikat selbst (`./arasul zugang oeffentlich`,
 * `./arasul domain <name>`, ab Arasul 0.15.0). Das Kit sorgt dafür, dass beides erst läuft, wenn es
 * gelingen kann: der Aussteller erlaubt nur wenige Fehlversuche, und ein Administrator ohne zweiten
 * Faktor stünde nach dem Umschalten vor seiner Einrichtung statt vor seiner Arbeit.
 *
 * Hier wird nur gelesen und geurteilt. Der Ablauf steht in `address.mjs`, das Verfahren in
 * `.ara/knowledge/own-address.md`.
 */

import { Resolver } from "node:dns/promises";
import { request } from "node:https";
import { isIP } from "node:net";
import { connect as tlsConnect } from "node:tls";
import { domainToASCII } from "node:url";
import { addressKind, PLACE_PROBE } from "./access.mjs";
import { t } from "./i18n.mjs";
import { stripAnsi } from "./install.mjs";
import { day } from "./kit.mjs";

// --- Der Name --------------------------------------------------------------------

const PRIVATE_NAMES = /\.(local|localhost|lan|internal|intern|home\.arpa|fritz\.box|ts\.net)$/;

/**
 * Aus dem, was ein Mensch tippt, der Name, wie ihn DNS und Gerät kennen. `https://` und ein Pfad
 * fallen weg, Umlaute werden zu `xn--`. Dieselben Regeln wie `domain_pruefen` am Gerät.
 */
export function domainName(input) {
  const typed = String(input || "").trim().replace(/^https?:\/\//i, "").replace(/\/.*$/, "").replace(/\.$/, "");
  const name = isIP(typed) ? "" : domainToASCII(typed.toLowerCase());
  if (!name || name.length > 253 || !/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(name)) {
    return { ok: false, reason: t(`"${typed}" is no name for an address on the internet. An example: arasul.your-company.com`, `„${typed}“ ist kein Name für eine Adresse im Internet. Ein Beispiel: arasul.eure-firma.de`) };
  }
  if (PRIVATE_NAMES.test(name)) {
    return { ok: false, reason: t(`${name} only exists in a private network, nobody issues a public certificate for it. Take a name under the company's own domain.`, `${name} gibt es nur in einem privaten Netz, dafür stellt niemand ein öffentliches Zertifikat aus. Nimm einen Namen unter der eigenen Domain der Firma.`) };
  }
  return { ok: true, name };
}

// --- Nachschlagen ------------------------------------------------------------------

/** Ein Resolver mit kurzer Geduld. `ARA_DNS` nennt für die Prüfungen einen anderen Server. */
function resolverAt(servers = null) {
  const resolver = new Resolver({ timeout: 3000, tries: 2 });
  const fixed = process.env.ARA_DNS ? [process.env.ARA_DNS] : servers;
  if (fixed) resolver.setServers(fixed);
  return resolver;
}

/** Es gibt den Eintrag nicht. Alles andere heißt: nicht gefragt werden können. */
const ABSENT = new Set(["ENOTFOUND", "ENODATA"]);

async function records(ask) {
  try {
    return await ask();
  } catch (error) {
    if (ABSENT.has(error.code)) return [];
    throw error;
  }
}

/** Die Zone, in der der Name liegt, und ihre Nameserver. Von unten nach oben gesucht. */
async function zoneOf(name, resolver) {
  const labels = name.split(".");
  for (let i = 0; i < labels.length - 1; i += 1) {
    const zone = labels.slice(i).join(".");
    const servers = await records(() => resolver.resolveNs(zone));
    if (servers.length) return { zone, servers };
  }
  return { zone: null, servers: [] };
}

/**
 * Was für den Namen eingetragen ist, gefragt bei den Nameservern der Domain selbst. Dort steht ein
 * neuer Eintrag sofort; der Server im Büro merkt sich eine alte Antwort, auch ein „gibt es nicht“.
 * Lässt das Firmennetz fremde Nameserver nicht zu, gilt dessen Antwort, und `direct` ist `false`.
 */
export async function lookUp(name, { at = resolverAt } = {}) {
  const near = at();
  try {
    const { zone, servers } = await zoneOf(name, near);
    const from = async (resolver) => {
      const cname = (await records(() => resolver.resolveCname(name)))[0] || null;
      let a = await records(() => resolver.resolve4(name));
      let aaaa = await records(() => resolver.resolve6(name));
      // Ein Verweis in eine fremde Zone: deren Adressen kennt dieser Nameserver nicht.
      if (cname && !a.length && !aaaa.length) {
        a = await records(() => near.resolve4(cname));
        aaaa = await records(() => near.resolve6(cname));
      }
      return { cname, a: [...new Set(a)].sort(), aaaa: [...new Set(aaaa)].sort() };
    };
    let found = null;
    let direct = false;
    for (const server of servers.slice(0, 3)) {
      try {
        const ips = await records(() => near.resolve4(server));
        if (!ips.length) continue;
        found = await from(at([ips[0]]));
        direct = true;
        break;
      } catch {
        // Dieser Nameserver schweigt, der nächste.
      }
    }
    if (!found) found = await from(near);
    return { ok: true, zone, direct, ...found, caa: await issuersAllowed(name, near) };
  } catch (error) {
    return { ok: false, code: error.code || "", zone: null, direct: false, cname: null, a: [], aaaa: [], caa: null };
  }
}

/**
 * Wer für diesen Namen Zertifikate ausstellen darf (CAA). Es gilt der erste Name von unten, der
 * etwas dazu sagt. `null`: niemand hat es eingeschränkt, oder es war nicht zu lesen.
 */
async function issuersAllowed(name, resolver) {
  const labels = name.split(".");
  for (let i = 0; i < labels.length - 1; i += 1) {
    const at = labels.slice(i).join(".");
    try {
      const rows = await records(() => resolver.resolveCaa(at));
      if (!rows.length) continue;
      const issuers = rows.filter((row) => row.issue !== undefined).map((row) => String(row.issue).split(";")[0].trim().toLowerCase());
      return issuers.length ? { at, issuers } : null;
    } catch {
      return null;
    }
  }
  return null;
}

// --- Der Eintrag ---------------------------------------------------------------------

/**
 * Unter welchen Adressen der Server im Internet steht. Zuerst, was an seinen Karten hängt; leitet der
 * Anbieter eine öffentliche Adresse nur um, dann die, über die SSH läuft, oder die genannte.
 */
export function publicAddresses(facts, { address = "", named = null } = {}) {
  const cards = (facts.net || []).map((line) => line.split(/\s+/)[1]).filter((a) => addressKind(a) === "public");
  const given = [named, address].filter((a) => a && addressKind(a) === "public");
  const v4 = (a) => !a.includes(":");
  return {
    v4: (named && v4(named) && given[0]) || cards.find(v4) || given.find(v4) || null,
    v6: cards.find((a) => !v4(a)) || given.find((a) => !v4(a)) || null,
  };
}

/** Der Eintrag, den der Mensch bei seinem Anbieter setzt. Nur einer: A erreicht jeden. */
export function neededEntry(name, zone, server) {
  const host = zone && name !== zone && name.endsWith(`.${zone}`) ? name.slice(0, -zone.length - 1) : zone === name ? "@" : name;
  return { type: server.v4 ? "A" : "AAAA", host, value: server.v4 || server.v6 || null, zone };
}

export function entryLines(entry, name) {
  return [
    t(`  Type:   ${entry.type}`, `  Typ:   ${entry.type}`),
    t(`  Name:   ${entry.host}`, `  Name:  ${entry.host}`) + (entry.host === name || entry.host === "@" ? "" : t(`   (some providers want the whole name: ${name})`, `   (manche Anbieter wollen den ganzen Namen: ${name})`)),
    t(`  Value:  ${entry.value}`, `  Wert:  ${entry.value}`),
    t("  TTL:    leave as it is, or 300", "  TTL:   lassen, wie es ist, oder 300"),
  ];
}

/** Zwei Schreibweisen derselben IPv6. */
const same = (a, b) => {
  const plain = (x) => {
    try { return new URL(`http://[${x}]/`).hostname; } catch { return x; }
  };
  return a.includes(":") && b.includes(":") ? plain(a) === plain(b) : a === b;
};

/**
 * Stimmt der Eintrag? `ok`, sonst `state` und was zu tun ist. Ein Name, der heute auf etwas anderes
 * zeigt, ist kein Tippfehler, den man überschreibt: dort kann die Website der Firma stehen.
 */
export function judgeEntry(name, found, server, { docker = "", acme = "" } = {}) {
  const entry = neededEntry(name, found.zone, server);
  if (!entry.value) {
    return { ok: false, state: "no_address", entry, lines: [t("The public address of this server is not known to the kit. Look it up at the hoster and name it: --public-address <address>.", "Die öffentliche Adresse dieses Servers kennt das Kit nicht. Sieh sie beim Hoster nach und nenn sie: --public-address <adresse>.")] };
  }
  if (!found.ok) {
    return { ok: false, state: "unreadable", entry, lines: [t("This computer could not look the name up. Check whether it is on the internet, then the same command again.", "Dieser Rechner konnte den Namen nicht nachschlagen. Prüf, ob er im Internet ist, dann derselbe Befehl noch einmal.")] };
  }
  const right = entry.type === "A" ? found.a : found.aaaa;
  const wrong = right.filter((a) => !same(a, entry.value));
  if (!right.length && !found.cname) {
    return {
      ok: false, state: "missing", entry,
      lines: [
        t(`The entry for ${name} is missing. The human creates it where the company manages its domain${found.zone ? ` ${found.zone}` : ""}, usually under "DNS":`, `Der Eintrag für ${name} fehlt. Der Mensch legt ihn dort an, wo die Firma ihre Domain${found.zone ? ` ${found.zone}` : ""} verwaltet, meist unter „DNS“:`),
        ...entryLines(entry, name),
        ...(entry.host === "@" ? [apex(name)] : []),
        ...(entry.type === "A" ? [t("Only this one entry, no AAAA beside it. Never touch the other entries, mail and website hang on them.", "Nur diesen einen Eintrag, keinen AAAA daneben. Die anderen Einträge nie anfassen, daran hängen Mail und Website.")] : []),
        t("You need no access to the provider for that and never ask for one. A new entry usually shows within minutes, at some providers only after hours. Then the same command again.", "Du brauchst dafür keinen Zugang zum Anbieter und fragst nie danach. Ein neuer Eintrag ist meist nach Minuten zu sehen, bei manchem Anbieter erst nach Stunden. Danach derselbe Befehl noch einmal."),
      ],
    };
  }
  if (wrong.length || !right.length) {
    const shown = wrong.length ? wrong.join(", ") : found.cname;
    return {
      ok: false, state: wrong.length === right.length ? "elsewhere" : "mixed", entry,
      lines: [
        wrong.length === right.length
          ? t(`${name} points to ${shown} today, not to this server (${entry.value}).`, `${name} zeigt heute auf ${shown}, nicht auf diesen Server (${entry.value}).`)
          : t(`${name} points to this server and to ${shown} as well. Then it is chance where somebody ends up.`, `${name} zeigt auf diesen Server und außerdem auf ${shown}. Dann ist es Zufall, wo jemand landet.`),
        t("First clarify what answers there. If it is the company's website or something else in use: take another name that nothing uses yet. If a service sits in front (at Cloudflare the orange cloud), switch it to \"DNS only\" for this name.", "Klär zuerst, was dort antwortet. Ist es die Website der Firma oder etwas anderes, das gebraucht wird: nimm einen anderen Namen, den noch nichts benutzt. Sitzt ein Dienst davor (bei Cloudflare die orange Wolke), stell ihn für diesen Namen auf „Nur DNS“."),
        t("If the entry is old and nobody needs it any more, it has to read:", "Ist der Eintrag alt und braucht ihn niemand mehr, muss er so lauten:"),
        ...entryLines(entry, name),
      ],
    };
  }
  if (entry.type === "A" && found.aaaa.length) {
    const fits = server.v6 && found.aaaa.every((a) => same(a, server.v6));
    if (!fits || !(Number.parseInt(docker, 10) >= 28)) {
      return {
        ok: false, state: "ipv6", entry,
        lines: [
          fits
            ? t(`${name} also has an entry for IPv6 (AAAA, ${found.aaaa.join(", ")}). Arasul only opens IPv6 from Docker 28 on, this server has ${docker || "an unknown version"}.`, `${name} hat auch einen Eintrag für IPv6 (AAAA, ${found.aaaa.join(", ")}). Arasul öffnet IPv6 erst ab Docker 28, dieser Server hat ${docker || "eine unbekannte Fassung"}.`)
            : t(`${name} also has an entry for IPv6 (AAAA, ${found.aaaa.join(", ")}), and that is not this server.`, `${name} hat auch einen Eintrag für IPv6 (AAAA, ${found.aaaa.join(", ")}), und das ist nicht dieser Server.`),
          t("Remove the AAAA entry for this name, the A entry is enough. Otherwise the certificate fails. Then the same command again.", "Den AAAA-Eintrag für diesen Namen entfernen, der A-Eintrag genügt. Sonst scheitert das Zertifikat. Danach derselbe Befehl noch einmal."),
        ],
      };
    }
  }
  const issuer = issuerOf(acme);
  if (found.caa && issuer && !found.caa.issuers.includes(issuer)) {
    return {
      ok: false, state: "caa", entry,
      lines: [
        t(`The entry is right, but ${found.caa.at} only allows certificates from ${found.caa.issuers.filter(Boolean).join(", ") || "nobody"} (CAA). Arasul gets its certificate from ${issuer}.`, `Der Eintrag stimmt, aber ${found.caa.at} erlaubt Zertifikate nur von ${found.caa.issuers.filter(Boolean).join(", ") || "niemandem"} (CAA). Arasul holt seines bei ${issuer}.`),
        t(`Whoever manages the domain adds one entry: type CAA, name ${neededEntry(name, found.zone, server).host}, value 0 issue "${issuer}". Then the same command again.`, `Wer die Domain verwaltet, ergänzt einen Eintrag: Typ CAA, Name ${neededEntry(name, found.zone, server).host}, Wert 0 issue "${issuer}". Danach derselbe Befehl noch einmal.`),
      ],
    };
  }
  return {
    ok: true, state: "ok", entry,
    lines: [
      t(`${name} points to this server (${entry.value}).`, `${name} zeigt auf diesen Server (${entry.value}).`) +
        (found.direct ? "" : t(" Asked at the name server of this network, those of the domain could not be reached from here.", " Gefragt beim Nameserver dieses Netzes, die der Domain waren von hier nicht zu erreichen.")),
      ...(entry.host === "@" ? [apex(name)] : []),
    ],
  };
}

const apex = (name) =>
  t(`${name} is the company's whole domain. Better a name of its own under it, arasul.${name}: then the website stays free.`, `${name} ist die ganze Domain der Firma. Besser ein eigener Name darunter, arasul.${name}: dann bleibt sie frei für die Website.`);

/** Der Name, unter dem ein Aussteller in CAA steht, aus der Adresse, die das Gerät führt. */
export function issuerOf(acme) {
  try {
    const host = new URL(acme).hostname;
    return isIP(host) ? null : host.split(".").slice(-2).join(".");
  } catch {
    return null;
  }
}

// --- Am Gerät ---------------------------------------------------------------------------

/** Nur Zeichen, die in einem geprüften Namen vorkommen, gehen in einen Befehl. */
const word = (text) => {
  if (!/^[A-Za-z0-9.:-]+$/.test(text)) throw new Error(`not a word: ${text}`);
  return text;
};

/**
 * Was der Ablauf vom Gerät wissen muss. Liest nur.
 *
 * Wer vor dem Öffnen noch etwas tun muss, sagt das Gerät ab Arasul 0.23.0 selbst, mit Namen
 * (`./arasul zugang pruefen --json`). Ob es den Befehl kennt, steht in seinem Skript, nicht in einer
 * Versionsnummer. Ein älteres kennt ihn nicht: dort stellt das Kit dieselben zwei Fragen an die
 * Datenbank wie `./arasul zugang oeffentlich` (`startpasswoerter`, `ohne_zweiten_faktor`), nur mit
 * den Namen. Kommt keine Antwort, fehlt `people`, und dann wird nichts geöffnet. Ein Gerät, das den
 * Befehl kennt, wird nie an ihm vorbei gefragt.
 */
export function deviceProbe(name = null) {
  return `
PATH="$PATH:/usr/local/bin:/usr/sbin:/sbin:/snap/bin"
p() { printf '@%s=%s\\n' "$1" "$2"; }
d=docker
docker ps >/dev/null 2>&1 || { sudo -n docker ps >/dev/null 2>&1 && d="sudo -n docker"; }
dir=""
for c in $($d ps --format '{{.Label "com.docker.compose.project.working_dir"}}' 2>/dev/null | sort -u) "$HOME/arasul" /opt/arasul; do
  [ -f "$c/arasul" ] && [ -f "$c/.env" ] && { dir="$c"; break; }
done
${PLACE_PROBE}
p docker_server "$($d version --format '{{.Server.Version}}' 2>/dev/null)"
p rights "$(docker ps >/dev/null 2>&1 && echo yes || echo no)"
${name ? `getent ahosts '${word(name)}' 2>/dev/null | awk '{ print $1 }' | sort -u | while read -r line; do p sees "$line"; done` : ":"}
if [ -n "$dir" ]; then
  cd "$dir" && p dir "$dir"
  grep -q '^cmd_domain()' arasul && grep -q '^cmd_zugang()' arasul && p knows yes
  e() { sed -n "s/^$1=//p" .env 2>/dev/null | tail -1 | tr -d "\\"'"; }
  p access "$(e ARASUL_ZUGANG)"
  p bind_address "$(e ARASUL_BIND_ADRESSE)"
  p private_address "$(e ARASUL_PRIVATE_ADRESSE)"
  p domain "$(e ARASUL_DOMAIN)"
  p https_port "$(e HTTPS_PORT)"
  p acme "$(sed -n "s/^ *caServer: *//p" config/traefik/traefik.yml 2>/dev/null | head -1 | tr -d "\\"'")"
  grep -q '^zugang_pruefen()' arasul && checks=yes || checks=""
  p checks "$checks"
  q() { $d compose exec -T postgres-db psql -U arasul -d arasul_db -tA -v ON_ERROR_STOP=1 -c "$1" </dev/null 2>/dev/null; }
  if [ -n "$checks" ]; then
    p people_json "$(./arasul zugang pruefen --json </dev/null 2>/dev/null | grep '^{' | tail -1)"
  elif start="$(q "SELECT username FROM admin_users WHERE passwort_vom_admin AND is_active ORDER BY 1")" &&
    admins="$(q "SELECT CASE WHEN EXISTS (SELECT 1 FROM zweiter_faktor z WHERE z.user_id = u.id AND z.aktiv_seit IS NOT NULL) THEN 'yes' ELSE 'no' END || ' ' || u.username FROM admin_users u WHERE u.role = 'admin' AND u.is_active ORDER BY u.username")"; then
    p people yes
    printf '%s\\n' "$start" | while read -r line; do p start "$line"; done
    printf '%s\\n' "$admins" | while read -r line; do p admin "$line"; done
  fi
fi
p done yes
`;
}

const LISTS = ["net", "wg", "sees", "start", "admin"];

export function readProbe(output) {
  const facts = Object.fromEntries(LISTS.map((key) => [key, []]));
  for (const line of String(output || "").split(/\r?\n/)) {
    const m = line.match(/^@([a-z_]+)=(.*)$/);
    const value = m?.[2].trim();
    if (!value) continue;
    if (LISTS.includes(m[1])) facts[m[1]].push(value);
    else facts[m[1]] = value;
  }
  facts.admins = facts.admin.map((line) => ({ name: line.replace(/^\S+ /, ""), factor: line.startsWith("yes ") }));
  return Object.assign(facts, readPeople(facts.people_json));
}

/**
 * Die Zeile von `./arasul zugang pruefen --json`. Felder kommen dort hinzu, keines fällt weg. Fehlt
 * trotzdem eines der drei mit den Namen, gilt die Antwort als nicht gelesen.
 */
function readPeople(line) {
  let said = null;
  try { said = JSON.parse(line || "null"); } catch { /* keine lesbare Antwort */ }
  const lists = [said?.startpasswort, said?.administratoren, said?.ohne_zweiten_faktor];
  if (!lists.every((list) => Array.isArray(list) && list.every((name) => typeof name === "string"))) return {};
  const [start, admins, without] = lists;
  return { people: "yes", start, admins: admins.map((name) => ({ name, factor: !without.includes(name) })), refuses: said.oeffentlich_moeglich === false };
}

/**
 * Wohin `zugang privat` führt, und ob das Kit die Adresse mitgeben muss. Ab Arasul 0.23.0 merkt sich
 * das Gerät eine von Hand genannte Adresse auch, während es öffentlich ist, und sie geht dem
 * gefundenen Netz vor. Ein älteres vergisst sie beim Öffnen, und eines, das vor seiner Aktualisierung
 * geöffnet wurde, hat sie schon vergessen: dann gilt, was die Akte behalten hat (`kept`).
 */
export function wayBack(facts, { network = null, kept = null } = {}) {
  const here = (address) => Boolean(address) && facts.net.some((line) => line.endsWith(` ${address}`));
  const own = facts.checks === "yes" && here(facts.private_address) ? facts.private_address : network;
  if (own) return { address: own, name: "" };
  return here(kept) ? { address: String(kept), name: String(kept) } : { address: null, name: "" };
}

/** Ein Befehl an `./arasul`. Nur diese drei, und nur mit geprüften Wörtern. */
export function deviceCall(dir, what, value = "") {
  const calls = { open: "zugang oeffentlich", domain: "domain", back: "zugang privat" };
  return `cd '${dir.replace(/'/g, "'\\''")}' && ./arasul ${calls[what]}${value ? ` ${word(value)}` : ""} </dev/null 2>&1`;
}

// --- Die Menschen ---------------------------------------------------------------------------

/** Wer vor dem Umschalten noch etwas tun muss. `[]`: niemand. `null`: nicht zu lesen. */
export function peopleLines(facts) {
  if (facts.people !== "yes") return null;
  const lines = [];
  if (!facts.admins.length) {
    lines.push(t("There is no administrator on this server yet. First the first login, .ara/knowledge/server.md.", "An diesem Server gibt es noch keinen Administrator. Erst die erste Anmeldung, .ara/knowledge/server.de.md."));
  }
  if (facts.start.length) {
    lines.push(
      t(
        `Still on a password somebody else set: ${facts.start.join(", ")}. Each of them logs in once in the private network and chooses an own one. Arasul does not open before that.`,
        `Noch mit einem Passwort, das jemand anderes gesetzt hat: ${facts.start.join(", ")}. Jede dieser Personen meldet sich einmal im privaten Netz an und wählt ein eigenes. Vorher öffnet Arasul nicht.`
      )
    );
  }
  if (facts.refuses && facts.admins.length && !facts.start.length) {
    lines.push(t("Arasul says that it cannot be opened yet because of the accounts. Who is meant is said on the server by \`./arasul zugang pruefen\`.", "Arasul sagt, dass es wegen der Konten noch nicht geöffnet werden kann. Wer gemeint ist, sagt am Server \`./arasul zugang pruefen\`."));
  }
  const without = facts.admins.filter((a) => !a.factor).map((a) => a.name);
  if (without.length) {
    lines.push(
      t(
        `Administrators without a second factor: ${without.join(", ")}. Each of them, now and still in the private network: install an authenticator app on the phone, log in to Arasul, open "Second factor" in the settings, scan the picture with the app, type in the code.`,
        `Administratoren ohne zweiten Faktor: ${without.join(", ")}. Jede dieser Personen, jetzt und noch im privaten Netz: eine Authenticator-App aufs Telefon, in Arasul anmelden, in den Einstellungen „Zweiter Faktor“ öffnen, das Bild mit der App lesen, den Code eintippen.`
      ),
      t(
        "Arasul then shows ten recovery codes, once. They belong in the password manager or printed in the cupboard, not on the same phone. Codes and password never go into this chat. Whoever needs no administrator rights gets them taken away in the administration instead.",
        "Danach zeigt Arasul einmal zehn Wiederherstellungscodes. Sie gehören in den Passwortmanager oder ausgedruckt in den Schrank, nicht auf dasselbe Telefon. Codes und Passwort kommen nie in diesen Chat. Wer keine Rechte als Administrator braucht, dem nimmt man sie stattdessen in der Verwaltung."
      )
    );
  }
  return lines;
}

// --- Von außen --------------------------------------------------------------------------------

/** Wohin der Blick von außen geht. `ARA_OUTSIDE` (`adresse:port`) lenkt ihn für die Prüfungen um. */
function outsideTarget(address) {
  const [host, port] = String(process.env.ARA_OUTSIDE || "").split(":");
  return host ? { host, port: Number(port) } : { host: address, port: 443 };
}

/** Antwortet unter dieser Adresse etwas auf 443? Ohne Blick auf das Zertifikat. */
export function knocks(address, { timeout = 6000 } = {}) {
  return new Promise((done) => {
    const socket = tlsConnect({ ...outsideTarget(address), rejectUnauthorized: false });
    const end = (answer) => {
      socket.destroy();
      done(answer);
    };
    socket.setTimeout(timeout, () => end(false));
    socket.on("secureConnect", () => end(true));
    socket.on("error", () => end(false));
  });
}

/**
 * Die Seite, wie ein Fremder sie sieht: über die öffentliche Adresse, mit voller Prüfung des
 * Zertifikats. Die Adresse geht ausdrücklich mit, damit keine gemerkte Antwort und kein Eintrag im
 * Büronetz dazwischenkommt.
 */
export function fromOutside(name, address, { timeout = 10_000 } = {}) {
  return new Promise((done) => {
    const { host, port } = outsideTarget(address);
    const family = host.includes(":") ? 6 : 4;
    const call = request(
      {
        host: name, servername: name, port, path: "/", method: "GET", agent: false, timeout,
        lookup: (_, options, reply) => (options.all ? reply(null, [{ address: host, family }]) : reply(null, host, family)),
      },
      (answer) => {
        const certificate = answer.socket.getPeerCertificate();
        answer.resume();
        done({
          ok: answer.statusCode < 400,
          status: answer.statusCode,
          issuer: certificate.issuer?.O || certificate.issuer?.CN || "",
          until: certificate.valid_to ? day(0, new Date(certificate.valid_to)) : "",
        });
      }
    );
    call.on("timeout", () => call.destroy(Object.assign(new Error("timeout"), { code: "ETIMEDOUT" })));
    call.on("error", (error) => done({ ok: false, status: null, code: error.code || error.message }));
    call.end();
  });
}

const CERTIFICATE = /CERT|SELF_SIGNED|UNABLE_TO|ALTNAME/;

/** Was eine Absage von außen heißt, und was dann zu tun ist. */
export function outsideLine(result, name) {
  if (result.ok) {
    return t(`https://${name}/ answers from outside with a valid certificate (${result.issuer}, until ${result.until}). It renews itself.`, `https://${name}/ antwortet von außen mit einem gültigen Zertifikat (${result.issuer}, bis ${result.until}). Es erneuert sich selbst.`);
  }
  if (result.status) {
    return t(`https://${name}/ has a valid certificate, but Arasul answers with an error (${result.status}). Wait two minutes, then the same command again; if it stays, /maintain.`, `https://${name}/ hat ein gültiges Zertifikat, aber Arasul antwortet mit einem Fehler (${result.status}). Zwei Minuten warten, dann derselbe Befehl noch einmal; bleibt es dabei, /maintain.`);
  }
  if (CERTIFICATE.test(result.code)) {
    return t(`https://${name}/ answers, but not with a valid certificate for this name (${result.code}).`, `https://${name}/ antwortet, aber nicht mit einem gültigen Zertifikat für diesen Namen (${result.code}).`);
  }
  return firewallLine(t(`https://${name}/ does not answer from outside.`, `https://${name}/ antwortet von außen nicht.`));
}

export function firewallLine(what) {
  return `${what} ${t("Nearly always the hoster's own firewall is in the way: open TCP port 443 for everybody in the hoster's administration, 80 too, and nothing else. Then the same command again.", "Fast immer steht die eigene Firewall des Hosters im Weg: in der Verwaltung beim Hoster TCP-Port 443 für alle öffnen, dazu 80, und sonst nichts. Danach derselbe Befehl noch einmal.")}`;
}

// --- Was das Gerät sagt ------------------------------------------------------------------------

/**
 * Ab Arasul 0.23.0 endet `domain` auch dann mit einem Fehler, wenn das Zertifikat da ist und Arasul
 * unter dem Namen noch nicht antwortet. Die Domain bleibt dabei gesetzt, und ein weiterer Aufruf holt
 * kein neues Zertifikat.
 */
export const certificateButSilent = (output) => /Zertifikat fuer \S+ ist da, aber Arasul antwortet/i.test(String(output || ""));

/** Warum kein Zertifikat kam, und der nächste Schritt. Die Kennungen sind die des ACME-Standards. */
export function certificateFailure(output) {
  const said = String(output || "");
  if (/rateLimited|too many/i.test(said)) {
    return { id: "limit", text: t("The issuer takes no more attempts for now, there were too many. Wait until the time it names, at least one hour, and do not try in between.", "Der Aussteller nimmt gerade keinen Versuch mehr an, es waren zu viele. Warten bis zu der Zeit, die er nennt, mindestens eine Stunde, und dazwischen nicht probieren.") };
  }
  if (/acme:error:caa/i.test(said)) {
    return { id: "caa", text: t("The domain does not allow this issuer (CAA). Whoever manages the domain adds the issuer, then the same command again.", "Die Domain erlaubt diesen Aussteller nicht (CAA). Wer die Domain verwaltet, trägt ihn nach, danach derselbe Befehl noch einmal.") };
  }
  if (/acme:error:dns|NXDOMAIN|zeigt noch nirgendwohin/i.test(said)) {
    return { id: "dns", text: t("The name has not got around everywhere yet. Wait an hour, then the same command again.", "Der Name hat sich noch nicht überall herumgesprochen. Eine Stunde warten, dann derselbe Befehl noch einmal.") };
  }
  // Der Server kommt nicht zum Aussteller. Das ist die andere Richtung als `acme:error:connection`.
  if (!/acme:error:/i.test(said) && /get directory|dial tcp|no such host|i\/o timeout/i.test(said)) {
    return { id: "issuer", text: t("The server does not reach the issuer of the certificate. Mostly the issuer is down or the hoster blocks the way out. Wait an hour, then the same command again; if it stays, ask the hoster whether outgoing calls on port 443 are allowed.", "Der Server erreicht den Aussteller des Zertifikats nicht. Meist ist der gerade gestört, oder der Hoster sperrt den Weg hinaus. Eine Stunde warten, dann derselbe Befehl noch einmal; bleibt es dabei, beim Hoster fragen, ob ausgehende Aufrufe auf Port 443 erlaubt sind.") };
  }
  if (/acme:error:connection|timeout during connect/i.test(said)) {
    return { id: "connection", text: firewallLine(t("The issuer does not reach this server.", "Der Aussteller erreicht diesen Server nicht.")) };
  }
  if (/acme:error:(unauthorized|tls|incorrectResponse)/i.test(said)) {
    return { id: "other", text: t("Under this name something other than Arasul answers, mostly a service in front of it (at Cloudflare the orange cloud). Switch it to \"DNS only\" for this name, then the same command again.", "Unter diesem Namen antwortet etwas anderes als Arasul, meist ein Dienst davor (bei Cloudflare die orange Wolke). Ihn für diesen Namen auf „Nur DNS“ stellen, danach derselbe Befehl noch einmal.") };
  }
  if (/Reverse Proxy ist nicht/i.test(said)) {
    return { id: "proxy", text: t("The part of Arasul that takes the calls did not start anew. /maintain looks for the cause, then the same command again.", "Der Teil von Arasul, der die Aufrufe annimmt, ist nicht neu gestartet. /maintain sucht die Ursache, danach derselbe Befehl noch einmal.") };
  }
  return { id: "unknown", text: t("The reason is not clear from the answer. Check first whether port 443 is open at the hoster, wait an hour, then the same command again. The issuer allows only a few failed attempts.", "Der Grund geht aus der Antwort nicht hervor. Prüf zuerst, ob Port 443 beim Hoster offen ist, warte eine Stunde, dann derselbe Befehl noch einmal. Der Aussteller erlaubt nur wenige Fehlversuche.") };
}

/** Warum `zugang oeffentlich` ablehnt. Am Gerät blieb dann alles, wie es war. */
export function openFailure(output) {
  const said = String(output || "");
  if (/Startpasswort\. Oeffentlich|mit Startpasswort/i.test(said)) return t("Somebody got a start password in the meantime. That person logs in and chooses an own one, then the same command again.", "Inzwischen hat jemand ein Startpasswort bekommen. Diese Person meldet sich an und wählt ein eigenes, danach derselbe Befehl noch einmal.");
  if (/Datenbank antwortet nicht/i.test(said)) return t("The database of the server does not answer. /maintain looks for the cause, then the same command again.", "Die Datenbank des Servers antwortet nicht. /maintain sucht die Ursache, danach derselbe Befehl noch einmal.");
  return certificateFailure(said).id === "proxy" ? certificateFailure(said).text : t("Read the last lines of the server, fix what they name, then the same command again.", "Lies die letzten Zeilen des Servers, beheb, was sie nennen, danach derselbe Befehl noch einmal.");
}

/** Was Docker beim Umstellen mitschreibt. Es sagt nichts über den Grund. */
const DOCKER_NOISE = /^(Container|Network|Volume|Image) \S+ +\w+$|^\[\+\]/;

/** Die letzten Zeilen des Geräts, ohne Farben, ohne leere und ohne die von Docker. */
export function lastWords(output, count = 4) {
  return stripAnsi(String(output || "")).split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !DOCKER_NOISE.test(line)).slice(-count).map((line) => `  ${line.slice(0, 400)}`);
}

// --- Das Angebot in `/device` ---------------------------------------------------------------------

/**
 * Nach der Einrichtung im privaten Netz, einmal: Es gibt diesen Weg. Empfohlen wird er nicht, und wer
 * nein sagt, hört davon nicht wieder (`domain: declined`).
 */
export function ownAddressStep({ access, reached, domain, device, customer = null }) {
  const call = `node .ara/tools/address.mjs${customer ? ` --customer ${customer}` : ""} --device ${device}`;
  if (access?.access === "public") {
    return [t(`This server is open on the internet${domain ? `, https://${domain}/` : ""}. Does the address work from outside, and the way back: ${call}`, `Dieser Server ist im Internet offen${domain ? `, https://${domain}/` : ""}. Ob die Adresse von außen geht, und der Weg zurück: ${call}`)];
  }
  if (access?.access !== "private" || !reached || domain === "declined") return [];
  return [
    t(
      `On request: an address of its own in the browser, such as https://arasul.your-company.com, without the certificate warning and without the private network. For the beginning staying in the private network is recommended. Ask once. Yes: ${call}. No: ${call} --decline`,
      `Auf Wunsch: eine eigene Adresse im Browser, etwa https://arasul.eure-firma.de, ohne Warnung vor dem Zertifikat und ohne das private Netz. Für den Anfang ist empfohlen, im privaten Netz zu bleiben. Frag einmal. Ja: ${call}. Nein: ${call} --decline`
    ),
  ];
}

// --- Was die Firma vorher wissen muss -------------------------------------------------------------

/** Vor der Zustimmung, Wort für Wort. Die Empfehlung für den Anfang bleibt das private Netz. */
export function noticeLines(name, { docker = "", back }) {
  return [
    t("What changes, to be read out before the yes:", "Was sich ändert, vor dem Ja vorzulesen:"),
    t(`- The server then stands on the internet: anybody can open the login page at https://${name}/. Nobody gets further without an account. For the beginning the private network stays the recommendation.`, `- Der Server steht dann im Internet: jeder kann unter https://${name}/ die Anmeldeseite öffnen. Weiter kommt ohne Konto niemand. Für den Anfang bleibt das private Netz die Empfehlung.`),
    t("- Every administrator needs an authenticator app on the phone, also everyone who becomes one later. If the phone is gone and no recovery code is left, the second factor can be switched off on the server itself.", "- Jeder Administrator braucht eine Authenticator-App auf dem Telefon, auch jeder, der später einer wird. Ist das Telefon weg und kein Wiederherstellungscode mehr da, lässt sich der zweite Faktor am Server selbst ausschalten."),
    t(`- The name ${name} then stands in public directories of certificates, for good. It should give nothing away that is nobody's business.`, `- Der Name ${name} steht danach in öffentlichen Verzeichnissen für Zertifikate, auf Dauer. Er sollte nichts verraten, was niemanden etwas angeht.`),
    t(`- IPv6 needs Docker 28 or newer, this server has ${docker || "an unknown version"}. Without it Arasul answers over IPv4, that is enough.`, `- IPv6 braucht Docker ab 28, dieser Server hat ${docker || "eine unbekannte Fassung"}. Ohne das antwortet Arasul über IPv4, das genügt.`),
    t("- Whoever has a second factor gets a password of its own for the company folder, in the settings. Computers already connected go on.", "- Wer einen zweiten Faktor hat, bekommt für den Firmenordner ein eigenes Passwort, in den Einstellungen. Schon verbundene Rechner laufen weiter."),
    t("- During the switch Arasul is away for about a minute. The private network goes on working beside it.", "- Beim Umschalten ist Arasul etwa eine Minute weg. Das private Netz funktioniert daneben weiter."),
    t(`- The way back into the private network, at any time: ${back}`, `- Der Weg zurück ins private Netz, jederzeit: ${back}`),
  ];
}
