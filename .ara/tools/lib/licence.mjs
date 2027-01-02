/**
 * Der Kaufweg: Stufe, Kasse, Installationscode, Gerät. Kein eigener Befehl.
 *
 * Das Kit ist kostenlos. Bezahlt wird ab dem Moment, in dem Arasul auf ein Gerät soll, und
 * genau dort hängt der Weg: an /device, sobald das Urteil eine Installation zulässt oder
 * `--install arasul` ohne gültigen Code läuft. Das Werkzeug legt dem Agenten eine fertige
 * Frage hin (Start, Team, Firma, „Ich habe schon einen Code"), nennt danach den Link zur
 * Kasse, und der Mensch fügt den Code in den Chat ein. Wer von sich aus nach dem Kauf fragt,
 * geht denselben Weg (`device.mjs --licence`).
 *
 * Preise und Nutzergrenzen stehen in lib/plans.mjs und nirgends sonst.
 *
 * **Der Installationscode** hat die Form ara_ und 32 Hexzeichen. Er steht nie in einer
 * Befehlszeile, einer Ausgabe oder einer Akte. Ein Agent kann nichts in eine Leitung
 * schreiben, ohne es in den Befehl zu schreiben, darum gibt es den Eingangszettel
 * `business/.installation-code`: der Agent legt den Code mit seinem Dateiwerkzeug dort ab, und
 * das Werkzeug liest ihn und löscht den Zettel sofort, auch wenn der Code nicht taugt. Danach
 * liegt er in der Geheimnis-Ablage, unter ARASUL_TOKEN (der Name ist älter als das Wort
 * Installationscode und bleibt, damit kein Klon seinen Eintrag verliert). Wer am Terminal
 * sitzt, kann ihn auch über die Standardeingabe geben.
 *
 * Die Verträge stehen nicht hier, sondern in den Repos, die sie liefern:
 *
 *   - arasul-website, apps/web/docs/api-download.md: GET /api/download?token=…, mit pruefen=1
 *     nur die Auskunft. `fehler`: token_fehlt 400, token_ungueltig 403 (unbekannt, widerrufen
 *     oder noch nicht bezahlt), wartung_beendet 403 (Abo oder Gratiszeit beendet), artefakt_fehlt 503,
 *     dienst_aus 503, quelle_weg 502.
 *   - arasul-website, apps/web/docs/api-license.md: POST /api/license/issue mit
 *     {token, fingerprint}, 200 {license, tier, customer, art, expires_at}, sonst `fehler`:
 *     anfrage_ungueltig 400, token_unbekannt 401, abo_offen 402, nicht_bezahlt 403,
 *     abo_beendet 403 (Abo oder Gratiszeit), anderes_geraet 409, zu_viele_anfragen 429, dienst_aus 503.
 *   - arasul-jet, scripts/util/lizenz-geraet.sh: fingerabdruck, status,
 *     einspielen (Lizenz auf STDIN), je genau eine Zeile JSON.
 *
 * nicht_bezahlt ist kein Abbruch: das Gerät bleibt auf community, mit den Grenzen, die es
 * selbst meldet. Weder Code noch Lizenz stehen je in einer Ausgabe, einer Akte oder einem
 * Argument.
 */

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { BUSINESS, customerPath, listCustomers, listDevices, readFrontmatter, devicePath } from "./kit.mjs";
import { inCloud } from "./cloud.mjs";
import { language, t } from "./i18n.mjs";
import { getSecret } from "./secrets.mjs";
import { INSTALLABLE_VERDICTS, UNTRIED_VERDICTS, VERDICTS } from "./device.mjs";
import { WHERE_CALL, refundLines } from "./server.mjs";
import { FREE_OFFER, PLANS, PLANS_ASOF, PRICE_URL, YEAR_IN_MONTHS, checkoutUrl, priceText, recommendPlan, usersText } from "./plans.mjs";

/** Wo der Preis steht. Von dort geht es zur Kasse. */
export const BUY_URL = PRICE_URL;

/** Wo das Portal antwortet. ARASUL_BASIS lenkt es um, für Tests und abweichende Installationen. */
export const PORTAL_DEFAULT = "https://www.arasul.de";

export function portalBase() {
  return getSecret("ARASUL_BASIS") || PORTAL_DEFAULT;
}

/** Die Form des Installationscodes: ara_ und 32 Hexzeichen, nichts davor, nichts dahinter. */
export const TOKEN_SHAPE = /^ara_[0-9a-f]{32}$/;

/**
 * Was jemand eingefügt hat, bereinigt: Zeilenumbrüche, Anführungszeichen und
 * ein vorangestelltes „token=" fallen weg. Groß geschriebene Hexzeichen werden
 * klein, das Portal kennt sie so.
 */
