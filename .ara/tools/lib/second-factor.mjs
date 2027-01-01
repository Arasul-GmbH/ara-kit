/**
 * Der Code des zweiten Faktors bei der Anmeldung am Gerät.
 *
 * Ein Konto mit zweitem Faktor weist die Anmeldung nach dem richtigen Passwort mit 401 ab und
 * verlangt einen Code: sechs Ziffern aus der Authenticator-App oder einen Wiederherstellungscode.
 * Das Kit meldet sich darum immer zuerst ohne Code an. Ein Konto ohne zweiten Faktor und ein
 * älteres Gerät sehen so genau den Aufruf, den sie kennen.
 *
 * Der Code kommt vom Menschen am Terminal, verdeckt, oder mit `--code-stdin` aus der ersten Zeile
 * der Eingabe. Nie aus einem Argument, das stünde in der Prozessliste, und nie in eine Ausgabe.
 * Ein Agent hat kein Terminal: er bekommt die Zeile, die der Mensch selbst ausführt.
 *
 * Jeder Code gilt einmal. Derselbe geht darum nie ein zweites Mal an das Gerät.
 *
 * Feld und Kennungen: API-Referenz und API_ERRORS des Geräts, ab Arasul 0.14.0.
 * Die Brücke der Wurzel (`templates/root/arasul.mjs`) läuft ohne das Kit und trägt dasselbe Verhalten
 * in eigener Fassung. Der Selbsttest hält beide gegen dasselbe nachgestellte Gerät.
 */

import { writeSync } from "node:fs";
import { basename } from "node:path";
import { isatty } from "node:tty";
import { t } from "./i18n.mjs";

export const CODE_FIELD = "einmalcode";

/** Rückgabecode von `device.mjs`, wenn nur noch der Code fehlt. Die Aufrufer raten dann nicht zu anderen Schaltern. */
export const EXIT_CODE_NEEDED = 3;

/** Das Gerät sperrt nach fünf Fehlversuchen die Herkunft. Das Kit hört vorher auf. */
const TRIES = 3;
/** Länger wartet niemand vor einer Frage; ein Lauf ohne Mensch soll nicht ewig stehen. */
const WAIT_MS = Number(process.env.ARA_CODE_WAIT_MS) || 5 * 60_000;
/** So viele Zeichen nimmt das Gerät höchstens an. */
const LONGEST = 64;

const STATES = {
  ZWEITER_FAKTOR_NOETIG: "needed",
  ZWEITER_FAKTOR_FALSCH: "wrong",
  ZWEITER_FAKTOR_GEBREMST: "braked",
};

/** Was das Gerät zum Code sagt: `needed`, `wrong`, `braked`, oder `null`, wenn es um anderes geht. */
export function factorState(answer) {
  return (answer?.status === 401 && STATES[answer.error?.code]) || null;
}

/** Derselbe Code mit anderen Trennern bleibt derselbe, so liest ihn auch das Gerät. */
const plain = (code) => String(code).replace(/[\s-]/g, "").toLowerCase();
const fromApp = (code) => /^\d{6}$/.test(plain(code));

/** Ein Argument so, dass die Zeile abgeschrieben wieder dasselbe tut. */
const quoted = (part) => (/^[\w@%+=:,./-]+$/.test(part) ? part : `'${part.replace(/'/g, "'\\''")}'`);

/** Der Aufruf, mit dem dieses Werkzeug läuft, als Zeile zum Abschreiben. `--code-stdin` bleibt weg: am Terminal fragt es. */
export function ownCall(argv = process.argv) {
  const parts = argv.slice(2).filter((part) => part !== "--code-stdin");
  return ["node", `.ara/tools/${basename(argv[1] || "device.mjs")}`, ...parts].map(quoted).join(" ");
}

/** Kann hier ein Mensch tippen? Ein Kind-Prozess fragt nur, wenn der Aufrufer ihm den Kanal dafür gab. */
function askChannel() {
  if (!isatty(0)) return null;
  if (process.env.ARA_TOKEN_CHANNEL === "3") return process.env.ARA_ASK_CHANNEL === "4" ? 4 : null;
  return isatty(2) ? 2 : null;
}

/** Eine verdeckte Zeile vom Terminal. `null`, wenn niemand antwortet. */
function hiddenLine(channel, question) {
  return new Promise((done) => {
    const input = process.stdin;
    let typed = "";
    const end = (value) => {
      clearTimeout(timer);
      input.off("data", onData);
      input.setRawMode(false);
      input.pause();
      writeSync(channel, "\n");
      done(value);
    };
    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === "\r" || char === "\n" || char === "\u0004") return end(typed.trim() || null);
        if (char === "\u0003") {
          end(null);
          process.exit(130);
        }
        if (char === "\u007f" || char === "\b") typed = typed.slice(0, -1);
        else typed += char;
      }
    };
    const timer = setTimeout(() => end(null), WAIT_MS);
    writeSync(channel, question);
    input.setRawMode(true);
    input.setEncoding("utf8");
    input.on("data", onData);
    input.resume();
  });
}

