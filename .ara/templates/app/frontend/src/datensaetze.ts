/**
 * Die Datensätze der Fach-App: Stufen, Auswahl, Positionen, Fälligkeit,
 * Notizen und Anhänge eines Vorgangs, und wie die Seiten an sie herankommen.
 *
 * Wie `vorgaenge.ts` stehen hier Typen und Abfragen an einer Stelle; die
 * Seiten zeichnen nur. Die Stufen kommen vom Backend (`kern/stufen.mjs`),
 * denn dort prüft der Kern jedes Verschieben: eine zweite Liste hier liefe
 * beim ersten Umbenennen auseinander.
 */

import { keepPreviousData, useMutation, useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { hole } from "./rahmen/schnittstelle";
import { weg } from "./rahmen/basis";

export interface Stufe {
  id: string;
  name: string;
  /** Die Stufe der Freigabe: hierher ziehen heißt einreichen. */
  freigabe?: boolean;
  /** Die Spalte einer Stufe, die nach der ersten entscheidet: ihre Flows (`jeStufe` in backend/kern/stufen.mjs). */
  wartet?: string[];
  /** Die Spalte „Wartet auf …“: die Stufe hat entschieden, und eine Angabe fehlt noch. */
  nachtrag?: boolean;
  /** Die Stufe daneben, in die das Gerät einen abgelehnten Vorgang legt. */
  abgelehnt?: boolean;
  /** Die Stufe daneben, in die ein Nein einen Fall zur Klärung legt; von Hand zieht niemand hinein. */
  klaerung?: boolean;
}

export interface Stufen {
  ablauf: Stufe[];
  aus: Stufe[];
}

export interface Auswahl {
  titel: string;
  eintraege: Array<{ wert: string; name: string; hinweis?: string }>;
}

export interface Position {
  text: string;
  menge: number;
  preis_cent: number;
}

export interface Datensatz {
  vorgang: number;
  stufe: string;
  grund: string | null;
  auswahl: string | null;
  auswahl_name: string | null;
  zustaendig: string | null;
  faellig: string | null;
  /** Bis wann die Stufe entscheiden soll (ISO-Zeitpunkt, `FRIST` in backend/kern/weiter.mjs), oder `null`. */
  frist_bis?: string | null;
  positionen: Position[];
  summe_cent: number;
  /** Was im Formular „Neu“ eingetragen wurde, je Feld aus `backend/kern/formular.json`. */
  angaben?: Record<string, unknown>;
  notizen: number;
  anhaenge: number;
  /** Was dieser Mensch mit dem Datensatz darf, nach der Regel des Backends. */
  /** `nachtragen`: die Felder, die sich jetzt nachtragen lassen (ab Kit 0.108.0); fehlt es, entscheidet die Oberfläche selbst. */
  /** Was die Weichen gewählt haben, in Worten („Kulanz“). */
  wege?: string[];
  /** Was an diesem Fall als Nächstes fehlt („Brief raus“, „Kostenvoranschlag (Anhang)“), in Worten. */
  offen?: string[];
  /** Das Wort, an dem der Fall eilig ist („Notfall“), oder `null`. */
  eilig?: string | null;
  /** Wer in der Klärung nach einem Nein einträgt: die Rollen aus dem Plan. */
  klaert?: string[];
  /** `berichtigen`: ein Wert, der schon steht und sich ändern lässt; `zuruecknehmen`: einer, der sich wieder leeren lässt. */
  darf: { aendern: boolean; nach: string[]; nachtragen?: string[]; berichtigen?: string[]; zuruecknehmen?: string[] };
}

/** `nur_fuer`: die Bezeichnungen der eingeschränkten Felder, auf die sich ein Eintrag bezieht; nur wer sie sieht, bekommt ihn (K37). */
export interface Notiz {
  id: number;
  von: string;
  am: string;
  text: string;
  nur_fuer?: string[];
}

export interface Anhang {
  id: number;
  name: string;
  typ: string;
  groesse: number;
  von: string;
  am: string;
  nur_fuer?: string[];
}

export function useStufen(): UseQueryResult<Stufen> {
  return useQuery({ queryKey: ["stufen"], queryFn: () => hole<Stufen>("api/stufen"), staleTime: Infinity });
}

export function useAuswahl(): UseQueryResult<Auswahl> {
  return useQuery({ queryKey: ["auswahl"], queryFn: () => hole<Auswahl>("api/auswahl"), staleTime: 10 * 60_000 });
}

/**
 * Die Datensätze zu allen Vorgängen. `zeichen` ist der Stand der Vorgänge (Nummer und Stand je
 * Vorgang): ändert er sich, weil das Gerät entschieden hat, holt die Abfrage neu, denn dann rückt
 * eine Karte in die nächste Stufe. Bis dahin bleibt stehen, was da war.
 */
export function useDatensaetze(zeichen = ""): UseQueryResult<Datensatz[]> {
  return useQuery({
    queryKey: ["datensaetze", zeichen],
    queryFn: async () => (await hole<{ datensaetze: Datensatz[] }>("api/datensaetze")).datensaetze,
    placeholderData: keepPreviousData,
  });
}

/** Nach jeder Änderung: Vorgänge und Datensätze neu, denn das eine bewegt das andere. */
function nachziehen(speicher: ReturnType<typeof useQueryClient>) {
  return Promise.all([
    speicher.invalidateQueries({ queryKey: ["vorgaenge"] }),
    speicher.invalidateQueries({ queryKey: ["datensaetze"] }),
  ]);
}

export function useSpeichern() {
  const speicher = useQueryClient();
  return useMutation({
    mutationFn: ({ vorgang, ...daten }: { vorgang: number } & Partial<Pick<Datensatz, "auswahl" | "zustaendig" | "faellig" | "positionen">> & { angaben?: Record<string, string | null> }) =>
      hole<{ datensatz: Datensatz }>(`api/datensaetze/${vorgang}`, { method: "PUT", body: JSON.stringify(daten) }),
    onSuccess: () => nachziehen(speicher),
  });
}

export function useVerschieben() {
  const speicher = useQueryClient();
  return useMutation({
    mutationFn: ({ vorgang, stufe, grund }: { vorgang: number; stufe: string; grund?: string }) =>
      hole<{ datensatz: Datensatz }>(`api/datensaetze/${vorgang}/stufe`, { method: "POST", body: JSON.stringify({ stufe, grund }) }),
    // Auch nach einem Nein: die Karte steht dann wieder, wo das Backend sie sieht.
    onSettled: () => nachziehen(speicher),
  });
}

export function useNotizen(vorgang: number | null): UseQueryResult<Notiz[]> {
  return useQuery({
    queryKey: ["notizen", vorgang],
    queryFn: async () => (await hole<{ notizen: Notiz[] }>(`api/datensaetze/${vorgang}/notizen`)).notizen,
    enabled: vorgang !== null,
  });
}

export function useNotieren(vorgang: number) {
  const speicher = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => hole<{ notiz: Notiz }>(`api/datensaetze/${vorgang}/notizen`, { method: "POST", body: JSON.stringify({ text }) }),
    onSuccess: () =>
      Promise.all([speicher.invalidateQueries({ queryKey: ["notizen", vorgang] }), speicher.invalidateQueries({ queryKey: ["datensaetze"] })]),
  });
}

