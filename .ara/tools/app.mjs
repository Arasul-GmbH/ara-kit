#!/usr/bin/env node
/**
 * The life of an app: create it, plan it, build it, deploy it, switch it live.
 *
 * The tool has two sides, and you recognise them by the call. Without `--device`
 * it works here on the computer, on the file under `apps/<name>/`:
 *
 *   node .ara/tools/app.mjs --app beispiel                    situation and next step
 *   node .ara/tools/app.mjs --app beispiel --new              file from the scaffold
 *   node .ara/tools/app.mjs --app beispiel --new --prozess <sheet>   the same, out of a process sheet (see process.mjs), with the plan prefilled
 *   node .ara/tools/app.mjs --device orin --app beispiel --new --prozess <sheet>   the same; who decides gets their account when exactly one on the device fits the sheet
 *   node .ara/tools/app.mjs --app beispiel --new --prozess <sheet> --erneuern   build it again from the corrected sheet, keeping the plan (only before --plan-aktiv)
 *   node .ara/tools/app.mjs --app beispiel --plan "<title>"   new plan, open
 *   node .ara/tools/app.mjs --app beispiel --plan "<title>" --meldungen 9,12   the same, for these feedback items
 *   node .ara/tools/app.mjs --app beispiel --plan-aktiv <file>
 *   node .ara/tools/app.mjs --app beispiel --plan-erledigt <file>
 *   node .ara/tools/app.mjs --app beispiel --add-pattern clients,receipts [--akte "das Haus, die Häuser"]   wire patterns in
 *   node .ara/tools/app.mjs --app beispiel --akte "<der Fall, die Fälle>"   the house's word in pattern 7
 *   node .ara/tools/app.mjs --app beispiel --formular          write the form "Neu" again from the active plan
 *   node .ara/tools/app.mjs --app beispiel --formular --bedingung <flow>=<field>   the same, and the field a stage's threshold means when several fit
 *   node .ara/tools/app.mjs --app beispiel --auswahl "Kunde: A; B"   the selection list of the form; --auswahl ohne empties it
 *   node .ara/tools/app.mjs --app beispiel --symbole [--prozess <sheet>]   pictures that fit; set one with --symbol <name>
 *   node .ara/tools/app.mjs --app beispiel --connections [--prozess <sheet>]   which services from outside the app uses
 *   with --new also: --symbol <name>, --abteilung <name>, --stufen "<a>|<b>", --bedingt "<stage>=<when>|…"
 *   with --plan-aktiv also: --keine-fragen (nobody wanted questions; the proof says so)
 *   node .ara/tools/app.mjs --app beispiel --build            package into build/, runs the tests, writes the proof of the flow
 *   node .ara/tools/app.mjs --app beispiel --test             run the tests, note the result
 *   node .ara/tools/app.mjs --app beispiel --nachweis [<folder>]   does the proof of the flow hold (.ara/knowledge/nachweis.md)
 *
 * With `--device` it addresses a device, and then that device's contract applies:
 *
 *   node .ara/tools/app.mjs --device orin --contract               what this device promises
 *   node .ara/tools/app.mjs --device orin --app beispiel --check
 *   node .ara/tools/app.mjs --device orin --app beispiel --deploy
 *   node .ara/tools/app.mjs --device orin --app beispiel --logs [--live] [--zeilen 100]   the container's log
 *   node .ara/tools/app.mjs --device orin --app beispiel --live
 *   node .ara/tools/app.mjs --device orin --app beispiel --back
 *   node .ara/tools/app.mjs --device orin --app beispiel --remove --confirm beispiel
 *   node .ara/tools/app.mjs --device orin --app beispiel --share anna   share it with an account, staging
 *   node .ara/tools/app.mjs --device orin --app beispiel --unshare anna
 *   node .ara/tools/app.mjs --device orin --konten [--json]   the names of the accounts on the device, as administrator
 *   node .ara/tools/app.mjs --device rechner --app beispiel --compose   device without Arasul
 *
 * `--check` and `--deploy` also take a folder: `--deploy <folder>` deploys a
 * package that does not come out of `apps/`.
 *
 * `--check` and `--deploy` also hold the field `agent` of `app.json` against the app. Over its
 * form the device's schema judges, and what the device has already refused the kit does not say
 * a second time. Beyond that every route it names has to exist in the backend, `GET agent`
 * included. The build puts a copy of `app.json` next to the backend so that the route can answer.
 *
 * `--check` and `--build` also report where the interface, the sentences of the backend or a
 * flow say du or dir: the device says Sie, and an app speaks like it or without address.
 *
 * For a customer device `--customer <customer>` comes along. Address and key stand
 * in the device file, not in the command: that way no device can be addressed with
 * another customer's details.
 *
 * **The kit knows exactly one path by heart, the contract.** Every other endpoint it
 * looks up there and calls only when the device names it. Limits, pack command and
 * rules for the package come out of the same answer.
 *
 * === deutsch ===
 *
 * Der Lebenslauf einer App: anlegen, planen, bauen, einspielen, live schalten.
 *
 * Das Werkzeug hat zwei Seiten, und man erkennt sie am Aufruf. Ohne `--device`
 * arbeitet es hier auf dem Rechner, an der Akte unter `apps/<name>/`:
 *
 *   node .ara/tools/app.mjs --app beispiel                    Lage und nächster Schritt
 *   node .ara/tools/app.mjs --app beispiel --new              Akte aus der Vorlage
 *   node .ara/tools/app.mjs --app beispiel --new --prozess <blatt>   dasselbe aus einem Prozessblatt (siehe process.mjs), mit vorbefülltem Plan
 *   node .ara/tools/app.mjs --device orin --app beispiel --new --prozess <blatt>   dasselbe; wer entscheidet, bekommt sein Konto, wenn am Gerät genau eines zum Blatt passt
 *   node .ara/tools/app.mjs --app beispiel --plan "<titel>"   neuer Plan, offen
 *   node .ara/tools/app.mjs --app beispiel --plan "<titel>" --meldungen 9,12   dasselbe, zu diesen Rückmeldungen
 *   node .ara/tools/app.mjs --app beispiel --plan-aktiv <datei>
 *   node .ara/tools/app.mjs --app beispiel --plan-erledigt <datei>
 *   node .ara/tools/app.mjs --app beispiel --add-pattern clients,receipts   Muster einhängen
 *   node .ara/tools/app.mjs --app beispiel --build            Paket nach build/, lässt die Tests laufen, schreibt den Nachweis des Ablaufs
 *   node .ara/tools/app.mjs --app beispiel --test             Tests laufen lassen, Ergebnis vermerken
 *   node .ara/tools/app.mjs --app beispiel --nachweis [<ordner>]   trägt der Nachweis des Ablaufs (.ara/knowledge/nachweis.de.md)
 *
 * Mit `--device` spricht es ein Gerät an, und dann gilt dessen Kontrakt:
 *
 *   node .ara/tools/app.mjs --device orin --contract               was dieses Gerät verspricht
 *   node .ara/tools/app.mjs --device orin --app beispiel --check
 *   node .ara/tools/app.mjs --device orin --app beispiel --deploy
 *   node .ara/tools/app.mjs --device orin --app beispiel --logs [--live] [--zeilen 100]   the container's log
 *   node .ara/tools/app.mjs --device orin --app beispiel --live
 *   node .ara/tools/app.mjs --device orin --app beispiel --back
 *   node .ara/tools/app.mjs --device orin --app beispiel --remove --confirm beispiel
 *   node .ara/tools/app.mjs --device orin --app beispiel --share anna   einem Konto freigeben, Teststand
 *   node .ara/tools/app.mjs --device orin --app beispiel --unshare anna
 *   node .ara/tools/app.mjs --device orin --konten [--json]   die Namen der Konten am Gerät, als Administrator
 *   node .ara/tools/app.mjs --device rechner --app beispiel --compose   Gerät ohne Arasul
 *
 * `--check` und `--deploy` nehmen auch einen Ordner: `--deploy <ordner>` spielt
 * ein Paket ein, das nicht aus `apps/` kommt.
 *
 * `--check` und `--deploy` halten auch das Feld `agent` der `app.json` gegen die App. Über seine
 * Form urteilt das Schema des Geräts, und was das Gerät schon abgewiesen hat, sagt das Kit nicht
 * ein zweites Mal. Darüber hinaus muss jede Route, die es nennt, im Backend stehen, `GET agent`
 * eingeschlossen. Der Bau legt eine Kopie der `app.json` neben das Backend, damit die Route
 * antworten kann.
 *
 * `--check` und `--build` melden auch, wo Oberfläche, Sätze des Backends oder ein Flow du oder
 * dir sagen: das Gerät siezt, und eine App redet wie das Gerät oder ohne Anrede.
 *
 * Bei einem Kundengerät kommt `--customer <kunde>` dazu. Adresse und Schlüssel
 * stehen in der Geräteakte, nicht im Befehl: damit kann kein Gerät mit den Daten
 * eines anderen Kunden angesprochen werden.
 *
 * **Das Kit kennt genau einen Pfad auswendig, den Kontrakt.** Jeden anderen
 * Endpunkt schlägt es dort nach und ruft ihn nur, wenn das Gerät ihn nennt.
 * Grenzen, Packbefehl und Regeln für das Paket kommen aus derselben Antwort.
 */

import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { dirname, join, relative, resolve, sep } from "node:path";
import { ROOT, adminSession, ensureDir, fail, helpOnly, now, parseArgs, readDevice, readState, sshArgs, today, writeFrontmatter, writeState } from "./lib/kit.mjs";
import { stopInCloud } from "./lib/cloud.mjs";
import { localized, t } from "./lib/i18n.mjs";
import { call, reason } from "./lib/arasul.mjs";
import { kiAnwenden, kiFindings, kiHints, kiSection, kiStellen, schlusssatzHinaus } from "./lib/ki.mjs";
import { einmalWiederholen, liveKonflikt, netzSatz } from "./lib/fassung.mjs";
import { connect, withContract } from "./lib/link.mjs";
import { suggestSymbol, suggestSymbols, symbolFindings, symbolFits } from "./lib/symbole.mjs";
import { catchUpLines, checkManifest, promisedFolders, summarize } from "./lib/contract.mjs";
import { ARRANGEMENT_FILE, appArrangement, arrangementFile, arrangementLines, redeployLines, releaseLines } from "./lib/appways.mjs";
import {
  NOT_IN_PACKAGE,
  PLAN_STATES,
  appPath,
  lastStand,
  listApps,
  movePlan,
  nextSteps,
  planFileName,
  readApp,
  validName,
} from "./lib/appfile.mjs";
import { REMOTE_BASE, WAS_FEHLT, composeFile, nginxConf } from "./lib/compose.mjs";
import { libraryInMirror, noteVersion, readLibrary, readSource, writeLibrary } from "./lib/marken.mjs";
import { addressFindings, addressSection, standardExempt, standardFindings, standardScope } from "./lib/standard.mjs";
import { kurzbericht } from "./lib/kurzbericht.mjs";
import { SCHRITT_AUSROLLEN, fileDigest, lines as proofLines, recordStep, restampPackage, runTests, stampPackage, verify as verifyProof } from "./lib/nachweis.mjs";
import { agentFindings } from "./lib/agentfield.mjs";
import { searchHints } from "./lib/search.mjs";
import { ABTEILUNG_VORSCHLAEGE, abteilungFindings, abteilungHints, parseAbteilung, setAbteilung } from "./lib/abteilung.mjs";
import { libraryFindings, libraryHints, librarySection, readServed } from "./lib/laufzeit.mjs";
import { leavesPackage, safeFolder, walkFiles } from "./lib/files.mjs";
import { sichtbareErsatzfunde, umlautWarnung } from "./lib/umlaute.mjs";
import { connectionFindings, describeConnections, reachLine } from "./lib/connections.mjs";
import { describePatterns } from "./lib/patterns.mjs";
import { setZeigtFreigaben, zeigtFreigabenFindings, zeigtFreigabenHints } from "./lib/tieflink.mjs";
import {
  ABSCHLUSS_STANDARD,
  abschlussFindings,
  contractThirteenFindings,
  applyAbschluss,
  applyFlowFields,
  applyRecognition,
  contractTenFindings,
  flowFieldFindings,
  weicheFindings,
  weichenImFlow,
  ausgangKennung,
  flowNameFindings,
  liefertErgebnis,
  originalProblem,
  ORIGINAL_STANDARD,
  parseAenderbar,
  parseFelder,
  applyDecisionText,
  slug as stageSlug,
  conditionalFlow,
  conditionalFlowFindings,
  startsFlow,
  testsNameFlow,
  testsCondition,
  conditionalFlowName,
  eilFlowName,
  parseAusgaengeArg,
  parseZweig,
  parseEilig,
  contractKnowsChangeText,
  leftoverScaffoldFinding,
  parseAenderungstext,
  parseArten,
  parseAusloeser,
  parseBedingt,
  parseStufen,
  parseSymbol,
  setSymbol,
  writtenNotPromised,
} from "./lib/felder.mjs";
import { APPLEDOUBLE, mirrorState, packEnv, ship } from "./lib/install.mjs";
import { startRefName } from "./lib/device.mjs";
import { hasSecret } from "./lib/secrets.mjs";
import { cleanLines, logsPath, logsWay } from "./lib/applogs.mjs";
import { contractRows, fillPath, listOf, routeRows, shareWays } from "./lib/adminways.mjs";
import { kontenMitZugang, kreisHinweis, nutztFreigaben } from "./lib/kreis.mjs";
import { addPatterns, wirablePatterns, wiringLines } from "./lib/wiring.mjs";
import { AKTE_DATEIEN, akteAusText, akteSchreiben, nenne, parseAkte } from "./lib/akte.mjs";
import { appSicht, appStaende, SICHT_DATEI, SICHT_KOPF, sichtAbweichungen, sichtAusPlan, sichtSchreiben, STAENDE_KOPF, staendeAbweichungen, staendeAusPlan, staendeSchreiben, STUFEN_DATEI, neinWege, ohneZugangAusText } from "./lib/planteile.mjs";
import { appFormular, AUSWAHL_DATEI, auswahlIstBeispiel, auswahlSchreiben, formularAbweichungen, formularAusPlan, formularSchreiben, FORMULAR_DATEI, parseAuswahl } from "./lib/formular.mjs";
import { beiNeinArt, checkSheet, deriveApp, findSheet, firstClause, onlyWhen, parseSheet, planSections, putSection, sheetDecisions, sheetServices, symbolWords } from "./lib/process.mjs";
import { entscheiderFunde, flowDerStufeIn, kontenInPlan, kontenZuordnen, planEntscheider } from "./lib/entscheider.mjs";
import { bedingungenSchreiben, bedingungFunde, bedingungImCode, bedingungPlanen, eilFunde, schwelleLesen } from "./lib/bedingung.mjs";
import { abortable, classFromFile, classify, fault, step } from "./lib/telemetry.mjs";

helpOnly(import.meta.url);
const arg = parseArgs();
if (arg.device) stopInCloud({ json: Boolean(arg.json) });
// Die Namen der Schalter stehen als Konstanten da: ein Bezeichner mit ASCII-Umschrift in einer Zeichenkette
// mit Leerraum sähe für die Umlautprüfung wie ein Wort aus.
const FLAG_AUSLOESER = "--ausloeser";
const FLAG_AENDERUNG = "--aenderungstext";
const FLAG_AENDERBAR = "--aenderbar";
const str = (v) => (typeof v === "string" ? v : null);
const TEMPLATE = join(ROOT, ".ara", "templates", "app");
const PLAN_TEMPLATE = localized(join(ROOT, ".ara", "templates", "plan.md"));

// Ohne jedes Argument die Liste der Schalter. --help beantwortet der Kopf der
// Datei, wie bei jedem Werkzeug des Kits.
if (process.argv.length <= 2) {
  console.log(
    t(
      [
        "The life of an app: create it, plan it, build it, deploy it, switch it live.",
        "",
        "On the computer:",
        "  --app <name>             which app. Alone: situation and next step",
        "  --new                    create the file from the scaffold",
        "  --prozess <sheet>        with --new: take title, stages, fields and trigger from a process sheet (id or path, --customer <customer> for a customer's) and write the plan from it; with --device, who decides gets their account when exactly one on the device fits the name in the sheet",
        '  --titel "<title>"        display name of the app, otherwise the id',
        '  --beschreibung "<line>"  what the app is for',
        "  --symbol <name>          the picture of the app, an icon name from lucide.dev (file-text). With --new it goes into the new app, without it into app.json of an existing one; --new without it picks the first suggestion",
        '  --symbole "<text>"       three icons from lucide.dev that fit a title and description, for the question in /app',
        '  --abteilung "<name>"     the department the app stands under in the store (Einkauf, Produktion, Vertrieb, Verwaltung or your own, at most 40 characters). With --new it goes into the new app, without it into app.json of an existing one',
        '  --stufen "<a>,<b>"       with --new: named approval stages of the flow, at most five',
        '  --bedingt "<a>=<when>|<b>=<when>"  with --new: stages that come only in some cases; each gets a flow of its own that the app starts only then',
        '  --weiche "<stage>=<a>,<b>|…"  with --new: a decision that is a branch (contract 16): two to five named outcomes instead of yes or no',
        '  --zweig "<stage>=<branch stage>:<outcome>|…"  with --new: a stage that comes only at one outcome of a branch',
        '  --eilig "<stage>=<word>:<minutes>|…"  with --new: urgent cases ("bei Notfall sofort") get a twin flow with a shorter deadline',
        '  --auswahl "<title>: <a>; <b>"  the selection list of the form "Neu"; --auswahl ohne empties it (the scaffold\'s sample companies go)',
        "  --arten <a>,<b>          with --new: kinds of the flow, autonom and/or ergebnis_bestaetigen",
        `  ${FLAG_AUSLOESER} "<list>"     with --new: triggers, hand, zeitplan:<five fields>, ereignis:<name>`,
        '  --felder "<a>,<b>"       with --new: what the device reads out of a document, shown in the approval (at most ten)',
        `  ${FLAG_AENDERBAR} "<a>"        with --new: which of those fields a person may change in the approval, or "keine"`,
        "  --original <path>        with --new: the document the approval shows on the left, relative to the app",
        '  --plan "<title>"         new plan file under plans/offen/',
        "  --meldungen <a>,<b>      with --plan: the feedback items it implements, so /feedback can close it afterwards",
        "  --plan-aktiv <file>      plan from open to active, at most one",
        "  --keine-fragen           with --plan-aktiv: the human wanted no questions, the plan carries assumptions; the proof says so",
        "  --plan-erledigt <file>   plan from active to done",
        '  --connections "<text>"   which outside services and research a description names, in plain words. With --prozess <sheet> instead of the text: only what the sheet names as a service',
        '  --patterns "<text>"      which ready-made pattern a description matches, with its sheet',
        "  --add-pattern <a>,<b>    wire patterns into the app: files, migrations, server.mjs and pages (documents, extract, clients, receipts, history, datev)",
        "  --build                  build the package, result under build/. Needs an active plan. Runs the tests and writes the proof of the flow (nachweis.json) into the package",
        "  --test                   run the app's tests and note the result in the app's proof",
        "  --nachweis [<folder>]    does the proof of the flow hold? Without a folder the app and its build, with one a package as the device would judge it (--json for the codes)",
        "  --no-plan                with --build: build without an active plan, on purpose",
        "",
        "On the device:",
        "  --device <name>          which device (only needed when there are several)",
        "  --customer <customer>    for a customer device",
        "  --contract               fetch the device's contract and check it",
        "  --check [<folder>]       check app.json against this device's contract",
        "  --deploy [<folder>]      pack and deploy, always rolls into staging",
        `  ${FLAG_AENDERUNG} "<text>"  with --deploy: a few sentences on what is new in this version, 1 to 1000 characters`,
        "  --status                 which version stands in staging, which is live",
        "  --logs [--live]          the last lines of the app's container, staging or with --live the live one",
        "  --zeilen <n>             with --logs: how many lines, the contract says the limit",
        "  --live                   switch staging live",
        "  --back                   back to the previous live version",
        "  --remove --confirm <id>  remove the app, with containers and volumes",
        "  --konten                 the names of the accounts on the device, as administrator (--json)",
        "  --share <account>        share the app with an account, as administrator",
        "  --stand test|live        with --share: which slot, otherwise test",
        "  --unshare <account>      take the share back",
        "  --password-ref <name>    with --share: the stored entry for the login, otherwise the start password",
        "  --login-user <name>      with --share: the administrator who logs in, otherwise the device's default",
        "  --code-stdin             with --share: the code of the second factor from the first line of the input; at a terminal the kit asks",
        "  --compose                set it up on a device without Arasul",
        "  --port <number>          port on the device for --compose, otherwise 8080",
        "  --base <url>             a different address from the file (api_base, otherwise address)",
        "  --insecure               accept a self-signed certificate",
        "  --verbose                with --check and --deploy: the whole report, with the rules of the contract",
        "  --json                   output for the evaluation",
      ].join("\n"),
      [
        "Der Lebenslauf einer App: anlegen, planen, bauen, einspielen, live schalten.",
        "",
        "Am Rechner:",
        "  --app <name>             welche App. Allein: Lage und nächster Schritt",
        "  --new                    Akte aus der Vorlage anlegen",
        "  --prozess <blatt>        mit --new: Titel, Stufen, Felder und Auslöser aus einem Prozessblatt nehmen (Kennung oder Pfad, --customer <kunde> bei einem Kundenblatt) und den Plan daraus schreiben; mit --device bekommt, wer entscheidet, sein Konto, wenn am Gerät genau eines zum Namen im Blatt passt",
        '  --titel "<titel>"        Anzeigename der App, sonst die Kennung',
        '  --beschreibung "<satz>"  wozu die App da ist',
        "  --symbol <name>          das Bild der App, ein Bildname von lucide.dev (file-text). Mit --new in die neue App, ohne in die app.json einer bestehenden; --new ohne nimmt den ersten Vorschlag",
        '  --symbole "<text>"       drei Bilder von lucide.dev, die zu Titel und Beschreibung passen, für die Frage in /app',
        '  --abteilung "<name>"     die Abteilung, unter der die App im Store steht (Einkauf, Produktion, Vertrieb, Verwaltung oder eine eigene, höchstens 40 Zeichen). Mit --new in die neue App, ohne in die app.json einer bestehenden',
        '  --stufen "<a>,<b>"       mit --new: benannte Freigabestufen des Flows, höchstens fünf',
        '  --bedingt "<a>=<wann>|<b>=<wann>"  mit --new: Stufen, die nur in manchen Fällen kommen; jede bekommt einen eigenen Flow, den die App nur dann startet',
        '  --weiche "<Stufe>=<a>,<b>|…"  mit --new: eine Entscheidung, die eine Weiche ist (Kontrakt 16): zwei bis fünf benannte Ausgänge statt Ja oder Nein',
        '  --zweig "<Stufe>=<Stufe der Weiche>:<Ausgang>|…"  mit --new: eine Stufe, die nur an einem Ausgang einer Weiche kommt',
        '  --eilig "<Stufe>=<Wort>:<Minuten>|…"  mit --new: eilige Fälle („bei Notfall sofort“) bekommen einen Zwillingsflow mit kürzerer Frist',
        '  --auswahl "<Titel>: <a>; <b>"  die Auswahlliste des Formulars „Neu“; --auswahl ohne leert sie (die Beispielfirmen der Vorlage gehen)',
        "  --arten <a>,<b>          mit --new: Arten des Flows, autonom und/oder `ergebnis_bestaetigen`",
        `  ${FLAG_AUSLOESER} "<liste>"    mit --new: Auslöser, hand, zeitplan:<fünf Felder>, ereignis:<name>`,
        '  --felder "<a>,<b>"       mit --new: was das Gerät aus einem Dokument liest und die Freigabe zeigt (höchstens zehn)',
        `  ${FLAG_AENDERBAR} "<a>"        mit --new: welche dieser Felder ein Mensch in der Freigabe ändern darf, oder "keine"`,
        "  --original <pfad>        mit --new: das Dokument, das die Freigabe links zeigt, relativ zur App",
        '  --plan "<titel>"         neue Plandatei unter plans/offen/',
        "  --meldungen <a>,<b>      mit --plan: die Rückmeldungen, die er umsetzt, damit /feedback ihn danach abschließt",
        "  --plan-aktiv <datei>     Plan von offen nach aktiv, höchstens einer",
        "  --keine-fragen           mit --plan-aktiv: der Mensch wollte keine Fragen, der Plan trägt Annahmen; der Nachweis sagt es",
        "  --plan-erledigt <datei>  Plan von aktiv nach erledigt",
        '  --connections "<text>"   welche Dienste und Recherche von außen eine Beschreibung nennt, in einfachen Worten. Mit --prozess <blatt> statt des Textes: nur was das Blatt als Dienst nennt',
        '  --patterns "<text>"      zu welchem fertigen Muster eine Beschreibung passt, mit seinem Blatt',
        "  --add-pattern <a>,<b>    Muster in die App einhängen: Dateien, Migrationen, server.mjs und Seiten (documents, extract, clients, receipts, history, datev)",
        "  --build                  Paket bauen, Ergebnis unter build/. Braucht einen aktiven Plan. Lässt die Tests laufen und schreibt den Nachweis des Ablaufs (nachweis.json) ins Paket",
        "  --test                   die Tests der App laufen lassen und das Ergebnis im Nachweis der App vermerken",
        "  --nachweis [<ordner>]    trägt der Nachweis des Ablaufs? Ohne Ordner die App und ihr Bau, mit Ordner ein Paket, wie das Gerät es beurteilte (--json für die Codes)",
        "  --no-plan                mit --build: ohne aktiven Plan bauen, bewusst",
        "",
        "Am Gerät:",
        "  --device <name>          welches Gerät (nur nötig, wenn es mehrere gibt)",
        "  --customer <kunde>       bei einem Kundengerät",
        "  --contract               den Kontrakt des Geräts holen und prüfen",
        "  --check [<ordner>]       app.json gegen den Kontrakt dieses Geräts prüfen",
        "  --deploy [<ordner>]      packen und einspielen, rollt immer in den Teststand",
        `  ${FLAG_AENDERUNG} "<text>"  mit --deploy: ein paar Sätze, was in dieser Version neu ist, 1 bis 1000 Zeichen`,
        "  --status                 welche Version steht im Teststand, welche live",
        "  --logs [--live]          die letzten Zeilen des Containers der App, im Teststand oder mit --live live",
        "  --zeilen <n>             mit --logs: wie viele Zeilen, die Grenze nennt der Kontrakt",
        "  --live                   den Teststand live schalten",
        "  --back                   auf die vorige Live-Version zurück",
        "  --remove --confirm <id>  App entfernen, samt Containern und Volumen",
        "  --konten                 die Namen der Konten am Gerät, als Administrator (--json)",
        "  --share <konto>          die App einem Konto freigeben, als Administrator",
        "  --stand test|live        mit --share: welcher Stand, sonst test",
        "  --unshare <konto>        die Freigabe zurücknehmen",
        "  --password-ref <name>    mit --share: der Eintrag für die Anmeldung, sonst das Startpasswort",
        "  --login-user <name>      mit --share: der Administrator, der sich anmeldet, sonst die Vorgabe des Geräts",
        "  --code-stdin             mit --share: der Code des zweiten Faktors aus der ersten Zeile der Eingabe; am Terminal fragt das Kit",
        "  --compose                auf einem Gerät ohne Arasul aufsetzen",
        "  --port <nummer>          Port am Gerät für --compose, sonst 8080",
        "  --base <url>             andere Adresse als die aus der Akte (api_base, sonst address)",
        "  --insecure               ein selbst ausgestelltes Zertifikat annehmen",
        "  --verbose                mit --check und --deploy: der ganze Bericht, mit den Regeln des Kontrakts",
        "  --json                   Ausgabe für die Auswertung",
      ].join("\n")
    )
  );
  process.exit(0);
}

// Eine Angabe ohne Wert ist ein Tippfehler, kein Wunsch. Das faellt auf, bevor
// irgendein Geraet angesprochen wird. `--check` und `--deploy` fehlen hier: sie
// duerfen ohne Ordner stehen, dann gilt der Bau der App aus `--app`.
for (const [name, value] of [
  ["app", arg.app],
  ["plan", arg.plan],
  ["meldungen", arg.meldungen],
  ["plan-aktiv", arg["plan-aktiv"]],
  ["plan-erledigt", arg["plan-erledigt"]],
  ["titel", arg.titel],
  ["prozess", arg.prozess],
  ["zeilen", arg.zeilen],
]) {
  if (value === true) {
    fail(
      t(
        `--${name} needs a value: --${name} <${name === "app" ? "name" : "value"}>.`,
        `--${name} braucht eine Angabe: --${name} <${name === "app" ? "name" : "wert"}>.`
      )
    );
  }
}

if (arg.prozess !== undefined && !arg.new && arg.connections === undefined && arg.symbole === undefined) {
  fail(t("--prozess belongs to --new: --app <name> --new --prozess <sheet>.", "--prozess gehört zu --new: --app <name> --new --prozess <blatt>."));
}

if (arg.connections !== undefined) {
  // Mit einem Prozessblatt gilt, was das Blatt als Dienst nennt, und sonst nichts: ein Wort wie "Mail"
  // in einem Satz macht keinen Dienst.
  if (arg.prozess !== undefined) {
    if (arg.prozess === true) fail(t("--prozess needs a value: --prozess <sheet>.", "--prozess braucht eine Angabe: --prozess <blatt>."));
    const gesehen = readSheet(arg.prozess).sheet;
    const dienste = sheetServices(gesehen);
    console.log(
      dienste.answered
        ? dienste.text
        : t(
            "The process sheet does not say yet whether the process calls on anything outside the device. Ask once (a mail provider, a tax portal, a bank, a lookup on the internet), write the answer into the sheet under \"Outside services\", then run this again. Nothing is suggested from words.",
            "Das Prozessblatt sagt noch nicht, ob der Ablauf etwas außerhalb des Geräts in Anspruch nimmt. Frag einmal (Mail-Anbieter, Steuerportal, Bank, Nachschlagen im Internet), schreib die Antwort unter „Dienste von außen“ ins Blatt, dann noch einmal. Aus Wörtern wird nichts vorgeschlagen."
          )
    );
    process.exit(0);
  }
  if (arg.connections === true) fail(t('--connections needs the description: --connections "<text>".', '--connections braucht die Beschreibung: --connections "<text>".'));
  console.log(describeConnections(arg.connections));
  process.exit(0);
}

// Drei Bilder zur Wahl: die Frage nach dem Symbol in `/app` legt sie vor, mit freier Antwort daneben.
if (arg.symbole !== undefined) {
  if (arg.symbole === true && arg.prozess === undefined) fail(t('--symbole needs the title and description: --symbole "<text>", or --prozess <sheet>.', '--symbole braucht Titel und Beschreibung: --symbole "<text>", oder --prozess <blatt>.'));
  // Mit einem Prozessblatt dieselben Worte wie bei --new --prozess: beide Werkzeuge nennen dasselbe Bild zuerst.
  if (arg.prozess === true) fail(t("--prozess needs a value: --prozess <sheet>.", "--prozess braucht eine Angabe: --prozess <blatt>."));
  const gelesen = arg.prozess === undefined ? null : readSheet(arg.prozess);
  const vorschlaege = gelesen
    ? suggestSymbols(...sheetSymbolTexts(typeof arg.app === "string" ? arg.app : "", gelesen))
    : suggestSymbols(String(arg.symbole));
  const sicher = gelesen ? symbolFits(...sheetSymbolTexts(typeof arg.app === "string" ? arg.app : "", gelesen)) : symbolFits(String(arg.symbole));
  console.log(
    [
      t("Three pictures for the sidebar, the closest first:", "Drei Bilder für die Seitenleiste, das naheliegende zuerst:"),
      ...vorschlaege.map((name, i) => `  ${i + 1}. ${name}   https://lucide.dev/icons/${name}`),
      ...(sicher
        ? []
        : [
            t(
              "None of them is sure: no word points to a picture, at most a general office word like order or case. Look for one that fits the thing itself.",
              "Keines davon ist sicher: kein Wort zeigt auf ein Bild, höchstens ein allgemeines Bürowort wie Auftrag oder Vorgang. Such eines, das zur Sache selbst passt."
            ),
          ]),
      t(
        "Another one: any name from https://lucide.dev/icons, small letters with hyphens. It goes in with --symbol <name>.",
        "Ein anderes: jeder Name von https://lucide.dev/icons, klein und mit Bindestrichen. Hinein mit --symbol <name>."
      ),
    ].join("\n")
  );
  process.exit(0);
}

if (arg.patterns !== undefined) {
  if (arg.patterns === true) fail(t('--patterns needs the description: --patterns "<text>".', '--patterns braucht die Beschreibung: --patterns "<text>".'));
  console.log(describePatterns(arg.patterns));
  process.exit(0);
}

// --- Welche App -------------------------------------------------------------

/**
 * Ohne Angabe gilt die Reihenfolge des Grundrisses: der Merker, dann die
 * vorhandenen Akten. Gibt es genau eine, wird nicht gefragt; gibt es mehrere,
 * wird nicht geraten.
 */
function whichApp() {
  const named = str(arg.app);
  if (named) return named;
  const apps = listApps();
  const state = readState();
  if (state.app && apps.includes(state.app)) return state.app;
  if (apps.length === 1) return apps[0];
  return null;
}

const DEVICE_ACTIONS = ["contract", "check", "deploy", "status", "logs", "live", "back", "remove", "compose", "share", "unshare", "konten"];
const wantsDevice = DEVICE_ACTIONS.some((name) => arg[name] !== undefined);

// --- Am Rechner: die Akte ----------------------------------------------------

/**
 * Ohne `--titel` steht im Flow, in der Oberfläche und in der Beschreibung der Name der App, nicht
 * ihre Kennung: `probe-cockpit-1120` wird „Probe Cockpit 1120“. Besser ist ein eigener Titel.
 */
function readableTitle(id) {
  const words = String(id).split(/[-_]+/).filter(Boolean);
  return words.length ? words.map((w) => w[0].toUpperCase() + w.slice(1)).join(" ") : String(id);
}

/** Eine Textdatei aus der Vorlage, mit den Werten dieser App darin. */
function fill(text, values) {
  return text.replace(/\{\{([a-z]+)\}\}/g, (whole, key) => (key in values ? values[key] : whole));
}

// Was Platzhalter tragen darf. Eine Datei, die hier fehlt, wandert unveraendert
// mit, und ein `{{name}}` darin bliebe stehen: `.tsx` fehlte bis E13, und die
// Oberflaeche der Vorlage hiess in jeder neuen App "{{name}}".
const TEXT_FILE = /\.(json|md|css|js|jsx|mjs|ts|tsx|sql|html|conf|txt)$|^Dockerfile$|^\.gitignore$/;

/** Die Vorlage in den Ordner der App kopieren, Platzhalter ersetzt. */
function copyTemplate(from, to, values) {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    // Was in der Vorlage einmal gebaut wurde, gehört nicht in eine neue App.
    if (entry.name === "node_modules" || entry.name === "dist") continue;
    const source = join(from, entry.name);
    const target = join(to, entry.name);
    if (entry.isDirectory()) {
      copyTemplate(source, target, values);
      continue;
    }
    if (TEXT_FILE.test(entry.name)) {
      // In einer JSON-Datei steht der Wert in Anführungszeichen: ein " oder \ darin bräche die Datei,
      // und die App bliebe halb angelegt (Fremdtest 2, Beschreibung aus einem Prozessblatt).
      const wert = entry.name.endsWith(".json")
        ? Object.fromEntries(Object.entries(values).map(([k, v]) => [k, JSON.stringify(String(v)).slice(1, -1)]))
        : values;
      writeFileSync(target, fill(readFileSync(source, "utf8"), wert));
    } else {
      cpSync(source, target);
    }
  }
}

/**
 * Die Worte, aus denen das Symbol einer App aus einem Prozessblatt kommt, für `--new --prozess` und
 * `--symbole --prozess` gleich (Fremdtest 5: die beiden nannten verschiedene Bilder zuerst). Kennung,
 * Titel und Beschreibung zählen dreifach, dann die Worte des Blattes.
 */
function sheetSymbolTexts(name, sheet, { titel = sheet.derived.titel, beschreibung = sheet.derived.beschreibung } = {}) {
  return [name, titel, beschreibung, ...symbolWords(sheet.sheet)];
}

/** Das Blatt zu `--prozess`: gefunden, vollständig, und was sich daraus ableitet. */
function readSheet(ref) {
  const customer = typeof arg.customer === "string" ? arg.customer : null;
  const path = findSheet(String(ref), customer);
  if (!path) {
    fail(
      t(
        `No process sheet "${ref}"${customer ? ` for ${customer}` : ""}. Look: node .ara/tools/process.mjs --list${customer ? ` --customer ${customer}` : ""}`,
        `Kein Prozessblatt „${ref}“${customer ? ` bei ${customer}` : ""}. Nachsehen: node .ara/tools/process.mjs --list${customer ? ` --customer ${customer}` : ""}`
      )
    );
  }
  const sheet = parseSheet(path);
  const gaps = checkSheet(sheet).filter((f) => f.level === "error");
  if (gaps.length) {
    fail(
      t(
        `The process sheet ${relative(ROOT, path)} has ${gaps.length} gaps, so no app is derived from it yet:\n- ${gaps.map((g) => g.message).join("\n- ")}\nFinish it with /process, then --new --prozess again.`,
        `Das Prozessblatt ${relative(ROOT, path)} hat ${gaps.length} Lücken, daraus wird noch keine App abgeleitet:\n- ${gaps.map((g) => g.message).join("\n- ")}\nSchließ sie mit /process, dann noch einmal --new --prozess.`
      )
    );
  }
  return { sheet, path, derived: deriveApp(sheet) };
}

/**
 * Vor `--new --prozess --erneuern`: die bestehende App darf neu entstehen, wenn sie noch keinen aktiven Plan hat
 * (dann steht nur, was das Kit aus dem Blatt schrieb, und der Plan). Sie wandert in einen Ordner unter tmp, aus dem
 * danach `plans/` zurückkommt. Zurück kommt dieser Ordner.
 */
