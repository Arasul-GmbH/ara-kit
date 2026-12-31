/**
 * Worauf Arasul laufen soll: die Frage, die vier Wege, die Anpassung und der Bericht.
 *
 * `/device` fragt das, bevor es ein Gerät gibt. Das Kit prüft dabei auch den Rechner, auf dem es
 * selbst läuft, und fragt trotzdem: ein Mac oder Windows ist ein Arbeitsplatz, und auch ein Linux,
 * auf dem jemand baut, ist nicht von selbst der Server der Firma.
 *
 * **Kein Preis, kein Anbieter und kein Modellname steht hier.** Wer einen Server kauft oder mietet,
 * braucht heutige Angaben, und die sieht der Agent beim Lauf nach.
 *
 * Verfahren: `.ara/knowledge/server.md`. Das Urteil selbst fällt in lib/device.mjs.
 */

import { language, t } from "./i18n.mjs";
import { REFUND } from "./plans.mjs";
import { LOCAL_AI, SERVER_NEEDS, UNTRIED_VERDICTS, VERDICTS } from "./device.mjs";

export const WHERE_CALL = "node .ara/tools/device.mjs --where";
export const INQUIRY_CALL = "node .ara/tools/device.mjs --inquiry business/inquiry.json";
export const CONTACT_MAIL = "info@arasul.de";
export const CONTACT_URL = "https://www.arasul.de";

const SHEET = () => t(".ara/knowledge/server.md", ".ara/knowledge/server.de.md");

/** Was ein Server mitbringen muss, in einem Satz. Ohne lokale KI, vorläufig. */
export function needsLine() {
  const n = SERVER_NEEDS;
  return t(
    `Without language models on the device Arasul needs a 64-bit Linux with systemd, ${n.cores} processor cores, ${n.memoryGb} GB of memory (${n.memoryGoodGb} are better) and ${n.diskFreeGb} GB free on an SSD. Provisional, as of ${n.asOf}: if the installer on the device says something else, the installer holds.`,
    `Ohne Sprachmodelle am Gerät braucht Arasul ein 64-Bit-Linux mit systemd, ${n.cores} Prozessorkerne, ${n.memoryGb} GB Arbeitsspeicher (besser ${n.memoryGoodGb}) und ${n.diskFreeGb} GB frei auf einer SSD. Vorläufig, Stand ${n.asOf}: sagt der Installer am Gerät etwas anderes, gilt der Installer.`
  );
}

/** Die Zusage zur Erstattung, wenn sie gilt. Der Wortlaut steht in lib/plans.mjs, bei den Preisen. */
export function refundLines() {
  return REFUND ? [t(REFUND.en, REFUND.de)] : [];
}

/** Die Frage, fertig für das Interview-Werkzeug. */
export function whereDialog() {
  return {
    question: t("Where is Arasul going to run?", "Worauf soll Arasul laufen?"),
    options: [
      { id: "have", label: t("A server is there", "Ein Server ist da"), description: t("In the company or already rented. The kit checks it over SSH", "In der Firma oder schon gemietet. Das Kit prüft ihn über SSH") },
      { id: "rent", label: t("Rent one", "Einen mieten"), description: t("At a hoster of your choice, monthly, you sign the contract yourself", "Bei einem Hoster eurer Wahl, monatlich, den Vertrag schließt ihr selbst") },
      { id: "buy", label: t("Buy one", "Einen kaufen"), description: t("A small computer that stands in the company, you buy it yourself", "Ein kleiner Rechner, der in der Firma steht, ihr kauft ihn selbst") },
      { id: "arasul", label: t("Through Arasul", "Über Arasul"), description: t("An inquiry: a consultation first, then Arasul gets the server or you do, and it gets set up", "Eine Anfrage: erst ein Beratungstermin, dann holt Arasul den Server oder ihr, und er wird eingerichtet") },
    ],
  };
}

