#!/usr/bin/env node
/**
 * /device: create the file, check SSH, recognise hardware and operating system, verdict.
 *
 *   node .ara/tools/device.mjs --host localhost --name mac        first time: file and check
 *   node .ara/tools/device.mjs --host 10.0.0.5 --user arasul --name zentrale
 *   node .ara/tools/device.mjs --host 10.0.0.5 --name zentrale    without --user: the file over HTTPS, no SSH
 *   node .ara/tools/device.mjs --name mac                         file there: state and next steps
 *   node .ara/tools/device.mjs --name mac --install docker,ollama set up Docker and Ollama (Linux)
 *   node .ara/tools/device.mjs --name orin --install arasul       install Arasul (installation code needed)
 *   node .ara/tools/device.mjs --name orin --install arasul --net-name werk2
 *   node .ara/tools/device.mjs --name orin --install arasul --despite-traces
 *   node .ara/tools/device.mjs --name orin --install arasul --keep-ssh   leave SSH and firewall as they are
 *   node .ara/tools/device.mjs --name vps --install private-network   a rented server: the private network before Arasul, names the link for the login
 *   node .ara/tools/device.mjs --name vps --install arasul --private-address 10.0.0.2   the server's address in a private network the kit does not see by itself
 *   node .ara/tools/device.mjs --name vps --install arasul --no-local-ai   without language models on the device; --local-ai with them
 *   node .ara/tools/device.mjs --name pi --install arasul --untried   on a device nobody has tried yet
 *   node .ara/tools/device.mjs --where                            where Arasul is going to run: checks this computer, lays out the question
 *   node .ara/tools/device.mjs --where rent                       what follows from the answer: have, rent, buy, arasul
 *   node .ara/tools/device.mjs --inquiry business/inquiry.json    the inquiry "through Arasul", shown and not sent; after the yes --send, or --open for the mail program
 *
 *   As administrator, over HTTPS, without SSH. Every line takes the same login switches:
 *   --password-ref <NAME> (the entry with the password, otherwise the start password),
 *   --login-user <name> (otherwise the name from the artifact), --insecure. An account with a
 *   second factor: the line asks for the code at the terminal; --code-stdin takes it from the
 *   first line of the input. Never as an argument.
 *   node .ara/tools/device.mjs --name orin --admin-login          check the session as administrator
 *   node .ara/tools/device.mjs --name orin --admin-login --password-ref ADMIN_PW --login-user anna
 *   node .ara/tools/device.mjs --name orin --admin-call "GET /api/..."   one call with that session
 *   node .ara/tools/device.mjs --name orin --admin-call "POST /api/..." --body '{"a":1}'
 *   node .ara/tools/device.mjs --name orin --deploy-key           create the kit key (HTTPS when no SSH)
 *   node .ara/tools/device.mjs --name orin --deploy-key --via https --password-ref ADMIN_PW --login-user anna
 *   node .ara/tools/device.mjs --name orin --keys                 which kit keys lie on the device
 *   node .ara/tools/device.mjs --name orin --revoke-key           revoke this kit's own key
 *   --via https|ssh chooses the way for the three key lines; without it HTTPS is taken when the
 *   file says SSH does not answer, or when --password-ref is given. --token is for the kit's own
 *   tools only: it hands the credential to them and never onto a screen.
 *
 *   node .ara/tools/device.mjs --name thor --probe findings.txt   dry run, findings from a file
 *   node .ara/tools/device.mjs --name orin --license              unlock the device with the stored installation code
 *   node .ara/tools/device.mjs --name orin --license --pipe       unlock with a pasted installation code
 *   node .ara/tools/device.mjs --licence                          where things stand, and without a code the question for the stage
 *   node .ara/tools/device.mjs --licence --buy                    that question also when a code is stored
 *   node .ara/tools/device.mjs --licence --stage team             the link to the checkout; --yearly, --free for the free months, --open for the browser
 *   node .ara/tools/device.mjs --licence --store                  check the pasted installation code, store it; --free when it is from the free months
 *   node .ara/tools/device.mjs                                    which files there are
 *   node .ara/tools/device.mjs --name mac --json                  the same as JSON
 *   node .ara/tools/device.mjs --help                             this help, nothing else
 *
 * The file lies under devices/<name>/, in both branches. A customer device lies
 * under customers/<customer>/devices/<name>/, and then --customer comes along.
 *
 * The tool only reads on the device. It changes something only with --install,
 * --deploy-key or --revoke-key, and that is an intervention that belongs confirmed
 * beforehand.
 *
 * Recognition runs without prior knowledge: the tool reads what the device says about
 * itself (vendor, model, architecture, running system) and holds that against the
 * device profiles under .ara/knowledge/devices/. Every profile carries the date it is
 * from and where its knowledge came from. Whether the matching profile in the product's
 * catalogue was verified on the device or only built from manufacturer documentation
 * comes from the mirror, and that line stands before every intervention. Without a
 * mirror the tool says that it cannot read the level instead of guessing one.
 *
 * --probe <file> is the dry run: the findings come from a file instead of from a
 * device. Same recognition, same profile, same verification level, but nothing is
 * written and nothing is changed. That is how a device that is not here gets talked
 * about, and how the self-test carries Thor and DGX Spark.
 *
 * Two ways lead to a device with Arasul, and the tool knows both: one on which the
 * platform already runs only needs the kit key (--deploy-key); one without gets it
 * with --install arasul. How that runs stands in lib/install.mjs.
 *
 * The kit key carries app:deploy and nothing else. A device collects them: every run
 * with --deploy-key leaves one behind. --keys shows what lies there, as the device
 * lists it, and marks the one this kit uses; --revoke-key revokes exactly that one and
 * forgets it. A foreign key it never touches, and the file names none afterwards.
 *
 * Without SSH all three go over HTTPS with the session of an administrator (lib/kitkey-api.mjs):
 * the device creates the key, its plain text goes from the answer straight into the secret store,
 * and the file gets api_key_ref, tls, arasul and contract. A stored key that still works is kept,
 * no second one is created.
 *
 * The installation code opens the download and is the licence code too. After --install arasul the tool
 * unlocks the device by itself: fingerprint from the device (lizenz-geraet.sh), licence
 * from the portal (POST /api/license/issue), played in on the device, level and limits
 * read back. --license --name <device> does the same for a device that already runs, with
 * the stored code or with a pasted one (--pipe). A pasted code comes from the note
 * business/.installation-code, which the tool reads and deletes, or over standard input. A code
 * without a payment ends on community without an error. Neither code nor licence ever appear in
 * an output or a file, and never in a command.
 *
 * For everything an administrator does, --admin-login gives a session: the start password from the installation goes
 * from the secret store straight into the login, back comes a credential, and neither the
 * password nor the credential is ever displayed. --admin-call makes one call with it and shows
 * the answer with every secret-looking value masked; a person never needs the credential itself. Route and user name come from the artifact when it
 * names them, otherwise from --login-path and --login-user. What the two fields of the
 * login are called there is --login-user-field and --login-password-field. Whoever keeps the
 * password of an administrator under a name of their own names it with --password-ref,
 * instead of storing a second copy under the start password's name. See
 * lib/session.mjs.
 *
 * The trace search distinguishes three situations: the platform runs, only remains
 * lie there, or there is nothing. Installing over remains happens only when
 * --despite-traces stands there, and that belongs confirmed beforehand.
 *
 * If the target is this computer itself (localhost) and SSH is refused, the tool
 * checks locally and writes that into the file. For a foreign device there is no
 * such detour.
 *
 * === deutsch ===
 *
 * /device: Akte anlegen, SSH prüfen, Hardware und Betriebssystem erkennen, Urteil.
 *
 *   node .ara/tools/device.mjs --host localhost --name mac        erstes Mal: Akte und Prüfung
 *   node .ara/tools/device.mjs --host 10.0.0.5 --user arasul --name zentrale
 *   node .ara/tools/device.mjs --host 10.0.0.5 --name zentrale    ohne --user: die Akte über HTTPS, ohne SSH
 *   node .ara/tools/device.mjs --name mac                         Akte da: Zustand und nächste Schritte
 *   node .ara/tools/device.mjs --name mac --install docker,ollama Docker und Ollama aufsetzen (Linux)
 *   node .ara/tools/device.mjs --name orin --install arasul       Arasul installieren (Installationscode nötig)
 *   node .ara/tools/device.mjs --name orin --license              Gerät mit dem hinterlegten Installationscode freischalten
 *   node .ara/tools/device.mjs --name orin --license --pipe       mit eingefügtem Installationscode freischalten
 *   node .ara/tools/device.mjs --licence                          der Stand, und ohne Code die Frage nach der Stufe
 *   node .ara/tools/device.mjs --licence --buy                    diese Frage auch, wenn ein Code liegt
 *   node .ara/tools/device.mjs --licence --stage team             der Link zur Kasse; --yearly, --free für die Gratismonate, --open für den Browser
 *   node .ara/tools/device.mjs --licence --store                  eingefügten Installationscode prüfen und hinterlegen; --free, wenn er aus den Gratismonaten ist
 *   node .ara/tools/device.mjs --name orin --install arasul --net-name werk2
 *   node .ara/tools/device.mjs --name orin --install arasul --despite-traces
 *   node .ara/tools/device.mjs --name orin --install arasul --keep-ssh   SSH und Firewall lassen, wie sie sind
 *   node .ara/tools/device.mjs --name vps --install private-network   ein gemieteter Server: das private Netz vor Arasul, nennt den Link zur Anmeldung
 *   node .ara/tools/device.mjs --name vps --install arasul --private-address 10.0.0.2   die Adresse des Servers in einem privaten Netz, das das Kit nicht von selbst sieht
 *   node .ara/tools/device.mjs --name vps --install arasul --no-local-ai   ohne Sprachmodelle am Gerät; --local-ai mit
 *   node .ara/tools/device.mjs --name pi --install arasul --untried   auf einem Gerät, das noch niemand erprobt hat
 *   node .ara/tools/device.mjs --where                            worauf Arasul laufen soll: prüft diesen Rechner, legt die Frage hin
 *   node .ara/tools/device.mjs --where rent                       was aus der Antwort folgt: have, rent, buy, arasul
 *   node .ara/tools/device.mjs --inquiry business/inquiry.json    die Anfrage „Über Arasul", gezeigt und nicht gesendet; nach dem Ja --send, oder --open für das Mailprogramm
 *
 *   Als Administrator, über HTTPS, ohne SSH. Jede Zeile nimmt dieselben Anmelde-Schalter:
 *   --password-ref <NAME> (der Eintrag mit dem Passwort, sonst das Startpasswort),
 *   --login-user <name> (sonst der Name aus dem Artefakt), --insecure. Ein Konto mit zweitem
 *   Faktor: die Zeile fragt am Terminal nach dem Code; --code-stdin nimmt ihn aus der ersten
 *   Zeile der Eingabe. Nie als Argument.
 *   node .ara/tools/device.mjs --name orin --admin-login          Sitzung als Administrator prüfen
 *   node .ara/tools/device.mjs --name orin --admin-login --password-ref ADMIN_PW --login-user anna
 *   node .ara/tools/device.mjs --name orin --admin-call "GET /api/..."   ein Aufruf mit dieser Sitzung
 *   node .ara/tools/device.mjs --name orin --admin-call "POST /api/..." --body '{"a":1}'
 *   node .ara/tools/device.mjs --name orin --deploy-key           Kit-Schlüssel anlegen (HTTPS, wenn SSH fehlt)
 *   node .ara/tools/device.mjs --name orin --deploy-key --via https --password-ref ADMIN_PW --login-user anna
 *   node .ara/tools/device.mjs --name orin --keys                 welche Kit-Schlüssel am Gerät liegen
 *   node .ara/tools/device.mjs --name orin --revoke-key           den eigenen Kit-Schlüssel widerrufen
 *   --via https|ssh wählt den Weg für die drei Schlüsselzeilen; ohne ihn gilt HTTPS, wenn die Akte
 *   sagt, dass SSH nicht antwortet, oder wenn --password-ref dabeisteht. --token ist nur für die
 *   Werkzeuge des Kits: es reicht ihnen den Ausweis und bringt ihn nie auf einen Bildschirm.
 *
 *   node .ara/tools/device.mjs --name thor --probe befunde.txt    Trockenlauf, Befunde aus einer Datei
 *   node .ara/tools/device.mjs                                    welche Akten es gibt
 *   node .ara/tools/device.mjs --name mac --json                  dasselbe als JSON
 *   node .ara/tools/device.mjs --help                             diese Hilfe, sonst nichts
 *
 * Die Akte liegt unter devices/<name>/, in beiden Zweigen. Ein Kundengerät liegt
 * unter customers/<kunde>/devices/<name>/, dann kommt --customer dazu.
 *
 * Das Werkzeug liest auf dem Gerät nur. Es ändert erst mit --install,
 * --deploy-key oder --revoke-key etwas, und das ist ein Eingriff, der vorher
 * bestätigt gehört.
 *
 * Die Erkennung läuft ohne Vorwissen: das Werkzeug liest, was das Gerät über sich
 * sagt (Hersteller, Modell, Architektur, laufendes System), und hält das gegen die
 * Geräteprofile unter .ara/knowledge/devices/. Jedes Profil trägt seinen Stand und
 * seine Quelle. Ob das dazugehörige Profil im Katalog des Produkts am Gerät
 * verifiziert oder nur nach Herstellerdoku gebaut wurde, kommt aus dem Spiegel, und
 * diese Zeile steht vor jedem Eingriff. Ohne Spiegel sagt das Werkzeug, dass es die
 * Stufe nicht lesen kann, statt eine zu raten.
 *
 * --probe <datei> ist der Trockenlauf: die Befunde kommen aus einer Datei statt von
 * einem Gerät. Dieselbe Erkennung, dasselbe Profil, derselbe Verifikationsstand, aber
 * geschrieben wird nichts und verändert auch nichts. So wird über ein Gerät geredet,
 * das nicht dasteht, und so führt der Selbsttest Thor und DGX Spark.
 *
 * Zwei Wege führen zu einem Gerät mit Arasul, und das Werkzeug kennt beide: eines,
 * auf dem die Plattform schon läuft, braucht nur noch den Kit-Schlüssel
 * (--deploy-key); eines ohne bekommt sie mit --install arasul. Wie das abläuft,
 * steht in lib/install.mjs.
 *
 * Der Kit-Schlüssel trägt app:deploy und sonst nichts. Ein Gerät sammelt sie: jeder
 * Lauf mit --deploy-key lässt einen liegen. --keys zeigt, was dort liegt, so wie das
 * Gerät es auflistet, und markiert den, mit dem dieses Kit arbeitet; --revoke-key
 * widerruft genau diesen und vergisst ihn. Einen fremden fasst es nie an, und die Akte
 * nennt danach keinen mehr.
 *
 * Ohne SSH gehen alle drei über HTTPS mit der Sitzung eines Administrators
 * (lib/kitkey-api.mjs): das Gerät legt den Schlüssel an, sein Klartext geht aus der
 * Antwort direkt in die Geheimnis-Ablage, und die Akte bekommt api_key_ref, tls, arasul
 * und contract. Ein hinterlegter Schlüssel, der noch gilt, bleibt; ein zweiter entsteht
 * dann nicht.
 *
 * Der Installationscode öffnet den Download und ist zugleich der Lizenzcode. Nach --install arasul schaltet das
 * Werkzeug das Gerät von selbst frei: Fingerabdruck vom Gerät (lizenz-geraet.sh), Lizenz
 * vom Portal (POST /api/license/issue), am Gerät eingespielt, Stufe und Grenzen
 * zurückgelesen. --license --name <gerät> tut dasselbe an einem Gerät, das schon läuft,
 * mit dem hinterlegten Code oder mit einem eingefügten (--pipe). Ein eingefügter Code kommt
 * vom Zettel business/.installation-code, den das Werkzeug liest und löscht, oder über die
 * Standardeingabe. Ein Code ohne Zahlung endet ohne Fehler auf community. Weder Code noch
 * Lizenz stehen je in einer Ausgabe, einer Akte oder einem Befehl.
 *
 * Für alles, was ein Administrator tut, gibt --admin-login eine Sitzung: das Startpasswort aus der
 * Installation geht dabei aus der Geheimnis-Ablage direkt in die Anmeldung,
 * zurück kommt ein Ausweis, und angezeigt werden weder Passwort noch Ausweis.
 * --admin-call macht damit einen Aufruf und zeigt die Antwort, jeden Wert, der wie
 * ein Geheimnis aussieht, maskiert; den Ausweis selbst braucht ein Mensch nie. Weg und
 * Benutzername kommen aus dem Artefakt, wenn es sie nennt, sonst aus --login-path
 * und --login-user. Wie die beiden Felder der Anmeldung dort heißen, sagen
 * --login-user-field und --login-password-field. Wer das Passwort eines Administrators unter
 * einem eigenen Namen hält, nennt ihn mit --password-ref, statt eine zweite Kopie unter dem
 * Namen des Startpassworts abzulegen. Siehe lib/session.mjs.
 *
 * Die Spurensuche unterscheidet drei Lagen: die Plattform läuft, es liegen nur
 * Reste da, oder da ist nichts. Über Reste hinweg wird nur installiert, wenn
 * --despite-traces dabeisteht, und das gehört vorher bestätigt.
 *
 * Ist das Ziel dieser Rechner selbst (localhost) und SSH abgelehnt, prüft das
 * Werkzeug lokal und schreibt das so in die Akte. Für ein fremdes Gerät gibt es
 * diesen Umweg nicht.
 */

import { spawnSync } from "node:child_process";
import { appendFileSync, closeSync, existsSync, fstatSync, readFileSync, writeFileSync, writeSync } from "node:fs";
import { homedir, userInfo } from "node:os";
import { isAbsolute, join, relative } from "node:path";
import {
  INSTALLABLE_VERDICTS,
  PROBE,
  UNTRIED_VERDICTS,
  VERDICTS,
  arasulRunning,
  deployKeyName,
  judge,
  parseProbe,
  services,
  secretSlug as slugFor,
  startPasswordRef,
  startRefName,
} from "./lib/device.mjs";
import { platformOf, readProfiles, supportedDevices, verificationLine, verificationOf } from "./lib/platform.mjs";
import {
  ROOT,
  apiAddress,
  shareConnection,
  customerPath,
  devicePath,
  ensureDir,
  fail,
  helpOnly,
  listCustomers,
  listDevices,
  now,
  parseArgs,
  readFrontmatter,
  readState,
  today,
  writeFrontmatter,
  writeState,
} from "./lib/kit.mjs";
import { language, localized, t } from "./lib/i18n.mjs";
import { activeStore, forgetSecret, getSecret, hasSecret, otherStore, setSecret } from "./lib/secrets.mjs";
import { baseUrl, call, certificateKind, reason } from "./lib/arasul.mjs";
import { KIT_SCOPE, createKeyApi, listKeysApi, maskSecrets, revokeKeyApi } from "./lib/kitkey-api.mjs";
import { CONTRACT_PATH, catchUpLines, checkVersion } from "./lib/contract.mjs";
import { TOKEN_FIELDS, loginBody, loginSpec, pickToken } from "./lib/session.mjs";
import { CODE_FIELD, EXIT_CODE_NEEDED, withCode } from "./lib/second-factor.mjs";
import { cloudLines, inCloud, stopInCloud } from "./lib/cloud.mjs";
import { FREE_OFFER, PLANS, checkoutUrl, planById } from "./lib/plans.mjs";
import { adaptationLines, answerLines, buildInquiry, chooseLocalAi, failureReport, giveUpLines, inquiryLines, needsLine, providerLine, whereDialog, whereLines } from "./lib/server.mjs";
import {
  BUY_URL,
  CODE_HOLDS,
  STORE_CALL,
  STORE_FREE_CALL,
  beforeBuyingLines,
  buyLines,
  checkToken,
  checkoutLines,
  cleanToken,
  codeAdvice,
  deviceAnswer,
  handInLine,
  incomingCode,
  installTargets,
  knownDevices,
  openInBrowser,
  peopleOnFile,
  portalBase,
  purchaseDialog,
  tokenShape,
  unlock,
  unlockLines,
} from "./lib/licence.mjs";
import {
  accountOnDevice,
  existingData,
  fetchMirror,
  hardeningNotice,
  hardeningPort,
  findLicenceScript,
  installCommand,
  installTarget,
  installerEntry,
  keyLogin,
  licenceRunner,
  listKeys,
  localAiOption,
  COMPOSE_2,
  composeTooNew,
  composeTrap,
  needsCompose2,
  recoveryFileFrom,
  movePort,
  releaseData,
  revokeKey,
  rollStartPassword,
  runInstaller,
  scrub,
  settleDeployKey,
  ship,
  startPasswordFits,
  refused,
} from "./lib/install.mjs";
import {
  CALL as TELEMETRY_CALL,
  INSTALLER_FAULTS,
  NETWORK_FAULTS,
  ROUTES,
  abortable,
  about,
  askLines,
  changeState,
  classFromFile,
  classify,
  codeKind,
  codeMark,
  deviceClass,
  done,
  drop,
  fault,
  freeEnd,
  freeLines,
  incomingKind,
  mute,
  noteCheckout,
  noteCode,
  noteFreeEnd,
  post,
  questionOpen,
  step as reportStep,
  storedCode,
  telemetryState,
} from "./lib/telemetry.mjs";

import {
  DOCKER_AS_ROOT,
  JOIN_NETWORK,
  NETWORK,
  accessFrom,
  accessOnDevice,
  accessOptions,
  addressKind,
  firstLoginLines,
  hardeningLeft,
  joinLines,
  joinResult,
  moveUser,
  newUserFrom,
  notInNetwork,
  placeOf,
  reaches,
  rentedSteps,
  sudoLines,
  rootNotice,
  usablePrivate,
  whyNetwork,
  withSshPort,
} from "./lib/access.mjs";
import { ownAddressStep } from "./lib/address.mjs";
import { judgeOffsite, OFFSITE_PROBE, offsiteStep, readOffsite } from "./lib/offsite.mjs";

const TEMPLATE = localized(join(ROOT, ".ara", "templates", "device.md"));
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);
const INSTALLABLE = ["docker", "ollama", NETWORK, "arasul"];
/** Was das Prüfskript als Dienst meldet und was deshalb "fehlt" heißen kann. */
const SERVICES = ["docker", "ollama"];

/**
 * Die Frage nach dem Installationscode stellt sich genau hier und sonst nirgends: beim
 * Onboarding gibt es nichts zu installieren, und ohne Installation braucht das Kit keinen. Er
 * öffnet den Download, und nach der Installation tauscht das Kit ihn beim Portal gegen eine
 * Lizenz für genau dieses Gerät. Der Code selbst geht nie aufs Gerät, nur die Lizenz. Der
 * Dialog steht in lib/licence.mjs, Preise in lib/plans.mjs, je an einer Stelle.
 */
const codeQuestion = () =>
  [
    t("Installing Arasul needs an installation code, and none is stored.", "Für die Installation von Arasul braucht es einen Installationscode, und es ist keiner hinterlegt."),
    ...buyLines(peopleOnFile(customer), found),
  ].join("\n");

helpOnly(import.meta.url);
const arg = parseArgs();
const str = (v) => (typeof v === "string" ? v : null);
const customer = str(arg.customer);
/**
 * --keep-ssh lässt die Härtung des Installers aus: SSH bleibt auf seinem Port,
 * die Anmeldung mit Passwort bleibt erlaubt, und es kommt keine Firewall dazu.
 * Für ein Gerät, auf dem andere Dienste genau das brauchen.
 */
const keepSsh = Boolean(arg["keep-ssh"]);
/** --licence, --license und --lizenz sind derselbe Schalter. Mit --name gilt er dem Gerät. */
const wantsLicence = Boolean(arg.licence || arg.license || arg.lizenz);

/**
 * Der Trockenlauf: die Befunde kommen aus einer Datei statt von einem Gerät.
 *
 * Das Kit soll über ein Gerät sprechen können, das nicht dasteht. Ein Partner,
 * der vor der Anschaffung wissen will, was das Kit über einen Thor sagt, bekommt
 * hier dieselbe Erkennung, dasselbe Profil und denselben Verifikationsstand wie
 * an echter Hardware, nur eben von einer Attrappe. Der Selbsttest fährt Thor und
 * DGX Spark genau so, es gibt für beide kein Gerät.
 *
 * **Ein Trockenlauf schreibt nichts.** Keine Akte, kein Merker, kein Eingriff.
 * Eine Akte für ein Gerät, das es nicht gibt, wäre eine Behauptung.
 */
