#!/usr/bin/env node
/**
 * Technical feedback to Arasul: agree, look, switch off, and own words.
 *
 * Whoever starts the three free months agrees at the checkout that the kit may send technical data.
 * The kit still sends nothing until the exact list of fields has been shown here and somebody said
 * yes. After that every tool reports its step by itself, in the background: step, version, kind of
 * device, and for an error one word from a fixed list. Never names, addresses, paths or contents.
 *
 *   node .ara/tools/telemetry.mjs                       whether something is sent, and since when
 *   node .ara/tools/telemetry.mjs --fields              the exact list of fields, asks nothing
 *   node .ara/tools/telemetry.mjs --ask                 the list and the question, when the stored code is from the free months
 *   node .ara/tools/telemetry.mjs --yes                 the human said yes, only after the list was shown
 *   node .ara/tools/telemetry.mjs --no                  the human said no
 *   node .ara/tools/telemetry.mjs --sent                everything that was ever sent, word for word; --json
 *   node .ara/tools/telemetry.mjs --off                 switches it off here, at once
 *   node .ara/tools/telemetry.mjs --off --final         withdraws the consent at Arasul too, for good; --delete has everything sent deleted there
 *   node .ara/tools/telemetry.mjs --text <file>         shows own words exactly as they would go out, sends nothing
 *   node .ara/tools/telemetry.mjs --text <file> --send  sends exactly the text shown before, after the human's yes
 *
 * Sent is from this computer, never from the company's device and never from a cloud session. Without
 * internet a report is dropped, no work waits for it. What was sent stands in `business/.telemetry/`.
 * Procedure: `.ara/knowledge/telemetry.md`.
 *
 * === deutsch ===
 *
 * Technische Rückmeldung an Arasul: zustimmen, nachsehen, abschalten, und eigene Worte.
 *
 * Wer die drei Gratismonate startet, stimmt an der Kasse zu, dass das Kit technische Daten senden
 * darf. Das Kit sendet trotzdem nichts, bis hier die genaue Feldliste gezeigt wurde und jemand Ja
 * gesagt hat. Danach meldet jedes Werkzeug seinen Schritt von selbst, im Hintergrund: Schritt,
 * Fassung, Geräteart, und bei einem Fehler ein Wort aus einer festen Liste. Nie Namen, Adressen,
 * Pfade oder Inhalte.
 *
 *   node .ara/tools/telemetry.mjs                       ob etwas gesendet wird, und seit wann
 *   node .ara/tools/telemetry.mjs --fields              die genaue Feldliste, fragt nichts
 *   node .ara/tools/telemetry.mjs --ask                 Liste und Frage, wenn der hinterlegte Code aus den Gratismonaten ist
 *   node .ara/tools/telemetry.mjs --yes                 der Mensch hat Ja gesagt, erst nachdem die Liste gezeigt ist
 *   node .ara/tools/telemetry.mjs --no                  der Mensch hat Nein gesagt
 *   node .ara/tools/telemetry.mjs --sent                alles, was je gesendet wurde, Wort für Wort; --json
 *   node .ara/tools/telemetry.mjs --off                 schaltet es hier ab, sofort
 *   node .ara/tools/telemetry.mjs --off --final         widerruft die Zustimmung auch bei Arasul, endgültig; --delete lässt dort alles Gesendete löschen
 *   node .ara/tools/telemetry.mjs --text <datei>        zeigt eigene Worte genau so, wie sie hinausgingen, sendet nichts
 *   node .ara/tools/telemetry.mjs --text <datei> --send sendet genau den vorher gezeigten Text, nach dem Ja des Menschen
 *
 * Gesendet wird von diesem Rechner, nie vom Gerät der Firma und nie aus einer Cloud-Sitzung. Ohne
 * Internet fällt eine Meldung weg, keine Arbeit wartet darauf. Was gesendet wurde, steht unter
 * `business/.telemetry/`. Verfahren: `.ara/knowledge/telemetry.de.md`.
 */