export function cleanToken(raw) {
  if (typeof raw !== "string") return "";
  let token = raw.trim().replace(/^["'`]+|["'`]+$/g, "").trim();
  token = token.replace(/^token=/i, "");
  return token.replace(/^ARA_/, "ara_").replace(/^(ara_)(.*)$/, (_, head, rest) => head + rest.toLowerCase());
}

/** Stimmt die Form? Sagt bei nein, was nicht stimmt, ohne den Wert zu wiederholen. */
export function tokenShape(token) {
  if (!token) return { ok: false, reason: t("nothing was handed in", "es wurde nichts übergeben") };
  if (!token.startsWith("ara_")) {
    return { ok: false, reason: t("an installation code starts with ara_", "ein Installationscode beginnt mit ara_") };
  }
  const rest = token.slice(4);
  if (rest.length !== 32) {
    return {
      ok: false,
      reason: t(
        `after ara_ come 32 characters, here there are ${rest.length}`,
        `nach ara_ kommen 32 Zeichen, hier sind es ${rest.length}`
      ),
    };
  }
  if (!TOKEN_SHAPE.test(token)) {
    return {
      ok: false,
      reason: t(
        "after ara_ only the digits 0 to 9 and the letters a to f are allowed",
        "nach ara_ sind nur die Ziffern 0 bis 9 und die Buchstaben a bis f erlaubt"
      ),
    };
  }
  return { ok: true, reason: "" };
}

/**
 * Fragt das Portal, ob der Installationscode gilt, ohne das Artefakt zu holen.
 *
 * Zurück kommt, was das Portal sagt, und nie der Code. Ein Portal, das nicht
 * antwortet, ist kein ungültiger Code: das steht dann als `reachable: false`
 * da, und die Entscheidung bleibt beim Menschen.
 */
export async function checkToken(token, base = portalBase(), kind = null) {
  const url = new URL("/api/download", base);
  url.searchParams.set("token", token);
  url.searchParams.set("pruefen", "1");
  let response;
  try {
    response = await fetch(url, { headers: { Accept: "application/json" } });
  } catch (error) {
    return {
      ok: false,
      reachable: false,
      status: null,
      message: t(
        `The portal at ${base} does not answer (${error.message}). That says nothing about the code. Next: check the internet connection, then try again.`,
        `Das Portal unter ${base} antwortet nicht (${error.message}). Über den Code sagt das nichts. Als Nächstes: die Internetverbindung prüfen, dann noch einmal.`
      ),
    };
  }
  const text = await response.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = null;
  }
  if (!data || typeof data !== "object") {
    return {
      ok: false,
      reachable: true,
      status: response.status,
      message: codeAdvice(null, response.status, kind),
    };
  }
  if (data.ok === true) {
    const ready = data.artefakt !== "fehlt";
    return {
      ok: true,
      reachable: true,
      status: response.status,
      type: data.typ || null,
      artifact: data.artefakt || null,
      version: data.fassung || null,
      message:
        t("The portal confirms the installation code.", "Das Portal bestätigt den Installationscode.") +
        (data.typ === "device"
          ? t(
              " It is a free one without a subscription: Arasul can be installed with it, the device keeps its limits on accounts and apps.",
              " Es ist ein kostenloser ohne Abo: Arasul lässt sich damit installieren, das Gerät behält seine Grenzen bei Konten und Apps."
            )
          : "") +
        (ready ? "" : ` ${codeAdvice("artefakt_fehlt")}`),
    };
  }
  const error = typeof data.fehler === "string" ? data.fehler : null;
  return { ok: false, reachable: true, status: response.status, error, message: codeAdvice(error, response.status, kind) };
}

/** Diese Antworten sagen: der Code gilt, es hängt an etwas anderem. Er wird darum hinterlegt. */
export const CODE_HOLDS = Object.freeze(["artefakt_fehlt", "quelle_weg"]);

/** Bei diesen Antworten hilft nur ein anderer Code, also gehört der Kaufdialog dazu. */
export const CODE_REFUSED = Object.freeze(["token_fehlt", "token_ungueltig", "wartung_beendet"]);

/** Wo eine Firma ihr Abo erneuert und einen Code vom alten Gerät löst. */
export const PORTAL_PAGE = "https://www.arasul.de/portal";

/**
 * Der Satz zu einem Code, dessen Zeit vorbei ist. Das Portal antwortet bei Abo und Gratismonaten
 * gleich, `kind` kommt aus `codeKind` in lib/telemetry.mjs. In den Gratismonaten gibt es nichts zu
 * erneuern, und wenn das Kit es nicht sicher weiß, nennt es beides.
 */
function endedText(kind, again = null) {
  if (kind === "free") {
    return t(
      "The free months behind this installation code are over. They ended by themselves, nothing is charged. Next: to keep working, take out a subscription and paste its new code: node .ara/tools/device.mjs --licence --buy",
      "Die Gratismonate zu diesem Installationscode sind zu Ende. Sie endeten von selbst, abgebucht wird nichts. Als Nächstes: wer weiterarbeiten will, schließt ein Abo ab und fügt dessen neuen Code ein: node .ara/tools/device.mjs --licence --buy"
    );
  }
  const what =
    kind === "paid"
      ? t("The subscription behind this installation code has ended.", "Das Abo zu diesem Installationscode ist beendet.")
      : t("The time of this installation code is over, a subscription or the free months.", "Die Zeit zu diesem Installationscode ist beendet, ein Abo oder die Gratismonate.");
  const next = again
    ? kind === "paid"
      ? t(`Next: renew it at ${PORTAL_PAGE}, then again: ${again}`, `Als Nächstes: unter ${PORTAL_PAGE} erneuern, dann noch einmal: ${again}`)
      : t(
          `Next: ${PORTAL_PAGE} says which. A subscription can be renewed there, then again: ${again}. After the free months a new subscription helps: node .ara/tools/device.mjs --licence --buy`,
          `Als Nächstes: welches von beiden, steht unter ${PORTAL_PAGE}. Ein Abo lässt sich dort erneuern, dann noch einmal: ${again}. Nach den Gratismonaten hilft ein neues Abo: node .ara/tools/device.mjs --licence --buy`
        )
    : kind === "paid"
      ? t(`Next: renew it at ${PORTAL_PAGE}, or buy a new one and paste its code.`, `Als Nächstes: erneuere es unter ${PORTAL_PAGE}, oder schließ ein neues ab und füg dessen Code ein.`)
      : t(
          `Next: ${PORTAL_PAGE} says which. A subscription can be renewed there; after the free months take out a new one and paste its code.`,
          `Als Nächstes: welches von beiden, steht unter ${PORTAL_PAGE}. Ein Abo lässt sich dort erneuern; nach den Gratismonaten schließ ein neues ab und füg dessen Code ein.`
        );
  return `${what} ${next}`;
}

/** Je Antwort von /api/download: ein Satz, was ist, und der nächste Schritt. `kind` wie bei `endedText`. */
export function codeAdvice(error, status = null, kind = null) {
  switch (error) {
    case "token_fehlt":
      return t(
        "No installation code reached the portal. Paste it once more.",
        "Beim Portal kam kein Installationscode an. Füg ihn noch einmal ein."
      );
    case "token_ungueltig":
      if (kind === "free") {
        return t(
          "The portal does not accept this installation code: it is mistyped or withdrawn. Next: copy it again from the page or from the mail.",
          "Das Portal nimmt diesen Installationscode nicht an: er ist vertippt oder widerrufen. Als Nächstes: kopier ihn noch einmal von der Seite oder aus der Mail."
        );
      }
      return t(
        "The portal does not accept this installation code: it is mistyped, withdrawn, or the payment has not arrived yet. " +
          "Next: copy it again from the page after the payment or from the mail; a direct debit can take a few days, the same code works after that.",
        "Das Portal nimmt diesen Installationscode nicht an: er ist vertippt, widerrufen, oder die Zahlung ist noch nicht eingegangen. " +
          "Als Nächstes: kopier ihn noch einmal von der Seite nach der Zahlung oder aus der Mail; eine Lastschrift kann ein paar Tage brauchen, danach gilt derselbe Code."
      );
    case "wartung_beendet":
      return endedText(kind);
    case "artefakt_fehlt":
      return t(
        "The code holds, but the portal has no version of Arasul ready right now. Next: the same installation again in a few minutes, the code does not have to be pasted again.",
        "Der Code gilt, aber das Portal hat gerade keine Fassung von Arasul bereit. Als Nächstes: dieselbe Installation in ein paar Minuten noch einmal, der Code muss nicht neu eingefügt werden."
      );
    case "quelle_weg":
      return t(
        "The code holds, but the download of Arasul does not answer right now. Next: the same installation again in a few minutes, the code does not have to be pasted again.",
        "Der Code gilt, aber der Download von Arasul antwortet gerade nicht. Als Nächstes: dieselbe Installation in ein paar Minuten noch einmal, der Code muss nicht neu eingefügt werden."
      );
    case "dienst_aus":
      return t(
        "The portal cannot check codes right now. That says nothing about the code. Next: try again in a few minutes.",
        "Das Portal kann gerade keine Codes prüfen. Über den Code sagt das nichts. Als Nächstes: in ein paar Minuten noch einmal."
      );
    default:
      return t(
        `The portal answers with something the kit does not know (${error || `status ${status}`}). Next: try again later, and if it stays that way write to info@arasul.de.`,
        `Das Portal antwortet mit etwas, das das Kit nicht kennt (${error || `Status ${status}`}). Als Nächstes: später noch einmal, und wenn es so bleibt, an info@arasul.de schreiben.`
      );
  }
}

/** Der Eingangszettel für den eingefügten Code. ARA_CODE_FILE lenkt ihn für den Selbsttest um. */
export const CODE_NOTE = "business/.installation-code";
const CODE_FILE = process.env.ARA_CODE_FILE || join(BUSINESS, ".installation-code");

/**
 * Der eingefügte Code: vom Eingangszettel, sonst von der Standardeingabe. Der Zettel wird
 * gelöscht, bevor jemand den Inhalt ansieht, damit er auch nach einem Fehler nicht liegen bleibt.
 */
export async function incomingCode() {
  if (existsSync(CODE_FILE)) {
    const raw = readFileSync(CODE_FILE, "utf8");
    rmSync(CODE_FILE);
    return raw;
  }
  if (process.stdin.isTTY) return "";
  let raw = "";
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) raw += chunk;
  return raw;
}

