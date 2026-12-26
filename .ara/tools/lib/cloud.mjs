/**
 * Läuft das Kit in einer Cloud-Sitzung von Claude Code (Browser oder Handy)?
 *
 * Claude Code setzt dort `CLAUDE_CODE_REMOTE=true`, auf dem eigenen Rechner nie
 * (code.claude.com/docs, "Configure cloud environments", gelesen am 26.12.2026). Drei Dinge
 * sind dort anders, und das Kit sagt sie, statt in einen Fehler zu laufen:
 *
 *   - Kein Gerät im Firmennetz ist erreichbar, und in der Vorgabe auch arasul.de nicht.
 *   - `business/` und `apps/` liegen nur auf dem Rechner der Sitzung. Der wird nach einer Pause
 *     irgendwann abgeräumt, und Dateien, die nur dort lagen, kommen nicht wieder.
 *   - Den Ordner bestätigt dort niemand, die Vertrauensfrage gibt es nicht.
 */

import { t } from "./i18n.mjs";

export function inCloud(env = process.env) {
  return env.CLAUDE_CODE_REMOTE === "true";
}

/** Der Aufruf, der Profil und Pläne zum Mitnehmen ausgibt. */
export const PACK_CALL = "node .ara/tools/init.mjs --pack";

/** Was hier geht und was nicht, in einfachen Worten. */
export function cloudLines() {
  return t(
    [
      "This is a cloud session of Claude Code: the kit runs on a computer of Anthropic, not on yours.",
      "Works here: getting to know the kit, describing a process, planning and building an app.",
      "Does not work here: reaching a device in the company network, so no /device and no installation. For that the kit runs on your own computer.",
      `Your profile and your plans lie only in this session and are gone when it gets cleared away. Take them along: ${PACK_CALL}`,
    ],
    [
      "Das ist eine Cloud-Sitzung von Claude Code: das Kit läuft auf einem Rechner von Anthropic, nicht auf deinem.",
      "Hier geht: das Kit kennenlernen, einen Ablauf beschreiben, eine App planen und bauen.",
      "Hier geht nicht: ein Gerät im Firmennetz erreichen, also kein /device und keine Installation. Dafür läuft das Kit auf deinem eigenen Rechner.",
      `Dein Profil und deine Pläne liegen nur in dieser Sitzung und sind weg, wenn sie abgeräumt wird. Mitnehmen: ${PACK_CALL}`,
    ]
  );
}

/**
 * Für jedes Werkzeug, das ein Gerät erreichen will: in der Cloud hört es hier auf, bevor es in
 * eine Zeitüberschreitung läuft. Rückgabecode 0, denn kaputt ist nichts.
 */
export function stopInCloud({ json = false } = {}) {
  if (!inCloud()) return;
  console.log(json ? JSON.stringify({ cloud: true, reachable: false, message: cloudLines().join(" ") }, null, 2) : cloudLines().join("\n"));
  process.exit(0);
}