const dryRun = str(arg.probe);
if (dryRun) {
  for (const forbidden of ["install", "deploy-key", "admin-login", "keys", "revoke-key", "license", "licence", "lizenz"]) {
    if (arg[forbidden]) {
      fail(
        t(
          `--probe is a dry run, it changes nothing. --${forbidden} needs a device.`,
          `--probe ist ein Trockenlauf, er ändert nichts. --${forbidden} braucht ein Gerät.`
        )
      );
    }
  }
  if (!existsSync(dryRun)) {
    fail(t(`There is no findings file ${dryRun}.`, `Die Befunddatei ${dryRun} gibt es nicht.`));
  }
  if (!str(arg.name)) {
    fail(
      t(
        "A dry run needs a name for the device it is about: --name <name>.",
        "Ein Trockenlauf braucht einen Namen für das Gerät, um das es geht: --name <name>."
      )
    );
  }
}

// --- Der Kaufweg -------------------------------------------------------------

/** Aus der Absage des Portals eine Kennung für die technische Rückmeldung. Was es nicht kennt, ist „sonstiges“. */
const portalFault = ({ error = null, reachable = true } = {}) =>
  !reachable
    ? "portal_nicht_erreichbar"
    : {
        token_fehlt: "code_abgelehnt",
        token_ungueltig: "code_abgelehnt",
        token_unbekannt: "code_abgelehnt",
        wartung_beendet: "abo_beendet",
        abo_beendet: "abo_beendet",
        anderes_geraet: "anderes_geraet",
        artefakt_fehlt: "kein_installer",
        quelle_weg: "kein_installer",
        dienst_aus: "portal_nicht_erreichbar",
      }[error] || "sonstiges";

/**
 * Stufe, Kasse, Installationscode, Gerät: ohne eigenen Befehl, ohne Gerät im Aufruf.
 *
 * Wer nach dem Kauf fragt, landet hier, und /device landet hier von selbst, sobald ein
 * unterstütztes Gerät ohne Code vor ihm steht. Ohne Schalter sagt der Lauf, ob ein Code
 * liegt, und legt sonst die Frage nach der Stufe hin. --stage nennt den Link zur Kasse,
 * --open öffnet ihn. --store liest den eingefügten Code, prüft die Form, fragt das Portal,
 * legt ihn ab und sagt, auf welche Akten eine Installation passt. Der Code steht dabei nie
 * in einem Argument und nie in einer Ausgabe.
 */
async function licencePath() {
  const stored = hasSecret("ARASUL_TOKEN");
  const devices = knownDevices();
  const targets = installTargets(devices);
  // Für wie viele Menschen: beim einen passenden Kundengerät aus dessen Akte, sonst aus dem Profil.
  const client = customer || (targets.length === 1 ? targets[0].customer : null) || null;
  const people = peopleOnFile(client);
  const result = { stored, buy_url: BUY_URL, dialog: purchaseDialog(people), before: beforeBuyingLines(), devices, targets, checked: null, stored_in: null };

  if (arg.stage) {
    const plan = planById(str(arg.stage));
    if (!plan) {
      const known = PLANS.map((entry) => entry.id).join(", ");
      fail(t(`--stage knows ${known}, not "${arg.stage}".`, `--stage kennt ${known}, nicht „${arg.stage}".`));
    }
    const yearly = Boolean(arg.yearly);
    const free = Boolean(arg.free);
    if (free && yearly) fail(t("--free and --yearly exclude each other: the free months end by themselves.", "--free und --yearly schließen sich aus: die Gratismonate enden von selbst."));
    if (free && !FREE_OFFER) fail(t("There is no free offer at the moment.", "Ein Gratisangebot gibt es gerade nicht."));
    const url = checkoutUrl(plan, { base: portalBase(), language: language(), yearly, free, client: Boolean(client) });
    noteCheckout({ free });
    const opened = arg.open ? openInBrowser(url) : null;
    if (arg.json) console.log(JSON.stringify({ stage: plan.id, yearly, free, customer: client, checkout: url, opened }, null, 2));
    else console.log([t("# Buying Arasul", "# Arasul kaufen"), "", ...checkoutLines(plan, { yearly, free, opened, client }), ...(inCloud() ? ["", ...cloudLines()] : [])].join("\n"));
    return;
  }

  let question = [];
  if (arg.store) {
    reportStep("code_einloesen", { device: classFromFile() });
    const token = cleanToken(await incomingCode());
    const shape = tokenShape(token);
    if (!shape.ok) {
      fault("code_abgelehnt");
      fail(
        t(
          `That is not an installation code: ${shape.reason}. Next: copy it completely from the page or from the mail and paste it once more. `,
          `Das ist kein Installationscode: ${shape.reason}. Als Nächstes: kopier ihn vollständig von der Seite oder aus der Mail und füg ihn noch einmal ein. `
        ) + handInLine(arg.free ? STORE_FREE_CALL : STORE_CALL)
      );
    }
    const check = await abortable(checkToken(token, portalBase(), incomingKind(token, { free: Boolean(arg.free) })));
    result.checked = { ok: check.ok, reachable: check.reachable, status: check.status, error: check.error || null, message: check.message };
    if (!check.ok && !CODE_HOLDS.includes(check.error)) {
      fault(portalFault(check));
      if (arg.json) {
        console.log(JSON.stringify(result, null, 2));
        process.exit(1);
      }
      fail(`${check.message}\n${t("Nothing was stored.", "Hinterlegt wurde nichts.")}${stored ? ` ${t("The code stored before stays.", "Der bisher hinterlegte Code bleibt.")}` : ""}`);
    }
    result.stored_in = setSecret("ARASUL_TOKEN", token);
    result.stored = true;
    // Ob ein Code gratis ist, sagt die Prüfung nicht. Das weiß, wer ihn gerade geholt hat: --free.
    noteCode(token, { free: Boolean(arg.free) });
    if (questionOpen(telemetryState(), token)) question = askLines(token);
  }
  const known = storedCode();
  const mine = known && telemetryState().free?.code === codeMark(known);
  result.free_months = mine ? freeEnd() : null;
  result.telemetry_question = question.length ? question : null;

  const targetLines = () => {
    if (!targets.length) {
      return [
        t(
          "No file of a server Arasul can go onto lies here yet. Create one first: /device <name>, " +
            "with address and login name. The verdict says whether Arasul runs on it. No server yet: node .ara/tools/device.mjs --where",
          "Es liegt noch keine Akte eines Servers hier, auf den Arasul kann. Leg erst eine an: /device <name>, " +
            "mit Adresse und Anmeldename. Das Urteil sagt, ob Arasul darauf läuft. Noch kein Server: node .ara/tools/device.mjs --where"
        ),
      ];
    }
    if (targets.length === 1) {
      return [
        t(
          `One file fits: ${targets[0].place}. Install there, after a confirmation: ${targets[0].call}`,
          `Eine Akte passt: ${targets[0].place}. Dort installieren, nach Bestätigung: ${targets[0].call}`
        ),
      ];
    }
    return [
      t(
        `${targets.length} files fit. Ask through the interview tool which device it should be, then, after a confirmation:`,
        `${targets.length} Akten passen. Frag über das Interview-Werkzeug, welches Gerät es sein soll, dann, nach Bestätigung:`
      ),
      ...targets.map((d) => `  ${d.place}: ${d.call}`),
    ];
  };

  if (arg.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  const lines = [t("# Arasul on a device", "# Arasul auf einem Gerät"), ""];
  if (arg.store) {
    lines.push(
      t(`- Installation code: checked with the portal and stored in ${result.stored_in}. ${result.checked.message}`,
        `- Installationscode: beim Portal geprüft und hinterlegt in ${result.stored_in}. ${result.checked.message}`),
      ...(question.length ? ["", ...question] : []),
      ...(freeLines({ always: true }).length ? ["", ...freeLines({ always: true })] : []),
      "",
      ...targetLines()
    );
  } else if (stored && !arg.buy) {
    lines.push(
      t("- Installation code: stored. Nothing to buy for this installation.", "- Installationscode: hinterlegt. Für diese Installation ist nichts zu kaufen."),
      t("- A further device needs a subscription of its own: node .ara/tools/device.mjs --licence --buy", "- Ein weiteres Gerät braucht ein eigenes Abo: node .ara/tools/device.mjs --licence --buy"),
      ...(mine ? freeLines({ always: true }).map((line) => `- ${line}`) : []),
      ...(known && (questionOpen(telemetryState(), known) || !telemetryState().consent)
        ? [mine ? t(`- One question on technical feedback is open: ${TELEMETRY_CALL} --ask`, `- Eine Frage zur technischen Rückmeldung ist offen: ${TELEMETRY_CALL} --ask`) : t(`- Is the code from the three free months? Then one question is open: ${TELEMETRY_CALL} --ask`, `- Ist der Code aus den drei Gratismonaten? Dann ist eine Frage offen: ${TELEMETRY_CALL} --ask`)]
        : []),
      "",
      ...targetLines()
    );
  } else {
    lines.push(
      stored
        ? t("- Installation code: one is stored, a new one takes its place.", "- Installationscode: einer ist hinterlegt, ein neuer tritt an seine Stelle.")
        : t("- Installation code: none stored.", "- Installationscode: keiner hinterlegt."),
      "",
      ...buyLines(people),
      "",
      t("Which files an installation would fit afterwards:", "Auf welche Akten eine Installation danach passt:"),
      ...(targets.length ? targets.map((d) => `  ${d.place}`) : [t("  none yet, /device <name> first", "  noch keine, erst /device <name>")])
    );
  }
  if (inCloud()) lines.push("", ...cloudLines());
  console.log(lines.join("\n"));
}

if (wantsLicence && (arg.store || arg.stage || arg.buy || !str(arg.name))) {
  await licencePath();
  process.exit(0);
}

// --- Worauf Arasul laufen soll -------------------------------------------------

/** Der Rechner, auf dem das Kit läuft. Unter Windows ohne sh bleibt er ungeprüft. */
function checkHere() {
  const local = spawnSync("sh", ["-s"], { input: PROBE, encoding: "utf8" });
  const facts = parseProbe(local.stdout);
  return facts.uname ? judge(facts, readProfiles()) : null;
}

/** Die Frage nach dem Server, und was aus der Antwort folgt. Schreibt nichts. */
function wherePath() {
  const answer = str(arg.where);
  if (answer) {
    const lines = answerLines(answer);
    if (!lines) fail(t(`--where knows ${whereDialog().options.map((o) => o.id).join(", ")}, not "${answer}".`, `--where kennt ${whereDialog().options.map((o) => o.id).join(", ")}, nicht „${answer}“.`));
    reportStep("server_wahl");
    if (arg.json) console.log(JSON.stringify({ answer, lines }, null, 2));
    else console.log(lines.map((line) => `- ${line}`).join("\n"));
    return;
  }
  // In der Cloud ist „dieser Rechner“ einer von Anthropic, und über ihn ist nichts zu sagen.
  const found = inCloud() ? null : checkHere();
  const known = knownDevices().map((d) => d.place);
  if (arg.json) {
    console.log(JSON.stringify({ here: found && { ...found, profile: found.profile?.id || null }, known, dialog: whereDialog(), needs: needsLine() }, null, 2));
    return;
  }
  console.log([...whereLines(found, { known }), ...(inCloud() ? ["", ...cloudLines()] : [])].join("\n"));
}

/**
 * Die Anfrage „Über Arasul“: prüfen, zeigen, und erst nach dem Ja senden. `--send` sendet nur genau
 * das, was ein Lauf davor gezeigt hat; ist die Datei seither geändert, zeigt es sie neu. Klappt das
 * Senden nicht, geht derselbe Text ins Mailprogramm.
 */
async function inquiryPath() {
  const source = str(arg.inquiry);
  if (!source || !existsSync(source)) fail(t("The answers are missing: --inquiry business/inquiry.json", "Die Antworten fehlen: --inquiry business/inquiry.json"));
  let answers;
  try {
    answers = JSON.parse(readFileSync(source, "utf8"));
  } catch {
    fail(t(`${source} is not readable as JSON.`, `${source} ist nicht als JSON lesbar.`));
  }
  const inquiry = buildInquiry(answers);
  if (!inquiry.ok) fail([t("The inquiry is not complete:", "Die Anfrage ist nicht vollständig:"), ...inquiry.problems.map((p) => `- ${p}`)].join("\n"));
  const call = `node .ara/tools/device.mjs --inquiry ${source}`;
  const mark = codeMark(JSON.stringify(inquiry.body));
  const unseen = arg.send && telemetryState().shown_inquiry !== mark;
  let sent = null;
  if (arg.send && !unseen) sent = await post(ROUTES.inquiry, inquiry.body, { timeout: 15_000 });
  const opened = arg.open || (sent && !sent.ok) ? openInBrowser(inquiry.mailto) : null;
  // Einmal gesendet ist erledigt: ein zweites --send zeigt den Text wieder, statt ihn doppelt zu schicken.
  changeState({ shown_inquiry: sent?.ok ? undefined : mark });
  if (arg.json) console.log(JSON.stringify({ ...inquiry, opened, sent: Boolean(sent?.ok), shown_first: !unseen }, null, 2));
  else {
    if (unseen) console.log(t("This text had not been shown yet, so nothing was sent.\n", "Dieser Text war noch nicht gezeigt, darum wurde nichts gesendet.\n"));
    console.log(inquiryLines(inquiry, { call, opened, sent }).join("\n"));
  }
  if (unseen || (sent && !sent.ok && !opened)) process.exit(1);
}

if (arg.where) {
  wherePath();
  process.exit(0);
}
if (arg.inquiry) {
  await inquiryPath();
  process.exit(0);
}
if (!dryRun) stopInCloud({ json: Boolean(arg.json) });

// --- Welche Akte -------------------------------------------------------------

function overview() {
  const lines = [];
  const own = listDevices(null);
  if (own.length) lines.push(`Geräte ohne Kunden (devices/): ${own.join(", ")}`);
  for (const c of listCustomers()) {
    const list = listDevices(c);
    if (list.length) lines.push(`Kunde ${c}: ${list.join(", ")}`);
  }
  return lines;
}

let name = str(arg.name);
if (!name) {
  const state = readState();
  const candidates = listDevices(customer);
  if (!customer && state.device && listDevices(state.customer || null).includes(state.device)) {
    name = state.device;
  } else if (candidates.length === 1) {
    name = candidates[0];
  } else {
    const lines = overview();
    if (arg.json) {
      console.log(JSON.stringify({ devices: listDevices(null), customers: Object.fromEntries(listCustomers().map((c) => [c, listDevices(c)])) }, null, 2));
      process.exit(0);
    }
    // Noch keine Akte und kein Name: dann ist die erste Frage nicht die Adresse, sondern worauf.
    if (!lines.length) {
      wherePath();
      process.exit(0);
    }
    console.log(
      t(
        `Which device? ${lines.join(". ")}. Name it with --name <name>. A new one: node .ara/tools/device.mjs --where`,
        `Welches Gerät? ${lines.join(". ")}. Angeben mit --name <name>. Ein neues: node .ara/tools/device.mjs --where`
      )
    );
    process.exit(1);
  }
}
if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) {
  fail(
    t(
      `The device name "${name}" does not fit: lower case, digits and hyphens, nothing else.`,
      `Der Gerätename "${name}" passt nicht: klein, Ziffern und Bindestriche, sonst nichts.`
    )
  );
}
if (customer && !existsSync(customerPath(customer))) {
  fail(
    t(
      `There is no customer "${customer}". First /customer ${customer}.`,
      `Den Kunden "${customer}" gibt es nicht. Erst /customer ${customer}.`
    )
  );
}

const dir = devicePath(customer, name);
const file = join(dir, "device.md");
const place = customer ? `${customer}/${name}` : name;
const fresh = !existsSync(file);

// --- Verbindung -------------------------------------------------------------

const existing = fresh ? {} : readFrontmatter(file).fields;

/**
 * `--admin-login` geht nicht über SSH, sondern an die Schnittstelle des Geräts.
 * Es braucht darum nur eine Adresse, keinen Anmeldenamen und keinen Schlüssel.
 */
/**
 * Die drei Schlüsselzeilen gehen über HTTPS, wenn der Aufruf es sagt, oder wenn die Akte sagt, dass
 * SSH nicht antwortet, oder wenn ein Eintrag mit dem Passwort eines Administrators genannt ist. Eine
 * Installation geht immer über SSH, ihr Schlüssel ebenso.
 */
const via = str(arg.via);
if (via && !["https", "ssh"].includes(via)) fail(t(`--via is https or ssh, not ${via}.`, `--via ist https oder ssh, nicht ${via}.`));
const keyWork = Boolean(arg["deploy-key"] || arg.keys || arg["revoke-key"]);
const keysOverHttps =
  keyWork &&
  !str(arg.install) &&
  !dryRun &&
  (via === "https" || (!via && !fresh && (existing.ssh === "refused" || !existing.ssh_user || Boolean(str(arg["password-ref"])))));
const loginOnly = Boolean(arg["admin-login"]) || arg["admin-call"] !== undefined || keysOverHttps;
const host = str(arg.host) || existing.address || existing.hostname || (loginOnly ? existing.api_base || "" : "");
if (!host && !dryRun) {
  fail(
    fresh
      ? t(
          `The first time I need the address: node .ara/tools/device.mjs --host <address> --name ${name}`,
          `Beim ersten Mal brauche ich die Adresse: node .ara/tools/device.mjs --host <adresse> --name ${name}`
        )
      : t(
          `${relative(ROOT, file)} holds neither an address nor an interface. Supply one with --host <address>.`,
          `In ${relative(ROOT, file)} steht weder eine Adresse noch eine Schnittstelle. Nachreichen mit --host <adresse>.`
        )
  );
}

/**
 * Der Namensteil, unter dem die Geheimnisse dieses Geräts liegen. Die Akte
 * trägt nur diese Namen, nie die Werte.
 */
const secretSlug = slugFor(customer, name);
const startRef = startRefName(customer, name);

// --- Die erste Anmeldung als Administrator -----------------------------------

/**
 * Aus dem Startpasswort wird eine Sitzung, ohne dass das Passwort sichtbar wird.
 *
 * Der Fremdtest am 28.08.2026 kam an dieser Stelle nicht weiter. Das Kit hatte
 * das Startpasswort bei der Installation gewürfelt und ordentlich abgelegt, es
 * gab aber keinen Weg, es für die erste Anmeldung zu benutzen: kein Werkzeug
 * reichte es weiter, und anzeigen darf man es nicht. Ein Geheimnis, an das
 * niemand herankommt, ist kein Geheimnis, sondern ein verlorener Zugang.
 *
 * Das Werkzeug meldet sich darum selbst an. Es braucht dafür keine Verbindung
 * über SSH und kein Urteil über die Hardware, nur die Adresse aus der Akte und
 * den Eintrag aus der Ablage, und es läuft deshalb vor der Geräteprüfung.
 */
async function openSession() {
  if (fresh) {
    fail(
      t(
        `There is no file for ${place} yet, so no address and no start password either.\n` +
          `First: node .ara/tools/device.mjs --host <address> --name ${name}`,
        `Für ${place} gibt es noch keine Akte, also auch keine Adresse und kein Startpasswort.\n` +
          `Erst: node .ara/tools/device.mjs --host <adresse> --name ${name}`
      )
    );
  }
  // Der Eintrag aus dem Aufruf sticht den der Akte. Bis 0.43.0 las die
  // Anmeldung nur ARASUL_START_<GERÄT>, und wer das Passwort eines Admins schon
  // unter eigenem Namen hielt, legte eine zweite Kopie davon ab (App-Bau-Probe
  // am 26.09.2026). Eine Kopie mehr ist ein Ort mehr, an dem es veraltet.
  const named = str(arg["password-ref"]);
  if (named && !/^[A-Z_][A-Z0-9_]*$/.test(named)) {
    fail(
      t(
        `${named} is not the name of an entry. Names are written in capitals, digits and underscores, as secrets.mjs --show lists them.`,
        `${named} ist kein Name eines Eintrags. Namen stehen in Großbuchstaben, Ziffern und Unterstrichen, so wie secrets.mjs --show sie nennt.`
      )
    );
  }
  const ref = named || existing.start_password_ref || startRef;
  let base;
  try {
    base = baseUrl(apiAddress({ ...existing, address: host }));
  } catch (error) {
    fail(`${error.message}\nNachsehen in ${relative(ROOT, file)}.`);
  }
  const deviceCall = `node .ara/tools/device.mjs${customer ? ` --customer ${customer}` : ""} --name ${name}`;

  /**
   * Ohne Startpasswort ist die Sitzung zu Ende, der Weg aber nicht.
   *
   * Der zweite Fremdtest am 29.08.2026 stand hier. Sein Gerät lief seit Wochen,
   * installiert hatte es jemand anders, und das Kit sagte einen Satz, der nur
   * fuer seine eigenen Installationen stimmte: „steht in der Erstausgabe am
   * Geraet". Auf einem fremden Geraet ist die Erstausgabe fort und das Passwort
   * laengst geaendert. Ein Werkzeug, das an dieser Stelle nur sagt, was fehlt,
   * laesst den Menschen stehen, obwohl es drei Wege gibt und keiner davon das
   * Kit braucht.
   */
  const password = getSecret(ref);
  if (!password && named) {
    const elsewhere = otherStore(ref);
    fail(
      t(
        `Nothing lies under ${ref} in the chosen store` +
          (elsewhere ? `; the name lies in the other one (${elsewhere}), and that one does not apply here.` : ".") +
          "\nWhich names are set: node .ara/tools/secrets.mjs --show",
        `Unter ${ref} liegt in der gewählten Ablage nichts` +
          (elsewhere ? `; der Name liegt in der anderen (${elsewhere}), und die gilt hier nicht.` : ".") +
          "\nWelche Namen gesetzt sind: node .ara/tools/secrets.mjs --show"
      )
    );
  }
  if (!password) {
    fail(
      t(
        [
          `No start password lies under ${ref}, and the kit cannot fetch one: it comes into being`,
          "during the installation, and this device the kit did not install.",
          "",
          "Three ways, and all three lead on:",
          "",
          "1. Somebody knows it: the administrator of the device, or the first output of the",
          "   installation. Then it goes in once, and the same call works afterwards:",
          `     printf '%s' "<password>" | node .ara/tools/secrets.mjs --set ${ref}`,
          "2. It was changed on the device. Then the same way, with the one that holds today.",
          "3. Nobody knows it. Then the administrator does in the interface what the session would",
          `   have done: ${base} in the browser, logged in as administrator. Employees,`,
          "   permissions and their own password live there, and the kit is needed for none of them.",
          "   Which page carries what stands in the admin handbook of the artifact:",
          "     node .ara/tools/mirror.mjs --docs",
          "   Without a mirror: node .ara/tools/mirror.mjs --refresh fetches the artifact, also",
          "   without an installation.",
          "",
          `For rolling out apps no session is needed, the kit key carries that: ${deviceCall} --deploy-key`,
        ],
        [
          `Unter ${ref} liegt kein Startpasswort, und das Kit kann keines herbeiholen: es entsteht`,
          "bei der Installation, und dieses Gerät hat das Kit nicht installiert.",
          "",
          "Drei Wege, und alle drei führen weiter:",
          "",
          "1. Jemand kennt es: der Administrator des Geräts, oder die Erstausgabe der Installation.",
          "   Dann geht es einmal hinein, und derselbe Aufruf läuft danach durch:",
          `     printf '%s' "<passwort>" | node .ara/tools/secrets.mjs --set ${ref}`,
          "2. Es wurde am Gerät geändert. Dann derselbe Weg, mit dem, das heute gilt.",
          "3. Niemand kennt es. Dann tut der Administrator in der Oberfläche, was die Sitzung getan",
          `   hätte: ${base} im Browser, angemeldet als Administrator. Mitarbeiter,`,
          "   Freigaben und sein eigenes Passwort liegen dort, für keines davon braucht es das Kit.",
          "   Welche Seite was trägt, steht im Admin-Handbuch des Artefakts:",
          "     node .ara/tools/mirror.mjs --docs",
          "   Ohne Spiegel: node .ara/tools/mirror.mjs --refresh holt das Artefakt, auch ohne",
          "   Installation.",
          "",
          `Zum Ausrollen von Apps braucht es keine Sitzung, das trägt der Kit-Schlüssel: ${deviceCall} --deploy-key`,
        ]
      ).join("\n")
    );
  }

  const spec = loginSpec(releaseData(), {
    path: str(arg["login-path"]),
    user: str(arg["login-user"]),
    userField: str(arg["login-user-field"]),
    passwordField: str(arg["login-password-field"]),
  });
  const insecure = Boolean(arg.insecure) || (existing.tls || "").toLowerCase() === "selfsigned";

  // Zuerst immer ohne Code: nur ein Konto mit zweitem Faktor verlangt einen (`lib/second-factor.mjs`).
  const logIn = (more = {}) =>
    call({ base, method: "POST", path: spec.path, json: { ...loginBody(spec, password), ...more }, insecure });
  let answer;
  let factor;
  try {
    factor = await withCode({
      answer: await logIn(),
      send: (code) => logIn({ [CODE_FIELD]: code }),
      place,
      user: spec.user,
      codeStdin: Boolean(arg["code-stdin"]),
    });
    answer = factor.answer;
  } catch (error) {
    fail(error.message);
  }
  if (factor.stop) {
    console.error(factor.stop);
    process.exit(EXIT_CODE_NEEDED);
  }

  if (!answer.ok) {
    if (answer.status === 404) {
      fail(
        t(
          `${place} does not know ${spec.path}. Where this device keeps its login stands in the\n` +
            "API reference of the artifact, not in the kit:\n" +
            "  node .ara/tools/mirror.mjs --docs\n" +
            "Pass the route from there: --login-path <route>.\n",
          `${place} kennt ${spec.path} nicht. Wo dieses Gerät seine Anmeldung führt, steht in der\n` +
            "API-Referenz des Artefakts, nicht im Kit:\n" +
            "  node .ara/tools/mirror.mjs --docs\n" +
            "Den Weg von dort mitgeben: --login-path <weg>.\n"
        ) + reason(answer)
      );
    }
    if (answer.status === 429) {
      // Die Anmeldung ist begrenzt, und das ist keine Fehlbedienung. Ohne
      // diesen Zweig las die naechste Zeile sich, als stimmten die Feldnamen
      // nicht: am 28.08.2026 war das nach ein paar Laeufen der Fall, und
      // check-docs.mjs klopft bei jedem Lauf einmal mit an.
      fail(
        t(
          `${place} is counting the logins and refuses further ones for now (429). Wait, then the
` +
            "same call again. Every run of check-docs.mjs knocks here once as well.\n",
          `${place} zählt die Anmeldungen und weist weitere vorerst ab (429). Warte, dann derselbe
` +
            "Aufruf noch einmal. Jeder Lauf von check-docs.mjs klopft hier ebenfalls einmal an.\n"
        ) + reason(answer)
      );
    }
    if (answer.status === 403 && answer.error?.code === "ACCOUNT_LOCKED") {
      fail(
        t(
          `${place} has locked "${spec.user}" for this computer: too many failed attempts. Wait 15 minutes, then the same call again.`,
          `${place} hat „${spec.user}“ für diesen Rechner gesperrt: zu viele Fehlversuche. Warte 15 Minuten, dann derselbe Aufruf noch einmal.`
        )
      );
    }
    if (answer.status === 401 || answer.status === 403) {
      fail(
        t(
          `${place} refuses the login (${answer.status}). Two reasons come into question: the\n` +
            `administrator is not called "${spec.user}" there (then --login-user <name>), or the\n` +
            `password from ${ref} no longer holds because it was changed on the device, as after every first login.\n` +
            `Next: the human puts the one that holds today in, at a terminal of their own, where it is asked for hidden and never in the chat: node .ara/tools/secrets.mjs --set ${ref}\n` +
            "Then the same call again.\n",
          `${place} weist die Anmeldung ab (${answer.status}). Zwei Gründe kommen infrage: der\n` +
            `Administrator heißt dort nicht "${spec.user}" (dann --login-user <name>), oder das\n` +
            `Passwort aus ${ref} gilt nicht mehr, weil es am Gerät geändert wurde, wie nach jeder ersten Anmeldung.\n` +
            `Als Nächstes: der Mensch legt das heute gültige ab, an einem eigenen Terminal, dort wird es verdeckt gefragt, und nie im Chat: node .ara/tools/secrets.mjs --set ${ref}\n` +
            "Dann derselbe Aufruf noch einmal.\n"
        ) + reason(answer)
      );
    }
    fail(
      t(
        `${place} did not accept the login (status ${answer.status}).\n` +
          `Called was POST ${spec.path} with the fields ${spec.userField} and ${spec.passwordField}.\n` +
          "Which ones this device expects stands in the API reference: node .ara/tools/mirror.mjs --docs\n" +
          "Pass them from there: --login-user-field <name> --login-password-field <name>.\n",
        `${place} hat die Anmeldung nicht angenommen (Status ${answer.status}).\n` +
          `Gerufen wurde POST ${spec.path} mit den Feldern ${spec.userField} und ${spec.passwordField}.\n` +
          "Welche dieses Gerät erwartet, steht in der API-Referenz: node .ara/tools/mirror.mjs --docs\n" +
          "Von dort mitgeben: --login-user-field <name> --login-password-field <name>.\n"
      ) + reason(answer)
    );
  }

  const token = pickToken(answer.data ?? answer.body);
  if (!token) {
    fail(
      t(
        `${place} accepted the login, but its answer holds no credential the kit can\n` +
          `make anything of. Searched under: ${TOKEN_FIELDS.join(", ")}.\n` +
          "What this device's answer looks like stands in the API reference of the artifact.",
        `${place} hat die Anmeldung angenommen, in der Antwort steht aber kein Ausweis, mit dem das\n` +
          `Kit etwas anfangen kann. Gesucht wurde unter: ${TOKEN_FIELDS.join(", ")}.\n` +
          "Wie die Antwort dieses Geräts aussieht, steht in der API-Referenz des Artefakts."
      )
    );
  }

  return { token, base, spec, ref, named, insecure };
}