export function useAnhaenge(vorgang: number | null): UseQueryResult<{ anhaenge: Anhang[]; grenze_bytes: number }> {
  return useQuery({
    queryKey: ["anhaenge", vorgang],
    queryFn: () => hole<{ anhaenge: Anhang[]; grenze_bytes: number }>(`api/datensaetze/${vorgang}/anhaenge`),
    enabled: vorgang !== null,
  });
}

/** Wo die Bytes eines Anhangs liegen, für Vorschau, Anzeige und Herunterladen. */
export function anhangAdresse(vorgang: number, anhang: number): string {
  return weg(`api/datensaetze/${vorgang}/anhaenge/${anhang}`);
}

/**
 * Einen Anhang hochladen: die Bytes als Rumpf, der Name URL-kodiert in einer Kopfzeile, damit
 * Umlaute ankommen. Kein JSON und kein Base64: ein Foto vom Handy wäre damit ein Drittel größer.
 */
/**
 * Eine Datei an einen Vorgang hängen. `art` ist ein Anhang des Plans (`name` aus `formular.anhaenge`): das Backend setzt seine
 * Bezeichnung vorn in den Namen („Frachtbrief: scan.pdf“), und daran erkennt es einen Pflichtanhang.
 * `fuerAlle`: im PDF stehen keine Beträge, also liest es jeder mit dem Vorgang, nicht nur, wer die Beträge sieht.
 */
export async function anhangHochladen(vorgang: number, datei: File, art?: string, fuerAlle = false): Promise<Anhang | undefined> {
  // Durch `hole` wie jeder Aufruf; die eigenen Kopfzeilen ersetzen die für JSON.
  const daten = await hole<{ anhang?: Anhang }>(`api/datensaetze/${vorgang}/anhaenge`, {
    method: "POST",
    headers: { "content-type": datei.type || "application/octet-stream", "x-dateiname": encodeURIComponent(datei.name), ...(art ? { "x-anhang-art": art } : {}), ...(fuerAlle ? { "x-fuer-alle": "ja" } : {}) },
    body: datei,
  });
  return daten?.anhang;
}