/** Dieser Rechner, in zwei Zeilen: was er ist, und was das heißt. */
export function hereLines(found) {
  if (!found) return [t("- This computer: not checked, no shell for the check here.", "- Dieser Rechner: nicht geprüft, hier gibt es keine Shell für die Prüfung.")];
  return [
    t(`- This computer: ${found.os}, ${found.arch || "?"}. Verdict: ${VERDICTS[found.verdict]} (${found.reason}).`, `- Dieser Rechner: ${found.os}, ${found.arch || "?"}. Urteil: ${VERDICTS[found.verdict]} (${found.reason}).`),
    found.verdict === "workstation"
      ? t("- You build here, Arasul runs elsewhere.", "- Hier baust du, Arasul läuft woanders.")
      : t(
          "- That does not decide where Arasul runs: ask anyway. If it is to be this computer, its address is localhost.",
          "- Das entscheidet nicht, wo Arasul läuft: frag trotzdem. Soll es dieser Rechner sein, ist seine Adresse localhost."
        ),
  ];
}

export function whereLines(found, { known = [] } = {}) {
  const dialog = whereDialog();
  return [
    t("# Where Arasul is going to run", "# Worauf Arasul laufen soll"),
    "",
    ...hereLines(found),
    ...(known.length ? [t(`- Device files that are there: ${known.join(", ")}`, `- Vorhandene Geräteakten: ${known.join(", ")}`)] : []),
    "",
    t("Ask this through the interview tool, as one question:", "Frag das über das Interview-Werkzeug, als eine Frage:"),
    `  ${dialog.question}`,
    ...dialog.options.map((o) => `  - ${o.label}: ${o.description}`),
    t(
      "Codex carries three answers per question: there ask first whether a server is already there, and only then rent, buy or through Arasul.",
      "Codex trägt drei Antworten je Frage: dort zuerst fragen, ob schon ein Server da ist, und erst danach mieten, kaufen oder über Arasul."
    ),
    t(`After the answer: ${WHERE_CALL} <${dialog.options.map((o) => o.id).join("|")}>. Procedure: ${SHEET()}`, `Nach der Antwort: ${WHERE_CALL} <${dialog.options.map((o) => o.id).join("|")}>. Verfahren: ${SHEET()}`),
    "",
    needsLine(),
    t("Building apps needs no server: /app works without one.", "Apps bauen braucht keinen Server: /app geht auch ohne."),
  ];
}

const CHECK_CALL = () =>
  t("node .ara/tools/device.mjs --host <address> --user <name> --name <device>", "node .ara/tools/device.mjs --host <adresse> --user <name> --name <gerät>");