/**
 * Der Kanal, über den die Werkzeuge des Kits den Ausweis bekommen: Dateideskriptor 3, eine Leitung,
 * die nur ein aufrufender Prozess öffnet (`lib/kit.mjs`, `adminSession`). Auf die Standardausgabe
 * geht er nie.
 *
 * Bis 0.74.0 druckte `--admin-login` den Ausweis auf den Bildschirm, `--json` ebenso, und `--token`
 * gab ihn auf die Standardausgabe. Was auf dem Bildschirm eines Agenten steht, steht im Protokoll
 * seiner Arbeit: am 06.10.2026 stand dort eine Sitzung des Fremdtests im Klartext. Wer mit der
 * Sitzung etwas tun will, nimmt `--admin-call`.
 */
function tokenChannel() {
  // Nur, wenn der Aufrufer den Kanal ausdrücklich geöffnet hat. Ein Deskriptor 3, den ein Prozess
  // zufällig erbt, ist kein Empfänger, dem der Ausweis zusteht.
  if (process.env.ARA_TOKEN_CHANNEL !== "3") return null;
  try {
    const kind = fstatSync(3);
    if (kind.isFIFO() || kind.isSocket()) return 3;
    // Unter Windows ist die Leitung eine benannte Pipe, die nicht jede Fassung von Node als FIFO
    // meldet. Dort gilt sie, wenn sie weder Datei noch Ordner ist: geöffnet hat sie der Aufrufer.
    return process.platform === "win32" && !kind.isFile() && !kind.isDirectory() ? 3 : null;
  } catch {
    return null;
  }
}

async function adminLogin() {
  const { token, base, spec, ref, named } = await openSession();
  if (arg.token) {
    const channel = tokenChannel();
    if (channel === null) {
      fail(
        t(
          "--token hands the credential to the kit's own tools and to nothing else, so it is not printed here.\n" +
            `For a call of your own with this session: node .ara/tools/device.mjs ${customer ? `--customer ${customer} ` : ""}--name ${name} --admin-call "GET /api/..."`,
          "--token reicht den Ausweis an die Werkzeuge des Kits und an nichts sonst, darum steht er hier nicht.\n" +
            `Für einen eigenen Aufruf mit dieser Sitzung: node .ara/tools/device.mjs ${customer ? `--customer ${customer} ` : ""}--name ${name} --admin-call "GET /api/..."`
        )
      );
    }
    writeSync(channel, token);
    closeSync(channel);
    process.exit(0);
  }
  if (arg.json) {
    console.log(
      JSON.stringify({ device: place, base, path: spec.path, user: spec.user, sources: spec.sources, password_ref: ref, session: true }, null, 2)
    );
    process.exit(0);
  }

  const woher = t(
    { aufruf: "from the call", artefakt: "from the artifact", kit: "from the kit's fallback" },
    { aufruf: "aus dem Aufruf", artefakt: "aus dem Artefakt", kit: "aus dem Rückfall des Kits" }
  );
  const wo = `${customer ? `--customer ${customer} ` : ""}--name ${name}${loginSwitches()}`;
  console.log(
    [
      t(`# Session for ${place}`, `# Sitzung für ${place}`),
      "",
      t(
        `- Logged in at ${base} with POST ${spec.path}, as "${spec.user}"`,
        `- Angemeldet an ${base} mit POST ${spec.path}, als "${spec.user}"`
      ),
      t(
        `- The route comes ${woher[spec.sources.path]}, the user name ${woher[spec.sources.user]}`,
        `- Der Weg kommt ${woher[spec.sources.path]}, der Benutzername ${woher[spec.sources.user]}`
      ),
      t(
        `- The password came from ${ref}${named ? ", named in the call" : ""}. It is not displayed.`,
        `- Das Passwort kam aus ${ref}${named ? ", genannt im Aufruf" : ""}. Angezeigt wird es nicht.`
      ),
      t(
        "- The session holds. Its credential is not displayed either: whatever stands on a screen stands in the log of the work.",
        "- Die Sitzung hält. Ihr Ausweis wird ebenfalls nicht angezeigt: was auf einem Bildschirm steht, steht im Protokoll der Arbeit."
      ),
      "",
      ...t(
        [
          "With it the manual steps work for which the kit has no command, first of all the first",
          "employee and the first permission. One call each, the answer with every secret masked:",
        ],
        [
          "Damit gehen die Handgriffe, für die das Kit keinen Befehl hat, allen voran der erste",
          "Mitarbeiter und die erste Freigabe. Ein Aufruf je Handgriff, die Antwort mit jedem Geheimnis maskiert:",
        ]
      ),
      "",
      `  node .ara/tools/device.mjs ${wo} --admin-call "GET /api/..."`,
      `  node .ara/tools/device.mjs ${wo} --admin-call "POST /api/..." --body '{"...": "..."}'`,
      t(
        `  The kit key without SSH: node .ara/tools/device.mjs ${wo} --deploy-key --via https`,
        `  Der Kit-Schlüssel ohne SSH: node .ara/tools/device.mjs ${wo} --deploy-key --via https`
      ),
      "",
      ...t(
        [
          "Route and body for the next call stand in the API reference of the artifact, not in the",
          "kit: node .ara/tools/mirror.mjs --docs. The procedure stands in .ara/knowledge/device.md.",
        ],
        [
          "Weg und Rumpf für den nächsten Aufruf stehen in der API-Referenz des Artefakts, nicht im",
          "Kit: node .ara/tools/mirror.mjs --docs. Das Verfahren steht in .ara/knowledge/device.de.md.",
        ]
      ),
    ].join("\n")
  );
  process.exit(0);
}

/** Die Anmelde-Schalter dieses Aufrufs, für einen Folgeaufruf, den das Werkzeug vorschlägt. */
function loginSwitches() {
  return ["password-ref", "login-user", "login-path", "login-user-field", "login-password-field"]
    .filter((key) => str(arg[key]))
    .map((key) => ` --${key} ${str(arg[key])}`)
    .join("");
}

/** Ein Aufruf mit der Sitzung, als Funktion für die Wege unten. Fehler werden Antworten. */
function sessionAsk(session) {
  return async (method, path, options = {}) => {
    try {
      return await call({ base: session.base, insecure: session.insecure, key: `Bearer ${session.token}`, keyHeader: "Authorization", method, path, ...options });
    } catch (error) {
      return { ok: false, status: 0, error: { message: error.message }, data: null, body: null };
    }
  };
}

/**
 * Ein Aufruf mit der Sitzung als Administrator, für die Handgriffe, für die das Kit keinen Befehl
 * hat: den ersten Mitarbeiter, die erste Freigabe. Weg und Rumpf kommen aus der API-Referenz des
 * Artefakts, nicht aus dem Kit. Gezeigt wird die Antwort, jeder Wert unter einem Namen, der ein
 * Geheimnis tragen kann, maskiert (`maskSecrets`): auch ein Schlüssel, den der Aufruf anlegt, steht
 * danach nirgends im Klartext. Einen Schlüssel für das Kit legt `--deploy-key` an, nicht dieser Weg.
 *
 * Ein anderes Verb als GET ändert am Gerät etwas und gehört vorher bestätigt.
 */
async function adminCall() {
  const wanted = str(arg["admin-call"]) || "";
  const match = wanted.trim().match(/^(GET|POST|PUT|PATCH|DELETE)\s+(\/\S*)$/i);
  if (!match) {
    fail(
      t(
        `--admin-call needs the verb and the route in one argument, e.g. --admin-call "GET /api/..." (got: ${wanted || "nothing"}).`,
        `--admin-call braucht Verb und Weg in einem Argument, etwa --admin-call "GET /api/..." (bekommen: ${wanted || "nichts"}).`
      )
    );
  }
  let json = null;
  const rawBody = str(arg.body) ?? (str(arg["body-file"]) ? readFileSync(str(arg["body-file"]), "utf8") : null);
  if (rawBody !== null) {
    try {
      json = JSON.parse(rawBody);
    } catch (error) {
      fail(t(`--body is not readable JSON: ${error.message}`, `--body ist kein lesbares JSON: ${error.message}`));
    }
  }
  const session = await openSession();
  const answer = await sessionAsk(session)(match[1].toUpperCase(), match[2], json ? { json } : {});
  const shown = answer.body !== null && answer.body !== undefined ? maskSecrets(answer.body) : scrub(String(answer.raw || answer.error?.message || ""));
  if (arg.json) {
    console.log(JSON.stringify({ device: place, call: `${match[1].toUpperCase()} ${match[2]}`, status: answer.status, answer: shown }, null, 2));
  } else {
    console.log(
      [
        t(`# ${match[1].toUpperCase()} ${match[2]} on ${place}, as "${session.spec.user}"`, `# ${match[1].toUpperCase()} ${match[2]} auf ${place}, als "${session.spec.user}"`),
        "",
        t(`Status ${answer.status}${answer.ok ? "" : `: ${scrub(reason(answer))}`}`, `Status ${answer.status}${answer.ok ? "" : `: ${scrub(reason(answer))}`}`),
        "",
        typeof shown === "string" ? shown : JSON.stringify(shown, null, 2),
        "",
        t("Values that can carry a secret are masked (…). Credential and password were not displayed.", "Werte, die ein Geheimnis tragen können, sind maskiert (…). Ausweis und Passwort wurden nicht angezeigt."),
      ].join("\n")
    );
  }
  process.exit(answer.ok ? 0 : 1);
}

// --- Der Kit-Schlüssel über HTTPS ---------------------------------------------

/**
 * Anlegen, zeigen und widerrufen des Kit-Schlüssels ohne SSH, mit der Sitzung eines
 * Administrators. Was der Weg über SSH sagt, sagt dieser auch: welcher Schlüssel, unter welchem
 * Eintrag, wie viele am Gerät gelten. Der Klartext geht aus der Antwort des Geräts direkt in die
 * Ablage (`lib/kitkey-api.mjs`).
 *
 * Der Fremdtest am 06.10.2026 legte den Schlüssel von Hand über diesen Weg an, nach der
 * API-Referenz, und ergänzte danach `tls`, `api_key_ref` und `arasul` in der Akte von Hand. Das tut
 * jetzt dieser Lauf, und er legt keinen zweiten an, solange der hinterlegte noch gilt.
 */
async function keysHttps() {
  const deviceCall = `node .ara/tools/device.mjs${customer ? ` --customer ${customer}` : ""} --name ${name}`;
  let base;
  try {
    base = baseUrl(apiAddress({ ...existing, address: host }));
  } catch (error) {
    fail(`${error.message}\n${t("Look into", "Nachsehen in")} ${relative(ROOT, file)}.`);
  }
  // Das Zertifikat gemessen, bevor die Sitzung es braucht. Geraten wird nichts.
  const fileChanges = {};
  if (!existing.tls) {
    try {
      if ((await certificateKind(base)) === "selfsigned") {
        fileChanges.tls = "selfsigned";
        existing.tls = "selfsigned";
      }
    } catch {
      // Nicht zu messen ist keine Aussage über das Zertifikat.
    }
  }
  const session = await openSession();
  const ask = sessionAsk(session);
  const stored = existing.api_key_ref ? getSecret(existing.api_key_ref) : null;
  const list = await listKeysApi(ask, stored);
  const mark = (entry) => (entry.mine ? t("   <- this kit", "   <- dieses Kit") : "");
  const kitKeys = (keys) => keys.filter((entry) => entry.valid && entry.scopes.includes(KIT_SCOPE));

  /** Liest den Kontrakt mit einem Schlüssel. Gelingt es, gilt der Schlüssel, und Arasul läuft. */
  const contractWith = async (key) => {
    try {
      const answer = await call({ base, key, path: CONTRACT_PATH, insecure: session.insecure, timeout: 20_000 });
      return answer.ok ? { ok: true, version: checkVersion(answer.data) } : { ok: false, message: reason(answer) };
    } catch (error) {
      return { ok: false, message: error.message };
    }
  };

  const note = (text) => {
    writeFrontmatter(file, { ...fileChanges, checked: now() });
    appendFileSync(file, `\n### ${now()} · HTTPS ${base}, als ${session.spec.user}\n${text}\n`);
  };

  if (arg.keys) {
    if (!list.ok) fail(scrub(list.message));
    // Ein Gerät sammelt Schlüssel: am Orin führte probe-admin am 06.10.2026 174, davon 2 gültige.
    // Gezeigt werden die gültigen und der eigene; die widerrufenen nur auf Wunsch.
    const shown = arg.all ? list.keys : list.keys.filter((entry) => entry.valid || entry.mine);
    if (arg.json) {
      console.log(JSON.stringify({ device: place, via: "https", key_ref: existing.api_key_ref || null, mine: list.mine?.prefix || null, keys: list.keys.map(({ prefix, name: label, scopes, valid, mine, line }) => ({ prefix, name: label, scopes, valid, mine, line })) }, null, 2));
      process.exit(0);
    }
    console.log(
      [
        t(`# Kit keys on ${place}, over HTTPS`, `# Kit-Schlüssel auf ${place}, über HTTPS`),
        "",
        list.keys.length
          ? t(`${list.keys.length} created by "${session.spec.user}", as the device lists them${shown.length < list.keys.length ? `; the ${list.keys.length - shown.length} revoked ones only counted (all: --all)` : ""}:`, `${list.keys.length} von "${session.spec.user}" angelegt, so wie das Gerät sie auflistet${shown.length < list.keys.length ? `; die ${list.keys.length - shown.length} widerrufenen nur gezählt (alle: --all)` : ""}:`)
          : t(`The device lists none created by "${session.spec.user}".`, `Das Gerät führt keinen, den "${session.spec.user}" angelegt hat.`),
        "",
        ...shown.map((entry) => `  ${entry.line}${mark(entry)}`),
        "",
        t(
          "The device lists only the keys this account created. Those of other accounts, and those created over SSH, stand under Settings, API keys on the device.",
          "Das Gerät listet nur die Schlüssel, die dieses Konto angelegt hat. Die anderer Konten und die über SSH angelegten stehen am Gerät unter Einstellungen, API-Schlüssel."
        ),
        list.mine
          ? t(`This kit's key is ${list.mine.prefix}, stored under ${existing.api_key_ref}. Revoke it: ${deviceCall} --revoke-key --via https`, `Der Schlüssel dieses Kits ist ${list.mine.prefix}, hinterlegt unter ${existing.api_key_ref}. Widerrufen: ${deviceCall} --revoke-key --via https`)
          : t(`None of them is this kit's. A key for this one: ${deviceCall} --deploy-key --via https`, `Keiner davon gehört diesem Kit. Ein Schlüssel für dieses: ${deviceCall} --deploy-key --via https`),
      ].join("\n")
    );
    process.exit(0);
  }

  if (arg["revoke-key"]) {
    if (!existing.api_key_ref || !stored) {
      fail(
        t(
          `The file of ${place} names no stored kit key, so the kit cannot tell which one is its own. It revokes none.`,
          `Die Akte von ${place} nennt keinen hinterlegten Kit-Schlüssel, also kann das Kit nicht sagen, welcher seiner ist. Es widerruft keinen.`
        )
      );
    }
    if (!list.ok) fail(scrub(list.message));
    if (!list.mine) {
      fail(
        t(
          `"${session.spec.user}" did not create the key under ${existing.api_key_ref}, or it is gone. Nothing revoked.\nIf it was created over SSH: ${deviceCall} --revoke-key --via ssh`,
          `"${session.spec.user}" hat den Schlüssel unter ${existing.api_key_ref} nicht angelegt, oder er ist fort. Widerrufen wurde nichts.\nWurde er über SSH angelegt: ${deviceCall} --revoke-key --via ssh`
        )
      );
    }
    const gone = await revokeKeyApi(ask, list.mine.id);
    if (!gone.ok) fail(scrub(gone.message));
    const forgotten = forgetSecret(existing.api_key_ref);
    fileChanges.api_key_ref = "";
    note(`Kit-Schlüssel ${list.mine.prefix} über HTTPS widerrufen. Eintrag ${existing.api_key_ref} ${forgotten ? `aus der Ablage ${forgotten} genommen` : "lag in der gewählten Ablage nicht"}, api_key_ref geleert.`);
    console.log(
      [
        t(`# Kit key revoked on ${place}`, `# Kit-Schlüssel auf ${place} widerrufen`),
        "",
        t(`- Revoked over HTTPS: ${list.mine.prefix}.`, `- Über HTTPS widerrufen: ${list.mine.prefix}.`),
        t(`- The entry ${existing.api_key_ref} is out of the store, api_key_ref in the file is empty.`, `- Der Eintrag ${existing.api_key_ref} ist aus der Ablage heraus, api_key_ref in der Akte ist leer.`),
        t("- Every other key on the device stayed as it was.", "- Jeder andere Schlüssel am Gerät ist geblieben, wie er war."),
        "",
        t(`A new key: ${deviceCall} --deploy-key --via https`, `Ein neuer Schlüssel: ${deviceCall} --deploy-key --via https`),
      ].join("\n")
    );
    process.exit(0);
  }

  // --deploy-key. Ein hinterlegter Schlüssel, der noch gilt, bleibt.
  if (stored) {
    const still = await contractWith(stored);
    if (still.ok) {
      Object.assign(fileChanges, { arasul: "running", contract: still.version.device ?? "" });
      note(`Kit-Schlüssel unter ${existing.api_key_ref} gilt (Kontrakt gelesen), kein zweiter angelegt.`);
      console.log(
        [
          t(`# Kit key for ${place}`, `# Kit-Schlüssel für ${place}`),
          "",
          t(
            `The key under ${existing.api_key_ref} still works: the device answered with its contract. No second one was created.`,
            `Der Schlüssel unter ${existing.api_key_ref} gilt noch: das Gerät hat mit seinem Kontrakt geantwortet. Ein zweiter wurde nicht angelegt.`
          ),
          still.version.text,
          t(`What lies on the device: ${deviceCall} --keys --via https`, `Was am Gerät liegt: ${deviceCall} --keys --via https`),
        ].join("\n")
      );
      process.exit(0);
    }
  }

  const label = deployKeyName(readFrontmatter(join(ROOT, "business", "company.md")).fields, readFrontmatter(join(ROOT, "business", "profile.md")).fields);
  const made = await createKeyApi(ask, {
    name: label,
    description: t("Kit key of the Ara-Kit, app:deploy only. Created over HTTPS.", "Kit-Schlüssel des Ara-Kits, nur app:deploy. Über HTTPS angelegt."),
  });
  if (!made.ok) {
    fail(
      t(`No kit key: ${scrub(made.message)}`, `Kein Kit-Schlüssel: ${scrub(made.message)}`) +
        (made.status === 403
          ? t(`\nThe device lets only the role admin create keys; "${session.spec.user}" does not have it.`, `\nSchlüssel legt am Gerät nur die Rolle admin an; "${session.spec.user}" hat sie nicht.`)
          : "")
    );
  }
  const ref = `ARASUL_KEY_${secretSlug}`;
  try {
    setSecret(ref, made.key);
  } catch (error) {
    // Ein gültiger Schlüssel, den niemand kennt, bleibt nicht liegen.
    const back = made.id !== null ? await revokeKeyApi(ask, made.id) : { ok: false };
    fail(
      t(
        `The key could not be stored (${error.message}). ${back.ok ? `It was revoked again at once (${made.prefix}).` : `Revoke it by hand under Settings, API keys on the device: ${made.prefix}`}`,
        `Der Schlüssel ließ sich nicht ablegen (${error.message}). ${back.ok ? `Er wurde sofort wieder widerrufen (${made.prefix}).` : `Von Hand widerrufen am Gerät unter Einstellungen, API-Schlüssel: ${made.prefix}`}`
      )
    );
  }
  const proof = await contractWith(made.key);
  made.key = null;
  const after = await listKeysApi(ask, getSecret(ref));
  const valid = after.ok ? kitKeys(after.keys) : null;
  Object.assign(fileChanges, { api_key_ref: ref, ...(proof.ok ? { arasul: "running", contract: proof.version.device ?? "" } : {}) });
  note(
    `Kit-Schlüssel über HTTPS angelegt (${label}, ${made.prefix}), Bereich ${KIT_SCOPE}, hinterlegt unter ${ref}. Klartext nur in der Ablage.` +
      (proof.ok ? ` Kontrakt damit gelesen: Version ${proof.version.device ?? "keine"}.` : ` Kontrakt damit nicht lesbar: ${scrub(proof.message)}.`) +
      (valid ? ` Gültige Kit-Schlüssel dieses Kontos: ${valid.length}.` : "") +
      (fileChanges.tls ? " Zertifikat gemessen: selbst ausgestellt (tls: selfsigned)." : "")
  );
  console.log(
    [
      t(`# Kit key for ${place}, over HTTPS`, `# Kit-Schlüssel für ${place}, über HTTPS`),
      "",
      t(`- Created as "${label}" (${made.prefix}), scope ${KIT_SCOPE} only, with the session of "${session.spec.user}".`, `- Angelegt als "${label}" (${made.prefix}), nur Bereich ${KIT_SCOPE}, mit der Sitzung von "${session.spec.user}".`),
      t(`- Stored under ${ref}. Its plain text is not displayed and stands in no file of the kit.`, `- Hinterlegt unter ${ref}. Sein Klartext wird nicht angezeigt und steht in keiner Datei des Kits.`),
      proof.ok
        ? t(`- Checked: the device answers the key with its contract. ${proof.version.text}`, `- Geprüft: das Gerät beantwortet den Schlüssel mit seinem Kontrakt. ${proof.version.text}`)
        : t(`- Not yet checked: the contract did not answer with the key (${scrub(proof.message)}).`, `- Noch nicht geprüft: der Kontrakt hat mit dem Schlüssel nicht geantwortet (${scrub(proof.message)}).`),
      ...(valid
        ? [
            valid.length === 1
              ? t(`- Counted on the device: one valid kit key of "${session.spec.user}", this one.`, `- Am Gerät nachgezählt: ein gültiger Kit-Schlüssel von "${session.spec.user}", dieser.`)
              : t(`- Counted on the device: ${valid.length} valid kit keys of "${session.spec.user}". Which one is whose: ${deviceCall} --keys --via https`, `- Am Gerät nachgezählt: ${valid.length} gültige Kit-Schlüssel von "${session.spec.user}". Welcher wem gehört: ${deviceCall} --keys --via https`),
          ]
        : []),
      ...(fileChanges.tls ? [t("- Certificate measured: self-signed, tls: selfsigned is in the file.", "- Zertifikat gemessen: selbst ausgestellt, tls: selfsigned steht in der Akte.")] : []),
      "",
      t(`The file ${relative(ROOT, file)} names the entry, not the key.`, `Die Akte ${relative(ROOT, file)} nennt den Eintrag, nicht den Schlüssel.`),
    ].join("\n")
  );
  process.exit(proof.ok ? 0 : 1);
}

