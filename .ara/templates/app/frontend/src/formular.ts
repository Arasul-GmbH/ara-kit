/**
 * Das Formular „Neu“: seine Felder kommen vom Backend (`GET api/formular`, `backend/kern/formular.json`),
 * und die entstehen aus dem Plan. Hier stehen die Typen, die Abfrage und was ohne React geht: welcher
 * Wert der Titel des Vorgangs wird, und welches Pflichtfeld noch leer ist.
 */

import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { hole } from "./rahmen/schnittstelle";

export type Feldtyp = "text" | "langtext" | "zahl" | "betrag" | "datum" | "janein" | "auswahl" | "email" | "telefon" | "liste" | "positionen";

export interface Feld {
  name: string;
  bezeichnung: string;
  typ: Feldtyp;
  pflicht: boolean;
  gruppe?: string;
  hilfe?: string;
  beispiel?: string;
  regel?: string;
  werte?: string[];
  /** Gibt dem Vorgang seinen Titel, wenn kein Feld `titel` heißt. */
  titel?: boolean;
  /** Grenzen aus der Prüfregel; das Backend prüft sie, hier helfen sie beim Eintippen. */
  min?: number;
  max?: number;
  maxLaenge?: number;
  /** Pflicht, wenn ein anderes Feld diesen Wert hat („Pflicht bei Härtefall“). */
  pflichtWenn?: { feld: string; wert: string };
  groesserAls?: number;
  kleinerAls?: number;
  /** Wird erst am genehmigten Vorgang nachgetragen, nicht im Formular „Neu“. */
  nachher?: boolean;
  /** Wird erst nach einem Nein eingetragen (ein zweiter Betrag, etwa eine kleinere Gutschrift), nicht im Formular „Neu“. */
  nachNein?: boolean;
  /** Wird vor der Entscheidung gebraucht (Pflicht „vor der Entscheidung“): nachgetragen, solange die erste Stufe entscheidet. */
  vorEntscheidung?: boolean;
  /** Sieht das Feld laut Plan nicht jeder? */
  eingeschraenkt?: boolean;
  /** Sieht die angemeldete Person dieses Feld? Das Backend sagt es (`kern/sicht.mjs`) und liefert den Wert sonst gar nicht. */
  sieht?: boolean;
  /** Darf sie es eintragen? Sonst steht es nicht in ihrem Formular, und das Backend weist es ab. */
  aendert?: boolean;
}

/** Eine Zahl, wie Menschen sie schreiben, wie `zahlLesen` im Backend: „3.200“ sind dreitausendzweihundert, „3.20“ sind drei zwanzig. */
export function zahlAus(roh: string): number {
  const text = roh.trim().replace(/\s|€|EURO?/gi, "").replace(/[,.](?:-+|–)$/, "");
  if (!text) return Number.NaN;
  if (/^-?\d{1,3}(?:\.\d{3})+$/.test(text)) return Number(text.replace(/\./g, ""));
  return Number(/,/.test(text) ? text.replace(/\./g, "").replace(",", ".") : text);
}

/** Das erste Feld, dessen Wert die Grenzen aus der Prüfregel verletzt, mit dem Satz dazu; dieselben Sätze wie im Backend. */
export function erstesFalsches(felder: Feld[], werte: Record<string, string>): { feld: Feld; satz: string } | null {
  for (const feld of felder) {
    const roh = (werte[feld.name] ?? "").trim();
    if (!roh) continue;
    const name = feld.bezeichnung;
    if (feld.maxLaenge && roh.length > feld.maxLaenge) return { feld, satz: `${name}: höchstens ${feld.maxLaenge} Zeichen, hier sind es ${roh.length}.` };
    if (feld.typ !== "zahl" && feld.typ !== "betrag") continue;
    const zahl = zahlAus(roh);
    if (!Number.isFinite(zahl)) return { feld, satz: `${name}: „${roh}“ ist keine Zahl.` };
    const z = (x: number) => x.toLocaleString("de-DE");
    if (feld.min !== undefined && zahl < feld.min) return { feld, satz: `${name}: mindestens ${z(feld.min)}.` };
    if (feld.max !== undefined && zahl > feld.max) return { feld, satz: `${name}: höchstens ${z(feld.max)}.` };
    if (feld.groesserAls !== undefined && !(zahl > feld.groesserAls)) return { feld, satz: `${name}: größer als ${z(feld.groesserAls)}.` };
    if (feld.kleinerAls !== undefined && !(zahl < feld.kleinerAls)) return { feld, satz: `${name}: kleiner als ${z(feld.kleinerAls)}.` };
  }
  return null;
}