import { existsSync, readFileSync } from "node:fs";
import { inCloud } from "./lib/cloud.mjs";
import { t } from "./lib/i18n.mjs";
import { fail, helpOnly, now, parseArgs } from "./lib/kit.mjs";
import { CONTACT_MAIL } from "./lib/server.mjs";
import {
  CALL,
  FIELDS_VERSION,
  ROUTES,
  askLines,
  changeState,
  codeMark,
  done,
  fieldLines,
  finalLine,
  freeLines,
  maySend,
  noteCode,
  onCompanyDevice,
  post,
  questionOpen,
  revokeNow,
  sendReports,
  sentEntries,
  step,
  storedCode,
  telemetryState,
} from "./lib/telemetry.mjs";

helpOnly(import.meta.url);
const arg = parseArgs();
const TEXT_MAX = 4000;

// Der abgelöste Prozess, den ein Werkzeug bei seinem Ende startet. Kein Aufruf für Menschen.
if (arg["send-now"] !== undefined) {
  try {
    await sendReports(JSON.parse(String(arg["send-now"])));
  } catch {
    // Eine Meldung, die nicht geht, ist weg. Hier sieht ohnehin niemand zu.
  }
  process.exit(0);
}

const code = storedCode();
const say = (lines) => console.log(lines.join("\n"));

if (arg.fields) {
  say([...fieldLines(), "", finalLine()]);
  process.exit(0);
}

if (arg.sent) {
  const entries = sentEntries();
  if (arg.json) console.log(JSON.stringify(entries, null, 2));
  else if (!entries.length) say([t("Nothing has ever been sent.", "Es wurde nie etwas gesendet.")]);
  else {
    const answer = (entry) =>
      entry.answer === "ok"
        ? t("received", "angekommen")
        : !entry.answer || entry.answer === "keine_antwort"
          ? t("no answer, it may have arrived all the same", "keine Antwort, angekommen sein kann es trotzdem")
          : t(`refused (${entry.answer})`, `abgewiesen (${entry.answer})`);
    say([
      t(`# Everything sent: ${entries.length}`, `# Alles Gesendete: ${entries.length}`),
      "",
      ...entries.flatMap((entry) => [`${entry.at}  ${entry.route}  ${answer(entry)}`, `  ${JSON.stringify(entry.body)}${entry.with_code ? t("  and the installation code, which is not shown here", "  und der Installationscode, der hier nicht gezeigt wird") : ""}`]),
    ]);
  }
  process.exit(0);
}