if (arg["admin-login"]) await adminLogin();
if (arg["admin-call"] !== undefined) await adminCall();
if (keysOverHttps) await keysHttps();

// --- Eine Akte nur über HTTPS ------------------------------------------------

/**
 * Wer Apps baut, braucht kein SSH: die Apps gehen mit dem Kit-Schlüssel über HTTPS aufs Gerät, und
 * der Schlüssel entsteht mit einem Konto als Administrator ebenso (`--deploy-key --via https`). Bis
 * 0.77.0 verlangte das Anlegen der Akte trotzdem `--user`; im Fremdtest vom 06.10.2026 nahm der
 * Tester einen erfundenen Namen. Ohne `--user` legt das Werkzeug die Akte darum über HTTPS an: es
 * misst, ob die Adresse antwortet und welches Zertifikat sie trägt, liest mit einem hinterlegten
 * Kit-Schlüssel den Kontrakt und schreibt `ssh: none`. Hardware und Urteil bleiben offen, denn die
 * liest nur das Skript über SSH; `--user <name>` holt das jederzeit nach.
 *
 * Was nur über SSH geht (Installation, Lizenz, Härtung), bleibt beim alten Weg und fragt nach dem
 * Namen.
 */
const NUR_UEBER_SSH = ["install", "licence", "license", "lizenz", "keep-ssh", "net-name", "despite-traces", "private-address", "port", "key"];
const ohneSsh =
  !dryRun &&
  !str(arg.user) &&
  !existing.ssh_user &&
  !LOCAL_HOSTS.has(host) &&
  via !== "ssh" &&
  !NUR_UEBER_SSH.some((flag) => arg[flag] !== undefined);
if (ohneSsh) await fileOverHttps();

async function fileOverHttps() {
  const deviceCall = `node .ara/tools/device.mjs${customer ? ` --customer ${customer}` : ""} --name ${name}`;
  let base;
  try {
    base = baseUrl(apiAddress({ ...existing, address: host }));
  } catch (error) {
    fail(error.message);
  }
  let art = null;
  try {
    // Über HTTPS das Zertifikat; eine Adresse mit http:// (ein Tunnel, eine Probe) antwortet oder nicht.
    art = base.startsWith("http://")
      ? await fetch(base, { method: "HEAD", signal: AbortSignal.timeout(8_000) }).then(() => "http", () => null)
      : await certificateKind(base);
  } catch {
    // Nicht zu messen ist keine Aussage über das Zertifikat.
  }
  const zertifikat = (de) =>
    art === "selfsigned"
      ? de ? "selbst ausgestellt (tls: selfsigned in der Akte)" : "self-signed (tls: selfsigned in the file)"
      : art === "http" ? (de ? "keines, http" : "none, http") : de ? "prüfbar" : "verifiable";
  const tls = existing.tls || (art === "selfsigned" ? "selfsigned" : "");
  let vertrag = null;
  const ref = existing.api_key_ref || "";
  if (art && ref) {
    const secret = getSecret(ref);
    if (!secret) vertrag = { ok: false, message: t(`${ref} is not in the store.`, `${ref} steht nicht in der Ablage.`) };
    else {
      try {
        const answer = await call({ base, key: secret, path: CONTRACT_PATH, insecure: tls === "selfsigned", timeout: 20_000 });
        vertrag = answer.ok ? { ok: true, version: checkVersion(answer.data) } : { ok: false, message: reason(answer) };
      } catch (error) {
        vertrag = { ok: false, message: error.message };
      }
    }
  }
  ensureDir(dir);
  if (fresh) writeFileSync(file, readFileSync(TEMPLATE, "utf8"));
  writeFrontmatter(file, {
    name,
    customer: customer || "",
    address: host,
    ssh: "none",
    checked: now(),
    ...(tls ? { tls } : {}),
    ...(vertrag?.ok ? { arasul: "running", contract: vertrag.version.device ?? "" } : {}),
  });
  const erreicht = art ? `${base} antwortet, Zertifikat ${zertifikat(true)}.` : `${base} antwortet nicht.`;
  appendFileSync(
    file,
    `\n### ${now()} · HTTPS ${base}, ohne SSH\n${erreicht} Ohne SSH angelegt: Hardware und Urteil bleiben offen.` +
      (vertrag ? (vertrag.ok ? ` Kontrakt gelesen: Fassung ${vertrag.version.device ?? "keine"}.` : ` Kontrakt nicht gelesen: ${scrub(vertrag.message)}.`) : "") +
      "\n"
  );
  writeState({ device: name, customer: customer || null });
  const lines = [
    t(`# ${place}, over HTTPS without SSH`, `# ${place}, über HTTPS ohne SSH`),
    "",
    art
      ? t(`- Reachable: ${base}, certificate ${zertifikat(false)}.`, `- Erreichbar: ${base}, Zertifikat ${zertifikat(true)}.`)
      : t(`- Not reachable: ${base} does not answer over HTTPS. Is the address right, is the device on?`, `- Nicht erreichbar: ${base} antwortet nicht über HTTPS. Stimmt die Adresse, ist das Gerät an?`),
    t("- Hardware and verdict: open, only the script over SSH reads them. Building apps does not need them.", "- Hardware und Urteil: offen, die liest nur das Skript über SSH. Zum Bauen von Apps braucht es sie nicht."),
    ...(vertrag
      ? [vertrag.ok ? `- ${vertrag.version.text}` : t(`- Contract not read: ${scrub(vertrag.message)}`, `- Kontrakt nicht gelesen: ${scrub(vertrag.message)}`)]
      : []),
    "",
    t(`The file ${relative(ROOT, file)} says ssh: none.`, `Die Akte ${relative(ROOT, file)} sagt ssh: none.`),
    t("Next:", "Weiter:"),
    ...(ref && vertrag?.ok
      ? [t(`  the device is ready for apps: node .ara/tools/app.mjs --device ${place} --contract`, `  das Gerät ist bereit für Apps: node .ara/tools/app.mjs --device ${place} --contract`)]
      : [t(`  the kit key with an administrator account: ${deviceCall} --deploy-key --via https`, `  der Kit-Schlüssel mit einem Konto als Administrator: ${deviceCall} --deploy-key --via https`)]),
    t(`  with SSH later, for hardware and installation: ${deviceCall} --host ${host} --user <name>`, `  mit SSH später, für Hardware und Installation: ${deviceCall} --host ${host} --user <name>`),
  ];
  console.log(lines.join("\n"));
  process.exit(art ? 0 : 1);
}

// --- Die Verbindung über SSH -------------------------------------------------
// Ab hier geht es auf das Gerät selbst, und dafür braucht es einen Anmeldenamen.
// Die Anmeldung an der Schnittstelle ist zu diesem Zeitpunkt schon durch, sie
// kommt ohne diese Angaben aus.

const isLocal = LOCAL_HOSTS.has(host);
let user = str(arg.user) || existing.ssh_user || (isLocal ? userInfo().username : null) || (dryRun ? "" : null);
if (user === null) {
  fail(
    t(
      `This needs SSH, and SSH needs the login name on the device: --user <name>. Building apps needs no SSH: without --install and --licence the file is created over HTTPS.`,
      `Das geht nur über SSH, und SSH braucht den Anmeldenamen auf dem Gerät: --user <name>. Apps bauen braucht kein SSH: ohne --install und --lizenz entsteht die Akte über HTTPS.`
    )
  );
}
let port = str(arg.port) || existing.ssh_port || "22";
const key = str(arg.key) || existing.ssh_key || "";

const sshArgs = ["-o", "ConnectTimeout=8", "-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=accept-new", "-p", port, ...shareConnection(port)];
if (key) {
  const keyPath = isAbsolute(key) ? key : join(homedir(), ".ssh", key);
  if (!existsSync(keyPath)) fail(t(`The key ${key} is not at ${keyPath}.`, `Der Schlüssel ${key} liegt nicht unter ${keyPath}.`));
  sshArgs.push("-i", keyPath);
}
sshArgs.push(`${user}@${host}`);
let label = `${user}@${host}:${port}`;

/**
 * Führt das Prüfskript aus: über SSH, oder lokal, wenn das Ziel dieser Rechner
 * ist. Im Trockenlauf wird nichts ausgeführt, die Befunde stehen schon da.
 */
function probe() {
  if (dryRun) {
    return { transport: "dry-run", ssh: "dry-run", output: readFileSync(dryRun, "utf8"), message: "" };
  }
  const remote = spawnSync("ssh", [...sshArgs, "sh -s"], { input: PROBE, encoding: "utf8" });
  if (remote.status === 0 && /@done=ja/.test(remote.stdout)) {
    return { transport: "ssh", ssh: "ok", output: remote.stdout, message: "" };
  }
  const message = (remote.stderr || "").trim().split("\n").slice(0, 3).join(" ");
  if (isLocal) {
    const local = spawnSync("sh", ["-s"], { input: PROBE, encoding: "utf8" });
    return { transport: "local", ssh: "refused", output: local.stdout, message };
  }
  return { transport: "none", ssh: "refused", output: "", message };
}

const run = probe();
const facts = parseProbe(run.output);
const profiles = readProfiles();
const found = judge(facts, profiles);
const svc = services(facts);

/** Die Adresse des privaten Netzes, von Hand genannt, wenn das Kit sie nicht von selbst erkennt. */
const named = str(arg["private-address"]);
if (arg["private-address"] !== undefined && !usablePrivate(named)) {
  drop();
  fail(t("--private-address takes the IPv4 address the server has in the private network, not a public one.", "--private-address nimmt die IPv4-Adresse, die der Server im privaten Netz hat, keine öffentliche."));
}
/** Steht es im Internet, kommt man als root, gibt es ein privates Netz? */
let site = placeOf(facts, { named });
let network = null;
/** Noch einmal hinsehen, nach einem Eingriff. */
function look() {
  Object.assign(facts, parseProbe(probe().output));
  Object.assign(svc, services(facts));
  site = placeOf(facts, { named });
}

/** Was gegen dieses Gerät spricht, als Kennung für die technische Rückmeldung, oder `null`. */
function deviceFault() {
  const points = (found.points || []).map((point) => point.id);
  if (points.includes("memory")) return "speicher_zu_klein";
  if (points.includes("disk")) return "platte_zu_klein";
  if (INSTALLABLE_VERDICTS.includes(found.verdict)) return null;
  return found.verdict === "unsupported" && /linux/i.test(facts.uname || "") ? "prozessor_passt_nicht" : "system_passt_nicht";
}
if (!dryRun) {
  // Das Kit läuft hier auf dem Server selbst: von dort sendet es nie.
  if (run.transport === "local" && process.platform === "linux") mute();
  if (!wantsLicence && !keyWork) {
    reportStep("geraet_pruefen", { device: deviceClass(found) });
    if (run.transport === "none") done("fehler", classify(run.message, { allow: NETWORK_FAULTS, fallback: "server_nicht_erreichbar" }));
    else done(deviceFault() ? "fehler" : "ok", deviceFault());
  }
}
/** Der Schritt „Lizenz holen“ ist zu Ende: gut, oder mit der Kennung dessen, woran es lag. */
const licenceDone = (result) =>
  done(result.ok ? "ok" : "fehler", result.ok ? null : result.step === "portal" ? portalFault(result.portal) : result.step === "install" ? "lizenz_abgelehnt" : "sonstiges");

// --- Das Profil und sein Verifikationsstand ----------------------------------
//
// Zwei getrennte Auskünfte, und sie kommen aus zwei getrennten Quellen. Welche
// Hardware das hier ist, sagt das Blatt des Kits unter .ara/knowledge/devices/,
// mit Stand und Quelle. Ob das Profil dazu am Gerät verifiziert oder nur nach
// Herstellerdoku gebaut wurde, sagt allein der Katalog des Produkts im Spiegel.
// Das Kit füllt die zweite Auskunft nie aus der ersten auf.

const platform = platformOf(found.profile, found.memoryGb);
const readVerification = () =>
  platform.id
    ? verificationOf(platform.id)
    : { level: null, reason: platform.reason || t("no catalogue profile", "kein Katalogprofil") };
// `let`, weil eine Installation im selben Lauf den Spiegel erst holt. Bis zum
// 25.09.2026 meldete der Abschlussbericht danach „es gibt keinen Spiegel", der
// zehn Zeilen darüber gerade entstanden war: gelesen wurde einmal, vorher.
let verification = readVerification();

/** Was am Gerät erkannt wurde, jede Angabe mit der Stelle, die sie hergibt. */
function recognitionLines() {
  const source = (where) => (where ? t(` (from ${where})`, ` (aus ${where})`) : "");
  return [
    t(
      `- Reachable: ${
        run.transport === "ssh"
          ? `yes, over SSH, ${label}`
          : run.transport === "local"
            ? `this computer itself, SSH ${label} refused`
            : run.transport === "dry-run"
              ? `not checked, dry run from ${dryRun}`
              : `no, ${label}`
      }`,
      `- Erreichbar: ${
        run.transport === "ssh"
          ? `ja, über SSH, ${label}`
          : run.transport === "local"
            ? `dieser Rechner selbst, SSH ${label} abgelehnt`
            : run.transport === "dry-run"
              ? `nicht geprüft, Trockenlauf aus ${dryRun}`
              : `nein, ${label}`
      }`
    ),
    t(`- Vendor: ${found.vendor || "not recognised"}`, `- Hersteller: ${found.vendor || "nicht erkannt"}`) +
      source(found.vendorSource),
    t(`- Model: ${found.hardware}`, `- Modell: ${found.hardware}`) +
      source(facts.dt_model ? "/proc/device-tree/model" : facts.dmi_model ? "/sys/class/dmi/id/product_name" : ""),
    t(`- Architecture: ${found.arch || "not recognised"}`, `- Architektur: ${found.arch || "nicht erkannt"}`),
    t(`- Running system: ${found.os}`, `- Laufendes System: ${found.os}`) +
      (found.kernel ? t(`, kernel ${found.kernel}`, `, Kern ${found.kernel}`) : "") +
      (found.memoryGb ? t(`, ${found.memoryGb} GB memory`, `, ${found.memoryGb} GB Arbeitsspeicher`) : "") +
      (found.diskFreeGb !== null ? t(`, ${found.diskFreeGb} GB free`, `, ${found.diskFreeGb} GB frei`) : ""),
  ];
}

/**
 * Das Profil, sein Alter, seine Quelle und der Verifikationsstand.
 *
 * Dieser Block steht vor jedem Eingriff und in jedem Bericht. Er darf nie
 * fehlen: eine ausgelassene Zeile über den Verifikationsstand liest sich wie
 * eine Bestätigung, und eine Bestätigung ist sie nicht.
 */
function profileLines() {
  const lines = [];
  if (found.profile) {
    lines.push(
      t(
        `- Kit profile: ${found.profile.id}, ${found.profile.vendor} ${found.profile.family}, ` +
          `sheet ${found.profile.sheet}`,
        `- Kit-Profil: ${found.profile.id}, ${found.profile.vendor} ${found.profile.family}, ` +
          `Blatt ${found.profile.sheet}`
      ),
      t(
        `- As of: ${found.profile.as_of}. Source: ${found.profile.source}`,
        `- Stand: ${found.profile.as_of}. Quelle: ${found.profile.source}`
      )
    );
    lines.push(
      platform.id
        ? t(`- Catalogue profile: ${platform.id}`, `- Katalogprofil: ${platform.id}`)
        : t(
            `- Catalogue profile: none named, ${platform.reason}`,
            `- Katalogprofil: keines genannt, ${platform.reason}`
          ),
      `- ${verificationLine(verification)}`
    );
    return lines;
  }
  // Ohne Blatt gibt es auch nichts zu verifizieren. Hier eine Stufe zu melden
  // hieße, über ein Gerät zu sprechen, über das im Kit nichts geschrieben steht.
  lines.push(
    t(
      "- Kit profile: none. No sheet under .ara/knowledge/devices/ fits this hardware.",
      "- Kit-Profil: keines. Kein Blatt unter .ara/knowledge/devices/ passt zu dieser Hardware."
    ),
    t(
      "- Catalogue profile and verification level: nothing to read. Without a sheet the kit names no " +
        "catalogue profile, and without a catalogue profile there is no level it could look up.",
      "- Katalogprofil und Verifikationsstand: nichts zu lesen. Ohne Blatt nennt das Kit kein " +
        "Katalogprofil, und ohne Katalogprofil gibt es keine Stufe, die es nachschlagen könnte."
    )
  );
  return lines;
}

// --- Die Kit-Schlüssel am Gerät ----------------------------------------------

/**
 * Welche Schlüssel am Gerät liegen, und welcher davon dieser hier ist.
 *
 * Ein Gerät sammelt sie. Jeder Lauf mit `--deploy-key` legt einen an, jeder
 * Fremdtest bringt einen mit, und am 29.08.2026 lagen acht davon auf einem Orin,
 * drei davon mit demselben Namen. Wer dann aufräumen will, muss wissen, welcher
 * seiner ist, und diese Frage beantwortet nur die Ablage: der Präfix, den das
 * Gerät nennt, ist der Anfang des Schlüssels, der hier hinterlegt ist.
 *
 * **Die Liste kommt vom Gerät und wird nicht umgeschrieben.** Was in ihr steht,
 * gehört dem Produkt. Das Kit setzt eine Marke an die eigene Zeile und sonst
 * nichts hinzu.
 */
function keyList() {
  // Ohne Verbindung gibt es nichts zu lesen. Der Zweig ist wichtig: `runRemote`
  // faellt ohne SSH auf die lokale Shell zurueck, und ein `find` nach dem Skript
  // liefe dann auf diesem Rechner statt auf dem Geraet.
  if (run.transport === "none") {
    fail(
      t(
        `No connection to ${label}, so nothing can be read about the keys on ${place}.`,
        `Keine Verbindung zu ${label}, also ist über die Schlüssel auf ${place} nichts zu lesen.`
      )
    );
  }
  const stored = existing.api_key_ref ? getSecret(existing.api_key_ref) : null;
  const found = listKeys(sshArgs, run.transport, stored);
  return { stored, ...found };
}

/** Die Liste, gezeigt. Ohne Eingriff. */
function showKeys() {
  const list = keyList();
  if (!list.ok) fail(scrub(list.message));
  if (arg.json) {
    console.log(
      JSON.stringify(
        {
          device: place,
          key_ref: existing.api_key_ref || null,
          mine: list.mine?.prefix || null,
          keys: list.keys.map(({ prefix, mine, line }) => ({ prefix, mine, line })),
        },
        null,
        2
      )
    );
    process.exit(0);
  }
  const deviceCall = `node .ara/tools/device.mjs${customer ? ` --customer ${customer}` : ""} --name ${name}`;
  console.log(
    [
      t(`# Kit keys on ${place}`, `# Kit-Schlüssel auf ${place}`),
      "",
      list.keys.length
        ? t(
            `${list.keys.length} of them, as the device lists them:`,
            `${list.keys.length} Stück, so wie das Gerät sie auflistet:`
          )
        : t("The device lists none.", "Das Gerät führt keinen."),
      "",
      ...list.keys.map((entry) => `  ${entry.line}${entry.mine ? t("   <- this kit", "   <- dieses Kit") : ""}`),
      "",
      list.mine
        ? t(
            `This kit's key is ${list.mine.prefix}, stored under ${existing.api_key_ref}.\n` +
              `Revoke it: ${deviceCall} --revoke-key`,
            `Der Schlüssel dieses Kits ist ${list.mine.prefix}, hinterlegt unter ${existing.api_key_ref}.\n` +
              `Widerrufen: ${deviceCall} --revoke-key`
          )
        : existing.api_key_ref
          ? t(
              `None of them is this kit's. The file names the entry ${existing.api_key_ref}; either ` +
                `nothing lies under it, or it belongs to another device.\n` +
                `A new key for this one: ${deviceCall} --deploy-key`,
              `Keiner davon gehört diesem Kit. Die Akte nennt den Eintrag ${existing.api_key_ref}; entweder ` +
                `liegt darunter nichts, oder er gehört zu einem anderen Gerät.\n` +
                `Ein neuer für dieses: ${deviceCall} --deploy-key`
            )
          : t(
              `No key is stored for ${place}: ${deviceCall} --deploy-key`,
              `Für ${place} ist kein Schlüssel hinterlegt: ${deviceCall} --deploy-key`
            ),
    ].join("\n")
  );
  process.exit(0);
}

/**
 * Was ein Widerruf in die Akte schreibt.
 *
 * Das Protokoll der Akte ist deutsch, wie jeder andere Eintrag darin auch. Es
 * steht hier und nicht unten im Ablauf, damit es beim Lesen ein Absatz bleibt
 * und nicht zwischen zwei Handgriffen steht.
 */
function revokeNote({ prefix, script, ref, forgotten, elsewhere }) {
  const wo = run.transport === "ssh" ? `SSH ${label}` : `lokal, SSH ${label} abgelehnt`;
  return (
    `\n### ${now()} · ${wo}\n` +
    `Kit-Schlüssel ${prefix} am Gerät widerrufen (${script}). ` +
    `Eintrag ${ref} ${forgotten ? `aus der Ablage ${forgotten} genommen` : "lag in der gewählten Ablage nicht"}, ` +
    "api_key_ref in der Akte geleert. Ein neuer entsteht mit --deploy-key." +
    (elsewhere ? ` Derselbe Name liegt in der Ablage ${elsewhere}; der gehört einem anderen Klon und bleibt liegen.` : "") +
    "\n"
  );
}

