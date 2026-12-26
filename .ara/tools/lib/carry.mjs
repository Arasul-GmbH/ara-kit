/**
 * Profil und Pläne von einem Rechner auf den anderen, als lesbarer Text.
 *
 * Gedacht für den Weg aus einer Cloud-Sitzung auf den eigenen Rechner: der Mensch kopiert
 * einen Textblock aus dem Chat und fügt ihn dort wieder ein. Darum Klartext und kein Archiv,
 * jeder kann vorher lesen, was darin steht.
 *
 * Mit geht, was der Mensch gesagt und entschieden hat: `business/`, die Blätter der
 * Kunden und von jeder App die Blätter und die Beschreibung (`*.md`, `app.json`). Der gebaute Quelltext geht nicht mit, er
 * entsteht aus dem Plan neu. Nie dabei: Dateien mit einem Punkt vorn, also weder `.env` noch
 * ein eingefügter Installationscode.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const HEAD = "=== ARA-KIT 1 ===";
const END = "=== ARA-KIT END ===";
const FILE = /^=== (business|customers|apps)\/(.+) ===$/;
const SKIP = new Set(["node_modules", "dist", "build"]);

/** Ein Pfad, der geschrieben werden darf: unter business/, customers/ oder apps/, ohne Weg nach oben oder Punktdatei. */
function safe(rel) {
  return /^(business|customers|apps)\//.test(rel) && !/[\\:\0]/.test(rel) && rel.split("/").every((part) => part && !part.startsWith("."));
}

function walk(root, rel, keep, out) {
  const dir = join(root, rel);
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name.startsWith(".") || SKIP.has(entry.name)) continue;
    const next = `${rel}/${entry.name}`;
    if (entry.isDirectory()) walk(root, next, keep, out);
    else if (entry.isFile() && keep(entry.name)) out.push(next);
  }
  return out;
}

export function pack(root) {
  const files = [
    ...walk(root, "business", (name) => /\.(md|json|txt|csv)$/i.test(name), []),
    ...walk(root, "customers", (name) => /\.md$/i.test(name), []),
    ...walk(root, "apps", (name) => /\.md$/i.test(name) || name === "app.json", []),
  ];
  const text = [HEAD, ...files.flatMap((rel) => [`=== ${rel} ===`, readFileSync(join(root, rel), "utf8").replace(/\r\n/g, "\n").trimEnd()]), END].join("\n");
  return { files, text };
}

/** Liest den Block. `null`, wenn Anfang oder Ende fehlt: ein halber Block wird nicht halb eingespielt. */
export function parse(text) {
  const lines = String(text).replace(/\r\n/g, "\n").split("\n");
  const start = lines.findIndex((line) => line.trim() === HEAD);
  const end = lines.findIndex((line, i) => i > start && line.trim() === END);
  if (start < 0 || end < 0) return null;
  const files = [];
  for (const line of lines.slice(start + 1, end)) {
    const match = line.trimEnd().match(FILE);
    if (match) files.push({ rel: `${match[1]}/${match[2]}`, lines: [] });
    else if (files.length) files.at(-1).lines.push(line);
  }
  return files.map(({ rel, lines: body }) => ({ rel, content: `${body.join("\n").trimEnd()}\n` }));
}

/** Schreibt, was noch nicht da ist. Vorhandenes bleibt, wie es ist, und wird genannt. */
export function unpack(root, files) {
  const result = { written: [], kept: [], refused: [] };
  for (const { rel, content } of files) {
    if (!safe(rel)) {
      result.refused.push(rel);
      continue;
    }
    const target = join(root, rel);
    if (existsSync(target)) {
      if (readFileSync(target, "utf8").trimEnd() !== content.trimEnd()) result.kept.push(rel);
      continue;
    }
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
    result.written.push(rel);
  }
  return result;
}