/** Der Aufruf, der den Eingangszettel liest, prüft und den Code hinterlegt. */
export const STORE_CALL = "node .ara/tools/device.mjs --licence --store";
/** Derselbe Aufruf für einen Code aus den Gratismonaten: das Portal sagt es nicht, der Mensch weiß es. */
export const STORE_FREE_CALL = `${STORE_CALL} --free`;
/** Der Aufruf nach der Antwort auf die Frage nach der Stufe. */
export const STAGE_CALL = `node .ara/tools/device.mjs --licence --stage <${PLANS.map((plan) => plan.id).join("|")}>`;

/** Wie der Code hineinkommt, in einem Satz für den Agenten. */
export function handInLine(call = STORE_CALL) {
  return t(
    `As soon as the code stands in the chat: write it with your file tool into ${CODE_NOTE}, nothing else in it, then call ${call}. The tool reads the note and deletes it. ` +
      "Never put the code into a command and never repeat it.",
    `Sobald der Code im Chat steht: schreib ihn mit deinem Dateiwerkzeug nach ${CODE_NOTE}, sonst nichts hinein, dann ruf ${call} auf. Das Werkzeug liest den Zettel und löscht ihn. ` +
      "Schreib den Code nie in einen Befehl und wiederhole ihn nie."
  );
}