/**
 * Den eigenen Schlüssel widerrufen. Nur den eigenen.
 *
 * Widerrufen wird, was am Gerät zu dem Wert in der Ablage passt, und nichts
 * sonst. Ein Schlüssel, den ein anderer angelegt hat, gehört diesem Kit nicht,
 * auch wenn er denselben Namen trägt: Namen wiederholen sich, Präfixe nicht.
 *
 * Danach ist der Wert in der Ablage kein Geheimnis mehr, sondern ein toter
 * Zugang, der beim nächsten Aufruf eine 401 ergäbe. Er wird deshalb vergessen,
 * und die Akte trägt keinen Verweis mehr auf ihn. Der Weg zurück ist kein
 * Widerruf des Widerrufs, sondern ein neuer Schlüssel.
 */
function revokeOwnKey() {
  const deviceCall = `node .ara/tools/device.mjs${customer ? ` --customer ${customer}` : ""} --name ${name}`;
  if (!existing.api_key_ref) {
    fail(
      t(
        `The file for ${place} names no kit key, so there is nothing to revoke.\n` +
          `What lies on the device: ${deviceCall} --keys`,
        `Die Akte von ${place} nennt keinen Kit-Schlüssel, also gibt es nichts zu widerrufen.\n` +
          `Was am Gerät liegt: ${deviceCall} --keys`
      )
    );
  }
  const list = keyList();
  if (!list.ok) fail(scrub(list.message));
  if (!list.stored) {
    fail(
      t(
        `Under ${existing.api_key_ref} nothing is stored, so the kit cannot tell which of the ` +
          `${list.keys.length} keys on the device is its own. It revokes none of them.\n` +
          `Whoever knows it revokes it on the device itself, with the prefix from: ${deviceCall} --keys`,
        `Unter ${existing.api_key_ref} liegt nichts, also kann das Kit nicht sagen, welcher der ` +
          `${list.keys.length} Schlüssel am Gerät seiner ist. Es widerruft keinen.\n` +
          `Wer ihn kennt, widerruft ihn am Gerät selbst, mit dem Präfix aus: ${deviceCall} --keys`
      )
    );
  }
  if (!list.mine) {
    fail(
      t(
        `The device lists no key that fits the entry ${existing.api_key_ref}. It was already revoked ` +
          "and removed, or it belongs to another device. Nothing revoked.\n" +
          `What lies there: ${deviceCall} --keys`,
        `Das Gerät führt keinen Schlüssel, der zum Eintrag ${existing.api_key_ref} passt. Er wurde ` +
          "schon widerrufen und entfernt, oder er gehört zu einem anderen Gerät. Widerrufen wurde nichts.\n" +
          `Was dort liegt: ${deviceCall} --keys`
      )
    );
  }

  const done = revokeKey(sshArgs, run.transport, list.mine.prefix);
  if (!done.ok) fail(scrub(done.message));

  const forgotten = forgetSecret(existing.api_key_ref);
  // Was in der ANDEREN Ablage liegt, gehört einem anderen Klon auf diesem
  // Rechner. Es wird genannt und nicht angefasst.
  const elsewhere = otherStore(existing.api_key_ref);
  writeFrontmatter(file, { api_key_ref: "", checked: now() });
  appendFileSync(
    file,
    revokeNote({ prefix: list.mine.prefix, script: done.script, ref: existing.api_key_ref, forgotten, elsewhere })
  );

  console.log(
    [
      t(`# Kit key revoked on ${place}`, `# Kit-Schlüssel auf ${place} widerrufen`),
      "",
      t(
        `- Revoked: ${list.mine.prefix}, the key this kit was using. The device says:`,
        `- Widerrufen: ${list.mine.prefix}, der Schlüssel, mit dem dieses Kit gearbeitet hat. Das Gerät sagt:`
      ),
      ...(done.output ? done.output.split("\n").map((line) => `    ${line}`) : []),
      t(
        `- The entry ${existing.api_key_ref} is out of the store${forgotten ? ` (${forgotten})` : ""}, ` +
          "api_key_ref in the file is empty.",
        `- Der Eintrag ${existing.api_key_ref} ist aus der Ablage heraus${forgotten ? ` (${forgotten})` : ""}, ` +
          "api_key_ref in der Akte ist leer."
      ),
      ...(elsewhere
        ? [
            t(
              `- The same name lies in the other store (${elsewhere}). It belongs to another clone on this ` +
                "computer and stayed where it was.",
              `- Derselbe Name liegt in der anderen Ablage (${elsewhere}). Der gehört einem anderen Klon auf ` +
                "diesem Rechner und ist liegen geblieben."
            ),
          ]
        : []),
      t(
        "- Every other key on the device stayed as it was.",
        "- Jeder andere Schlüssel am Gerät ist geblieben, wie er war."
      ),
      "",
      t(
        `From now on the kit rolls nothing onto this device. A new key: ${deviceCall} --deploy-key`,
        `Ab jetzt rollt das Kit nichts mehr auf dieses Gerät. Ein neuer Schlüssel: ${deviceCall} --deploy-key`
      ),
    ].join("\n")
  );
  process.exit(0);
}

if (arg.keys) showKeys();
if (arg["revoke-key"]) revokeOwnKey();

// --- Die Lizenz ---------------------------------------------------------------

const unlockCall = `node .ara/tools/device.mjs --name ${name}${customer ? ` --customer ${customer}` : ""} --license`;

/**
 * Welcher Installationscode es ist. Mit --pipe der eingefügte, vom Eingangszettel oder über die
 * Standardeingabe und nie als Argument; sonst der hinterlegte. Liegt keiner, bleibt das Gerät
 * auf community, und das ist kein Fehler.
 */
async function licenceCode() {
  if (arg.pipe) {
    const token = cleanToken(await incomingCode());
    const shape = tokenShape(token);
    if (!shape.ok) {
      fail(
        t(
          `That is not an installation code: ${shape.reason}. Next: copy it completely from the mail and paste it once more. `,
          `Das ist kein Installationscode: ${shape.reason}. Als Nächstes: kopier ihn vollständig aus der Mail und füg ihn noch einmal ein. `
        ) + handInLine(`${unlockCall} --pipe`)
      );
    }
    return { token, source: "pipe" };
  }
  const stored = getSecret("ARASUL_TOKEN");
  return stored ? { token: cleanToken(stored), source: "ARASUL_TOKEN" } : { token: null, source: null };
}

/**
 * Freischalten, am Gerät über lizenz-geraet.sh und beim Portal. `settle` wartet
 * nach einer frischen Installation, bis das Backend antwortet: der Installer
 * ist fertig, bevor jeder Container steht.
 */
async function unlockDevice(code, { settle = 0 } = {}) {
  const located = findLicenceScript(sshArgs, run.transport);
  if (!located.ok) {
    return { ok: false, outcome: "failed", step: "script", message: located.message, usage: null, source: code.source, script: null };
  }
  const runner = licenceRunner(sshArgs, run.transport, located.script);
  const until = Date.now() + settle * 1000;
  while (settle && !deviceAnswer(runner("fingerabdruck"))?.fingerabdruck && Date.now() < until) {
    await new Promise((weiter) => setTimeout(weiter, 10_000));
  }
  const result = await unlock({ run: runner, token: code.token, again: unlockCall, kindOf: (until) => codeKind(code.token, until) });
  noteFreeEnd(code.token, result.until);
  return { ...result, source: code.source, script: located.script };
}

/** Was die Freischaltung in die Akte schreibt. Deutsch wie jeder Eintrag dort, ohne Code und Lizenz. */
function licenceNote(result) {
  const pair = (p) => (p ? `${p.belegt ?? "?"} von ${p.grenze === -1 ? "unbegrenzt" : p.grenze ?? "?"}` : "nicht gelesen");
  const code = result.source === "pipe" ? "eingefügt" : result.source ? `aus der Ablage ${result.source}` : "keiner";
  return (
    `Lizenz: ${result.ok ? `Stufe ${result.outcome}` : `nicht freigeschaltet (${result.step})`}` +
    `${result.reason === "not_paid" ? ", zum Code liegt keine Zahlung vor" : result.reason === "no_code" ? ", kein Code übergeben" : ""}. ` +
    `Code ${code}, über ${result.script || "kein lizenz-geraet.sh"}. ` +
    (result.usage ? `Konten ${pair(result.usage.accounts)}, Apps ${pair(result.usage.apps)}. ` : "") +
    (result.ok ? "" : `${result.message} `) +
    "Weder Code noch Lizenz stehen hier."
  );
}

/**
 * --license an einem Gerät, auf dem Arasul schon läuft. Ein Eingriff der Stufe 2:
 * ein gekaufter Code wird dabei an dieses Gerät gebunden.
 */
async function unlockOnly() {
  if (fresh) {
    fail(t(`There is no file for ${place} yet. First: node .ara/tools/device.mjs --host <address> --name ${name}`,
      `Für ${place} gibt es noch keine Akte. Erst: node .ara/tools/device.mjs --host <adresse> --name ${name}`));
  }
  if (run.transport === "none") {
    fail(t(`No connection to ${label}, so nothing gets unlocked on ${place}.`, `Keine Verbindung zu ${label}, also wird auf ${place} nichts freigeschaltet.`));
  }
  if (!arasulRunning(svc.arasul.state)) {
    fail(
      t(
        `Arasul does not run on ${place} (${svc.arasul.text}). The licence goes into the running platform. First: ${unlockCall.replace(" --license", " --install arasul")}`,
        `Auf ${place} läuft Arasul nicht (${svc.arasul.text}). Die Lizenz geht in die laufende Plattform. Erst: ${unlockCall.replace(" --license", " --install arasul")}`
      )
    );
  }
  reportStep("lizenz_holen", { device: deviceClass(found) });
  const code = await licenceCode();
  const result = await unlockDevice(code);
  licenceDone(result);
  writeFrontmatter(file, { ...(result.ok ? { license: result.outcome } : {}), checked: now() });
  appendFileSync(file, `\n### ${now()} · SSH ${label}\n${licenceNote(result)}\n`);
  if (arg.json) {
    console.log(JSON.stringify({ device: place, licence: licenceJson(result) }, null, 2));
    process.exit(result.ok ? 0 : 1);
  }
  console.log([t(`# Licence on ${place}`, `# Lizenz auf ${place}`), "", ...unlockLines(result, { place, again: unlockCall })].join("\n"));
  process.exit(result.ok ? 0 : 1);
}

/** Das Ergebnis für --json: Stufe, Grund, Grenzen, Antwort des Portals. Nie Code oder Lizenz. */
function licenceJson(result) {
  return {
    ok: result.ok,
    tier: result.ok ? result.outcome : null,
    reason: result.reason || null,
    step: result.step || null,
    customer: result.customer || null,
    usage: result.usage || null,
    portal: result.portal || null,
    code_source: result.source || null,
    message: result.message || null,
  };
}

if (wantsLicence) await unlockOnly();

/**
 * sudo mit Passwort hält den Lauf an, bevor etwas geschieht: ohne Terminal scheiterte er mittendrin,
 * an einer Zeile des fremden Skripts. Am Terminal eines Menschen geht es weiter, dort fragt sudo ihn.
 */
function needSudo(what) {
  if (run.transport === "none" || site.root || svc.sudo || process.stdin.isTTY) return;
  fault("rechte_fehlen");
  const again = `node .ara/tools/device.mjs --name ${name}${customer ? ` --customer ${customer}` : ""} --install ${what}`;
  fail(sudoLines({ user, host, port, key, local: run.transport === "local", again }).join("\n"));
}

// --- Optional: Docker und Ollama aufsetzen -----------------------------------

const wanted = str(arg.install)
  ? String(arg.install).split(",").map((s) => s.trim()).filter(Boolean)
  : [];
for (const what of wanted) {
  if (!INSTALLABLE.includes(what)) {
    fail(
      t(
        `--install only knows ${INSTALLABLE.join(", ")}, not "${what}".`,
        `--install kennt nur ${INSTALLABLE.join(", ")}, nicht "${what}".`
      )
    );
  }
}
const wantsArasul = wanted.includes("arasul");
const wantsNetwork = wanted.includes(NETWORK);
const install = wanted.filter((what) => what !== "arasul" && what !== NETWORK);
const installed = [];

// Vor dem Eingriff, nicht danach. Wer auf einem Gerät etwas verändert, soll
// vorher gelesen haben, worauf sich das Kit dabei stützt und wie belastbar das
// ist. Im reinen Lesebetrieb steht derselbe Block unten im Bericht.
if (wanted.length || arg["deploy-key"]) {
  console.log(
    [
      t("## Device profile, before the start", "## Geräteprofil, vor dem Start"),
      "",
      ...profileLines(),
      "",
    ].join("\n")
  );
}
if (install.length) {
  if (run.transport === "none") fail(t("Without a connection nothing gets set up.", "Ohne Verbindung wird nichts aufgesetzt."));
  if (!/linux/i.test(facts.uname || "")) {
    fail(
      t(
        "The tool sets up Docker and Ollama on Linux only. On this system that stays manual work.",
        "Docker und Ollama setzt das Werkzeug nur auf Linux auf. Auf diesem System bleibt das Handarbeit."
      )
    );
  }
  // Die Installationswege der Hersteller. Beide brauchen Root, also sudo mit
  // Passwort am Terminal, darum läuft das mit durchgereichter Ein- und Ausgabe.
  const steps = {
    docker: "curl -fsSL https://get.docker.com | sudo sh && sudo usermod -aG docker \"$(id -un)\"",
    ollama: "curl -fsSL https://ollama.com/install.sh | sh",
  };
  // Ein frisch gemieteter Server kennt oft nur root und kein sudo.
  if (site.root) steps.docker = DOCKER_AS_ROOT;
  // Docker ist da, aber mit einem Compose, das der Installer der geholten Fassung nicht verträgt.
  // Nur dann geht Compose zurück: jede neuere Fassung läuft mit dem, was Docker liefert.
  const compose2 = needsCompose2();
  const composeOnly = compose2 && svc.docker.state !== "missing" && composeTooNew(facts.compose) && svc.arasul.state !== "running";
  if (composeOnly || install.some((what) => svc[what]?.state === "missing")) needSudo(install.join(","));
  if (compose2) steps.docker = composeOnly ? COMPOSE_2 : `${steps.docker} && { ${COMPOSE_2}; }`;
  for (const what of install) {
    // Was da ist, wird nicht noch einmal aufgesetzt, und der Satz sagt, was
    // gefunden wurde: auf einem Gerät mit Arasul fährt das Modell im Container,
    // und ein zweites Ollama daneben wäre ein zweites Modell im Speicher.
    if (svc[what] && svc[what].state !== "missing" && !(what === "docker" && composeOnly)) {
      console.log(`${what}: ${svc[what].text}. ` + t("Nothing to do.", "Nichts zu tun."));
      continue;
    }
    console.log(t(`\nsetting up ${what} on ${label} ...`, `\n${what} aufsetzen auf ${label} ...`));
    const step = run.transport === "ssh"
      ? spawnSync("ssh", ["-t", ...sshArgs, steps[what]], { stdio: "inherit" })
      : spawnSync("sh", ["-c", steps[what]], { stdio: "inherit" });
    installed.push({ what, ok: step.status === 0 });
    if (step.status !== 0) {
      console.log(
        t(
          `${what}: installation ended with return code ${step.status}.`,
          `${what}: Installation mit Rückgabecode ${step.status} beendet.`
        )
      );
    }
  }
  // Danach noch einmal hinsehen, damit die Akte den Zustand trägt, nicht die Absicht.
  look();
  // Der Spiegel ist in diesem Lauf entstanden, also wird der Katalog jetzt
  // gelesen, nicht mit dem Stand von vor der Installation berichtet.
  verification = readVerification();
}

// --- Das private Netz --------------------------------------------------------

/**
 * Vor der Installation, auf einem Server im Internet. Das Kit richtet das Programm ein und nennt den
 * Link; Konto und Anmeldung macht der Mensch. Derselbe Aufruf noch einmal sieht, ob es geklappt hat.
 */
if (wantsNetwork) {
  if (run.transport === "none") fail(t("Without a connection nothing gets set up.", "Ohne Verbindung wird nichts aufgesetzt."));
  if (!/linux/i.test(facts.uname || "")) fail(t("The kit sets up the private network on Linux only.", "Das private Netz richtet das Kit nur auf Linux ein."));
  const again = `node .ara/tools/device.mjs --name ${name}${customer ? ` --customer ${customer}` : ""} --install ${NETWORK}`;
  if (!site.rented) {
    drop();
    fail(
      t(
        `${place} does not stand on the internet, as far as the check sees. In the company network Arasul needs no private network, nothing was changed. For access from outside: .ara/knowledge/remote-access.md`,
        `${place} steht nicht im Internet, soweit die Prüfung sieht. Im Firmennetz braucht Arasul kein privates Netz, verändert wurde nichts. Für den Zugriff von außen: .ara/knowledge/remote-access.de.md`
      )
    );
  }
  if (site.network) {
    console.log(t(`The private network is there already: ${site.network.address} (${site.network.card}). Nothing to do.`, `Das private Netz ist schon da: ${site.network.address} (${site.network.card}). Nichts zu tun.`));
  } else {
    console.log(t(`\nsetting up the private network on ${label} ...`, `\nprivates Netz einrichten auf ${label} ...`));
    const step = run.transport === "ssh"
      ? spawnSync("ssh", [...sshArgs, "sh -s"], { input: JOIN_NETWORK, encoding: "utf8" })
      : spawnSync("sh", ["-s"], { input: JOIN_NETWORK, encoding: "utf8" });
    network = joinResult(step.stdout);
    if (network.state === "failed" && !network.said) network.said = String(step.stderr || "").trim().split("\n").pop() || null;
    if (network.state === "connected") installed.push({ what: NETWORK, ok: true });
    console.log(joinLines(network, { again, place: site }).join("\n"));
    look();
  }
  if (site.network && !(await reaches(site.network.address, port))) console.log(notInNetwork(site.network.address));
}

// --- Arasul installieren -----------------------------------------------------

/**
 * Der Name, unter dem das Gerät im Netz des Kunden auftritt.
 *
 * Standard ist der Name der Akte: er ist schon geprüft (klein, Ziffern,
 * Bindestriche) und er ist der Name, unter dem der Partner ohnehin über das
 * Gerät spricht. Wer einen anderen will, sagt ihn mit --net-name.
 */
function netName() {
  const wanted = str(arg["net-name"]) || name;
  if (!/^[a-z0-9][a-z0-9-]*$/.test(wanted)) {
    fail(
      t(
        `The network name "${wanted}" does not fit: lower case, digits and hyphens, nothing else.`,
        `Der Netzname "${wanted}" passt nicht: klein, Ziffern und Bindestriche, sonst nichts.`
      )
    );
  }
  return wanted;
}

/**
 * Das Startpasswort für die erste Anmeldung am Gerät.
 *
 * Es geht als `--passwort` in den Installer, denn nur dort entsteht es. Damit
 * es nicht im Gespräch, im Protokoll oder in der Geräteakte landet, wird es
 * gewürfelt und sofort in die Geheimnis-Ablage gelegt; die Akte trägt nur den
 * Namen des Eintrags. Wer ein eigenes setzen will, legt es vorher selbst ab:
 *
 *   printf '%s' "<passwort>" | node .ara/tools/secrets.mjs --set <eintrag>
 *
 * Am Gerät steht es danach zusätzlich in der Erstausgabe, die der Installer
 * schreibt. Das ist die Fassung, die dem Administrator des Geräts gehört.
 *
 * Ein abgelegtes, das der Installer abwiese, wird ersetzt, aber nur, wenn am Gerät sicher noch kein
 * Konto entstanden ist (`account`, siehe `unfitStartPassword`). Sonst bleibt es: Arasul selbst
 * erlaubt später auch ein Passwort ohne Großbuchstaben, und dann ist es das gültige.
 */
function startPassword(ref, account = null) {
  const existing = getSecret(ref);
  const replace = Boolean(existing) && !startPasswordFits(existing) && account?.state === "none";
  if (existing && !replace) return { password: existing, origin: t("from the store", "aus der Ablage") };
  const password = rollStartPassword();
  setSecret(ref, password);
  return { password, origin: replace ? t("rolled anew in place of the old one", "statt des alten neu gewürfelt") : t("freshly rolled", "neu gewürfelt") };
}

/**
 * Liegt ein Startpasswort in der Ablage, das der Installer abwiese, entscheidet das Gerät, was damit
 * geschieht. Passt es oder gibt es keines, wird niemand gefragt, und es kommt `null`.
 */
function unfitStartPassword(ref, call) {
  const stored = getSecret(ref);
  if (!stored || startPasswordFits(stored)) return null;
  const account = accountOnDevice(sshArgs, run.transport);
  const rule = t("at least 8 characters with an upper case letter, a lower case letter and a digit", "mindestens 8 Zeichen mit Großbuchstabe, Kleinbuchstabe und Ziffer");
  if (account.state === "unknown") {
    fault("sonstiges");
    fail(
      t(
        `The start password under ${ref} does not fit the installer's rule: ${rule}. The kit replaces it only when no account exists on ${place} yet, and that could not be read because Docker does not answer there. Nothing was changed.\n` +
          `Next: check on the server whether Docker runs (docker volume ls), then the same command again: ${call} --install arasul`,
        `Das Startpasswort unter ${ref} passt nicht zur Regel des Installers: ${rule}. Das Kit ersetzt es nur, wenn auf ${place} noch kein Konto entstanden ist, und das ließ sich nicht lesen, weil Docker dort nicht antwortet. Geändert wurde nichts.\n` +
          `Als Nächstes: am Server nachsehen, ob Docker läuft (docker volume ls), dann derselbe Befehl noch einmal: ${call} --install arasul`
      )
    );
  }
  console.log(
    account.state === "none"
      ? t(
          `The start password under ${ref} does not fit the installer's rule: ${rule}. No account exists on ${place} yet, so the kit replaces it with a new one. The old one was never in use.`,
          `Das Startpasswort unter ${ref} passt nicht zur Regel des Installers: ${rule}. Auf ${place} ist noch kein Konto entstanden, darum ersetzt das Kit es durch ein neues. Das alte war nie in Gebrauch.`
        )
      : t(
          `The password under ${ref} does not fit the installer's rule for a new setup: ${rule}. It stays as it is, because an account may already exist on ${place}: ${account.found.join(", ")}. If the installer stops at "Administrator-Konto", this is the reason.`,
          `Das Passwort unter ${ref} passt nicht zur Regel des Installers für eine neue Einrichtung: ${rule}. Es bleibt, wie es ist, denn auf ${place} kann schon ein Konto bestehen: ${account.found.join(", ")}. Hält der Installer bei „Administrator-Konto“ an, liegt es daran.`
        )
  );
  return account;
}

/**
 * Der zweite Weg zu einem Gerät mit Arasul: die Plattform ist noch nicht drauf.
 *
 * Sechs Halte, bevor irgendetwas passiert: eine Verbindung, ein unterstütztes
 * Gerät, keine laufende Plattform, Docker, eine Anmeldung per Schlüssel, ein
 * Installationscode. Fehlt eines davon, hört das Werkzeug auf und sagt warum, statt eine
 * halbe Installation zu hinterlassen. Reste ohne laufende Plattform sind ein
 * siebter Halt, aber einer mit Weg: --despite-traces geht darüber hinweg.
 */