/** Was nach jeder der vier Antworten zu tun ist. `null` bei einer unbekannten Antwort. */
export function answerLines(id) {
  const beforeMoney = t(
    "The subscription can be bought before the server is there: node .ara/tools/device.mjs --licence. The check is worth more the earlier it comes, so say what it found or that it has not run yet.",
    "Das Abo lässt sich kaufen, bevor der Server da ist: node .ara/tools/device.mjs --licence. Die Prüfung nützt am meisten, wenn sie vorher kommt: sag, was sie ergab, oder dass sie noch nicht lief."
  );
  const lookUp = t(
    "Offers and prices you look up now, with date and source, and never name one from memory.",
    "Angebote und Preise siehst du jetzt nach, mit Datum und Quelle, und nennst nie einen aus dem Gedächtnis."
  );
  switch (id) {
    case "have":
      return [
        t("Ask in one round: the address, the login name, and from where it can be reached.", "Frag in einer Runde: die Adresse, den Anmeldenamen, und von wo er erreichbar ist."),
        t(`Then check: ${CHECK_CALL()}. It only reads.`, `Dann prüfen: ${CHECK_CALL()}. Das liest nur.`),
        t("The verdict comes from the check, not from the name on the case.", "Das Urteil kommt aus der Prüfung, nicht vom Schild am Gehäuse."),
      ];
    case "rent":
      return [
        needsLine(),
        t("Take an x86 server first, that is the way Arasul goes first. A graphics card is only needed for language models on the device.", "Nimm zuerst einen x86-Server, dort geht Arasul den Weg zuerst. Eine Grafikkarte braucht es nur für Sprachmodelle am Gerät."),
        lookUp,
        t("The company signs the contract with the hoster, including the one on data processing. Ask in which country the server should stand.", "Die Firma schließt den Vertrag mit dem Hoster selbst, auch den zur Auftragsverarbeitung. Frag, in welchem Land der Server stehen soll."),
        t("When ordering: a current Ubuntu Server or Debian, and your public SSH key, .ara/knowledge/remote-access.md.", "Beim Bestellen: ein aktuelles Ubuntu Server oder Debian, und deinen öffentlichen SSH-Schlüssel, .ara/knowledge/remote-access.de.md."),
        t(`A server with only root and a public address is enough. The kit sets up the private network between server and staff before the installation, the installer the ordinary user. The company creates the account for the network itself. ${SHEET()} says how.`, `Ein Server mit nur root und einer öffentlichen Adresse reicht. Das private Netz zwischen Server und Mitarbeitern richtet das Kit vor der Installation ein, den gewöhnlichen Benutzer der Installer. Das Konto für das Netz legt die Firma selbst an. Wie, sagt ${SHEET()}.`),
        t(`As soon as it is there: ${CHECK_CALL()}`, `Sobald er da ist: ${CHECK_CALL()}`),
        beforeMoney,
      ];
    case "buy":
      return [
        needsLine(),
        t("Ask first: language models on the device, or through a provider? The first needs an NVIDIA device with a lot of memory and costs a multiple. Which ones the kit knows stands in .ara/knowledge/devices/.", "Frag zuerst: Sprachmodelle am Gerät oder über einen Anbieter? Das Erste braucht ein NVIDIA-Gerät mit viel Speicher und kostet ein Vielfaches. Welche das Kit kennt, steht unter .ara/knowledge/devices/."),
        t("Without them a small x86 computer with an SSD is enough. A single-board computer with ARM processor is not cheaper on balance and nobody has tried it.", "Ohne sie reicht ein kleiner x86-Rechner mit SSD. Ein Einplatinenrechner mit ARM-Prozessor ist unterm Strich selten günstiger und nicht erprobt."),
        lookUp,
        t(`As soon as it is there: put Linux on it (.ara/knowledge/boot-and-flash.md), then ${CHECK_CALL()}`, `Sobald er da ist: Linux darauf (.ara/knowledge/boot-and-flash.de.md), dann ${CHECK_CALL()}`),
        beforeMoney,
      ];
    case "arasul":
      return [
        t("Ask what the inquiry needs, no more: contact, company, and the answers about the server.", "Frag, was die Anfrage braucht, und nicht mehr: Kontakt, Firma und die Antworten zum Server."),
        t(`Write them into business/inquiry.json, fields: ${INQUIRY_FIELDS.map((f) => f.id + (f.required ? "*" : "")).join(", ")} (* is needed, consultation is true or false).`, `Schreib sie nach business/inquiry.json, Felder: ${INQUIRY_FIELDS.map((f) => f.id + (f.required ? "*" : "")).join(", ")} (* muss sein, consultation ist true oder false).`),
        t(`Then ${INQUIRY_CALL}: it shows the text exactly as it would go out. Only after a yes the same call with --send.`, `Dann ${INQUIRY_CALL}: das zeigt den Text genau so, wie er hinausginge. Erst nach einem Ja derselbe Aufruf mit --send.`),
      ];
    default:
      return null;
  }
}

// --- Die Anfrage „Über Arasul" ------------------------------------------------

/**
 * Die feste Feldliste der Anfrage, mit den Längen aus dem Vertrag (arasul-website,
 * apps/web/docs/api-kit.md). Was nicht darin steht, geht nicht hinaus.
 */
export const INQUIRY_FIELDS = Object.freeze([
  { id: "name", required: true, max: 100, label: ["Name", "Name"] },
  { id: "email", required: true, max: 200, label: ["E-mail", "E-Mail"] },
  { id: "company", required: true, max: 100, label: ["Company", "Firma"] },
  { id: "phone", required: false, max: 40, label: ["Phone", "Telefon"] },
  { id: "users", required: true, max: 100, label: ["How many people work with it", "Wie viele Menschen damit arbeiten"] },
  { id: "purpose", required: true, max: 1000, label: ["What it is for", "Wofür"] },
  { id: "place", required: true, max: 200, label: ["Where the server should stand", "Wo der Server stehen soll"] },
  { id: "local_ai", required: false, max: 200, label: ["Language models on the device or through a provider", "Sprachmodelle am Gerät oder über einen Anbieter"] },
  { id: "when", required: false, max: 100, label: ["By when", "Bis wann"] },
  { id: "note", required: false, max: 2000, label: ["Note", "Anmerkung"] },
  { id: "consultation", required: true, choice: true, label: ["Consultation wanted", "Beratungstermin gewünscht"] },
]);