/**
 * Die Frage nach der Stufe, fertig für das Interview-Werkzeug: Text, vier Antworten, die
 * empfohlene zuerst. `people` ist die Angabe `users` aus Profil oder Kundenakte.
 */
export function purchaseDialog(people) {
  const { plan: best, reason } = recommendPlan(people);
  const stages = [best, ...PLANS.filter((plan) => plan !== best)];
  return {
    question: t(
      "Arasul needs a subscription, per company, whatever the number of apps. Which stage fits?",
      "Arasul braucht ein Abo, je Firma, gleich wie viele Apps. Welche Stufe passt?"
    ),
    options: [
      ...stages.map((plan) => ({
        id: plan.id,
        label: plan === best ? `${plan.name} ${t("(recommended)", "(Empfohlen)")}` : plan.name,
        description: `${priceText(plan)}, ${usersText(plan)}`,
      })),
      {
        id: "code",
        label: t("I already have a code", "Ich habe schon einen Code"),
        description: t("The installation code from the page after the payment or from the mail", "Der Installationscode von der Seite nach der Zahlung oder aus der Mail"),
      },
    ],
    recommended: best.id,
    reason,
    source: BUY_URL,
    as_of: PLANS_ASOF,
  };
}

/** Wie viele Menschen damit arbeiten: aus der Kundenakte, im eigenen Haus aus dem Profil. */
export function peopleOnFile(customer = null) {
  if (customer) return readFrontmatter(join(customerPath(customer), "customer.md")).fields.users || "";
  const { fields } = readFrontmatter(join(BUSINESS, "profile.md"));
  return fields.role === "partner" ? "" : fields.users || "";
}

/** Öffnet eine Adresse im Browser des Menschen. ARA_OPEN nennt ein anderes Programm, für den Selbsttest. */
export function openInBrowser(url) {
  if (inCloud()) return false;
  const own = process.env.ARA_OPEN;
  const [command, args] = own
    ? [own, [url]]
    : process.platform === "darwin"
      ? ["open", [url]]
      : process.platform === "win32"
        ? ["rundll32", ["url.dll,FileProtocolHandler", url]]
        : ["xdg-open", [url]];
  return spawnSync(command, args, { stdio: "ignore", timeout: 10_000 }).status === 0;
}

/**
 * Was vor dem Kauf dasteht: das Ergebnis der Prüfung, und die Zusage zur Erstattung, wenn sie
 * gilt. Kaufen kann jeder, auch ohne passendes Gerät; niemand soll es tun, ohne das gelesen zu
 * haben. `found` ist der Befund dieses Laufs, sonst zählen die Akten.
 */
export function beforeBuyingLines(found = null, devices = knownDevices()) {
  const judged = found ? [{ place: t("this device", "dieses Gerät"), verdict: found.verdict, reason: found.reason }] : devices.filter((d) => d.verdict);
  const fitting = judged.filter((d) => INSTALLABLE_VERDICTS.includes(d.verdict));
  return [
    t("Read this out before the question:", "Lies das vor der Frage vor:"),
    ...judged.map((d) => t(`  - Check, ${d.place}: ${VERDICTS[d.verdict] || d.verdict}${d.reason ? ` (${d.reason})` : ""}`, `  - Prüfung, ${d.place}: ${VERDICTS[d.verdict] || d.verdict}${d.reason ? ` (${d.reason})` : ""}`)),
    ...(fitting.length
      ? []
      : [
          judged.length
            ? t(`  - None of them carries Arasul. Buying works all the same, a Linux server is still needed: ${WHERE_CALL}`, `  - Keines davon trägt Arasul. Kaufen geht trotzdem, ein Linux-Server fehlt dann noch: ${WHERE_CALL}`)
            : t(`  - No server has been checked yet. Buying works all the same, checking first is better: ${WHERE_CALL}`, `  - Es ist noch kein Server geprüft. Kaufen geht trotzdem, erst prüfen ist besser: ${WHERE_CALL}`),
        ]),
    ...refundLines().map((line) => `  - ${line}`),
    ...(FREE_OFFER ? [`  - ${t(FREE_OFFER.en, FREE_OFFER.de)}`] : []),
  ];
}