async function installArasul() {
  reportStep("installieren", { device: deviceClass(found) });
  if (run.transport === "none") fault("server_nicht_erreichbar");
  if (run.transport === "none") fail(t("Without a connection nothing gets installed.", "Ohne Verbindung wird nichts installiert."));
  // Der Netzname wird vor dem Download geprüft. Ein Tippfehler soll nicht erst
  // auffallen, wenn das Artefakt schon am Gerät liegt.
  const net = netName();
  if (!INSTALLABLE_VERDICTS.includes(found.verdict)) {
    fault(deviceFault());
    fail(
      t(
        `Arasul does not run on this device: ${found.reason}. Verdict: ${found.verdictText}.\n` +
          "It is noted down in the file, nothing gets installed. Which server instead: node .ara/tools/device.mjs --where",
        `Auf diesem Gerät läuft Arasul nicht: ${found.reason}. Urteil: ${found.verdictText}.\n` +
          "Vorgemerkt ist es in der Akte, installiert wird nichts. Welcher Server stattdessen: node .ara/tools/device.mjs --where"
      )
    );
  }
  const where = `node .ara/tools/device.mjs --name ${name}${customer ? ` --customer ${customer}` : ""}`;
  if (svc.arasul.state === "running") {
    drop();
    fail(
      t(
        `Arasul already runs on ${place}: ${svc.arasul.text}.\n` +
          "A second installation on top would not be a setup but an update, and that is a different path.\n" +
          `If only the kit key is missing: ${where} --deploy-key`,
        `Auf ${place} läuft Arasul schon: ${svc.arasul.text}.\n` +
          "Eine zweite Installation darüber wäre kein Aufsetzen, sondern ein Update, und das ist ein anderer Weg.\n" +
          `Wenn nur der Kit-Schlüssel fehlt: ${where} --deploy-key`
      )
    );
  }
  if (svc.arasul.state === "traces" && !arg["despite-traces"]) {
    fail(
      t(
        `Traces lie on ${place}, but nothing runs: ${svc.arasul.text}.\n` +
          "That is the state after an aborted attempt or after a factory reset where something\n" +
          "stayed behind. An installation over it is possible, but it can meet what is already there.\n" +
          `If that is wanted: ${where} --install arasul --despite-traces`,
        `Auf ${place} liegen Reste, aber es läuft nichts: ${svc.arasul.text}.\n` +
          "Das ist der Zustand nach einem abgebrochenen Versuch oder nach einem Werksreset, bei dem etwas\n" +
          "stehen geblieben ist. Eine Installation darüber ist möglich, sie kann aber auf Vorhandenes treffen.\n" +
          `Wenn das gewollt ist: ${where} --install arasul --despite-traces`
      )
    );
  }
  if (named && !site.network) {
    drop();
    fail(
      t(
        `${named} belongs to no network card of ${place}. The addresses there: ${(facts.net || []).join(", ") || "none read"}.`,
        `${named} gehört zu keiner Netzwerkkarte von ${place}. Die Adressen dort: ${(facts.net || []).join(", ") || "keine gelesen"}.`
      )
    );
  }
  const untried = UNTRIED_VERDICTS.includes(found.verdict);
  // Hier und beim fehlenden Code hält eine Frage an, kein Fehler.
  if (untried && !arg.untried) drop();
  if (untried && !arg.untried) fail(adaptationLines(found, { call: where }).join("\n"));
  const choice = chooseLocalAi(found, { on: Boolean(arg["local-ai"]), off: Boolean(arg["no-local-ai"]) });
  if (choice.error) fail(choice.error);
  if (svc.docker.state === "missing") {
    fault("programm_fehlt");
    fail(
      t(
        `No Arasul without Docker, the platform runs in containers.\nFirst: ${where} --install docker`,
        `Ohne Docker kein Arasul, die Plattform läuft in Containern.\nErst: ${where} --install docker`
      )
    );
  }
  // Ein Server im Internet bekommt sein privates Netz vor der Installation: nur dann steht am Ende
  // eine Adresse da, unter der sich jemand anmelden kann, und die Firewall lässt das Netz herein.
  if (site.rented && !site.network) {
    drop();
    fail(`${whyNetwork(site)}\n` + t(`It is still missing. First: ${where} --install ${NETWORK}`, `Es fehlt noch. Erst: ${where} --install ${NETWORK}`));
  }
  // Der Installer härtet SSH, danach geht nur noch der Schlüssel. Wer bisher
  // per Passwort kam, stünde nach der Installation vor der Tür. Lokal läuft
  // das Kit am Gerät selbst, dort sperrt die Härtung niemanden aus, und mit
  // --keep-ssh bleibt die Anmeldung, wie sie ist.
  // Als root gilt das immer: der neue Benutzer erbt die Schlüssel von root und hat kein Passwort.
  if (run.transport === "ssh" && (!keepSsh || site.root) && !keyLogin(sshArgs).ok) {
    fault("anmeldung_abgelehnt");
    fail(
      t(
        `The installation hardens SSH to key-only login, and ${label} does not let the kit in with a key, so it stops here: set up a key first (.ara/knowledge/remote-access.md) and call the same command again, or leave the hardening out with --keep-ssh.`,
        `Die Installation härtet SSH auf Anmeldung nur mit Schlüssel, und ${label} lässt das Kit nicht mit Schlüssel herein, darum hält es hier an: erst einen Schlüssel einrichten (.ara/knowledge/remote-access.de.md), dann denselben Befehl noch einmal, oder die Härtung mit --keep-ssh auslassen.`
      )
    );
  }
  // Mit --keep-ssh bleibt die Härtung aus, und nur sie braucht beim Installer root.
  if (!keepSsh) needSudo("arasul");
  if (!hasSecret("ARASUL_TOKEN")) drop();
  if (!hasSecret("ARASUL_TOKEN")) fail(codeQuestion());
  // Vor dem Herunterladen: kann das Gerät nicht antworten, hält es hier an und nicht erst danach.
  const account = unfitStartPassword(startRef, where);

  if (found.verdict !== "supported") {
    console.log(
      t(
        `Said openly: ${VERDICTS[found.verdict]}. ${found.reason}. If it does not work out, the kit writes a report.`,
        `Offen gesagt: ${VERDICTS[found.verdict]}. ${found.reason}. Klappt es nicht, schreibt das Kit einen Bericht.`
      )
    );
  }
  console.log(
    t(
      "Fetching the installer, with the stored installation code. The mirror comes into being right now.",
      "Installer holen, mit dem hinterlegten Installationscode. Der Spiegel entsteht genau jetzt."
    )
  );
  reportStep("herunterladen", { device: deviceClass(found) });
  const fetched = fetchMirror();
  if (!fetched.ok) {
    // mirror.mjs antwortet in Sätzen: welcher es ist, sagt der Vergleich, nicht der Wortlaut.
    const refused = ["token_fehlt", "token_ungueltig", "wartung_beendet", "artefakt_fehlt", "quelle_weg", "dienst_aus"].find((id) => fetched.message.includes(codeAdvice(id, null, codeKind(storedCode()))));
    fault(refused ? portalFault({ error: refused }) : classify(fetched.message, { allow: ["pruefsumme_falsch", "platte_zu_klein", "programm_fehlt", "netz_unterbrochen"], fallback: "portal_nicht_erreichbar" }));
    fail(t(`The installer could not be fetched.\n${fetched.message}`, `Der Installer ließ sich nicht holen.\n${fetched.message}`));
  }
  console.log(fetched.message);

  const entry = installerEntry();
  if (!entry.ok) {
    fault("kein_installer");
    fail(
      t(
        `The fetched artifact names no way to install itself: ${entry.reason}\n` +
          "The kit does not guess here. Look in .ara/mirror/ at what came along, and report it to the product team.",
        `Das geholte Artefakt nennt keinen Weg, sich zu installieren: ${entry.reason}\n` +
          "Das Kit rät hier nicht. Sieh in .ara/mirror/ nach, was mitgeliefert wurde, und melde es ans Produktteam."
      )
    );
  }

  const ai = localAiOption(entry, choice.localAi);
  if (!ai.ok) fault("schalter_unbekannt");
  if (!ai.ok) fail(ai.reason);
  const trap = composeTrap(facts.compose, `node .ara/tools/device.mjs --name ${name}${customer ? ` --customer ${customer}` : ""}`);
  if (trap) fail(trap);
  const access = accessOptions(entry, site, { named });
  if (!access.ok) fault("schalter_unbekannt");
  if (!access.ok) fail(access.reason);

  const state = fetched.state || {};
  about({ arasul: state.version });
  const target = installTarget(state.version);
  console.log(t(`Pushing the artifact to ${label}, to ${target} ...`, `Artefakt an ${label} schieben, nach ${target} ...`));
  const shipped = await abortable(ship(sshArgs, run.transport, target));
  if (!shipped.ok) {
    fault(classify(shipped.message, { allow: NETWORK_FAULTS, fallback: "netz_unterbrochen" }));
    fail(
      t(
        `The artifact did not arrive on the device.\n${shipped.message}`,
        `Das Artefakt kam nicht am Gerät an.\n${shipped.message}`
      )
    );
  }

  done("ok");
  reportStep("installieren", { device: deviceClass(found), arasul: state.version });

  const secret = startPassword(startRef, account);
  const command = installCommand(entry, { password: secret.password, netName: net, keepSsh, option: ai.option, more: access.options });
  // Die Härtung wird angesagt, bevor der Installer läuft, mit dem Port aus dem
  // Artefakt, das gerade geholt wurde. Am Orin lag SSH nach einem Durchlauf
  // sieben Minuten auf dem neuen Port, und vorher hatte niemand davon gehört.
  console.log(`\n${hardeningNotice({ keepSsh, port: hardeningPort(), rented: site.rented })}`);
  if (rootNotice(site)) console.log(`\n${rootNotice(site)}`);
  console.log(
    t(
      `\nThe installer runs on the device: ${command.shown}. That takes a while and wants reading along.\n` +
        `Network name ${net}, start password ${secret.origin} and stored under ${startRef}. ` +
        "Its plain text is not displayed.\n" +
        "The installer's output is read along and masked while doing so: it prints keys and\n" +
        "passwords into its first output, and neither belongs on the screen. The kit key the\n" +
        "installer creates is replaced afterwards by one in the kit's name and revoked.\n",
      `\nInstaller läuft auf dem Gerät: ${command.shown}. Das dauert und will mitgelesen werden.\n` +
        `Netzname ${net}, Startpasswort ${secret.origin} und hinterlegt unter ${startRef}. ` +
        "Sein Klartext wird nicht angezeigt.\n" +
        "Die Ausgabe des Installers wird mitgelesen und dabei maskiert: er druckt Schlüssel und\n" +
        "Passwort in seine Erstausgabe, und beides gehört nicht auf den Bildschirm. Den Kit-Schlüssel,\n" +
        "den der Installer anlegt, ersetzt das Kit danach durch einen auf seinen Namen und widerruft ihn.\n"
    )
  );
  // Mitgelesen statt durchgereicht. Nur so kann das Kit hinterher sagen, was der
  // Installer nicht konnte, und nur so bleibt der Klartext vom Bildschirm weg.
  const step = await abortable(
    runInstaller(sshArgs, run.transport, withSshPort(`cd ${target} && ${command.command}`, facts, { keepSsh }), {
      secrets: [secret.password],
    })
  );
  // Im Internet ohne Firewall bleibt kein Server stehen: angesagt war die Härtung vor dem Lauf.
  const harden = step.status === 0 && site.rented && !keepSsh && !newUserFrom(step.output) ? hardeningLeft(step.output) : null;
  if (harden) {
    console.log(
      t(
        `\nThe installer took this for an update and left out the hardening. This server stands on the internet, so it follows now, as announced: ${harden}\n`,
        `\nDer Installer hielt das für eine Aktualisierung und ließ die Härtung aus. Dieser Server steht im Internet, darum kommt sie jetzt nach, wie angesagt: ${harden}\n`
      )
    );
    const later = await abortable(runInstaller(sshArgs, run.transport, withSshPort(`cd ${target} && ${harden}`, facts), { secrets: [secret.password] }));
    step.sshPort = later.sshPort || step.sshPort;
    step.keys = [...(step.keys || []), ...(later.keys || [])];
    if (later.status !== 0 || hardeningLeft(later.output)) {
      step.troubles.push(
        t(
          `The server is not hardened: no firewall, SSH as before. On the server itself, in ${target}: ${harden}`,
          `Der Server ist nicht gehärtet: keine Firewall, SSH wie vorher. Am Server selbst, in ${target}: ${harden}`
        )
      );
    }
  }
  // Aus der Ausgabe wird höchstens ein Wort der Liste, siehe lib/telemetry.mjs.
  done(step.status === 0 ? "ok" : "fehler", step.status === 0 ? null : classify(step.output, { allow: INSTALLER_FAULTS, fallback: "installer_abgebrochen" }));
  return {
    ok: step.status === 0,
    status: step.status,
    entry: command.shown,
    target,
    netName: net,
    passwordRef: startRef,
    // Mit --keep-ssh meldet der Installer die Härtung als übersprungen. Das war
    // bestellt und ist keine Absage, also steht es nicht unter dem, was er
    // nicht konnte, sondern im Verlauf als Entscheidung.
    troubles: keepSsh ? step.troubles.filter((line) => !/ENABLE_SSH_HARDENING|ENABLE_FIREWALL/.test(line)) : step.troubles,
    sshPort: step.sshPort,
    // Zugang und Adresse, wie der Installer sie am Ende nennt, und der Benutzer, als der er weitermachte.
    access: step.status === 0 ? accessFrom(step.output) : null,
    newUser: newUserFrom(step.output),
    recoveryFile: step.status === 0 ? recoveryFileFrom(step.output) : null,
    keepSsh,
    model: step.model,
    localAi: choice.localAi,
    // Brach er ab, weil schon Daten des Projekts am Gerät liegen, steht hier,
    // welche und welche Wege er selbst nennt. Sonst null.
    existing: step.status === 0 ? null : existingData(step.output),
    // Nur zum Übergeben an settleDeployKey. Nie gezeigt, nie in die Akte.
    keys: step.keys || [],
    version: state.version ?? null,
    source: state.source ?? null,
    fetched: state.fetched ?? null,
  };
}

/**
 * Was nach einem Abbruch über vorhandene Daten zu sagen ist.
 *
 * Nicht --despite-traces: der Schalter geht über die Reste hinweg, die das Kit
 * sieht, und der Installer prüft die Volumes danach selbst und bricht wieder
 * ab. Die Wege nennt der Installer, das Kit gibt sie wörtlich weiter. Beide
 * greifen in Daten ein, einer davon leert das Gerät: das ist eine Frage an den
 * Menschen, keine Entscheidung des Kits.
 */
function existingLines(existing) {
  const onlyModels = existing.volumes.length > 0 && existing.volumes.every((v) => /models?$/i.test(v));
  return [
    t(
      `The installer stopped because data of an earlier installation lies on the device${existing.volumes.length ? `: ${existing.volumes.join(", ")}` : ""}. ` +
        "--despite-traces changes nothing about that, the installer checks these volumes itself and stops again.",
      `Der Installer hat angehalten, weil am Gerät Daten einer früheren Installation liegen${existing.volumes.length ? `: ${existing.volumes.join(", ")}` : ""}. ` +
        "--despite-traces ändert daran nichts, der Installer prüft diese Volumes selbst und hält wieder an."
    ),
    ...(existing.ways.length
      ? [
          t("The installer names these ways itself, word for word:", "Diese Wege nennt der Installer selbst, wörtlich:"),
          ...existing.ways.map((way) => `- ${way.label}: ${way.command}`),
        ]
      : [t("What the installer said:", "Was der Installer gesagt hat:"), ...existing.lines.map((line) => `  ${line}`)]),
    t(
      "Which one fits is a question for the human, through the interview tool: taking over keeps the old data, " +
        "emptying the device deletes it and cannot be undone. Look first at what the volumes hold. " +
        "Procedure: .ara/knowledge/device.md, \"Installing Arasul\".",
      "Welcher passt, ist eine Frage an den Menschen, über das Interview-Werkzeug: Übernehmen behält die alten Daten, " +
        "das Gerät leeren löscht sie und ist nicht umkehrbar. Erst nachsehen, was in den Volumes liegt. " +
        "Verfahren: .ara/knowledge/device.de.md, „Arasul installieren“."
    ),
    ...(onlyModels
      ? [
          t(
            "Every listed volume holds models. If you laid them there from a backup before installing: the order is the other way round, " +
              "install first, then lay the model back, .ara/knowledge/device.md, \"A model from your own backup\".",
            "Jedes genannte Volume trägt Modelle. Wer sie vor der Installation aus einer Sicherung dorthin gelegt hat: die Reihenfolge ist umgekehrt, " +
              "erst installieren, dann das Modell zurücklegen, .ara/knowledge/device.de.md, „Ein Modell aus der eigenen Sicherung“."
          ),
        ]
      : []),
  ];
}

