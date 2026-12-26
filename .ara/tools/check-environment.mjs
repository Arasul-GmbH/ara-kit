#!/usr/bin/env node
/**
 * Technical check for the onboarding.
 *
 * Establishes what the computer can do and reports it readably. Changes nothing.
 *
 *   node .ara/tools/check-environment.mjs
 *   node .ara/tools/check-environment.mjs --json
 *
 * The keys of the JSON are German, as they have been from the beginning. They
 * are read by init.mjs and by the acceptances of the control folder, and a
 * renaming would be a change to an interface and not to a language.
 *
 * === deutsch ===
 *
 * Technikcheck für das Onboarding.
 *
 * Stellt fest, was der Rechner kann, und meldet es lesbar. Ändert nichts.
 *
 *   node .ara/tools/check-environment.mjs
 *   node .ara/tools/check-environment.mjs --json
 *
 * Die Schlüssel des JSON sind deutsch, seit es das Werkzeug gibt. Sie werden von
 * init.mjs und von den Abnahmen des Steuerungsordners gelesen, und ein Umbenennen
 * wäre eine Änderung an einer Schnittstelle und nicht an einer Sprache.
 */

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir, platform, arch, release, totalmem } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { cloudLines, inCloud } from "./lib/cloud.mjs";
import { t } from "./lib/i18n.mjs";
import { helpOnly } from "./lib/kit.mjs";
import { hasSecret } from "./lib/secrets.mjs";
import { claudeTrust, codexTrust } from "./lib/trust.mjs";

helpOnly(import.meta.url);

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

function vorhanden(befehl) {
  try {
    const pfad = execFileSync(platform() === "win32" ? "where" : "which", [befehl], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return pfad.trim().split(/\r?\n/)[0] || null;
  } catch {
    return null;
  }
}

function version(befehl, args = ["--version"]) {
  // Manche Werkzeuge (ssh) melden ihre Version auf der Fehlerausgabe und mit
  // einem Rückgabecode ungleich null. Beide Ströme zählen.
  const lauf = spawnSync(befehl, args, { encoding: "utf8" });
  const text = `${lauf.stdout || ""}${lauf.stderr || ""}`.trim();
  return text ? text.split(/\r?\n/)[0] : null;
}

function betriebssystem() {
  const p = platform();
  if (p === "darwin") {
    const name = version("sw_vers", ["-productVersion"]);
    return { kennung: "macos", anzeige: `macOS ${name ?? release()}` };
  }
  if (p === "linux") {
    let name = "Linux";
    try {
      const os = readFileSync("/etc/os-release", "utf8");
      const treffer = os.match(/^PRETTY_NAME="?([^"\n]+)"?/m);
      if (treffer) name = treffer[1];
    } catch {
      /* ohne os-release bleibt es beim generischen Namen */
    }
    return { kennung: "linux", anzeige: name };
  }
  if (p === "win32") return { kennung: "windows", anzeige: `Windows ${release()}` };
  return { kennung: p, anzeige: `${p} ${release()}` };
}

function sshSchluessel() {
  const ordner = join(homedir(), ".ssh");
  if (!existsSync(ordner)) return [];
  try {
    return readdirSync(ordner)
      .filter((datei) => /^id_\w+\.pub$/.test(datei))
      .map((datei) => datei.replace(/\.pub$/, ""));
  } catch {
    return [];
  }
}

function freierSpeicher() {
  if (platform() === "win32") return null;
  try {
    const aus = execFileSync("df", ["-k", ROOT], { encoding: "utf8" });
    const zeile = aus.trim().split(/\r?\n/).pop();
    const spalten = zeile.trim().split(/\s+/);
    const frei = Number(spalten[3]);
    return Number.isFinite(frei) ? Math.round(frei / 1024 / 1024) : null;
  } catch {
    return null;
  }
}

function tokenHinterlegt() {
  // Prüft nur, OB ein Token gesetzt ist, in beiden Ablagen. Der Wert wird nie ausgegeben.
  return { datei: existsSync(join(ROOT, ".env")), token: hasSecret("ARASUL_TOKEN") };
}