/** Der Kaufdialog als Text: was der Agent fragt und was er nach jeder Antwort tut. */
export function buyLines(people, found = null) {
  const dialog = purchaseDialog(people);
  return [
    ...beforeBuyingLines(found),
    t("Ask this through the interview tool, now, as one question:", "Frag das jetzt über das Interview-Werkzeug, als eine Frage:"),
    `  ${dialog.question}`,
    ...dialog.options.map((option) => `  - ${option.label}: ${option.description}`),
    t(
      `Recommended because ${dialog.reason}. Paid yearly in advance it costs ${YEAR_IN_MONTHS} monthly prices (--yearly). Prices as of ${PLANS_ASOF}, source ${BUY_URL}: if the page says something else, the page holds.`,
      `Empfohlen, weil: ${dialog.reason}. Jährlich im Voraus kostet es ${YEAR_IN_MONTHS} Monatspreise (--yearly). Preise Stand ${PLANS_ASOF}, Quelle ${BUY_URL}: sagt die Seite etwas anderes, gilt die Seite.`
    ),
    t(
      "Codex carries three answers per question: there ask first whether a code is already there, and the stage as the second question of the same round.",
      "Codex trägt drei Antworten je Frage: dort zuerst fragen, ob schon ein Code da ist, und die Stufe als zweite Frage derselben Runde."
    ),
    t(`A stage was chosen: ${STAGE_CALL}. It names the link to the checkout.`, `Eine Stufe ist gewählt: ${STAGE_CALL}. Das nennt den Link zur Kasse.`),
    ...(FREE_OFFER ? [t("They want the three free months: the same call with --free. Never promise that a place is left.", "Es sollen die drei Gratismonate sein: derselbe Aufruf mit --free. Versprich nie, dass noch ein Platz frei ist.")] : []),
    t(`A code is there: ask the human to paste it into the chat. ${handInLine()}`, `Ein Code ist da: bitte den Menschen, ihn in den Chat einzufügen. ${handInLine()}`),
    ...(FREE_OFFER ? [t(`The code is from the three free months: the same with ${STORE_FREE_CALL}. If that is not clear, ask.`, `Der Code ist aus den drei Gratismonaten: dasselbe mit ${STORE_FREE_CALL}. Ist das nicht klar, frag nach.`)] : []),
    t(
      "Not now: nothing gets installed, everything else in the kit works without Arasul, and you do not ask a second time in this session.",
      "Jetzt nicht: es wird nichts installiert, alles andere im Kit läuft ohne Arasul, und du fragst in dieser Sitzung kein zweites Mal."
    ),
  ];
}

/** Nach der Wahl: der Link zur Kasse, das Angebot, ihn zu öffnen, und die Bitte um den Code. */
export function checkoutLines(plan, { yearly = false, free = false, opened = null, base = portalBase(), client = null } = {}) {
  const url = checkoutUrl(plan, { base, language: language(), yearly, free, client: Boolean(client) });
  const again = `node .ara/tools/device.mjs --licence --stage ${plan.id}${free ? " --free" : yearly ? " --yearly" : ""}${client ? ` --customer ${client}` : ""} --open`;
  const price = free ? t(`three months free if a place is left, otherwise ${priceText(plan)}`, `drei Monate gratis, falls ein Platz frei ist, sonst ${priceText(plan)}`) : priceText(plan);
  return [
    t(`Checkout for the stage ${plan.name} (${price}, ${usersText(plan)}):`, `Kasse für die Stufe ${plan.name} (${price}, ${usersText(plan)}):`),
    `  ${url}`,
    ...(free ? [t(`Read this out with the link: ${FREE_OFFER.en}`, `Lies das zum Link vor: ${FREE_OFFER.de}`)] : []),
    opened === true
      ? t("It is open in the browser now.", "Sie ist jetzt im Browser offen.")
      : opened === false
        ? t("The browser could not be opened from here. Show the human the link, they open it themselves.", "Der Browser ließ sich von hier nicht öffnen. Zeig dem Menschen den Link, er öffnet ihn selbst.")
        : t(`Show the link and ask through the interview tool whether you should open it in the browser. Yes: ${again}`, `Zeig den Link und frag über das Interview-Werkzeug, ob du ihn im Browser öffnen sollst. Ja: ${again}`),
    ...(client
      ? [
          t(
            "This device belongs to a client. Say so: at the checkout \"I am buying for a client\" is ticked already, and the field below it takes the client's company. The licence then names the client, the invoice goes to the buyer. Freelancers approved by Arasul sign in first and get the discount shown there.",
            "Dieses Gerät gehört einem Kunden. Sag es dazu: an der Kasse ist „Ich kaufe für einen Kunden“ schon angekreuzt, in das Feld darunter gehört die Firma des Kunden. Die Lizenz lautet dann auf den Kunden, die Rechnung geht an den Käufer. Von Arasul freigeschaltete Freelancer melden sich vorher an und sehen dort ihren Rabatt."
          ),
        ]
      : []),
    free
      ? t(
          "Then ask for the code, in these words: After \"Start free\" the page shows your installation code, it starts with ara_. Copy it and paste it here into the chat.",
          "Dann bitte um den Code, mit diesen Worten: Nach „Gratis starten“ zeigt dir die Seite deinen Installationscode, er beginnt mit ara_. Kopier ihn und füg ihn hier in den Chat ein."
        )
      : t(
          "Then ask for the code, in these words: After the payment the page shows your installation code, it starts with ara_. Copy it and paste it here into the chat. The same code comes by mail.",
          "Dann bitte um den Code, mit diesen Worten: Nach der Zahlung zeigt dir die Seite deinen Installationscode, er beginnt mit ara_. Kopier ihn und füg ihn hier in den Chat ein. Derselbe Code kommt auch per Mail."
        ),
    handInLine(free ? STORE_FREE_CALL : STORE_CALL),
    ...(free
      ? [
          t(
            `--free only if the page really started the free months. If it was the subscription after all: ${STORE_CALL}`,
            `--free nur, wenn die Seite wirklich die Gratismonate gestartet hat. Wurde es doch das Abo: ${STORE_CALL}`
          ),
          t(
            "At the checkout there is a consent to technical feedback to tick. Say that the kit still sends nothing on its account alone: it shows the exact list first and asks.",
            "An der Kasse gehört ein Haken zur technischen Rückmeldung dazu. Sag, dass das Kit deshalb noch nichts sendet: es zeigt erst die genaue Liste und fragt."
          ),
        ]
      : []),
  ];
}

