#!/usr/bin/env node
/**
 * Riegel: letzter Halt vor gefährlichen Befehlen.
 *
 * Läuft als PreToolUse-Hook vor jedem Bash-Aufruf, unter Claude Code aus
 * .claude/settings.json und unter Codex aus .codex/hooks.json. Beide schicken denselben
 * Umschlag mit `tool_input.command`, Codex dazu den Namen des Werkzeugs und manchmal den
 * Befehl als Liste. Der Riegel liest beides und beendet sich mit Code 2, wenn er blockiert.
 * Die Begründung geht an die Standardfehlerausgabe und damit zurück an den Agenten.
 *
 * Er ist eine Textsuche und keine Grenze: wer den Befehl umbaut, kommt vorbei. Er fängt
 * die Handgriffe ab, die ein Agent von sich aus macht, und das auch dann, wenn der Befehl
 * als Text in einem Werkzeugaufruf steht (`remote.mjs --command "rm -rf /"`).
 *
 * Der Riegel ersetzt keine Bestätigung. Er fängt nur die Handgriffe ab, die niemand
 * bestätigen sollte, weil es keinen Rückweg gibt.
 */

import { homedir, tmpdir } from "node:os";
import { posix } from "node:path";

const glatt = (pfad) => posix.normalize(pfad).replace(/(?<=.)\/+$/, "");
/** Wo Wegwerfbares liegt: die Ordner für Temporäres, auch unter dem langen Namen am Mac. */
const TEMPORAER = ["/tmp", "/private/tmp", "/var/tmp", "/private/var/tmp", tmpdir().replace(/\\/g, "/")].map(glatt).filter((p) => p !== "/");
const unter = (pfad, ordner) => pfad.startsWith(`${ordner}/`) && pfad !== `${ordner}/*`;
const HEIM = /^(?:~|\$\{?HOME\b\}?)/;
const mitTmp = (pfad) => pfad.replace(/^\$\{?TMPDIR\b\}?/, "/tmp/.");

/**
 * Löscht ein rekursives `rm` in diesem Befehl die Wurzel oder etwas im Benutzerverzeichnis? Gelesen werden nur die Ziele des
 * `rm` selbst, bis zum nächsten `;`, `&`, `|` oder Zeilenende. Bis 0.124.0 zählte das letzte Wort des ganzen Befehls: ein
 * Testklon unter `/tmp`, nach dessen Löschen noch `ls .` kam, galt als Löschen im Benutzerverzeichnis.
 *
 *   - Unter einem Ordner für Temporäres (`/tmp/<name>`) darf gelöscht werden; der Ordner selbst nicht, und nicht über `..` hinaus.
 *   - `/`, `~`, `$HOME`, jedes `/Users/<name>` und `/home/<name>` samt allem darunter bleibt stehen, auch in Anführungszeichen
 *     und im Text für ein Gerät (`remote.mjs --command "…"`).
 *   - Was unter dem Arbeitsordner liegt (`./build`, `.ara/mirror`), ist normale Arbeit, auch absolut geschrieben. Der
 *     Arbeitsordner selbst (`.`, `*`) und was darüber liegt (`..`) nicht. Ein `cd` davor wechselt den Arbeitsordner.
 */
