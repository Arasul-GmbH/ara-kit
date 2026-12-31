/**
 * Muster Dokument auslesen: die Seite. Ein Dokument wählen, auslesen lassen,
 * die Felder neben dem Dokument prüfen, und das Protokoll darunter.
 *
 * Setzt das Muster Dokumente voraus (`dokumente.ts`, die Wege und die Tabelle).
 * Liegt unter `frontend/src/seiten/auslesen.tsx`; `app.mjs --add-pattern extract` hängt
 * sie ein wie jede Seite: ein Weg in `app.tsx`, ein Eintrag in `rahmen/seitenleiste.tsx`.
 *
 *   <Route path="/auslesen" element={<Auslesen />} />
 *
 * **Die Felder stehen beim Dokument**, nicht allein: wer einen Vorschlag
 * übernimmt, soll ihn am Beleg prüfen können, ohne ein zweites Fenster. Was die
 * App daran auszusetzen hat, steht als Meldung darüber und nicht versteckt in
 * einer Spalte. Welches Modell es war und ob die Texterkennung lief, steht im
 * Protokoll: das gehört zur Nachvollziehbarkeit, nicht zur Entscheidung.
 *
 * **Beschriftet wird mit `title`, gelesen in de-DE.** Die Lage bringt zu
 * jedem Feld des Schemas Beschriftung und Art mit (`beschriftungen` in
 * `kern/auslesen.mjs`): Belegdatum 14.01.2025 und Betrag brutto 3.550,00 €,
 * nicht `betrag_brutto` 3.550. Ging die letzte Auslesung schief, steht ihr
 * Satz als Meldung da, mit „Erneut auslesen" als Knopf darin, und über den
 * Feldern steht nicht „gelesen".
 *
 * **Die Felder lassen sich immer von Hand eintragen.** Ohne KI am Gerät steht das
 * Formular gleich offen, sonst hinter „Von Hand eintragen“ oder „Berichtigen“. Rechnet
 * das Gerät über einen Anbieter, steht sein Name über dem Knopf, bevor jemand klickt.
 *
 * **Liste und Ergebnis stehen ab 900 px nebeneinander**, das Ergebnis
 * mitlaufend, und darunter als Blatt von unten. So hält es die Liste der
 * Vorlage auch (`seiten/liste.tsx`). In der schmalen Spalte daneben stehen
 * Dokument und Felder untereinander: zwei Spalten in ihr ließen dem Beleg
 * keine lesbare Breite. Die Schwelle ist die eine des Produkts,
 * `useSchmalesFenster`.
 *
 * **Auswahl und Kürzung sind die der Bibliothek**, wie in der Liste der
 * Vorlage: `gewaehlt` markiert die Zeile mit `aria-selected`, `kuerzen` hält
 * einen langen Dateinamen auf einer Zeile mit „…", ganz steht er im `title`.
 * Tab führt zu jeder Zeile, Eingabe wählt, die Pfeile gehen eine Zeile weiter
 * (`rahmen/pfeile.ts`). In der Adresse steht die Wahl als `?nr=17`.
 */

import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Button,
  Datenliste,
  Dokumentanzeige,
  Input,
  Karte,
  Kopf,
  Label,
  Leerzustand,
  Meldung,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  useSchmalesFenster,
  type Spalte,
} from "@marken";
import { AsyncBoundary } from "../rahmen/async-boundary";
import { NeuLaden } from "../rahmen/neu-laden";
import { zeilenPfeile } from "../rahmen/pfeile";
import { anzeigeArt, dokumentAdresse, useDokumente, type Dokument } from "../dokumente";
import {
  VON_HAND,
  alsEingabe,
  useAuslesen,
  useAuslesenLage,
  useAuslesungen,
  useEintragen,
  wertInWorten,
  type Auslesung,
  type AuslesenLage,
  type FeldBeschriftung,
} from "../auslesen";
import { zeitpunkt } from "../vorgaenge";

const DOKUMENT_SPALTEN: ReadonlyArray<Spalte<Dokument>> = [
  {
    schluessel: "name",
    titel: "Datei",
    zelle: (d) => d.name,
    wert: (d) => d.name,
    // Ein Dateiname ist oft ein langes Wort ohne Leerzeichen. Gekürzt
    // rollt die Tabelle neben dem Dokument nicht, ganz steht er im `title`.
    kuerzen: true,
  },
  { schluessel: "abgelegt", titel: "Abgelegt", zelle: (d) => zeitpunkt(d.abgelegt), wert: (d) => d.abgelegt },
];