/**
 * Welche Akten es gibt, mit Urteil und Stand von Arasul, damit die Frage „auf
 * welches Gerät?" aus den Akten kommt und nicht aus dem Kopf.
 */
export function knownDevices() {
  const out = [];
  const add = (customer, name) => {
    const { fields } = readFrontmatter(join(devicePath(customer, name), "device.md"));
    out.push({
      customer,
      name,
      place: customer ? `${customer}/${name}` : name,
      verdict: fields.verdict || "",
      arasul: fields.arasul || "",
      call: `node .ara/tools/device.mjs --name ${name}${customer ? ` --customer ${customer}` : ""} --install arasul${UNTRIED_VERDICTS.includes(fields.verdict) ? " --untried" : ""}`,
    });
  };
  for (const name of listDevices(null)) add(null, name);
  for (const customer of listCustomers()) for (const name of listDevices(customer)) add(customer, name);
  return out;
}

/** Die Akten, auf die eine Installation passt: das Urteil lässt sie zu, und Arasul läuft dort nicht. */
export function installTargets(devices = knownDevices()) {
  return devices.filter((d) => INSTALLABLE_VERDICTS.includes(d.verdict) && d.arasul !== "running");
}

// --- Die Freischaltung --------------------------------------------------------

/** Die Route, an der das Portal einen Installationscode gegen eine Lizenz tauscht. */
export const ISSUE_PATH = "/api/license/issue";

/**
 * Was das Kit auf jeden `fehler` des Portals sagt, nach der Tabelle im Kontrakt: ein Satz,
 * was ist, und der nächste Schritt. `again` ist der Aufruf, mit dem es noch einmal geht.
 */
function portalAdvice(error, again, kind = null) {
  switch (error) {
    case "anfrage_ungueltig":
      return t(
        `The portal could not read the request. Next: paste the installation code once more, as the page shows it. ${handInLine(`${again} --pipe`)}`,
        `Das Portal konnte die Anfrage nicht lesen. Als Nächstes: den Installationscode noch einmal einfügen, so wie die Seite ihn zeigt. ${handInLine(`${again} --pipe`)}`
      );
    case "token_unbekannt":
      return t(
        `The portal knows no such installation code. Next: copy it from the mail or from ${PORTAL_PAGE} and paste it again. ${handInLine(`${again} --pipe`)}`,
        `Das Portal kennt diesen Installationscode nicht. Als Nächstes: aus der Mail oder von ${PORTAL_PAGE} kopieren und noch einmal einfügen. ${handInLine(`${again} --pipe`)}`
      );
    case "abo_offen":
      return t(
        `The last payment of the subscription is still open, a licence that already lies on the device keeps working. Next: check the payment at ${PORTAL_PAGE}, then again: ${again}`,
        `Die letzte Zahlung des Abos ist noch offen, eine Lizenz, die schon am Gerät liegt, gilt weiter. Als Nächstes: die Zahlung unter ${PORTAL_PAGE} prüfen, dann noch einmal: ${again}`
      );
    case "abo_beendet":
      return endedText(kind, again);
    case "anderes_geraet":
      return t(
        `This installation code is bound to another device. Next: if that device is no longer in use, press „Gerät lösen“ at ${PORTAL_PAGE}, then again: ${again}. ` +
          "If both devices are in use, this one needs a subscription of its own: node .ara/tools/device.mjs --licence --buy",
        `Dieser Installationscode ist an ein anderes Gerät gebunden. Als Nächstes: ist das andere Gerät nicht mehr im Einsatz, unter ${PORTAL_PAGE} „Gerät lösen“ drücken, dann noch einmal: ${again}. ` +
          "Laufen beide, braucht dieses ein eigenes Abo: node .ara/tools/device.mjs --licence --buy"
      );
    case "zu_viele_anfragen":
      return t(`Too many requests. Next: wait a minute, then again: ${again}`, `Zu viele Anfragen. Als Nächstes: eine Minute warten, dann noch einmal: ${again}`);
    case "dienst_aus":
      return t(
        `The portal cannot issue a licence right now. Next: later again: ${again}`,
        `Das Portal kann gerade keine Lizenz ausstellen. Als Nächstes: später noch einmal: ${again}`
      );
    default:
      return t(`Next: again, once the cause is clear: ${again}`, `Als Nächstes: noch einmal, wenn der Grund klar ist: ${again}`);
  }
}