export function useAnhaengen(vorgang: number) {
  const speicher = useQueryClient();
  return useMutation({
    mutationFn: async ({ datei, art, fuerAlle }: { datei: File; art?: string; fuerAlle?: boolean }) => anhangHochladen(vorgang, datei, art, fuerAlle),
    onSuccess: () =>
      Promise.all([speicher.invalidateQueries({ queryKey: ["anhaenge", vorgang] }), speicher.invalidateQueries({ queryKey: ["datensaetze"] })]),
  });
}

/** Ein Betrag in Cent als Euro, deutsch geschrieben: „1.234,50 €“. */
export function euro(cent: number): string {
  return (cent / 100).toLocaleString("de-DE", { style: "currency", currency: "EUR" });
}

/** Ein Datum (2026-12-24) als „24.12.2026“. */
export function datumText(iso: string | null): string {
  if (!iso) return "";
  const [jahr, monat, tag] = iso.split("-");
  return jahr && monat && tag ? `${tag}.${monat}.${jahr}` : iso;
}

/** Das heutige Datum im ISO-Format, nach der Uhr dieses Browsers. */
export function heute(jetzt = new Date()): string {
  const zwei = (n: number) => String(n).padStart(2, "0");
  return `${jetzt.getFullYear()}-${zwei(jetzt.getMonth() + 1)}-${zwei(jetzt.getDate())}`;
}

/** Wie es um die Frist steht: überfällig, heute, in den nächsten sieben Tagen, oder später. */
export function frist(faellig: string | null, jetzt = new Date()): "ueberfaellig" | "heute" | "woche" | "spaeter" | null {
  if (!faellig) return null;
  const tag = heute(jetzt);
  if (faellig < tag) return "ueberfaellig";
  if (faellig === tag) return "heute";
  const inSieben = heute(new Date(jetzt.getTime() + 7 * 86_400_000));
  return faellig <= inSieben ? "woche" : "spaeter";
}

/** Die Frist als Etikett einer Karte: ein, zwei Wörter, damit der Titel Platz behält. */
export function fristEtikett(faellig: string | null, jetzt = new Date()): string {
  const stand = frist(faellig, jetzt);
  if (stand === "ueberfaellig") return "überfällig";
  if (stand === "heute") return "fällig heute";
  if (stand === "woche") return `fällig ${datumText(faellig).slice(0, 6)}`;
  return "";
}

/**
 * Wie es um eine Karte steht: die Frist der Stufe (`frist_bis`, auf die Minute) und das Fälligkeitsdatum, das
 * Dringendere gilt. Nach einer abgelaufenen Frist fragt die App die Stufe neu an, und die Karte bleibt überfällig.
 */
export function kartenFrist(d: Pick<Datensatz, "faellig" | "frist_bis">, jetzt = new Date()): ReturnType<typeof frist> {
  if (d.frist_bis && new Date(d.frist_bis).getTime() < jetzt.getTime()) return "ueberfaellig";
  const rang = ["ueberfaellig", "heute", "woche", "spaeter"] as const;
  const beide = [d.frist_bis ? frist(heute(new Date(d.frist_bis)), jetzt) : null, frist(d.faellig, jetzt)].filter((x) => x !== null);
  return beide.sort((a, b) => rang.indexOf(a) - rang.indexOf(b))[0] ?? null;
}

/** Das Etikett einer Karte: „überfällig“, die Frist der Stufe („Frist 14:30“, „Frist 09.12.“), sonst das Fälligkeitsdatum. */
export function kartenEtikett(d: Pick<Datensatz, "faellig" | "frist_bis">, jetzt = new Date()): string {
  if (kartenFrist(d, jetzt) === "ueberfaellig") return "überfällig";
  if (d.frist_bis) {
    const bis = new Date(d.frist_bis);
    const zwei = (n: number) => String(n).padStart(2, "0");
    return heute(bis) === heute(jetzt) ? `Frist ${zwei(bis.getHours())}:${zwei(bis.getMinutes())}` : `Frist ${datumText(heute(bis)).slice(0, 6)}`;
  }
  return fristEtikett(d.faellig, jetzt);
}

/** Die Frist als kurzer Satz. */
export function fristText(faellig: string | null, jetzt = new Date()): string {
  const stand = frist(faellig, jetzt);
  if (!stand) return "";
  if (stand === "ueberfaellig") return `überfällig seit ${datumText(faellig)}`;
  if (stand === "heute") return "fällig heute";
  return `fällig ${datumText(faellig)}`;
}