function appZumErneuern(name) {
  const dir = appPath(name);
  if (arg.prozess === undefined) fail(t("--erneuern needs --prozess <sheet>: the app is built again from the corrected sheet.", "--erneuern braucht --prozess <blatt>: die App entsteht neu aus dem berichtigten Blatt."));
  if (!existsSync(dir)) fail(t(`The app ${name} does not exist yet; --new --prozess without --erneuern creates it.`, `Die App ${name} gibt es noch nicht; --new --prozess ohne --erneuern legt sie an.`));
  const aktiv = join(dir, "plans", "aktiv");
  if ((existsSync(aktiv) && readdirSync(aktiv).some((f) => f.endsWith(".md"))) || existsSync(join(dir, "build"))) {
    fail(
      t(
        `The app ${name} already has an active plan or a build: code of the app may stand in it, and building it again would lose that. Correct the place by hand (flows/, backend/kern/weiter.mjs), then --build.`,
        `Die App ${name} hat schon einen aktiven Plan oder einen Bau: darin kann Code der App stehen, und neu bauen verlöre ihn. Berichtige die Stelle von Hand (flows/, backend/kern/weiter.mjs), dann --build.`
      )
    );
  }
  const alt = mkdtempSync(join(tmpdir(), `ara-erneuern-${name}-`));
  cpSync(dir, alt, { recursive: true });
  rmSync(dir, { recursive: true, force: true });
  // Hält das Anlegen an, kommt die alte App zurück, statt verloren zu sein.
  process.on("exit", () => {
    if (existsSync(alt) && !existsSync(dir)) cpSync(alt, dir, { recursive: true });
    if (existsSync(alt)) rmSync(alt, { recursive: true, force: true });
  });
  return alt;
}