/**
 * Prüft die Antworten und macht daraus den Text und den Körper. Unbekannte Felder werden abgewiesen,
 * nicht verschluckt. Jeder Wert im Körper (`body`) steht auch im Text: der Mensch sieht alles, was geht.
 */
export function buildInquiry(answers) {
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
    return { ok: false, problems: [t("the file holds no list of fields", "die Datei trägt keine Feldliste")] };
  }
  const ids = INQUIRY_FIELDS.map((f) => f.id);
  const value = (id) => String(answers[id] ?? "").trim();
  const shown = (f) => (f.choice ? (answers[f.id] ? t("yes", "ja") : t("no", "nein")) : value(f.id));
  const problems = [
    ...Object.keys(answers).filter((k) => !ids.includes(k)).map((k) => t(`the field "${k}" does not belong in an inquiry`, `das Feld „${k}“ gehört nicht in eine Anfrage`)),
    ...INQUIRY_FIELDS.filter((f) => f.required && !value(f.id)).map((f) => t(`"${f.id}" is missing (${f.label[0]})`, `„${f.id}“ fehlt (${f.label[1]})`)),
    ...INQUIRY_FIELDS.filter((f) => f.choice && value(f.id) && typeof answers[f.id] !== "boolean").map((f) => t(`"${f.id}" is true or false`, `„${f.id}“ ist true oder false`)),
    ...INQUIRY_FIELDS.filter((f) => answers[f.id] !== null && typeof answers[f.id] === "object").map((f) => t(`"${f.id}" is a text`, `„${f.id}“ ist ein Text`)),
    ...INQUIRY_FIELDS.filter((f) => f.max && value(f.id).length > f.max).map((f) => t(`"${f.id}" is too long: ${value(f.id).length} characters, at most ${f.max}`, `„${f.id}“ ist zu lang: ${value(f.id).length} Zeichen, höchstens ${f.max}`)),
  ];
  if (value("email") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value("email"))) problems.push(t(`"email" is not an e-mail address`, `„email“ ist keine E-Mail-Adresse`));
  if (problems.length) return { ok: false, problems };
  const filled = INQUIRY_FIELDS.filter((f) => value(f.id));
  const subject = answers.consultation ? t("Server for Arasul, consultation wanted", "Server für Arasul, Beratungstermin gewünscht") : t("Server for Arasul", "Server für Arasul");
  const text = [
    t("An inquiry about a server for Arasul.", "Eine Anfrage zu einem Server für Arasul."),
    "",
    ...filled.map((f) => `${t(...f.label)}: ${shown(f)}`),
    t("Language of the answer: English", "Sprache der Antwort: Deutsch"),
  ].join("\n");
  const body = { ...Object.fromEntries(filled.map((f) => [f.id, f.choice ? answers[f.id] : value(f.id)])), lang: language() };
  return { ok: true, subject, text, body, mailto: `mailto:${CONTACT_MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}` };
}

/** Der Satz zum Mailprogramm, je nachdem, ob es aufging. */
const mailLine = (opened) =>
  opened
    ? t("The mail program is open with this text. The human sends it there.", "Das Mailprogramm ist mit diesem Text offen. Gesendet wird dort vom Menschen.")
    : t(`No mail program could be opened from here. The human sends the text to ${CONTACT_MAIL} or through the contact form at ${CONTACT_URL}.`, `Von hier ließ sich kein Mailprogramm öffnen. Der Mensch schickt den Text an ${CONTACT_MAIL} oder über das Kontaktformular auf ${CONTACT_URL}.`);