interface Feld {
  name: string;
  titel: string;
  wert: string;
}

const FELDER: ReadonlyArray<Spalte<Feld>> = [
  { schluessel: "titel", titel: "Feld", zelle: (f) => f.titel, wert: (f) => f.titel },
  { schluessel: "wert", titel: "Wert", zelle: (f) => f.wert, wert: (f) => f.wert },
];

/**
 * Die Felder einer Auslesung in der Reihenfolge des Schemas, beschriftet und
 * lesbar. Was das Modell über das Schema hinaus lieferte, steht dahinter,
 * unter seinem Schlüssel: es hat keine Beschriftung.
 */
function felderInWorten(werte: Record<string, unknown>, beschriftungen: FeldBeschriftung[]): Feld[] {
  const waehrung = beschriftungen.find((b) => b.art === "waehrung");
  const bekannt = new Set(beschriftungen.map((b) => b.name));
  return [
    ...beschriftungen.map((b) => ({
      name: b.name,
      titel: b.titel,
      wert: wertInWorten(werte[b.name], b.art, waehrung ? werte[waehrung.name] : null),
    })),
    ...Object.entries(werte)
      .filter(([name]) => !bekannt.has(name))
      .map(([name, wert]) => ({ name, titel: name, wert: wertInWorten(wert) })),
  ];
}

const PROTOKOLL: ReadonlyArray<Spalte<Auslesung>> = [
  { schluessel: "zeit", titel: "Wann", zelle: (a) => zeitpunkt(a.zeit), wert: (a) => a.zeit },
  { schluessel: "von", titel: "Von", zelle: (a) => a.von, wert: (a) => a.von },
  { schluessel: "modell", titel: "Modell", zelle: (a) => a.modell ?? "unbekannt", wert: (a) => a.modell ?? "" },
  {
    schluessel: "dauer",
    titel: "Dauer",
    zelle: (a) => (a.dauer_ms === null ? "" : `${Math.round(a.dauer_ms / 1000)} s`),
    wert: (a) => a.dauer_ms ?? 0,
  },
  {
    schluessel: "texterkennung",
    titel: "Texterkennung",
    zelle: (a) => (a.texterkennung === null ? "" : a.texterkennung ? "ja" : "nein"),
    wert: (a) => String(a.texterkennung),
  },
  {
    schluessel: "ergebnis",
    titel: "Ergebnis",
    zelle: (a) => a.fehler ?? (a.maengel.length ? `${a.maengel.length} Mängel` : a.modell === VON_HAND ? "Felder eingetragen" : "Felder gelesen"),
    wert: (a) => a.fehler ?? "",
  },
];

/**
 * Die Felder von Hand, vorbelegt mit dem, was zuletzt galt. Pflicht ist hier nichts: was fehlt,
 * steht nach dem Speichern als Mangel über den Feldern, wie bei einem Modell auch.
 */
function Eingabe({
  dokument,
  beschriftungen,
  werte,
  aufFertig,
}: {
  dokument: Dokument;
  beschriftungen: FeldBeschriftung[];
  werte: Record<string, unknown>;
  aufFertig: () => void;
}) {
  const eintragen = useEintragen();
  const [felder, setFelder] = useState<Record<string, string>>(() =>
    Object.fromEntries(beschriftungen.map((b) => [b.name, alsEingabe(werte[b.name])]))
  );
  const absenden = (ereignis: FormEvent) => {
    ereignis.preventDefault();
    eintragen.mutate({ dokumentId: dokument.id, felder }, { onSuccess: aufFertig });
  };
  return (
    <form onSubmit={absenden} noValidate className="flex flex-col gap-4" data-kennzeichen="felder-von-hand">
      {beschriftungen.map((b) => {
        const id = `hand-${dokument.id}-${b.name}`;
        // Ein Datum, das der Kalender nicht zeigen kann, bliebe unsichtbar: dann steht es als Text da.
        const kalender = b.art === "datum" && /^(\d{4}-\d{2}-\d{2})?$/.test(alsEingabe(werte[b.name]));
        return (
          <div key={b.name} className="flex flex-col gap-2">
            <Label htmlFor={id}>{b.titel}</Label>
            <Input
              id={id}
              type={kalender ? "date" : "text"}
              inputMode={b.art === "betrag" || b.art === "prozent" || b.art === "zahl" ? "decimal" : undefined}
              value={felder[b.name] ?? ""}
              onChange={(e) => setFelder((alt) => ({ ...alt, [b.name]: e.target.value }))}
            />
          </div>
        );
      })}
      {eintragen.isError && (
        <Meldung art="fehler" titel="Die Angaben sind nicht gespeichert">
          {eintragen.error instanceof Error ? eintragen.error.message : "Die App hat keine Verbindung zum Gerät."}
        </Meldung>
      )}
      <div className="flex justify-end">
        <Button type="submit" variant="solid" disabled={eintragen.isPending} data-kennzeichen="felder-speichern">
          {eintragen.isPending ? "Wird gespeichert …" : "Angaben speichern"}
        </Button>
      </div>
    </form>
  );
}

