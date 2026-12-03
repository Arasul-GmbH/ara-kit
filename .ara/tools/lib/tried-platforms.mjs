/**
 * Die Plattformen, die auf echter Hardware erprobt sind: die eine Liste des Kits.
 *
 * Quelle für das Angebot (`offer.mjs`), für die Leistungsbeschreibung (Abschnitt 2) und für
 * das Wissensblatt `purchase-path`. Eine Plattform, die hier nicht steht, gilt als nicht
 * erprobt, und dann steht der Vorbehaltsabsatz im Angebot. Ein vergessener Schalter darf
 * ihn nie streichen: der Aufrufer muss entscheiden (`--platform` oder `--platform-tried`).
 *
 * Stand 2026-12-03, Quelle: Leistungsbeschreibung Abschnitt 2, Zeile „live“ (auf echter
 * Hardware betrieben und abgenommen). Neue Einträge nur nach einer Abnahme am Gerät, und
 * dann in den Spiegel-Katalog (`verification: live`) und hier zugleich.
 */

export const TRIED_AS_OF = "2026-12-03";

export const TRIED_PLATFORMS = [
  { id: "orin-64", name: "NVIDIA Jetson AGX Orin 64GB", aliases: ["Jetson AGX Orin", "Jetson AGX Orin 64GB", "AGX Orin 64GB", "Orin 64GB", "orin-64"] },
];

const norm = (text) => String(text).toLowerCase().replace(/[^a-z0-9]/g, "");

/** Der Eintrag der Liste zu einem Namen, oder null. Es zählt der ganze Name, nicht ein Teilwort. */
export function triedPlatform(name) {
  const wanted = norm(name);
  if (!wanted) return null;
  return TRIED_PLATFORMS.find((p) => [p.name, ...p.aliases].some((n) => norm(n) === wanted)) || null;
}

/** Die Namen für eine Fehlermeldung. */
export const triedNames = () => TRIED_PLATFORMS.map((p) => p.name).join(", ");