/** Ist das Feld bei diesen Werten Pflicht? */
export function istPflicht(feld: Feld, werte: Record<string, string>): boolean {
  return feld.pflicht || (!!feld.pflichtWenn && werte[feld.pflichtWenn.feld] === feld.pflichtWenn.wert);
}

/** Ein Anhang, den der Plan nennt („Fotos“, „Frachtbrief“), mit Pflicht: vor dem Einreichen muss er da sein. */
export interface PlanAnhang {
  name: string;
  bezeichnung: string;
  pflicht?: boolean;
  /** Wird vor der Entscheidung gebraucht, nicht schon beim Einreichen. */
  vorEntscheidung?: boolean;
  beispiel?: string;
  /** Ob die Person ihn dazulegen darf (`SICHT` in kern/sicht.mjs); ohne Angabe darf es jeder. */
  aendert?: boolean;
}

export interface Formular {
  titel: string;
  quelle?: string;
  felder: Feld[];
  anhaenge?: PlanAnhang[];
}

/** Die Namen mit eigenem Platz in der Vorlage; alle anderen Felder stehen in `angaben`. */
export const EIGENE_PLAETZE = ["titel", "text", "auswahl", "positionen", "zustaendig", "faellig"];

export function useFormular(): UseQueryResult<Formular> {
  return useQuery({ queryKey: ["formular"], queryFn: () => hole<Formular>("api/formular"), staleTime: Infinity });
}

/** Die Felder in ihren Gruppen, in der Reihenfolge des Plans. */
export function gruppiert(felder: Feld[], ohneGruppe = "Angaben"): Array<{ titel: string; felder: Feld[] }> {
  const gruppen: Array<{ titel: string; felder: Feld[] }> = [];
  for (const feld of felder) {
    const titel = feld.gruppe || ohneGruppe;
    const da = gruppen.find((g) => g.titel === titel);
    if (da) da.felder.push(feld);
    else gruppen.push({ titel, felder: [feld] });
  }
  return gruppen;
}

/** Der Titel des Vorgangs: das Feld `titel`, sonst das mit `titel: true`, sonst das erste ausgefüllte. */
export function titelAus(felder: Feld[], werte: Record<string, string>): string {
  const quelle = felder.find((f) => f.name === "titel") ?? felder.find((f) => f.titel) ?? felder.find((f) => (werte[f.name] ?? "").trim());
  const wert = quelle ? (werte[quelle.name] ?? "").trim() : "";
  return wert.slice(0, 200);
}

/** Das erste Pflichtfeld ohne Wert, oder `null`. Positionen prüft ihr eigenes Feld. */
export function erstesLeeres(felder: Feld[], werte: Record<string, string>): Feld | null {
  return felder.find((f) => istPflicht(f, werte) && f.typ !== "positionen" && !(werte[f.name] ?? "").trim()) ?? null;
}

/**
 * Bis zu zwei Angaben, an denen man den Fall am Board erkennt: Wohnung und Schaden, Arbeit und Patientennummer (Fremdtests 11 und 12
 * nach K38). Kurze Felder aus „Neu“ in der Reihenfolge des Plans, die der Mensch sieht, ohne das, was schon im Titel steht.
 */
export function kernAngaben(felder: Feld[], angaben: Record<string, unknown> | undefined, titel: string): string[] {
  const schon = titel.toLowerCase();
  return felder
    .filter((f) => !EIGENE_PLAETZE.includes(f.name) && f.sieht !== false && !f.nachher && !f.nachNein && ["text", "auswahl", "zahl"].includes(f.typ))
    .map((f) => wertText(f, angaben?.[f.name]).replace(/\s+/g, " ").trim())
    .filter((w) => w && w.length <= 40 && !schon.includes(w.toLowerCase()))
    .slice(0, 2);
}

/** Wie ein gespeicherter Wert in der Übersicht steht. */
export function wertText(feld: Feld, wert: unknown): string {
  if (wert === null || wert === undefined || wert === "") return "";
  if (feld.typ === "betrag" && typeof wert === "number") return (wert / 100).toLocaleString("de-DE", { style: "currency", currency: "EUR" });
  if (feld.typ === "datum" && typeof wert === "string") {
    const zeit = new Date(`${wert}T00:00:00`);
    return Number.isNaN(zeit.getTime()) ? wert : zeit.toLocaleDateString("de-DE", { dateStyle: "medium" });
  }
  if (feld.typ === "zahl" && typeof wert === "number") return wert.toLocaleString("de-DE");
  return String(wert);
}
