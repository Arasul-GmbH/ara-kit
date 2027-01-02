/**
 * Technische Rückmeldung an Arasul: was gesendet werden darf, wann, und was davon hier bleibt.
 *
 * Vertrag: arasul-website, apps/web/docs/api-kit.md. Verfahren: `.ara/knowledge/telemetry.md`.
 *
 * Drei Regeln, und jede steht hier im Code und nicht nur im Text:
 *
 *   1. **Ohne Ja geht nichts hinaus.** Zugestimmt wird zweimal: auf der Website beim Start der
 *      Gratismonate und hier, nachdem die Feldliste gezeigt wurde. `maySend` prüft die eine Hälfte,
 *      der Server die andere. Ohne Ja startet nicht einmal der Prozess, der senden würde.
 *   2. **Nur Werte aus festen Listen.** Ein Werkzeug meldet einen Schritt und eine Kennung.
 *      `buildReport` baut daraus den Körper, `validReport` weist alles ab, was in keiner Liste steht.
 *      Der Wortlaut eines Fehlers kommt höchstens bis `classify`, und dort kommt nur eine Kennung
 *      heraus. So kann kein Pfad, Name oder Rechner mitgehen.
 *   3. **Nichts wartet.** Gesendet wird beim Ende des Werkzeugs von einem abgelösten Prozess mit
 *      kurzer Frist. Ohne Netz ist die Meldung weg, und die Arbeit merkt davon nichts.
 *
 * Der Zustand liegt unter `business/.telemetry/` (ARA_TELEMETRY_DIR lenkt ihn für den Selbsttest
 * um): `state.json` mit Antwort, Gratiszeit und Widerruf, `sent.jsonl` mit jeder Sendung. Der
 * Installationscode steht in keiner der beiden Dateien.
 */

import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { inCloud } from "./cloud.mjs";
import { t } from "./i18n.mjs";
import { BUSINESS, ROOT, daysUntil, devicePath, listCustomers, listDevices, now, readFrontmatter, today } from "./kit.mjs";
import { TOKEN_SHAPE, cleanToken, portalBase } from "./licence.mjs";
import { FREE_END } from "./plans.mjs";
import { forgetSecret, getSecret, setSecret } from "./secrets.mjs";

export const CALL = "node .ara/tools/telemetry.mjs";

// --- Die festen Listen, wortgleich mit dem Vertrag -----------------------------

export const STEPS = Object.freeze([
  "kit_start", "server_wahl", "geraet_pruefen", "code_einloesen", "herunterladen", "installieren", "lizenz_holen",
  "prozess_aufnehmen", "app_bauen", "app_testen", "app_ausrollen", "rueckmeldungen_holen", "aktualisieren",
]);
export const RESULTS = Object.freeze(["ok", "fehler", "abgebrochen"]);
export const FAULTS = Object.freeze([
  "code_abgelehnt", "abo_beendet", "anderes_geraet", "portal_nicht_erreichbar", "kein_installer", "server_nicht_erreichbar",
  "anmeldung_abgelehnt", "rechte_fehlen", "prozessor_passt_nicht", "system_passt_nicht", "speicher_zu_klein", "platte_zu_klein",
  "programm_fehlt", "anschluss_belegt", "netz_unterbrochen", "pruefsumme_falsch", "schalter_unbekannt", "installer_abgebrochen",
  "dienst_startet_nicht", "lizenz_abgelehnt", "bau_fehlgeschlagen", "test_fehlgeschlagen", "ausrollen_fehlgeschlagen",
  "zeit_ueberschritten", "sonstiges",
]);
export const ARCHITECTURES = Object.freeze(["x86_64", "arm64", "andere", "unbekannt"]);
export const RAM_CLASSES = Object.freeze(["unter_8", "8_bis_15", "16_bis_31", "32_bis_63", "64_bis_127", "ab_128", "unbekannt"]);
export const SYSTEMS = Object.freeze(["ubuntu_22", "ubuntu_24", "ubuntu_26", "debian_12", "debian_13", "anderes_linux", "macos", "windows", "unbekannt"]);