if (arg.off) {
  const state = telemetryState();
  // Zuerst abschalten, dann reden: was immer danach geschieht, von hier geht nichts mehr hinaus.
  if (!state.off || state.off.by !== "human") changeState({ off: { at: now(), by: "human" } });
  if (!arg.final || !state.warned) {
    changeState({ warned: now() });
    say([
      t("Switched off: from now on the kit sends nothing.", "Abgeschaltet: ab jetzt sendet das Kit nichts mehr."),
      "",
      t("That holds here on this computer. The consent at Arasul can be withdrawn too, and everything sent so far deleted there.", "Das gilt hier an diesem Rechner. Auch die Zustimmung bei Arasul lässt sich widerrufen, und das bisher Gesendete dort löschen."),
      finalLine(),
      t(`Ask through the interview tool whether it should stay at switching off. Withdraw: ${CALL} --off --final. Withdraw and delete: ${CALL} --off --final --delete. Switching it on again works only without withdrawal: ${CALL} --yes`, `Frag über das Interview-Werkzeug, ob es beim Abschalten bleiben soll. Widerrufen: ${CALL} --off --final. Widerrufen und löschen: ${CALL} --off --final --delete. Wieder einschalten geht nur ohne Widerruf: ${CALL} --yes`),
      ...(arg.final ? [t("Nothing has been withdrawn yet: this had to be said first.", "Widerrufen ist noch nichts: das musste zuerst gesagt sein.")] : []),
    ]);
    process.exit(arg.final ? 1 : 0);
  }
  // Bei einem zweiten Mal zählt der schon widerrufene Code, etwa um das Löschen nachzuholen.
  if (!code && !state.revoked?.pending) fail(t(`Switched off here. There is nothing to withdraw at Arasul from here: no installation code is stored. A mail to ${CONTACT_MAIL} withdraws it too.`, `Hier abgeschaltet. Bei Arasul gibt es von hier nichts zu widerrufen: es ist kein Installationscode hinterlegt. Eine Mail an ${CONTACT_MAIL} widerruft auch.`));
  const open = Boolean(state.revoked?.pending);
  changeState({
    revoked: { at: now(), code: open ? state.revoked.code : codeMark(code), delete: Boolean(arg.delete || (open && state.revoked.delete)), pending: true },
  });
  const answer = await revokeNow(open ? null : code);
  if (answer.ok) {
    say([
      t("Withdrawn at Arasul, for good. Nothing sent with this code is taken there any more.", "Bei Arasul widerrufen, endgültig. Mit diesem Code nimmt Arasul keine Rückmeldung mehr an."),
      arg.delete || telemetryState().revoked.delete
        ? t(`Deleted there: ${answer.data?.geloescht ?? 0} entries.`, `Dort gelöscht: ${answer.data?.geloescht ?? 0} Einträge.`)
        : t(`What was sent stays there for twelve months at most. Have it deleted: ${CALL} --off --final --delete`, `Was gesendet wurde, bleibt dort höchstens zwölf Monate. Löschen lassen: ${CALL} --off --final --delete`),
      t("The free months, the download and the licence stay as they are.", "Gratismonate, Download und Lizenz bleiben, wie sie sind."),
    ]);
    process.exit(0);
  }
  if (answer.pending) {
    say([
      t("Arasul does not answer right now. The kit sends nothing any more all the same, and makes up for the withdrawal by itself as soon as it can.", "Arasul antwortet gerade nicht. Das Kit sendet trotzdem nichts mehr und holt den Widerruf von selbst nach, sobald es geht."),
      t(`Whether it worked says ${CALL}. A mail to ${CONTACT_MAIL} withdraws it as well.`, `Ob es geklappt hat, sagt ${CALL}. Eine Mail an ${CONTACT_MAIL} widerruft genauso.`),
    ]);
    process.exit(0);
  }
  fail(t(`Switched off here, but Arasul did not take the withdrawal (${answer.error || `status ${answer.status}`}). A mail to ${CONTACT_MAIL} withdraws it.`, `Hier abgeschaltet, aber Arasul hat den Widerruf nicht angenommen (${answer.error || `Status ${answer.status}`}). Eine Mail an ${CONTACT_MAIL} widerruft.`));
}

const NO_CODE = () => t("No installation code is stored, so there is nothing to agree to. It comes in at /device.", "Es ist kein Installationscode hinterlegt, also gibt es nichts, dem jemand zustimmen könnte. Er kommt bei /device hinein.");
const REVOKED = () => t("The consent for this code has been withdrawn, and that is final. Nothing is sent.", "Die Zustimmung zu diesem Code ist widerrufen, und das ist endgültig. Es wird nichts gesendet.");