function loeschtZuViel(befehl, cwd) {
  let hier = cwd;
  for (const teil of befehl.split(/[;&|\n]+/)) {
    const worte = teil
      .trim()
      .split(/\s+/)
      .map((w) => w.replace(/^["'`(]+|["'`)]+$/g, ""))
      .filter(Boolean);
    const cd = worte.indexOf("cd");
    if (cd >= 0) {
      const wohin = mitTmp(worte[cd + 1] ?? "~");
      hier = /^[/~$]/.test(wohin) ? wohin : posix.join(hier, wohin);
    }
    const rm = worte.findIndex((w) => /(?:^|\/)rm$/.test(w));
    if (rm < 0) continue;
    const danach = worte.slice(rm + 1);
    if (!danach.some((w) => /^-[a-zA-Z]*[rR]|^--recursive$/.test(w))) continue;
    if (danach.some((w) => !w.startsWith("-") && zielZuViel(mitTmp(w.replace(/["']/g, "")), hier))) return true;
  }
  return false;
}

/** Ein Ziel des `rm`, gelesen im Arbeitsordner `hier`. Eine andere Variable als `$HOME` kennt hier niemand: sie zählt nicht. */
function zielZuViel(ziel, hier) {
  if (HEIM.test(ziel)) return true;
  if (ziel.startsWith("$")) return false;
  const absolut = ziel.startsWith("/");
  const allesHier = /^\.{0,2}(?:\/\.{0,2})*\*?$/.test(ziel);
  if (!absolut && /^[~$]/.test(hier)) return allesHier || HEIM.test(hier);
  const voll = glatt(absolut ? ziel : posix.join(hier, ziel));
  if (TEMPORAER.some((t) => unter(voll, t))) return false;
  if (voll === "/" || allesHier || TEMPORAER.some((t) => voll === t || voll === `${t}/*`)) return true;
  const heim = glatt(homedir());
  const arbeit = glatt(hier);
  if (arbeit !== heim && arbeit !== "/" && unter(voll, arbeit)) return false;
  return /^\/(?:Users|home|root)(?:\/|$)/.test(voll) || voll === heim || unter(voll, heim);
}

const REGELN = [
  {
    muster: /\brm\s/,
    zusatz: loeschtZuViel,
    grund: "Rekursives Löschen an der Wurzel oder im Benutzerverzeichnis.",
  },
  {
    muster: /\bmkfs(\.\w+)?\b/,
    grund: "Dateisystem anlegen zerstört den kompletten Datenträger.",
  },
  {
    muster: /\bdd\b[^|]*\bof=\/dev\/(disk0|sda|nvme0n1|vda)\b/,
    grund: "Beschreiben des Systemdatenträgers. Das ist mit hoher Wahrscheinlichkeit der falsche Datenträger.",
  },
  {
    muster: /diskutil\s+(eraseDisk|partitionDisk|zeroDisk)[^\n]*\bdisk0\b/,
    grund: "Löschen des Systemdatenträgers.",
  },
  {
    muster: /:\(\)\s*\{\s*:\|:&\s*\}\s*;:/,
    grund: "Rekursive Prozessbombe.",
  },
  {
    muster: /\bchmod\s+(-R\s+)?777\s+\/(\s|$)/,
    grund: "Rechte am Wurzelverzeichnis aufreißen.",
  },
  {
    muster: /git\s+push\s+.*--force(?!-with-lease)/,
    grund: "Erzwungenes Überschreiben eines entfernten Zweigs.",
  },
  {
    muster: /\b(node|python3?|ruby|perl|php|deno|bun)\b[^\n]*\s(-e|-c|-p|--eval|--print)\b[^\n]*\.env(?!\.example)\b/,
    grund: "Die .env enthält Zugänge und wird auch nicht über einen Einzeiler gelesen. Nutz die Werkzeuge unter .ara/tools/, die sie verwenden, ohne sie anzuzeigen.",
  },
  {
    muster: /\b(grep|egrep|rg|awk|sed|cut|sort|od|hexdump|base64|diff|cmp|nl|tee|source)\b[^\n;&|]*(^|\s)(\.\/)?\.env(\s|$|\||;)/,
    grund: "Die .env enthält Zugänge und wird nicht in den Kontext gelesen. Nutz die Werkzeuge unter .ara/tools/, die sie verwenden, ohne sie anzuzeigen.",
  },
  {
    // Im selben einfachen Befehl: `git log | head; cp .env.example .env` liest nichts.
    muster: /\b(cat|less|more|head|tail|bat|xxd|strings)\b[^\n;&|]*\.env(\s|$|\|)/,
    grund: "Die .env enthält Zugänge und wird nicht in den Kontext gelesen. Nutz die Werkzeuge unter .ara/tools/, die sie verwenden, ohne sie anzuzeigen.",
  },
  {
    muster: /\b(cat|less|more|head|tail|bat|xxd|strings|cp|scp)\b[^\n]*[~/][.]ssh\/id_/,
    grund: "Private SSH-Schlüssel werden nicht gelesen und nicht kopiert.",
  },
  {
    // Nicht nach einem Punkt: `cp .env.example .env` endet auf `env` und ist kein Aufruf.
    muster: /(?<![.\w/-])(printenv|env)\b\s*(\||$)/,
    grund: "Vollständige Umgebungsausgabe kann Zugänge enthalten.",
  },
  {
    muster: /token=[A-Za-z0-9_\-.]{8,}/i,
    grund: "Ein Zugangstoken steht im Klartext im Befehl und landet damit in der Prozessliste und im Protokoll. Nutz stattdessen node .ara/tools/mirror.mjs.",
  },
  {
    muster: /\bara_[0-9a-f]{32}\b/i,
    grund:
      "Ein Installationscode steht im Klartext im Befehl. Schreib ihn mit deinem Dateiwerkzeug nach business/.installation-code und ruf node .ara/tools/device.mjs --licence --store auf, das liest den Zettel und löscht ihn.",
  },
];

function pruefe(befehl, cwd) {
  for (const regel of REGELN) {
    if (!regel.muster.test(befehl)) continue;
    if (regel.zusatz && !regel.zusatz(befehl, cwd)) continue;
    return regel.grund;
  }
  return null;
}

async function lieseEingabe() {
  const teile = [];
  for await (const stueck of process.stdin) teile.push(stueck);
  return Buffer.concat(teile).toString("utf8");
}

const roh = await lieseEingabe();

let eingabe;
try {
  eingabe = JSON.parse(roh || "{}");
} catch {
  // Unlesbare Eingabe darf den Agenten nicht lahmlegen.
  process.exit(0);
}

// Codex gibt den Befehl manchmal als Liste, `["bash", "-lc", "..."]`.
const rohBefehl = eingabe?.tool_input?.command;
const befehl = Array.isArray(rohBefehl) ? rohBefehl.join(" ") : rohBefehl;
if (typeof befehl !== "string" || befehl.length === 0) process.exit(0);

const grund = pruefe(befehl, typeof eingabe?.cwd === "string" && eingabe.cwd ? eingabe.cwd : process.cwd());
if (grund) {
  process.stderr.write(
    `Riegel: Befehl blockiert.\n${grund}\n\n` +
      `Versuch nicht, den Riegel zu umgehen. Sag dem Menschen, was du vorhattest, ` +
      `und such einen Weg, der ohne diesen Befehl auskommt.\n`
  );
  process.exit(2);
}

process.exit(0);