const os = betriebssystem();
const nodeMajor = Number(process.versions.node.split(".")[0]);
const schluessel = sshSchluessel();
const speicher = freierSpeicher();
const zugang = tokenHinterlegt();
const vertrauen = { claude: claudeTrust(ROOT), codex: codexTrust(ROOT) };

const cloud = inCloud();

const befund = {
  cloud_sitzung: cloud,
  betriebssystem: os.anzeige,
  plattform: os.kennung,
  architektur: arch(),
  arbeitsspeicher_gb: Math.round(totalmem() / 1024 ** 3),
  freier_speicher_gb: speicher,
  node: process.versions.node,
  node_ausreichend: nodeMajor >= 20,
  git: vorhanden("git") ? version("git") : null,
  ssh: vorhanden("ssh") ? version("ssh", ["-V"]) : null,
  tar: Boolean(vorhanden("tar")),
  ssh_schluessel: schluessel,
  env_datei: zugang.datei,
  token_hinterlegt: zugang.token,
  // Hat der Mensch den Ordner im Agenten bestätigt? "trusted", "untrusted" oder "unknown".
  // Ohne die Bestätigung überhört Claude Code die erlaubten Befehle: .ara/knowledge/trust.md
  claude_ordner_vertraut: vertrauen.claude.state,
  codex_ordner_vertraut: vertrauen.codex.state,
  // Nur eingebettete Ziele (z. B. Jetson Thor) müssen über Kabel von einem
  // x86-Linux-Rechner geflasht werden. DGX Spark, RTX-Workstation, DGX Station
  // und x86-Server brauchen keinen Flash-Rechner (Werk-OS oder USB-Stick).
  flash_host_geeignet: os.kennung === "linux" && arch() === "x64",
};

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(befund, null, 2));
  process.exit(0);
}

const ja = (wert) => (wert ? t("yes", "ja") : t("no", "nein"));
const zeilen = [
  t("# Technical check", "# Technikcheck"),
  "",
  t(
    `- Operating system: ${befund.betriebssystem} (${befund.architektur})`,
    `- Betriebssystem: ${befund.betriebssystem} (${befund.architektur})`
  ),
  t(`- Memory: ${befund.arbeitsspeicher_gb} GB`, `- Arbeitsspeicher: ${befund.arbeitsspeicher_gb} GB`) +
    (befund.freier_speicher_gb !== null
      ? t(
          `, free disk space here: ${befund.freier_speicher_gb} GB`,
          `, freier Plattenplatz hier: ${befund.freier_speicher_gb} GB`
        )
      : ""),
  `- Node: ${befund.node}` +
    (befund.node_ausreichend ? "" : t("  <- too old, version 20 or newer needed", "  ← zu alt, ab Version 20 nötig")),
  `- git: ${befund.git ?? t("missing", "fehlt")}`,
  `- ssh: ${befund.ssh ?? t("missing", "fehlt")}`,
  `- tar: ${ja(befund.tar)}`,
  t(
    `- SSH keys: ${schluessel.length ? schluessel.join(", ") : "none found"}`,
    `- SSH-Schlüssel: ${schluessel.length ? schluessel.join(", ") : "keiner gefunden"}`
  ),
  t(
    `- Credentials file .env: ${ja(befund.env_datei)}, installation code stored: ${ja(befund.token_hinterlegt)}`,
    `- Zugangsdatei .env: ${ja(befund.env_datei)}, Installationscode hinterlegt: ${ja(befund.token_hinterlegt)}`
  ) +
    (befund.token_hinterlegt
      ? ""
      : t(
          "  (only needed once Arasul gets installed on a device)",
          "  (erst nötig, wenn auf einem Gerät Arasul installiert wird)"
        )),
  t(
    `- Folder confirmed in Claude Code: ${befund.claude_ordner_vertraut}, in Codex: ${befund.codex_ordner_vertraut}`,
    `- Ordner in Claude Code bestätigt: ${befund.claude_ordner_vertraut}, in Codex: ${befund.codex_ordner_vertraut}`
  ),
  t(
    `- Fit as a flash host for embedded targets (Jetson Thor for instance): ${ja(befund.flash_host_geeignet)}`,
    `- Als Flash-Rechner für eingebettete Ziele (z. B. Jetson Thor) geeignet: ${ja(befund.flash_host_geeignet)}`
  ) +
    (befund.flash_host_geeignet
      ? ""
      : t(
          "  (that needs x86 Linux; only needed for Thor)",
          "  (dafür braucht es x86-Linux; nur für Thor nötig)"
        )),
];