if (arg.ask || arg.yes || arg.no) {
  if (!code) fail(NO_CODE());
  const state = telemetryState();
  const mark = codeMark(code);
  if (arg.no) {
    changeState({ consent: { answer: "no", at: now(), fields: FIELDS_VERSION, code: mark } });
    say([t("Noted: no. Nothing is sent, and the kit does not ask again.", "Notiert: nein. Es wird nichts gesendet, und das Kit fragt nicht noch einmal.")]);
    process.exit(0);
  }
  if (state.revoked?.code === mark) fail(REVOKED());
  if (inCloud() || onCompanyDevice()) fail(t("From here the kit never sends: this is not the computer of the person who builds. Answer the question there.", "Von hier sendet das Kit nie: das ist nicht der Rechner dessen, der baut. Beantworte die Frage dort."));
  // Ohne Tag: wann der Code entstand, weiß hier niemand, das Ende sagt erst die Lizenz.
  if (arg.ask) noteCode(code, { free: true, since: null });
  const seen = state.asked?.fields === FIELDS_VERSION && state.asked.code === mark;
  if (arg.ask || !seen) {
    say(askLines(code));
    process.exit(arg.ask ? 0 : 1);
  }
  changeState({ consent: { answer: "yes", at: now(), fields: FIELDS_VERSION, code: mark }, off: undefined });
  // Der Schritt, bei dem gefragt wurde, ist die erste Meldung.
  step("code_einloesen");
  done("ok");
  say([
    t("Noted: yes. From now on the kit reports each step by itself, and nothing waits for it.", "Notiert: ja. Ab jetzt meldet das Kit jeden Schritt von selbst, und nichts wartet darauf."),
    t(`Everything sent: ${CALL} --sent. Switch off: ${CALL} --off. Own words, shown first: ${CALL} --text <file>`, `Alles Gesendete: ${CALL} --sent. Abschalten: ${CALL} --off. Eigene Worte, erst gezeigt: ${CALL} --text <datei>`),
  ]);
  process.exit(0);
}

if (arg.text !== undefined) {
  if (typeof arg.text !== "string" || !existsSync(arg.text)) fail(t("The file with the text is missing: --text business/feedback.txt", "Die Datei mit dem Text fehlt: --text business/feedback.txt"));
  const text = readFileSync(arg.text, "utf8").replace(/\r\n/g, "\n").trim();
  if (!text || text.length > TEXT_MAX || text.includes("\0")) fail(t(`The text has ${text.length} characters, 1 to ${TEXT_MAX} are possible.`, `Der Text hat ${text.length} Zeichen, möglich sind 1 bis ${TEXT_MAX}.`));
  if (/ara_[0-9a-f]{32}/i.test(text)) fail(t("An installation code stands in the text. Take it out, then again.", "Im Text steht ein Installationscode. Nimm ihn heraus, dann noch einmal."));
  const state = telemetryState();
  if (!maySend(state, code)) fail(t(`Own words need the same yes as the technical feedback, and there is none. State: ${CALL}. Without it: a mail to ${CONTACT_MAIL}.`, `Eigene Worte brauchen dasselbe Ja wie die technische Rückmeldung, und das gibt es nicht. Stand: ${CALL}. Ohne: eine Mail an ${CONTACT_MAIL}.`));
  if (inCloud() || onCompanyDevice()) fail(t("From here the kit never sends: this is not the computer of the person who builds.", "Von hier sendet das Kit nie: das ist nicht der Rechner dessen, der baut."));
  const call = `${CALL} --text ${arg.text}`;
  if (!arg.send || state.shown_text !== codeMark(text)) {
    changeState({ shown_text: codeMark(text) });
    say([
      t("# Own words to Arasul, not sent yet", "# Eigene Worte an Arasul, noch nicht gesendet"),
      "",
      ...text.split("\n").map((line) => `  ${line}`),
      "",
      ...(arg.send ? [t("This text had not been shown yet, so nothing was sent.", "Dieser Text war noch nicht gezeigt, darum wurde nichts gesendet.")] : []),
      t(`Show it word for word. Point out names of people, companies and customers, addresses and paths: they would go along. Then ask through the interview tool whether exactly this text should go to Arasul. Yes: ${call} --send`, `Zeig ihn Wort für Wort. Weise auf Namen von Menschen, Firmen und Kunden, auf Adressen und Pfade hin: sie gingen mit. Dann frag über das Interview-Werkzeug, ob genau dieser Text an Arasul gehen soll. Ja: ${call} --send`),
    ]);
    process.exit(arg.send ? 1 : 0);
  }
  const answer = await post(ROUTES.text, { code, text, bestaetigt: true }, { timeout: 10_000 });
  if (answer.error === "keine_zustimmung") changeState({ off: { at: now(), by: "server" } });
  if (!answer.ok) {
    fail(
      answer.reachable
        ? t(`Arasul did not take the text (${answer.error || `status ${answer.status}`}). A mail to ${CONTACT_MAIL} works too.`, `Arasul hat den Text nicht angenommen (${answer.error || `Status ${answer.status}`}). Eine Mail an ${CONTACT_MAIL} geht auch.`)
        : t(`No answer from Arasul, nothing depends on it. Later again: ${call} --send`, `Keine Antwort von Arasul, es hängt nichts daran. Später noch einmal: ${call} --send`)
    );
  }
  changeState({ shown_text: undefined });
  say([t("Sent, exactly the text shown.", "Gesendet, genau der gezeigte Text.")]);
  process.exit(0);
}