/**
 * Das Ergebnis zum gewählten Dokument. Der Name steht ganz da: der Titel der
 * Karte kürzte ihn in der schmalen Spalte auf eine Zeile. Im Blatt steht er
 * schon im Kopf des Blatts, die Karte trägt ihn dort nicht noch einmal.
 */
function Ergebnis({
  dokument,
  lage,
  imBlatt = false,
}: {
  dokument: Dokument;
  lage: AuslesenLage | undefined;
  imBlatt?: boolean;
}) {
  const beschriftungen = lage?.felder ?? [];
  // `null`: niemand hat es umgestellt. Dann steht das Formular offen, solange kein Modell liest und nichts eingetragen ist.
  const [vonHand, setVonHand] = useState<boolean | null>(null);
  const protokoll = useAuslesungen(dokument.id);
  const auslesen = useAuslesen();
  return (
    <AsyncBoundary abfrage={protokoll} laedt="Protokoll wird geholt">
      {({ auslesungen }) => {
        // Neueste zuerst: ging die neueste schief, sagt das die Meldung, und
        // die Felder darunter sind die der letzten, die gelang.
        const neueste = auslesungen[0] ?? null;
        const schief = neueste && !neueste.felder ? neueste : null;
        const letzte = auslesungen.find((a) => a.felder) ?? null;
        const felder: Feld[] = letzte?.felder ? felderInWorten(letzte.felder, beschriftungen) : [];
        const offen = beschriftungen.length > 0 && (vonHand ?? (lage?.kann === false && !letzte));
        const knopf = lage?.kann === false ? null : (
          <Button
            variant="solid"
            onClick={() => auslesen.mutate(dokument.id)}
            disabled={auslesen.isPending}
            data-kennzeichen="auslesen"
          >
            {auslesen.isPending ? "Das Modell liest …" : schief ? "Erneut auslesen" : letzte ? "Noch einmal auslesen" : "Auslesen"}
          </Button>
        );
        return (
          <div className="flex flex-col gap-4">
            <Karte kennzeichen="auslesung">
              {!imBlatt && <h2 className="text-ui-lg font-semibold break-words text-foreground">{dokument.name}</h2>}
              <p className="mb-3 text-ui-sm text-muted-foreground">
                {schief
                  ? `zuletzt versucht ${zeitpunkt(schief.zeit)}, ohne Ergebnis`
                  : letzte
                    ? `${letzte.modell === VON_HAND ? "eingetragen" : "gelesen"} ${zeitpunkt(letzte.zeit)}`
                    : lage?.kann === false
                      ? "noch nichts eingetragen"
                      : "noch nicht gelesen"}
              </p>
              <div className="flex flex-col gap-ui-3">
                <Dokumentanzeige
                  quelle={dokumentAdresse(dokument.id)}
                  art={anzeigeArt(dokument.art)}
                  name={dokument.name}
                  hoehe="32rem"
                  kennzeichen="auslesen-anzeige"
                />
                <div className="flex flex-col gap-ui-2">
                  {auslesen.isError && (
                    <Meldung art="fehler" titel="Das Auslesen ging nicht">
                      {auslesen.error instanceof Error ? auslesen.error.message : "Die App hat keine Verbindung zum Gerät."}
                    </Meldung>
                  )}
                  {schief && !auslesen.isError && (
                    <Meldung art="warnung" titel="Das Auslesen ging nicht" kennzeichen="auslesen-schief">
                      <p>{schief.fehler ?? "Das Modell hat keine Felder geliefert."}</p>
                      {knopf && <div className="mt-2">{knopf}</div>}
                    </Meldung>
                  )}
                  {lage?.anbieter && (
                    <Meldung art="hinweis" titel="Der Text geht an einen Anbieter" kennzeichen="auslesen-anbieter">
                      {`Dieses Gerät liest über ${lage.anbieter}. Beim Auslesen verlässt der Text des Dokuments das Gerät.`}
                    </Meldung>
                  )}
                  {letzte && letzte.maengel.length > 0 && (
                    <Meldung art="warnung" titel="Diese Felder am Beleg prüfen">
                      {letzte.maengel.join(" ")}
                    </Meldung>
                  )}
                  {offen ? (
                    <Eingabe
                      key={letzte?.id ?? 0}
                      dokument={dokument}
                      beschriftungen={beschriftungen}
                      werte={letzte?.felder ?? {}}
                      aufFertig={() => setVonHand(false)}
                    />
                  ) : (
                    <Datenliste
                      daten={felder}
                      spalten={FELDER}
                      kennung={(f) => f.name}
                      beschriftung="Die Felder"
                      leer={{ titel: "Noch keine Felder." }}
                    />
                  )}
                  <div className="flex flex-wrap justify-end gap-2">
                    {beschriftungen.length > 0 && (
                      <Button variant="outline" onClick={() => setVonHand(!offen)} data-kennzeichen="von-hand">
                        {offen ? "Eingabe schließen" : letzte ? "Berichtigen" : "Von Hand eintragen"}
                      </Button>
                    )}
                    {!(schief && !auslesen.isError) && knopf}
                  </div>
                </div>
              </div>
            </Karte>
            <Datenliste
              daten={auslesungen}
              spalten={PROTOKOLL}
              kennung={(a) => String(a.id)}
              beschriftung={`Protokoll: ${auslesungen.length} Einträge`}
              leer={{ titel: "Noch nichts ausgelesen." }}
            />
          </div>
        );
      }}
    </AsyncBoundary>
  );
}