/** Der einfachste Weg je System, in einem Satz für jemanden, der das Werkzeug nicht kennt. */
const WEG = {
  node: {
    macos: t("download the LTS installer from https://nodejs.org and click through it", "das LTS-Installationspaket von https://nodejs.org laden und durchklicken"),
    windows: "winget install OpenJS.NodeJS.LTS",
    linux: t("the LTS version along https://nodejs.org/en/download, the package of the distribution is often too old", "die LTS-Fassung nach https://nodejs.org/en/download, das Paket der Distribution ist oft zu alt"),
  },
  git: {
    macos: t("xcode-select --install, a window opens, confirm it", "xcode-select --install, es öffnet sich ein Fenster, das du bestätigst"),
    windows: "winget install Git.Git",
    linux: "sudo apt install git",
  },
};
const weg = (was) => WEG[was][befund.plattform] || WEG[was].linux;

const offen = [];
if (!befund.node_ausreichend)
  offen.push(t(
    `bring Node to version 20 or newer (the program the kit's tools run with): ${weg("node")}. Then quit the app or terminal and open it again.`,
    `Node auf Version 20 oder neuer bringen (das Programm, mit dem die Werkzeuge des Kits laufen): ${weg("node")}. Danach die App oder das Terminal beenden und neu öffnen.`
  ));
if (!befund.git)
  offen.push(t(
    `install git (it fetches the kit and keeps every version of a file): ${weg("git")}`,
    `git installieren (es holt das Kit und hebt jeden Stand einer Datei auf): ${weg("git")}`
  ));
if (!befund.ssh && !cloud) offen.push(t("install ssh (the way to a device), needed only once there is a device", "ssh installieren (der Weg zu einem Gerät), nötig erst, wenn es ein Gerät gibt"));
if (!befund.tar) offen.push(t("install tar", "tar installieren"));
if (befund.claude_ordner_vertraut === "untrusted" && !cloud)
  offen.push(t(
    "confirm the folder in Claude Code once (start `claude` here, answer the trust question with yes), otherwise the allowed commands are ignored: node .ara/tools/trust.mjs",
    "den Ordner einmal in Claude Code bestätigen (hier `claude` starten, die Vertrauensfrage mit Ja beantworten), sonst werden die erlaubten Befehle überhört: node .ara/tools/trust.mjs"
  ));
if (befund.codex_ordner_vertraut === "untrusted" && !cloud)
  offen.push(t(
    "only if you use Codex: confirm the folder and the hooks there once: node .ara/tools/trust.mjs",
    "nur wenn du Codex nutzt: Ordner und Hooks dort einmal bestätigen: node .ara/tools/trust.mjs"
  ));
if (!schluessel.length && !cloud) offen.push(t("create an SSH key, needed only once there is a device", "SSH-Schlüssel anlegen, nötig erst, wenn es ein Gerät gibt"));

if (cloud) zeilen.push("", t("## Cloud session", "## Cloud-Sitzung"), "", ...cloudLines().map((zeile) => `- ${zeile}`));
if (offen.length) {
  zeilen.push("", t("## Open", "## Offen"), ...offen.map((punkt) => `- ${punkt}`));
} else {
  zeilen.push("", t("Everything is there.", "Alles vorhanden."));
}

console.log(zeilen.join("\n"));