/** Die erste Zeile der Eingabe, mehr wird nicht gelesen. */
async function inputLine() {
  let read = "";
  try {
    for await (const chunk of process.stdin) {
      read += chunk;
      if (/\n/.test(read)) break;
    }
  } catch {
    // Keine lesbare Eingabe ist keine Eingabe.
  }
  return read.split(/\r?\n/)[0].trim() || null;
}

const NEVER_IN_CHAT = () =>
  t("The code never goes into the chat and never into the command.", "Der Code kommt nie in den Chat und nie in den Befehl.");

const SENTENCES = {
  needed: (place) =>
    t(
      `The password is right. ${place} also wants the code of the second factor.`,
      `Das Passwort stimmt. ${place} verlangt zusätzlich den Code des zweiten Faktors.`
    ),
  wrong: (place) =>
    t(
      `${place} does not accept this code: it is wrong or was used already. Every code works once, the app shows the next one within half a minute.`,
      `${place} nimmt diesen Code nicht an: er stimmt nicht oder wurde schon benutzt. Jeder Code gilt einmal, die App zeigt binnen einer halben Minute den nächsten.`
    ),
  braked: (place) =>
    t(
      `There were too many wrong codes for this account, so ${place} takes none from the app for up to an hour. A recovery code still works, or wait an hour.`,
      `Für dieses Konto gab es zu viele falsche Codes, darum nimmt ${place} bis zu eine Stunde lang keinen aus der App. Ein Wiederherstellungscode geht trotzdem, sonst warte eine Stunde.`
    ),
};

/**
 * Nach der ersten Antwort: verlangt das Gerät einen Code, fragt das Kit danach und meldet sich
 * damit noch einmal an.
 *
 * `send(code)` schickt die Anmeldung mit Code. Zurück kommt `{ answer }` mit der Antwort, die
 * danach gilt, oder `{ stop }` mit dem Satz für den Menschen.
 */
export async function withCode({ answer, send, place, user, codeStdin = false, call = process.env.ARA_CALL || ownCall() }) {
  let state = factorState(answer);
  if (!state) return { answer };

  const channel = codeStdin ? null : askChannel();
  const again = [
    t(
      `Run this line yourself in your terminal, in the folder of the kit; it asks for the code there: ${call}`,
      `Führ diese Zeile selbst in deinem Terminal aus, im Ordner des Kits; dort fragt sie nach dem Code: ${call}`
    ),
    NEVER_IN_CHAT(),
  ];
  if (!codeStdin && channel === null) return { stop: [SENTENCES[state](place), ...again].join("\n") };

  const sent = new Set();
  let said = SENTENCES[state](place);
  for (let n = 0; n < (codeStdin ? 1 : TRIES); n++) {
    const code = codeStdin
      ? await inputLine()
      : await hiddenLine(
          channel,
          `${said}\n` +
            (state === "braked"
              ? t(`Recovery code for ${user}: `, `Wiederherstellungscode für ${user}: `)
              : t(`Code from the app, or a recovery code, for ${user}: `, `Code aus der App oder ein Wiederherstellungscode für ${user}: `))
        );
    if (!code) {
      return {
        stop: codeStdin
          ? [SENTENCES[state](place), t("The first line of the input holds no code.", "In der ersten Zeile der Eingabe steht kein Code."), NEVER_IN_CHAT()].join("\n")
          : t("No code came, so there is no login.", "Es kam kein Code, also keine Anmeldung."),
      };
    }
    if (sent.has(plain(code))) {
      said = t("This code was just sent, and every code works once. Wait for the next one.", "Dieser Code ging gerade schon hin, und jeder gilt einmal. Warte auf den nächsten.");
      continue;
    }
    if (code.length > LONGEST || (state === "braked" && fromApp(code))) {
      said = state === "braked" ? SENTENCES.braked(place) : t("That is too long for a code.", "Das ist zu lang für einen Code.");
      continue;
    }
    sent.add(plain(code));
    answer = await send(code);
    state = factorState(answer);
    if (!state) return { answer };
    said = SENTENCES[state](place);
  }
  return { stop: codeStdin ? [said, NEVER_IN_CHAT()].join("\n") : said };
}