/** Der Stand der Feldliste. Kommt ein Feld dazu, ändert er sich, und das Kit fragt neu, statt still mehr zu senden. */
export const FIELDS_VERSION = "2026-12-31";

const VERSION_SHAPE = /^\d{1,3}\.\d{1,4}\.\d{1,4}$/;
const UNKNOWN_DEVICE = Object.freeze({ architektur: "unbekannt", ram: "unbekannt", system: "unbekannt" });

/** Drei Zahlen oder nichts. */
export function versionOnly(value) {
  const text = String(value ?? "").trim().replace(/^v/, "");
  return VERSION_SHAPE.test(text) ? text : null;
}

/** Aus dem Befund eines Geräts drei Klassen. Modell, Name und Adresse bleiben hier zurück. */
export function deviceClass(found) {
  if (!found) return { ...UNKNOWN_DEVICE };
  const arch = String(found.arch || "").toLowerCase();
  const os = String(found.os || "");
  const gb = found.memoryGb === null || found.memoryGb === undefined || found.memoryGb === "" ? NaN : Number(found.memoryGb);
  const known = os && !/^(unknown|unbekannt)$/i.test(os);
  const release = os.match(/^(ubuntu|debian)\D*(\d+)/i);
  const named = release ? `${release[1].toLowerCase()}_${release[2]}` : null;
  return {
    architektur: /^(x86_64|amd64)$/.test(arch) ? "x86_64" : /^(aarch64|arm64)$/.test(arch) ? "arm64" : !arch || /^(unknown|unbekannt)$/.test(arch) ? "unbekannt" : "andere",
    ram: !Number.isFinite(gb) ? "unbekannt" : gb < 8 ? "unter_8" : gb < 16 ? "8_bis_15" : gb < 32 ? "16_bis_31" : gb < 64 ? "32_bis_63" : gb < 128 ? "64_bis_127" : "ab_128",
    // Ein Arbeitsplatz, der kein Mac ist, ist Windows, auch wenn das Linux darin sich als Ubuntu meldet.
    system: !known ? "unbekannt" : /^mac ?os/i.test(os) ? "macos" : found.verdict === "workstation" || /windows|microsoft|wsl/i.test(os) ? "windows" : SYSTEMS.includes(named) ? named : "anderes_linux",
  };
}

// --- Vom Wortlaut zur Kennung ----------------------------------------------------

