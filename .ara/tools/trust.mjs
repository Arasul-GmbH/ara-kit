#!/usr/bin/env node
/**
 * Has the human confirmed this folder for Claude Code and for Codex?
 *
 * Both agents load parts of a folder only after the human has confirmed it once, interactively.
 * Without it Claude Code ignores the commands the kit allows and a `claude -p` run stops
 * without a clear error. This tool reads where the agents keep that confirmation and names the one
 * handgrip that is missing. It changes nothing and writes no file of the agents.
 *
 *   node .ara/tools/trust.mjs            readable, one block per agent
 *   node .ara/tools/trust.mjs --json     the same as data
 *   node .ara/tools/trust.mjs --hook     for the start hook of Claude Code: silent when the folder
 *                                        is confirmed, otherwise the handgrip as context
 *
 * Exit code 0 in every case: the tool informs and does not stop. Procedure and the reason:
 * `.ara/knowledge/trust.md`.
 *
 * === deutsch ===
 *
 * Hat der Mensch diesen Ordner für Claude Code und für Codex bestätigt?
 *
 * Beide Agenten laden Teile eines Ordners erst, wenn der Mensch ihn einmal interaktiv bestätigt hat.
 * Ohne das überhört Claude Code die Befehle, die das Kit erlaubt, und ein Lauf mit `claude -p` bleibt
 * ohne klare Fehlermeldung stehen. Dieses Werkzeug liest, wo die Agenten die Bestätigung ablegen,
 * und nennt den einen Handgriff, der fehlt. Es ändert nichts und schreibt keine Datei der Agenten.
 *
 *   node .ara/tools/trust.mjs            lesbar, ein Block je Agent
 *   node .ara/tools/trust.mjs --json     dasselbe als Daten
 *   node .ara/tools/trust.mjs --hook     für den Startschritt von Claude Code: still, wenn der Ordner
 *                                        bestätigt ist, sonst der Handgriff als Zusatz
 *
 * Rückgabecode in jedem Fall 0: das Werkzeug meldet und hält nicht an. Vorgehen und Grund:
 * `.ara/knowledge/trust.md`.
 */

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { cloudLines, inCloud } from "./lib/cloud.mjs";
import { t } from "./lib/i18n.mjs";
import { helpOnly } from "./lib/kit.mjs";
import { claudeTrust, codexTrust, handgriff } from "./lib/trust.mjs";

helpOnly(import.meta.url);

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const claude = claudeTrust(ROOT);
const codex = codexTrust(ROOT);

if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ claude, codex }, null, 2));
  process.exit(0);
}

if (process.argv.includes("--hook")) {
  // In einer Cloud-Sitzung gibt es die Vertrauensfrage nicht. Dort sagt der Startschritt, was
  // hier geht und was nicht, bevor jemand ein Gerät sucht oder seine Arbeit verliert.
  if (inCloud()) {
    const text = `${t("Note for the agent", "Hinweis an den Agenten")}: ${cloudLines().join(" ")}`;
    console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text } }));
    process.exit(0);
  }
  // Der Startschritt von Claude Code läuft auch in einem nicht bestätigten Ordner (Hooks in
  // den Einstellungen zählen dort). Ist alles gut, schweigt er.
  if (claude.state !== "untrusted") process.exit(0);
  const text = t(
    `Note for the agent: this folder is not confirmed in Claude Code, so the commands the kit allows are ignored. Tell the human at once, before any kit command: ${handgrip("claude")}`,
    `Hinweis an den Agenten: dieser Ordner ist in Claude Code nicht bestätigt, darum werden die Befehle ignoriert, die das Kit erlaubt. Sag es dem Menschen sofort, vor jedem Kit-Befehl: ${handgrip("claude")}`
  );
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text } }));
  process.exit(0);
}

function handgrip(agent) {
  return handgriff(agent, (agent === "claude" ? claude : codex).key, t);
}

const wort = (stand) =>
  stand === "trusted"
    ? t("confirmed", "bestätigt")
    : stand === "untrusted"
      ? t("NOT confirmed", "NICHT bestätigt")
      : t("cannot be read", "nicht lesbar");

const zeilen = [t("# Folder confirmed for the agents?", "# Ordner für die Agenten bestätigt?"), ""];
for (const [name, befund] of [["Claude Code", claude], ["Codex", codex]]) {
  zeilen.push(`- ${name}: ${wort(befund.state)}`);
  if (befund.state === "untrusted") zeilen.push(`  ${handgrip(name === "Claude Code" ? "claude" : "codex")}`);
  if (befund.state === "unknown")
    zeilen.push(
      "  " +
        t(
          `The file ${befund.file} has a form this kit does not know, so it says nothing about it. Start the agent once in the folder: it asks by itself if it needs to.`,
          `Die Datei ${befund.file} hat eine Form, die das Kit nicht kennt, darum sagt es dazu nichts. Den Agenten einmal im Ordner starten: er fragt von selbst, wenn es nötig ist.`
        )
    );
}
if (claude.state === "trusted" && codex.state === "trusted") zeilen.push("", t("Both are in order.", "Beides ist in Ordnung."));
console.log(zeilen.join("\n"));