// --- Der Stand ---------------------------------------------------------------

const state = telemetryState();
const on = maySend(state, code) && !inCloud() && !onCompanyDevice();
const mine = Boolean(code) && state.consent?.code === codeMark(code);
if (arg.json) {
  console.log(JSON.stringify({ sending: on, answer: mine ? state.consent.answer : null, question_open: Boolean(code) && questionOpen(state, code), off: state.off || null, revoked: state.revoked ? { at: state.revoked.at, pending: Boolean(state.revoked.pending) } : null, sent: sentEntries().length }, null, 2));
  process.exit(0);
}
const lines = [t("# Technical feedback to Arasul", "# Technische Rückmeldung an Arasul"), ""];
if (on) lines.push(t(`- On, since ${state.consent.at}.`, `- An, seit ${state.consent.at}.`));
else if (code && state.revoked?.code === codeMark(code)) lines.push(`- ${REVOKED()}`);
else if (state.off?.by === "server") lines.push(t("- Off: Arasul has no consent for this installation code. It is given only at the checkout when starting the free months.", "- Aus: zu diesem Installationscode hat Arasul keine Zustimmung. Gegeben wird sie nur an der Kasse beim Start der Gratismonate."));
else if (state.off) lines.push(t(`- Off, switched off on ${state.off.at}. On again: ${CALL} --yes`, `- Aus, abgeschaltet am ${state.off.at}. Wieder an: ${CALL} --yes`));
else if (mine && state.consent.answer === "no") lines.push(t(`- Off, the answer was no. Changed your mind: ${CALL} --ask`, `- Aus, die Antwort war nein. Doch anders: ${CALL} --ask`));
else if (inCloud() || onCompanyDevice()) lines.push(t("- Off: from this computer the kit never sends.", "- Aus: von diesem Rechner sendet das Kit nie."));
else if (code) lines.push(t(`- Off, nobody has been asked yet. If the stored code is from the three free months: ${CALL} --ask`, `- Aus, gefragt wurde noch niemand. Ist der hinterlegte Code aus den drei Gratismonaten: ${CALL} --ask`));
else lines.push(`- ${NO_CODE()}`);
if (state.revoked?.pending) lines.push(t("- The withdrawal has not reached Arasul yet, the kit keeps trying.", "- Der Widerruf ist bei Arasul noch nicht angekommen, das Kit holt ihn nach."));
lines.push(t(`- Sent so far: ${sentEntries().length}. Everything, word for word: ${CALL} --sent`, `- Bisher gesendet: ${sentEntries().length}. Alles, Wort für Wort: ${CALL} --sent`));
if (on) lines.push(t(`- Switch off: ${CALL} --off`, `- Abschalten: ${CALL} --off`));
lines.push(...freeLines({ always: true }).map((line) => `- ${line}`));
say(lines);