const PATTERNS = [
  ["schalter_unbekannt", /unknown option|unrecognized option|unbekannte[rs]? (option|schalter)/i],
  ["anmeldung_abgelehnt", /permission denied \((publickey|password|keyboard)|too many authentication failures/i],
  ["rechte_fehlen", /must be run as root|a password is required|not in the sudoers|permission denied(?! \((publickey|password|keyboard))/i],
  ["platte_zu_klein", /no space left on device|kein speicherplatz|nicht genug (freier )?(speicher)?platz/i],
  ["speicher_zu_klein", /cannot allocate memory|out of memory/i],
  ["anschluss_belegt", /address already in use|port is already allocated/i],
  ["pruefsumme_falsch", /checksum (mismatch|does not match)|prüfsumme (stimmt nicht|falsch|passt nicht)/i],
  ["programm_fehlt", /command not found/i],
  ["dienst_startet_nicht", /\bis unhealthy\b|failed to start\b/i],
  ["server_nicht_erreichbar", /connection refused|no route to host|host is down|could not resolve|operation timed out|connection timed out|ECONNREFUSED|EHOSTUNREACH|ENOTFOUND/i],
  ["netz_unterbrochen", /broken pipe|connection reset|closed by remote host|ECONNRESET|EPIPE/i],
];

/** Welche Kennungen aus der Ausgabe eines Installers folgen dürfen: „connection refused" heißt dort nicht, dass der Server weg ist. */
export const INSTALLER_FAULTS = Object.freeze(["schalter_unbekannt", "rechte_fehlen", "platte_zu_klein", "speicher_zu_klein", "anschluss_belegt", "pruefsumme_falsch", "programm_fehlt", "dienst_startet_nicht"]);
export const NETWORK_FAULTS = Object.freeze(["anmeldung_abgelehnt", "server_nicht_erreichbar", "netz_unterbrochen", "platte_zu_klein", "rechte_fehlen"]);

/**
 * Eine Kennung aus einem Fehlertext. Passt keine oder passen mehrere, bleibt es bei `fallback`:
 * geraten wird nicht. Gelesen werden nur die letzten Zeilen, dort steht der Grund eines Abbruchs.
 * Heraus kommt immer ein Wort aus der Liste, nie ein Stück des Textes.
 */
export function classify(text, { allow = FAULTS, fallback = "sonstiges" } = {}) {
  const tail = String(text || "").split(/\r?\n/).filter((line) => line.trim()).slice(-15).join("\n");
  const hits = PATTERNS.filter(([id, pattern]) => allow.includes(id) && pattern.test(tail)).map(([id]) => id);
  return hits.length === 1 ? hits[0] : fallback;
}

// --- Der Körper einer Meldung ------------------------------------------------------

export function kitVersion() {
  try {
    return versionOnly(readFileSync(join(ROOT, ".ara", "VERSION"), "utf8"));
  } catch {
    return null;
  }
}

/** Der Körper ohne den Code. Was in keiner Liste steht, wird zur ehrlichen Lücke, nicht zum Text. */
export function buildReport({ step, result, fault = null, arasul = null, device = null, kit = kitVersion() }) {
  return {
    schritt: step,
    ergebnis: result,
    fehler: result === "fehler" ? (FAULTS.includes(fault) ? fault : "sonstiges") : null,
    kit,
    arasul: versionOnly(arasul),
    geraet: device ? { architektur: device.architektur, ram: device.ram, system: device.system } : { ...UNKNOWN_DEVICE },
  };
}

const onlyKeys = (value, keys) => Boolean(value) && typeof value === "object" && !Array.isArray(value) && Object.keys(value).sort().join() === [...keys].sort().join();

/** Hält eine Meldung gegen die Listen. Die letzte Schranke vor dem Netz, in beiden Prozessen. */
export function validReport(report) {
  return (
    onlyKeys(report, ["schritt", "ergebnis", "fehler", "kit", "arasul", "geraet"]) &&
    onlyKeys(report.geraet, ["architektur", "ram", "system"]) &&
    STEPS.includes(report.schritt) &&
    RESULTS.includes(report.ergebnis) &&
    (report.ergebnis === "fehler" ? FAULTS.includes(report.fehler) : report.fehler === null) &&
    typeof report.kit === "string" && VERSION_SHAPE.test(report.kit) &&
    (report.arasul === null || (typeof report.arasul === "string" && VERSION_SHAPE.test(report.arasul))) &&
    ARCHITECTURES.includes(report.geraet.architektur) &&
    RAM_CLASSES.includes(report.geraet.ram) &&
    SYSTEMS.includes(report.geraet.system)
  );
}

// --- Der Zustand ---------------------------------------------------------------------

const dir = () => process.env.ARA_TELEMETRY_DIR || join(BUSINESS, ".telemetry");
const stateFile = () => join(dir(), "state.json");
const sentFile = () => join(dir(), "sent.jsonl");

export function telemetryState() {
  try {
    const state = JSON.parse(readFileSync(stateFile(), "utf8"));
    return state && typeof state === "object" && !Array.isArray(state) ? state : {};
  } catch {
    return {};
  }
}

/** Schreibt Änderungen. `undefined` nimmt ein Feld heraus. Erst daneben, dann umbenannt: nie eine halbe Datei. */
export function changeState(changes) {
  const next = { ...telemetryState(), ...changes };
  mkdirSync(dir(), { recursive: true });
  const work = `${stateFile()}.${process.pid}`;
  writeFileSync(work, JSON.stringify(next, null, 2) + "\n", { mode: 0o600 });
  renameSync(work, stateFile());
  return next;
}

/** Woran das Kit einen Code wiedererkennt, ohne ihn aufzuschreiben. */
export function codeMark(code) {
  return createHash("sha256").update(String(code)).digest("hex").slice(0, 16);
}

export function storedCode() {
  const code = cleanToken(getSecret("ARASUL_TOKEN") || "");
  return TOKEN_SHAPE.test(code) ? code : null;
}

const agreed = (state) => state.consent?.answer === "yes" && state.consent.fields === FIELDS_VERSION && !state.off;

/** Die Hälfte des Kits an der Zustimmung: Ja gesagt, zu dieser Feldliste, zu diesem Code, nicht abgeschaltet. */
export function maySend(state, code) {
  return Boolean(code) && agreed(state) && state.consent.code === codeMark(code) && state.revoked?.code !== codeMark(code);
}

const LOCAL = ["localhost", "127.0.0.1", "::1"];

/**
 * Läuft das Kit auf dem Gerät der Firma selbst? Von dort sendet es nie. Ein Linux, dessen Akte
 * `localhost` als Adresse trägt, ist der Server und nicht der Rechner dessen, der baut.
 */
export function onCompanyDevice(platform = process.platform) {
  if (platform !== "linux") return false;
  return [null, ...listCustomers()].some((customer) =>
    listDevices(customer).some((name) => {
      const { fields } = readFrontmatter(join(devicePath(customer, name), "device.md"));
      return LOCAL.includes(fields.address || fields.hostname || "") && fields.verdict !== "workstation";
    })
  );
}

/** Die Geräteart aus der einzigen Akte, die es gibt. Bei keiner oder mehreren bleibt sie offen. */
export function classFromFile(fields = null) {
  let from = fields;
  if (!from) {
    const files = [null, ...listCustomers()].flatMap((customer) => listDevices(customer).map((name) => join(devicePath(customer, name), "device.md")));
    if (files.length !== 1) return { ...UNKNOWN_DEVICE };
    from = readFrontmatter(files[0]).fields;
  }
  return deviceClass({ arch: from.arch, os: from.os, verdict: from.verdict });
}

// --- Schritte melden -------------------------------------------------------------------

let current = null;
let muted = false;
let hooked = false;
const queue = [];

/** Ein Schritt beginnt. Ein offener davor wird nicht gemeldet, er ist in diesem aufgegangen. */
export function step(name, { device = null, arasul = null } = {}) {
  current = { step: name, fault: null, device, arasul };
  if (hooked) return;
  hooked = true;
  process.on("exit", (status) => {
    if (current) done(status === 0 ? "ok" : "fehler");
    dispatch();
  });
  remindFree();
}

/**
 * Wartet auf `work` und meldet einen Abbruch mit Strg+C in dieser Zeit als „abgebrochen“.
 *
 * Nur um ein echtes Warten herum. Ein Griff nach dem Signal gilt sonst auch, während `spawnSync` läuft:
 * dann stirbt nur das gerufene Programm, und das Werkzeug macht mit dem nächsten Schritt weiter, statt
 * aufzuhören. Ohne Ja bleibt der Abbruch ganz, was er ohne die Rückmeldung ist.
 */
export async function abortable(work) {
  if (!current || !agreed(telemetryState())) return work;
  const stops = [["SIGINT", 130], ["SIGTERM", 143]].map(([signal, status]) => {
    const stop = () => {
      done("abgebrochen");
      process.exit(status);
    };
    process.once(signal, stop);
    return () => process.off(signal, stop);
  });
  try {
    return await work;
  } finally {
    for (const undo of stops) undo();
  }
}

/** Woran der offene Schritt gleich scheitert, falls er scheitert. Nur eine Kennung aus der Liste. */
export function fault(id) {
  if (current) current.fault = id;
}

/** Was über Gerät oder Fassung inzwischen feststeht. */
export function about(changes) {
  if (current) Object.assign(current, changes);
}

/** Der offene Schritt ist zu Ende. */
export function done(result = "ok", id = null) {
  if (!current) return;
  const { step: name, fault: noted, device, arasul } = current;
  current = null;
  queue.push(buildReport({ step: name, result, fault: id || noted, device, arasul }));
}

/** Der offene Schritt war keiner. */
export function drop() {
  current = null;
}

/** Dieser Lauf meldet nichts, etwa weil er auf dem Server der Firma selbst läuft. */
export function mute() {
  muted = true;
}

const RETRY_MINUTES = 10;
const revocationDue = (state) => Boolean(state.revoked?.pending) && !(Date.now() - Date.parse(state.revoked.tried || 0) < RETRY_MINUTES * 60_000);

/** Beim Ende des Werkzeugs: einen Prozess lossschicken und nicht auf ihn warten. Ohne Ja gibt es keinen. */
function dispatch() {
  try {
    if (inCloud()) return;
    const state = telemetryState();
    const reports = !muted && agreed(state) ? queue.filter(validReport) : [];
    if (!reports.length && !revocationDue(state)) return;
    // In der Prozessliste stehen damit nur Wörter aus den Listen. Den Code liest der Prozess selbst.
    spawn(process.execPath, [join(ROOT, ".ara", "tools", "telemetry.mjs"), "--send-now", JSON.stringify(reports)], {
      detached: true,
      stdio: "ignore",
      windowsHide: true,
      cwd: ROOT,
    })
      .on("error", () => {})
      .unref();
  } catch {
    // Eine Rückmeldung, die nicht geht, ist kein Fehler des Werkzeugs.
  }
}

// --- Senden ------------------------------------------------------------------------------

export const ROUTES = Object.freeze({
  report: "/api/kit/rueckmeldung",
  text: "/api/kit/rueckmeldung/text",
  revoke: "/api/kit/rueckmeldung/widerruf",
  inquiry: "/api/kit/anfrage",
});

function log(entry) {
  mkdirSync(dir(), { recursive: true });
  appendFileSync(sentFile(), JSON.stringify(entry) + "\n", { mode: 0o600 });
}

/**
 * Eine Anfrage an Arasul. **Was hinausgeht, steht vorher im Protokoll**, ohne den Code; lässt es sich
 * nicht aufschreiben, geht es nicht hinaus. Umleitungen werden nicht verfolgt, der Code ginge mit.
 */
export async function post(route, body, { timeout = 5_000 } = {}) {
  const { code, ...shown } = body;
  const id = randomUUID().slice(0, 8);
  log({ id, at: now(), route, body: shown, ...(code ? { with_code: true } : {}) });
  let out;
  try {
    const response = await fetch(new URL(route, portalBase()), {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
      redirect: "error",
      signal: AbortSignal.timeout(timeout),
    });
    const data = await response.json().catch(() => null);
    const ok = response.ok && data?.ok === true;
    out = { ok, reachable: true, status: response.status, error: ok ? null : typeof data?.fehler === "string" ? data.fehler : null, data };
  } catch {
    out = { ok: false, reachable: false, status: null, error: null, data: null };
  }
  log({ id, answer: out.ok ? "ok" : out.error || (out.reachable ? `status_${out.status}` : "keine_antwort") });
  return out;
}

/** Der abgelöste Prozess: prüft alles noch einmal selbst und sendet der Reihe nach. */
export async function sendReports(reports) {
  if (inCloud()) return;
  if (revocationDue(telemetryState())) await revokeNow();
  const code = storedCode();
  for (const report of Array.isArray(reports) ? reports : []) {
    // Je Meldung neu gelesen: wer mittendrin abschaltet, hat abgeschaltet.
    if (!maySend(telemetryState(), code) || onCompanyDevice()) return;
    if (!validReport(report)) continue;
    const answer = await post(ROUTES.report, { code, ...report });
    if (answer.error === "keine_zustimmung") {
      changeState({ off: { at: now(), by: "server" } });
      return;
    }
    // Kein Netz, zu viele oder Dienst aus: verwerfen. Beim nächsten Schritt kommt die nächste.
    if (!answer.ok) return;
  }
}

/** Wo der Code liegt, solange sein Widerruf noch aussteht: im Betrieb kann längst ein neuer hinterlegt sein. */
const REVOKE_REF = "ARASUL_TOKEN_REVOKE";

/** Den Widerruf senden, jetzt oder nachgeholt. Hier sendet das Kit danach so oder so nichts mehr. */
export async function revokeNow(code = null) {
  const state = telemetryState();
  const target = code || getSecret(REVOKE_REF);
  if (!target || !state.revoked) return { ok: false, reachable: true, error: "kein_code" };
  const answer = await post(ROUTES.revoke, { code: target, loeschen: Boolean(state.revoked.delete) }, { timeout: 10_000 });
  const pending = !answer.ok && !["code_unbekannt", "anfrage_ungueltig"].includes(answer.error);
  if (pending) setSecret(REVOKE_REF, target);
  else forgetSecret(REVOKE_REF);
  changeState({ revoked: { ...state.revoked, pending, tried: new Date().toISOString(), ...(answer.ok ? { confirmed: now(), deleted: answer.data?.geloescht ?? null } : {}) } });
  return { ...answer, pending };
}

/** Alles, was hinausging, der Reihe nach, mit der Antwort. */
export function sentEntries() {
  if (!existsSync(sentFile())) return [];
  const entries = new Map();
  for (const line of readFileSync(sentFile(), "utf8").split("\n").filter(Boolean)) {
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }
    if (entry.route) entries.set(entry.id, { ...entry, answer: null });
    else if (entries.has(entry.id)) entries.get(entry.id).answer = entry.answer;
  }
  return [...entries.values()];
}

// --- Die Gratismonate ---------------------------------------------------------------------

/** So viele Tage vor dem Ende meldet sich das Kit, höchstens einmal am Tag. */
export const FREE_NOTICE_DAYS = 21;
const FREE_NOTICE_AFTER = 60;

function monthsLater(date, months) {
  const [year, month, day] = date.split("-").map(Number);
  const last = new Date(year, month - 1 + months + 1, 0).getDate();
  const end = new Date(year, month - 1 + months, Math.min(day, last));
  const pad = (n) => String(n).padStart(2, "0");
  return `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`;
}

/** Welchen Link zur Kasse das Kit zuletzt genannt hat. Gemerkt wird nur der zu den Gratismonaten. */
export function noteCheckout({ free = false } = {}) {
  if (Boolean(telemetryState().free_link) !== free) changeState({ free_link: free || undefined });
}

/**
 * Woher ein Code stammt, der gerade mit --store hereinkommt: `free`, `paid` oder `null`. Ohne --free
 * ist es ein gekaufter. Zuletzt den Gratis-Link genannt und dann ohne --free hinterlegt, das passt
 * nicht zusammen: dann weiß das Kit es nicht.
 */
export function incomingKind(code, { free = false } = {}) {
  const state = telemetryState();
  if (free || state.free?.code === codeMark(code)) return "free";
  return state.free_link ? null : "paid";
}

/** Länger als drei Monate voraus endet kein Gratis-Code. */
const FREE_DAYS_MAX = 93;

/**
 * Woher ein hinterlegter oder eingefügter Code stammt, soweit das Kit es sicher weiß: `free`, `paid`
 * oder `null`. Das Portal antwortet bei beiden gleich. `null` heißt: von Hand oder von einem Kit vor
 * 0.127.0 hinterlegt, nur für einen Aufruf eingefügt, oder die Angaben passen nicht zusammen. Ein Ende
 * weiter als drei Monate voraus entscheidet für das Abo, was immer notiert ist.
 */
export function codeKind(code, until = null) {
  if (!code) return null;
  if (until && daysUntil(until) > FREE_DAYS_MAX) return "paid";
  const state = telemetryState();
  const mark = codeMark(code);
  return state.free?.code === mark ? "free" : state.paid === mark ? "paid" : null;
}

/** Ein Code ist hinterlegt. Ein Gratis-Code fängt eine Gratiszeit an, ein anderer beendet sie. */
export function noteCode(code, { free = false, since = today() } = {}) {
  const state = telemetryState();
  const mark = codeMark(code);
  const kind = incomingKind(code, { free });
  const changes = { paid: kind === "paid" ? mark : undefined };
  if (free) Object.assign(changes, { free: state.free?.code === mark ? state.free : { code: mark, ...(since ? { since } : {}) }, free_link: undefined });
  else if (state.free && state.free.code !== mark) Object.assign(changes, { free: undefined, noticed: undefined });
  if (Object.entries(changes).some(([key, value]) => state[key] !== value)) changeState(changes);
}

/** Das Ende, wie es die Lizenz sagt. Nur für den Code, zu dem die Gratiszeit gehört. */
export function noteFreeEnd(code, until) {
  const { free } = telemetryState();
  if (!until || !code || free?.code !== codeMark(code)) return;
  // Als gratis hinterlegt, aber das Ende sagt Abo: dann endet hier auch nichts von selbst.
  if (codeKind(code, until) === "paid") changeState({ free: undefined, noticed: undefined, paid: codeMark(code) });
  else if (free.until !== until) changeState({ free: { ...free, until } });
}

/**
 * Wann die Gratismonate enden. Aus der Lizenz, sonst spätestens drei Monate nach dem Tag, an dem der
 * Code hier ankam: früher als der Code ist er nicht entstanden. Weiß das Kit beides nicht, `null`.
 */
export function freeEnd(state = telemetryState()) {
  if (!state.free) return null;
  if (state.free.until) return { date: state.free.until, exact: true };
  return state.free.since ? { date: monthsLater(state.free.since, 3), exact: false } : null;
}

/** Was zum Ende der Gratismonate zu sagen ist, oder nichts. `always` auch lange vorher. */
export function freeLines({ always = false, state = telemetryState() } = {}) {
  const end = freeEnd(state);
  if (!end) return [];
  const days = daysUntil(end.date);
  if (!always && (days > FREE_NOTICE_DAYS || days < -FREE_NOTICE_AFTER)) return [];
  const when = end.exact ? t(`on ${end.date}`, `am ${end.date}`) : t(`on ${end.date} at the latest`, `spätestens am ${end.date}`);
  return [
    days < 0
      ? t(`The three free months of Arasul ended ${when}.`, `Die drei Gratismonate von Arasul sind ${when} zu Ende gegangen.`)
      : t(`The three free months of Arasul end ${when}, that is in ${days} day${days === 1 ? "" : "s"}.`, `Die drei Gratismonate von Arasul enden ${when}, das ist in ${days} ${days === 1 ? "Tag" : "Tagen"}.`),
    t(FREE_END.en, FREE_END.de),
  ];
}

/** Dieselben Zeilen einmal am Tag auf der Fehlerausgabe, damit eine Auswertung als JSON heil bleibt. */
export function remindFree() {
  try {
    const state = telemetryState();
    if (!state.free || state.noticed === today()) return;
    const lines = freeLines({ state });
    if (!lines.length) return;
    changeState({ noticed: today() });
    console.error([t("Say this to the human:", "Sag das dem Menschen:"), ...lines].join("\n") + "\n");
  } catch {
    // Eine Erinnerung hält kein Werkzeug auf.
  }
}

// --- Was der Mensch liest ------------------------------------------------------------------

/** Die genaue Feldliste, mit jedem erlaubten Wert. */
export function fieldLines() {
  const list = (values) => values.join(", ");
  return [
    t("Exactly this goes to Arasul, after each step, and nothing else:", "Genau das geht nach jedem Schritt an Arasul, und sonst nichts:"),
    t("  - the installation code, by which Arasul knows which company it is; stored there only as a checksum", "  - der Installationscode, an dem Arasul die Firma erkennt; gespeichert wird dort nur seine Prüfsumme"),
    t(`  - the step (\`schritt\`), one of: ${list(STEPS)}`, `  - der Schritt (\`schritt\`), einer von: ${list(STEPS)}`),
    t(`  - how it went (\`ergebnis\`): ${list(RESULTS)}`, `  - wie er ausging (\`ergebnis\`): ${list(RESULTS)}`),
    t(`  - for an error, one word from this list (\`fehler\`): ${list(FAULTS)}`, `  - bei einem Fehler ein Wort aus dieser Liste (\`fehler\`): ${list(FAULTS)}`),
    t("  - the version of the kit (`kit`) and of Arasul (`arasul`), three numbers each", "  - die Fassung des Kits (`kit`) und die von Arasul (`arasul`), je drei Zahlen"),
    t(`  - the kind of server (\`geraet\`): processor (${list(ARCHITECTURES)}), memory in GB as a class (${list(RAM_CLASSES)}), system (${list(SYSTEMS)})`, `  - die Art des Servers (\`geraet\`): Prozessor (${list(ARCHITECTURES)}), Arbeitsspeicher in GB als Klasse (${list(RAM_CLASSES)}), System (${list(SYSTEMS)})`),
    t("Never: names, addresses, paths, the wording of an error, names or contents of apps, customer data.", "Nie: Namen, Adressen, Pfade, der Wortlaut eines Fehlers, Namen oder Inhalte von Apps, Kundendaten."),
    t("It is sent from the computer the kit runs on, never from the company's server. Without internet it is dropped, nothing waits for it. Arasul deletes it after twelve months.", "Gesendet wird von dem Rechner, auf dem das Kit läuft, nie vom Server der Firma. Ohne Internet fällt es weg, nichts wartet darauf. Arasul löscht es nach zwölf Monaten."),
  ];
}

/** Der Satz, der vor jedem Widerruf steht. */
export function finalLine() {
  return t(
    "Withdrawing the consent is final: for this code there is no way to agree again. The free months go on all the same.",
    "Der Widerruf der Zustimmung ist endgültig: zu diesem Code gibt es keinen Weg, noch einmal zuzustimmen. Die Gratismonate laufen trotzdem weiter."
  );
}

/** Die Frage, einmal je Code, und sie gilt erst, wenn die Feldliste gezeigt ist. */
export function askLines(code) {
  changeState({ asked: { at: now(), fields: FIELDS_VERSION, code: codeMark(code) } });
  return [
    t("## Technical feedback to Arasul", "## Technische Rückmeldung an Arasul"),
    "",
    t("Nothing has been sent, and without a yes nothing will be. Show this list to the human completely, then ask:", "Gesendet ist nichts, und ohne ein Ja bleibt es dabei. Zeig dem Menschen diese Liste vollständig, dann frag:"),
    "",
    ...fieldLines(),
    "",
    t("Ask through the interview tool, once, and recommend neither answer:", "Frag über das Interview-Werkzeug, einmal, und empfiehl keine der Antworten:"),
    t("  May the kit send this to Arasul from now on?", "  Darf das Kit das ab jetzt an Arasul senden?"),
    t("  - Yes: it shows Arasul where people get stuck, without anybody having to write", "  - Ja: Arasul sieht, wo Leute hängen bleiben, ohne dass jemand schreiben muss"),
    t("  - No: nothing is sent, the kit and the free months work the same", "  - Nein: es wird nichts gesendet, Kit und Gratismonate laufen genauso"),
    t("Say with it: the consent at the checkout alone sends nothing, this answer decides.", "Sag dazu: die Zustimmung an der Kasse allein sendet nichts, diese Antwort entscheidet."),
    t(`Everything sent shows ${CALL} --sent, ${CALL} --off switches it off. ${finalLine()}`, `Alles Gesendete zeigt ${CALL} --sent, ${CALL} --off schaltet ab. ${finalLine()}`),
    t(`After the answer: ${CALL} --yes or ${CALL} --no`, `Nach der Antwort: ${CALL} --yes oder ${CALL} --no`),
  ];
}

/** Steht die Frage zu diesem Code noch aus? */
export function questionOpen(state, code) {
  const mark = codeMark(code);
  return state.free?.code === mark && state.revoked?.code !== mark && !(state.consent?.code === mark && state.consent.fields === FIELDS_VERSION);
}