/** `sent` ist die Antwort auf das Senden, `opened`, ob das Mailprogramm aufging, beides `null`, solange nur gezeigt wird. */
export function inquiryLines(inquiry, { call = INQUIRY_CALL, opened = null, sent = null } = {}) {
  const after = () => {
    if (sent?.ok) return [t(`Sent to Arasul. The confirmation comes by mail to ${inquiry.body.email}, the answer from ${CONTACT_MAIL}.`, `An Arasul gesendet. Die Bestätigung kommt per Mail an ${inquiry.body.email}, die Antwort von ${CONTACT_MAIL}.`)];
    if (sent) {
      return [
        sent.reachable
          ? t("Arasul did not take the inquiry, so it goes by mail.", "Arasul hat die Anfrage nicht angenommen, darum geht sie per Mail.")
          : t("No answer came from Arasul, so it goes by mail. In a rare case the inquiry then arrives twice, that does no harm.", "Von Arasul kam keine Antwort, darum geht sie per Mail. Im seltenen Fall kommt die Anfrage dann doppelt an, das schadet nicht."),
        mailLine(opened),
      ];
    }
    if (opened !== null) return [t("The kit has sent nothing.", "Das Kit hat nichts gesendet."), mailLine(opened)];
    return [
      t(
        `Nothing has been sent. Show this text word for word and ask through the interview tool whether it should go to Arasul. Yes: ${call} --send sends exactly this text; if that does not work, it lands in the mail program. No: change it or leave it. Rather by mail: ${call} --open.`,
        `Gesendet ist nichts. Zeig diesen Text Wort für Wort und frag über das Interview-Werkzeug, ob er an Arasul gehen soll. Ja: ${call} --send sendet genau diesen Text; klappt das nicht, landet er im Mailprogramm. Nein: ändern oder lassen. Lieber per Mail: ${call} --open.`
      ),
    ];
  };
  return [t("# Inquiry to Arasul", "# Anfrage an Arasul"), "", ...inquiry.text.split("\n").map((line) => (line ? `  ${line}` : "")), "", ...after()];
}

// --- Die Anpassung -------------------------------------------------------------

/** Der Weg auf einem Gerät, das noch niemand erprobt hat. */
export function adaptationLines(found, { call } = {}) {
  return [
    t(
      "Nobody has tried Arasul on a device like this. It can work at once, it can need adapting, and it can fail. Say that before anything gets changed.",
      "Auf so einem Gerät hat Arasul noch niemand erprobt. Es kann sofort gehen, es kann Anpassung brauchen, und es kann scheitern. Sag das, bevor etwas verändert wird."
    ),
    ...(found.points || []).map((p) => t(`To be cleared first, ${p.id}: ${p.text}. ${p.remedy}`, `Vorher zu klären, ${p.id}: ${p.text}. ${p.remedy}`)),
    t(
      `Then try it, after a confirmation: ${call} --install arasul --untried. If it stops, adapt step by step along ${SHEET()}, "Adapting": only settings, an addition to Compose and system packages beside Arasul. Never signed files, the licence check or the source of Arasul, otherwise no update works any more.`,
      `Dann versuchen, nach Bestätigung: ${call} --install arasul --untried. Hält es an, Schritt für Schritt anpassen nach ${SHEET()}, „Anpassen“: nur Einstellungen, eine Ergänzung zu Compose und Systempakete neben Arasul. Nie signierte Dateien, die Lizenzprüfung oder den Quelltext von Arasul, sonst geht kein Update mehr.`
    ),
  ];
}

/** Womit der Installer gerufen wird: mit oder ohne Sprachmodelle am Gerät. */
export function chooseLocalAi(found, { on = false, off = false } = {}) {
  if (on && off) return { error: t("--local-ai and --no-local-ai exclude each other.", "--local-ai und --no-local-ai schließen sich aus.") };
  if (on && found.localAi === "no") {
    return { error: t("This device has no graphics for language models, --local-ai does not work here. Without the switch AI steps run through a provider.", "Dieses Gerät hat keine Grafik für Sprachmodelle, --local-ai geht hier nicht. Ohne den Schalter laufen KI-Schritte über einen Anbieter.") };
  }
  if (on) return { localAi: true };
  if (off) return { localAi: false };
  // Ohne Wort des Menschen: ein unterstütztes Gerät wie bisher, jedes andere ohne.
  return { localAi: found.verdict === "supported" && found.localAi !== "no" };
}

