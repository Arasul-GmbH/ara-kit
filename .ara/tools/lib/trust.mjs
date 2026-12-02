/**
 * Hat der Mensch diesen Ordner für Claude Code und für Codex bestätigt?
 *
 * Beide Agenten laden Teile eines Ordners erst, wenn der Mensch ihn einmal interaktiv
 * bestätigt hat. Bei Claude Code ignoriert ein nicht bestätigter Ordner die erlaubten
 * Befehle in `.claude/settings.json` (`permissions.allow`), und `claude -p` zeigt dafür
 * keinen Dialog, es meldet nur eine Warnung auf der Fehlerausgabe. Bei Codex lädt ein
 * nicht bestätigter Ordner weder `.codex/config.toml` noch Hooks noch Regeln.
 * Quellen, am 29.11.2026 gelesen: code.claude.com/docs/en/permissions
 * ("Project allow rules and workspace trust") und developers.openai.com/codex/config-advanced.
 *
 * Dieses Modul LIEST nur. Es schreibt weder `~/.claude.json` noch `~/.codex/config.toml`:
 * das sind Dateien des Menschen und der Agenten, und der eine Handgriff (einmal den Agenten
 * interaktiv im Ordner starten und bestätigen) ist der dokumentierte Weg.
 *
 * Die Stelle der Bestätigung ist ein Wert des Agenten und kein Wert des Produkts. Findet
 * dieses Modul die Datei nicht oder ihre Form nicht, sagt es "unknown" und rät nicht.
 */

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";

// Unter Windows löst nur der native Aufruf Kurznamen wie RUNNER~1 auf, wie git sie lang schreibt,
// und Groß- und Kleinschreibung zählen dort nicht.
const WINDOWS = process.platform === "win32";

function real(pfad) {
  try {
    return realpathSync.native(pfad);
  } catch {
    return resolve(pfad);
  }
}

const gleich = (a, b) => (WINDOWS ? a.toLowerCase() === b.toLowerCase() : a === b);

function git(ordner, args) {
  try {
    return execFileSync("git", ["-C", ordner, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

/**
 * Der Schlüssel, unter dem Claude Code die Bestätigung ablegt: die Wurzel des Git-Repositorys,
 * in einem Worktree die des Hauptordners; ohne Repository der Ordner selbst.
 */
export function claudeKey(ordner) {
  const gemeinsam = git(ordner, ["rev-parse", "--path-format=absolute", "--git-common-dir"]);
  if (gemeinsam && /[\\/]\.git$/.test(gemeinsam)) return real(dirname(gemeinsam));
  const spitze = git(ordner, ["rev-parse", "--show-toplevel"]);
  return real(spitze || ordner);
}

/** Wo Claude Code seine Zustandsdatei hat: `$CLAUDE_CONFIG_DIR/.claude.json`, sonst `~/.claude.json`. */
export function claudeStateFile(env = process.env) {
  return env.CLAUDE_CONFIG_DIR ? join(env.CLAUDE_CONFIG_DIR, ".claude.json") : join(homedir(), ".claude.json");
}

/** @returns {{state: "trusted"|"untrusted"|"unknown", key: string, file: string}} */
export function claudeTrust(ordner, env = process.env) {
  const key = claudeKey(ordner);
  const file = claudeStateFile(env);
  if (!existsSync(file)) return { state: "untrusted", key, file };
  let inhalt;
  try {
    inhalt = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return { state: "unknown", key, file };
  }
  const projekte = inhalt && typeof inhalt === "object" ? inhalt.projects : null;
  if (!projekte || typeof projekte !== "object") return { state: "untrusted", key, file };
  const eintrag = Object.entries(projekte).find(([pfad]) => gleich(real(pfad), key));
  return { state: eintrag?.[1]?.hasTrustDialogAccepted === true ? "trusted" : "untrusted", key, file };
}

/** Codex legt `[projects."<pfad>"] trust_level = "trusted"` in `~/.codex/config.toml` ab. */
export function codexTrust(ordner, env = process.env) {
  const file = join(env.CODEX_HOME || join(homedir(), ".codex"), "config.toml");
  const spitze = git(ordner, ["rev-parse", "--show-toplevel"]) || ordner;
  const key = real(spitze);
  if (!existsSync(file)) return { state: "untrusted", key, file };
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    return { state: "unknown", key, file };
  }
  const gesetzt = new Set();
  let aktuell = null;
  for (const zeile of text.split(/\r?\n/)) {
    const kopf = zeile.match(/^\s*\[projects\.(?:"((?:[^"\\]|\\.)*)"|'([^']*)')\]\s*$/);
    if (kopf) {
      aktuell = real((kopf[1] ?? kopf[2]).replace(/\\(.)/g, "$1"));
      continue;
    }
    if (/^\s*\[/.test(zeile)) aktuell = null;
    else if (aktuell && /^\s*trust_level\s*=\s*"trusted"/.test(zeile)) gesetzt.add(aktuell);
  }
  // Codex bestätigt einen Ordner und seine Wurzel: der Ordner selbst und die Git-Wurzel zählen.
  const treffer = [...gesetzt].some((pfad) => gleich(pfad, key) || gleich(pfad, real(ordner)));
  return { state: treffer ? "trusted" : "untrusted", key, file };
}

/** Der eine Handgriff, in einfachen Worten. Gleicher Text im Werkzeug, im Selbsttest und im Hook. */
export function handgriff(agent, key, t) {
  if (agent === "claude")
    return t(
      `Claude Code has not been told that this folder is yours, so it ignores the commands this kit allows (a script run with \`claude -p\` then stops without a clear error). One handgrip: open a terminal in the kit folder (${key}), start \`claude\` once without further words and answer the question "Do you trust this folder?" with yes. After that it runs here, also with \`claude -p\`.`,
      `Claude Code weiß noch nicht, dass dieser Ordner Ihnen gehört, und überhört darum die Befehle, die das Kit erlaubt (ein Lauf mit \`claude -p\` bleibt dann ohne klare Fehlermeldung stehen). Ein Handgriff: Terminal im Kit-Ordner öffnen (${key}), einmal \`claude\` ohne weitere Worte starten und die Frage "Vertrauen Sie diesem Ordner?" mit Ja beantworten. Danach läuft es hier, auch mit \`claude -p\`.`
    );
  return t(
    `Codex has not been told that this folder is yours, so it loads neither the network setting nor the guard (\`ssh\` and \`npm\` then fail, and nothing stops a dangerous command). One handgrip: open a terminal in the kit folder (${key}), start \`codex\` once and answer "Do you trust this folder?" with yes, then confirm the hooks ("Trust all and continue").`,
    `Codex weiß noch nicht, dass dieser Ordner Ihnen gehört, und lädt darum weder die Netzfreigabe noch den Riegel (\`ssh\` und \`npm\` scheitern dann, und nichts hält einen gefährlichen Befehl auf). Ein Handgriff: Terminal im Kit-Ordner öffnen (${key}), einmal \`codex\` starten, die Frage "Diesem Ordner vertrauen?" mit Ja beantworten und danach die Hooks bestätigen („Trust all“).`
  );
}