function createApp(name) {
  if (!validName(name)) {
    fail(
      t(
        `The id "${name}" does not fit: lower case letters, digits and hyphens, nothing else.\n` +
          "It stands later in the app's path on the device and in the name of its container.",
        `Die Kennung "${name}" passt nicht: Kleinbuchstaben, Ziffern und Bindestriche, sonst nichts.\n` +
          "Sie steht später im Pfad der App am Gerät und im Namen ihres Containers."
      )
    );
  }
  const dir = appPath(name);
  // Ein Prozessblatt gibt die Angaben, die der Mensch nicht selbst nennt: was er sagt, gilt.
  const sheet = arg.prozess === undefined ? null : readSheet(arg.prozess);
  if (sheet) for (const [key, value] of Object.entries(sheet.derived)) if (arg[key] === undefined) arg[key] = value;
  if (existsSync(dir)) {
    fail(
      t(
        `The app ${name} already exists: ${relative(ROOT, dir)}. Look at it with --app ${name}.`,
        `Die App ${name} gibt es schon: ${relative(ROOT, dir)}. Ansehen mit --app ${name}.`
      )
    );
  }
  if (!existsSync(TEMPLATE)) {
    fail(t(`The scaffold is missing: ${relative(ROOT, TEMPLATE)}`, `Die Vorlage fehlt: ${relative(ROOT, TEMPLATE)}`));
  }

  // Die Felder von Kontrakt 8 werden geprueft, bevor irgendetwas angelegt wird: eine Angabe, die
  // nicht passt, soll keine halbe App hinterlassen.
  const fields = {};
  for (const [flag, parse, key] of [
    ["stufen", parseStufen, "stufen"],
    ["arten", parseArten, "arten"],
    ["ausloeser", parseAusloeser, "ausloeser"],
  ]) {
    if (arg[flag] === undefined) continue;
    if (arg[flag] === true) fail(t(`--${flag} needs a value.`, `--${flag} braucht eine Angabe.`));
    const parsed = parse(arg[flag]);
    if (parsed.error) fail(parsed.error);
    fields[key] = parsed[key];
  }
  if (arg.bedingt !== undefined) {
    if (arg.bedingt === true) fail(t('--bedingt needs a value: --bedingt "<stage>=<when>".', '--bedingt braucht eine Angabe: --bedingt "<Stufe>=<wann>".'));
    const parsed = parseBedingt(arg.bedingt, fields.stufen ?? []);
    if (parsed.error) fail(parsed.error);
    fields.bedingt = parsed.bedingt;
  }
  // Kontrakt 16: Weichen mit benannten Ausgängen, Stufen an einem Zweig, und eilige Fälle mit kürzerer Frist.
  for (const [flag, parse, key] of [
    ["weiche", parseAusgaengeArg, "ausgaenge"],
    ["zweig", parseZweig, "zweig"],
    ["eilig", parseEilig, "eilig"],
  ]) {
    if (arg[flag] === undefined) continue;
    if (arg[flag] === true) fail(t(`--${flag} needs a value.`, `--${flag} braucht eine Angabe.`));
    const parsed = parse(arg[flag]);
    if (parsed.error) fail(parsed.error);
    fields[key] = parsed[key];
  }
  // Die Erkennung (Kontrakt 10): Felder, welche davon änderbar sind, und das Original links.
  for (const flag of ["aenderbar", "original"]) {
    if (arg[flag] !== undefined && arg.felder === undefined) {
      fail(t(`--${flag} needs --felder: it says something about the fields the device reads.`, `--${flag} braucht --felder: es sagt etwas über die Felder, die das Gerät liest.`));
    }
  }
  if (arg.felder !== undefined) {
    if (arg.felder === true) fail(t("--felder needs a value.", "--felder braucht eine Angabe."));
    const parsed = parseFelder(arg.felder);
    if (parsed.error) fail(parsed.error);
    fields.felder = parsed.felder;
    if (arg.aenderbar === true) fail(t(`${FLAG_AENDERBAR} needs a value.`, `${FLAG_AENDERBAR} braucht eine Angabe.`));
    const aenderbar = arg.aenderbar === undefined ? { aenderbar: [] } : parseAenderbar(arg.aenderbar, fields.felder);
    if (aenderbar.error) fail(aenderbar.error);
    fields.aenderbar = aenderbar.aenderbar;
    if (arg.original === true) fail(t("--original needs a path.", "--original braucht einen Pfad."));
    fields.original = arg.original === undefined ? ORIGINAL_STANDARD : String(arg.original).trim();
    const problem = originalProblem(fields.original);
    if (problem) fail(problem);
  }

  const titel = str(arg.titel) || readableTitle(name);
  const beschreibung =
    str(arg.beschreibung) || t(`${titel}, built with the Ara-Kit.`, `${titel}, gebaut mit dem Ara-Kit.`);
  // Jede App hat ein Symbol: ohne `--symbol` wählt das Kit eines aus den Worten der App und sagt es.
  if (arg.symbol === true) fail(t("--symbol needs a value.", "--symbol braucht eine Angabe."));
  // Kommt die App aus einem Prozessblatt, wählt das Kit nach dessen Worten (Titel, Ziel, Papiere, Schritte).
  const symbolTexte = sheet ? sheetSymbolTexts(name, sheet, { titel, beschreibung }) : [name, titel, beschreibung];
  const wunsch = arg.symbol === undefined ? null : parseSymbol(arg.symbol, ...symbolTexte);
  if (wunsch?.error) fail(wunsch.error);
  fields.symbol = wunsch?.symbol ?? suggestSymbol(...symbolTexte);
  // Die Abteilung (Kontrakt 15) ist freiwillig: ohne `--abteilung` steht keine in app.json.
  const abteilungWunsch = arg.abteilung === undefined ? null : parseAbteilung(arg.abteilung);
  if (abteilungWunsch?.error) fail(abteilungWunsch.error);
  // `marken` nennt die Fassung des Designsystems, auf der die App steht
  // (Kontrakt 4, freiwillig). Hier steht die der Vorlage; liegt ein Spiegel
  // vor, wird sie gleich darauf berichtigt.
  // Aus dem Prozessblatt: wer entscheidet, worauf es sich stützt, was bei Nein geschieht, und wer einen Fall anstößt.
  const blatt = sheet ? { entscheidungen: sheetDecisions(sheet.sheet), anstoss: sheet.sheet.trigger.who ?? "" } : null;
  const scaffoldLibrary = readLibrary(join(TEMPLATE, "frontend", "src", "marken"));
  copyTemplate(TEMPLATE, dir, {
    id: name,
    name: titel,
    beschreibung,
    datum: today(),
    marken: scaffoldLibrary?.fassung || "",
    rollen: readmeRollen(fields, blatt),
    ausprobieren: readmeAusprobieren(name, fields, blatt),
  });
  for (const state of ["offen", "aktiv", "erledigt"]) ensureDir(join(dir, "plans", state));
  // Was das Blatt ausdrücklich ausschließt, steht in der README unter „Was sie nicht kann“, nicht die Zeile der Vorlage.
  const ausgeschlossen = sheet ? sheet.sheet.text("excluded").replace(/^\s*[-*]\s+/gm, "").replace(/\s+/g, " ").trim() : "";
  if (ausgeschlossen) {
    const readmeFile = join(dir, "README.md");
    const readme = readFileSync(readmeFile, "utf8");
    writeFileSync(readmeFile, readme.replace(/^- Hier trägt man ein, was ausdrücklich nicht dazugehört\.$/m, () => `- Nach dem Prozessblatt gehört nicht dazu: ${ausgeschlossen}`));
  }

  // Die Felder von Kontrakt 8: Symbol in app.json, Arten, Auslöser und Stufen im Kopf des Flows.
  if (fields.symbol) {
    const manifestFile = join(dir, "app.json");
    const written = setSymbol(JSON.parse(readFileSync(manifestFile, "utf8")), fields.symbol);
    writeFileSync(manifestFile, `${JSON.stringify(written, null, 2)}\n`);
  }
  if (abteilungWunsch) {
    const manifestFile = join(dir, "app.json");
    writeFileSync(manifestFile, `${JSON.stringify(setAbteilung(JSON.parse(readFileSync(manifestFile, "utf8")), abteilungWunsch.abteilung), null, 2)}\n`);
  }
  // Hat die Vorlage eine Seite Freigaben, die `?freigabe=<nummer>` öffnet, sagt die App es dem Gerät (Kontrakt 12).
  const zeigtFreigaben = existsSync(join(dir, "frontend", "src", "seiten", "freigaben.tsx"));
  if (zeigtFreigaben) {
    const manifestFile = join(dir, "app.json");
    writeFileSync(manifestFile, `${JSON.stringify(setZeigtFreigaben(JSON.parse(readFileSync(manifestFile, "utf8"))), null, 2)}\n`);
  }
  // In welchem Flow eine Stufe entscheidet: die Stufen, die immer kommen, in `freigabe`, jede andere in ihrem eigenen.
  const flowDerStufe = (stufe) =>
    (fields.stufen ?? []).some((x) => x.name === stufe) ? "freigabe" : conditionalFlowName((fields.bedingt ?? []).find((e) => e.stufe.name === stufe)?.stufe.bezeichnung || stufe);
  if (fields.arten || fields.ausloeser || fields.stufen || fields.felder || fields.bedingt) {
    const flowFile = join(dir, "flows", "freigabe.md");
    // Liefert der Flow ein Ergebnis, übergibt das Gerät es nach der letzten Stufe an die Route des Backends.
    fields.abschluss = liefertErgebnis(fields) ? ABSCHLUSS_STANDARD : null;
    // Nennt das Blatt die Entscheidungen, behält jede Stufe ihren Schritt, auch neben der Erkennung (Fremdtest 7 nach PR 141).
    fields.ausBlatt = Boolean(blatt?.entscheidungen.length);
    const geruest = readFileSync(flowFile, "utf8");
    writeFileSync(flowFile, applyAbschluss(applyRecognition(applyFlowFields(geruest, fields), fields), { route: fields.abschluss }));
    // Eine Stufe, die nur manchmal kommt, ist ein Flow für sich: der Flow `freigabe` kennt keine Bedingung.
    const weiterDatei = join(dir, "backend", "kern", "weiter.mjs");
    const serverDatei = join(dir, "backend", "server.mjs");
    const entscheidungZu = (name) => blatt?.entscheidungen.find((e) => stageSlug(e.stufe) === name) ?? null;
    // An einer Weiche gibt es seit Kontrakt 17 keinen Knopf „Ablehnen“, wenn keiner ihrer Ausgänge ein Nein ist (J65): ihr
    // Nein ist „ohne“, es führt nirgends hin, und das Board bekommt dafür keine Spalte (Fremdtest 12 nach K35: „Ablehnen“
    // neben „Hausmeister“ und „Handwerker“, und die Karte stand danach in einer Klärung, die etwas anderes meinte).
    const weicheOhneNein = (e) => Boolean(e?.ausgaenge?.length) && !e.ausgaenge.some((a) => a.nein);
    // Heißt ein Ausgang wie „Ablehnen“, ist er ein Knopf wie die anderen und gilt als Nein (`nein` aus dem Blatt): „ausgang:<kennung>“.
    const neinAusgang = (e) => e?.ausgaenge?.find((a) => a.nein) ?? null;
    const artVon = (e) => (neinAusgang(e) ? `ausgang:${neinAusgang(e).kennung}` : weicheOhneNein(e) ? "ohne" : beiNeinArt(e?.beiNein));
    const neinZeile = (flow, beiNein, e = null) => {
      const art = e ? artVon(e) : beiNeinArt(beiNein);
      const satz = neinAusgang(e)
        ? `der Ausgang „${neinAusgang(e).wort}“ ist ein Knopf wie die anderen und gilt als Nein, danach ${neinAusgang(e).weiter}`
        : weicheOhneNein(e)
          ? `${String(beiNein ?? "").replace(/\s+/g, " ").trim() || "nicht gesagt"}; an dieser Weiche gibt es keinen Knopf Ablehnen, nur ihre Ausgänge`
          : String(beiNein ?? "").replace(/\s+/g, " ").trim() || "nicht gesagt";
      return `  ${flow}: "${art}", // Bei Nein laut Blatt: ${satz}. "abgelehnt": der Vorgang ist abgelehnt; "klaeren": er geht zurück in Arbeit und wird neu eingereicht; "genehmigt": das Ja davor gilt weiter; "ausgang:<kennung>": das Nein wählt diesen Ausgang; "ohne": es gibt kein Nein.`;
    };
    const bedingte = [];
    for (const eintrag of fields.bedingt ?? []) {
      const zeitpunkt = entscheidungZu(eintrag.stufe.name)?.zeitpunkt ?? null;
      // Am Zweig einer Weiche: nach deren Flow, an genau diesem Ausgang (Kontrakt 16).
      const z = fields.zweig?.[eintrag.stufe.name] ?? null;
      const zweig = z
        ? { nach: flowDerStufe(z.stufe), ausgang: z.ausgang, wort: z.wort, andere: (fields.ausgaenge?.[z.stufe] ?? []).map((w) => stageSlug(w)).filter((k) => k !== z.ausgang) }
        : null;
      const eigener = conditionalFlow(geruest, eintrag, { zeitpunkt, zweig });
      writeFileSync(join(dir, "flows", `${eigener.name}.md`), eigener.text);
      bedingte.push(eigener.name);
      // Wo die Bedingung hingehört, steht in der Datei selbst. Liest das Kit sie aus Feld und Schwelle, schreibt es
      // sie mit --plan-aktiv selbst, sobald das Formular steht; sonst hält der Bau an, bis sie da ist.
      if (existsSync(weiterDatei)) {
        const text = readFileSync(weiterDatei, "utf8");
        const schwelle = schwelleLesen(eintrag.bedingung);
        const amZweig = zweig ? ` Am Zweig der Weiche: nach ${zweig.nach}, nur am Ausgang „${zweig.wort}“ (ausgang === "${zweig.ausgang}").` : "";
        const zeile = `  // ${eigener.name}: kommt ${onlyWhen(eintrag.bedingung, { de: true })}${zeitpunkt ? `, ${zeitpunkt}` : ""}. Noch zu schreiben, mit Test in test/.${amZweig}${schwelle ? ` Das Kit schreibt sie mit --plan-aktiv selbst, sobald das Formular ein Feld vom Typ ${schwelle.euro ? "Betrag" : "Zahl"} dafür hat.` : ""} Entsteht der Wert erst nach dem Einreichen, bleibt sein Feld frei und wird am genehmigten Vorgang nachgetragen.${/euro|€|\beur\b|betrag|kosten|preis/i.test(eintrag.bedingung) ? " Beträge stehen in angaben in Cent: 5.000 Euro sind 500000." : ""}`;
        writeFileSync(
          weiterDatei,
          text
            .replace("  // Die Bedingungen der Stufen, die nur manchmal kommen, stehen hier.\n", (m) => `${m}${zeile}\n`)
            .replace("export const BEI_NEIN = {\n", (m) => `${m}${neinZeile(eigener.name, entscheidungZu(eintrag.stufe.name)?.beiNein, entscheidungZu(eintrag.stufe.name))}\n`)
        );
        // Hängt die Stufe nur am Zweig, ohne Wert aus dem Formular, steht die Bedingung jetzt schon fest: das Kit schreibt sie mit Test.
        if (zweig) bedingungenSchreiben({ backendDir: join(dir, "backend"), flows: { [eigener.name]: eigener.text }, felder: [] });
      }
    }
    // Was ein Nein in der Stufe heißt, die immer kommt: nur „klaeren“ ändert dort etwas (ein Ja davor gibt es nicht).
    const immer = (fields.stufen ?? []).map((x) => entscheidungZu(x.name)).filter(Boolean);
    if (immer.length === 1 && (neinAusgang(immer[0]) || weicheOhneNein(immer[0])) && existsSync(weiterDatei)) {
      const text = readFileSync(weiterDatei, "utf8");
      writeFileSync(weiterDatei, text.replace("export const BEI_NEIN = {\n", (m) => `${m}${neinZeile("freigabe", immer[0].beiNein, immer[0])}\n`));
    } else if (immer.length && immer.every((e) => artVon(e) === "klaeren") && existsSync(weiterDatei)) {
      const text = readFileSync(weiterDatei, "utf8");
      writeFileSync(weiterDatei, text.replace("export const BEI_NEIN = {\n", (m) => `${m}${neinZeile("freigabe", immer.map((e) => e.beiNein).filter(Boolean).join("; "), immer.length === 1 ? immer[0] : null).replace(/: "[a-z]+",/, ': "klaeren",')}\n`));
    }
    // Kommt keine Stufe in jedem Fall, gibt es keinen Flow, der bei jedem Vorgang fragt (Fremdtest 6 nach PR 141):
    // `freigabe` fällt weg, beim Einreichen kommt nur die Stufe, deren Bedingung gilt. Liest der Flow ein Papier, bleibt
    // er, denn gelesen wird jedes Mal; dann fragt er nur die Erkennung, keine Entscheidung.
    const ohneImmer = bedingte.length && !fields.stufen?.length && !fields.felder?.length;
    if (ohneImmer) {
      rmSync(flowFile, { force: true });
      if (existsSync(weiterDatei)) {
        writeFileSync(weiterDatei, readFileSync(weiterDatei, "utf8").replace(/^export const ERSTER_FLOW = "freigabe";$/m, "export const ERSTER_FLOW = null; // Keine Stufe kommt in jedem Fall: ohne erfüllte Bedingung ist keine Freigabe fällig."));
      }
    }
    // Wie die Stufen heißen, die ein Mensch in Meldungen liest: die Bezeichnung aus dem Blatt statt des Flow-Namens.
    if (existsSync(weiterDatei)) {
      const namen = [
        ...(!ohneImmer && fields.stufen?.length ? [["freigabe", fields.stufen.map((x) => x.bezeichnung || x.name).join(", ")]] : []),
        ...(fields.bedingt ?? []).map((e) => [conditionalFlowName(e.stufe.bezeichnung), e.stufe.bezeichnung || e.stufe.name]),
      ];
      if (namen.length) {
        writeFileSync(weiterDatei, readFileSync(weiterDatei, "utf8").replace(/^export const NAMEN = \{\n/m, (m) => `${m}${namen.map(([f, n]) => `  ${f}: ${JSON.stringify(n)},\n`).join("")}`));
      }
    }
    // Der Anschluss jedes bedingten Flows im Backend: eine Zeile, die aus dem Blatt feststeht, schreibt das Kit selbst.
    if (bedingte.length && existsSync(serverDatei)) {
      let text = readFileSync(serverDatei, "utf8");
      const [erster, ...weitere] = ohneImmer ? bedingte : [null, ...bedingte];
      if (erster) text = text.replace(/^const FLOW = "freigabe";$/m, `const FLOW = ${JSON.stringify(erster)}; // der erste Flow, den die App anschließt; welcher beim Einreichen kommt, sagt kern/weiter.mjs`);
      text = text.replace(/^const geraete = \{\n/m, (m) => `${m}${weitere.map((n) => `  ${n}: anschluss(vereinbarung, process.env, { name: NAME, flow: ${JSON.stringify(n)} }),\n`).join("")}`);
      writeFileSync(serverDatei, text);
    }
  }
  // Der Text jeder Freigabe sagt, was das Blatt zur Entscheidung sagt: wer, worauf gestützt, was ein Nein heißt.
  if (blatt?.entscheidungen.length) {
    const stufen = [...(fields.stufen ?? []), ...(fields.bedingt ?? []).map((e) => e.stufe)];
    for (const file of readdirSync(join(dir, "flows")).filter((f) => f.endsWith(".md"))) {
      const flowFile = join(dir, "flows", file);
      let text = readFileSync(flowFile, "utf8");
      for (const stufe of stufen) {
        const entscheidung = blatt.entscheidungen.find((e) => stageSlug(e.stufe) === stufe.name);
        if (entscheidung) text = applyDecisionText(text, stufe, entscheidung, titel, { eigeneBeschreibung: file !== "freigabe.md" });
        // Die Frist aus „Wann“ des Blattes statt der 24 Stunden der Vorlage.
        if (entscheidung?.frist) text = text.replace(new RegExp(`( {6}stufe: ${stufe.name}\\n[\\s\\S]*?frist_minuten: )\\d+`), (_, kopf) => `${kopf}${entscheidung.frist.minuten}`);
        // Eine Weiche (Kontrakt 16): der Schritt fragt nach einem Ausgang statt nach Ja oder Nein.
        const worte = fields.ausgaenge?.[stufe.name];
        if (worte) text = text.replace(new RegExp(`( {6}stufe: ${stufe.name}\\n(?: {6,}.*\\n)*? {6}frist_minuten: \\d+\\n)`), (block) => `${block}      ausgaenge: [${worte.map((w) => JSON.stringify(w)).join(", ")}]\n`);
        // Nennt das Blatt keine Frist, hat ihr Schritt keine (K37, Fremdtest 11 nach K36, Runde 4: 24 Stunden der Vorlage am
        // Inhaber, der im Haus keine Frist hat). Ohne `frist_minuten` hält das Gerät die Anfrage nach seiner eigenen Vorgabe
        // offen; die App zeigt dann keine Frist (`OHNE_FRIST` in frontend/src/freigaben.ts) und markiert nichts überfällig.
        if (entscheidung && !entscheidung.frist) text = text.replace(new RegExp(`( {6}stufe: ${stufe.name}\\n(?: {6,}.*\\n)*?) {6}frist_minuten: \\d+\\n`), "$1");
      }
      writeFileSync(flowFile, text);
    }
    // Die Stufen ohne Frist im Blatt nennt die Freigabeseite der App, damit sie die Frist des Geräts dort nicht zeigt (K37).
    // Eine Stufe mit eiligem Zwilling hat dort eine Frist und bleibt draußen: beide tragen denselben Namen.
    const ohneFrist = stufen.filter((st) => {
      const e = blatt.entscheidungen.find((x) => stageSlug(x.stufe) === st.name);
      return e && !e.frist && !fields.eilig?.[st.name];
    });
    const freigabenTs = join(dir, "frontend", "src", "freigaben.ts");
    if (ohneFrist.length && existsSync(freigabenTs)) {
      const ts = readFileSync(freigabenTs, "utf8");
      writeFileSync(freigabenTs, ts.replace(/^export const OHNE_FRIST: string\[\] = \[\];$/m, `export const OHNE_FRIST: string[] = [${ohneFrist.map((st) => JSON.stringify(st.name)).join(", ")}];`));
    }
  }
  if (fields.ausgaenge || fields.eilig || blatt?.entscheidungen.length) weicheUndEntscheiderSchreiben(dir, { fields, blatt, flowDerStufe });

  // Das Aussehen kommt aus dem Spiegel, wenn einer da ist. Es ist EIN Stueck:
  // der Ordner `marken/`, das Paket der Bibliothek. Er traegt die Bausteine,
  // ihre Regeln und seit dem 29.08.2026 auch die Werte (`theme.css`).
  //
  // Bis dahin schrieb das Kit die Werte daneben als `design.css`, aus der
  // `index.css` der Shell abgelesen. Seit die Bibliothek als Paket kommt,
  // waeren das zwei Dateien, die dieselben Marken setzen: die eine sagte,
  // Hell sei die Vorgabe, die andere Schwarz.
  const mirror = process.env.ARA_MIRROR || join(ROOT, ".ara", "mirror");
  const source = readSource(libraryInMirror(existsSync(mirror) ? mirror : null));
  const srcDir = join(dir, "frontend", "src");
  // Die Vorlage bringt eine Kopie der Bibliothek mit. Liegt im Spiegel eine,
  // gilt die: sie ist die des Geraets, mit dem hier gearbeitet wird. Danach
  // haelt `marken.mjs` beide aneinander.
  if (existsSync(srcDir) && source) {
    writeLibrary(join(srcDir, "marken"), source, {
      date: today(),
      version: mirrorState()?.version || null,
    });
  }
  const library = readLibrary(join(srcDir, "marken"));
  // Auf welcher Fassung des Designsystems diese App steht, sagt sie im
  // Manifest (Kontrakt 4, freiwillig). Nicht in der Vorlage als Platzhalter:
  // welche Fassung hier landet, entscheidet sich erst eine Zeile darueber.
  // Eine neue App lädt die Bibliothek zur Laufzeit vom Gerät (Kontrakt 9): im
  // Manifest steht nur die Hauptzahl, die Kopie unter `frontend/src/marken/` ist
  // der Quelltext für Typen, `npm run dev` und den Rückfall ohne Gerät. Wer eine
  // Kopie im Bündel will, schreibt die ganze Fassung in `marken`.
  noteVersion(dir, library?.fassung || null, { laufzeit: true });

  writeState({ app: name });
  console.log(
    [
      t(`Created: ${relative(ROOT, dir)}`, `Angelegt: ${relative(ROOT, dir)}`),
      `- app.json: ${name} 0.1.0`,
      t(
        "- frontend, backend and one flow with an approval lie in it as a scaffold",
        "- Oberfläche, Backend und ein Flow mit Freigabe liegen als Vorlage darin"
      ),
      wunsch
        ? `- Symbol: ${fields.symbol}`
        : t(
            symbolFits(...symbolTexte)
              ? `- Symbol: ${fields.symbol} (chosen by the kit; the three that fit: ${suggestSymbols(...symbolTexte).join(", ")}. Another one with --app ${name} --symbol <name>)`
              : `- Symbol: ${fields.symbol} (only a start: no word of the app points surely to a picture, at most a general office word like order or case. Pick one that fits the thing at https://lucide.dev/icons, ask the house, and set it with --app ${name} --symbol <name>)`,
            symbolFits(...symbolTexte)
              ? `- Symbol: ${fields.symbol} (vom Kit gewählt; die drei, die passen: ${suggestSymbols(...symbolTexte).join(", ")}. Ein anderes mit --app ${name} --symbol <name>)`
              : `- Symbol: ${fields.symbol} (nur ein Anfang: kein Wort der App zeigt sicher auf ein Bild, höchstens ein allgemeines Bürowort wie Auftrag oder Vorgang. Such auf https://lucide.dev/icons eines, das zur Sache passt, frag das Haus, und setz es mit --app ${name} --symbol <name>)`
          ),
      abteilungWunsch
        ? `- ${t("Department", "Abteilung")}: ${abteilungWunsch.abteilung}`
        : t(
            `- Department: none (the app stands under "Weitere" in the store). Set one with --app ${name} --abteilung <name>, e.g. ${ABTEILUNG_VORSCHLAEGE.join(", ")}`,
            `- Abteilung: keine (die App steht im Store unter „Weitere“). Eine setzen mit --app ${name} --abteilung <name>, zum Beispiel ${ABTEILUNG_VORSCHLAEGE.join(", ")}`
          ),
      ...(fields.stufen
        ? [
            t(
              `- Approval stages: ${fields.stufen.map((x) => x.bezeichnung).join(", ")}`,
              `- Freigabestufen: ${fields.stufen.map((x) => x.bezeichnung).join(", ")}`
            ),
          ]
        : []),
      ...(fields.bedingt && !fields.stufen
        ? [
            fields.felder
              ? t(
                  "- No decision comes in every case: the flow freigabe only has the paper read and the reading confirmed in every run; the decisions are the conditional flows below.",
                  "- Keine Entscheidung kommt in jedem Fall: der Flow freigabe lässt in jedem Lauf nur das Papier lesen und die Erkennung bestätigen; die Entscheidungen sind die bedingten Flows unten."
                )
              : t(
                  "- No stage comes in every case: there is no flow freigabe. On submitting, only the stage whose condition holds comes; otherwise no approval is due (ERSTER_FLOW = null in backend/kern/weiter.mjs).",
                  "- Keine Stufe kommt in jedem Fall: es gibt keinen Flow freigabe. Beim Einreichen kommt nur die Stufe, deren Bedingung gilt; sonst ist keine Freigabe fällig (ERSTER_FLOW = null in backend/kern/weiter.mjs)."
                ),
          ]
        : []),
      ...(fields.bedingt
        ? fields.bedingt.map((e) => {
            const flowName = conditionalFlowName(e.stufe.bezeichnung);
            const selbst = schwelleLesen(e.bedingung);
            return t(
              `- Stage "${e.stufe.bezeichnung}" comes ${onlyWhen(e.bedingung)}. It is its own flow, flows/${flowName}.md, connected in backend/server.mjs. ${selbst ? `The condition (${selbst.text}) is written by the kit itself, with its test, as soon as --plan-aktiv puts a field of type ${selbst.euro ? "amount" : "number"} into the form.` : "The condition is code still to be written in backend/kern/weiter.mjs, with a test in backend/test/; --build stops until both are there."}`,
              `- Stufe „${e.stufe.bezeichnung}“ kommt ${onlyWhen(e.bedingung)}. Sie ist ein eigener Flow, flows/${flowName}.md, angeschlossen in backend/server.mjs. ${selbst ? `Die Bedingung (${selbst.text}) schreibt das Kit selbst, mit Test, sobald --plan-aktiv ein Feld vom Typ ${selbst.euro ? "Betrag" : "Zahl"} ins Formular bringt.` : "Die Bedingung ist Code, der in backend/kern/weiter.mjs noch zu schreiben ist, mit einem Test in backend/test/; --build hält an, bis beides da ist."}`
            );
          })
        : []),
      ...(fields.felder
        ? [
            t(
              `- Recognised fields: ${fields.felder.join(", ")}; a person may change: ${fields.aenderbar.join(", ") || "none"}; original: ${fields.original}`,
              `- Erkannte Felder: ${fields.felder.join(", ")}; ein Mensch darf ändern: ${fields.aenderbar.join(", ") || "keines"}; Original: ${fields.original}`
            ),
          ]
        : []),
      ...(fields.abschluss
        ? [
            t(
              `- Result: after the last stage the device hands it to ${fields.abschluss} in the backend, which checks the device's secret and keeps each run once`,
              `- Ergebnis: nach der letzten Stufe übergibt das Gerät es an ${fields.abschluss} im Backend, das das Geheimnis des Geräts prüft und jeden Lauf nur einmal behält`
            ),
          ]
        : []),
      ...(zeigtFreigaben
        ? [
            t(
              "- Approvals: the app shows them itself, `zeigt_freigaben` is set, and a click in \"For you\" opens the app at that approval (`?freigabe=<number>`)",
              "- Freigaben: die App zeigt sie selbst, `zeigt_freigaben` ist gesetzt, und ein Klick in „Für Sie“ öffnet die App bei genau dieser Freigabe (`?freigabe=<nummer>`)"
            ),
          ]
        : []),
      ...(fields.arten ? [t(`- Kinds of the flow: ${fields.arten.join(", ")}`, `- Arten des Flows: ${fields.arten.join(", ")}`)] : []),
      ...(fields.ausloeser
        ? [t(`- Triggers of the flow: ${fields.ausloeser.map((o) => o.typ).join(", ")}`, `- Auslöser des Flows: ${fields.ausloeser.map((o) => o.typ).join(", ")}`)]
        : []),
      ...(Object.keys(fields).length ? [`  ${writtenNotPromised()}`] : []),
      library
        ? t(
            `- Design system: the app loads it from the device at runtime (marken "${library.fassung.split(".")[0]}"), the package carries no copy.\n` +
              `  The copy under frontend/src/marken (version ${library.fassung}, ${library.files.size} files, ` +
              `${source ? "out of the mirror" : "the copy of the scaffold"}) ` +
              "is only source: types, npm run dev and a preview without a device." +
              (source ? "" : "\n  node .ara/tools/mirror.mjs --refresh fetches the artifact."),
            `- Designsystem: die App lädt es zur Laufzeit vom Gerät (marken "${library.fassung.split(".")[0]}"), das Paket trägt keine Kopie.\n` +
              `  Die Kopie unter frontend/src/marken (Fassung ${library.fassung}, ${library.files.size} Dateien, ` +
              `${source ? "aus dem Spiegel" : "die Kopie der Vorlage"}) ` +
              "ist nur Quelltext: Typen, npm run dev und eine Vorschau ohne Gerät." +
              (source ? "" : "\n  node .ara/tools/mirror.mjs --refresh holt das Artefakt.")
          )
        : t("- Design system: none, the scaffold carries no library", "- Designsystem: keines, die Vorlage trägt keine Bibliothek"),
      "",
      // Mit Prozessblatt legt --new den Plan gleich an (die Zeilen danach): dann nicht noch einen zweiten verlangen.
      ...(sheet
        ? [t("Next: answer the plan created below, then --plan-aktiv.", "Als Nächstes: den Plan unten beantworten, dann --plan-aktiv.")]
        : [
            t("Next: write the plan that says what this app should do.", "Als Nächstes: den Plan schreiben, der sagt, was diese App tun soll."),
            `  node .ara/tools/app.mjs --app ${name} --plan "<titel>"`,
          ]),
      t(
        "What an app can do beyond a form, with code that runs: .ara/knowledge/app-patterns.md",
        "Was eine App jenseits des Formulars kann, mit Code, der läuft: .ara/knowledge/app-patterns.de.md"
      ),
    ].join("\n")
  );
}

function createPlan(app, titel, sections = [], meldungen = null) {
  if (!app.exists) {
    fail(t(`The app ${app.name} does not exist yet. First --new.`, `Die App ${app.name} gibt es noch nicht. Zuerst --new.`));
  }
  if (!existsSync(PLAN_TEMPLATE)) {
    fail(
      t(
        `The plan scaffold is missing: ${relative(ROOT, PLAN_TEMPLATE)}`,
        `Die Planvorlage fehlt: ${relative(ROOT, PLAN_TEMPLATE)}`
      )
    );
  }
  const file = planFileName(titel);
  const dir = ensureDir(join(app.dir, "plans", "offen"));
  const path = join(dir, file);
  if (existsSync(path)) fail(t(`${relative(ROOT, path)} already exists.`, `${relative(ROOT, path)} gibt es schon.`));
  let text = fill(readFileSync(PLAN_TEMPLATE, "utf8"), { id: app.name, titel, datum: today() });
  for (const section of sections) text = putSection(text, t(section.en, section.de), section.body);
  writeFileSync(path, text);
  // Welche Rückmeldungen der Plan umsetzt: daran erkennt `/feedback`, wann er fertig ist.
  if (meldungen) writeFrontmatter(path, { meldungen });
  writeState({ app: app.name });
  console.log(
    [
      t(`Plan created: ${relative(ROOT, path)}`, `Plan angelegt: ${relative(ROOT, path)}`),
      "",
      ...t(
        [
          "It is a scaffold with questions, not an answer. Fill it in during the conversation, and write",
          "under Assumptions what stayed open. Then:",
        ],
        [
          "Er ist eine Vorlage mit Fragen, keine Antwort. Füll ihn im Gespräch aus, und schreib",
          "unter Annahmen, was offen geblieben ist. Dann:",
        ]
      ),
      `  node .ara/tools/app.mjs --app ${app.name} --plan-aktiv ${file}`,
    ].join("\n")
  );
}

/**
 * Kontrakt 16 in einer neuen App aus dem Prozessblatt: je Weiche ihre Ausgänge in `AUSGAENGE` (was danach
 * geschieht, für den Menschen am Vorgang), je Flow der Entscheider aus dem Blatt in `ENTSCHEIDER` (Konten aus
 * dem Plan, geschrieben mit --plan-aktiv), und je eiliger Stufe ein Zwilling mit kürzerer Frist.
 */
function weicheUndEntscheiderSchreiben(dir, { fields, blatt, flowDerStufe }) {
  const weiterDatei = join(dir, "backend", "kern", "weiter.mjs");
  const serverDatei = join(dir, "backend", "server.mjs");
  if (!existsSync(weiterDatei)) return;
  let weiterText = readFileSync(weiterDatei, "utf8");
  const entscheidungZu = (name) => blatt?.entscheidungen.find((e) => stageSlug(e.stufe) === name) ?? null;
  const vorhanden = (flow) => existsSync(join(dir, "flows", `${flow}.md`));
  // Die Ausgänge je Weiche, mit dem Schritt, mit dem es danach weitergeht.
  const ausgaengeZeilen = Object.entries(fields.ausgaenge ?? {}).map(([stufe, worte]) => {
    const e = entscheidungZu(stufe);
    const je = worte.map((w) => {
      const aus = e?.ausgaenge?.find((a) => a.kennung === stageSlug(w) || a.wort === w);
      // Ein Ausgang, den erst die Klärung nach dem Nein einer späteren Stufe bringt („ob eine Nacharbeit reicht“), gilt erst
      // beim zweiten Mal an dieser Weiche: sonst ließe sich die spätere Stufe umgehen (Fremdtest 11 nach K35, Runde 2).
      // Ein ablehnender Ausgang („Zurückweisung“) ist seit Kontrakt 17 ein Knopf wie die anderen; die App behandelt ihn wie ein Nein.
      return `${stageSlug(w)}: { wort: ${JSON.stringify(w)}, weiter: ${aus?.weiter ? JSON.stringify(aus.weiter) : "null"}${aus?.ergaenzt ? ", nachKlaerung: true" : ""}${aus?.nein ? ", nein: true" : ""} }`;
    });
    return `  ${flowDerStufe(stufe)}: { ${je.join(", ")} },`;
  });
  if (ausgaengeZeilen.length) weiterText = weiterText.replace(/^export const AUSGAENGE = \{\n/m, (m) => `${m}${ausgaengeZeilen.join("\n")}\n`);
  // Wer je Flow entscheidet: aus dem Blatt die Person oder Rolle, die Konten aus dem Plan.
  const flowsMitStufen = new Map();
  for (const e of blatt?.entscheidungen ?? []) {
    const flow = flowDerStufe(stageSlug(e.stufe));
    if (!vorhanden(flow)) continue;
    flowsMitStufen.set(flow, [...(flowsMitStufen.get(flow) ?? []), e]);
  }
  const entscheiderZeilen = [...flowsMitStufen].map(([flow, liste]) => {
    const wer = liste.map((e) => `${e.stufe}: ${e.entscheider?.art === "rolle" ? "Rolle" : "Person"} „${String(e.wer || "im Blatt nicht gesagt").replace(/\s+/g, " ")}“`).join("; ");
    const mehrere = liste.length > 1 ? " Mehrere Stufen in einem Lauf: die App zieht den Kreis für den ganzen Lauf, je Stufe setzt ihn der Administrator in der Verwaltung." : "";
    return `  ${flow}: null, // ${wer}. Konten am Gerät: offen, aus dem Plan mit --plan-aktiv.${mehrere}`;
  });
  if (entscheiderZeilen.length) weiterText = weiterText.replace(/^export const ENTSCHEIDER = \{\n/m, (m) => `${m}${entscheiderZeilen.join("\n")}\n`);
  // Nach einem Nein mit Klärung: klärt der Entscheider einer früheren Stufe, geht der Fall neu an seine Stufe.
  const klaerenZeilen = (blatt?.entscheidungen ?? [])
    .filter((e) => e.klaerenAn && vorhanden(flowDerStufe(stageSlug(e.stufe))) && (e.klaerenAn === "weiter" || vorhanden(flowDerStufe(stageSlug(e.klaerenAn)))))
    .map((e) => `  ${flowDerStufe(stageSlug(e.stufe))}: ${JSON.stringify(e.klaerenAn === "weiter" ? "weiter" : flowDerStufe(stageSlug(e.klaerenAn)))}, // Bei Nein laut Blatt: ${String(e.beiNein).replace(/\s+/g, " ")}`);
  if (klaerenZeilen.length) weiterText = weiterText.replace(/^export const KLAEREN_AN = \{\n/m, (m) => `${m}${klaerenZeilen.join("\n")}\n`);
  // Eilige Fälle: ein Zwilling des Flows mit der kürzeren Frist, ohne Bedingung im Kopf (die App wählt ihn statt des Flows).
  const eilZeilen = [];
  const zwillinge = [];
  const eilFristen = [];
  // Ein Ausgang, den erst die Klärung nach dem Nein einer späteren Stufe bringt („ob eine Nacharbeit reicht“), steht nicht
  // am Flow, sondern an seinem Zwilling, den die App nur für den Fall startet, der aus dieser Klärung zurückkommt: sonst
  // stünde der Knopf schon bei der ersten Entscheidung (Fremdtest 11 nach K35, Runde 3).
  const klaerungZeilen = [];
  for (const stufe of Object.keys(fields.ausgaenge ?? {})) {
    const flow = flowDerStufe(stufe);
    const dazu = (entscheidungZu(stufe)?.ausgaenge ?? []).filter((a) => a.ergaenzt);
    if (!dazu.length || !vorhanden(flow)) continue;
    let name = `${flow.slice(0, 22)}_klaerung`;
    for (let n = 2; zwillinge.includes(name) || vorhanden(name); n++) name = `${flow.slice(0, 20)}_klaerung${n}`;
    const datei = join(dir, "flows", `${flow}.md`);
    const text = readFileSync(datei, "utf8");
    const worte = dazu.map((a) => a.wort).join(", ");
    const zwilling = text
      .replace(/^name:\s*\S+/m, `name: ${name}`)
      .replace(/^# (?:Bedingung|Zeitpunkt|Zweig|Ausgang): .*\n/gm, "")
      // Die Klärung hat keine Frist, wenn das Blatt ihr keine nennt: die Frist der ersten Prüfung gilt der neuen Meldung, nicht
      // dem Rückruf nach einem Nein (Fremdtest 11 nach K37, Runde 1). Ohne `frist_minuten` hält das Gerät nach seiner Vorgabe.
      .replace(/^ {6}frist_minuten: \d+\n/gm, "")
      .replace(/^---\n/, `---\n# Klärung: Zwilling von ${flow} mit dem Ausgang ${worte}: die App startet ihn statt ${flow}, wenn ein Fall nach dem Nein einer späteren Stufe zur Klärung hierher zurückkommt (KLAERUNG in backend/kern/weiter.mjs).\n`)
      .replace(/^beschreibung: (.*)$/m, (_, b) => `beschreibung: ${JSON.stringify(`${b.replace(/^"|"$/g, "").replace(/[.\s]+$/, "")}, nach der Klärung.`)}`);
    let ohne = text;
    for (const a of dazu) {
      const w = a.wort.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      ohne = ohne.replace(new RegExp(`,\\s*"${w}"(?=[^\\n]*\\])`), "").replace(new RegExp(`\\s+oder\\s+„${w}“(?:\\s+\\(danach:[^)]*\\))?`), "");
    }
    writeFileSync(join(dir, "flows", `${name}.md`), zwilling);
    writeFileSync(datei, ohne);
    klaerungZeilen.push(`  ${flow}: ${JSON.stringify(name)}, // mit ${worte}, nur nach der Klärung`);
    zwillinge.push(name);
  }
  if (klaerungZeilen.length) weiterText = weiterText.replace(/^export const KLAERUNG = \{\n/m, (m) => `${m}${klaerungZeilen.join("\n")}\n`);
  for (const [stufe, eil] of Object.entries(fields.eilig ?? {})) {
    const flow = flowDerStufe(stufe);
    if (!vorhanden(flow)) continue;
    // Zwei Stufen geben nie denselben Zwilling: sonst überschriebe der zweite den ersten (Fremdtest 13 nach K34).
    let name = eilFlowName(flow);
    for (let n = 2; zwillinge.includes(name) || vorhanden(name); n++) name = `${eilFlowName(flow).slice(0, 31 - String(n).length - 1)}_${n}`;
    let text = readFileSync(join(dir, "flows", `${flow}.md`), "utf8");
    // Die kürzere Frist an den Schritt der Stufe; hat er keine (das Blatt nennt sonst keine Frist, K37), gleich unter die Stufe.
    const mitFrist = new RegExp(`( {6}stufe: ${stufe}\\n(?: {6,}.*\\n)*?) {6}frist_minuten: \\d+\\n`);
    text = mitFrist.test(text) ? text.replace(mitFrist, (_, kopf) => `${kopf}      frist_minuten: ${eil.minuten}\n`) : text.replace(new RegExp(`( {6}stufe: ${stufe}\\n)`), (kopf) => `${kopf}      frist_minuten: ${eil.minuten}\n`);
    text = text
      .replace(/^name:\s*\S+/m, `name: ${name}`)
      .replace(/^# (?:Bedingung|Zeitpunkt|Zweig|Ausgang): .*\n/gm, "")
      .replace(/^---\n/, `---\n# Eilig: ${eil.wort}. Zwilling von ${flow} mit der Frist ${eil.minuten} Minuten: die App startet ihn statt ${flow}, wenn eine Angabe des Falls „${eil.wort}“ ist (EILIG in backend/kern/weiter.mjs).\n`)
      .replace(/^beschreibung: (.*)$/m, (_, b) => `beschreibung: ${JSON.stringify(`${b.replace(/^"|"$/g, "").replace(/[.\s]+$/, "")}. Für eilige Fälle (${eil.wort}), mit kürzerer Frist.`)}`);
    writeFileSync(join(dir, "flows", `${name}.md`), text);
    eilZeilen.push(`  ${flow}: { flow: ${JSON.stringify(name)}, wort: ${JSON.stringify(eil.wort)} },`);
    zwillinge.push(name);
    eilFristen.push([name, eil]);
  }
  if (eilZeilen.length) weiterText = weiterText.replace(/^export const EILIG = \{\n/m, (m) => `${m}${eilZeilen.join("\n")}\n`);
  // Die Frist je Flow, wie das Haus sie meint: daraus rechnet die App, ab wann die Karte rot ist. Arbeitstage zählt sie
  // selbst; das Gerät kennt nur Minuten (Fremdtests 11 bis 13 nach K34, Runde 2).
  const fristZeilen = [];
  for (const [flow, liste] of flowsMitStufen) {
    // Nennt das Blatt keine Frist, markiert die App nichts als überfällig; das Gerät fragt nach seiner Frist neu an (Fremdtest 12 nach K34, Runde 3).
    const f = liste.find((e) => e.frist)?.frist;
    fristZeilen.push(f ? `  ${flow}: ${f.arbeitstage !== undefined ? `{ arbeitstage: ${f.arbeitstage} }` : `{ minuten: ${f.minuten} }`}, // laut Blatt: ${f.text.replace(/\s+/g, " ")}${f.arbeitstage === 0 ? " (bis Tagesende)" : ""}` : `  ${flow}: null, // das Blatt nennt keine Frist: nichts wird überfällig`);
  }
  for (const [name, eil] of eilFristen) fristZeilen.push(`  ${name}: ${eil.arbeitstage !== undefined ? `{ arbeitstage: ${eil.arbeitstage} }` : `{ minuten: ${eil.minuten} }`}, // ${eil.wort}${eil.text ? `: ${String(eil.text).replace(/\s+/g, " ")}` : ""}${eil.arbeitstage === 0 ? " (bis Tagesende)" : ""}`);
  if (fristZeilen.length) weiterText = weiterText.replace(/^export const FRIST = \{\n[\s\S]*?^\};$/m, `export const FRIST = {\n${fristZeilen.join("\n")}\n};`);
  writeFileSync(weiterDatei, weiterText);
  // Die Spalte der Freigabe am Board heißt wie die erste Stufe des Blattes („Prüfung“), und nach einer Weiche heißt
  // die Spalte danach „Entschieden“: ein Fall am Ausgang „Ablehnung“ ist nicht freigegeben (Fremdtests 11 bis 13 nach
  // K34, Runde 3: „Anlegen und an „Freigabe“ geben“, ein abgelehnter Schaden unter „Freigegeben“).
  const stufenDatei = join(dir, "backend", "kern", "stufen.mjs");
  const erste = (blatt?.entscheidungen ?? []).find((e) => flowDerStufe(stageSlug(e.stufe)) === "freigabe" && vorhanden("freigabe"));
  if (existsSync(stufenDatei) && (erste || Object.keys(fields.ausgaenge ?? {}).length)) {
    let text = readFileSync(stufenDatei, "utf8");
    if (erste) text = text.replace(/\{ id: "freigabe", name: "Freigabe", freigabe: true \}/, `{ id: "freigabe", name: ${JSON.stringify(String(erste.stufe).trim())}, freigabe: true }`);
    if (Object.keys(fields.ausgaenge ?? {}).length) text = text.replace(/\{ id: "freigegeben", name: "Freigegeben" \}/, '{ id: "freigegeben", name: "Entschieden" }');
    writeFileSync(stufenDatei, text);
  }
  if (zwillinge.length && existsSync(serverDatei)) {
    const text = readFileSync(serverDatei, "utf8");
    writeFileSync(serverDatei, text.replace(/^const geraete = \{\n/m, (m) => `${m}${zwillinge.map((n) => `  ${n}: anschluss(vereinbarung, process.env, { name: NAME, flow: ${JSON.stringify(n)} }),\n`).join("")}`));
  }
}

// Die README einer neuen App beschreibt die App, nicht die Vorlage (K17, Fremdtest 06.10.2026):
// Rollen und Ausprobieren stehen von der ersten Minute darin, der Zweck folgt dem Plan.
function readmeRollen(fields, blatt = null) {
  const punkt = (x) => x.replace(/[.\s]+$/, "");
  const entscheider = (e) =>
    [
      `  - ${e.stufe}: ${e.wer || "im Blatt nicht gesagt"}, ${e.bedingung ? onlyWhen(e.bedingung, { de: true }) : punkt(e.faelle) || "immer"}.`,
      e.grundlage ? ` Worauf es sich stützt: ${punkt(e.grundlage)}.` : "",
      e.beiNein ? ` Bei Nein: ${punkt(e.beiNein)}.` : "",
    ].join("");
  const zeilen = [
    "- **Wer hineinkommt**, bestimmt der Administrator am Gerät: die App wird nur denen ausgeliefert, denen er sie freigibt.",
    blatt?.anstoss
      ? `- **Wer einen Fall anstößt**: ${punkt(blatt.anstoss)}. In der App legt ihn eine Person mit Zugang an; wer sie ist, kommt von der Anmeldung am Gerät und nicht aus dem Formular.`
      : "- **Wer einreicht**: jede Person mit Zugang. Wer sie ist, kommt von der Anmeldung am Gerät und nicht aus dem Formular.",
    ...(blatt?.entscheidungen.length
      ? [
          "- **Wer entscheidet**, nach dem Prozessblatt:",
          ...blatt.entscheidungen.map(entscheider),
          "  Bei wem eine Freigabe am Gerät liegt, setzt der Administrator nach dieser Liste; wer einen Vorgang angelegt hat, entscheidet nicht selbst darüber.",
        ]
      : ["- **Wer entscheidet**: jede Person im Kreis der App, nur nicht die, die den Vorgang eingereicht hat. Bei wem eine Freigabe liegt, setzt der Administrator."]),
  ];
  if (fields.felder) {
    zeilen.push(
      `- **Wer das Dokument liest**: der Schritt \`lesen\` läuft mit der Rolle \`leser\`. Ändern darf ein Mensch in der Freigabe: ${fields.aenderbar.join(", ") || "kein Feld"}.`
    );
  }
  if (fields.stufen) {
    const dazu = (fields.bedingt ?? []).map((e) => `${e.stufe.bezeichnung} (${onlyWhen(e.bedingung, { de: true })})`);
    zeilen.push(`- **Stufen der Freigabe**, in dieser Reihenfolge: ${[...fields.stufen.map((x) => x.bezeichnung), ...dazu].join(", ")}. Am Board hat jede Stufe nach der ersten ihre Spalte: die Karte steht dort, solange diese Stufe entscheidet.`);
  }
  return zeilen.join("\n");
}

function readmeAusprobieren(name, fields, blatt = null) {
  const bedingt = (blatt?.entscheidungen ?? []).filter((e) => e.bedingung);
  // Die Spalte der Freigabe heißt am Board wie die erste Stufe, die immer kommt; die Knöpfe einer Weiche heißen wie ihre Ausgänge (Fremdtest 11 nach K34, Runde 4).
  const erste = (blatt?.entscheidungen ?? []).find((e) => (fields.stufen ?? []).some((x) => x.name === stageSlug(e.stufe)));
  const spalte = erste ? String(erste.stufe).trim() : "Freigabe";
  // Die Knöpfe beim ersten Mal: ohne den Ausgang, den erst die Klärung bringt („Nacharbeit“ nach dem Nein des Inhabers,
  // Fremdtest 11 nach K35: die README nannte ihn gleich, und wer probierte, fand ihn nicht).
  const wege = (erste?.ausgaenge ?? []).filter((a) => !a.ergaenzt).map((a) => `„${a.wort}“`);
  const spaeterWeg = (erste?.ausgaenge ?? []).find((a) => a.ergaenzt);
  // Eine Klammer im Namen wird zum Komma: „(Qualitätsleitung (Frau Nowak …))“ las sich doppelt (Fremdtest 14 nach K36).
  const wer = erste?.wer ? firstClause(erste.wer).replace(/[.\s]+$/, "").replace(/\s*\(([^()]*)\)/g, ", $1") : null;
  const alsWer = wer ? `Als ${/^(?:der|die|das|ein|eine|jede[rs]?)\b/i.test(wer) ? wer : `die Person, die „${spalte}“ entscheidet (${wer})`}` : "Als zweites Konto";
  // Die Schritte der Vorlage, wie sie sind: „Neu“ legt im Entwurf an, eingereicht wird auf dem Board (Fremdtest 3 nach Fremdtest 5).
  return [
    "1. Als Administrator die App einem oder zwei Konten freigeben (Verwaltung des Geräts).",
    `2. Den Teststand öffnen: \`node .ara/tools/app.mjs --device <gerät> --app ${name} --deploy\` spielt ihn ein und nennt die Adresse.`,
    `3. Als ein Konto, das danach nicht selbst entscheidet (wer einreicht, entscheidet seinen Fall nie), unter „Neu“ das Formular ausfüllen und „Anlegen“: der Vorgang steht danach im Entwurf (oder gleich „Anlegen und an „${spalte}“ geben“). Ein Pflichtfeld, das fehlt, steht am Feld.`,
    fields.felder
      ? `4. Ein Dokument anhängen und die Karte auf dem Board in „${spalte}“ ziehen (oder im Blatt „An „${spalte}“ geben“): das reicht ihn ein. Die Freigabe zeigt links das Original, rechts die erkannten Felder.`
      : `4. Die Karte auf dem Board in „${spalte}“ ziehen (oder im Blatt „An „${spalte}“ geben“): das reicht ihn ein.`,
    wege.length
      ? `5. ${alsWer} unter „Freigaben“ einen der Knöpfe ${wege.join(", ")} wählen und eine Begründung dazuschreiben (sie ist freiwillig, aber wer als Nächstes entscheidet, liest sie; fehlt sie, fragt die Seite einmal nach). Einen Knopf „Ablehnen“ gibt es an dieser Entscheidung nicht, nur ihre Ausgänge${spaeterWeg ? `; „${spaeterWeg.wort}“ kommt erst dazu, wenn der Fall nach einem späteren Nein zur Klärung zurückkommt` : ""}. Wer einreicht, sieht die Freigabe dort nicht.`
      : `5. ${alsWer} unter „Freigaben“ den Vorgang bestätigen oder mit Begründung ablehnen. Wer einreicht, sieht ihn dort nicht.`,
    "6. Den Vorgang öffnen: Stand und Entscheider stehen daran, die Begründung unter „Notizen“; nach der letzten Entscheidung rückt die Karte in die Spalte nach den Stufen.",
    ...bedingt.map(
      (e, i) =>
        `${7 + i}. Die Stufe „${e.stufe}“ kommt ${onlyWhen(e.bedingung, { de: true })}. Einen solchen Fall anlegen und sehen, dass sie danach kommt (die Karte rückt in die Spalte „${e.stufe}“), und einen anderen, bei dem sie nicht kommt. Entsteht der Wert erst später, ihn am Vorgang unter „Nachtragen“ eintragen, auch schon, während entschieden wird.`
    ),
    "",
    "Ohne Gerät, nur Formular und Board: in `backend/` `PORT=8080 node server.mjs`, in `frontend/` `npm install` und `npm run dev`. Ohne Gerät gibt es keine Anmeldung und keine Freigabe: ein Vorgang, den man in die Freigabe zieht, bleibt im Entwurf, und der Satz daran sagt warum.",
  ].join("\n");
}

// Ist ein Plan aktiv, steht sein Abschnitt „Wozu“ als Zweck in der README, wenn er ausgefüllt ist.
function readmeZweck(app, file) {
  const readmeFile = join(app.dir, "README.md");
  const planFile = join(app.dir, "plans", "aktiv", file);
  if (!existsSync(readmeFile) || !existsSync(planFile)) return false;
  const plan = readFileSync(planFile, "utf8");
  // Die Herkunft aus dem Prozessblatt („Aus dem Prozessblatt business/…“) ist eine Notiz des Plans, kein Zweck für den Leser.
  const abschnitt = plan
    .match(/^## (?:Wozu|What for)\s*\n([\s\S]*?)(?=^## )/m)?.[1]
    ?.replace(/^(?:Aus dem Prozessblatt|From the process sheet) \S+\.\s*$/m, "")
    .trim();
  if (!abschnitt) return false;
  const vorlage = [PLAN_TEMPLATE, PLAN_TEMPLATE.replace(/\.de\.md$/, ".md"), PLAN_TEMPLATE.replace(/\.md$/, ".de.md")]
    .filter((x) => existsSync(x))
    .map((x) => readFileSync(x, "utf8").match(/^## (?:Wozu|What for)\s*\n([\s\S]*?)(?=^## )/m)?.[1]?.trim());
  if (vorlage.includes(abschnitt)) return false;
  const readme = readFileSync(readmeFile, "utf8");
  const neu = readme.replace(/<!-- zweck -->[\s\S]*?<!-- \/zweck -->/, () => `<!-- zweck -->\n${abschnitt}\n<!-- /zweck -->`);
  if (neu === readme) return false;
  writeFileSync(readmeFile, neu);
  return true;
}

/** Überschrift zu Text darunter, getrimmt, für jeden Abschnitt `## …` eines Plans. */
function planBodies(text) {
  const out = new Map();
  for (const teil of String(text).split(/^## /m).slice(1)) {
    const [kopf, ...rest] = teil.split("\n");
    out.set(kopf.trim(), rest.join("\n").trim());
  }
  return out;
}

/**
 * Die Abschnitte eines Plans, unter denen noch der Text der Vorlage steht, oder nichts. Ein aktiver
 * Plan ist das Ergebnis des Interviews, und der Nachweis trägt dann den Schritt „interview“: ein
 * Plan, den niemand beantwortet hat, darf das nicht (Fremdtest 5, 03.12.2026, der Plan wurde leer
 * aktiviert). „entfällt, weil …“ und „Annahme: …“ sind Antworten, die Fragen der Vorlage nicht.
 */
function unansweredSections(planText) {
  const vorlagen = [...new Set([PLAN_TEMPLATE, PLAN_TEMPLATE.replace(/\.de\.md$/, ".md"), PLAN_TEMPLATE.replace(/(?<!\.de)\.md$/, ".de.md")])]
    .filter((x) => existsSync(x))
    .map((x) => planBodies(readFileSync(x, "utf8")));
  const offen = [];
  for (const [kopf, text] of planBodies(planText)) {
    const vorlage = vorlagen.find((v) => v.has(kopf))?.get(kopf);
    if (vorlage === undefined) continue;
    if (!text || text === vorlage) offen.push(kopf);
  }
  return offen;
}

/**
 * Die Zeilen eines Plans, in denen ein Entscheider von außerhalb des Hauses noch ohne Antwort steht:
 * `planSections` schreibt sie als „Konto am Gerät: offen“ unter „Wo ein Mensch entscheidet“.
 */
function offeneKonten(planText) {
  return [...String(planText).matchAll(/^- .*?(?:Konto am Gerät|Account on the device): (?:offen|open)\b.*$/gim)].map((m) =>
    m[0].replace(/^- /, "").replace(/\s*\((?:fragt|asks)[^)]*\)\s*$/, "").trim()
  );
}

/**
 * Die Konten am Gerät für `--new --prozess --device`: über `--konten --json` desselben Werkzeugs, das die
 * Sitzung als Administrator und den Weg aus dem Kontrakt kennt. Nur Namen, kein Geheimnis. Zurück
 * `{ ok, konten }` oder `{ ok: false, grund }`.
 */
function geraetKontenLesen() {
  const args = [join(ROOT, ".ara", "tools", "app.mjs"), "--konten", "--json", "--device", str(arg.device), ...(str(arg.customer) ? ["--customer", str(arg.customer)] : [])];
  // Wie die Sitzung als Administrator zustande kommt, gilt auch für diesen Abruf.
  for (const name of ["password-ref", "login-user", "login-path", "login-user-field", "login-password-field", "base"]) if (str(arg[name])) args.push(`--${name}`, str(arg[name]));
  if (arg.insecure) args.push("--insecure");
  const lauf = spawnSync(process.execPath, args, { encoding: "utf8", env: process.env, timeout: 60000 });
  if (lauf.status !== 0) return { ok: false, grund: String(lauf.stderr || lauf.stdout || "").trim().split("\n").pop() || t("no answer", "keine Antwort") };
  try {
    const konten = JSON.parse(lauf.stdout).konten;
    return Array.isArray(konten) ? { ok: true, konten } : { ok: false, grund: t("no list", "keine Liste") };
  } catch {
    return { ok: false, grund: t("no list", "keine Liste") };
  }
}

/**
 * Wer eine Stufe entscheidet, gegen das Prozessblatt (K38): nennt das Blatt eine Person oder Rolle im Haus, und
 * gibt der Plan (`Konten am Gerät`) oder die App (`ENTSCHEIDER`) die Stufe den Administratoren oder jedem, hält
 * das Kit an. `dir` ist die App oder ihr Bau (`apps/<app>/build`); ohne Plan aus einem Blatt gibt es nichts zu
 * vergleichen. `planText` sticht den Plan im Ordner (bei --plan-aktiv der, der gerade aktiv wird); mit
 * `ohneApp` zählt nur der Plan, weil --plan-aktiv und --formular `ENTSCHEIDER` erst danach schreiben.
 */
function blattEntscheiderFunde(dir, { planText = null, ohneApp = false, aufruf = null } = {}) {
  const appDir = existsSync(join(dir, "plans")) ? dir : existsSync(join(dirname(dir), "plans")) ? dirname(dir) : null;
  if (!appDir) return [];
  let text = planText;
  if (text === null) {
    const aktiv = join(appDir, "plans", "aktiv");
    const datei = existsSync(aktiv) ? readdirSync(aktiv).filter((f) => f.endsWith(".md")).sort().pop() : null;
    if (!datei) return [];
    text = readFileSync(join(aktiv, datei), "utf8");
  }
  const ref = String(text).match(/^(?:Aus dem Prozessblatt|From the process sheet) (\S+?)\.?\s*$/m)?.[1];
  const pfad = ref ? resolve(ROOT, ref) : null;
  if (!pfad || !existsSync(pfad)) return [];
  let sheet;
  try {
    sheet = parseSheet(pfad);
  } catch {
    return [];
  }
  const weiterDatei = join(dir, "backend", "kern", "weiter.mjs");
  const weiterText = !ohneApp && existsSync(weiterDatei) ? readFileSync(weiterDatei, "utf8") : null;
  return entscheiderFunde(sheet, { planText: text, weiterText, appDir: dir, streng: true, aufruf }).filter((f) => !f.hinweis).map((f) => f.text);
}

/**
 * Die Antwort auf „Konten am Gerät“ je Stufe (Kontrakt 16, Fremdtests 11 und 12): wer im Haus entscheidet,
 * entscheidet am Gerät unter einem Konto. `--plan-aktiv` schreibt sie in `ENTSCHEIDER` (kern/weiter.mjs),
 * und die App nennt sie beim Start jeder Stufe dem Gerät: dann entscheidet nur, wen das Blatt nennt.
 * Zurück kommen die Sätze für den Menschen.
 */
function entscheiderAnwenden(app, planText) {
  const weiterDatei = join(app.dir, "backend", "kern", "weiter.mjs");
  if (!existsSync(weiterDatei)) return [];
  let text = readFileSync(weiterDatei, "utf8");
  const zeilen = [];
  const offen = [];
  const jeFlow = new Map();
  for (const [stufe, gelesen] of planEntscheider(planText)) {
    const flow = flowDerStufeIn(app.dir, stufe);
    if (gelesen.art === "offen") {
      offen.push(stufe);
      continue;
    }
    let wert;
    if (gelesen.art === "alle") wert = null;
    else if (gelesen.art === "admin") wert = { rolle: "admin" };
    else if (gelesen.art === "konten") wert = { konten: gelesen.konten };
    else {
      zeilen.push(t(`${stufe}: "${gelesen.antwort}" names no account; write the account names, "admin" or "alle".`, `${stufe}: „${gelesen.antwort}“ nennt kein Konto; schreib die Kontonamen, „admin“ oder „alle“.`));
      continue;
    }
    const vorher = jeFlow.get(flow);
    // Zwei Stufen im selben Lauf: der Kreis des Laufs umfasst beide; je Stufe zieht ihn der Administrator enger.
    if (vorher === undefined) jeFlow.set(flow, { wert, stufen: [stufe] });
    else jeFlow.set(flow, { wert: vorher.wert?.konten && wert?.konten ? { konten: [...new Set([...vorher.wert.konten, ...wert.konten])] } : vorher.wert === null || wert === null ? null : vorher.wert, stufen: [...vorher.stufen, stufe] });
  }
  for (const [flow, { wert, stufen }] of jeFlow) {
    const code = wert === null ? "null" : wert.rolle ? `{ rolle: "admin" }` : `{ konten: ${JSON.stringify(wert.konten)} }`;
    const wer = wert === null ? t("everybody with access", "jeder mit Zugang") : wert.rolle ? t("the administrators", "die Administratoren") : wert.konten.join(", ");
    const zeile = new RegExp(`^  ${flow}: [^\\n]*?,( // [^\\n]*)?$`, "m");
    // Nur im Block ENTSCHEIDER: BEI_NEIN, NAMEN und AUSGAENGE tragen dieselben Flow-Namen.
    const anfang = text.indexOf("export const ENTSCHEIDER = {");
    const ende = anfang < 0 ? -1 : text.indexOf("\n};", anfang);
    const block = ende < 0 ? "" : text.slice(anfang, ende);
    if (!zeile.test(block)) {
      zeilen.push(t(`${stufen.join(", ")}: the line of ${flow} in ENTSCHEIDER (backend/kern/weiter.mjs) is missing; write: ${flow}: ${code},`, `${stufen.join(", ")}: die Zeile von ${flow} in ENTSCHEIDER (backend/kern/weiter.mjs) fehlt; schreib: ${flow}: ${code},`));
      continue;
    }
    text = text.slice(0, anfang) + block.replace(zeile, (_, kommentar = "") => `  ${flow}: ${code},${kommentar.replace(/Konten am Gerät(?:: offen, aus dem Plan mit --plan-aktiv| laut Plan: [^.]*)\./, `Konten am Gerät laut Plan: ${wer}.`)}`) + text.slice(ende);
    zeilen.push(
      t(
        `Who decides ${stufen.join(", ")} (${flow}): ${wer}. The app names it to the device at every start; on the device the administrator can set it per stage as well (Administration, the app, Stages, Decider).`,
        `Wer ${stufen.join(", ")} entscheidet (${flow}): ${wer}. Die App nennt es dem Gerät bei jedem Start; am Gerät kann der Administrator es zusätzlich je Stufe festlegen (Verwaltung, die App, Stufen, Entscheider).`
      )
    );
  }
  writeFileSync(weiterDatei, text);
  // Zwei Stufen mit demselben Kreis (beide „die Administratoren“): die App zählt die zweite Entscheidung nur von einem anderen
  // Menschen als die erste (vier Augen, kern/vorgaenge.mjs). Gesagt wird es, damit niemand meint, der Kreis allein trenne sie
  // (Fremdtest 11 nach K37, Runde 1: Frau Brückner hätte „Labor“ gewählt und selbst zugestimmt).
  const gleich = [...jeFlow.values()].filter((x) => x.wert?.rolle);
  if (gleich.length > 1) {
    const stufen = gleich.flatMap((x) => x.stufen);
    zeilen.push(
      t(
        `${stufen.join(" and ")} are both decided by the administrators. The app counts a decision only from somebody who has not decided another stage of the same case (four eyes); if the same person decides anyway, it does not count and the stage is requested anew. More exact: name the account of each person ("accounts on the device: <name>").`,
        `${stufen.join(" und ")} entscheiden beide die Administratoren. Die App zählt eine Entscheidung nur von jemandem, der an demselben Vorgang keine andere Stufe entschieden hat (vier Augen); entscheidet doch derselbe, zählt es nicht, und die Stufe wird neu angefragt. Genauer wird es mit dem Konto jeder Person („Konten am Gerät: <name>“).`
      )
    );
  }
  if (offen.length) {
    zeilen.push(
      t(
        `Still open, who decides on the device: ${offen.join(", ")}. Until the plan names the accounts, everybody the app is released to may decide there. Ask, write the answer into the line ("accounts on the device: <name>"), then --plan-aktiv, or --formular once the plan is active.`,
        `Noch offen, wer am Gerät entscheidet: ${offen.join(", ")}. Bis der Plan die Konten nennt, darf dort jeder entscheiden, dem die App freigegeben ist. Frag nach, schreib die Antwort in die Zeile („Konten am Gerät: <name>“), dann --plan-aktiv, oder --formular, wenn der Plan schon aktiv ist.`
      )
    );
  }
  return zeilen;
}

/**
 * Was die Antworten auf die Kontofrage heißen. „Konto am Gerät: nein, … trägt ein“: der Text der
 * Freigabe sagt, wer im Haus einträgt, und die Meldung sagt, wem der Administrator den Flow freigibt.
 * Bis dahin verlangte `--plan-aktiv` die Antwort und benutzte sie nicht (Fremdtest A nach PR 140).
 */
function kontenAnwenden(app, planText) {
  const zeilen = [];
  for (const m of String(planText).matchAll(/^- (?:(?:Nach Schritt|After step) \d+, )?([^:(,\n]+?)\s*[:(,].*?(?:Konto am Gerät|Account on the device): (?:nein|no)\b[,:;]?\s*(.+?)\s*$/gim)) {
    const stufe = m[1].trim();
    const antwort = m[2].replace(/[.\s]+$/, "");
    const bedingt = join(app.dir, "flows", `${conditionalFlowName(stufe)}.md`);
    const datei = existsSync(bedingt) ? bedingt : join(app.dir, "flows", "freigabe.md");
    if (existsSync(datei)) {
      const text = readFileSync(datei, "utf8");
      // Der Satz „entscheidet: …“ steht umbrochen im Text der Freigabe; die Antwort kommt dahinter.
      const neu = text.replace(/(Zu entscheiden:\s+[^.]*?entscheidet:\s+[^.]*?)\./, (_, kopf) => (kopf.includes("eingetragen im Haus") ? `${kopf}.` : `${kopf}, eingetragen im Haus: ${antwort}.`));
      if (neu !== text) writeFileSync(datei, neu);
    }
    zeilen.push(
      t(
        `${stufe}: no account on the device (${antwort}). In ${relative(app.dir, datei)} the approval says so; on the device the administrator releases that flow to whoever enters the decision.`,
        `${stufe}: kein Konto am Gerät (${antwort}). In ${relative(app.dir, datei)} sagt es der Text der Freigabe; am Gerät gibt der Administrator diesen Flow der Person frei, die die Entscheidung einträgt.`
      )
    );
  }
  // Sieht jeder nur die eigenen, und hat das Haus ein Wort für die Akte: das ist Muster 7.
  const wort = akteAusText(planText);
  // Ein Wort für die Akte heißt: nicht jeder sieht alles (sonst stünde „-“ da). Ein „nur die eigenen“ muss nicht dabei
  // stehen: „Hausmeister sehen nur die Aufträge ihrer Häuser“ (Fremdtest 12 nach K35); `--build` hält dann an.
  if (wort && wort !== "-" && !existsSync(join(app.dir, "backend", "kern", "mandanten.mjs"))) {
    zeilen.push(
      t(
        `The plan names what a file is called here (${wort}): whoever sees only their own needs pattern 7, node .ara/tools/app.mjs --app ${app.name} --add-pattern clients.`,
        `Der Plan nennt, wie die Akte im Haus heißt (${wort}): wer nur die eigenen sieht, braucht Muster 7, node .ara/tools/app.mjs --app ${app.name} --add-pattern clients.`
      )
    );
  }
  return zeilen;
}

/**
 * Das Formular „Neu“ aus dem aktiven Plan in die App schreiben (`backend/kern/formular.json`), und
 * sagen, was geschah. Eine App ohne die Datei (von vor 0.104.0) bekommt nur einen Hinweis.
 */
function formularAusDemPlan(app, file, formular, planText = "") {
  if (!formular) return [];
  if (!formular.felder) {
    return [t(`The plan names no fields under "Fields per form": the form "Neu" stays the scaffold's (title, selection, positions, due date).`, `Der Plan nennt unter „Felder je Formular“ keine Felder: das Formular „Neu“ bleibt das der Vorlage (Titel, Auswahl, Positionen, Fällig).`)];
  }
  if (!appFormular(app.dir)) {
    return [t(`The plan names ${formular.felder.length} fields, and this app has no ${FORMULAR_DATEI} (it is older than kit 0.104.0): its form follows the plan only by hand.`, `Der Plan nennt ${formular.felder.length} Felder, und diese App hat keine ${FORMULAR_DATEI} (sie ist älter als Kit 0.104.0): ihr Formular folgt dem Plan nur von Hand.`)];
  }
  formularSchreiben(app.dir, formular, file);
  // Fragt das Formular die Auswahlliste nicht, gehen die Beispielfirmen der Vorlage nicht mit ins Paket (Fremdtests 11 und 12).
  const ohneListe = !formular.felder.some((f) => f.typ === "liste") && auswahlIstBeispiel(app.dir) && auswahlSchreiben(app.dir, { eintraege: [] });
  // Erst das Formular, dann was daraus für die Bedingungen der Stufen folgt.
  return [
    ...formularZeilen(formular),
    ...(ohneListe
      ? [t(`The scaffold's sample companies are gone from ${AUSWAHL_DATEI}: the plan names no list for the field "auswahl" of the scaffold (choice fields of the form keep their values).`, `Die Beispielfirmen der Vorlage sind aus ${AUSWAHL_DATEI} entfernt: der Plan nennt keine Liste für das Feld „auswahl“ der Vorlage (Auswahlfelder des Formulars behalten ihre Werte).`)]
      : []),
    ...bedingungenAusFormular(app, formular.felder, planText).map((zeile) => zeile.replace(/<app>/g, app.name)),
  ];
}

/** Ein Block `export const <NAME> = {…};` aus backend/kern/weiter.mjs der App, als Objekt, oder `{}`. */
function weiterBlock(dir, name) {
  const datei = join(dir, "backend", "kern", "weiter.mjs");
  if (!existsSync(datei)) return {};
  const m = readFileSync(datei, "utf8").match(new RegExp(`^export const ${name} = (\\{[\\s\\S]*?^\\});`, "m"));
  if (!m) return {};
  try {
    // Die eigene Datei der App, Objekte aus Zeichenketten, Zahlen und Wahrheitswerten.
    return new Function(`return (${m[1]});`)() ?? {};
  } catch {
    return {};
  }
}

/**
 * Der Abschnitt „Wer was sieht“ der README, aus dem, was die App wirklich tut: wer welche Vorgänge sieht (Muster 7 oder
 * jeder), wer welches Feld sieht und einträgt (kern/sicht.mjs), die Spalten des Boards mit „Wer zieht hierher“ und „Erst
 * wenn eingetragen“ (kern/stufen.mjs), und wo die Begründung einer Entscheidung steht. Bis 0.107.0 schrieb ihn nur
 * `--add-pattern clients`, einmal, und er sagte „jede Person sieht nur, was ihr zugeordnet ist“, auch wo der Plan später
 * „Technik und Sachbearbeitung sehen alles“ sagte (Fremdtest 12 nach K35). Jetzt schreiben ihn `--plan-aktiv`, `--formular`
 * und das Muster neu, jedes Mal ganz.
 */
function readmeSichtSchreiben(app) {
  const datei = join(app.dir, "README.md");
  if (!existsSync(datei)) return false;
  const server = existsSync(join(app.dir, "backend", "server.mjs")) ? readFileSync(join(app.dir, "backend", "server.mjs"), "utf8") : "";
  const mitAkten = /mandantenFall/.test(server);
  const sicht = appSicht(app.dir);
  const staende = appStaende(app.dir);
  const entscheider = weiterBlock(app.dir, "ENTSCHEIDER");
  const namen = weiterBlock(app.dir, "NAMEN");
  const formular = appFormular(app.dir);
  const konten = (rolle) => {
    const w = sicht?.rollen?.[rolle];
    if (!w) return `${rolle} (Konten noch offen: bis der Plan sie nennt, gehört niemand dazu)`;
    if (w.alle) return `${rolle} (jeder mit Zugang)`;
    if (w.zugeordnet) return `${rolle} (wer den Fall sieht, weil er unter „${wort.mehrzahl}“ zugeordnet ist)`;
    if (w.rolle) return `${rolle} (die Administratoren)`;
    if (w.stufe) return `${rolle} (wer „${namen[w.stufe] ?? w.stufe}“ entscheidet${entscheider[w.stufe]?.konten ? `: ${entscheider[w.stufe].konten.join(", ")}` : ""})`;
    return `${rolle} (${(w.konten ?? []).join(", ")})`;
  };
  const wort = (() => {
    // Der aktive Plan, auch wenn `app.plans` ihn noch nicht kennt (das Muster kommt vor `--plan-aktiv`); `parseAkte` gibt
    // `{ wort }` (Fremdtest 12 nach K36: „undefined“ statt „Häuser“).
    const ordner = join(app.dir, "plans", "aktiv");
    const datei = app.plans?.aktiv?.[0]?.file ?? (existsSync(ordner) ? readdirSync(ordner).filter((f) => f.endsWith(".md")).sort()[0] : null);
    const roh = datei ? akteAusText(readFileSync(join(ordner, datei), "utf8")) : null;
    const w = roh && roh !== "-" ? parseAkte(roh) : null;
    if (w?.wort) return w.wort;
    // Sonst das Wort, das die App schon trägt (frontend/src/akte.ts, `WORT`), und erst zuletzt „Akten“.
    const akte = join(app.dir, "frontend", "src", "akte.ts");
    const getragen = existsSync(akte) ? readFileSync(akte, "utf8").match(/export const WORT[^=]*=\s*(\{[^\n]*\});/)?.[1] : null;
    try {
      if (getragen) return JSON.parse(getragen);
    } catch {}
    return { mehrzahl: "Akten", dativ: "Akte" };
  })();
  const stufenKonten = [...new Set(Object.values(entscheider).flatMap((e) => e?.konten ?? []))];
  const zeilen = [];
  // Wer laut Plan nichts in der App sieht, bekommt sie nicht: das hält allein die Freigabe am Gerät (Fremdtests 13 und 15 nach K38).
  const ordner = join(app.dir, "plans", "aktiv");
  const plan = existsSync(ordner) ? readdirSync(ordner).filter((f) => f.endsWith(".md")).sort().map((f) => readFileSync(join(ordner, f), "utf8")).join("\n") : "";
  const ohne = ohneZugangAusText(plan);
  zeilen.push(
    ohne.length
      ? `- **Wer die App nicht bekommt**: ${ohne.join(", ")}. Der Plan sagt, dass sie darin nichts sehen. Das hält allein die Freigabe am Gerät: gibt der Administrator ihnen die App trotzdem frei, sehen sie jeden Vorgang und jedes nicht eingeschränkte Feld.`
      : "- **Wer die App nicht bekommt**: jeder, der keinen Vorgang sehen soll. Das hält allein die Freigabe am Gerät: wem der Administrator die App freigibt, der sieht, was hier darunter steht."
  );
  if (mitAkten) {
    const alle = (sicht?.alleAkten ?? []).map(konten);
    zeilen.push(
      `- **Welche Vorgänge**: jede Person sieht die ${wort.mehrzahl}, denen sie zugeordnet ist, und deren Vorgänge; die Verwaltung ordnet unter „${wort.mehrzahl}“ zu.` +
        (/^\s*alleSehen:\s*true\b/m.test(server) || /"?rolle"?:\s*"admin"/.test(JSON.stringify(Object.values(entscheider))) ? " Die Verwaltung (wer die Rolle des Administrators hat) sieht alle." : "") +
        (stufenKonten.length ? ` Wer laut Plan eine Stufe entscheidet (${stufenKonten.join(", ")}), sieht jede.` : "") +
        (alle.length ? ` Ebenso sehen jede, ohne zugeordnet zu sein: ${alle.join("; ")}.` : "")
    );
  } else {
    zeilen.push("- **Welche Vorgänge**: jede Person, der der Administrator die App freigegeben hat, sieht jeden Vorgang.");
  }
  const regeln = Object.entries(sicht?.sicht ?? {});
  if (regeln.length) {
    for (const [name, r] of regeln) {
      const bez = formular?.felder?.find((f) => f.name === name)?.bezeichnung ?? formular?.anhaenge?.find((a) => a.name === name)?.bezeichnung ?? name;
      const aendern = r.aendern?.length ? r.aendern : r.sehen;
      zeilen.push(`- **${bez}** sehen nur: ${r.sehen.map(konten).join("; ") || "niemand"}. Eintragen: ${aendern.map(konten).join("; ") || "niemand"}. Wer es nicht sieht, bekommt es vom Backend gar nicht erst.`);
    }
    // Was nicht eingeschränkt ist, beim Namen: sonst glaubt man ein personenbezogenes Feld geschützt (Fremdtest 11 nach K36).
    const frei = (formular?.felder ?? []).filter((f) => !regeln.some(([name]) => name === f.name)).map((f) => `„${f.bezeichnung || f.name}“`);
    if (frei.length) zeilen.push(`- **Alle übrigen Felder** (${frei.join(", ")}) sieht jeder, der den Vorgang sieht.`);
  } else {
    zeilen.push("- **Felder**: jedes Feld sieht und trägt ein, wer den Vorgang sieht.");
  }
  if (staende) {
    const spalten = staende.ablauf.map((s) => s.name);
    const freigabeIndex = staende.ablauf.findIndex((s) => s.freigabe);
    const erste = staende.ablauf[freigabeIndex]?.name;
    const spaeter = Object.entries(namen).filter(([flow, n]) => n !== erste && !/_eilig$|_klaerung$/.test(flow)).map(([, n]) => n);
    if (spaeter.length && freigabeIndex >= 0) spalten.splice(freigabeIndex + 1, 0, ...spaeter);
    // Die Spalte „Wartet auf …“, die die App selbst setzt (`jeStufe` in kern/stufen.mjs, `NACHTRAG` in server.mjs).
    const aufEntscheidung = new Set(Object.values(weiterBlock(app.dir, "WARTET_AUF")).flat());
    const wartet = /\bnachtrag: NACHTRAG\b/.test(server)
      ? [...(formular?.felder ?? []).filter((f) => !f.nachNein && (f.vorEntscheidung || (aufEntscheidung.has(f.name) && !f.pflicht))), ...(formular?.anhaenge ?? []).filter((a) => a.vorEntscheidung)].map((f) => f.bezeichnung || f.name)
      : [];
    const wartetSpalte = wartet.length === 1 ? `Wartet auf ${wartet[0]}` : "Wartet auf Nachtrag";
    if (wartet.length && freigabeIndex >= 0) spalten.splice(freigabeIndex + 1, 0, wartetSpalte);
    // Nach der Entscheidung geht eine Karte Spalte für Spalte vorwärts, eine Spalte eines anderen Ausgangs lässt sie aus.
    zeilen.push(`- **Board**: ${spalten.map((s) => `„${s}“`).join(", ")}${staende.aus.length ? `, daneben ${staende.aus.map((s) => `„${s.name}“`).join(", ")}` : ""}.${spaeter.length ? ` Entscheidet nach „${erste}“ noch ${spaeter.map((s) => `„${s}“`).join(" oder ")}, steht die Karte in deren Spalte, solange dort entschieden wird.` : ""}${wartet.length ? ` Hat „${erste}“ entschieden und fehlt noch ${wartet.map((x) => `„${x}“`).join(" oder ")}, steht sie unter „${wartetSpalte}“, bis es nachgetragen ist.` : ""} Nach der Entscheidung zieht man eine Karte Spalte für Spalte weiter (zurück in jede frühere); eine Spalte, die einen anderen Ausgang nennt, lässt sie aus.`);
    for (const s of [...staende.ablauf, ...staende.aus]) {
      const teile = [];
      if (s.ziehenBei && Object.keys(s.ziehenBei).length) {
        teile.push(`dorthin zieht ${Object.entries(s.ziehenBei).map(([weg, rollen]) => `bei „${weg}“ nur ${rollen.map(konten).join("; ")}`).join(", ")}${s.ziehen?.some((r) => !Object.values(s.ziehenBei).flat().includes(r)) ? `, sonst ${s.ziehen.filter((r) => !Object.values(s.ziehenBei).flat().includes(r)).map(konten).join("; ")}` : ""}`);
      } else if (s.ziehen?.length) teile.push(`dorthin zieht nur ${s.ziehen.map(konten).join("; ")}`);
      if (s.erstWenn?.length) teile.push(`erst, wenn eingetragen ist: ${s.erstWenn.map((n) => `${formular?.felder?.find((f) => f.name === n)?.bezeichnung ?? n}${formular?.felder?.find((f) => f.name === n)?.nurWeg ? ` (nur bei „${formular.felder.find((f) => f.name === n).nurWeg}“)` : ""}`).join(", ")}`);
      if (s.frist) teile.push(`von dort soll ein Fall ${s.frist.arbeitstage === 0 ? "am selben Arbeitstag" : s.frist.arbeitstage ? `nach ${s.frist.arbeitstage} ${s.frist.arbeitstage === 1 ? "Arbeitstag" : "Arbeitstagen"}` : `nach ${s.frist.minuten % 1440 === 0 ? `${s.frist.minuten / 1440} ${s.frist.minuten === 1440 ? "Tag" : "Tagen"}` : s.frist.minuten % 60 === 0 ? `${s.frist.minuten / 60} ${s.frist.minuten === 60 ? "Stunde" : "Stunden"}` : `${s.frist.minuten} Minuten`}`} weiter sein, sonst steht „überfällig“ an der Karte`);
      if (s.klaerung) teile.push(`dort steht ein Fall nach einem Nein, mit dem Satz dazu, auch während die frühere Stufe noch einmal entscheidet${/klaerungAblehnbar:\s*true/.test(server) && staende.aus.some((x) => x.abgelehnt) ? `; geht es nicht weiter, zieht ihn mit einem Grund nach „${staende.aus.find((x) => x.abgelehnt).name}“, wer den Wert nach dem Nein einträgt (gibt es keinen: wer einreichte) oder eine Stufe entscheidet` : ""}`);
      // Ein abgelehnter Fall lässt sich abschließen; das sagt die README, sonst sucht man den Schritt (Fremdtest 13 nach K36).
      if (s.abgelehnt && staende.ablauf.length) teile.push(`von dort zieht man einen Fall nach „${staende.ablauf.at(-1).name}“, wenn getan ist, was nach der Ablehnung noch zu tun ist`);
      if (teile.length) zeilen.push(`  - „${s.name}“: ${teile.join("; ")}.`);
    }
  }
  if (staende && [...staende.ablauf, ...staende.aus].some((s) => s.erstWenn?.length)) {
    zeilen.push("- **Nach der Entscheidung eingetragen** (was eine Spalte verlangt): das trägt ein, wer den Fall dorthin zieht, und solange der Fall davor steht, nimmt es derselbe wieder zurück.");
  }
  if ((formular?.anhaenge ?? []).length) {
    zeilen.push(`- **Anhänge**: ${formular.anhaenge.map((a) => `${a.bezeichnung}${a.pflicht ? " (Pflicht, bevor der Vorgang weitergeht)" : a.vorEntscheidung ? " (nötig vor der Entscheidung: ohne ihn geht es nach dem Ja nicht weiter)" : ""}`).join(", ")}. „Neu“ fragt danach, im Datensatz kommen sie unter „Anhänge“ dazu, auch während entschieden wird.`);
  }
  zeilen.push("- **Begründung**: was jemand zu seiner Entscheidung schreibt, steht danach am Vorgang unter „Notizen“; dort liest es, wer als Nächstes entscheidet.");
  // K37: die App schützt Begründung, Notiz und Anhang selbst, statt nur zu warnen (Fremdtests 11, 12 und 14 nach K36, Runde 4).
  if (regeln.length) {
    zeilen.push("  Eine Begründung, eine Notiz oder ein Anhang, der sich auf ein eingeschränktes Feld bezieht, ist nur für alle, die das Feld sehen, und für den, der ihn schrieb: das Backend lässt ihn für alle anderen weg. Dazu bezieht er sich, wenn er das Feld beim Namen oder seinen Betrag nennt, wenn er in einer Stufe entsteht, die über das Feld entscheidet, und von Geld spricht, oder wenn man ihn ausdrücklich so anlegt. Am Eintrag steht dann „nur für alle, die … sehen“, und der Grund an der Karte verweist auf die Notiz, statt die Begründung zu nennen. Ein PDF ohne Art, das jemand anhängt, der die Beträge sieht, gilt als eines mit Beträgen; die App fragt dabei, ob es für alle ist.");
    zeilen.push("- **Klärung nach einem Nein**: ein eingeschränktes Feld trägt dort nur ein, wer es sieht und ändern darf. Gibt es einen Wert nach dem Nein, ändert sich nur er, und neu eingereicht kommt die Stufe wieder, sobald er über ihrer Schwelle liegt; sonst ändert sich kein Betrag, über den entschieden wurde, und die Stufe entscheidet auf demselben Weg noch einmal. Was erst nach der Freigabe eingetragen wird, geht in der Klärung nicht und danach nicht über den entschiedenen Betrag. Wer an einem Vorgang eine Stufe entschieden hat, entscheidet keine andere (vier Augen).");
  }
  const abschnitt = `## Wer was sieht\n\n${zeilen.join("\n")}\n`;
  // „Wer entscheidet“ unter „Wer was darf“: je Stufe, wer am Gerät wirklich entscheidet (ENTSCHEIDER), nicht nur die Person aus dem
  // Blatt (Fremdtest 13 nach K36: beide Stufen bei den Administratoren, die README nannte nur die Personen).
  const amGeraet = (flow) => {
    const e = entscheider[flow];
    if (e === undefined) return null;
    return e === null ? "jeder mit Zugang" : e.rolle ? "die Administratoren" : (e.konten ?? []).join(", ");
  };
  const darfText = (vorlage) => {
    let neu = vorlage.replace(/ Am Gerät entscheidet[^.]*\./g, "");
    for (const [flow, n] of Object.entries(namen ?? {})) {
      if (/_eilig$|_klaerung$/.test(flow) || !amGeraet(flow)) continue;
      neu = neu.replace(new RegExp(`^(  - ${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}: [^\n]*)$`, "m"), (z) => `${z} Am Gerät entscheidet: ${amGeraet(flow)}${entscheider[flow] === null ? " (bis der Plan die Konten nennt)" : ""}.`);
    }
    return neu;
  };
  const planKonten = [...new Set([...stufenKonten, ...Object.values(sicht?.rollen ?? {}).flatMap((w) => w?.konten ?? [])])];
  const text = ausprobierenNachziehen(darfText(readFileSync(datei, "utf8")), { mitAkten, wort, formular, staende, namen, beiNein: weiterBlock(app.dir, "BEI_NEIN"), wartetAuf: weiterBlock(app.dir, "WARTET_AUF"), klaerenAn: weiterBlock(app.dir, "KLAEREN_AN"), konten: planKonten, alleSehen: (sicht?.alleAkten ?? []).flatMap((r) => sicht?.rollen?.[r]?.konten ?? []).concat(stufenKonten).filter((k, i, a) => a.indexOf(k) === i) });
  const neu = /^## Wer was sieht$/m.test(text)
    ? text.replace(/^## Wer was sieht\n[\s\S]*?(?=^## |(?![\s\S]))/m, `${abschnitt}\n`)
    : text.replace(/^## So probieren Sie sie aus$/m, `${abschnitt}\n## So probieren Sie sie aus`);
  writeFileSync(datei, neu.replace(/\n{3,}/g, "\n\n"));
  return true;
}

/**
 * Die Schritte unter „So probieren Sie sie aus“, nachgezogen auf das, was der Plan gebracht hat (Fremdtests 12 bis 14 nach
 * K36): mit Muster 7 zuerst eine Akte zuordnen; ein Wert, der erst nachgetragen wird, beim Namen; und je späterer Stufe,
 * was ihr Nein tut. Jedes Mal ganz, die eigenen Zeilen erkennt es am Anfang „Nein bei“.
 */
function ausprobierenNachziehen(text, { mitAkten, wort, formular, staende, namen, beiNein = {}, wartetAuf = {}, klaerenAn = {}, konten = [], alleSehen = [] }) {
  const m = text.match(/^## So probieren Sie sie aus\n([\s\S]*?)(?=^## |(?![\s\S]))/m);
  if (!m) return text;
  let teil = m[1];
  // Schritt 1 jedes Mal neu: das Wort der Akte kann erst mit dem Plan feststehen (Fremdtest 14 nach K36: „Akten“ statt „Objekte“),
  // und wer welche Konten braucht, sagt der Plan (Fremdtest 12 nach K36: „einem oder zwei Konten“ reichte nicht bis zur Zustimmung).
  // Der Satz steht am Ende von Schritt 1: bis zum Zeilenende weg, auch in jeder älteren Fassung (Fremdtests 12 und 14 nach K36, Runde 4: doppelt).
  teil = teil.replace(/ Dann unter „[^“]+“ einen Eintrag anlegen[^\n]*/g, "");
  if (konten.length) teil = teil.replace(/einem oder zwei Konten freigeben|den Konten freigeben, die der Plan nennt \([^)]*\)(?:, und allen, die Fälle anlegen oder sehen sollen)?/, `den Konten freigeben, die der Plan nennt (${konten.join(", ")}), und allen, die Fälle anlegen oder sehen sollen`);
  const zuordnen = alleSehen.length
    ? ` Dann unter „${wort.mehrzahl}“ einen Eintrag anlegen und ihn den Konten zuordnen, die nur ihre eigenen sehen: ohne Zuordnung legen sie keinen Vorgang an (${alleSehen.join(", ")} sehen jede, ohne zugeordnet zu sein).`
    : ` Dann unter „${wort.mehrzahl}“ einen Eintrag anlegen und ihn dem Konto zuordnen, das den Fall anlegt: ohne Zuordnung legt es keinen Vorgang an.`;
  if (mitAkten) teil = teil.replace(/^(1\. .*?)$/m, (z) => `${z}${zuordnen}`);
  // Ohne Gerät gibt es keine Anmeldung und mit Muster 7 damit keine Akte; in einer App ohne das Muster verwirrt der Satz (Fremdtest 11 nach K38).
  teil = teil.replace(/ Mit Muster 7 legt ohne Gerät niemand eine Akte an, also auch keinen Vorgang\.| Ohne Anmeldung legt dort niemand etwas unter „[^“]+“ an, also auch keinen Vorgang\./g, "");
  if (mitAkten) teil = teil.replace(/^(Ohne Gerät, nur Formular und Board: [^\n]*)$/m, (z) => `${z} Ohne Anmeldung legt dort niemand etwas unter „${wort.mehrzahl}“ an, also auch keinen Vorgang.`);
  // Nur was eine Entscheidung braucht (WARTET_AUF), nicht was erst zum Erledigen gehört („Erst wenn eingetragen“).
  const danach = new Set([...(staende?.ablauf ?? []), ...(staende?.aus ?? [])].flatMap((s) => s.erstWenn ?? []));
  const gewartet = new Set(Object.values(wartetAuf ?? {}).flat());
  // Ohne `WARTET_AUF` entscheidet kein Nachtrag, ob eine Stufe kommt: dann kein Satz dazu (Fremdtest 13 nach K36 nannte die
  // Gutschrift, die erst nach der Entscheidung gebucht wird, und die Bedingung las den Schadenswert).
  const spaeter = (formular?.felder ?? []).filter((f) => gewartet.has(f.name) && !danach.has(f.name)).map((f) => `„${f.bezeichnung || f.name}“`);
  // Ein Feld, das „Neu“ fragt und das leer bleiben darf, steht dort auch (Fremdtest 11 nach K38, Runde 1).
  const nurDanach = (formular?.felder ?? []).filter((f) => gewartet.has(f.name) && !danach.has(f.name)).every((f) => f.nachher);
  const alt = " Entsteht der Wert erst später, ihn am Vorgang unter „Nachtragen“ eintragen, auch schon, während entschieden wird.";
  const neuSatz = spaeter.length
    ? ` ${spaeter.join(", ")} ${nurDanach ? `${spaeter.length > 1 ? "stehen" : "steht"} nicht in „Neu“` : `${spaeter.length > 1 ? "dürfen" : "darf"} in „Neu“ leer bleiben`}: den Fall ohne diese Angabe anlegen und einreichen, dann am Vorgang unter „Nachtragen“ eintragen, auch schon, während entschieden wird; erst damit entscheidet sich, ob die Stufe kommt.`
    : "";
  teil = teil.split(alt).join(neuSatz).replace(/ „[^“]+“(?:, „[^“]+“)* (?:(?:steht|stehen) nicht in „Neu“|(?:darf|dürfen) in „Neu“ leer bleiben): [^\n]*?ob die Stufe kommt\./g, neuSatz);
  if (spaeter.length) teil = teil.replace(/Einen solchen Fall anlegen und sehen/g, "Einen solchen Fall durchspielen und sehen");
  // Stand der Satz nie da (die Vorlage schrieb ihn nur bei einem Feld „nachher“), kommt er an die Zeile der späteren Stufe
  // (Fremdtest 14 nach K36, Runde 3: ohne geschätzten Betrag blieb „Gutschrift“ auf „Angabe fehlt“, und die README schwieg).
  if (spaeter.length && !teil.includes(neuSatz.trim())) teil = teil.replace(/^(\d+\. Die Stufe „[^\n]*?)$/m, (z) => `${z}${neuSatz}`);
  // Je spätere Stufe ihr Nein (BEI_NEIN): sonst probiert niemand die Klärung (Fremdtests 12 und 14 nach K36).
  const klaerung = [...(staende?.ablauf ?? []), ...(staende?.aus ?? [])].find((s) => s.klaerung)?.name;
  const abgelehnt = (staende?.aus ?? []).find((s) => s.abgelehnt)?.name ?? "Abgelehnt";
  const nachNein = (formular?.felder ?? []).filter((f) => f.nachNein).map((f) => `„${f.bezeichnung || f.name}“`);
  const erste = staende?.ablauf?.find((s) => s.freigabe)?.name;
  const zeilen = teil.split("\n").filter((z) => !/^\d+\. Nein bei „/.test(z));
  let nummer = Math.max(0, ...zeilen.map((z) => Number(z.match(/^(\d+)\. /)?.[1] ?? 0)));
  const neinZeilen = [];
  for (const [flow, n] of Object.entries(namen ?? {})) {
    if (n === erste || /_eilig$|_klaerung$/.test(flow) || flow === "freigabe") continue;
    const art = String(beiNein[flow] ?? "abgelehnt");
    const was =
      art === "klaeren" && klaerenAn[flow] && klaerenAn[flow] !== "weiter" && klaerenAn[flow] !== flow && namen?.[klaerenAn[flow]]
        ? // Klärt eine frühere Stufe, geht der Fall gleich an sie, ohne neu einzureichen (Fremdtest 11 nach K36).
          `der Fall steht danach${klaerung ? ` in der Spalte „${klaerung}“` : ""} und geht gleich wieder an „${namen[klaerenAn[flow]]}“, die dort neu entscheidet, mit dem Grund an der Karte und der Begründung unter „Notizen“; ändern und neu einreichen muss niemand`
        : art === "klaeren"
        ? `der Fall steht danach${klaerung ? ` in der Spalte „${klaerung}“` : " wieder in Arbeit"}, die Begründung unter „Notizen“${nachNein.length ? `; dort ${nachNein.join(", ")} eintragen und neu einreichen` : "; dort ändern und neu einreichen"}`
        : art === "genehmigt"
          ? "das Ja davor bleibt stehen, die Karte rückt weiter"
          : art.startsWith("ausgang:") || art === "ohne"
            ? null
            : `der Fall steht unter „${abgelehnt}“, mit der Begründung`;
    if (was) neinZeilen.push(`${++nummer}. Nein bei „${n}“: als die Person, die dort entscheidet, unter „Freigaben“ mit Begründung ablehnen; ${was}.`);
  }
  if (neinZeilen.length) {
    const letzte = zeilen.reduce((i, z, j) => (/^\d+\. /.test(z) ? j : i), -1);
    zeilen.splice(letzte + 1, 0, ...neinZeilen);
  }
  return text.replace(m[0], `## So probieren Sie sie aus\n${zeilen.join("\n")}`);
}

/**
 * Die Stände am Board und die Sicht je Feld aus dem aktiven Plan in die App schreiben (`lib/planteile.mjs`, K35), und
 * sagen, was geschah. `pruefen` gibt nur die Fehler, ohne zu schreiben: `--plan-aktiv` hält damit an, bevor es verschiebt.
 */
function planteileAnwenden(app, file, planText, { pruefen = false } = {}) {
  const formular = appFormular(app.dir);
  // Die Felder des Plans gehen vor: in einer frischen App steht noch das Formular der Vorlage, und „Erst wenn eingetragen“
  // nennt ein Feld, das erst dieser Plan bringt (Fremdtests 11 und 12 nach K36). Nennt der Plan keine, das der App.
  const ausPlan = formularAusPlan(planText).felder ?? [];
  const felderDesPlans = ausPlan.length ? [...ausPlan, ...(formular?.felder ?? []).filter((f) => !ausPlan.some((p) => p.name === f.name))] : formular?.felder ?? [];
  const staende = staendeAusPlan(planText, { bisher: appStaende(app.dir), wege: neinWege(app.dir), felder: felderDesPlans });
  const sicht = sichtAusPlan(planText, felderDesPlans, formularAusPlan(planText).anhaenge ?? formular?.anhaenge ?? []);
  const fehler = [...staende.fehler.map((f) => `${t(STAENDE_KOPF.en, STAENDE_KOPF.de)}: ${f}`), ...(sicht?.fehler ?? []).map((f) => `${t(SICHT_KOPF.en, SICHT_KOPF.de)}: ${f}`)];
  // Ein Pflichtfeld in „Neu“, das nur Rollen ohne Konten eintragen: dann legt niemand einen Vorgang an (Fremdtest 13 nach K36).
  // „nachtragen bei <Ausgang>“ nennt einen Ausgang einer Weiche; sonst nähme die App das Feld nie an.
  const worte = Object.values(weiterBlock(app.dir, "AUSGAENGE")).flatMap((je) => Object.values(je ?? {}).map((a) => a?.wort)).filter(Boolean);
  for (const f of felderDesPlans.filter((x) => x.nurWeg)) {
    const wege = f.nurWeg.split(/\s*[,/;]\s*|\s+(?:oder|und|or|and)\s+/i).map((w) => w.trim().toLowerCase()).filter(Boolean);
    const kennt = (w) => worte.some((x) => x.toLowerCase() === w);
    if (worte.length && !kennt(f.nurWeg.toLowerCase()) && !(wege.length && wege.every(kennt))) {
      fehler.push(
        t(
          `"${f.bezeichnung}": "nachtragen bei ${f.nurWeg}" names no outcome of a switch (${worte.join(", ")}). Write the outcome as the switch names it.`,
          `„${f.bezeichnung}“: „nachtragen bei ${f.nurWeg}“ nennt keinen Ausgang einer Weiche (${worte.join(", ")}). Schreib den Ausgang so, wie die Weiche ihn nennt.`
        )
      );
    }
  }
  const offenRolle = (rolle) => (sicht?.offen ?? []).includes(rolle) || (sicht?.rollen && !(rolle in sicht.rollen));
  // Ein Pflichtfeld in „Neu“, das nur einträgt, wer die erste Stufe entscheidet („Herr Yilmaz schätzt die Reparaturkosten“):
  // dann reicht er selbst ein, und wer einreicht, entscheidet am Gerät nie; die Frist der Stufe begänne zudem erst, wenn er
  // den Fall schon angesehen hat (Fremdtest 15 nach K37, Runde 1). Ein solches Feld entsteht in der Entscheidung: „nachtragen“.
  const weiterDatei = join(app.dir, "backend", "kern", "weiter.mjs");
  const weiterQuelle = existsSync(weiterDatei) ? readFileSync(weiterDatei, "utf8") : "";
  const ersterFlow = /^export const ERSTER_FLOW = "([a-z0-9_]+)";/m.exec(weiterQuelle)?.[1] ?? null;
  const ersterEntscheider = ersterFlow ? new RegExp(`^export const ENTSCHEIDER = \\{[\\s\\S]*?^  ${ersterFlow}: [^\\n]*?//([^\\n]*)$`, "m").exec(weiterQuelle)?.[1] ?? "" : "";
  const ersteKonten = [...planEntscheider(planText)].filter(([stufe]) => flowDerStufeIn(app.dir, stufe) === ersterFlow).flatMap(([, g]) => g.konten ?? []);
  for (const [name, r] of Object.entries(sicht?.regeln ?? {})) {
    const feld = felderDesPlans.find((f) => f.name === name);
    if (!feld || !feld.pflicht || feld.nachher || feld.nachNein || (!ersterEntscheider && !ersteKonten.length)) continue;
    const wer = r.aendern?.length ? r.aendern : r.sehen ?? [];
    // Auch über die Konten: „Werkstattleitung: yilmaz“, und yilmaz entscheidet die erste Stufe (Fremdtest 15 nach K38, Runde 2).
    const nurErste = (rolle) => {
      const konten = sicht.rollen?.[rolle]?.konten ?? [];
      return ersterEntscheider.toLowerCase().includes(rolle.toLowerCase()) || (konten.length > 0 && ersteKonten.length > 0 && konten.every((k) => ersteKonten.includes(k)));
    };
    if (wer.length && wer.every(nurErste)) {
      fehler.push(
        t(
          `${SICHT_KOPF.en}: "${feld.bezeichnung || name}" is required in "New", but only ${wer.join(", ")} may enter it, and they decide the first stage: they would have to submit themselves, and whoever submits never decides on the device; the deadline would only start once they had already looked at the case. If the value arises in their decision, write "nachtragen" in its "required" column, or "vor der Entscheidung" if nothing should be decided without it; otherwise let whoever takes the case in enter it.`,
          `${SICHT_KOPF.de}: „${feld.bezeichnung || name}“ ist in „Neu“ Pflicht, eintragen dürfen es aber nur ${wer.join(", ")}, und sie entscheiden die erste Stufe: sie müssten selbst einreichen, und wer einreicht, entscheidet am Gerät nie; die Frist begänne erst, wenn sie den Fall schon angesehen haben. Entsteht der Wert in ihrer Entscheidung, schreib in seiner Spalte „Pflicht“ „nachtragen“, oder „vor der Entscheidung“, wenn ohne ihn nicht entschieden sein soll; sonst trägt ihn ein, wer den Fall annimmt.`
        )
      );
    }
  }
  for (const [name, r] of Object.entries(sicht?.regeln ?? {})) {
    const feld = felderDesPlans.find((f) => f.name === name);
    if (!feld) continue;
    const wer = r.aendern?.length ? r.aendern : r.sehen ?? [];
    if (!wer.length || !wer.every((rolle) => (sicht.offen ?? []).includes(rolle))) continue;
    if (feld.pflicht && !feld.nachher && !feld.nachNein) {
      fehler.push(
        t(
          `${SICHT_KOPF.en}: "${feld.bezeichnung || name}" is required in "New", but only ${wer.join(", ")} may enter it, and no account belongs to them yet: nobody could create a case. Ask under which accounts they work and write "- Accounts of the role <role>: <names>" (or "alle", as an assumption in the plan).`,
          `${SICHT_KOPF.de}: „${feld.bezeichnung || name}“ ist in „Neu“ Pflicht, eintragen dürfen es aber nur ${wer.join(", ")}, und zu ihnen gehört noch kein Konto: niemand könnte einen Vorgang anlegen. Frag, unter welchen Konten sie arbeiten, und schreib „- Konten der Rolle <Rolle>: <Namen>“ (oder „alle“, als Annahme im Plan).`
        )
      );
    } else if (feld.nachher || feld.nachNein) {
      // Ein Feld, das erst später nachgetragen wird, ebenso: sonst bliebe der Fall nach dem Nein oder vor „Erledigt“ hängen (Fremdtest 13 nach K36).
      fehler.push(
        t(
          `${SICHT_KOPF.en}: "${feld.bezeichnung || name}" is entered later, but only ${wer.join(", ")} may enter it, and no account belongs to them yet: the case would get stuck there. Ask under which accounts they work and write "- Accounts of the role <role>: <names>" (or "alle", as an assumption in the plan).`,
          `${SICHT_KOPF.de}: „${feld.bezeichnung || name}“ wird später nachgetragen, eintragen dürfen es aber nur ${wer.join(", ")}, und zu ihnen gehört noch kein Konto: der Fall bliebe dort hängen. Frag, unter welchen Konten sie arbeiten, und schreib „- Konten der Rolle <Rolle>: <Namen>“ (oder „alle“, als Annahme im Plan).`
        )
      );
    }
  }
  // „Wer zieht hierher“ mit Rollen ohne Konten schließt die Spalte für alle; mit einer Rolle „alle“ öffnet sie sie für jeden, und die
  // Grenze aus dem Blatt gilt nicht (Fremdtests 13 und 14 nach K36: niemand kam nach „Erledigt“, oder jeder).
  for (const s of [...(staende.staende?.ablauf ?? []), ...(staende.staende?.aus ?? [])]) {
    if (!s.ziehen?.length || !sicht?.rollen) continue;
    const jeWeg = Object.entries(s.ziehenBei ?? {}).filter(([, rollen]) => rollen.length && rollen.every(offenRolle));
    for (const [weg, rollen] of jeWeg) {
      fehler.push(
        t(
          `${STAENDE_KOPF.en}: on the way "${weg}" only ${rollen.join(", ")} may pull into "${s.name}", and no account belongs to them yet: such a case would never get there. Write "- Accounts of the role <role>: <names>" under "${SICHT_KOPF.en}".`,
          `${STAENDE_KOPF.de}: auf dem Weg „${weg}“ ziehen nach „${s.name}“ nur ${rollen.join(", ")}, und zu ihnen gehört noch kein Konto: ein solcher Fall käme nie dorthin. Schreib unter „${SICHT_KOPF.de}“ „- Konten der Rolle <Rolle>: <Namen>“.`
        )
      );
    }
    if (s.ziehen.every(offenRolle)) {
      fehler.push(
        t(
          `${STAENDE_KOPF.en}: only ${s.ziehen.join(", ")} may pull into "${s.name}", and no account belongs to them yet: no case would ever get there. Write "- Accounts of the role <role>: <names>" under "${SICHT_KOPF.en}".`,
          `${STAENDE_KOPF.de}: nach „${s.name}“ ziehen nur ${s.ziehen.join(", ")}, und zu ihnen gehört noch kein Konto: kein Fall käme je dorthin. Schreib unter „${SICHT_KOPF.de}“ „- Konten der Rolle <Rolle>: <Namen>“.`
        )
      );
    }
    const offenFuerAlle = s.ziehen.filter((rolle) => sicht.rollen[rolle]?.alle);
    if (offenFuerAlle.length) {
      fehler.push(
        t(
          `${STAENDE_KOPF.en}: "${s.name}" may be pulled into only by ${s.ziehen.join(", ")}, but ${offenFuerAlle.join(", ")} is "alle": so everybody with access may, and the limit is void. Name the accounts of ${offenFuerAlle.join(", ")}, or write "-" under "who pulls here" if everybody may.`,
          `${STAENDE_KOPF.de}: nach „${s.name}“ ziehen nur ${s.ziehen.join(", ")}, aber ${offenFuerAlle.join(", ")} ist „alle“: damit darf es jeder mit Zugang, und die Grenze gilt nicht. Nenn die Konten von ${offenFuerAlle.join(", ")}, oder schreib unter „Wer zieht hierher“ „-“, wenn es jeder darf.`
        )
      );
    }
  }
  if (pruefen) return fehler;
  const zeilen = [];
  if (staende.staende && !staende.fehler.length && staendeSchreiben(app.dir, staende.staende, file)) {
    const namen = (liste) => liste.map((x) => x.name).join(", ");
    zeilen.push(
      t(
        `The board follows the plan: ${namen(staende.staende.ablauf)}, beside ${namen(staende.staende.aus)} (${STUFEN_DATEI}).`,
        `Das Board folgt dem Plan: ${namen(staende.staende.ablauf)}, daneben ${namen(staende.staende.aus)} (${STUFEN_DATEI}).`
      ),
      ...staende.hinweise
    );
  } else if (!staende.staende) {
    zeilen.push(t(`The plan names no states under "${STAENDE_KOPF.en}": the board stays as it is (${STUFEN_DATEI}).`, `Der Plan nennt unter „${STAENDE_KOPF.de}“ keine Stände: das Board bleibt, wie es ist (${STUFEN_DATEI}).`));
  }
  if (sicht && existsSync(join(app.dir, SICHT_DATEI))) {
    const stufeZuFlow = (stufe) => {
      const bedingt = conditionalFlowName(stufe);
      if (existsSync(join(app.dir, "flows", `${bedingt}.md`))) return bedingt;
      return existsSync(join(app.dir, "flows", "freigabe.md")) ? "freigabe" : null;
    };
    sichtSchreiben(app.dir, sicht, file, { stufeZuFlow });
    const regeln = Object.values(sicht.regeln);
    if (regeln.length) {
      zeilen.push(
        t(
          `Who sees which field follows the plan: ${regeln.map((r) => `${r.bezeichnung} (sees: ${r.sehen.join(", ") || "-"}; changes: ${(r.aendern.length ? r.aendern : r.sehen).join(", ") || "-"})`).join("; ")}. The backend filters: a hidden field never reaches the person (${SICHT_DATEI}).`,
          `Wer welches Feld sieht, folgt dem Plan: ${regeln.map((r) => `${r.bezeichnung} (sieht: ${r.sehen.join(", ") || "-"}; ändert: ${(r.aendern.length ? r.aendern : r.sehen).join(", ") || "-"})`).join("; ")}. Das Backend filtert: ein verborgenes Feld kommt bei der Person gar nicht an (${SICHT_DATEI}).`
        )
      );
    }
    zeilen.push(...sicht.hinweise);
    if (sicht.offen.length) {
      zeilen.push(
        t(
          `Still open, under which accounts these roles work: ${sicht.offen.join(", ")}. Until the plan names them, nobody belongs to them and nobody sees those fields. Ask, write the line ("- Accounts of the role <role>: <names>"), then --formular.`,
          `Noch offen, unter welchen Konten diese Rollen arbeiten: ${sicht.offen.join(", ")}. Bis der Plan sie nennt, gehört niemand dazu, und niemand sieht diese Felder. Frag nach, schreib die Zeile („- Konten der Rolle <Rolle>: <Namen>“), dann --formular.`
        )
      );
    }
    // Muster 7: wer Felder sieht, aber keine Stufe entscheidet, sieht trotzdem nur die Akten, die ihm zugewiesen sind
    // (Fremdtest 14 nach K35: die Buchhaltung sah die Gutschriftbeträge, aber keine Reklamation).
    const server = existsSync(join(app.dir, "backend", "server.mjs")) ? readFileSync(join(app.dir, "backend", "server.mjs"), "utf8") : "";
    if (/mandantenFall/.test(server)) {
      const weiterText = existsSync(join(app.dir, "backend", "kern", "weiter.mjs")) ? readFileSync(join(app.dir, "backend", "kern", "weiter.mjs"), "utf8") : "";
      const entscheiden = new Set([...(weiterText.match(/^export const ENTSCHEIDER = \{[\s\S]*?^\};/m)?.[0] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1]));
      const nurAkten = Object.entries(sicht.rollen ?? {}).filter(([r, w]) => !(sicht.alleAkten ?? []).includes(r) && w?.konten?.some((k) => !entscheiden.has(k))).map(([r]) => r);
      if (nurAkten.length) {
        zeilen.push(
          t(
            `Pattern 7 is built: ${nurAkten.join(", ")} see${nurAkten.length === 1 ? "s" : ""} these fields only in the files assigned to them, they decide no stage. If they need every file (accounting books every credit), the line "- See every file: <roles>" under "${SICHT_KOPF.en}" lets them see all; ask.`,
            `Muster 7 ist gebaut: ${nurAkten.join(", ")} ${nurAkten.length === 1 ? "sieht" : "sehen"} diese Felder nur in den Akten, die ${nurAkten.length === 1 ? "ihr" : "ihnen"} zugewiesen sind, sie entscheiden keine Stufe. Braucht sie jede Akte (die Buchhaltung bucht jede Gutschrift), lässt die Zeile „- Alle Akten sehen: <Rollen>“ unter „${SICHT_KOPF.de}“ sie alle sehen; frag nach.`
          )
        );
      }
    }
    zeilen.push(...sichtHinweise(app, { sicht, felder: felderDesPlans, server, planText }));
    const titelFeld = (formular?.felder ?? []).find((f) => f.titel || f.name === "titel");
    if (titelFeld && sicht.regeln[titelFeld.name]) {
      zeilen.push(
        t(
          `The title of a case comes from "${titelFeld.bezeichnung}", and not everybody sees that field: on the board and in the search the title stands for everybody. Give the case its title from another field (the plan, "Fields per form").`,
          `Der Titel eines Vorgangs kommt aus „${titelFeld.bezeichnung}“, und dieses Feld sieht nicht jeder: am Board und in der Suche steht der Titel für alle. Gib dem Vorgang seinen Titel aus einem anderen Feld (Plan, „Felder je Formular“).`
        )
      );
    }
  } else if (sicht) {
    zeilen.push(t(`The plan restricts fields, and this app has no ${SICHT_DATEI} (older than kit 0.107.0): the restriction is code of the app.`, `Der Plan schränkt Felder ein, und diese App hat keine ${SICHT_DATEI} (älter als Kit 0.107.0): die Einschränkung ist Code der App.`));
  }
  // Die README sagt danach, wer was sieht, aus dem, was gerade geschrieben ist (Fremdtest 12 nach K35).
  readmeSichtSchreiben(app);
  return zeilen;
}

/**
 * Was der Plan zulässt und einen Fall trotzdem hängen lässt oder etwas zeigt, was er verbergen will (Fremdtests 12 bis 15 nach K38):
 * ein Betrag, an dem eine Stufe hängt und den niemand zugleich sieht und ändert; Positionen für alle neben verborgenen Beträgen;
 * „die Zugeordneten“ ohne Muster 7; eine Adresse im Formular neben der Akte, die schon so heißt.
 */
function sichtHinweise(app, { sicht, felder, server, planText = "" }) {
  const zeilen = [];
  const ab = (r) => (r.aendern?.length ? r.aendern : r.sehen ?? []);
  const weiterDatei = join(app.dir, "backend", "kern", "weiter.mjs");
  const weiterText = existsSync(weiterDatei) ? readFileSync(weiterDatei, "utf8").replace(/^\s*(?:\*|\/\/).*$/gm, "") : "";
  const flowTexte = Object.entries(sicht.regeln ?? {}).filter(([name]) => new RegExp(`\\bangaben\\.${name}\\b`).test(weiterText) || Object.values(weiterBlock(app.dir, "WARTET_AUF")).flat().includes(name));
  for (const [name, r] of flowTexte) {
    const feld = felder.find((f) => f.name === name);
    if (!feld || feld.nachNein) continue;
    const beide = ab(r).filter((rolle) => (r.sehen ?? []).includes(rolle));
    if (beide.length) continue;
    zeilen.push(
      t(
        `"${feld.bezeichnung}" decides whether a stage comes, and nobody both sees and enters it: after submitting only whoever sees it and decides a stage corrects a wrong amount, and only upwards. If ${ab(r).join(", ")} should correct it, let them see it ("${SICHT_KOPF.en}"); ask.`,
        `An „${feld.bezeichnung}“ hängt, ob eine Stufe kommt, und niemand sieht es und trägt es ein: nach dem Einreichen berichtigt einen falschen Betrag nur, wer ihn sieht und eine Stufe entscheidet, und nur nach oben. Soll ${ab(r).join(", ")} ihn berichtigen, muss die Rolle ihn sehen („${SICHT_KOPF.de}“); frag nach.`
      )
    );
  }
  const geheim = felder.filter((f) => f.typ === "betrag" && sicht.regeln?.[f.name]);
  const posten = felder.find((f) => f.typ === "positionen");
  if (posten && geheim.length && !sicht.regeln?.positionen) {
    zeilen.push(
      t(
        `"${posten.bezeichnung}" carries prices and a sum everybody with access reads, while ${geheim.map((f) => `"${f.bezeichnung}"`).join(", ")} is hidden. If the prices should be hidden too, "${posten.bezeichnung}" needs its row under "${SICHT_KOPF.en}".`,
        `„${posten.bezeichnung}“ trägt Preise und eine Summe, die jeder mit Zugang liest, während ${geheim.map((f) => `„${f.bezeichnung}“`).join(", ")} verborgen ist. Sollen auch die Preise verborgen sein, braucht „${posten.bezeichnung}“ seine Zeile unter „${SICHT_KOPF.de}“.`
      )
    );
  }
  const mitAkten = /mandantenFall/.test(server);
  // Das Haus steht als Akte am Vorgang und noch einmal als „Adresse“ im Formular (Fremdtest 12 nach K38): zweimal dasselbe tippen.
  const roh = mitAkten ? akteAusText(planText) : null;
  const wort = roh && roh !== "-" ? parseAkte(roh)?.wort : null;
  const ortsAkte = wort && /haus|häus|objekt|gebäude|liegenschaft|immobilie|filiale|standort|anlage/i.test(`${wort.einzahl} ${wort.mehrzahl}`);
  const doppelt = wort ? felder.filter((f) => f.typ === "text" && !f.nachher && (f.bezeichnung.toLowerCase() === String(wort.einzahl).toLowerCase() || (ortsAkte && /^(?:adresse|anschrift|stra(?:ß|ss)e(?: und hausnummer)?|haus|objekt|address)$/i.test(f.bezeichnung.trim())))) : [];
  if (doppelt.length) {
    zeilen.push(
      t(
        `${doppelt.map((f) => `"${f.bezeichnung}"`).join(", ")} asks what "${wort.einzahl}" already says at every case: people would type it twice. Take the field out of the plan, unless it means something else; ask.`,
        `${doppelt.map((f) => `„${f.bezeichnung}“`).join(", ")} fragt, was „${wort.einzahl}“ an jedem Vorgang schon sagt: die Leute tippten es zweimal. Nimm das Feld aus dem Plan, außer es meint etwas anderes; frag nach.`
      )
    );
  }
  const zugeordnet = Object.entries(sicht.rollen ?? {}).filter(([, w]) => w?.zugeordnet).map(([rolle]) => rolle);
  if (zugeordnet.length && !mitAkten) {
    zeilen.push(
      t(
        `${zugeordnet.join(", ")} is "die Zugeordneten", and this app has no files with assignments (pattern 7): nobody belongs to the role until node .ara/tools/app.mjs --app ${app.name} --add-pattern clients, or accounts stand there.`,
        `${zugeordnet.join(", ")} sind „die Zugeordneten“, und diese App kennt keine Akten mit Zuordnung (Muster 7): niemand gehört zu der Rolle, bis node .ara/tools/app.mjs --app ${app.name} --add-pattern clients gelaufen ist oder dort Konten stehen.`
      )
    );
  }
  return zeilen;
}

/** Was `--plan-aktiv` und `--formular` über das geschriebene Formular sagen. */
function formularZeilen(formular) {
  return [
    t(
      `The form "${formular.titel}" now follows the plan: ${formular.felder.map((f) => `${f.bezeichnung}${f.pflicht ? "*" : ""}`).join(", ")} (* required), in ${FORMULAR_DATEI}.`,
      `Das Formular „${formular.titel}“ folgt jetzt dem Plan: ${formular.felder.map((f) => `${f.bezeichnung}${f.pflicht ? "*" : ""}`).join(", ")} (* Pflicht), in ${FORMULAR_DATEI}.`
    ),
    ...formular.hinweise,
    ...(formular.weitere.length
      ? [
          t(
            `The plan names further forms (${formular.weitere.join(", ")}): the scaffold builds only the first one, the others are code of the app.`,
            `Der Plan nennt weitere Formulare (${formular.weitere.join(", ")}): die Vorlage baut nur das erste, die anderen sind Code der App.`
          ),
        ]
      : []),
  ];
}

/**
 * Die Bedingungen der bedingten Stufen, die das Kit aus Feld und Schwelle selbst schreibt
 * (`lib/bedingung.mjs`), sobald das Formular steht: die Zeile in `backend/kern/weiter.mjs` und ihr
 * Test. Bis 0.104.0 hielt `--build` an, bis jemand sie schrieb (Fremdtests 6 und 7 nach PR 141).
 */
function bedingungenAusFormular(app, felder, planText = "") {
  const flowsDir = join(app.dir, "flows");
  if (!existsSync(flowsDir)) return [];
  const flows = Object.fromEntries(
    readdirSync(flowsDir)
      .filter((f) => f.endsWith(".md"))
      .map((f) => [f.replace(/\.md$/, ""), readFileSync(join(flowsDir, f), "utf8")])
  );
  // Was erst hinter der Entscheidung eingetragen wird („Erst wenn eingetragen“ an einer Spalte), ist bei gleich guten Feldern nicht das der Bedingung.
  const staende = planText ? staendeAusPlan(planText, { felder }).staende : null;
  const spaet = (staende?.ablauf ?? []).flatMap((s) => s.erstWenn ?? []);
  const wahl = bedingungWahl(flows, felder);
  const ergebnis = bedingungenSchreiben({ backendDir: join(app.dir, "backend"), flows, felder, spaet, wahl });
  return ergebnis.flatMap((e) => {
    if (e.geschrieben) {
      return [
        t(
          `Condition of ${e.flow} written by the kit: ${e.zeile} (backend/kern/weiter.mjs${e.feld ? `, field "${e.feld.bezeichnung}"` : ", the outcome of the branch"}), with its test backend/test/bedingung_${e.flow}.test.mjs.`,
          `Bedingung von ${e.flow} vom Kit geschrieben: ${e.zeile} (backend/kern/weiter.mjs${e.feld ? `, Feld „${e.feld.bezeichnung}“` : ", der Ausgang der Weiche"}), mit Test backend/test/bedingung_${e.flow}.test.mjs.`
        ),
      ];
    }
    if (e.fehlt) return [t(`Condition of ${e.flow} not written by the kit: ${e.fehlt}`, `Bedingung von ${e.flow} nicht vom Kit geschrieben: ${e.fehlt}`)];
    return [];
  });
}

/**
 * `--formular --bedingung <flow>=<feld>`: welches Feld die Schwelle einer Stufe meint, wenn mehrere passen. Das Kit schreibt dann
 * Zeile, Warten und Test selbst; von Hand fehlte leicht das Warten, und die Stufe ließ sich umgehen (Fremdtest 14 nach K38).
 */
function bedingungWahl(flows, felder) {
  const roh = str(arg.bedingung);
  if (!roh) return {};
  const wahl = {};
  for (const teil of roh.split(/[|,]/).map((x) => x.trim()).filter(Boolean)) {
    const [, flow, feld] = teil.match(/^([a-z0-9_]+)\s*=\s*([a-z0-9_]+)$/) ?? [];
    if (!flow || !flows[flow]) fail(t(`--bedingung: "${teil}" is not "<flow>=<field>" with a flow of this app: ${Object.keys(flows).join(", ")}.`, `--bedingung: „${teil}“ ist nicht "<flow>=<feld>" mit einem Flow dieser App: ${Object.keys(flows).join(", ")}.`));
    const schwelle = schwelleLesen(flows[flow].match(/^# Bedingung: (.+)$/m)?.[1] ?? "");
    const typ = schwelle ? (schwelle.euro ? "betrag" : "zahl") : null;
    const passend = felder.filter((f) => f.typ === typ && !f.nachNein);
    if (!passend.some((f) => f.name === feld)) {
      fail(
        t(
          `--bedingung: "${feld}" cannot carry the threshold of ${flow}. ${passend.length ? `Fitting: ${passend.map((f) => f.name).join(", ")}.` : "The flow names no threshold the kit can read, or the form has no fitting field."}`,
          `--bedingung: „${feld}“ kann die Schwelle von ${flow} nicht tragen. ${passend.length ? `Es passen: ${passend.map((f) => f.name).join(", ")}.` : "Der Flow nennt keine Schwelle, die das Kit lesen kann, oder das Formular hat kein passendes Feld."}`
        )
      );
    }
    wahl[flow] = feld;
  }
  return wahl;
}

function shiftPlan(app, file, to) {
  if (!app.exists) fail(t(`The app ${app.name} does not exist yet.`, `Die App ${app.name} gibt es noch nicht.`));
  let formular = null;
  if (to === "aktiv") {
    const liegt = PLAN_STATES.map((state) => join(app.dir, "plans", state, file)).find((x) => existsSync(x));
    const offen = liegt ? unansweredSections(readFileSync(liegt, "utf8")) : [];
    // Das Formular „Neu“ entsteht aus dem Plan: ein Feld, das die Vorlage nicht bauen kann, hält hier an, nicht erst im Bau.
    formular = liegt ? formularAusPlan(readFileSync(liegt, "utf8")) : null;
    if (formular?.fehler.length) {
      fail(
        t(
          `${file}: the form "${formular.titel}" under "Fields per form" cannot be built like that:\n- ${formular.fehler.join("\n- ")}\nFix the table in the plan, then --plan-aktiv again.`,
          `${file}: das Formular „${formular.titel}“ unter „Felder je Formular“ lässt sich so nicht bauen:\n- ${formular.fehler.join("\n- ")}\nBessere die Tabelle im Plan nach, dann noch einmal --plan-aktiv.`
        )
      );
    }
    // Stände und Sicht, die sich so nicht bauen lassen, halten hier an, nicht erst im Bau.
    const teileFehler = liegt ? planteileAnwenden(app, file, readFileSync(liegt, "utf8"), { pruefen: true }) : [];
    if (teileFehler.length) {
      fail(t(`${file}: this cannot be built like that:\n- ${teileFehler.join("\n- ")}\nFix the plan, then --plan-aktiv again.`, `${file}: so lässt sich das nicht bauen:\n- ${teileFehler.join("\n- ")}\nBessere den Plan nach, dann noch einmal --plan-aktiv.`));
    }
    const extern = liegt ? offeneKonten(readFileSync(liegt, "utf8")) : [];
    if (extern.length && !offen.length) {
      fail(
        t(
          `${file}: whoever decides from outside the house is not settled yet: ${extern.join("; ")}.\nAsk whether they get an account on the device and decide there themselves, or whether somebody in the house enters their decision. Write the answer into the line ("Account on the device: yes, ..." or "no, ... enters it"), or "Assumption: ..."; then --plan-aktiv again.`,
          `${file}: wer von außerhalb des Hauses entscheidet, ist noch nicht geklärt: ${extern.join("; ")}.\nFrag, ob sie ein Konto am Gerät bekommen und dort selbst entscheiden, oder ob jemand im Haus ihre Entscheidung einträgt. Schreib die Antwort in die Zeile („Konto am Gerät: ja, …“ oder „nein, … trägt sie ein“), oder „Annahme: …“; dann noch einmal --plan-aktiv.`
        )
      );
    }
    if (offen.length) {
      fail(
        t(
          `${file} is not answered yet: under ${offen.map((x) => `"${x}"`).join(", ")} there is still the scaffold's text or nothing.\n` +
            "An active plan is the result of the interview, and the proof of the flow then records the step \"interview\". Write the answer under each heading; what stayed open goes there as \"Assumption: ...\", and \"does not apply, because ...\" is an answer too. Then --plan-aktiv again.",
          `${file} ist noch nicht beantwortet: unter ${offen.map((x) => `„${x}“`).join(", ")} steht noch der Text der Vorlage oder nichts.\n` +
            "Ein aktiver Plan ist das Ergebnis des Interviews, und der Nachweis trägt dann den Schritt „interview“. Schreib unter jede Überschrift die Antwort; was offen blieb, steht dort als „Annahme: …“, und „entfällt, weil …“ ist auch eine Antwort. Dann noch einmal --plan-aktiv."
        )
      );
    }
    // Wer eine Stufe entscheidet, die das Blatt einer Person oder Rolle gibt, ist nicht „admin“ oder „alle“ (K38).
    const zuWeit = liegt ? blattEntscheiderFunde(app.dir, { planText: readFileSync(liegt, "utf8"), ohneApp: true }) : [];
    if (zuWeit.length) {
      fail(
        t(
          `${file}: the plan gives a stage to more people than the process sheet:\n- ${zuWeit.join("\n- ")}`,
          `${file}: der Plan gibt eine Stufe mehr Menschen, als das Prozessblatt nennt:\n- ${zuWeit.join("\n- ")}`
        )
      );
    }
  }
  let moved;
  try {
    moved = movePlan(app, file, to);
  } catch (error) {
    fail(error.message);
  }
  writeState({ app: app.name });
  // Ein aktiver Plan ist das Ergebnis des Interviews und beginnt einen neuen Durchlauf des Ablaufs.
  // Bau und Test aus einem früheren Durchlauf gelten für diese Änderung nicht mehr.
  if (to === "aktiv" && app.manifest) {
    // Wollte der Mensch keine Fragen (AGENTS.md, „No questions wanted“), sagt der Schritt es: der Plan
    // trägt dann Annahmen statt Antworten, und der Nachweis behauptet kein Gespräch, das nicht stattfand.
    const ausBlatt = readFileSync(join(app.dir, "plans", "aktiv", file), "utf8").match(/^(?:Aus dem Prozessblatt|From the process sheet) (\S+)\.\s*$/m)?.[1];
    recordStep(app.dir, app.manifest, "interview", {
      plan: file,
      ...(ausBlatt ? { prozessblatt: ausBlatt } : {}),
      plan_pruefsumme: fileDigest(join(app.dir, "plans", "aktiv", file)),
      ...(arg["keine-fragen"] ? { ohne_fragen: true } : {}),
    });
  }
  const zweck = to === "aktiv" && readmeZweck(app, file);
  const formularZeilen = to === "aktiv" ? [...formularAusDemPlan(app, file, formular, readFileSync(join(app.dir, "plans", "aktiv", file), "utf8")), ...planteileAnwenden(app, file, readFileSync(join(app.dir, "plans", "aktiv", file), "utf8")), ...kontenAnwenden(app, readFileSync(join(app.dir, "plans", "aktiv", file), "utf8")), ...entscheiderAnwenden(app, readFileSync(join(app.dir, "plans", "aktiv", file), "utf8")), ...kiAnwenden(app.dir, readFileSync(join(app.dir, "plans", "aktiv", file), "utf8"))] : [];
  // Die README zuletzt, wenn auch Entscheider und WARTET_AUF stehen (Fremdtests 13 und 14 nach K36).
  if (to === "aktiv" && existsSync(join(app.dir, "README.md"))) readmeSichtSchreiben(app);
  console.log(
    [
      `${file}: ${moved.from} → ${moved.to}`,
      ...(zweck ? [t("The purpose from the plan now stands in the README.", "Der Zweck aus dem Plan steht jetzt in der README.")] : []),
      ...formularZeilen,
      to === "aktiv"
        ? t(
            `Now it gets built. When it stands: node .ara/tools/app.mjs --app ${app.name} --build`,
            `Jetzt wird gebaut. Wenn es steht: node .ara/tools/app.mjs --app ${app.name} --build`
          )
        : t(
            "Write on the app's README: what can it do now, in the words of whoever uses it.",
            "Schreib die README der App fort: was kann sie jetzt, in den Worten dessen, der sie benutzt."
          ),
    ].join("\n")
  );
}

// --- Am Rechner: bauen -------------------------------------------------------

/**
 * Die Beiwerkdateien von macOS gehören in kein Paket. Sie entstehen, wenn eine
 * Datei mit erweiterten Attributen auf ein Dateisystem wandert, das keine kennt,
 * und sie sehen am Gerät aus wie halbe Dateien: eine davon hat am 28.08.2026
 * Traefik angehalten.
 */
const noAppleDouble = (path) => !/(^|\/)\._/.test(path);

/**
 * Der Standard: gebaut und eingespielt wird nur, was auf der Bibliothek steht.
 *
 * Eigene Farben, Palettenklassen, eigene Primitive und ein fehlendes oder
 * veraltetes Feld `marken` halten hier an, vor dem Bau und vor jedem Weg an
 * ein Gerät. Das Gerät vergleicht das Feld ausdrücklich nicht, und der
 * Wächter des Produkts prüft nur die Shell: wenn der Standard gehalten wird,
 * dann beim Bauen mit dem Kit. Ein fremder Container ohne Frontend ist
 * ausgenommen, das entscheidet `standardFindings` am Manifest.
 */
function failOnStandard(app) {
  const findings = standardFindings(app.dir, { manifest: app.manifest });
  if (!findings.length) {
    // Gesagt wird es auch, wenn nichts auffiel: eine Prüfung, die schweigt,
    // sieht aus wie eine, die nicht lief.
    const scope = standardScope(app.dir, { manifest: app.manifest });
    return scope.exempt
      ? t(
          "Design check: not needed, a foreign container brings no interface of its own.",
          "Designprüfung: entfällt, ein fremder Container bringt keine eigene Oberfläche mit."
        )
      : t(
          `Design check: ${scope.files} ${scope.files === 1 ? "file" : "files"} of the interface held against the library (own colours, palette colours, own primitives, icons past the library, the field marken), no finding.`,
          `Designprüfung: ${scope.files} ${scope.files === 1 ? "Datei" : "Dateien"} der Oberfläche gegen die Bibliothek gehalten (eigene Farben, Palettenfarben, eigene Primitive, Symbole an der Bibliothek vorbei, Feld marken), kein Befund.`
        );
  }
  fail(
    [
      t(
        `${app.name} does not stand on the library. Nothing gets built or deployed like that:`,
        `${app.name} steht nicht auf der Bibliothek. So wird nichts gebaut und nichts eingespielt:`
      ),
      ...findings.map((line) => `- ${line}`),
      "",
      t(
        'The rule with examples stands in .ara/knowledge/design-system.md under "What stops the kit, and what else is forbidden".',
        'Die Regel mit Beispielen steht in .ara/knowledge/design-system.de.md unter „Was das Kit anhält, und was sonst verboten ist“.'
      ),
    ].join("\n")
  );
}

/**
 * npm, auch unter Windows. Dort ist npm eine .cmd-Datei, und Node startet eine solche nur über die
 * Shell. Neben node.exe liegt npm selbst als Skript, das läuft mit diesem Node; fehlt es, geht der
 * Aufruf über cmd. Die Argumente sind die eigenen Worte dieses Werkzeugs, keine Eingabe.
 */
function npm(args, options) {
  if (process.platform !== "win32") return spawnSync("npm", args, options);
  const cli = join(dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js");
  if (existsSync(cli)) return spawnSync(process.execPath, [cli, ...args], options);
  return spawnSync("cmd.exe", ["/d", "/s", "/c", `npm ${args.join(" ")}`], options);
}

/**
 * Bauen heißt: aus dem Ordner der App wird das Paket.
 *
 * Was **nicht** hineingehört, weiß das Kit von sich selbst: Pläne und die
 * Beschreibung sind die Arbeit am Ding, nicht das Ding. Alles andere wandert
 * mit, ohne dass hier eine Liste von Feldern gepflegt wird. Welche Ordner das
 * Manifest verspricht, sagt der Kontrakt des Geräts, und geprüft wird es dort:
 * `--check` gegen das Gerät, vor dem Einspielen noch einmal.
 *
 * Eine Oberfläche mit eigenem Bau (`package.json` mit einem Skript `build`)
 * wird gebaut, und ins Paket geht ihr Ergebnis aus `dist/`. Eine ohne wandert,
 * wie sie ist: sie ist dann schon fertig.
 */
function buildApp(app) {
  if (!app.exists) {
    fail(t(`The app ${app.name} does not exist yet. First --new.`, `Die App ${app.name} gibt es noch nicht. Zuerst --new.`));
  }
  if (app.manifestProblem) fail(app.manifestProblem);
  // Gebaut wird, was ein Plan sagt. Das Wissen verlangt es (`app.md`, der
  // Lebenslauf), und bis 0.31.0 ließ das Werkzeug den Bau trotzdem zu: ein
  // Fremdtest am 25.09.2026 baute, spielte ein und setzte den Plan erst danach
  // aktiv. `--no-plan` bleibt für den bewussten Bau ohne, etwa zum Vorführen.
  if (!app.plans.aktiv.length && !arg["no-plan"]) {
    const offen = app.plans.offen[0];
    fail(
      t(
        `No plan of ${app.name} is active, and a build builds what a plan says.\n` +
          (offen
            ? `The plan "${offen.titel}" lies open. Go through its assumptions, then:\n  node .ara/tools/app.mjs --app ${app.name} --plan-aktiv ${offen.file}\n`
            : `Write one first:\n  node .ara/tools/app.mjs --app ${app.name} --plan "<title>"\n`) +
          "A build without a plan, on purpose, for a demonstration: --no-plan",
        `Kein Plan von ${app.name} ist aktiv, und ein Bau baut, was ein Plan sagt.\n` +
          (offen
            ? `Der Plan "${offen.titel}" liegt offen. Geh seine Annahmen durch, dann:\n  node .ara/tools/app.mjs --app ${app.name} --plan-aktiv ${offen.file}\n`
            : `Schreib zuerst einen:\n  node .ara/tools/app.mjs --app ${app.name} --plan "<titel>"\n`) +
          "Ein Bau ohne Plan, bewusst, zum Vorführen: --no-plan"
      )
    );
  }
  // Ohne Symbol baut das Kit nicht: es ist Teil des App-Standards (seit 21.11.2026), und das
  // Gerät zeigte sonst nur das Kürzel aus dem Namen in seiner Leiste.
  const symbolProblems = symbolFindings(app.manifest);
  if (symbolProblems.length) {
    fail(
      [
        t(`${app.name} has no picture for the sidebar. Nothing gets built like that:`, `${app.name} hat kein Bild für die Seitenleiste. So wird nichts gebaut:`),
        ...symbolProblems.map((line) => `- ${line}`),
        t(
          `Three that fit: ${suggestSymbols(app.name, app.manifest?.name, app.manifest?.beschreibung).join(", ")}. Set one: node .ara/tools/app.mjs --app ${app.name} --symbol <name>`,
          `Drei, die passen: ${suggestSymbols(app.name, app.manifest?.name, app.manifest?.beschreibung).join(", ")}. Eines setzen: node .ara/tools/app.mjs --app ${app.name} --symbol <name>`
        ),
      ].join("\n")
    );
  }
  // Wer entscheidet, folgt dem Blatt: eine Stufe einer Person oder Rolle entscheiden nicht alle Administratoren (K38).
  const zuWeit = blattEntscheiderFunde(app.dir, { aufruf: t(`then node .ara/tools/app.mjs --app ${app.name} --formular, and --build again`, `dann node .ara/tools/app.mjs --app ${app.name} --formular, und noch einmal --build`) });
  if (zuWeit.length) {
    fail(
      [
        t(`${app.name} gives a stage to more people than the process sheet. Nothing gets built like that:`, `${app.name} gibt eine Stufe mehr Menschen, als das Prozessblatt nennt. So wird nichts gebaut:`),
        ...zuWeit.map((line) => `- ${line.replace(/<app>/g, app.name)}`),
      ].join("\n")
    );
  }
  // Eine Stufe, die nur manchmal kommt, ist ein eigener Flow, und kommt nur, wenn das Backend ihn startet.
  // Ohne diese Zeile Code baute das Kit grün eine App, in der die Stufe nie erscheint.
  const bedingungen = conditionFindings(app.dir, app.manifest);
  if (bedingungen.length) {
    fail(
      [
        t(`${app.name} has a stage that would never come. Nothing gets built like that:`, `${app.name} hat eine Stufe, die nie käme. So wird nichts gebaut:`),
        ...bedingungen.map((line) => `- ${line}`),
      ].join("\n")
    );
  }
  // Das Formular „Neu“ folgt dem aktiven Plan (Fremdtest 3 nach Fremdtest 5: Kunde, Positionen, Fällig
  // standen da, wo der Plan Meldung, Ort und Dringlichkeit nannte).
  const formularFunde = formularVomPlan(app);
  if (formularFunde.length) {
    fail(
      [
        t(`The form of ${app.name} does not follow the active plan. Nothing gets built like that:`, `Das Formular von ${app.name} folgt nicht dem aktiven Plan. So wird nichts gebaut:`),
        ...formularFunde.map((line) => `- ${line}`),
        t(
          `The plan is the source: change the plan under "Fields per form", then node .ara/tools/app.mjs --app ${app.name} --formular writes ${FORMULAR_DATEI} from it.`,
          `Der Plan ist die Quelle: ändere den Plan unter „Felder je Formular“, dann schreibt node .ara/tools/app.mjs --app ${app.name} --formular die ${FORMULAR_DATEI} daraus.`
        ),
      ].join("\n")
    );
  }
  // Das Board und die Sicht je Feld folgen dem aktiven Plan (K35): sonst stünde die Vorlage da, wo der Plan anderes sagt.
  const teileFunde = planteileVomPlan(app);
  if (teileFunde.length) {
    fail(
      [
        t(`Board or visibility of ${app.name} do not follow the active plan. Nothing gets built like that:`, `Board oder Sicht von ${app.name} folgen nicht dem aktiven Plan. So wird nichts gebaut:`),
        ...teileFunde.map((line) => `- ${line}`),
        t(`The plan is the source: change it, then node .ara/tools/app.mjs --app ${app.name} --formular writes the app from it.`, `Der Plan ist die Quelle: ändere ihn, dann schreibt node .ara/tools/app.mjs --app ${app.name} --formular die App daraus.`),
      ].join("\n")
    );
  }
  const designCheck = failOnStandard(app);

  const buildDir = join(app.dir, "build");
  rmSync(buildDir, { recursive: true, force: true });
  mkdirSync(buildDir, { recursive: true });

  const gebaut = [];
  for (const entry of readdirSync(app.dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || NOT_IN_PACKAGE.includes(entry.name)) continue;
    const source = join(app.dir, entry.name);
    const target = join(buildDir, entry.name);
    if (!entry.isDirectory()) {
      cpSync(source, target);
      continue;
    }
    const packageFile = join(source, "package.json");
    let script = null;
    if (existsSync(packageFile)) {
      try {
        script = JSON.parse(readFileSync(packageFile, "utf8")).scripts?.build || null;
      } catch (error) {
        fail(
          t(
            `${relative(ROOT, packageFile)} is not readable JSON: ${error.message}`,
            `${relative(ROOT, packageFile)} ist kein lesbares JSON: ${error.message}`
          )
        );
      }
    }
    if (!script) {
      cpSync(source, target, {
        recursive: true,
        filter: (path) => !path.includes("node_modules") && noAppleDouble(path),
      });
      continue;
    }

    if (!existsSync(join(source, "node_modules"))) {
      console.log(
        t(
          `${entry.name}: the dependencies are missing, npm install ...`,
          `${entry.name}: die Abhängigkeiten fehlen, npm install ...`
        )
      );
      fault("bau_fehlgeschlagen");
      const installed = npm(["install"], { cwd: source, stdio: "inherit" });
      if (installed.status !== 0) {
        fail(
          t(
            `npm install in ${relative(ROOT, source)} ended with return code ${installed.status}.\n` +
              "Without the dependencies the frontend cannot be built.",
            `npm install in ${relative(ROOT, source)} ist mit Rückgabecode ${installed.status} beendet.\n` +
              "Ohne die Abhängigkeiten lässt sich die Oberfläche nicht bauen."
          )
        );
      }
    }
    console.log(`${entry.name}: npm run build ...`);
    fault("bau_fehlgeschlagen");
    const built = npm(["run", "build"], { cwd: source, stdio: "inherit" });
    if (built.status !== 0) {
      fail(
        t(
          `The build of ${entry.name} ended with return code ${built.status}.`,
          `Der Bau von ${entry.name} ist mit Rückgabecode ${built.status} beendet.`
        )
      );
    }
    const dist = join(source, "dist");
    if (!existsSync(dist)) {
      fail(
        t(
          `${relative(ROOT, source)} built, but there is no dist/.\n` +
            "What goes into the package is the result of the build. Set the build up so that it writes into dist/.",
          `${relative(ROOT, source)} hat gebaut, aber es gibt kein dist/.\n` +
            "Ins Paket geht das Ergebnis des Baus. Stell den Bau so ein, dass er nach dist/ schreibt."
        )
      );
    }
    cpSync(dist, target, { recursive: true, filter: noAppleDouble });
    gebaut.push(entry.name);
    fault(null);
  }

  // Die App beschreibt sich selbst, aus ihrem Manifest: die Route `agent` liefert das Feld aus
  // `app.json`. Im Container liegt nur der Backend-Ordner, also legt der Bau eine Kopie hinein.
  const backendFolder = app.manifest?.backend?.bauen?.verzeichnis;
  if (backendFolder && !backendFolder.startsWith("/") && !backendFolder.split("/").includes("..") && existsSync(join(buildDir, backendFolder))) {
    cpSync(join(app.dir, "app.json"), join(buildDir, backendFolder, "app.json"));
  }

  // Der Nachweis des Ablaufs: Bau und Test tragen sich in die Akte ein, dann geht die Akte
  // mit der Prüfsumme des fertigen Pakets in dieses Paket. `nachweis.json` wird zuletzt
  // geschrieben, weil jede Datei, die danach noch dazukäme, die Prüfsumme brechen würde.
  const proof = recordProof(app);
  stampPackage(app.dir, buildDir, app.manifest);

  const size = (function messen(path) {
    const stat = statSync(path);
    if (stat.isFile()) return stat.size;
    return readdirSync(path).reduce((sum, name) => sum + messen(join(path, name)), 0);
  })(buildDir);

  // Die Auswahlliste der Vorlage trägt Beispielfirmen. Sie gehen sonst still ins Paket (Fremdtest 2 nach Fremdtest 5).
  const auswahlDatei = join(app.dir, "backend", "kern", "auswahl.mjs");
  // Nur wenn das Formular die Liste überhaupt fragt: folgt es dem Plan ohne sie, geht sie niemanden an.
  const fragtListe = !appFormular(app.dir) || appFormular(app.dir).felder?.some((f) => f.typ === "liste");
  const beispiele = fragtListe && existsSync(auswahlDatei) && readFileSync(auswahlDatei, "utf8").includes("Beispiel Bau GmbH");
  console.log(
    [
      "",
      designCheck,
      ...(beispiele
        ? [
            t(
              "Note: the selection list still carries the scaffold's sample companies (backend/kern/auswahl.mjs, \"Beispiel Bau GmbH\" and others). Replace them with the house's entries, or drop the selection, before staff use the app.",
              "Hinweis: die Auswahlliste trägt noch die Beispielfirmen der Vorlage (backend/kern/auswahl.mjs, „Beispiel Bau GmbH“ und weitere). Ersetz sie durch die Einträge des Hauses, oder lass die Auswahl weg, bevor Beschäftigte die App benutzen."
            ),
          ]
        : []),
      ...proofReport(proof),
      ...addressSection(app.dir).slice(1),
      t(
        `Built: ${relative(ROOT, buildDir)}, ${Math.max(1, Math.round(size / 1024))} KB.`,
        `Gebaut: ${relative(ROOT, buildDir)}, ${Math.max(1, Math.round(size / 1024))} KB.`
      ),
      gebaut.length
        ? t(`Built from source: ${gebaut.join(", ")}.`, `Aus dem Quelltext gebaut: ${gebaut.join(", ")}.`)
        : t("Nothing to build, everything was ready.", "Nichts zu bauen, alles lag fertig vor."),
      "",
      t(
        "Checking and deploying only works against a device whose contract says what applies:",
        "Prüfen und einspielen geht nur gegen ein Gerät, dessen Kontrakt sagt, was gilt:"
      ),
      `  node .ara/tools/app.mjs --device <device> --app ${app.name} --check`,
    ].join("\n")
  );
  // Rote Tests sind ein Fehlschlag des Baus. Keine Tests sind einer des Einspielens: eine Vorführung
  // ohne sie darf bauen, nur nicht hinaus.
  if (proof.vorhanden && !proof.gruen) {
    fault("test_fehlgeschlagen");
    process.exitCode = 1;
  }
}

/**
 * Das Wort des Hauses für Muster 7: aus `--akte`, sonst aus dem aktiven oder einem offenen Plan, sonst
 * „Mandant“. Zurück kommt `{ wort, quelle }`; eine `--akte`, die nicht passt, hält an.
 */
function report7Wort(app, wanted) {
  if (!wanted.includes("clients") && arg.akte === undefined) return null;
  if (arg.akte !== undefined) {
    if (arg.akte === true) fail(t('--akte needs the word: --akte "das Haus, die Häuser".', '--akte braucht das Wort: --akte "das Haus, die Häuser".'));
    const { wort, error } = parseAkte(arg.akte);
    if (error) fail(error);
    return { wort, quelle: "--akte" };
  }
  for (const state of ["aktiv", "offen"]) {
    for (const plan of app.plans[state] ?? []) {
      const roh = akteAusText(readFileSync(join(app.dir, "plans", state, plan.file), "utf8"));
      if (!roh) continue;
      const { wort, error } = parseAkte(roh);
      if (error) fail(t(`The plan ${plan.file} names the word of the house as "${roh}": ${error}`, `Der Plan ${plan.file} nennt das Wort des Hauses „${roh}“: ${error}`));
      return { wort, quelle: plan.file };
    }
  }
  return { wort: null, quelle: null };
}

/** Das Wort in die App schreiben und sagen, welches es ist und woher. */
function akteZeile(app, akte) {
  if (!akte?.wort) {
    return t(
      `- Word of the house: "Mandant" (the pattern's; neither --akte nor the plan names one). If the house says Haus, Projekt or Fall: --app ${app.name} --akte "das Haus, die Häuser"`,
      `- Wort des Hauses: „Mandant“ (das des Musters; weder --akte noch der Plan nennt eines). Sagt das Haus Haus, Projekt oder Fall: --app ${app.name} --akte "das Haus, die Häuser"`
    );
  }
  const dateien = akteSchreiben(app.dir, akte.wort);
  return t(
    `- Word of the house: ${nenne(akte.wort)} (from ${akte.quelle}), on every screen and in every message of the pattern (${dateien.join(", ")})`,
    `- Wort des Hauses: ${nenne(akte.wort)} (aus ${akte.quelle}), auf jeder Seite und in jeder Meldung des Musters (${dateien.join(", ")})`
  );
}

/** Wo Board und Sicht der App vom aktiven Plan abweichen. Ohne aktiven Plan oder ohne die Abschnitte darin: nichts. */
function planteileVomPlan(app) {
  const aktiv = app.plans.aktiv[0];
  if (!aktiv) return [];
  const planText = readFileSync(join(app.dir, "plans", "aktiv", aktiv.file), "utf8");
  const staende = staendeAusPlan(planText, { bisher: appStaende(app.dir), wege: neinWege(app.dir), felder: appFormular(app.dir)?.felder ?? null });
  const funde = staende.fehler.length ? staende.fehler : staendeAbweichungen(staende.staende, appStaende(app.dir));
  const sicht = sichtAusPlan(planText, appFormular(app.dir)?.felder ?? [], appFormular(app.dir)?.anhaenge ?? []);
  if (sicht && existsSync(join(app.dir, SICHT_DATEI))) funde.push(...(sicht.fehler.length ? sicht.fehler : sichtAbweichungen(sicht, appSicht(app.dir))));
  // Nennt der Plan ein Wort für die Akte, sieht nicht jeder alles: ohne Muster 7 sähe jeder jede (Fremdtest 12 nach K35).
  const wort = akteAusText(planText);
  if (wort && wort !== "-" && !existsSync(join(app.dir, "backend", "kern", "mandanten.mjs"))) {
    funde.push(
      t(
        `The plan says what a file is called here (${wort}), so not everybody sees everything, and pattern 7 is not wired: everybody would see every file. node .ara/tools/app.mjs --app ${app.name} --add-pattern clients, or, if everybody sees everything, "-" in that line of the plan.`,
        `Der Plan nennt, wie die Akte im Haus heißt (${wort}), also sieht nicht jeder alles, und Muster 7 ist nicht eingehängt: jeder sähe jede. node .ara/tools/app.mjs --app ${app.name} --add-pattern clients, oder, wenn jeder alles sieht, „-“ in dieser Zeile des Plans.`
      )
    );
  }
  return funde;
}

/** Wo das Formular der App vom aktiven Plan abweicht. Ohne aktiven Plan, ohne Felder darin oder ohne Datei: nichts. */
function formularVomPlan(app) {
  const aktiv = app.plans.aktiv[0];
  if (!aktiv || !appFormular(app.dir)) return [];
  const plan = formularAusPlan(readFileSync(join(app.dir, "plans", "aktiv", aktiv.file), "utf8"));
  if (plan.fehler.length) return plan.fehler;
  return formularAbweichungen(plan, appFormular(app.dir));
}

/**
 * Bau und Test in die Akte der App eintragen. Gebaut ist, wenn das Paket liegt, getestet, wenn die
 * Tests gegen genau diesen Stand liefen: darum läuft der Test hier und nicht davor.
 */
function recordProof(app) {
  recordStep(app.dir, app.manifest, "bau");
  return recordTests(app);
}

function recordTests(app) {
  const run = runTests(app.dir);
  recordStep(app.dir, app.manifest, "test", { vorhanden: run.vorhanden, dateien: run.dateien, faelle: run.faelle, gruen: run.gruen });
  return run;
}

/** Was der Testlauf sagt, in Sätzen. Rot hält nichts auf, es steht im Nachweis und das Einspielen weist es ab. */
function proofReport(run) {
  if (!run.vorhanden) {
    return [t("Tests: none found. The app brings no tests, and a package without them is not deployed.", "Tests: keine gefunden. Die App bringt keine Tests mit, und ein Paket ohne sie wird nicht eingespielt.")];
  }
  if (run.gruen) {
    return [t(`Tests: ${run.faelle} cases in ${run.dateien} ${run.dateien === 1 ? "file" : "files"}, all green. Proof of the flow written into the package (nachweis.json).`, `Tests: ${run.faelle} Fälle in ${run.dateien} ${run.dateien === 1 ? "Datei" : "Dateien"}, alle grün. Nachweis des Ablaufs ins Paket geschrieben (nachweis.json).`)];
  }
  return [
    t("Tests: not green. The package is built, but it will not be deployed until the tests pass. The run:", "Tests: nicht grün. Das Paket ist gebaut, wird aber erst eingespielt, wenn die Tests bestehen. Der Lauf:"),
    // Ab dem ersten roten Fall, nicht die ersten grünen: wer liest, braucht den Fall und seine Abweichung.
    ...((zeilen) => {
      const rot = zeilen.findIndex((z) => /^\s*(?:not ok\b|✖|failing tests)/.test(z));
      return zeilen.slice(Math.max(0, rot < 0 ? 0 : rot - 1), (rot < 0 ? 0 : rot) + 60);
    })(run.ausgabe.split("\n")).map((line) => `  ${line}`),
  ];
}

// --- Am Rechner: die Lage ----------------------------------------------------

function showApp(app) {
  const stand = lastStand(readState().apps?.[app.name], str(arg.device));
  const steps = nextSteps(app, { device: str(arg.device), stand });
  if (arg.json) {
    console.log(JSON.stringify({ ...app, stand, steps }, null, 2));
    return app.exists && !app.manifestProblem ? 0 : 1;
  }
  const lines = [`# ${app.name}`, ""];
  if (!app.exists) {
    lines.push(t(`Nothing lies under apps/${app.name}/ yet.`, `Unter apps/${app.name}/ liegt noch nichts.`));
  } else {
    lines.push(
      t(`- Folder: ${relative(ROOT, app.dir)}`, `- Ordner: ${relative(ROOT, app.dir)}`),
      app.manifest
        ? `- Manifest: ${app.manifest.name ?? app.name} ${app.manifest.version ?? "?"}${app.manifest.beschreibung ? `, ${app.manifest.beschreibung}` : ""}`
        : `- Manifest: ${app.manifestProblem}`,
      `- README: ${app.readme ? t("present", "vorhanden") : t("missing", "fehlt")}`,
      t(
        `- Plans: ${app.plans.aktiv.length ? `active "${app.plans.aktiv[0].titel}"` : "none active"}, ` +
          `${app.plans.offen.length} open, ${app.plans.erledigt.length} done`,
        `- Pläne: ${app.plans.aktiv.length ? `aktiv "${app.plans.aktiv[0].titel}"` : "keiner aktiv"}, ` +
          `${app.plans.offen.length} offen, ${app.plans.erledigt.length} erledigt`
      ),
      t(
        `- Build: ${
          app.build.exists
            ? `${app.build.version ?? "?"} of ${app.build.time}${app.build.stale ? ", older than the source" : ""}`
            : "none yet"
        }`,
        `- Bau: ${
          app.build.exists
            ? `${app.build.version ?? "?"} vom ${app.build.time}${app.build.stale ? ", älter als der Quelltext" : ""}`
            : "noch keiner"
        }`
      ),
      // Was das Kit selbst an ein Gerät geschickt hat. Es ist der Merker und
      // nicht das Gerät: gefragt wird dort, sobald jemand --status ruft.
      t("- On the device: ", "- Am Gerät: ") +
        (stand
          ? [
              `${stand.place}`,
              stand.deployed
                ? t(
                    `staging ${stand.deployed.version ?? "?"} of ${stand.deployed.time}`,
                    `Teststand ${stand.deployed.version ?? "?"} vom ${stand.deployed.time}`
                  )
                : null,
              stand.live
                ? t(
                    `live ${stand.live.version ?? "?"} since ${stand.live.time}`,
                    `live ${stand.live.version ?? "?"} seit ${stand.live.time}`
                  )
                : null,
              // Compose ist weder Teststand noch live: ein Stand, von Hand
              // gestellt, ohne Anmeldung. Er wird als das benannt, was er ist.
              stand.compose
                ? t(
                    `compose ${stand.compose.version ?? "?"} of ${stand.compose.time}, ${stand.compose.url}, without Arasul`,
                    `Compose ${stand.compose.version ?? "?"} vom ${stand.compose.time}, ${stand.compose.url}, ohne Arasul`
                  )
                : null,
            ]
              .filter(Boolean)
              .join(", ") +
            t(" (out of the marker, not asked on the device)", " (aus dem Merker, nicht vom Gerät gefragt)")
          : t("the kit has deployed nothing yet", "vom Kit ist noch nichts eingespielt worden"))
    );
  }
  lines.push("", t("## What is due now", "## Was jetzt dran ist"), "");
  for (const step of steps) {
    lines.push(`- ${step.was}`, ...(step.wie ? ["", `      ${step.wie}`, ""] : []));
  }
  console.log(lines.join("\n"));
  return app.exists && !app.manifestProblem ? 0 : 1;
}

// --- Am Rechner: hier ist Schluss, wenn kein Gerät gemeint ist ----------------

if (!wantsDevice) {
  // Eine neue App bekommt ihren Namen gesagt. Der Merker zeigt auf die letzte,
  // und die noch einmal anzulegen wäre nie gemeint.
  if (arg.new && !str(arg.app)) {
    fail(t("Say what the new app should be called: --app <name> --new.", "Sag, wie die neue App heißen soll: --app <name> --new."));
  }
  const name = whichApp();
  if (!name) {
    const apps = listApps();
    console.log(
      apps.length
        ? t(
            `Which app? Known: ${apps.join(", ")}. Name it with --app <name>.`,
            `Welche App? Vorhanden: ${apps.join(", ")}. Angeben mit --app <name>.`
          )
        : t(
            "No app yet. The first one: node .ara/tools/app.mjs --app <name> --new",
            "Noch keine App. Die erste: node .ara/tools/app.mjs --app <name> --new"
          )
    );
    process.exit(apps.length ? 1 : 0);
  }
  if (arg.new) {
    // Das Blatt wurde im Gespräch von /app berichtigt („das Büro trägt die Kosten nach, nicht die Technikerin“): die
    // App entsteht neu daraus, der Plan mit den Antworten bleibt. Nur solange kein Plan aktiv ist, denn danach steht
    // Code der App darin (Fremdtests 11 und 12 nach K34, Runde 2: Flowtexte und Ausgänge blieben alt, oder der Ordner
    // wurde von Hand gelöscht).
    const alt = arg.erneuern ? appZumErneuern(name) : null;
    createApp(name);
    if (alt) {
      const plans = join(appPath(name), "plans");
      rmSync(plans, { recursive: true, force: true });
      cpSync(join(alt, "plans"), plans, { recursive: true });
      rmSync(alt, { recursive: true, force: true });
      console.log("");
      console.log(
        t(
          `Built again from the corrected sheet; the plan with the answers so far stayed (plans/). Correct in the plan what the sheet changed.`,
          `Aus dem berichtigten Blatt neu gebaut; der Plan mit den bisherigen Antworten ist geblieben (plans/). Berichtige im Plan, was das Blatt geändert hat.`
        )
      );
    } else if (arg.prozess !== undefined) {
      console.log("");
      const { sheet, path } = readSheet(arg.prozess);
      let teile = planSections(sheet, relative(ROOT, path));
      // Mit --device: wer laut Blatt entscheidet und am Gerät genau ein Konto hat, bekommt es ohne Rückfrage (K38).
      if (str(arg.device)) {
        const liste = geraetKontenLesen();
        if (liste.ok) {
          const zuordnung = kontenZuordnen(sheet, liste.konten);
          const saetze = [];
          teile = teile.map((teil) => {
            const neu = kontenInPlan(teil.body, zuordnung);
            saetze.push(...neu.saetze);
            return { ...teil, body: neu.text };
          });
          if (saetze.length) console.log([t("Who decides, from the accounts on the device:", "Wer entscheidet, aus den Konten am Gerät:"), ...saetze.map((x) => `- ${x}`)].join("\n"));
        } else {
          console.log(t(`The accounts on the device could not be read (${liste.grund}); the interview asks who decides.`, `Die Konten am Gerät ließen sich nicht lesen (${liste.grund}); das Interview fragt, wer entscheidet.`));
        }
      }
      createPlan(readApp(name), sheet.title, teile);
    }
    if (arg["add-pattern"] === undefined) process.exit(0);
    console.log("");
  }
  const app = readApp(name);
  // Das Symbol einer bestehenden App setzen: die Antwort auf die Frage in `/app`, nach `--new`.
  if (arg.symbol !== undefined && !arg.new) {
    if (!app.exists || app.manifestProblem) fail(app.manifestProblem || t(`The app ${name} does not exist yet. First --new.`, `Die App ${name} gibt es noch nicht. Zuerst --new.`));
    if (arg.symbol === true) fail(t("--symbol needs a value.", "--symbol braucht eine Angabe."));
    const gewaehlt = parseSymbol(arg.symbol, name, app.manifest?.name, app.manifest?.beschreibung);
    if (gewaehlt.error) fail(gewaehlt.error);
    const manifestFile = join(app.dir, "app.json");
    writeFileSync(manifestFile, `${JSON.stringify(setSymbol(JSON.parse(readFileSync(manifestFile, "utf8")), gewaehlt.symbol), null, 2)}\n`);
    console.log(
      t(
        `Symbol of ${name}: ${gewaehlt.symbol}. It shows in the sidebar of the device after the next build and roll-out.`,
        `Symbol von ${name}: ${gewaehlt.symbol}. Es steht nach dem nächsten Bau und Einspielen in der Seitenleiste des Geräts.`
      )
    );
    process.exit(0);
  }
  // Die Abteilung einer bestehenden App setzen (Kontrakt 15): auch das Nachziehen für Apps von früher.
  if (arg.abteilung !== undefined && !arg.new) {
    if (!app.exists || app.manifestProblem) fail(app.manifestProblem || t(`The app ${name} does not exist yet. First --new.`, `Die App ${name} gibt es noch nicht. Zuerst --new.`));
    const gewaehlt = parseAbteilung(arg.abteilung);
    if (gewaehlt.error) fail(gewaehlt.error);
    const manifestFile = join(app.dir, "app.json");
    writeFileSync(manifestFile, `${JSON.stringify(setAbteilung(JSON.parse(readFileSync(manifestFile, "utf8")), gewaehlt.abteilung), null, 2)}\n`);
    console.log(
      t(
        `Department of ${name}: ${gewaehlt.abteilung}. The store shows the app under it after the next roll-out (a device before contract 15 refuses the field).`,
        `Abteilung von ${name}: ${gewaehlt.abteilung}. Der Store zeigt die App nach dem nächsten Einspielen dort (ein Gerät vor Kontrakt 15 weist das Feld ab).`
      )
    );
    process.exit(0);
  }
  if (arg["add-pattern"] !== undefined) {
    if (!app.exists) fail(t(`The app ${name} does not exist yet. First --new.`, `Die App ${name} gibt es noch nicht. Zuerst --new.`));
    if (arg["add-pattern"] === true) {
      fail(
        t(
          `--add-pattern needs the pattern: ${wirablePatterns().join(", ")}, several with commas.`,
          `--add-pattern braucht das Muster: ${wirablePatterns().join(", ")}, mehrere mit Komma.`
        )
      );
    }
    const wanted = String(arg["add-pattern"]).split(",").map((id) => id.trim()).filter(Boolean);
    // Das Wort des Hauses für Muster 7 wird vorher geprüft: eine Angabe, die nicht passt, hängt nichts halb ein.
    const akte = report7Wort(app, wanted);
    const report = addPatterns(app.dir, wanted, { id: name, name: app.manifest?.name || name });
    const zeilen = wiringLines(name, report, wanted);
    if (report.order.includes("clients") && (wanted.includes("clients") || arg.akte !== undefined)) {
      zeilen.splice(1, 0, akteZeile(app, akte));
      // Was danach zu entscheiden ist, im Wort des Hauses.
      if (akte?.wort) for (let i = 0; i < zeilen.length; i++) zeilen[i] = zeilen[i].replace(/\balle Mandanten\b/g, `alle ${akte.wort.mehrzahl}`);
      // Sagt der Plan, dass die Verwaltung alles sieht, steht der Schalter danach (Fremdtest B nach PR 140).
      const planText = [...(app.plans.aktiv ?? []).map((x) => ["aktiv", x]), ...(app.plans.offen ?? []).map((x) => ["offen", x])].map(([st, x]) => readFileSync(join(app.dir, "plans", st, x.file), "utf8")).join("\n");
      const siehtAlle = /`?alleSehen`?\s*[:=]?\s*(?:true|ja)\b|\b(?:verwaltung|büro|buero|leitung|management|office)\b[^.\n]{0,40}\b(?:sieht|sehen|sees|see)\s+(?:alle|alles|every\w*|all)\b/i.test(planText);
      const serverDatei = join(app.dir, "backend", "server.mjs");
      if (siehtAlle && existsSync(serverDatei)) {
        const text = readFileSync(serverDatei, "utf8");
        if (/^ {2}alleSehen: false,$/m.test(text)) {
          writeFileSync(serverDatei, text.replace(/^ {2}alleSehen: false,$/m, "  alleSehen: true,"));
          for (let i = 0; i < zeilen.length; i++) if (/alleSehen/.test(zeilen[i])) zeilen[i] = t("- alleSehen: true in backend/server.mjs, because the plan says the management sees everything.", "- alleSehen: true in backend/server.mjs, weil der Plan sagt, dass die Verwaltung alles sieht.");
        }
      }
      const w = akte?.wort ?? { einzahl: "Mandant", mehrzahl: "Mandanten", dativ: "Mandanten", mehrzahlDativ: "Mandanten", genus: "m" };
      // Die README sagt danach, wer was sieht und wer entscheidet: mit Muster 7 die Zuordnung, nicht nur die Liste am Gerät.
      const readmeDatei = join(app.dir, "README.md");
      // Den Abschnitt schreibt `readmeSichtSchreiben` aus dem, was die App tut, jedes Mal ganz (auch nach --plan-aktiv).
      if (existsSync(readmeDatei)) readmeSichtSchreiben(app);
      // Ein Feld des Formulars, das die Akte selbst ist („Klient“), fragt sie ein zweites Mal (Fremdtest D nach PR 140).
      const doppelt = (appFormular(app.dir)?.felder ?? []).filter((f) => [w.einzahl, w.mehrzahl].some((x) => x.toLowerCase() === String(f.bezeichnung).toLowerCase()));
      for (const f of doppelt) {
        zeilen.push(
          t(
            `- The field "${f.bezeichnung}" of the form is the file itself, which the pattern already asks for. Strike it from the plan under "Fields per form", then --formular.`,
            `- Das Feld „${f.bezeichnung}“ im Formular ist die Akte selbst, die das Muster schon fragt. Streich es im Plan unter „Felder je Formular“, dann --formular.`
          )
        );
      }
    }
    console.log(zeilen.join("\n"));
    process.exit(report.unknown.length || report.missing.length || report.hand.length ? 1 : 0);
  }
  if (arg.akte !== undefined) {
    if (!app.exists) fail(t(`The app ${name} does not exist yet. First --new.`, `Die App ${name} gibt es noch nicht. Zuerst --new.`));
    if (!AKTE_DATEIEN.some((rel) => existsSync(join(app.dir, rel)))) {
      fail(t(`--akte is the word of pattern 7 (clients), and ${name} has not wired it: --add-pattern clients --akte "<das Haus, die Häuser>".`, `--akte ist das Wort von Muster 7 (Mandanten), und ${name} hat es nicht eingehängt: --add-pattern clients --akte "<das Haus, die Häuser>".`));
    }
    console.log(akteZeile(app, report7Wort(app, ["clients"])));
    process.exit(0);
  }
  if (typeof arg.plan === "string") {
    let meldungen = null;
    if (arg.meldungen !== undefined) {
      const numbers = String(arg.meldungen).split(",").map((part) => Number(part.trim()));
      if (!numbers.length || numbers.some((nr) => !Number.isInteger(nr) || nr < 1)) {
        fail(t("--meldungen takes numbers of feedback items, separated by commas: --meldungen 9,12", "--meldungen nimmt Nummern von Rückmeldungen, mit Komma getrennt: --meldungen 9,12"));
      }
      meldungen = numbers.join(", ");
    }
    createPlan(app, arg.plan, [], meldungen);
    process.exit(0);
  }
  if (typeof arg["plan-aktiv"] === "string") {
    shiftPlan(app, arg["plan-aktiv"], "aktiv");
    process.exit(0);
  }
  if (typeof arg["plan-erledigt"] === "string") {
    shiftPlan(app, arg["plan-erledigt"], "erledigt");
    process.exit(0);
  }
  if (arg.auswahl !== undefined && !arg.new) {
    if (!app.exists) fail(t(`The app ${name} does not exist yet. First --new.`, `Die App ${name} gibt es noch nicht. Zuerst --new.`));
    const gewaehlt = parseAuswahl(arg.auswahl === true ? "" : arg.auswahl);
    if (gewaehlt.error) fail(gewaehlt.error);
    if (!auswahlSchreiben(app.dir, gewaehlt)) fail(t(`${name} has no ${AUSWAHL_DATEI}.`, `${name} hat keine ${AUSWAHL_DATEI}.`));
    console.log(
      gewaehlt.eintraege.length
        ? t(`The selection list "${gewaehlt.titel}" now has ${gewaehlt.eintraege.length} entries (${AUSWAHL_DATEI}).`, `Die Auswahlliste „${gewaehlt.titel}“ hat jetzt ${gewaehlt.eintraege.length} Einträge (${AUSWAHL_DATEI}).`)
        : t(`The selection list is empty, the sample companies are gone (${AUSWAHL_DATEI}).`, `Die Auswahlliste ist leer, die Beispielfirmen sind weg (${AUSWAHL_DATEI}).`)
    );
    process.exit(0);
  }
  if (arg.formular) {
    if (!app.exists) fail(t(`The app ${name} does not exist yet. First --new.`, `Die App ${name} gibt es noch nicht. Zuerst --new.`));
    const aktiv = app.plans.aktiv[0];
    if (!aktiv) fail(t(`No plan of ${name} is active: the form follows the active plan.`, `Kein Plan von ${name} ist aktiv: das Formular folgt dem aktiven Plan.`));
    const formular = formularAusPlan(readFileSync(join(app.dir, "plans", "aktiv", aktiv.file), "utf8"));
    if (formular.fehler.length) fail(`- ${formular.fehler.join("\n- ")}`);
    const planText = readFileSync(join(app.dir, "plans", "aktiv", aktiv.file), "utf8");
    const teileFehler = planteileAnwenden(app, aktiv.file, planText, { pruefen: true });
    if (teileFehler.length) fail(`- ${teileFehler.join("\n- ")}`);
    const zuWeit = blattEntscheiderFunde(app.dir, { planText, ohneApp: true });
    if (zuWeit.length) fail(t(`The plan gives a stage to more people than the process sheet:\n- ${zuWeit.join("\n- ")}`, `Der Plan gibt eine Stufe mehr Menschen, als das Prozessblatt nennt:\n- ${zuWeit.join("\n- ")}`));
    const formularText = formularAusDemPlan(app, aktiv.file, formular, planText);
    const formularAusgabe = [...formularText, ...planteileAnwenden(app, aktiv.file, planText), ...entscheiderAnwenden(app, planText)];
    // Die README zuletzt, wenn auch Entscheider und WARTET_AUF stehen (Fremdtests 13 und 14 nach K36).
    if (existsSync(join(app.dir, "README.md"))) readmeSichtSchreiben(app);
    console.log(formularAusgabe.join("\n"));
    process.exit(0);
  }
  if (arg.build) {
    step("app_bauen", { device: classFromFile() });
    buildApp(app);
    process.exit(process.exitCode || 0);
  }
  if (arg.test) {
    if (!app.exists || app.manifestProblem) fail(app.manifestProblem || t(`The app ${name} does not exist yet. First --new.`, `Die App ${name} gibt es noch nicht. Zuerst --new.`));
    const run = recordTests(app);
    console.log(
      [
        ...proofReport(run),
        run.gruen
          ? t(`The package carries this result only after a new build: node .ara/tools/app.mjs --app ${name} --build`, `Das Paket trägt dieses Ergebnis erst nach einem neuen Bau: node .ara/tools/app.mjs --app ${name} --build`)
          : "",
      ].filter(Boolean).join("\n")
    );
    process.exit(run.gruen ? 0 : 1);
  }
  if (arg.nachweis !== undefined) {
    const found = showProof(app, str(arg.nachweis));
    process.exit(found ? 1 : 0);
  }
  if (app.exists) writeState({ app: name });
  process.exit(showApp(app));
}

/**
 * Was vor dem Einspielen am Nachweis zu sagen ist. Hält mit `fail` an, wo er fehlt oder nicht stimmt
 * und das Paket aus `apps/` kommt, oder wo er da ist und nicht stimmt. Gibt sonst eine Zeile zurück.
 */
function proofBeforeDeploy(dir, manifest) {
  if (standardExempt(manifest)) return proofLines({ ok: true, ausgenommen: true }, manifest.id)[0];
  const appsDir = resolve(ROOT, "apps");
  const fromApp = dir.startsWith(appsDir + sep) && dir.endsWith(`${sep}build`);
  const present = existsSync(join(dir, "nachweis.json"));
  if (!present && !fromApp) {
    return t(
      "Proof: this folder carries no nachweis.json. A device that holds the app standard will refuse it, the kit's flow (--build) writes the proof.",
      "Nachweis: dieser Ordner trägt keine nachweis.json. Ein Gerät, das den App-Standard prüft, weist ihn ab, der Ablauf des Kits (--build) schreibt den Nachweis."
    );
  }
  const found = verifyProof(dir, { ort: "paket" });
  // Stammt das Paket aus der Akte, muss auch die Akte noch zu ihm passen.
  const akte = fromApp ? verifyProof(dirname(dir), { ort: "akte" }) : { ok: true, funde: [] };
  if (!found.ok || !akte.ok) {
    const funde = [...found.funde, ...akte.funde.filter((f) => !found.funde.some((g) => g.code === f.code))];
    fail(
      [
        t("Nothing deployed. The proof of the flow does not hold:", "Nichts eingespielt. Der Nachweis des Ablaufs trägt nicht:"),
        ...funde.map((find) => `- ${find.text}`),
        "",
        t(
          'What the proof is and what each finding means: .ara/knowledge/nachweis.md. Usually: build again with --build, it runs the tests and writes the proof.',
          'Was der Nachweis ist und was jeder Befund heißt: .ara/knowledge/nachweis.de.md. Meist hilft: noch einmal mit --build bauen, das lässt die Tests laufen und schreibt den Nachweis.'
        ),
      ].join("\n")
    );
  }
  return t("Proof of the flow: interview, build and test on record, checksums match.", "Nachweis des Ablaufs: Interview, Bau und Test eingetragen, Prüfsummen stimmen.");
}

/**
 * `--nachweis`: stimmt der Nachweis der App? Ohne Ordner wird die Akte gegen ihren Quelltext
 * gehalten und, wenn gebaut ist, das Paket gegen seine Prüfsumme. Mit Ordner wird ein Paket so
 * geprüft, wie das Gerät es entpackt hat. Gibt `true` zurück, wenn etwas nicht stimmt.
 */
function showProof(app, folder) {
  const results = [];
  if (folder) {
    const dir = resolve(folder);
    if (!existsSync(dir)) fail(t(`The folder ${folder} does not exist.`, `Den Ordner ${folder} gibt es nicht.`));
    results.push({ ort: "paket", name: relative(ROOT, dir) || dir, result: verifyProof(dir, { ort: "paket" }) });
  } else {
    if (!app.exists || app.manifestProblem) fail(app.manifestProblem || t(`The app ${app.name} does not exist yet. First --new.`, `Die App ${app.name} gibt es noch nicht. Zuerst --new.`));
    const ausgenommen = standardExempt(app.manifest);
    results.push({ ort: "akte", name: `apps/${app.name}`, result: verifyProof(app.dir, { ort: "akte", manifest: app.manifest, ausgenommen }) });
    if (app.build.exists) results.push({ ort: "paket", name: `apps/${app.name}/build`, result: verifyProof(join(app.dir, "build"), { ort: "paket", ausgenommen }) });
  }
  if (arg.json) {
    console.log(JSON.stringify(results.map((r) => ({ ort: r.ort, ordner: r.name, ...r.result })), null, 2));
  } else {
    for (const r of results) console.log(proofLines(r.result, r.name).join("\n"));
  }
  return results.some((r) => !r.result.ok);
}

// --- Gerät, Adresse, Schlüssel ----------------------------------------------

let device;
try {
  device = readDevice(str(arg.customer), str(arg.device));
} catch (error) {
  fail(error.message);
}

const place = device.customer ? `${device.customer}/${device.device}` : device.device;
const fields = device.fields;

/**
 * Unter welchem Namen das Startpasswort dieses Geraets laege.
 *
 * Steht es in der Akte, gilt das; sonst der Name, den `device.mjs` vergaebe.
 * Eine Akte, die das Kit nicht selbst angelegt hat, traegt das Feld naemlich
 * nicht, und der Satz nach dem Einspielen soll den Eintrag trotzdem benennen
 * koennen.
 */
const startRef = fields.start_password_ref || startRefName(device.customer, device.device);

/**
 * Was an dieses Gerät ging, in den Merker.
 *
 * Ohne diese Notiz kennt die Seite ohne `--device` nur die Platte: sie sah am
 * 28.08.2026 einen frischen Bau und schlug `--check` und `--deploy` vor,
 * obwohl dieselbe Fassung längst live war. Notiert wird, was das Kit selbst
 * getan hat, je App und Gerät. Es ist ein Merker und keine Auskunft über das
 * Gerät: die gibt `--status`, und die fragt dort nach.
 */
function noteStand(appId, changes) {
  const apps = { ...(readState().apps || {}) };
  const record = { ...(apps[appId] || {}) };
  record[place] = { ...(record[place] || {}), ...changes };
  apps[appId] = record;
  writeState({ apps });
}

/**
 * Welcher Ordner eingespielt wird.
 *
 * `--deploy <ordner>` nimmt genau den. `--app <name>` ohne Ordner nimmt den Bau
 * dieser App, und einen veralteten nimmt es nicht: eingespielt würde sonst der
 * Stand von vorgestern, und niemand sähe es dem Gerät an.
 */
function folderFor(value) {
  if (typeof value === "string") return value;
  const name = whichApp();
  if (!name) {
    fail(
      t(
        "Say which app: --app <name>, or name the folder: --deploy <folder>.",
        "Sag, welche App: --app <name>, oder gib den Ordner an: --deploy <ordner>."
      )
    );
  }
  const app = readApp(name);
  if (!app.exists) {
    fail(t(`The app ${name} does not exist yet. First --new.`, `Die App ${name} gibt es noch nicht. Zuerst --new.`));
  }
  if (!app.build.exists) {
    fail(
      t(
        `Nothing of ${name} is built. Build first, then deploy:\n`,
        `Von ${name} ist nichts gebaut. Erst bauen, dann einspielen:\n`
      ) + `  node .ara/tools/app.mjs --app ${name} --build`
    );
  }
  if (app.build.stale) {
    fail(
      t(
        `The build of ${name} is older than the source (${app.build.time}).\nBuild again: `,
        `Der Bau von ${name} ist älter als der Quelltext (${app.build.time}).\nNoch einmal bauen: `
      ) + `node .ara/tools/app.mjs --app ${name} --build`
    );
  }
  // Auch mit frischem Bau noch einmal: der Standard gilt vor jedem Weg an ein
  // Gerät, und ein Bau aus einer älteren Fassung des Kits hat ihn nie gesehen.
  failOnStandard(app);
  writeState({ app: name });
  return join(app.dir, "build");
}

// --- Ohne Arasul: Compose über SSH ------------------------------------------

/**
 * Eine App auf einem Gerät ohne Arasul.
 *
 * Der Weg ist bewusst der kleinere: die Dateien gehen über dieselbe
 * SSH-Verbindung wie alles andere, am Gerät stellt Compose zwei Container, und
 * was dabei fehlt, steht danach im Klartext auf dem Bildschirm und im Kopf der
 * erzeugten Datei. Das Kit baut keine Anmeldung nach, die niemand geprüft hat.
 */
async function compose() {
  const folder = resolve(folderFor(arg.deploy));
  const { manifest } = readManifest(folder);
  const port = Number(str(arg.port) || 8080);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    fail(t(`--port ${arg.port} is not a port number.`, `--port ${arg.port} ist keine Portnummer.`));
  }

  let connection;
  try {
    connection = sshArgs(fields);
  } catch (error) {
    fail(`${error.message}\n` + t(`Look in ${relative(ROOT, device.file)}.`, `Nachsehen in ${relative(ROOT, device.file)}.`));
  }

  // Gestellt wird aus einer Kopie, nicht aus dem Bau selbst: die Compose-Datei
  // gehört zu diesem einen Gerät, und das Paket, das an ein Gerät mit Arasul
  // geht, soll sie nicht mit sich herumtragen.
  const work = mkdtempSync(join(tmpdir(), "ara-compose-"));
  const target = `${REMOTE_BASE}/${manifest.id}`;
  try {
    cpSync(folder, work, { recursive: true });
    writeFileSync(join(work, "docker-compose.yml"), composeFile(manifest, { port }));
    if (manifest.frontend) writeFileSync(join(work, "nginx.conf"), nginxConf(manifest));

    console.log(
      t(
        `${manifest.id} ${manifest.version} goes to ${connection.label}, target ${target}. The device builds the backend itself.`,
        `${manifest.id} ${manifest.version} geht nach ${connection.label}, Ziel ${target}. Das Gerät baut das Backend selbst.`
      )
    );
    const shipped = await ship(connection.args, "ssh", target, work);
    if (!shipped.ok) {
      fail(
        t(
          `The files did not arrive: ${shipped.message || "no reason named"}`,
          `Die Dateien kamen nicht an: ${shipped.message || "kein Grund genannt"}`
        )
      );
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }

  const up = spawnSync(
    "ssh",
    [...connection.args, `cd ${target} && docker compose up -d --build`],
    { stdio: "inherit" }
  );
  if (up.status !== 0) {
    fail(
      t(
        `Compose ended on the device with return code ${up.status}.\n` +
          "Does Docker run there? Setting it up works with /device and --install docker.\n" +
          `Look there: cd ${target} && docker compose logs --tail 50`,
        `Compose ist am Gerät mit Rückgabecode ${up.status} beendet.\n` +
          "Läuft dort Docker? Aufsetzen geht mit /device und --install docker.\n" +
          `Nachsehen dort: cd ${target} && docker compose logs --tail 50`
      )
    );
  }

  const host = (fields.address || fields.hostname || "").replace(/^https?:\/\//, "").split(":")[0];
  const url = `http://${host}:${port}/`;
  // Auch dieser Weg hinterlaesst eine Notiz. Ohne sie stand am 28.08.2026 eine
  // App auf einem Geraet, und die Seite ohne `--device` sagte, vom Kit sei noch
  // nichts eingespielt worden.
  noteStand(manifest.id, { compose: { version: manifest.version ?? null, time: now(), url } });
  console.log(
    [
      "",
      t(
        `${manifest.name ?? manifest.id} runs: ${url}`,
        `${manifest.name ?? manifest.id} läuft: ${url}`
      ),
      "",
      t("This is a device without Arasul. What is missing here:", "Das ist ein Gerät ohne Arasul. Was hier fehlt:"),
      ...WAS_FEHLT.map((satz) => `- ${satz}`),
      "",
      t(`Stop it on the device: cd ${target} && docker compose down`, `Anhalten am Gerät: cd ${target} && docker compose down`),
    ].join("\n")
  );
}

if (arg.compose) {
  await compose();
  process.exit(0);
}

// --- Mit Arasul: die Schnittstelle -------------------------------------------

// Adresse, Schlüssel und Kontrakt stehen in lib/link.mjs, weil maintain.mjs
// dieselben vier Schritte braucht. `--base` sticht die Akte, für den einen
// Versuch, der nicht in sie gehört.
if (arg.deploy !== undefined) step("app_testen", { device: classFromFile(device.fields) });
else if (arg.live) step("app_ausrollen", { device: classFromFile(device.fields) });
let link;
try {
  link = await withContract(
    connect(device, { base: str(arg.base), insecure: Boolean(arg.insecure) }),
    device
  );
} catch (error) {
  fault(classify(error.message, { allow: ["server_nicht_erreichbar", "netz_unterbrochen"], fallback: "sonstiges" }));
  fail(error.message);
}
fault("ausrollen_fehlgeschlagen");

const { base, contract, version } = link;

// Was das Gerät an Bibliothek ausliefert, einmal gefragt und nur, wenn ein Weg es braucht.
let servedAnswer;
const servedLibrary = async () => (servedAnswer === undefined ? (servedAnswer = await readServed(contract, { base, insecure: link.insecure })) : servedAnswer);

/** Der Ordner der Oberfläche in einem Paket, wenn das Manifest einen nennt. */
function frontendDirOf(dir, manifest) {
  return safeFolder(dir, manifest, "frontend.verzeichnis");
}

/**
 * Die Fassung im Livestand dieses Geräts, oder `null`: keine App dieses Namens, kein Livestand,
 * oder das Gerät nennt den Weg nicht. Eine Auskunft, die nicht kommt, hält nichts an; das Gerät
 * prüft beim Einspielen selbst.
 */
async function liveFassung(id) {
  try {
    const answer = await link.endpoint("GET", `/api/v1/external/apps/${id}`, { timeout: 15_000 });
    return answer.ok ? (answer.data?.staende?.live?.version ?? null) : null;
  } catch {
    return null;
  }
}

/** Wo die Nummer steht, die ein Mensch hochzählt: bei einer App aus `apps/` ihre app.json, nicht die im Bau. */
function fassungsDatei(dir) {
  const appFolder = dir.endsWith(`${sep}build`) ? dirname(dir) : dir;
  return relative(ROOT, join(appFolder, "app.json")) || "app.json";
}

/** Alles, was im Paket nicht zum Manifest und zu diesem Gerät passt, in Sätzen. */
async function deliveryFindings(dir, manifest, result) {
  const served = await servedLibrary();
  const schonLive = manifest?.id
    ? liveKonflikt({ id: manifest.id, version: manifest.version, live: await liveFassung(manifest.id), place, datei: fassungsDatei(dir) })
    : null;
  return [
    ...(schonLive ? [schonLive] : []),
    ...checkDelivery(dir, manifest),
    ...symbolFindings(manifest),
    ...abteilungFindings(manifest, contract?.kontrakt),
    ...checkBuild(dir, manifest),
    ...blattEntscheiderFunde(dir, { aufruf: t(`then node .ara/tools/app.mjs --app ${manifest?.id ?? "<app>"} --formular, --build and --check again`, `dann node .ara/tools/app.mjs --app ${manifest?.id ?? "<app>"} --formular, --build und noch einmal --check`) }).map((line) => line.replace(/<app>/g, manifest?.id ?? "<app>")),
    ...agentFindings(dir, manifest, result.problems),
    ...connectionFindings(contract, manifest),
    ...kiFindings(contract, dir),
    ...flowFindings(dir, manifest, contract),
    ...zeigtFreigabenFindings(manifest, contract?.kontrakt),
    ...libraryFindings(contract, manifest, { frontendDir: frontendDirOf(dir, manifest), served }),
  ];
}

/**
 * Die Regeln für einen Flow aus dem Paket, wörtlich aus dem Kontrakt.
 *
 * Ein Flow im Paket ist eine Datei mit einem Kopf, und was darin gilt, prüft
 * kein Schema des Manifests. Das Kit baut die Regeln nicht nach, es zeigt sie:
 * so, wie das Gerät sie ausgibt. Ein Gerät, das keine kennt, bekommt hier auch
 * keinen Abschnitt.
 */
function flowSection() {
  const rules = contract?.flow_frontmatter?.regeln || [];
  if (!rules.length) return [];
  return [
    "",
    t("## Rules for a flow out of the package", "## Regeln für einen Flow aus dem Paket"),
    "",
    t(
      "They apply as soon as the package brings flow files along. They stand word for word in the contract:",
      "Sie gelten, sobald das Paket Flow-Dateien mitbringt. Sie stehen wörtlich im Kontrakt:"
    ),
    "",
    ...rules.map((r) => `- ${r}`),
    ...(contract.flow_frontmatter.rumpf ? ["", contract.flow_frontmatter.rumpf] : []),
  ];
}

/**
 * Was eine App behält und wer ihre Freigaben entscheidet, wörtlich aus dem
 * Kontrakt (`daten` und `freigaben`, seit dem 25.09.2026).
 *
 * Beides trägt kein Schema des Manifests, und beides entscheidet den Bau einer
 * Fach-App: wo die Daten liegen, die ein Update überleben müssen, und wie der
 * Kreis der Entscheider enger wird. Das Wissen sagt, `--contract` gebe es
 * wörtlich aus, und das tut es hier. Ein Gerät, das die Abschnitte nicht
 * kennt, bekommt hier auch keinen.
 */
function contractRuleSections() {
  const sections = [];
  const daten = contract?.daten?.regeln || [];
  if (daten.length) {
    sections.push(
      "",
      t("## What an app keeps", "## Was eine App behält"),
      "",
      t("They stand word for word in the contract, under `daten`:", "Sie stehen wörtlich im Kontrakt, unter `daten`:"),
      "",
      ...daten.map((r) => `- ${r}`)
    );
  }
  const freigaben = contract?.freigaben?.regeln || [];
  if (freigaben.length) {
    sections.push(
      "",
      t("## Who decides the approvals of a run", "## Wer die Freigaben eines Laufs entscheidet"),
      "",
      t("They stand word for word in the contract, under `freigaben`:", "Sie stehen wörtlich im Kontrakt, unter `freigaben`:"),
      "",
      ...freigaben.map((r) => `- ${r}`)
    );
  }
  const netz = contract?.netz;
  if (netz?.regeln?.length) {
    sections.push(
      "",
      t("## The network of an app", "## Das Netz einer App"),
      "",
      t(
        `They stand word for word in the contract, under \`netz\`. Network \`${netz.name ?? "?"}\`, internet: ${netz.internet ? "yes" : "no"}. ` +
          `An app without an entry in \`${netz.forderung ?? "verbindungen"}\` does not reach the internet.`,
        `Sie stehen wörtlich im Kontrakt, unter \`netz\`. Netz \`${netz.name ?? "?"}\`, Internet: ${netz.internet ? "ja" : "nein"}. ` +
          `Eine App ohne Eintrag in \`${netz.forderung ?? "verbindungen"}\` kommt nicht ins Internet.`
      ),
      "",
      ...netz.regeln.map((r) => `- ${r}`)
    );
  }
  // Wie viel Last das Gerät trägt: die Sätze nennen Wartezeiten und was eine App bei voller
  // Warteschlange tut. Sie gelten für das Gerät und das Modell, an dem sie gemessen wurden.
  const last = contract?.last;
  if (last?.regeln?.length) {
    sections.push(
      "",
      t("## How much load the device carries", "## Wie viel Last das Gerät trägt"),
      "",
      t(
        `They stand word for word in the contract, under \`last\`, measured on ${last.geraet ?? "?"} with ${last.modell ?? "?"}:`,
        `Sie stehen wörtlich im Kontrakt, unter \`last\`, gemessen an ${last.geraet ?? "?"} mit ${last.modell ?? "?"}:`
      ),
      "",
      ...last.regeln.map((r) => `- ${r}`)
    );
  }
  return kiSection(contract).concat(sections, librarySection(contract), readingSections());
}

/** Der Typ eines Feldes aus einem JSON-Schema, lesbar: `object | null`. */
function schemaType(field) {
  if (field?.type) return field.const !== undefined ? `${field.type} ${JSON.stringify(field.const)}` : field.type;
  if (Array.isArray(field?.anyOf)) return field.anyOf.map((f) => f.type || "?").join(" | ");
  return t("any", "beliebig");
}

/**
 * Was das Auslesen zurückgibt und wie ein Bild an ein Modell geht, wörtlich aus
 * dem Kontrakt (`auslesen` und `bilder`, seit dem 26.09.2026).
 *
 * Bis dahin stand die Form der Antwort nirgends, und eine App las `data`, weil
 * sie es so erwartete. Ausgegeben werden die Felder der Antwort mit Typ und
 * Beschreibung und die Sätze daneben; das ganze Schema steht in `--json`. Ein
 * Gerät, das die Abschnitte nicht kennt, bekommt hier auch keinen.
 */
function readingSections() {
  const sections = [];
  const auslesen = contract?.auslesen;
  const antwort = auslesen?.antwort?.properties;
  if (antwort) {
    const pflicht = new Set(auslesen.antwort.required || []);
    sections.push(
      "",
      t(`## What \`${auslesen.weg}\` answers`, `## Was \`${auslesen.weg}\` antwortet`),
      "",
      t(
        "Word for word from the contract, under `auslesen.antwort` (the whole schema, with request and failure: `--json`):",
        "Wörtlich aus dem Kontrakt, unter `auslesen.antwort` (das ganze Schema, mit Anfrage und Fehlschlag: `--json`):"
      ),
      "",
      ...Object.entries(antwort).map(
        ([name, feld]) =>
          `- \`${name}\` (${schemaType(feld)}${pflicht.has(name) ? "" : t(", optional", ", freiwillig")})` +
          (feld.description ? `: ${feld.description}` : "")
      ),
      ...(auslesen.regeln?.length ? ["", ...auslesen.regeln.map((r) => `- ${r}`)] : [])
    );
  }
  const bilder = contract?.bilder?.regeln || [];
  if (bilder.length) {
    sections.push(
      "",
      t("## An image to a model", "## Ein Bild an ein Modell"),
      "",
      t(
        `They stand word for word in the contract, under \`bilder\` (\`${contract.bilder.weg}\`, field \`${contract.bilder.feld}\`):`,
        `Sie stehen wörtlich im Kontrakt, unter \`bilder\` (\`${contract.bilder.weg}\`, Feld \`${contract.bilder.feld}\`):`
      ),
      "",
      ...bilder.map((r) => `- ${r}`)
    );
  }
  return sections.concat(logSection());
}

/**
 * Wer einen Modellaufruf ausgelöst hat, wörtlich aus dem Kontrakt (`protokoll`,
 * seit dem 26.09.2026).
 *
 * Das Gerät schreibt jeden Modellaufruf einer App in sein Protokoll, den
 * Menschen dazu aber nur, wenn die App ihn nennt. Ohne diesen Abschnitt stand
 * im Protokoll einer Kanzlei „App X hat gefragt“ und nicht, für wen. Die
 * Vorlage liest die Namen aus `arasul.json`, das Kit schreibt sie aus diesem
 * Abschnitt dorthin.
 */
function logSection() {
  const protokoll = contract?.protokoll;
  if (!protokoll?.regeln?.length) return [];
  const wer = protokoll.einreicher || {};
  return [
    "",
    t("## Who triggered a model call", "## Wer einen Modellaufruf ausgelöst hat"),
    "",
    t(
      `They stand word for word in the contract, under \`protokoll\`. Logged ways: ${(protokoll.wege || []).map((w) => `\`${w}\``).join(", ")}. ` +
        `The human goes in the header \`${wer.kopf ?? "?"}\`, the field \`${wer.feld ?? "?"}\`, at \`/v1\` in \`${wer.feld_openai ?? "?"}\`:`,
      `Sie stehen wörtlich im Kontrakt, unter \`protokoll\`. Protokollierte Wege: ${(protokoll.wege || []).map((w) => `\`${w}\``).join(", ")}. ` +
        `Der Mensch geht in der Kopfzeile \`${wer.kopf ?? "?"}\` mit, im Feld \`${wer.feld ?? "?"}\`, an \`/v1\` in \`${wer.feld_openai ?? "?"}\`:`
    ),
    "",
    ...protokoll.regeln.map((r) => `- ${r}`),
  ];
}

/**
 * Warum dieser Lauf mit 1 endet, wenn das Manifest in Ordnung war.
 *
 * `--check` gab bis 0.19.1 den Rückgabecode 1 aus, ohne dass die Ursache am
 * Ende stand: die Kontraktzeile stand als dritter Punkt oben, direkt darunter
 * „Das Schema dieses Geräts nimmt das Manifest an“, und wer den Bericht von
 * unten liest, sieht ein angenommenes Manifest und eine 1. Am 30.08.2026 war
 * das der Grund, aus dem in einer App gesucht wurde, was im Kit lag.
 *
 * Der Abschnitt steht darum ganz am Schluss, mit der Ursache und dem Weg.
 */
function versionSection() {
  if (version.ok) return [];
  return [
    "",
    "",
    t(`## Return code 1: ${place} is ahead of this kit`, `## Rückgabecode 1: ${place} ist weiter als dieses Kit`),
    "",
    version.device === null
      ? version.text
      : t(
          `The device carries contract version ${version.device}, this kit understands up to ${version.kit}. ` +
            "The manifest has nothing to do with it.",
          `Das Gerät führt Kontraktfassung ${version.device}, dieses Kit versteht bis ${version.kit}. ` +
            "Das Manifest hat damit nichts zu tun."
        ),
    catchUpLines()[1],
  ];
}

/** Ruft einen Endpunkt, aber nur, wenn der Kontrakt ihn nennt. */
async function endpoint(verb, path, options = {}) {
  try {
    return await link.endpoint(verb, path, options);
  } catch (error) {
    fail(error.message);
  }
}

// --- --contract --------------------------------------------------------------

if (arg.contract) {
  if (arg.json) {
    console.log(JSON.stringify({ device: place, base, version, contract }, null, 2));
    process.exit(version.ok ? 0 : 1);
  }
  console.log(
    spaced([
      t(`# Contract of ${place}`, `# Kontrakt von ${place}`),
      "",
      ...summarize(contract),
      "",
      t("## Endpoints", "## Endpunkte"),
      "",
    ]
      .concat(
        (contract.endpunkte || []).map(
          (e) => `- ${e.verb} ${e.pfad}${e.bereich ? ` (${e.bereich})` : ""}: ${e.was}`
        )
      )
      .concat(flowSection())
      .concat(contractRuleSections())
      .concat(versionSection()))
  );
  process.exit(version.ok ? 0 : 1);
}

// --- Das Manifest ------------------------------------------------------------

function readManifest(folder) {
  const dir = resolve(folder);
  if (!existsSync(dir)) fail(t(`The folder ${folder} does not exist.`, `Den Ordner ${folder} gibt es nicht.`));
  const file = join(dir, "app.json");
  if (!existsSync(file)) {
    fail(
      t(
        `There is no app.json in ${folder}.\n` +
          "It belongs at the root of the folder, what gets packed is its contents.",
        `In ${folder} liegt keine app.json.\n` +
          "Sie gehört in die Wurzel des Ordners, gepackt wird sein Inhalt."
      )
    );
  }
  try {
    return { dir, file, manifest: JSON.parse(readFileSync(file, "utf8")) };
  } catch (error) {
    fail(
      t(
        `${relative(ROOT, file)} is not readable JSON: ${error.message}`,
        `${relative(ROOT, file)} ist kein lesbares JSON: ${error.message}`
      )
    );
  }
}

/**
 * Was das Manifest an Ordnern verspricht, muss auch im Ordner liegen.
 *
 * Welche Felder Ordner benennen, sagt der Kontrakt in der Wurzel seines Pakets,
 * das Kit zählt sie nicht auf. Geprüft wird hier trotzdem, und zwar vor dem
 * Packen: ein Manifest, das einen Ordner verspricht, den es nicht gibt, wird am
 * Gerät abgewiesen, und dann hat jemand Minuten auf einen Bau gewartet, der nie
 * begonnen hat.
 */
function checkDelivery(dir, manifest) {
  const problems = [];
  for (const { field, folder } of promisedFolders(contract, manifest)) {
    if (leavesPackage(folder)) {
      problems.push(
        t(
          `\`${field}\` points out of the package with \`${folder}\`. Into a package goes only what lies in it.`,
          `\`${field}\` zeigt mit \`${folder}\` aus dem Paket heraus. In ein Paket geht nur, was darin liegt.`
        )
      );
      continue;
    }
    const path = join(dir, folder);
    if (!existsSync(path) || !statSync(path).isDirectory()) {
      problems.push(
        t(
          `app.json promises the folder \`${folder}\` under \`${field}\`, it does not exist in the package.`,
          `app.json verspricht unter \`${field}\` den Ordner \`${folder}\`, im Paket gibt es ihn nicht.`
        )
      );
      continue;
    }
    if (readdirSync(path).filter((name) => !name.startsWith(".")).length === 0) {
      problems.push(
        t(
          `The folder \`${folder}\` from \`${field}\` is empty. A promise without a delivery gets refused by the device.`,
          `Der Ordner \`${folder}\` aus \`${field}\` ist leer. Ein Versprechen ohne Lieferung weist das Gerät ab.`
        )
      );
    }
  }
  return problems;
}

/**
 * Nennt eine Datei des Backends den Pfad? Gesucht wird im Bauordner, ohne `node_modules`, in Quelltext
 * jeder Art: wo die Route steht, legt die App fest, ob als Zeichenkette oder als Muster. Ein Bauordner,
 * den das Kit nicht sicher lesen kann (kein Eintrag, außerhalb), gilt als „ja“: das Kit mahnt nur, was
 * es sieht.
 */
function backendNamesRoute(dir, manifest, route) {
  const root = safeFolder(dir, manifest, "backend.bauen.verzeichnis");
  if (!root || !existsSync(root)) return true;
  return walkFiles(root, { match: /\.(m?js|cjs|ts|py|go|rb|php|java|json)$/, skip: ["node_modules"], maxBytes: 2_000_000 }).some((path) =>
    readFileSync(path, "utf8").includes(route)
  );
}

/**
 * Startet das Backend den Flow? Wie `backendNamesRoute`, aber strenger (`startsFlow`): ein Anschluss
 * mit `flow: "<name>"` außerhalb von Tests und Kommentaren. Ein Bauordner, den das Kit nicht sicher
 * lesen kann, gilt als „ja“.
 */
function backendSources(dir, manifest) {
  const root = safeFolder(dir, manifest, "backend.bauen.verzeichnis");
  if (!root || !existsSync(root)) return null;
  return walkFiles(root, { match: /\.(m?js|cjs|ts|py|go|rb|php|java)$/, skip: ["node_modules"], maxBytes: 2_000_000 }).map((pfad) => ({
    pfad: relative(root, pfad),
    text: readFileSync(pfad, "utf8"),
  }));
}

function backendStartsFlow(dir, manifest, flow) {
  const dateien = backendSources(dir, manifest);
  return dateien === null ? true : startsFlow(flow, dateien);
}

/** Prüft ein Test des Backends die Bedingung des Flows (`testsCondition`)? Ein Bauordner, den das Kit nicht lesen kann, gilt als „ja“. */
function backendTestsFlow(dir, manifest, flow) {
  const dateien = backendSources(dir, manifest);
  return dateien === null ? true : testsCondition(flow, dateien);
}

/** Was kein Schema traegt, in den Flow-Dateien der App: `faehigkeiten` am Werkzeug, eine Stufe ohne Kopfeintrag. */
/**
 * Was an den bedingten Flows fehlt, ohne Gerät: ein Flow mit Bedingung, den kein Backend startet, und
 * der Flow der Vorlage, der übrig blieb. `--build` hält daran an (Fremdtest 5: der Bau war grün, und
 * ohne Gerät fiel es nirgends auf), `--check` nennt es mit den anderen Befunden.
 */
function conditionFindings(dir, manifest) {
  const path = safeFolder(dir, manifest, "flows.verzeichnis");
  if (!path || !existsSync(path) || !statSync(path).isDirectory()) return [];
  const dateien = readdirSync(path).filter((file) => file.endsWith(".md"));
  const buildRoot = safeFolder(dir, manifest, "backend.bauen.verzeichnis");
  const serverFile = buildRoot ? join(buildRoot, "server.mjs") : null;
  const uebrig = leftoverScaffoldFinding(
    Object.fromEntries(dateien.map((file) => [file.replace(/\.md$/, ""), readFileSync(join(path, file), "utf8")])),
    serverFile && existsSync(serverFile) ? readFileSync(serverFile, "utf8") : null,
    buildRoot && existsSync(join(buildRoot, "kern", "weiter.mjs")) ? readFileSync(join(buildRoot, "kern", "weiter.mjs"), "utf8") : null
  );
  // Gibt `weiter` den Flow je zurück? Nur, wo die App die Stelle der Vorlage hat (kern/weiter.mjs, seit 0.104.0).
  const weiterFile = buildRoot ? join(buildRoot, "kern", "weiter.mjs") : null;
  const weiterText = weiterFile && existsSync(weiterFile) ? readFileSync(weiterFile, "utf8") : null;
  const felder = appFormular(dir)?.felder ?? [];
  const bloecke = { WARTET_AUF: null, BEI_NEIN: null, EILIG: null };
  for (const name of Object.keys(bloecke)) bloecke[name] = weiterText === null ? {} : weiterBlock(dir, name);
  // `weiter` liest die Felder; was leer sein darf, muss warten, und nach einem Nein zählt der neue Wert (K38, Fremdtest 14).
  const bedingt = dateien.filter((file) => /^# Bedingung: /m.test(readFileSync(join(path, file), "utf8"))).map((file) => file.replace(/\.md$/, ""));
  return [
    ...uebrig,
    ...bedingungFunde({ weiterText, flows: bedingt, felder, wartetAuf: bloecke.WARTET_AUF, beiNein: bloecke.BEI_NEIN }),
    ...eilFunde({ eilig: bloecke.EILIG, felder }),
    ...dateien.flatMap((file) => {
      const name = file.replace(/\.md$/, "");
      const text = readFileSync(join(path, file), "utf8");
      return conditionalFlowFindings(name, text, {
        backend: Boolean(manifest?.backend),
        imQuelltext: (flow) => backendStartsFlow(dir, manifest, flow),
        imTest: (flow) => backendTestsFlow(dir, manifest, flow),
        imWeiter: weiterText === null ? null : (flow) => bedingungImCode(weiterText, flow),
        vorschlag: bedingungPlanen({ flow: name, flowText: text, felder }),
      });
    }),
  ].map((line) => line.replace(/<app>/g, manifest?.id ?? "<app>"));
}

function flowFindings(dir, manifest, contract) {
  const deviceContract = contract?.kontrakt;
  const path = safeFolder(dir, manifest, "flows.verzeichnis");
  if (!path || !existsSync(path) || !statSync(path).isDirectory()) return [];
  const dateien = readdirSync(path).filter((file) => file.endsWith(".md"));
  return [...conditionFindings(dir, manifest), ...dateien
    .flatMap((file) => {
      const name = file.replace(/\.md$/, "");
      const text = readFileSync(join(path, file), "utf8");
      return [
        ...flowNameFindings(name, contract),
        ...flowFieldFindings(name, text),
        ...contractTenFindings(name, text, deviceContract),
        ...weicheFindings(name, text, deviceContract),
        ...contractThirteenFindings(name, text, { backend: Boolean(manifest?.backend), deviceContract }),
        ...abschlussFindings(name, text, {
          backend: Boolean(manifest?.backend),
          imQuelltext: (route) => backendNamesRoute(dir, manifest, route),
          deviceContract,
        }),
      ];
    })];
}

/**
 * Ist im Paket die Oberflaeche, oder ist es ihr Quelltext?
 *
 * Die Vorlage baut mit Vite, TypeScript und Tailwind; was ins Paket gehoert,
 * ist das Ergebnis aus `dist/`, nicht der Ordner davor. Der Unterschied faellt
 * sonst erst am Geraet auf, und dann sieht der Mensch im Rahmen eine leere
 * Seite: der Browser bekommt eine `index.html`, die auf `/src/main.tsx` zeigt,
 * und die gibt es dort nicht.
 *
 * Geprueft wird an dem, was ein Bau immer hat und ein Quellordner nie: eine
 * `index.html` direkt im Ordner. Und an dem, was ein Quellordner immer hat und
 * ein Bau nie: ein `package.json` oder ein `src/` daneben. Beides zusammen,
 * damit weder eine Oberflaeche ohne Bau (die es geben darf, sie ist dann schon
 * fertig) noch ein vergessener Bau durchrutscht.
 */
function checkBuild(dir, manifest) {
  const folder = manifest?.frontend?.verzeichnis;
  const path = safeFolder(dir, manifest, "frontend.verzeichnis");
  if (!path || !existsSync(path) || !statSync(path).isDirectory()) return [];

  const problems = [];
  const quelle = ["package.json", "tsconfig.json", "src", "vite.config.ts", "vite.config.js"].filter((name) =>
    existsSync(join(path, name))
  );
  if (quelle.length) {
    problems.push(
      t(
        `\`${folder}\` in the package is the source, not the build: ${quelle.join(", ")} lie in it. ` +
          "What goes to the device is the result of `npm run build`, out of `dist/`.",
        `\`${folder}\` im Paket ist der Quelltext und nicht der Bau: darin liegen ${quelle.join(", ")}. ` +
          "An das Gerät geht das Ergebnis von `npm run build`, aus `dist/`."
      )
    );
  }
  if (!existsSync(join(path, "index.html"))) {
    problems.push(
      t(
        `\`${folder}\` has no index.html. Without it the device has nothing to deliver under the app's path.`,
        `In \`${folder}\` gibt es keine index.html. Ohne sie hat das Gerät unter dem Pfad der App nichts auszuliefern.`
      )
    );
  }
  return problems;
}

/**
 * Wo die Vereinbarung mit dem Gerät im Paket liegt, wenn die App eine will.
 *
 * Sie liegt im Bauordner des Backends, denn nur was dort liegt, kommt in das
 * Image, das das Gerät baut. Das Kit legt sie **nicht** neu an: eine App, die
 * `arasul.json` nicht mitbringt, will keine, und in ihren Bauordner schreibt
 * das Kit nichts hinein.
 */
function arrangementPath(dir, manifest) {
  const folder = safeFolder(dir, manifest, "backend.bauen.verzeichnis");
  if (!folder) return null;
  const file = join(folder, ARRANGEMENT_FILE);
  return existsSync(file) ? file : null;
}

/**
 * Was diese App von diesem Gerät bekommt, in Sätzen.
 *
 * Der Abschnitt steht bei `--check` und beim Einspielen, und er nennt zuerst
 * das, was fehlt. Eine App, der ein Weg fehlt, wird trotzdem eingespielt: sie
 * läuft, sie sammelt Vorgänge, und niemand entscheidet über sie. Das darf
 * niemand erst am Kunden merken.
 */
function arrangementSection(dir, manifest) {
  if (!arrangementPath(dir, manifest)) return [];
  const arrangement = appArrangement(contract, { device: place, date: today(), kiFlows: kiStellen(dir).mitKi });
  const lines = [
    "",
    t(`## What the app gets from ${place}`, `## Was die App von ${place} bekommt`),
    "",
    t(
      `It goes into the package as \`${ARRANGEMENT_FILE}\`, out of this device's contract. The app guesses none of it.`,
      `Sie geht als \`${ARRANGEMENT_FILE}\` ins Paket, aus dem Kontrakt dieses Geräts. Die App rät davon nichts.`
    ),
    "",
    ...arrangementLines(arrangement),
  ];
  if (arrangement.missing.length) {
    lines.push(
      "",
      t(
        "**This device does not promise all of it.** What is missing here, the app cannot do, and it says so at every item:",
        "**Dieses Gerät verspricht nicht alles davon.** Was hier fehlt, kann die App nicht, und sie sagt es an jedem Vorgang:"
      ),
      "",
      ...arrangement.missing.map((sentence) => `- ${sentence}`)
    );
  }
  return lines;
}

/**
 * Zeilen eines Berichts, vor jeder Überschrift genau eine Leerzeile.
 *
 * Die Abschnitte kommen aus verschiedenen Händen, und der Kontrakt entscheidet,
 * welche es gibt. Am 26.09.2026 stand „What the app gets from“ ohne Leerzeile
 * direkt unter der letzten Regel des Kontrakts, und Markdown las die
 * Überschrift als Fortsetzung der Liste. Hier wird das einmal geregelt statt in
 * jedem Abschnitt.
 */
function spaced(lines) {
  const out = [];
  for (const line of lines) {
    if (line === "" && (out.length === 0 || out[out.length - 1] === "")) continue;
    if (/^#{1,6} /.test(line) && out.length && out[out.length - 1] !== "") out.push("");
    out.push(line);
  }
  while (out[out.length - 1] === "") out.pop();
  return out.join("\n");
}

function reportManifest(where, result, delivery) {
  const lines = [
    t(`# app.json from ${where} against the contract of ${place}`, `# app.json aus ${where} gegen den Kontrakt von ${place}`),
    "",
    `- ${version.text}`,
  ];
  if (result.ok) {
    lines.push(t("- This device's schema accepts the manifest.", "- Das Schema dieses Geräts nimmt das Manifest an."));
    const reach = reachLine(contract, result.manifest);
    if (reach) lines.push(reach);
  } else {
    lines.push(
      "",
      t("## The device would refuse this", "## Das Gerät würde das abweisen"),
      "",
      ...result.problems.map((p) => `- ${p}`)
    );
  }
  if (delivery.length) {
    lines.push(
      "",
      t(
        "## What lies in the package does not fit the manifest",
        "## Was im Paket liegt, passt nicht zum Manifest"
      ),
      "",
      ...delivery.map((p) => `- ${p}`)
    );
  } else if (result.ok) {
    const versprochen = promisedFolders(contract, result.manifest);
    if (versprochen.length) {
      lines.push(
        t(
          `- What the manifest promises is delivered: ${versprochen.map((f) => f.folder).join(", ")}.`,
          `- Geliefert wird, was das Manifest verspricht: ${versprochen.map((f) => f.folder).join(", ")}.`
        )
      );
    }
  }
  if (result.unchecked.length) {
    lines.push(
      "",
      t(
        `Not checked, because this kit does not know the schema keyword: ${result.unchecked.join(", ")}.`,
        `Nicht geprüft, weil dieses Kit die Schemaangabe nicht kennt: ${result.unchecked.join(", ")}.`
      )
    );
  }
  if (result.rules.length) {
    lines.push(
      "",
      t("## Rules no schema carries", "## Regeln, die kein Schema trägt"),
      "",
      t(
        "They stand like this in the device's contract and apply nevertheless. Go through them:",
        "Sie stehen so im Kontrakt des Geräts und gelten trotzdem. Geh sie durch:"
      ),
      "",
      ...result.rules.map((r) => `- ${r}`)
    );
  }
  lines.push(...flowSection(), ...contractRuleSections());
  return lines.join("\n");
}

/**
 * Warnung, kein Halt: sichtbare Texte der App ohne echte Umlaute. Ein Muster
 * rät, und ein Wort, das es falsch trifft, soll keine Auslieferung sperren.
 * Schweigt es, steht das auch da: eine Prüfung, die nichts sagt, sieht aus wie
 * eine, die nicht lief.
 */
function umlautSection(dir, manifest) {
  const lines = umlautWarnung(sichtbareErsatzfunde(dir, manifest), t);
  return lines.length
    ? lines
    : [t("Umlaut check: visible texts carry real umlauts, no finding.", "Umlautprüfung: sichtbare Texte tragen echte Umlaute, kein Befund.")];
}

/**
 * Wer die App schon sehen darf, wenn sie Freigaben anfordert: der Hinweis, dass ein Lauf zwei Konten braucht.
 *
 * Gezählt wird nur, wo das Kit lesen darf: mit einer Sitzung als Administrator und einem Weg dafür.
 * Sonst steht der Hinweis ohne Zahl da. Er hält nie an.
 */
async function kreisHints(dir, manifest) {
  if (!nutztFreigaben(dir)) return [];
  const shareCall = callFor(manifest, "--share <account>").replace("<account>", t("<account>", "<konto>"));
  let konten = null;
  try {
    const ways = shareSource();
    const session = ways.members ? adminSession(device, arg, { ask: false }) : { ok: false };
    if (session.ok) {
      const antwort = await call({
        base,
        method: ways.members.verb,
        path: `${ways.members.path}?${ways.members.app}=${encodeURIComponent(manifest.id)}`,
        key: `Bearer ${session.bearer}`,
        keyHeader: "Authorization",
        insecure: link.insecure,
      });
      if (antwort.ok) konten = kontenMitZugang(listOf(antwort.data), manifest.id);
    }
  } catch {
    konten = null;
  }
  return kreisHinweis({ konten, shareCall });
}

/** Was am Paket auffällt und nichts anhält, für `--check` und `--deploy`: Bibliothek, Freigabe-Seite, Konten für die Freigabe. */
async function packageHints(dir, manifest) {
  return [
    ...libraryHints(contract, manifest, { served: await servedLibrary() }),
    ...zeigtFreigabenHints(manifest, frontendDirOf(dir, manifest), contract?.kontrakt),
    ...abteilungHints(manifest, contract?.kontrakt),
    ...kiHints(contract, dir),
    ...(await kreisHints(dir, manifest)),
  ];
}

/**
 * Was im kurzen Bericht steht und nichts anhält: Umlaute, Anrede, Bibliothek und Freigabe-Seite,
 * was dieses Gerät der App nicht verspricht, Schemaangaben, die das Kit nicht kennt. Je eine Zeile.
 */
async function shortHints(dir, manifest, result) {
  const vereinbart = arrangementPath(dir, manifest) ? appArrangement(contract, { device: place, date: today(), kiFlows: kiStellen(dir).mitKi }) : null;
  return [
    ...sichtbareErsatzfunde(dir, manifest).map((f) => t(`Umlauts: ${f.wo}: ${f.woerter.join(", ")}`, `Umlaute: ${f.wo}: ${f.woerter.join(", ")}`)),
    ...addressFindings(dir).map((b) => t(`Address: ${b.datei}:${b.zeile} „${b.wort}": ${b.text}`, `Anrede: ${b.datei}:${b.zeile} „${b.wort}": ${b.text}`)),
    ...(await packageHints(dir, manifest)),
    ...searchHints(dir, manifest),
    ...(vereinbart?.missing ?? []).map((satz) => t(`Not promised by ${place}: ${satz}`, `Verspricht ${place} nicht: ${satz}`)),
    ...(result.unchecked.length
      ? [t(`Not checked, the kit does not know the schema keyword: ${result.unchecked.join(", ")}`, `Nicht geprüft, das Kit kennt die Schemaangabe nicht: ${result.unchecked.join(", ")}`)]
      : []),
  ];
}

/** Was anhält: das Schema des Geräts, das Paket, und ein Gerät, das weiter ist als dieses Kit. */
function shortStops(result, delivery) {
  return [...(result.ok ? [] : result.problems), ...delivery, ...(version.ok ? [] : [version.text])];
}

/** Der Aufruf dieses Werkzeugs für diese App an diesem Gerät, für die nächsten Schritte. */
function callFor(manifest, rest) {
  return `node .ara/tools/app.mjs${device.customer ? ` --customer ${device.customer}` : ""} --device ${device.device} --app ${manifest.id} ${rest}`;
}

if (arg.check !== undefined) {
  const { dir, manifest } = readManifest(folderFor(arg.check));
  const result = { ...checkManifest(contract, manifest), manifest };
  const delivery = await deliveryFindings(dir, manifest, result);
  if (arg.json) {
    const arrangement = arrangementPath(dir, manifest)
      ? appArrangement(contract, { device: place, date: today(), kiFlows: kiStellen(dir).mitKi })
      : null;
    console.log(JSON.stringify({ device: place, folder: dir, version, delivery, arrangement, search: searchHints(dir, manifest), ...result }, null, 2));
  } else if (!arg.verbose) {
    const halte = shortStops(result, delivery);
    const hinweise = await shortHints(dir, manifest, result);
    // Ein Ordner statt der App aus `apps/`: dann nennen auch die nächsten Schritte den Ordner.
    const ordner = typeof arg.check === "string" ? arg.check : null;
    const aufruf = (rest) =>
      ordner ? `node .ara/tools/app.mjs${device.customer ? ` --customer ${device.customer}` : ""} --device ${device.device} ${rest.replace(/^(--\S+)/, `$1 ${ordner}`)}` : callFor(manifest, rest);
    const pruefen = aufruf("--check");
    const ergebnis = halte.length
      ? t(`Result: ${manifest.id} ${manifest.version} does not pass ${place}, ${halte.length} finding${halte.length === 1 ? "" : "s"} stop.`, `Ergebnis: ${manifest.id} ${manifest.version} geht so nicht auf ${place}, ${halte.length === 1 ? "ein Befund hält" : `${halte.length} Befunde halten`} an.`)
      : t(`Result: ${manifest.id} ${manifest.version} fits ${place} (contract ${version.device ?? "?"}), nothing stops${hinweise.length ? `, ${hinweise.length} hint${hinweise.length === 1 ? "" : "s"}` : ""}.`, `Ergebnis: ${manifest.id} ${manifest.version} passt zu ${place} (Kontrakt ${version.device ?? "?"}), nichts hält an${hinweise.length ? `, ${hinweise.length} ${hinweise.length === 1 ? "Hinweis" : "Hinweise"}` : ""}.`);
    const weiter = !version.ok
      ? [t(`Next: ${catchUpLines()[1]}`, `Weiter: ${catchUpLines()[1]}`)]
      : halte.length
        ? [t(`Next: fix the findings, then again: ${pruefen}`, `Weiter: die Befunde beheben, dann noch einmal: ${pruefen}`)]
        : [t(`Next, into staging: ${aufruf(`--deploy${contractKnowsChangeText(contract) ? ` ${FLAG_AENDERUNG} "<what is new>"` : ""}`)}`, `Weiter, in den Teststand: ${aufruf(`--deploy${contractKnowsChangeText(contract) ? ` ${FLAG_AENDERUNG} "<was neu ist>"` : ""}`)}`)];
    weiter.push(t(`Everything, with the rules of the contract: ${pruefen} --verbose`, `Alles, mit den Regeln des Kontrakts: ${pruefen} --verbose`));
    console.log(kurzbericht({ ergebnis, halte, hinweise, weiter, ganz: `${pruefen} --verbose` }).join("\n"));
  } else {
    console.log(
      spaced([
        ...reportManifest(relative(ROOT, dir) || dir, result, delivery).split("\n"),
        ...umlautSection(dir, manifest),
        ...(await packageHints(dir, manifest)),
        ...searchHints(dir, manifest).flatMap((satz) => ["", satz]),
        ...arrangementSection(dir, manifest),
        ...addressSection(dir),
        ...versionSection(),
      ])
    );
  }
  process.exit(result.ok && !delivery.length && version.ok ? 0 : 1);
}

// --- --deploy ----------------------------------------------------------------

if (arg.deploy !== undefined) {
  const { dir, manifest } = readManifest(folderFor(arg.deploy));
  const result = { ...checkManifest(contract, manifest), manifest };
  const delivery = await deliveryFindings(dir, manifest, result);
  const kurz = !arg.verbose && !arg.json;
  if ((!result.ok || delivery.length) && kurz) {
    const halte = shortStops(result, delivery);
    const ergebnis = t(`Result: nothing deployed, ${halte.length} finding${halte.length === 1 ? "" : "s"} stop. First the manifest, then the device.`, `Ergebnis: nichts eingespielt, ${halte.length === 1 ? "ein Befund hält" : `${halte.length} Befunde halten`} an. Erst das Manifest, dann das Gerät.`);
    const pruefen = callFor(manifest, "--check");
    console.log(
      kurzbericht({
        ergebnis,
        halte,
        weiter: [t(`Next: fix the findings, then: ${pruefen}`, `Weiter: die Befunde beheben, dann: ${pruefen}`), t(`Everything: ${pruefen} --verbose`, `Alles: ${pruefen} --verbose`)],
        ganz: `${pruefen} --verbose`,
      }).join("\n")
    );
    process.exit(1);
  }
  if (!result.ok || delivery.length) {
    console.log(reportManifest(relative(ROOT, dir) || dir, result, delivery));
    fail(t("\nNothing deployed. First the manifest, then the device.", "\nNichts eingespielt. Erst das Manifest, dann das Gerät."));
  }
  // Was auch ohne KI-Schritt an einen Anbieter geht, steht vor dem Paket da und nicht erst im Bericht danach.
  const hinaus = schlusssatzHinaus(contract, dir);
  const kurzHinweise = kurz ? (await shortHints(dir, manifest, result)).filter((satz) => satz !== hinaus) : [];
  if (kurz && hinaus) console.log(hinaus);
  if (!kurz) {
    console.log(umlautSection(dir, manifest).join("\n"));
    const hints = await packageHints(dir, manifest);
    if (hints.length) console.log(hints.join("\n"));
  }

  // „Nichts eingespielt“ allein schickt den Menschen in seine App. Der Grund
  // liegt hier im Kit, und der Weg heraus steht in derselben Meldung.
  // „Nichts eingespielt“ zuerst, der Grund gleich dahinter und der Weg zuletzt:
  // wer eine Absage liest, liest ihre letzte Zeile. Am 30.08.2026 stand dort
  // nichts, und gesucht wurde danach in der App.
  if (!version.ok) fail(`${t("Nothing deployed.", "Nichts eingespielt.")} ${version.text}`);

  // Der Nachweis des Ablaufs: das Gerät prüft den App-Standard künftig beim Ausrollen, und das Kit
  // hält sich schon jetzt daran. Ein Paket aus `apps/` ohne gültigen Nachweis geht nicht hinaus.
  // Ein fremder Ordner ohne Nachweis geht mit einem Hinweis, einer mit falschem nicht.
  const proofLine = proofBeforeDeploy(dir, manifest);

  // Nennt der Kontrakt des Geraets das Feld `aenderungstext`, nimmt es neben dem Paket ein paar
  // Saetze, was neu ist. Das Kit verlangt sie: wer ausrollt, sagt, was er ausrollt. Ein Geraet,
  // dessen Kontrakt das Feld nicht nennt, kennt es nicht, dann wird nichts verlangt und nichts
  // geschickt.
  let changeText = null;
  if (contractKnowsChangeText(contract)) {
    if (arg.aenderungstext === true) fail(t(`${FLAG_AENDERUNG} needs the text: ${FLAG_AENDERUNG} "<text>".`, `${FLAG_AENDERUNG} braucht den Text: ${FLAG_AENDERUNG} "<text>".`));
    const parsed = parseAenderungstext(arg.aenderungstext);
    if (parsed.error) fail(parsed.error);
    if (parsed.missing) {
      fail(
        t(
          `Nothing deployed. Say in a few sentences what is new in ${manifest.id} ${manifest.version}, the people who look at it later will read it:\n` +
            `  node .ara/tools/app.mjs --device ${device.device} --app ${manifest.id} --deploy ${FLAG_AENDERUNG} "<what is new>"`,
          `Nichts eingespielt. Sag in ein paar Sätzen, was in ${manifest.id} ${manifest.version} neu ist, wer es später ansieht, liest es:\n` +
            `  node .ara/tools/app.mjs --device ${device.device} --app ${manifest.id} --deploy ${FLAG_AENDERUNG} "<was neu ist>"`
        )
      );
    }
    changeText = parsed.text;
  } else if (arg.aenderungstext !== undefined) {
    console.log(
      t(
        "This device's contract does not name a text of the change, so the device takes none. It is not sent.",
        "Der Kontrakt dieses Geräts nennt keinen Änderungstext, das Gerät nimmt also keinen. Er wird nicht geschickt."
      )
    );
  }

  // Bevor gepackt wird, bekommt die App die Vereinbarung dieses Geräts: unter
  // welchen Namen es ihr Adresse und Schlüssel in den Container legt, in
  // welcher Kopfzeile der Schlüssel mitgeht, welche Wege es dafür führt. Ohne
  // das müsste die App raten, und eine App, die rät, findet auf einem Gerät mit
  // anderen Namen nichts und hält das für „hier läuft kein Arasul“.
  const arrangementTarget = arrangementPath(dir, manifest);
  if (arrangementTarget) {
    const arrangement = appArrangement(contract, { device: place, date: today(), kiFlows: kiStellen(dir).mitKi });
    writeFileSync(arrangementTarget, arrangementFile(arrangement));
    // Der Nachweis hat eben getragen (`proofBeforeDeploy`); die gefüllte Vereinbarung gehört zum
    // Ablauf des Kits, also nennt er danach die Prüfsumme des Pakets, wie es hinausgeht.
    restampPackage(dir);
    if (!kurz) console.log(arrangementSection(dir, manifest).join("\n").replace(/^\n/, ""));
  }

  // Gepackt wird, was der Kontrakt sagt: der Inhalt des Ordners, nicht der
  // Ordner. Die ._-Beiwerkdateien von macOS bleiben doppelt draußen:
  // COPYFILE_DISABLE hält tar davon ab, sie zu erzeugen, --exclude fängt die,
  // die schon auf der Platte liegen. Am Gerät wären sie unbekannte Einträge im
  // Paket, und im Artefakt haben sie am 28.08.2026 Traefik angehalten.
  const work = mkdtempSync(join(tmpdir(), "ara-app-"));
  const archive = join(work, "paket.tgz");
  try {
    const packed = spawnSync("tar", ["-czf", archive, "--exclude", APPLEDOUBLE, "-C", dir, "."], {
      encoding: "utf8",
      env: packEnv(),
    });
    if (packed.status !== 0) {
      fail(
        t(
          `The package could not be packed: ${(packed.stderr || "").trim()}`,
          `Das Paket ließ sich nicht packen: ${(packed.stderr || "").trim()}`
        )
      );
    }

    const size = statSync(archive).size;
    const limit = contract?.paket?.max_archiv_bytes;
    if (limit && size > limit) {
      fail(
        t(
          `The package is ${Math.round(size / 1024 / 1024)} MB, this device takes at most ` +
            `${Math.round(limit / 1024 / 1024)} MB. Nothing deployed.`,
          `Das Paket ist ${Math.round(size / 1024 / 1024)} MB, dieses Gerät nimmt höchstens ` +
            `${Math.round(limit / 1024 / 1024)} MB. Nichts eingespielt.`
        )
      );
    }

    console.log(
      t(
        `Package from ${relative(ROOT, dir) || dir}: ${manifest.id} ${manifest.version}, ` +
          `${Math.round(size / 1024)} KB. Getting deployed, the device builds the backend itself, that takes a while.`,
        `Paket aus ${relative(ROOT, dir) || dir}: ${manifest.id} ${manifest.version}, ` +
          `${Math.round(size / 1024)} KB. Wird eingespielt, das Gerät baut das Backend selbst, das dauert.`
      )
    );

    // Bricht die Leitung ab (EPIPE, ECONNRESET), geht das Paket genau einmal noch hinaus. Eine
    // Absage des Geräts wird nicht wiederholt: sie kommt als Antwort, nicht als Fehler.
    let sent;
    try {
      sent = await abortable(einmalWiederholen(
        () =>
          link.endpoint("POST", "/api/v1/external/apps", {
            file: archive,
            fileField: "paket",
            ...(changeText ? { fields: { aenderungstext: changeText } } : {}),
            // Das Gerät baut das Backend, bevor es antwortet. Das dauert Minuten,
            // und in der Zeit fließt nichts über die Leitung.
            timeout: 30 * 60_000,
          }),
        {
          meldung: (error) =>
            console.log(
              t(
                `The connection broke off (${error.code}), sending the package once more.`,
                `Die Verbindung ist abgebrochen (${error.code}), das Paket geht noch einmal hinaus.`
              )
            ),
        }
      ));
    } catch (error) {
      if (!error.code) fail(error.message);
      // Hat das Gerät die Fassung abgewiesen und dabei die Leitung geschlossen, ging sein Satz mit
      // unter. Der Livestand sagt, ob es daran lag.
      const schonLive = liveKonflikt({ id: manifest.id, version: manifest.version, live: await liveFassung(manifest.id), place, datei: fassungsDatei(dir) });
      fail(`${t("Nothing deployed.", "Nichts eingespielt.")} ${error.message}\n${schonLive ?? netzSatz()}`);
    }
    if (!sent.ok) {
      // 409: das Gerät hält die Fassung fest (sie läuft live, oder es spielt gerade ein). Sein Satz
      // steht da, und der Weg heraus ist keiner ins Protokoll eines Containers.
      const weiter =
        sent.status === 409
          ? t(
              `Next: raise the version in ${fassungsDatei(dir)}, build again, then ${callFor(manifest, "--check")}`,
              `Weiter: Fassung hochzählen in ${fassungsDatei(dir)}, neu bauen, dann ${callFor(manifest, "--check")}`
            )
          : t(
              `Next, the container's own log, if one runs there already: ${logsCall("test", manifest.id)}`,
              `Als Nächstes das Protokoll des Containers, falls dort schon einer läuft: ${logsCall("test", manifest.id)}`
            );
      fail(
        t(
          `Nothing deployed: ${place} refused the package (status ${sent.status}).\n`,
          `Nichts eingespielt: ${place} hat das Paket abgewiesen (Status ${sent.status}).\n`
        ) + reason(sent) + "\n" + weiter
      );
    }

    // War diese App schon einmal hier? Dann steht die Freigabe womöglich
    // längst: sie gilt der App und ihrem Stand, nicht der Fassung. Das Kit weiß
    // es aus seinem Merker oder aus der Antwort des Geräts, das eine vorige
    // Fassung nennt. Am 25.09.2026 sagte es nach der zweiten Fassung wieder
    // „Gesehen hat es noch niemand“, während die Tester sie längst sahen.
    const vorher = readState().apps?.[sent.data?.app_id ?? manifest.id]?.[place]?.deployed || null;
    const frueher = vorher?.version || sent.data?.vorige_version || null;

    noteStand(sent.data?.app_id ?? manifest.id, {
      deployed: {
        version: sent.data?.version ?? manifest.version ?? null,
        stand: sent.data?.stand ?? "test",
        time: now(),
        // Auf die Sekunde und mit Zone: `/feedback` vergleicht damit die Zeit, zu der eine
        // Rückmeldung angenommen wurde, und die nennt das Gerät in UTC.
        at: new Date().toISOString(),
      },
    });

    // Das Ausrollen in den Teststand ist der vierte Schritt des Ablaufs. Das Paket trägt ihn nicht,
    // es kann sein eigenes Ausrollen nicht enthalten: er steht in der Akte der App am Rechner.
    if (dir.startsWith(resolve(ROOT, "apps") + sep) && dir.endsWith(`${sep}build`) && (sent.data?.stand ?? "test") === "test") {
      const appFolder = dirname(dir);
      recordStep(appFolder, manifest, SCHRITT_AUSROLLEN, { geraet: place, fassung: sent.data?.version ?? manifest.version ?? null });
    }
    console.log(proofLine);

    if (arg.json) {
      console.log(JSON.stringify({ device: place, eingespielt: sent.data }, null, 2));
    } else if (kurz) {
      const stand = sent.data || {};
      const id = stand.app_id ?? manifest.id;
      const ansehen = `${base}${(contract?.apps?.teststand || "/apps/<id>/test/").replace("<id>", id)}`;
      const ergebnis = t(
        `Result: deployed, ${id} ${stand.version ?? manifest.version} in slot "${stand.stand ?? "test"}" of ${place}.`,
        `Ergebnis: eingespielt, ${id} ${stand.version ?? manifest.version} im Stand "${stand.stand ?? "test"}" von ${place}.`
      );
      const weiter = [
        t(`Look at it: ${ansehen}`, `Ansehen: ${ansehen}`),
        frueher
          ? t(`Releases stay from version ${frueher}: whoever saw staging sees this one.`, `Freigaben bleiben von Fassung ${frueher}: wer den Teststand sah, sieht diese.`)
          : hasSecret(startRef)
            ? t(`Nobody sees it yet; shared with the start password under ${startRef}: ${callFor(manifest, "--share <account>")}`, `Gesehen hat es noch niemand; freigeben mit dem Startpasswort unter ${startRef}: ${callFor(manifest, "--share <konto>")}`)
            : t(`Nobody sees it yet; shared with an administrator's password (no start password under ${startRef}): ${callFor(manifest, "--share <account> --password-ref <NAME> --login-user <name>")}`, `Gesehen hat es noch niemand; freigeben mit dem Passwort eines Administrators (unter ${startRef} liegt kein Startpasswort): ${callFor(manifest, "--share <konto> --password-ref <NAME> --login-user <name>")}`),
        t(`A human switches live when staging convinces: ${callFor(manifest, "--live")}`, `Live schaltet ein Mensch, wenn der Teststand überzeugt: ${callFor(manifest, "--live")}`),
      ];
      console.log(["", ...kurzbericht({ ergebnis, hinweise: kurzHinweise, weiter })].join("\n"));
    } else {
      const stand = sent.data || {};
      console.log(
        [
          "",
          t(
            `Deployed: ${stand.app_id ?? manifest.id} ${stand.version ?? manifest.version}, slot "${stand.stand ?? "test"}".`,
            `Eingespielt: ${stand.app_id ?? manifest.id} ${stand.version ?? manifest.version}, Stand "${stand.stand ?? "test"}".`
          ),
          t(
            `Look at it: ${base}${(contract?.apps?.teststand || "/apps/<id>/test/").replace("<id>", stand.app_id ?? manifest.id)}`,
            `Ansehen: ${base}${(contract?.apps?.teststand || "/apps/<id>/test/").replace("<id>", stand.app_id ?? manifest.id)}`
          ),
          "",
          "",
          ...(frueher
            ? redeployLines({ place, previous: frueher, database: Boolean(contract?.umgebung?.datenbank) })
            : releaseLines({
                place,
                base,
                testUrl: `${base}${(contract?.apps?.teststand || "/apps/<id>/test/").replace("<id>", stand.app_id ?? manifest.id)}`,
                deviceCall: `node .ara/tools/device.mjs${device.customer ? ` --customer ${device.customer}` : ""} --name ${device.device}`,
                shareCall: `node .ara/tools/app.mjs${device.customer ? ` --customer ${device.customer}` : ""} --device ${device.device} --app ${stand.app_id ?? manifest.id}`,
                startRef,
                startPassword: hasSecret(startRef),
                docs: Boolean(mirrorState()),
                docsCall: `node .ara/tools/mirror.mjs --docs${device.customer ? ` --customer ${device.customer}` : ""} --device ${device.device}`,
              })),
          "",
          t("A human switches live. When staging convinces:", "Live schaltet ein Mensch. Wenn der Teststand überzeugt:"),
          `  node .ara/tools/app.mjs${device.customer ? ` --customer ${device.customer}` : ""} --device ${device.device} --app ${stand.app_id ?? manifest.id} --live`,
        ].join("\n")
      );
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
  process.exit(0);
}

// Die Konten am Gerät, nur ihre Namen: für `--new --prozess --device`, das daraus setzt, wer entscheidet (K38).
if (arg.konten) {
  const ways = shareSource();
  if (!ways.accounts?.name) {
    fail(t(`${place} says nowhere the kit can read it how its accounts are listed.`, `${place} sagt nirgends, wo das Kit es lesen kann, wie es seine Konten listet.`));
  }
  const token = adminToken();
  const antwort = await call({ base, method: ways.accounts.verb, path: ways.accounts.path, key: `Bearer ${token}`, keyHeader: "Authorization", insecure: link.insecure }).catch((error) => fail(error.message));
  if (!antwort.ok) fail(t(`${place} does not list its accounts.\n`, `${place} listet seine Konten nicht.\n`) + reason(antwort));
  const anzeigeFeld = (k) => k?.anzeigename ?? k?.display_name ?? k?.displayName ?? k?.full_name ?? k?.vollname ?? k?.voller_name ?? "";
  const konten = listOf(antwort.data).map((k) => ({ name: String(k?.[ways.accounts.name] ?? ""), anzeige: String(anzeigeFeld(k) || "") })).filter((k) => k.name);
  if (arg.json) console.log(JSON.stringify({ device: place, konten }, null, 2));
  else console.log([t(`Accounts on ${place}:`, `Konten auf ${place}:`), ...konten.map((k) => `- ${k.name}${k.anzeige ? ` (${k.anzeige})` : ""}`)].join("\n"));
  process.exit(0);
}

// --- Was mit einer App, die schon am Gerät ist -------------------------------

const app = whichApp();
if (!app) {
  fail(
    t(
      "For --status, --logs, --live, --back, --remove, --share and --unshare I need --app <id>.",
      "Für --status, --logs, --live, --back, --remove, --share und --unshare brauche ich --app <id>."
    )
  );
}

/**
 * Was das Gerät über eine App weiß, in Sätzen.
 *
 * Bis 0.31.0 stand hier jedes Feld der Antwort als Zeile, die Stände als
 * rohes JSON darin: ein Fremdtest am 25.09.2026 las darin nichts. Jetzt je
 * Stand die Fassung, seit wann, ob das Backend läuft, ob das Gerät einen Mangel
 * nennt, und die Flows. Was die Antwort sonst trägt, gibt `--json` ganz aus.
 */
function standLines(name, stand) {
  if (!stand) return [t(`## ${name}: empty`, `## ${name}: leer`)];
  const backend = stand.backend;
  const lines = [
    t(
      `## ${name}: version ${stand.version ?? "?"}${stand.vorige_version ? `, before that ${stand.vorige_version}` : ""}`,
      `## ${name}: Fassung ${stand.version ?? "?"}${stand.vorige_version ? `, davor ${stand.vorige_version}` : ""}`
    ),
    "",
    t(`- Deployed: ${stand.eingespielt_am ?? "?"}`, `- Eingespielt: ${stand.eingespielt_am ?? "?"}`),
    ...(stand.pfad ? [t(`- Address: ${base}${stand.pfad}`, `- Adresse: ${base}${stand.pfad}`)] : []),
  ];
  if (backend) {
    lines.push(
      backend.laeuft
        ? t(
            `- Backend: runs${backend.gesundheit ? `, health ${backend.gesundheit}` : ""}${backend.seit ? `, since ${backend.seit}` : ""}`,
            `- Backend: läuft${backend.gesundheit ? `, Gesundheit ${backend.gesundheit}` : ""}${backend.seit ? `, seit ${backend.seit}` : ""}`
          )
        : t(`- Backend: does not run (${backend.status ?? "no status"})`, `- Backend: läuft nicht (${backend.status ?? "ohne Status"})`)
    );
  }
  if (stand.mangel) lines.push(t(`- The device names a defect: ${stand.mangel}`, `- Das Gerät nennt einen Mangel: ${stand.mangel}`));
  else if (stand.lieferbar === false) lines.push(t("- The device does not deliver it.", "- Das Gerät liefert sie nicht aus."));
  if (Array.isArray(stand.modelle) && stand.modelle.length) {
    lines.push(t(`- Models it asks for: ${stand.modelle.join(", ")}`, `- Modelle, die sie verlangt: ${stand.modelle.join(", ")}`));
  }
  for (const flow of stand.flows || []) {
    lines.push(
      t(
        `- Flow ${flow.name}${flow.modell ? `, model ${flow.modell}` : ", the device's default model"}${flow.modell_ueberschrieben ? " (overridden by the administrator)" : ""}`,
        `- Flow ${flow.name}${flow.modell ? `, Modell ${flow.modell}` : ", Vorgabemodell des Geräts"}${flow.modell_ueberschrieben ? " (vom Administrator überschrieben)" : ""}`
      )
    );
  }
  if (stand.marken) lines.push(t(`- Design system: ${stand.marken}`, `- Designsystem: ${stand.marken}`));
  return lines;
}

function showStand(data) {
  if (arg.json) {
    console.log(JSON.stringify({ device: place, app: data }, null, 2));
    return;
  }
  const staende = data?.staende;
  if (!staende || typeof staende !== "object") {
    // Eine Antwort ohne Stände, etwa nach dem Schalten: was da ist, schlicht.
    console.log(
      [
        t(`# ${app} on ${place}`, `# ${app} auf ${place}`),
        "",
        ...Object.entries(data || {}).map(([k, v]) => `- ${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`),
      ].join("\n")
    );
    return;
  }
  console.log(
    [
      t(`# ${data.name ?? app} on ${place}`, `# ${data.name ?? app} auf ${place}`),
      "",
      ...(Array.isArray(data.versionen) && data.versionen.length
        ? [t(`Versions the device keeps: ${data.versionen.join(", ")}`, `Fassungen, die das Gerät hält: ${data.versionen.join(", ")}`), ""]
        : []),
      ...standLines(t("Staging", "Teststand"), staende.test),
      "",
      ...standLines("Live", staende.live),
      "",
      t("Who is released for it, the kit's key does not see.", "Wer dafür freigegeben ist, sieht der Schlüssel des Kits nicht."),
      ...(contract?.umgebung?.datenbank && (staende.test?.backend || staende.live?.backend)
        ? [
            t(
              "Staging and live each have their own database: switching live does not take the data of staging along.",
              "Teststand und live haben je eine eigene Datenbank: wer live schaltet, nimmt die Daten des Teststands nicht mit."
            ),
          ]
        : []),
      t(`Everything the device answered: --json`, `Alles, was das Gerät geantwortet hat: --json`),
    ].join("\n")
  );
}

// --- --logs ------------------------------------------------------------------

/** Der Aufruf, der das Protokoll zeigt: der nächste Schritt nach einem Scheitern. */
function logsCall(slot, name) {
  return `node .ara/tools/app.mjs${device.customer ? ` --customer ${device.customer}` : ""} --device ${device.device} --app ${name} --logs${slot === "live" ? " --live" : ""}`;
}

async function showLogs() {
  const way = logsWay(contract);
  if (!way) {
    fail(
      t(
        `${place} names no way to read the log of an app in its contract. ${version.text}\nWithout it only SSH shows the container: ${device.customer ? "" : "node .ara/tools/remote.mjs, "}docker logs.`,
        `${place} nennt in seinem Kontrakt keinen Weg, das Protokoll einer App zu lesen. ${version.text}\nOhne ihn zeigt nur SSH den Container: ${device.customer ? "" : "node .ara/tools/remote.mjs, "}docker logs.`
      )
    );
  }
  const slot = arg.live ? "live" : "test";
  let lines;
  if (arg.zeilen !== undefined) {
    lines = Number(arg.zeilen);
    const [low, high] = way.range || [1, Infinity];
    if (!Number.isInteger(lines) || lines < low || lines > high) {
      fail(
        t(
          `--zeilen is a whole number from ${low}${Number.isFinite(high) ? ` to ${high}` : ""}, not "${arg.zeilen}".`,
          `--zeilen ist eine ganze Zahl von ${low}${Number.isFinite(high) ? ` bis ${high}` : ""}, nicht "${arg.zeilen}".`
        )
      );
    }
  }
  const answer = await endpoint("GET", logsPath(way, app, { stand: slot, lines }));
  if (!answer.ok) {
    const weiter =
      answer.status === 404
        ? t(
            `\nThere is no container in the ${slot === "live" ? "live" : "staging"} slot: the app has no backend, was not deployed there yet, or the build failed. --status says which. A failed build shows its last lines in the answer of --deploy.`,
            `\nIm Stand ${slot === "live" ? "live" : "Teststand"} gibt es keinen Container: die App hat kein Backend, ist dort noch nicht eingespielt, oder der Bau scheiterte. --status sagt es. Ein gescheiterter Bau zeigt seine letzten Zeilen in der Antwort von --deploy.`
          )
        : "";
    fail(t(`${place} gave no log of ${app} (status ${answer.status}).\n`, `${place} gibt kein Protokoll von ${app} (Status ${answer.status}).\n`) + reason(answer) + weiter);
  }
  const data = answer.data || {};
  const zeilen = cleanLines(data.zeilen);
  if (arg.json) {
    console.log(JSON.stringify({ device: place, app, stand: data.stand ?? slot, laeuft: data.laeuft ?? null, neustarts: data.neustarts ?? null, exit_code: data.exit_code ?? null, geschwaerzt: data.geschwaerzt ?? 0, zeilen }, null, 2));
    process.exit(0);
  }
  const standName = slot === "live" ? "live" : t("staging", "Teststand");
  console.log(
    [
      t(`# Log of ${app} on ${place}, ${standName}`, `# Protokoll von ${app} auf ${place}, ${standName}`),
      "",
      data.laeuft === undefined
        ? ""
        : data.laeuft
          ? t(`The container runs, ${data.neustarts ?? 0} restart(s).`, `Der Container läuft, ${data.neustarts ?? 0} Neustart(s).`)
          : t(
              `The container does not run, ${data.neustarts ?? 0} restart(s), last exit code ${data.exit_code ?? "unknown"}.`,
              `Der Container läuft nicht, ${data.neustarts ?? 0} Neustart(s), zuletzt beendet mit ${data.exit_code ?? "unbekannt"}.`
            ),
      ...(data.geschwaerzt
        ? [t(`${data.geschwaerzt} value(s) from the container's environment are blacked out by the device.`, `${data.geschwaerzt} Wert(e) aus der Umgebung des Containers hat das Gerät geschwärzt.`)]
        : []),
      "",
      ...(zeilen.length ? zeilen : [t("(no lines)", "(keine Zeilen)")]),
      "",
      t(
        `${zeilen.length} line(s). More or the other slot: --zeilen <n>, ${slot === "live" ? "without" : "with"} --live.`,
        `${zeilen.length} Zeile(n). Mehr oder der andere Stand: --zeilen <n>, ${slot === "live" ? "ohne" : "mit"} --live.`
      ),
    ].join("\n")
  );
  process.exit(0);
}

if (arg.logs) await showLogs();

// --- --share und --unshare ---------------------------------------------------

/**
 * Wo die Wege zum Freigeben beschrieben sind, der Reihe nach: im Kontrakt,
 * im Spiegel, in den Anleitungen am Gerät. Zurück kommen die Wege und die
 * Quelle, oder die Liste dessen, was an keiner Stelle stand.
 *
 * Der Kontrakt nennt sie heute nicht, er beschreibt die äußere Schnittstelle
 * und nicht die Verwaltung. Die API-Referenz tut es, im Spiegel und am Gerät;
 * dort ist sie die Fassung, die läuft.
 */
function shareSource() {
  const tried = [];
  const fromContract = shareWays(contractRows(contract));
  if (fromContract.ways && !fromContract.missing.length) return { ...fromContract.ways, source: t("the contract", "dem Kontrakt") };
  tried.push(t("the contract names no way to share an app", "der Kontrakt nennt keinen Weg, eine App freizugeben"));

  const referenz = (datei) => /(^|\/)api\/|referen/i.test(datei) && /\.md$/i.test(datei);
  const mirror = process.env.ARA_MIRROR || join(ROOT, ".ara", "mirror");
  if (existsSync(mirror)) {
    const files = [];
    const walk = (dir, depth = 0) => {
      if (depth > 6) return;
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
        const path = join(dir, entry.name);
        if (entry.isDirectory()) walk(path, depth + 1);
        else if (referenz(relative(mirror, path))) files.push(path);
      }
    };
    walk(mirror);
    const found = shareWays(files.flatMap((file) => routeRows(readFileSync(file, "utf8"))));
    if (found.ways && !found.missing.length) {
      return { ...found.ways, source: t(`the mirror (${files.map((f) => relative(ROOT, f)).join(", ")})`, `dem Spiegel (${files.map((f) => relative(ROOT, f)).join(", ")})`) };
    }
    tried.push(t(`the mirror: ${found.missing.join("; ")}`, `der Spiegel: ${found.missing.join("; ")}`));
  }

  const docs = ["--docs", ...(device.customer ? ["--customer", device.customer] : []), "--device", device.device];
  const mirrorTool = join(ROOT, ".ara", "tools", "mirror.mjs");
  const list = spawnSync(process.execPath, [mirrorTool, ...docs], { encoding: "utf8" });
  const files = (list.stdout || "").split("\n").map((z) => z.match(/^- (\S+)$/)?.[1]).filter((f) => f && referenz(f));
  if (files.length) {
    const rows = [];
    for (const file of files) {
      const read = spawnSync(process.execPath, [mirrorTool, ...docs, "--read", file], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
      if (read.status === 0) rows.push(...routeRows(read.stdout));
    }
    const found = shareWays(rows);
    if (found.ways && !found.missing.length) {
      return { ...found.ways, source: t(`the manuals on ${place} (${files.join(", ")})`, `den Anleitungen auf ${place} (${files.join(", ")})`) };
    }
    tried.push(t(`the manuals on ${place}: ${found.missing.join("; ")}`, `die Anleitungen auf ${place}: ${found.missing.join("; ")}`));
  } else {
    tried.push(
      t(
        `no API reference among the manuals on ${place}${list.status ? `: ${(list.stdout || list.stderr || "").trim().split("\n")[0]}` : ""}`,
        `keine API-Referenz unter den Anleitungen auf ${place}${list.status ? `: ${(list.stdout || list.stderr || "").trim().split("\n")[0]}` : ""}`
      )
    );
  }
  return { tried };
}

/** Der Ausweis einer Sitzung als Administrator, sonst bricht es ab. */
function adminToken() {
  const session = adminSession(device, arg);
  if (!session.ok) {
    fail(t("No session as administrator, so no share:\n", "Keine Sitzung als Administrator, also keine Freigabe:\n") + session.reason);
  }
  return session.bearer;
}

async function share() {
  const revoking = arg.unshare !== undefined;
  const konto = str(revoking ? arg.unshare : arg.share);
  if (!konto) {
    fail(t(`--${revoking ? "unshare" : "share"} needs the name of an account.`, `--${revoking ? "unshare" : "share"} braucht den Namen eines Kontos.`));
  }
  const stand = str(arg.stand) || "test";
  if (!["test", "live"].includes(stand)) {
    fail(t(`--stand is test or live, not ${stand}.`, `--stand ist test oder live, nicht ${stand}.`));
  }
  const ways = shareSource();
  if (!ways.share) {
    fail(
      [
        t(`${place} says nowhere the kit can read it how an app is shared:`, `${place} sagt nirgends, wo das Kit es lesen kann, wie eine App freigegeben wird:`),
        ...ways.tried.map((z) => `- ${z}`),
        "",
        t(
          "An administrator does it in the interface. Which page, stands in the admin handbook: ",
          "Ein Administrator tut es in der Oberfläche. Welche Seite, steht im Admin-Handbuch: "
        ) + `node .ara/tools/mirror.mjs --docs${device.customer ? ` --customer ${device.customer}` : ""} --device ${device.device}`,
      ].join("\n")
    );
  }
  if (!revoking && stand === "test" && !ways.share.slot) {
    fail(
      t(
        `The way to share on ${place} (${ways.share.path}) takes no slot, so a share would fall on live and the account would not see staging. Share with --stand live, or in the interface.`,
        `Der Weg zum Freigeben auf ${place} (${ways.share.path}) nimmt keinen Stand, eine Freigabe fiele also auf live, und das Konto sähe den Teststand nicht. Mit --stand live freigeben, oder in der Oberfläche.`
      )
    );
  }

  const token = adminToken();
  const ask = (method, path, json = null) =>
    call({ base, method, path, json, key: `Bearer ${token}`, keyHeader: "Authorization", insecure: link.insecure }).catch((error) => fail(error.message));

  const konten = await ask(ways.accounts.verb, ways.accounts.path);
  if (!konten.ok) fail(t(`${place} does not list its accounts.\n`, `${place} listet seine Konten nicht.\n`) + reason(konten));
  const eintrag = listOf(konten.data).find((k) => k?.[ways.accounts.name] === konto);
  if (!eintrag) {
    fail(
      t(
        `There is no account "${konto}" on ${place}. Which ones there are: ${listOf(konten.data).map((k) => k?.[ways.accounts.name]).filter(Boolean).join(", ")}`,
        `Auf ${place} gibt es kein Konto "${konto}". Welche es gibt: ${listOf(konten.data).map((k) => k?.[ways.accounts.name]).filter(Boolean).join(", ")}`
      )
    );
  }
  const kennung = eintrag[ways.accounts.id];

  let answer;
  if (revoking) {
    answer = await ask("DELETE", fillPath(ways.revoke.path, { [ways.revoke.app]: app, [ways.revoke.account]: kennung }));
    if (answer.status === 404) {
      console.log(t(`${app} was not shared with ${konto} on ${place}. Nothing to take back.`, `${app} war auf ${place} nicht für ${konto} freigegeben. Nichts zurückzunehmen.`));
      process.exit(0);
    }
  } else {
    answer = await ask("POST", ways.share.path, {
      [ways.share.app]: app,
      [ways.share.account]: kennung,
      ...(ways.share.slot ? { [ways.share.slot]: stand } : {}),
    });
  }
  if (!answer.ok) {
    // Eine App, die es am Gerät nicht gibt, weist das Gerät nur mit „Invalid reference“ ab (K53).
    const absent = !revoking && (await endpoint("GET", `/api/v1/external/apps/${app}`)).status === 404;
    if (absent) {
      fail(
        t(
          `${app} is not on ${place} yet, so there is nothing to share. First into staging: node .ara/tools/app.mjs --device ${place} --app ${app} --deploy`,
          `${app} ist noch nicht auf ${place}, darum gibt es nichts freizugeben. Zuerst in den Teststand: node .ara/tools/app.mjs --device ${place} --app ${app} --deploy`
        )
      );
    }
    fail(
      t(
        `${place} did not ${revoking ? "take back" : "accept"} the share.\n`,
        `${place} hat die Freigabe nicht ${revoking ? "zurückgenommen" : "angenommen"}.\n`
      ) + reason(answer)
    );
  }
  if (arg.json) {
    console.log(JSON.stringify({ device: place, app, konto, stand: revoking ? null : stand, geteilt: !revoking, antwort: answer.data, quelle: ways.source }, null, 2));
    process.exit(0);
  }
  const pfad = (stand === "test" ? contract?.apps?.teststand : contract?.apps?.basis) || null;
  console.log(
    [
      revoking
        ? t(`${app} is no longer shared with ${konto} on ${place}.`, `${app} ist auf ${place} nicht mehr für ${konto} freigegeben.`)
        : t(`${app} is shared with ${konto} on ${place}, slot ${stand}.`, `${app} ist auf ${place} für ${konto} freigegeben, Stand ${stand}.`),
      ...(!revoking && pfad ? [t(`${konto} opens it at ${base}${pfad.replace("<id>", app)}`, `${konto} öffnet sie unter ${base}${pfad.replace("<id>", app)}`)] : []),
      t(`Ways and fields from ${ways.source}.`, `Wege und Felder aus ${ways.source}.`),
      ...(revoking ? [] : [t(`Take it back: --unshare ${konto}`, `Zurücknehmen: --unshare ${konto}`)]),
    ].join("\n")
  );
  process.exit(0);
}

if (arg.share !== undefined || arg.unshare !== undefined) await share();


if (arg.status) {
  const found = await endpoint("GET", `/api/v1/external/apps/${app}`);
  if (!found.ok) fail(t(`${place} says nothing about ${app}.\n`, `${place} sagt zu ${app} nichts.\n`) + reason(found));
  showStand(found.data);
  process.exit(0);
}

if (arg.live || arg.back) {
  const ziel = arg.live ? "live" : "zurueck";
  const switched = await endpoint("POST", `/api/v1/external/apps/${app}/schalten`, {
    json: { ziel },
  });
  if (!switched.ok) {
    // Zwei Ablehnungen beim Live schalten haben einen eigenen nächsten Schritt: das Gerät hat
    // selbst zurückgeschaltet, oder es hat gar nicht erst geschaltet, weil die Sicherung scheiterte.
    const code = switched.error?.code;
    const weiter =
      code === "LIVE_ZURUECKGESCHALTET"
        ? t(
            "The device took live back by itself: the version and the data from before run again, staging is untouched. " +
              "The new version did not come up, mostly a change of the database structure that failed at its start. " +
              `Look at the lines above, try the start in staging (--deploy, --status), fix it, then --live again.\n`,
            "Das Gerät hat live selbst zurückgeschaltet: Fassung und Daten von vorher laufen wieder, der Teststand ist unberührt. " +
              "Die neue Fassung kam nicht hoch, meist eine Änderung der Datenbankstruktur, die beim Start scheiterte. " +
              `Sieh dir die Zeilen oben an, prüf den Start im Teststand (--deploy, --status), beheb es, dann erneut --live.\n`
          )
        : code === "LIVE_NICHT_GESICHERT"
          ? t(
              "Nothing was switched: the device could not back up the live data first, so live is unchanged.\n",
              "Nichts wurde geschaltet: das Gerät konnte die Livedaten vorher nicht sichern, live ist unverändert.\n"
            )
          : "";
    fail(
      t(
        `${place} did not switch (status ${switched.status}).\n`,
        `${place} hat nicht geschaltet (Status ${switched.status}).\n`
      ) + reason(switched) + (weiter ? `\n${weiter}` : "") + "\n" + t(
        `Next, the log of the container: ${logsCall("live", app)} (staging: ${logsCall("test", app)})`,
        `Als Nächstes das Protokoll des Containers: ${logsCall("live", app)} (Teststand: ${logsCall("test", app)})`
      )
    );
  }
  // Auch --back ändert, was live ist. Beides ist dieselbe Notiz.
  noteStand(app, { live: { version: switched.data?.version ?? null, time: now() } });
  if (arg.json) {
    showStand(switched.data);
  } else {
    const weg = contract?.apps?.basis;
    const freigeben = `node .ara/tools/app.mjs --device ${place} --app ${app} --share <${t("account", "konto")}> --stand live`;
    console.log(
      ziel === "live"
        ? [
            t(
              `${app} is live on ${place}: version ${switched.data?.version ?? "?"}. Back works with --back, the previous version stays on the device.`,
              `${app} ist live auf ${place}: Version ${switched.data?.version ?? "?"}. Zurück geht mit --back, die vorige Version bleibt am Gerät.`
            ),
            ...(weg ? [t(`Look at it: ${base}${weg.replace("<id>", app)}`, `Ansehen: ${base}${weg.replace("<id>", app)}`)] : []),
            t(
              `A share in staging does not count for live. Whoever does not see it live yet: ${freigeben}`,
              `Eine Freigabe im Teststand gilt nicht für live. Wer sie live noch nicht sieht: ${freigeben}`
            ),
          ].join("\n")
        : t(
            `${app} on ${place} stands at version ${switched.data?.version ?? "?"} again. Another --back swaps back.`,
            `${app} auf ${place} steht wieder auf Version ${switched.data?.version ?? "?"}. Noch einmal --back tauscht zurück.`
          )
    );
  }
  process.exit(0);
}

if (arg.remove) {
  // Stufe 3: unumkehrbar. Das Gerät verlangt die Kennung als Rückfrage, das Kit
  // reicht sie durch und erfindet keine eigene. Wer sie nicht hinschreibt, hat
  // nicht gelesen, was fällt.
  if (str(arg.confirm) !== app) {
    fail(
      t(
        `That removes ${app} from ${place}: both containers with their volumes, both slots,\n` +
          "all permissions, the app's keys and its databases. The device's backups of them stay,\n" +
          "an administrator can bring them back; from the kit there is no way back.\n" +
          `If that is what you want, append it: --confirm ${app}`,
        `Das entfernt ${app} von ${place}: beide Container mitsamt ihren Volumen, beide Stände,\n` +
          "alle Freigaben, die Schlüssel der App und ihre Datenbanken. Die Sicherungen des Geräts davon\n" +
          "bleiben, ein Administrator kann sie zurückholen; vom Kit aus gibt es keinen Rückweg.\n" +
          `Wenn das so gewollt ist, hängs an: --confirm ${app}`
      )
    );
  }
  const gone = await endpoint("DELETE", `/api/v1/external/apps/${app}?bestaetigung=${app}`);
  if (!gone.ok) {
    fail(
      t(
        `${place} did not remove ${app} (status ${gone.status}).\n`,
        `${place} hat ${app} nicht entfernt (Status ${gone.status}).\n`
      ) + reason(gone)
    );
  }
  // Was es dort nicht mehr gibt, steht auch nicht mehr im Merker.
  noteStand(app, { deployed: null, live: null });
  if (arg.json) showStand(gone.data);
  else console.log(t(`${app} is removed from ${place}.`, `${app} ist von ${place} entfernt.`));
  process.exit(0);
}

fail(
  t(
    "Say what should happen with the app: --status, --live, --back or --remove.",
    "Sag, was mit der App geschehen soll: --status, --live, --back oder --remove."
  )
);