/** Der Satz nach einer Installation ohne lokale KI. */
export function providerLine() {
  return t(
    "This device runs without language models of its own, and that is no fault. Apps, login, permissions, company folder and backup work. AI steps need access to a provider of your choice: what the device offers for that its contract and its settings say. Contents of such a step then go to that provider, say so before the first one. The key is entered on the device by the administrator, never in the chat.",
    "Dieses Gerät läuft ohne eigene Sprachmodelle, und das ist keine Störung. Apps, Anmeldung, Freigaben, Firmenordner und Sicherung arbeiten. KI-Schritte brauchen den Zugang zu einem Anbieter eurer Wahl: was das Gerät dafür bietet, sagen sein Kontrakt und seine Einstellungen. Die Inhalte so eines Schritts gehen dann an diesen Anbieter, sag das vor dem ersten. Den Schlüssel trägt der Administrator am Gerät ein, nie im Chat."
  );
}

/**
 * Der Bericht nach einem gescheiterten Versuch. Er liegt beim Gerät und geht nirgends hin: der
 * Mensch liest ihn und schickt ihn selbst. Darum steht weder Adresse noch Rechnername noch Konto
 * darin, und was der Installer sagte, geht vorher durch die Maske des Aufrufers.
 */
export function failureReport({ found, install, localAi, date, kit, mask = (x) => x }) {
  const value = (x, unit = "") => (x === null || x === undefined || x === "" ? t("not measured", "nicht gemessen") : `${x}${unit}`);
  return [
    t("# Report: the installation did not succeed", "# Bericht: die Installation ist nicht gelungen"),
    "",
    t(`- Date: ${date}`, `- Datum: ${date}`),
    t(`- Kit ${kit}, Arasul ${value(install.version)}`, `- Kit ${kit}, Arasul ${value(install.version)}`),
    t(`- Hardware: ${mask(found.hardware)}, ${value(found.arch)}`, `- Hardware: ${mask(found.hardware)}, ${value(found.arch)}`),
    t(`- System: ${found.os}`, `- System: ${found.os}`),
    t(`- Memory ${value(found.memoryGb, " GB")}, free disk ${value(found.diskFreeGb, " GB")}`, `- Arbeitsspeicher ${value(found.memoryGb, " GB")}, Platte frei ${value(found.diskFreeGb, " GB")}`),
    t(`- Verdict: ${found.verdictText}`, `- Urteil: ${found.verdictText}`),
    t(`- Local AI: ${LOCAL_AI[found.localAi]}, installed ${localAi ? "with" : "without"}`, `- Lokale KI: ${LOCAL_AI[found.localAi]}, installiert ${localAi ? "mit" : "ohne"}`),
    t(`- Installer: return code ${install.status}`, `- Installer: Rückgabecode ${install.status}`),
    ...(found.points || []).map((p) => t(`- Open point: ${p.text}`, `- Offener Punkt: ${p.text}`)),
    "",
    t("## What the installer said", "## Was der Installer gesagt hat"),
    "",
    ...(install.troubles?.length ? install.troubles.map((line) => `- ${mask(line)}`) : [t("- nothing the kit recognised as a refusal", "- nichts, was das Kit als Absage erkannt hat")]),
    "",
    t("## What was tried", "## Was versucht wurde"),
    "",
    t("<!-- One line per step: what was changed, what came of it, how it goes back. -->", "<!-- Je Schritt eine Zeile: was geändert wurde, was dabei herauskam, wie es zurückgeht. -->"),
    "",
  ].join("\n");
}

/** Was nach dem Bericht zu sagen ist. */
export function giveUpLines(file, { untried = false } = {}) {
  return [
    t(`Report: ${file}. It names neither address nor account; read it before it goes anywhere.`, `Bericht: ${file}. Er nennt weder Adresse noch Konto; lies ihn, bevor er irgendwohin geht.`),
    untried
      ? t(`Adapt step by step along ${SHEET()}, "Adapting", and write every step into the report.`, `Schritt für Schritt anpassen nach ${SHEET()}, „Anpassen“, und jeden Schritt in den Bericht schreiben.`)
      : t("Read the cause, fix it, then the same command again.", "Die Ursache lesen, beheben, dann derselbe Befehl noch einmal."),
    t(`If it does not work out: the human sends the report to ${CONTACT_MAIL}.`, `Klappt es nicht: der Mensch schickt den Bericht an ${CONTACT_MAIL}.`),
    ...refundLines(),
  ];
}

export const isUntried = (verdict) => UNTRIED_VERDICTS.includes(verdict);
