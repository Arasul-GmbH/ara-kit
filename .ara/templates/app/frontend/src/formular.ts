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
}

/** Ist das Feld bei diesen Werten Pflicht? */
export function istPflicht(feld: Feld, werte: Record<string, string>): boolean {
  return feld.pflicht || (!!feld.pflichtWenn && werte[feld.pflichtWenn.feld] === feld.pflichtWenn.wert);
}

export interface Formular {
  titel: string;
  quelle?: string;
  felder: Feld[];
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