/**
 * Tauscht den Installationscode beim Portal gegen eine Lizenz.
 *
 * Zurück kommt die Lizenz nur im Feld `licence`, und das verlässt dieses Modul
 * nur Richtung Gerät. Ein Portal, das nicht antwortet, ist kein abgelehnter Code.
 */
export async function issueLicence(token, fingerprint, base = portalBase()) {
  const url = new URL(ISSUE_PATH, base);
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ token, fingerprint }),
    });
  } catch (error) {
    return {
      ok: false,
      reachable: false,
      status: null,
      error: null,
      message: t(`The portal at ${base} does not answer: ${error.message}`, `Das Portal unter ${base} antwortet nicht: ${error.message}`),
    };
  }
  let data = null;
  try {
    data = JSON.parse(await response.text());
  } catch {
    data = null;
  }
  if (response.ok && data && typeof data.license === "string" && data.license) {
    return { ok: true, reachable: true, status: response.status, licence: data.license, tier: data.tier || null, customer: data.customer || null, until: data.art === "abo" && data.expires_at ? String(data.expires_at).slice(0, 10) : null };
  }
  const error = data && typeof data.fehler === "string" ? data.fehler : null;
  return {
    ok: false,
    reachable: true,
    status: response.status,
    error,
    meldung: data?.meldung || "",
    message: error
      ? ""
      : t(
          `The portal answers with status ${response.status}, but not with a licence.`,
          `Das Portal antwortet mit Status ${response.status}, aber nicht mit einer Lizenz.`
        ),
  };
}

/** Die eine Zeile JSON, die lizenz-geraet.sh ausgibt: die letzte, wie der Vertrag sagt. */
export function deviceAnswer(run) {
  const last = String(run?.stdout || "").trim().split("\n").pop() || "";
  try {
    const data = JSON.parse(last);
    return data && typeof data === "object" ? data : null;
  } catch {
    return null;
  }
}

/**
 * Ein Gerät freischalten: Fingerabdruck, Portal, einspielen, Stand.
 *
 * `run(befehl, eingabe)` führt lizenz-geraet.sh am Gerät aus, siehe
 * lib/install.mjs. `token` ist der Installationscode oder null. `again` ist der Aufruf
 * für einen zweiten Versuch, er steht in den Ratschlägen.
 *
 * Das Ergebnis trägt weder Code noch Lizenz. `outcome` ist die Stufe, die das
 * Gerät danach meldet, oder `failed`; `reason` sagt, warum es community blieb:
 * `no_code` (kein Code da) oder `not_paid` (das Portal sagt nicht_bezahlt).
 *
 * `kindOf(ende)` sagt, woher der Code stammt: `free`, `paid` oder `null`, wenn es nicht sicher ist
 * (`codeKind` in lib/telemetry.mjs). Danach richtet sich, was das Kit zum Ende sagt.
 */
export async function unlock({ run, token, again, base = portalBase(), kindOf = () => null }) {
  const secrets = [token].filter(Boolean);
  const hide = (text) => {
    let out = String(text || "");
    for (const s of secrets) out = out.split(s).join("…");
    return out;
  };
  const result = { ok: false, outcome: "failed", reason: null, step: null, tier: null, customer: null, until: null, kind: null, usage: null, portal: null, message: "" };
  const readUsage = () => {
    const status = deviceAnswer(run("status"));
    if (status && status.stufe) {
      result.tier = status.stufe;
      result.usage = { accounts: status.konten || null, apps: status.apps || null };
    }
    return status;
  };

  const print = deviceAnswer(run("fingerabdruck"));
  if (!print || typeof print.fingerabdruck !== "string" || !print.fingerabdruck) {
    result.step = "fingerprint";
    result.message = t(
      `The device gave no fingerprint: ${hide(print?.fehler) || "no answer"}.`,
      `Das Gerät hat keinen Fingerabdruck gegeben: ${hide(print?.fehler) || "keine Antwort"}.`
    );
    return result;
  }

  if (!token) {
    readUsage();
    return { ...result, ok: true, outcome: result.tier || "community", reason: "no_code" };
  }

  const issued = await issueLicence(token, print.fingerabdruck, base);
  result.portal = { status: issued.status, error: issued.error || null, reachable: issued.reachable };
  if (!issued.ok) {
    if (issued.error === "nicht_bezahlt") {
      readUsage();
      return { ...result, ok: true, outcome: result.tier || "community", reason: "not_paid", message: hide(issued.meldung) };
    }
    result.step = "portal";
    result.message = `${hide(issued.message)} ${portalAdvice(issued.error, again, kindOf(null))}`.trim();
    return result;
  }
  secrets.push(issued.licence);
  result.customer = issued.customer;
  result.until = issued.until;
  result.kind = kindOf(issued.until);

  const installed = deviceAnswer(run("einspielen", issued.licence));
  if (!installed || installed.ok !== true) {
    result.step = "install";
    result.message = t(
      `The device refused the licence: ${hide(installed?.fehler) || "no answer"}. Nothing changed on it. Again: ${again}`,
      `Das Gerät hat die Lizenz abgelehnt: ${hide(installed?.fehler) || "keine Antwort"}. Geändert hat sich dort nichts. Noch einmal: ${again}`
    );
    return result;
  }
  readUsage();
  result.tier = result.tier || installed.stufe || null;
  return { ...result, ok: true, outcome: result.tier || installed.stufe || "failed" };
}