export function Auslesen() {
  const [suche, setSuche] = useSearchParams();
  const gewaehlt = Number(suche.get("nr")) || null;
  const schmal = useSchmalesFenster();
  const liste = useDokumente();
  const lage = useAuslesenLage();

  const waehlen = (id: number | null) => {
    const naechste = new URLSearchParams(suche);
    if (id === null) naechste.delete("nr");
    else naechste.set("nr", String(id));
    setSuche(naechste);
  };

  return (
    <>
      <Kopf
        titel="Auslesen"
        beschreibung="Das Gerät liest ein Dokument in Felder, oder Sie tragen sie ein. Die App prüft sie, und ein Mensch sieht sie am Dokument."
        werkzeuge={<NeuLaden schluessel={["auslesen"]} />}
      />
      {lage.data && !lage.data.kann && (
        <Meldung art="hinweis" titel="Auslesen geht hier nicht">
          {lage.data.grund}
        </Meldung>
      )}
      <AsyncBoundary abfrage={liste} laedt="Dokumente werden geholt">
        {({ dokumente }) => {
          const offen = dokumente.find((d) => d.id === gewaehlt);
          const tabelle = (
            <Datenliste
              daten={dokumente}
              spalten={DOKUMENT_SPALTEN}
              kennung={(d) => String(d.id)}
              beschriftung={`Dokumente: ${dokumente.length}`}
              filter
              leer={{ titel: "Noch kein Dokument abgelegt. Hochgeladen wird unter Dokumente." }}
              aufZeile={(d) => waehlen(d.id)}
              gewaehlt={gewaehlt === null ? null : String(gewaehlt)}
            />
          );

          if (schmal) {
            return (
              <>
                {tabelle}
                <Sheet open={Boolean(offen)} onOpenChange={(auf) => !auf && waehlen(null)}>
                  <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto">
                    {offen && (
                      <>
                        <SheetHeader>
                          <SheetTitle className="pr-8 leading-snug break-words">{offen.name}</SheetTitle>
                          <SheetDescription>Abgelegt {zeitpunkt(offen.abgelegt)}</SheetDescription>
                        </SheetHeader>
                        <Ergebnis key={offen.id} dokument={offen} lage={lage.data} imBlatt />
                      </>
                    )}
                  </SheetContent>
                </Sheet>
              </>
            );
          }

          return (
            <div data-teilung className="grid grid-cols-[minmax(0,3fr)_minmax(14rem,2fr)] items-start gap-4">
              <div className="min-w-0" onKeyDown={zeilenPfeile}>
                {tabelle}
              </div>
              <aside aria-label="Einzelheiten" className="sticky top-4 max-h-[calc(100dvh-2rem)] overflow-y-auto">
                {offen ? (
                  <Ergebnis key={offen.id} dokument={offen} lage={lage.data} />
                ) : (
                  <Leerzustand
                    titel="Kein Dokument gewählt"
                    beschreibung="Eine Zeile anklicken, oder mit Tab zum Dateinamen gehen und Eingabe drücken."
                  />
                )}
              </aside>
            </div>
          );
        }}
      </AsyncBoundary>
    </>
  );
}