let arasul = null;
if (wantsArasul) {
  arasul = await installArasul();
  if (!arasul.ok && arasul.existing) {
    console.log(`\n${existingLines(arasul.existing).join("\n")}`);
  } else if (!arasul.ok) {
    console.log(
      t(
        `\nThe installer bailed out with return code ${arasul.status}. Nothing gets talked up:\n` +
          "read the last output, fix the cause and call the same command again.",
        `\nDer Installer ist mit Rückgabecode ${arasul.status} ausgestiegen. Nichts wird schöngeredet:\n` +
          "lies die letzte Ausgabe, behebe die Ursache und ruf denselben Befehl noch einmal auf."
      )
    );
  }
  if (!arasul.ok) {
    // Der Bericht liegt beim Gerät, wird bei jedem Versuch neu geschrieben und geht nirgends hin.
    const report = join(dir, "installation-report.md");
    const mask = (text) => {
      let out = scrub(text);
      for (const [value, word] of [[host, "<adresse>"], [facts.hostname, "<rechner>"], [user, "<konto>"]]) {
        if (value && value.length > 2) out = out.split(value).join(word);
      }
      return out;
    };
    const steps = existsSync(report) ? readFileSync(report, "utf8").split(/^## (?:What was tried|Was versucht wurde)\n+/m)[1] : "";
    const fresh = failureReport({ found, install: arasul, localAi: arasul.localAi, date: today(), kit: readFileSync(join(ROOT, ".ara", "VERSION"), "utf8").trim(), mask });
    // Was schon versucht wurde, bleibt stehen: es ist der Teil, den nur der Mensch und Ara kennen.
    ensureDir(dir);
    writeFileSync(report, steps ? fresh.replace(/<!--[^>]*-->\n*$/, steps) : fresh);
    arasul.report = relative(ROOT, report);
    console.log(`\n${giveUpLines(arasul.report, { untried: found.verdict !== "supported" }).join("\n")}`);
  }
  // Die Härtung kann SSH auf einen anderen Port gelegt haben. Der Installer
  // meldet ihn in `ARASUL_SSH_PORT=`, und ab hier geht alles darüber: die
  // zweite Prüfung, der Kit-Schlüssel, die Freischaltung und die Akte. Ohne
  // diesen Schritt klopft das Kit auf den alten Port und verliert den Zugang,
  // ohne dass jemand erfährt, warum.
  // Und der Benutzer kann ein anderer sein: nach `--benutzer-anlegen` gehört alles ihm, und die
  // Härtung lässt root nicht mehr herein. Auch nach einem Abbruch, der Ordner ist schon umgezogen.
  const userBefore = moveUser(sshArgs, arasul.newUser?.user);
  if (userBefore) {
    user = arasul.newUser.user;
    label = `${user}@${host}:${port}`;
    arasul.userMoved = { from: userBefore, to: user };
    console.log(
      t(
        `\nThe installer set up the user ${user}. The kit logs in as ${user} instead of ${userBefore} from now on and writes it into the file.`,
        `\nDer Installer hat den Benutzer ${user} eingerichtet. Das Kit meldet sich ab jetzt als ${user} statt als ${userBefore} an und schreibt ihn in die Akte.`
      )
    );
  }
  let portSilent = false;
  const before = movePort(sshArgs, arasul.sshPort);
  if (before) {
    port = arasul.sshPort;
    label = `${user}@${host}:${port}`;
    arasul.portMoved = { from: before, to: port };
    if (!sshArgs.includes("ControlMaster=auto")) sshArgs.unshift(...shareConnection(port));
    portSilent = !keyLogin(sshArgs).ok;
    // Der Neustart, der dem Installer misslang, ist nachgeholt (withSshPort), also ist es keine Absage mehr.
    if (!portSilent && facts.ssh_socket === "active") arasul.troubles = arasul.troubles.filter((line) => !/Unit sshd\.service not found/.test(line));
    console.log(
      t(
        `\nThe installer moved SSH from port ${before} to ${port}. The kit connects over ${port} from now on and writes it into the file.`,
        `\nDer Installer hat SSH von Port ${before} auf ${port} gelegt. Das Kit verbindet sich ab jetzt über ${port} und schreibt ihn in die Akte.`
      )
    );
  }
  if (portSilent) {
    console.log(
      t(
        `\nSSH does not answer on port ${port}. Restart the server through the console of the hoster or at the device; after that it usually answers there. Then: node .ara/tools/device.mjs --name ${name}${customer ? ` --customer ${customer}` : ""}`,
        `\nSSH antwortet auf Port ${port} nicht. Den Server über die Konsole des Hosters oder am Gerät neu starten, danach antwortet er dort in der Regel. Dann: node .ara/tools/device.mjs --name ${name}${customer ? ` --customer ${customer}` : ""}`
      )
    );
  }
  look();
  // Der Spiegel ist in diesem Lauf entstanden, also wird der Katalog jetzt
  // gelesen, nicht mit dem Stand von vor der Installation berichtet.
  verification = readVerification();
}

// --- Der Kit-Schlüssel für den Deploy ----------------------------------------

/**
 * Er entsteht am Gerät und erscheint dort genau einmal. Das Kit legt ihn in die
 * Geheimnis-Ablage und schreibt nur den Namen des Eintrags in die Akte: ein
 * Schlüssel im Klartext in einer Datei wäre einer, der mit ihr mitwandert. Im
 * Portal steht er nie, er gehört dem Administrator des Geräts.
 */
function makeDeployKey() {
  if (run.transport === "none") {
    return { ok: false, message: t("Without a connection there is no key.", "Ohne Verbindung gibt es keinen Schlüssel.") };
  }
  const keyName = deployKeyName(
    readFrontmatter(join(ROOT, "business", "company.md")).fields,
    readFrontmatter(join(ROOT, "business", "profile.md")).fields
  );
  const made = settleDeployKey(sshArgs, run.transport, {
    name: keyName,
    found: arasul?.keys || [],
    stored: existing.api_key_ref ? getSecret(existing.api_key_ref) : null,
  });
  if (!made.ok) return made;
  if (made.reused) return { ...made, key: undefined, ref: existing.api_key_ref };
  const ref = `ARASUL_KEY_${secretSlug}`;
  try {
    setSecret(ref, made.key);
  } catch (error) {
    return {
      ok: false,
      message: t(`The key could not be stored: ${error.message}`, `Der Schlüssel ließ sich nicht ablegen: ${error.message}`),
    };
  }
  return { ...made, key: undefined, ref };
}

/** Was nach dem Schlüssel gesagt wird. Nie der Klartext, immer das, was am Gerät gilt. */
function deployKeyLines(made) {
  const call = `node .ara/tools/device.mjs${customer ? ` --customer ${customer}` : ""} --name ${name}`;
  const lines = [];
  if (made.reused) {
    lines.push(
      t(
        `\nKit key: the key under ${made.ref} still works on the device. No second one was created.`,
        `\nKit-Schlüssel: der Schlüssel unter ${made.ref} gilt am Gerät noch. Ein zweiter wurde nicht angelegt.`
      )
    );
  } else if (made.adopted) {
    lines.push(
      t(
        `\nKit key: the kit could not create its own (${scrub(made.createFailed || "")}), so it took over the installer's ` +
          `and stored it under ${made.ref}. Its plain text is not displayed and stands in no file of the kit.`,
        `\nKit-Schlüssel: ein eigener ließ sich nicht anlegen (${scrub(made.createFailed || "")}), also hat das Kit den des ` +
          `Installers übernommen und unter ${made.ref} hinterlegt. Sein Klartext wird nicht angezeigt und steht in keiner Datei des Kits.`
      )
    );
  } else {
    lines.push(
      t(
        `\nKit key created as "${made.label}" and stored under ${made.ref}. ` +
          "Its plain text is not displayed and stands in no file of the kit.",
        `\nKit-Schlüssel angelegt als "${made.label}" und hinterlegt unter ${made.ref}. ` +
          "Sein Klartext wird nicht angezeigt und steht in keiner Datei des Kits."
      )
    );
  }
  if (made.revoked) {
    lines.push(
      t(
        `The installer's key ${made.revoked} is revoked. Nobody saw it, and the first output file on the device now holds a dead key.`,
        `Der Schlüssel des Installers ${made.revoked} ist widerrufen. Gesehen hat ihn niemand, und die Erstausgabe am Gerät trägt jetzt einen toten Schlüssel.`
      )
    );
  }
  if (made.revokeFailed) {
    lines.push(
      t(
        `The installer's key ${made.revokeFailed.prefix} could not be revoked: ${scrub(made.revokeFailed.message)}\n` +
          `It is valid and unused. Look: ${call} --keys`,
        `Der Schlüssel des Installers ${made.revokeFailed.prefix} ließ sich nicht widerrufen: ${scrub(made.revokeFailed.message)}\n` +
          `Er ist gültig und ungenutzt. Nachsehen: ${call} --keys`
      )
    );
  }
  if (made.valid) {
    const count = made.valid.length;
    if (count === 1 && made.mineValid) {
      lines.push(t("Counted on the device: exactly one valid kit key, this one.", "Am Gerät nachgezählt: genau ein gültiger Kit-Schlüssel, dieser."));
    } else {
      lines.push(
        t(
          `Counted on the device: ${count} valid kit keys. Which one is whose: ${call} --keys`,
          `Am Gerät nachgezählt: ${count} gültige Kit-Schlüssel. Welcher wem gehört: ${call} --keys`
        )
      );
    }
  }
  return lines;
}

let deployKey = null;
if (arg["deploy-key"] || (arasul && arasul.ok)) {
  deployKey = makeDeployKey();
  // Der Klartext des Installer-Schlüssels hat seine Arbeit getan und bleibt
  // nicht länger im Speicher dieses Laufs liegen als nötig.
  if (arasul) arasul.keys = [];
  console.log(
    deployKey.ok
      ? deployKeyLines(deployKey).join("\n")
      : t(`\nNo kit key: ${scrub(deployKey.message)}`, `\nKein Kit-Schlüssel: ${scrub(deployKey.message)}`)
  );
}

// --- Die Lizenz nach der Installation ------------------------------------------
//
// Der hinterlegte Code hat die Installation geholt. Ist er bezahlt, ist er auch
// der Lizenzcode, und das Gerät wird gleich hier freigeschaltet. Ist er
// kostenlos, bleibt es auf community, ohne Fehler.
let licenceState = null;
if (arasul && arasul.ok) {
  console.log(
    t(
      "\nUnlocking the device: fingerprint from the device, licence from the portal, played in on the device. Neither code nor licence are displayed.",
      "\nGerät freischalten: Fingerabdruck vom Gerät, Lizenz vom Portal, am Gerät eingespielt. Weder Code noch Lizenz werden angezeigt."
    )
  );
  reportStep("lizenz_holen", { device: deviceClass(found), arasul: arasul.version });
  licenceState = await unlockDevice(await licenceCode(), { settle: 180 });
  licenceDone(licenceState);
}

// --- Akte -------------------------------------------------------------------

if (!dryRun) ensureDir(dir);
if (fresh && !dryRun) writeFileSync(file, readFileSync(TEMPLATE, "utf8"));
const known = run.transport !== "none";
const changes = {
  name,
  customer: customer || "",
  address: host,
  ssh_user: user,
  ssh_port: port,
  ssh: run.transport === "local" ? "local" : run.ssh,
  checked: now(),
};
if (key) changes.ssh_key = key;
if (known) {
  Object.assign(changes, {
    hardware: found.hardware,
    os: found.os,
    arch: found.arch,
    hostname: facts.hostname || existing.hostname || "",
    verdict: found.verdict,
    local_ai: found.localAi,
    docker: svc.docker.state,
    ollama: svc.ollama.state,
    arasul: svc.arasul.state,
  });
  // Das Katalogprofil steht nur dann in der Akte, wenn der Spiegel es wirklich
  // führt. Sonst wäre es eine Zusage über Modell, Engine und Speicherbudget, die
  // niemand nachlesen kann: die Leistungsbeschreibung liest genau dieses Feld.
  if (platform.id && verification.level) changes.profile = platform.id;
  if (!["supported", "fits"].includes(found.verdict) && !existing.noted_on) changes.noted_on = today();
  if (!existing.status || existing.status === "planned") changes.status = "delivered";
}
// Die Geheimnisse liegen in der Ablage, die Akte trägt nur ihre Namen.
if (deployKey?.ok) changes.api_key_ref = deployKey.ref;
// Die Stufe, wie das Gerät sie meldet. Nie der Code, nie die Lizenz.
if (licenceState?.ok) changes.license = licenceState.outcome;
const pwRef = startPasswordRef({
  noted: existing.start_password_ref,
  installed: arasul?.ok ? arasul.passwordRef : null,
  ref: startRef,
  stored: hasSecret(startRef),
});
if (pwRef) changes.start_password_ref = pwRef;
// Der Stand, den die Installation erreicht hat, nicht der, in dem sie begann.
// Bis 0.48.0 stand hier nach Rückgabe 0 `installing`, und die Akte blieb dort
// stehen (Durchlauf 3, offen seit Durchlauf 2): wer sie las, hielt ein
// laufendes Gerät für eines mitten in der Einrichtung. `installed` heißt: der
// Installer ist durch und die zweite Prüfung sieht die Plattform laufen.
// `live` bleibt der Abnahme vorbehalten, device.md Phase 6.
if (arasul) {
  changes.status = arasul.ok && arasulRunning(svc.arasul.state) ? "installed" : "installing";
}
// Wer das Gerät erreicht. Nur ein Server im Internet trägt `access`: dort ist die Adresse für SSH nicht
// die, unter der Arasul antwortet. Es gilt, was der Installer sagte, sonst, was am Gerät steht.
const access = arasul?.access || (known ? accessOnDevice(facts) : null);
if (access && (access.access !== "company" || existing.access)) {
  changes.access = access.access;
  // Eine Adresse, die ein Mensch eingetragen hat (ein Name, ein Tunnel), bleibt stehen.
  // Die eigene Adresse gilt nur, solange der Server öffentlich ist (address.mjs).
  const ownName = Boolean(existing.domain) && existing.api_base === `https://${existing.domain}`;
  const ours = !existing.api_base || ownName || Boolean(addressKind(String(existing.api_base).replace(/^https:\/\//, "")));
  if (access.access === "private" && access.address && ours) changes.api_base = `https://${access.address}`;
  if (access.access === "private" && ownName) Object.assign(changes, { domain: "", tls: "selfsigned" });
}
/** Wo Arasul nach diesem Lauf antwortet, oder `null`, wenn es noch keine Adresse gibt. */
function apiNow() {
  try {
    return baseUrl(apiAddress({ ...existing, ...changes, address: host }));
  } catch {
    return null;
  }
}
if (arasul?.ok) {
  changes.ai = arasul.localAi ? "local" : "provider";
  changes.net_name = arasul.netName;
  // Ein frisch installiertes Gerät trägt ein Zertifikat aus seiner eigenen
  // Geräte-CA. Ohne diesen Eintrag scheiterte am 28.08.2026 der erste Aufruf
  // gegen die Schnittstelle an SELF_SIGNED_CERT_IN_CHAIN, direkt nach einer
  // Installation, die das Kit selbst gemacht hatte. Das Kit weiß hier, welches
  // Zertifikat dort liegt: es hat gerade zugesehen, wie es entstanden ist.
  changes.tls = "selfsigned";
}

/**
 * Und auf einem Gerät, auf dem Arasul schon lief, wird nachgesehen.
 *
 * Das war der Fund des Fremdtests am 29.08.2026: der Eintrag entstand nur nach
 * einer Installation, die das Kit selbst gemacht hatte. Wer ein laufendes Gerät
 * in die Hand bekam, schrieb `tls: selfsigned` von Hand hin, nachdem der erste
 * Aufruf abgebrochen war.
 *
 * Geraten wird nichts: `certificateKind` ruft zweimal, einmal mit Prüfung und
 * einmal ohne, und trägt nur ein, was dabei herauskam. Was nicht zu messen war,
 * bleibt leer, und dann sagt der Abbruch weiter, was zu tun ist.
 */
if (!changes.tls && !existing.tls && arasulRunning(svc.arasul.state) && apiNow()) {
  try {
    const art = await certificateKind(apiNow());
    if (art === "selfsigned") changes.tls = "selfsigned";
  } catch {
    // Die Schnittstelle war nicht zu erreichen. Das ist keine Aussage über ihr
    // Zertifikat, und ein Eintrag daraus wäre eine erfundene.
  }
}
// --- Der Kontrakt, beim ersten Kontakt ---------------------------------------

/**
 * Versteht dieses Kit, was dieses Gerät verspricht?
 *
 * Die Frage gehört hierher und nicht erst an den Deploy: sonst erfährt der Partner es daran,
 * dass `--deploy` mit „Nichts eingespielt" abbricht, und sucht den Fehler in seiner App.
 * Beim ersten Kontakt mit dem Gerät ist die Zahl schon lesbar, und der Weg heraus ist ein
 * Aufruf.
 *
 * Gelesen wird nur der Kontrakt, der einzige Pfad, den das Kit auswendig kennt.
 * Was nicht zu lesen war, wird gesagt und nicht geraten: eine Plattform, die
 * gerade erst hochkommt, ist keine Aussage über ihre Fassung.
 */
async function readContract() {
  const ref = deployKey?.ok ? deployKey.ref : existing.api_key_ref || "";
  const base = apiNow();
  if (!ref || !base) return null;
  const secret = getSecret(ref);
  if (!secret) return { ok: false, message: t(`${ref} is not in the store.`, `${ref} steht nicht in der Ablage.`) };
  try {
    const answer = await call({
      base,
      key: secret,
      path: CONTRACT_PATH,
      insecure: (changes.tls || existing.tls || "").toLowerCase() === "selfsigned",
      timeout: 20_000,
    });
    if (!answer.ok) return { ok: false, message: reason(answer) };
    return { ok: true, version: checkVersion(answer.data) };
  } catch (error) {
    return { ok: false, message: error.message };
  }
}

// Gefragt wird, wo eine Schnittstelle zu erwarten ist: Arasul läuft, wurde
// gerade installiert, oder die Akte nennt einen Kit-Schlüssel, also war das Kit
// schon einmal an dieser Schnittstelle. Sonst nicht: eine Absage von einem
// Rechner, auf dem nie etwas lief, ist keine Auskunft.
let contractState = null;
if (
  !dryRun &&
  run.transport !== "none" &&
  (arasulRunning(svc.arasul.state) || arasul?.ok || Boolean(existing.api_key_ref))
) {
  contractState = await readContract();
}
// Schweigt die private Adresse, liegt es fast immer an diesem Rechner und nicht am Server.
const privateAddress = access?.access === "private" ? access.address : null;
const reached = privateAddress && !dryRun ? contractState?.ok || (await reaches(privateAddress, 443)) : null;
if (contractState?.ok) {
  // Die Zahl des Geräts steht danach in der Akte: /init findet sie dort ohne
  // Gerät wieder und sagt vor jeder Arbeit, dass dieses Kit nachziehen muss.
  changes.contract = contractState.version.device ?? "";
  console.log(
    contractState.version.ok
      ? `\n${contractState.version.text}`
      : [
          "",
          t(
            `This kit does not understand the contract of ${place}.`,
            `Dieses Kit versteht den Kontrakt von ${place} nicht.`
          ),
          contractState.version.text,
        ].join("\n")
  );
} else if (contractState) {
  console.log(
    t(
      `\nThe contract of ${place} could not be read, so the contract version stays unmeasured: ${scrub(contractState.message)}`,
      `\nDer Kontrakt von ${place} war nicht zu lesen, die Kontraktfassung bleibt darum ungemessen: ${scrub(contractState.message)}`
    )
  );
}

if (!dryRun) writeFrontmatter(file, changes);

const entry = [
  `### ${now()} · ${run.transport === "ssh" ? `SSH ${label}` : run.transport === "local" ? `lokal, SSH ${label} abgelehnt` : `keine Verbindung zu ${label}`}`,
  known
    ? `Hardware: ${found.hardware}. System: ${found.os} (${found.arch}). ` +
      `Docker: ${svc.docker.text}. Ollama: ${svc.ollama.text}. Arasul: ${svc.arasul.text}. ` +
      `Urteil: ${found.verdictText} (${found.reason}). Lokale KI: ${found.localAiText}.`
    : `Keine Verbindung. ${run.message || ""}`.trim(),
  // Profil, Stand, Quelle und Verifikationsstand gehören ins Protokoll und
  // nicht nur auf den Bildschirm: in einem halben Jahr soll nachlesbar sein,
  // worauf sich die Einrichtung dieses Geräts gestützt hat.
  ...(known ? [profileLines().map((line) => line.replace(/^- /, "")).join(" · ")] : []),
  ...installed.map((i) => `Aufgesetzt: ${i.what}, ${i.ok ? "Installation durchgelaufen" : "Installation abgebrochen"}.`),
  ...(arasul
    ? [
        `Arasul installiert: ${arasul.ok ? "Installer durchgelaufen" : `Installer abgebrochen, Rückgabecode ${arasul.status}`}. ` +
          `Artefakt vom ${arasul.fetched || "unbekannt"}, Quelle ${arasul.source || "unbekannt"}, ` +
          `Fassung ${arasul.version || "unbekannt"}, ausgepackt nach ${arasul.target}. ` +
          `Aufruf am Gerät: ${arasul.entry}. Netzname ${arasul.netName}, ` +
          `Startpasswort hinterlegt unter ${arasul.passwordRef}, hier steht es nicht.` +
          (arasul.ok ? " Zertifikat: selbst ausgestellt, aus der Geräte-CA (tls: selfsigned)." : "") +
          (arasul.portMoved
            ? ` SSH-Port vom Installer von ${arasul.portMoved.from} auf ${arasul.portMoved.to} gelegt, ssh_port in der Akte nachgezogen.`
            : "") +
          (arasul.userMoved ? ` Benutzer ${arasul.userMoved.to} vom Installer eingerichtet, ssh_user in der Akte nachgezogen (vorher ${arasul.userMoved.from}).` : "") +
          (arasul.access ? ` Zugang laut Installer: ${arasul.access.access}${arasul.access.address ? `, Arasul antwortet unter ${arasul.access.address}` : ", noch kein privates Netz"}.` : "") +
          (arasul.keepSsh ? " Härtung mit --keep-ssh ausgelassen: ENABLE_SSH_HARDENING=false, ENABLE_FIREWALL=false." : "") +
          (arasul.model ? ` Standardmodell laut Installer: ${arasul.model.line}` : ""),
        ...(arasul.troubles?.length
          ? [
              refused(arasul.troubles) ? "Was der Installer nicht konnte, wörtlich aus seiner Ausgabe:" : "Was dem Installer auffiel, wörtlich aus seiner Ausgabe:",
              ...arasul.troubles.map((line) => `- ${line}`),
            ]
          : []),
      ]
    : []),
  ...(deployKey
    ? [
        deployKey.ok
          ? (deployKey.adopted
              ? `Kit-Schlüssel des Installers übernommen, ein eigener ließ sich nicht anlegen, hinterlegt unter ${deployKey.ref}.`
              : `Kit-Schlüssel angelegt (${deployKey.label}), Bereich app:deploy, hinterlegt unter ${deployKey.ref}. Klartext nur am Gerät, einmalig.`) +
            (deployKey.revoked ? ` Schlüssel des Installers ${deployKey.revoked} widerrufen.` : "") +
            (deployKey.revokeFailed ? ` Schlüssel des Installers ${deployKey.revokeFailed.prefix} ließ sich nicht widerrufen, er gilt noch.` : "") +
            (deployKey.valid ? ` Am Gerät gültig danach: ${deployKey.valid.length}.` : "")
          : `Kit-Schlüssel nicht angelegt: ${scrub(deployKey.message)}`,
      ]
    : []),
  ...(licenceState ? [licenceNote(licenceState)] : []),
  ...(contractState
    ? [
        contractState.ok
          ? `Kontrakt gelesen: das Gerät führt Fassung ${contractState.version.device}, dieses Kit versteht bis ` +
            `${contractState.version.kit}. ${contractState.version.ok ? "Sie passen zueinander." : `Das Kit muss nachziehen: ${catchUpLines()[1]}`}`
          : `Kontrakt nicht gelesen, die Fassung des Geräts bleibt ungemessen: ${scrub(contractState.message)}`,
      ]
    : []),
].join("\n");
if (!dryRun) {
  appendFileSync(file, `\n${entry}\n`);
  writeState({ device: name, customer: customer || null });
}

// --- Nächste Schritte --------------------------------------------------------

/** Gehört der Kaufdialog in diesen Bericht? buyStep() sagt es. */
let purchase = false;

const ARASUL_SENTENCE = t(
  "With Arasul this device would get a login, a staging slot and going live for apps, " +
    "permissions and flows, plus backup and maintenance from one source.",
  "Mit Arasul bekäme dieses Gerät Anmeldung, Teststand und Live-Schaltung für Apps, " +
    "Freigaben und Flows, dazu Sicherung und Wartung aus einer Hand."
);

const keyRef = deployKey?.ok ? deployKey.ref : existing.api_key_ref || "";
const startPwRef = arasul?.ok ? arasul.passwordRef : existing.start_password_ref || "";
const where = `${customer ? `--customer ${customer} ` : ""}--device ${name}`;

/**
 * Der Kaufweg als nächster Schritt: unterstütztes Gerät, nichts von Arasul läuft, kein Code
 * liegt. Hier beginnt er, und nirgends sonst. Die Frage selbst steht als eigener Abschnitt
 * unter den Schritten.
 */
function buyStep() {
  purchase = true;
  return t(
    "Arasul can go onto this device, and no installation code is stored. Ask the question under „Buying Arasul“ below through the interview tool. No means: it stays noted here, nothing else happens.",
    "Auf dieses Gerät kann Arasul, und es ist kein Installationscode hinterlegt. Stell die Frage unter „Arasul kaufen“ weiter unten über das Interview-Werkzeug. Nein heißt: es bleibt hier vermerkt, sonst passiert nichts."
  );
}

/**
 * Die Lizenz als nächster Schritt, an einem Gerät, auf dem Arasul läuft: steht
 * noch keine Stufe in der Akte, oder läuft es auf community.
 */
function licenceStep() {
  const steps = [];
  const level = licenceState?.ok ? licenceState.outcome : existing.license || "";
  if (level === "community") {
    steps.push(
      t(
        `The device runs on community. A subscription lifts the limits: node .ara/tools/device.mjs --licence --buy, and with the code, after a confirmation: ${unlockCall} --pipe. ${handInLine(`${unlockCall} --pipe`)}`,
        `Das Gerät läuft auf community. Ein Abo hebt die Grenzen auf: node .ara/tools/device.mjs --licence --buy, und mit dem Code, nach Bestätigung: ${unlockCall} --pipe. ${handInLine(`${unlockCall} --pipe`)}`
      )
    );
  } else if (!level) {
    steps.push(
      hasSecret("ARASUL_TOKEN")
        ? t(
            `The licence level of this device is not in the file yet. Unlock it, after a confirmation, with the stored installation code: ${unlockCall}. ` +
              "The code gets bound to this device in the process.",
            `Die Lizenzstufe dieses Geräts steht noch nicht in der Akte. Freischalten, nach Bestätigung, mit dem hinterlegten Installationscode: ${unlockCall}. ` +
              "Der Code wird dabei an dieses Gerät gebunden."
          )
        : t(
            `The licence level of this device is not in the file yet. Read it: ${unlockCall}. ` +
              `With an installation code, after a confirmation, it gets unlocked and bound to this device: ${unlockCall} --pipe. ${handInLine(`${unlockCall} --pipe`)}`,
            `Die Lizenzstufe dieses Geräts steht noch nicht in der Akte. Lesen: ${unlockCall}. ` +
              `Mit einem Installationscode wird es, nach Bestätigung, freigeschaltet und an dieses Gerät gebunden: ${unlockCall} --pipe. ${handInLine(`${unlockCall} --pipe`)}`
          )
    );
  }
  return steps;
}

/**
 * Der nächste Schritt zum Standardmodell, aus dem, was der Installer dazu
 * gesagt hat (`modelFrom` in lib/install.mjs). Ohne Zeile rät das Kit nicht,
 * ob eines kommt: es sagt, wo man nachsieht.
 */
function modelStep(model) {
  const ref = t(
    "Way and time in .ara/knowledge/device.md, \"The default model\".",
    "Weg und Zeit in .ara/knowledge/device.de.md, „Das Standardmodell\"."
  );
  const call = `node .ara/tools/remote.mjs${customer ? ` --customer ${customer}` : ""} --device ${name} --command "tail -n 5 ${model?.log}"`;
  const log = model?.log ? t(` Progress on the device: ${call}.`, ` Fortschritt am Gerät: ${call}.`) : "";
  if (model?.state === "background") {
    return (
      t(
        `The default model ${model.model} is being fetched by the installer in the background, no second download is needed. ` +
          "The chat answers once it is there; the line decides how long that takes.",
        `Das Standardmodell ${model.model} holt der Installer im Hintergrund, ein zweiter Download ist nicht nötig. ` +
          "Der Chat antwortet, sobald es da ist; wie lange das dauert, entscheidet die Leitung."
      ) +
      log +
      " " +
      ref
    );
  }
  if (model?.state === "present") {
    return t(
      `The default model ${model.model} already lies on the device, the installer checked it. ${ref}`,
      `Das Standardmodell ${model.model} liegt schon am Gerät, der Installer hat es geprüft. ${ref}`
    );
  }
  if (model?.state === "skipped") {
    return t(
      `The installer did not fetch the default model: "${model.line}". Load it in the interface as the administrator, on the models page. ${ref}`,
      `Der Installer hat das Standardmodell nicht geholt: „${model.line}". In der Oberfläche als Administrator laden, auf der Seite der Modelle. ${ref}`
    );
  }
  return t(
    "The installer said nothing about the default model. Whether it is there the interface shows, as the administrator on the models page; " +
      `if it is missing, load it there. ${ref}`,
    "Der Installer hat zum Standardmodell nichts gesagt. Ob es da ist, zeigt die Oberfläche, als Administrator auf der Seite der Modelle; " +
      `fehlt es, dort laden. ${ref}`
  );
}

function nextSteps() {
  const steps = [];
  if (dryRun) {
    // Ein Trockenlauf hat kein Gerät, also auch keinen nächsten Schritt daran.
    // Was er kann, ist die Erkennung zeigen, und was er nicht kann, sagt er.
    steps.push(
      t(
        `The findings come from ${dryRun}, not from a device. Nothing was written and nothing was ` +
          "changed. As soon as the device is there, the same run works without --probe: " +
          `node .ara/tools/device.mjs --host <address> --user <name> --name ${name}`,
        `Die Befunde kommen aus ${dryRun}, nicht von einem Gerät. Geschrieben wurde nichts und ` +
          "verändert auch nichts. Sobald das Gerät dasteht, läuft derselbe Lauf ohne --probe: " +
          `node .ara/tools/device.mjs --host <adresse> --user <name> --name ${name}`
      )
    );
    if (!verification.level) {
      steps.push(
        t(
          "The verification level stayed unread. It stands in the mirror, and the mirror comes into " +
            "being at an installation: node .ara/tools/mirror.mjs --refresh fetches it just to read up.",
          "Der Verifikationsstand blieb ungelesen. Er steht im Spiegel, und der entsteht bei einer " +
            "Installation: node .ara/tools/mirror.mjs --refresh holt ihn nur zum Nachlesen."
        )
      );
    }
    if (UNTRIED_VERDICTS.includes(found.verdict)) steps.push(adaptationLines(found, { call: `node .ara/tools/device.mjs --name ${name}` }).join(" "));
    if (INSTALLABLE_VERDICTS.includes(found.verdict) && svc.arasul.state !== "running" && !hasSecret("ARASUL_TOKEN")) {
      steps.push(buyStep());
    }
    return steps;
  }
  if (run.transport === "none") {
    steps.push(
      t(
        `Access first: node .ara/tools/find-device.mjs --host ${host} shows whether the device answers. ` +
          "Roll out a key along .ara/knowledge/remote-access.md, then check again.",
        `Erst der Zugang: node .ara/tools/find-device.mjs --host ${host} zeigt, ob das Gerät antwortet. ` +
          "Schlüssel ausrollen nach .ara/knowledge/remote-access.de.md, dann noch einmal prüfen."
      )
    );
    return steps;
  }
  // Steht das Kit hinter dem Gerät, kommt das zuerst. Jeder andere Schritt
  // bricht daran ab, und wer die Reihenfolge umdreht, sucht den Grund später
  // in seiner App.
  if (contractState?.ok && !contractState.version.ok) {
    steps.push(
      t(
        `First the kit, then this device: it carries contract version ${contractState.version.device}, ` +
          `and this kit understands up to ${contractState.version.kit}. `,
        `Erst das Kit, dann dieses Gerät: es führt Kontraktfassung ${contractState.version.device}, ` +
          `und dieses Kit versteht bis ${contractState.version.kit}. `
      ) + catchUpLines()[1]
    );
  }
  if (run.transport === "local") {
    steps.push(
      t(
        "SSH on this computer is off. Checking happened locally, that is enough for the file. " +
          "For remote access by the kit, remote login has to be on.",
        "SSH auf diesem Rechner ist aus. Geprüft wurde lokal, das reicht für die Akte. " +
          "Für den Fernzugriff durch das Kit muss Remote Login an sein."
      )
    );
  }
  if (!INSTALLABLE_VERDICTS.includes(found.verdict) && !arasulRunning(svc.arasul.state)) {
    // Was Arasul brächte, steht im Abschlussblock und nicht auch noch hier:
    // zweimal derselbe Satz liest sich wie ein Verkaufsgespräch.
    steps.push(
      t(
        `Noted in the file since ${changes.noted_on || existing.noted_on}. Everything in the kit except installing works on this computer. ` +
          "Where Arasul is to run instead, ask that now: node .ara/tools/device.mjs --where",
        `Vorgemerkt in der Akte seit ${changes.noted_on || existing.noted_on}. Alles im Kit außer der Installation läuft auf diesem Rechner. ` +
          "Worauf Arasul stattdessen laufen soll, frag jetzt: node .ara/tools/device.mjs --where"
      )
    );
  } else if (arasulRunning(svc.arasul.state)) {
    // Ein Server im Internet: erst die Adresse, unter der man hineinkommt. Bei jedem anderen nichts.
    // In der Firma steht sie nach der Installation da, auf einem Server im Internet auch, solange etwas fehlt.
    if (arasul?.ok || (access?.access === "private" && (!access.address || reached === false))) {
      steps.push(...firstLoginLines({ access, url: apiNow(), account: loginSpec(releaseData()).user, reached, startRef: startPwRef, store: activeStore(), call: `node .ara/tools/device.mjs --name ${name}${customer ? ` --customer ${customer}` : ""}` }));
    }
    if (arasul?.recoveryFile) {
      steps.push(
        t(
          `The recovery code of the backups: the human reads it on the device in ${arasul.recoveryFile}, in the folder of Arasul, writes it down and keeps it outside of the device. Without it no backup opens once the device is lost. The kit does not show it.`,
          `Der Wiederherstellungscode der Sicherungen: der Mensch liest ihn am Gerät in ${arasul.recoveryFile}, im Ordner von Arasul, schreibt ihn ab und bewahrt ihn außerhalb des Geräts auf. Ohne ihn öffnet sich keine Sicherung mehr, wenn das Gerät verloren geht. Das Kit zeigt ihn nicht an.`
        )
      );
    }
    // Ein gemieteter Server sichert auf dieselbe Platte, bis jemand ein Ziel außerhalb einträgt. Ein
    // Gerät in der Firma wird dafür nicht gefragt: dort steckt ein Datenträger.
    if (run.transport === "ssh" && (site.rented || ["private", "public"].includes(access?.access))) {
      const who = `${customer ? ` --customer ${customer}` : ""} --device ${name}`;
      const call = `node .ara/tools/offsite.mjs${who}`;
      const declined = existing.offsite === "declined";
      const said = spawnSync("ssh", [...sshArgs, "sh -s"], { input: OFFSITE_PROBE, encoding: "utf8" });
      steps.push(...offsiteStep(judgeOffsite({ facts: readOffsite(said.stdout), rented: true, declined, call, update: `node .ara/tools/upgrade.mjs${who}` }), { declined, call }));
    }
    // Das Gerät läuft schon. Was jetzt fehlt, ist der Schlüssel, mit dem das Kit
    // Apps darauf rollt, und danach der Kontrakt: er sagt, ob beide zueinander passen.
    if (!keyRef) {
      steps.push(
        t(
          "Arasul runs. For the kit to roll apps onto it, it needs a kit key from the device: ",
          "Arasul läuft. Damit das Kit Apps darauf rollen kann, braucht es einen Kit-Schlüssel vom Gerät: "
        ) + `node .ara/tools/device.mjs --name ${name}${customer ? ` --customer ${customer}` : ""} --deploy-key`
      );
      steps.push(...licenceStep());
    } else {
      // Ob das Kit zu diesem Gerät passt, hat dieser Lauf schon gelesen. Passt
      // es nicht, steht das ganz oben, und die Frage hier noch einmal zu
      // stellen hiesse, eine beantwortete Frage als offen auszugeben.
      if (contractState?.ok && contractState.version.ok) {
        steps.push(
          t(
            `Arasul runs, the kit key lies under ${keyRef}, and the contract of this device fits this kit. ` +
              `The whole contract: node .ara/tools/app.mjs ${where} --contract`,
            `Arasul läuft, der Kit-Schlüssel liegt unter ${keyRef}, und der Kontrakt dieses Geräts passt zu diesem Kit. ` +
              `Der ganze Kontrakt: node .ara/tools/app.mjs ${where} --contract`
          )
        );
      } else if (!contractState?.ok) {
        steps.push(
          t(
            `Arasul runs and the kit key lies under ${keyRef}. Does the kit fit this device? `,
            `Arasul läuft und der Kit-Schlüssel liegt unter ${keyRef}. Passt das Kit zu diesem Gerät? `
          ) + `node .ara/tools/app.mjs ${where} --contract`
        );
      }
      // Der Kit-Schlüssel trägt app:deploy. Der erste Mitarbeiter und die erste
      // Freigabe brauchen eine Sitzung, und die gibt es aus dem Startpasswort.
      if (startPwRef) {
        steps.push(
          t(
            "The first employee and their permission belong to the handover. Without a browser that needs " +
              `a session as administrator: node .ara/tools/device.mjs --name ${name}` +
              `${customer ? ` --customer ${customer}` : ""} --admin-login. ` +
              "Route and body of the next call stand in the API reference of the artifact " +
              "(node .ara/tools/mirror.mjs --docs), the procedure in .ara/knowledge/device.md.",
            "Der erste Mitarbeiter und seine Freigabe gehören zur Abnahme. Ohne Browser braucht es dafür " +
              `eine Sitzung als Administrator: node .ara/tools/device.mjs --name ${name}` +
              `${customer ? ` --customer ${customer}` : ""} --admin-login. ` +
              "Weg und Rumpf des nächsten Aufrufs stehen in der API-Referenz des Artefakts " +
              "(node .ara/tools/mirror.mjs --docs), das Verfahren in .ara/knowledge/device.de.md."
          )
        );
      }
      // Ein Geraet sammelt Kit-Schluessel, und man muss seinen eigenen wiederfinden koennen.
      // Wer nur die naechsten Schritte liest, soll das auch erfahren.
      steps.push(
        t(
          `Which kit keys lie on the device, and which of them is this kit's: node .ara/tools/device.mjs ` +
            `--name ${name}${customer ? ` --customer ${customer}` : ""} --keys`,
          `Welche Kit-Schlüssel am Gerät liegen und welcher davon dieser ist: node .ara/tools/device.mjs ` +
            `--name ${name}${customer ? ` --customer ${customer}` : ""} --keys`
        )
      );
      steps.push(...licenceStep());
      // Das Standardmodell. Seit dem 25.09.2026 holt der Installer es selbst, im
      // Hintergrund, und sagt es in einer Zeile. Bis 0.34.0 stand hier, auf
      // einem frischen Gerät liege kein Modell, und der Mensch sollte es in der
      // Oberfläche ein zweites Mal anstoßen. Jetzt gilt, was die Zeile sagt;
      // welches Modell es ist, steht in ihr, nicht in diesem Satz.
      if (arasul?.ok) steps.push(arasul.localAi ? modelStep(arasul.model) : providerLine());
      else if (existing.ai === "provider") steps.push(providerLine());
      steps.push(t(`Running operation: /maintain ${place}.`, `Laufender Betrieb: /maintain ${place}.`));
      // Erst wenn alles andere steht: ein Angebot, keine Empfehlung. Ein Nein steht in der Akte.
      steps.push(...ownAddressStep({ access, reached, domain: existing.domain, device: name, customer }));
    }
  } else if (!hasSecret("ARASUL_TOKEN")) {
    if (UNTRIED_VERDICTS.includes(found.verdict)) steps.push(adaptationLines(found, { call: `node .ara/tools/device.mjs --name ${name}${customer ? ` --customer ${customer}` : ""}` }).join(" "));
    steps.push(buyStep());
  } else if (arasul && !arasul.ok && arasul.report && !arasul.existing) {
    steps.push(giveUpLines(arasul.report, { untried: found.verdict !== "supported" }).join(" "));
  } else if (UNTRIED_VERDICTS.includes(found.verdict) && !arasul) {
    // Auch auf einem nicht erprobten Mietserver kommt das private Netz vor dem Versuch.
    steps.push(...rentedSteps(site, { docker: svc.docker.state !== "missing", call: `node .ara/tools/device.mjs --name ${name}${customer ? ` --customer ${customer}` : ""}` }));
    steps.push(adaptationLines(found, { call: `node .ara/tools/device.mjs --name ${name}${customer ? ` --customer ${customer}` : ""}` }).join(" "));
  } else if (site.rented && (svc.docker.state === "missing" || !site.network)) {
    steps.push(...rentedSteps(site, { docker: svc.docker.state !== "missing", call: `node .ara/tools/device.mjs --name ${name}${customer ? ` --customer ${customer}` : ""}` }));
  } else if (arasul?.existing) {
    steps.push(existingLines(arasul.existing).join(" "));
  } else {
    const traces = svc.arasul.state === "traces";
    steps.push(
      (traces
        ? t(
            `Traces of Arasul lie there, but nothing runs: ${svc.arasul.text}. ` +
              "Look first at what of it is still needed. Then install, explicitly over it: ",
            `Es liegen Reste von Arasul da, es läuft aber nichts: ${svc.arasul.text}. ` +
              "Erst nachsehen, was davon noch gebraucht wird. Dann installieren, ausdrücklich darüber hinweg: "
          )
        : t("Install Arasul: ", "Arasul installieren: ")) +
        `node .ara/tools/device.mjs --name ${name}${customer ? ` --customer ${customer}` : ""} --install arasul` +
        `${traces ? " --despite-traces" : ""}. ` +
        t(
          "That fetches the installer with the stored installation code, pushes it onto the device, " +
            "calls it with a start password and a network name and creates the kit key afterwards. Create a runsheet beforehand: ",
          "Das holt den Installer mit dem hinterlegten Installationscode, schiebt ihn auf das Gerät, " +
            "ruft ihn mit Startpasswort und Netzname und legt danach den Kit-Schlüssel an. Vorher Laufzettel anlegen: "
        ) +
        `node .ara/tools/runsheet.mjs --create${customer ? ` --customer ${customer}` : ""} --device ${name}. ` +
        t("Procedure in .ara/knowledge/device.md.", "Verfahren in .ara/knowledge/device.de.md.") +
        " " +
        hardeningNotice({ keepSsh, port: hardeningPort(), rented: site.rented }) +
        (rootNotice(site) ? ` ${rootNotice(site)}` : "")
    );
  }
  // Ollama nur dort, wo eine Grafik dafür da ist: ohne sie wäre es ein Vorschlag, der nichts bringt.
  // Docker steht auf einem Mietserver schon oben, als Schritt und nicht als Wunsch.
  const missing = SERVICES.filter((w) => svc[w].state === "missing" && (w !== "ollama" || found.localAi !== "no") && (w !== "docker" || !steps.some((step) => step.includes("--install docker"))));
  if (missing.length && /linux/i.test(facts.uname || "")) {
    steps.push(
      t("Optional, after a confirmation: ", "Optional, nach Bestätigung: ") +
        `node .ara/tools/device.mjs --name ${name}${customer ? ` --customer ${customer}` : ""} ` +
        `--install ${missing.join(",")}`
    );
  }
  return steps;
}

const steps = nextSteps();

/**
 * Das Ende auf einem Rechner, der Arasul nicht trägt.
 *
 * Ein Werkzeug, das hier nur "nicht unterstützt" sagt, lässt jemanden mit einem
 * Nein stehen, der gerade zum ersten Mal etwas ausprobiert hat. Es gibt drei
 * Dinge zu sagen, und keines davon ist ein Verkaufsgespräch: welche Geräte es
 * heute trägt, dass Fragen zu Arasul auch ohne Gerät beantwortet werden, und
 * einen ruhigen Satz zur Lizenz. Danach ist Schluss.
 */
function closingLines() {
  if (INSTALLABLE_VERDICTS.includes(found.verdict)) return [];
  const carriers = supportedDevices(profiles);
  // Das Blatt zum Verkaufen gehört dem Partner: im Firmenzweig räumt /init es
  // weg, und ein Verweis darauf ginge ins Leere.
  const partnerMaterial = existsSync(join(ROOT, ".ara", "knowledge", "sales.md"));
  return [
    "",
    t("## Without a matching device", "## Ohne passendes Gerät"),
    "",
    t(
      `Arasul does not run on this computer. ${ARASUL_SENTENCE}`,
      `Arasul läuft auf diesem Rechner nicht. ${ARASUL_SENTENCE}`
    ),
    "",
    needsLine(),
    "",
    t("With language models on the device, according to the sheets in the kit:", "Mit Sprachmodellen am Gerät, nach den Blättern im Kit:"),
    "",
    ...carriers.map(
      (device) =>
        `- ${device.family}: ${VERDICTS[device.support]} (${device.sheet})`
    ),
    "",
    t(
      "Questions about Arasul do not need a device. Ask them here: what it is, what it needs, " +
        "what it does not do. The kit answers them from .ara/knowledge/extensions.md" +
        (partnerMaterial ? " and .ara/knowledge/sales.md" : "") +
        ", and it says when it does not know something.",
      "Fragen zu Arasul brauchen kein Gerät. Stell sie hier: was es ist, was es braucht, was es " +
        "nicht tut. Das Kit beantwortet sie aus .ara/knowledge/extensions.de.md" +
        (partnerMaterial ? " und .ara/knowledge/sales.de.md" : "") +
        ", und es sagt, wenn es etwas nicht weiß."
    ),
    "",
    t(
      "On the licence, calmly: this kit is under the Apache licence 2.0 and stays usable without " +
        "Arasul. Device files, runsheets, calculation and paperwork work on this computer as they " +
        "are. Only installing Arasul on a device costs something, a subscription per company. The " +
        "stages stand at " + BUY_URL + ", and node .ara/tools/device.mjs --licence shows them here.",
      "Zur Lizenz, ruhig: dieses Kit steht unter der Apache-Lizenz 2.0 und bleibt ohne Arasul " +
        "brauchbar. Geräteakten, Laufzettel, Kalkulation und Papier laufen auf diesem Rechner so, " +
        "wie sie sind. Etwas kostet erst die Installation von Arasul auf einem Gerät, als Abo je Firma. " +
        "Die Stufen stehen unter " + BUY_URL + ", und node .ara/tools/device.mjs --licence zeigt sie hier."
    ),
  ];
}

/**
 * Was der Installer nicht konnte, noch einmal beisammen.
 *
 * Am 28.08.2026 liefen „SSH-Hardening fehlgeschlagen" und „Firewall-Setup
 * fehlgeschlagen (nicht kritisch), must be run as root" durch das Kit hindurch:
 * sie standen in mehreren hundert Zeilen Installerausgabe, und danach galt das
 * Gerät als fertig. „Nicht kritisch" sagt der Installer über seinen eigenen
 * Lauf, nicht über das Gerät beim Kunden: ein Gerät ohne Härtung und ohne
 * Firewall geht so in ein fremdes Netz.
 */
function troubleSection() {
  if (!arasul?.troubles?.length) return [];
  // Nur Warnungen heißt: kein Schritt ist ausgefallen. Dann steht hier auch nicht, dass einer fehlt.
  if (!refused(arasul.troubles)) {
    return [
      "",
      t("## What the installer noticed", "## Was dem Installer auffiel"),
      "",
      ...arasul.troubles.map((line) => `- ${line}`),
      "",
      t("No step failed. It also stands in the file, under Prüfungen.", "Kein Schritt ist fehlgeschlagen. Es steht auch in der Akte, unter Prüfungen."),
    ];
  }
  return [
    "",
    t("## What the installer could not do", "## Was der Installer nicht konnte"),
    "",
    ...arasul.troubles.map((line) => `- ${line}`),
    "",
    ...t(
      [
        "The kit caught up on none of it. Go through it before anybody works with the device:",
        "harden access along .ara/knowledge/remote-access.md, everything else on the device with root rights.",
        "It also stands in the file, under Prüfungen.",
      ],
      [
        "Das Kit hat nichts davon nachgeholt. Geh es durch, bevor jemand mit dem Gerät arbeitet:",
        "Zugang härten nach .ara/knowledge/remote-access.de.md, alles andere am Gerät mit Root-Rechten.",
        "Es steht auch in der Akte, unter Prüfungen.",
      ]
    ),
  ];
}

// Ein Rückgabecode sagt, ob das gelungen ist, worum gebeten wurde. Eine
// abgebrochene Installation und ein Schlüssel, den es nicht gibt, sind kein Erfolg.
const code = run.transport === "none" || (arasul && !arasul.ok) || (deployKey && !deployKey.ok) ? 1 : 0;

if (arg.json) {
  console.log(
    JSON.stringify(
      {
        name,
        customer,
        file: dryRun ? null : relative(ROOT, file),
        dry_run: dryRun || null,
        fresh,
        host,
        user,
        port,
        transport: run.transport,
        ssh: run.ssh,
        ...found,
        // Das Blatt als Pfad, nicht als Objekt: was drinsteht, liest man dort.
        profile: found.profile
          ? {
              id: found.profile.id,
              vendor: found.profile.vendor,
              family: found.profile.family,
              sheet: found.profile.sheet,
              as_of: found.profile.as_of,
              source: found.profile.source,
            }
          : null,
        platform: platform.id,
        platform_reason: platform.reason,
        verification: verification.level,
        verification_reason: verification.reason,
        verification_line: verificationLine(verification),
        docker: svc.docker,
        ollama: svc.ollama,
        arasul: svc.arasul,
        // Steht es im Internet, hat es ein privates Netz, und wer erreicht Arasul.
        site: { rented: site.rented, reason: site.reason, network: site.network },
        access: access ? { ...access, reached } : null,
        installed,
        // Nie der Wert, nur ob und unter welchem Namen er liegt.
        api_key_ref: keyRef || null,
        start_password_ref: arasul?.ok ? arasul.passwordRef : existing.start_password_ref || null,
        net_name: arasul?.ok ? arasul.netName : existing.net_name || null,
        tls: arasul?.ok ? "selfsigned" : existing.tls || null,
        arasul_install: arasul
          ? {
              ok: arasul.ok,
              version: arasul.version,
              source: arasul.source,
              target: arasul.target,
              entry: arasul.entry,
              // Was der Installer nicht konnte. Leer heißt: er hat nichts gemeldet.
              troubles: arasul.troubles || [],
              // Der Port, den der Installer nach der Härtung gemeldet hat, und
              // ob das Kit deshalb umgezogen ist. `null`: keine Meldung.
              ssh_port: arasul.sshPort || null,
              ssh_port_moved: arasul.portMoved || null,
              // Der Benutzer, den der Installer statt root eingerichtet hat.
              ssh_user_moved: arasul.userMoved || null,
              // Mit --keep-ssh: die Härtung wurde ausdrücklich ausgelassen.
              keep_ssh: Boolean(arasul.keepSsh),
              // Was der Installer zum Standardmodell gesagt hat. `null`: nichts.
              model: arasul.model || null,
              local_ai: arasul.localAi,
              // Nach einem gescheiterten Lauf: wo der Bericht liegt.
              report: arasul.report || null,
            }
          : null,
        deploy_key: deployKey
          ? {
              ok: deployKey.ok,
              ref: deployKey.ref || null,
              adopted: Boolean(deployKey.adopted),
              revoked: deployKey.revoked || null,
              valid_on_device: deployKey.valid ? deployKey.valid.length : null,
            }
          : null,
        // Die Freischaltung nach der Installation. Nie Code oder Lizenz.
        licence_unlock: licenceState ? licenceJson(licenceState) : null,
        // Die Fassung des Geräts, gelesen und nicht behauptet. `null` heißt:
        // nicht gemessen, und das ist etwas anderes als "passt".
        contract: contractState?.ok
          ? { device: contractState.version.device, kit: contractState.version.kit, ok: contractState.version.ok }
          : null,
        next: steps,
        licence: { token_stored: hasSecret("ARASUL_TOKEN"), buy_url: BUY_URL, store_call: STORE_CALL, dialog: purchase ? purchaseDialog(peopleOnFile(customer)) : null, before: purchase ? beforeBuyingLines(found) : null },
        closing: closingLines().filter((line) => line && !line.startsWith("#")),
      },
      null,
      2
    )
  );
  process.exit(code);
}

const lines = [
  `# ${place}${dryRun ? t(" (dry run)", " (Trockenlauf)") : fresh ? t(" (file created)", " (Akte angelegt)") : ""}`,
  "",
  dryRun
    ? t(
        `- File: none. A dry run writes nothing, the findings come from ${dryRun}.`,
        `- Akte: keine. Ein Trockenlauf schreibt nichts, die Befunde kommen aus ${dryRun}.`
      )
    : t(`- File: ${relative(ROOT, file)}`, `- Akte: ${relative(ROOT, file)}`),
];
if (run.message && run.transport !== "ssh" && run.transport !== "dry-run") {
  lines.push(t(`- SSH says: ${run.message}`, `- SSH sagt: ${run.message}`));
}
lines.push("", t("## Recognition", "## Erkennung"), "", ...recognitionLines());
if (known) {
  lines.push(
    ...(found.gpu ? [t(`- Graphics: ${found.gpu}`, `- Grafik: ${found.gpu}`)] : []),
    "",
    t("## Device profile", "## Geräteprofil"),
    "",
    ...profileLines(),
    ...(arasul
      ? [
          t(
            `- Mirror: fetched in this run, version ${arasul.version || "unknown"}, from ${arasul.fetched || "unknown"}, source ${arasul.source || "unknown"}`,
            `- Spiegel: in diesem Lauf geholt, Fassung ${arasul.version || "unbekannt"}, vom ${arasul.fetched || "unbekannt"}, Quelle ${arasul.source || "unbekannt"}`
          ),
        ]
      : []),
    "",
    t("## What is on it", "## Was darauf ist"),
    "",
    `- Docker: ${svc.docker.text}`,
    `- Ollama: ${svc.ollama.text}`,
    `- Arasul: ${svc.arasul.text}`,
    ...(site.rented
      ? [
          t(
            `- Where it stands: on the internet, ${site.reason}. Private network: ${site.network ? `${site.network.address} (${site.network.card})` : "none yet"}`,
            `- Wo es steht: im Internet, ${site.reason}. Privates Netz: ${site.network ? `${site.network.address} (${site.network.card})` : "noch keines"}`
          ),
        ]
      : []),
    ...(privateAddress && svc.arasul.state === "running"
      ? [t(`- Arasul answers only in the private network: https://${privateAddress}/`, `- Arasul antwortet nur im privaten Netz: https://${privateAddress}/`)]
      : []),
    ...(arasul?.userMoved
      ? [
          t(
            `- User: ${arasul.userMoved.to}, set up by the installer in place of ${arasul.userMoved.from}, the file carries ssh_user ${arasul.userMoved.to}`,
            `- Benutzer: ${arasul.userMoved.to}, vom Installer statt ${arasul.userMoved.from} eingerichtet, die Akte trägt ssh_user ${arasul.userMoved.to}`
          ),
        ]
      : []),
    ...(arasul?.portMoved
      ? [
          t(
            `- SSH: moved by the installer from port ${arasul.portMoved.from} to ${arasul.portMoved.to}, the file carries ssh_port ${arasul.portMoved.to}`,
            `- SSH: vom Installer von Port ${arasul.portMoved.from} auf ${arasul.portMoved.to} gelegt, die Akte trägt ssh_port ${arasul.portMoved.to}`
          ),
        ]
      : []),
    t(
      `- Kit key: ${keyRef ? `stored under ${keyRef}` : "none"}`,
      `- Kit-Schlüssel: ${keyRef ? `hinterlegt unter ${keyRef}` : "keiner"}`
    ),
    ...(startPwRef
      ? [
          t(
            `- Start password: stored under ${startPwRef}, log in with it over --admin-login`,
            `- Startpasswort: hinterlegt unter ${startPwRef}, Anmeldung damit über --admin-login`
          ),
        ]
      : []),
    "",
    t(`- Local AI (language models on the device): ${found.localAiText}`, `- Lokale KI (Sprachmodelle am Gerät): ${found.localAiText}`),
    "",
    t(`**Verdict: ${VERDICTS[found.verdict]}.** ${found.reason}.`, `**Urteil: ${VERDICTS[found.verdict]}.** ${found.reason}.`)
  );
}
lines.push(...troubleSection());
if (licenceState) {
  lines.push("", t("## Licence", "## Lizenz"), "", ...unlockLines(licenceState, { place, again: unlockCall }));
}
lines.push("", t("## Next steps", "## Nächste Schritte"), "", ...steps.map((s) => `- ${s}`));
if (purchase) lines.push("", t("## Buying Arasul", "## Arasul kaufen"), "", ...buyLines(peopleOnFile(customer), found));
lines.push(...closingLines());
console.log(lines.join("\n"));
process.exit(code);