/** Eine Grenze, wie das Gerät sie meldet. -1 heißt unbegrenzt. */
function limitText(pair) {
  if (!pair || typeof pair !== "object") return t("not read", "nicht gelesen");
  const used = pair.belegt ?? "?";
  if (pair.grenze === -1) return t(`${used} in use, no limit`, `${used} belegt, ohne Grenze`);
  return t(`${used} of ${pair.grenze}`, `${used} von ${pair.grenze}`);
}

/**
 * Bis wann die Lizenz gilt. Wer gratis startet und „Bezahlt bis“ liest, fürchtet eine Abbuchung: in den
 * Gratismonaten steht hier darum weder Zahlung noch Verlängerung, und was das Kit nicht sicher weiß,
 * behauptet es nicht.
 */
function untilLine({ until, kind }, again) {
  if (kind === "free") return t(`  Free until ${until}, ends by itself.`, `  Gratis bis ${until}, endet von selbst.`);
  if (kind === "paid") {
    return t(
      `  Paid until ${until}. With every extension the licence gets a new end; after that date the same call fetches it: ${again}`,
      `  Bezahlt bis ${until}. Mit jeder Verlängerung bekommt die Lizenz ein neues Ende; nach diesem Tag holt es derselbe Aufruf: ${again}`
    );
  }
  return t(`  Valid until ${until}. To look again after that day: ${again}`, `  Gültig bis ${until}. Nach diesem Tag neu nachsehen: ${again}`);
}

/**
 * Die Zeilen zum Stand der Lizenz, aus dem, was das Gerät meldet. Die Grenzen
 * kommen vom Gerät und nicht aus dem Kit: das Kit kennt die Stufen, der Wert
 * gehört dem Produkt.
 */
export function unlockLines(result, { place, again }) {
  if (!result.ok) {
    return [t(`- Licence: not unlocked. ${result.message}`, `- Lizenz: nicht freigeschaltet. ${result.message}`)];
  }
  const usage = result.usage
    ? t(
        `Accounts ${limitText(result.usage.accounts)}, apps ${limitText(result.usage.apps)}.`,
        `Konten ${limitText(result.usage.accounts)}, Apps ${limitText(result.usage.apps)}.`
      )
    : t("The limits stayed unread.", "Die Grenzen blieben ungelesen.");
  if (result.outcome !== "community") {
    return [
      t(
        `- Licence: ${place} is unlocked, level ${result.outcome}${result.customer ? `, for ${result.customer}` : ""}. ${usage}`,
        `- Lizenz: ${place} ist freigeschaltet, Stufe ${result.outcome}${result.customer ? `, für ${result.customer}` : ""}. ${usage}`
      ),
      ...(result.until ? [untilLine(result, again)] : []),
    ];
  }
  const accounts = result.usage?.accounts?.grenze;
  const apps = result.usage?.apps?.grenze;
  const what =
    accounts !== undefined && apps !== undefined
      ? t(
          `Community means: this device carries up to ${accounts} accounts and ${apps} apps, without a licence and without an end date.`,
          `Community heißt: dieses Gerät trägt bis zu ${accounts} Konten und ${apps} Apps, ohne Lizenz und ohne Ablauf.`
        )
      : t(
          "Community means: this device runs without a licence, with a limit on accounts and apps that it did not report this time.",
          "Community heißt: dieses Gerät läuft ohne Lizenz, mit einer Grenze bei Konten und Apps, die es diesmal nicht gemeldet hat."
        );
  const why =
    result.reason === "not_paid"
      ? t(
          "The portal has no payment for this installation code: it is a free one, or the direct debit is still under way.",
          "Zu diesem Installationscode liegt dem Portal keine Zahlung vor: er ist ein kostenloser, oder die Lastschrift ist noch unterwegs."
        )
      : t("No installation code was handed in, so the device stays on community.", "Es wurde kein Installationscode übergeben, also bleibt das Gerät auf community.");
  return [
    t(`- Licence: ${place} runs on community. ${why} ${usage}`, `- Lizenz: ${place} läuft auf community. ${why} ${usage}`),
    `  ${what}`,
    ...(result.reason === "not_paid"
      ? [t(`  Just paid: once the money has arrived, the same code again: ${again}`, `  Gerade bezahlt: sobald das Geld da ist, derselbe Code noch einmal: ${again}`)]
      : []),
    t(
      `  A subscription lifts the limits. The question for the interview tool: node .ara/tools/device.mjs --licence --buy. ${handInLine(`${again} --pipe`)}`,
      `  Ein Abo hebt die Grenzen auf. Die Frage für das Interview-Werkzeug: node .ara/tools/device.mjs --licence --buy. ${handInLine(`${again} --pipe`)}`
    ),
  ];
}
