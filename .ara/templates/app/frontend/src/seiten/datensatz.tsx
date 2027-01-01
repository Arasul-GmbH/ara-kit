/**
 * Der Datensatz einer Fach-App, im Blatt neben dem Board: Kopf mit Nummer,
 * Titel, Stufenleiste und EINER Hauptaktion, darunter die Reiter „Daten |
 * Positionen | Anhänge | Notizen“. Kein Verlauf: was die Maschine protokolliert,
 * steht nicht zwischen dem, was Menschen einander sagen (Klickentwurf 8).
 *
 * Gebaut aus der Bibliothek: `Blatt` (am Rechner rechts daneben, unter 900 px
 * von unten mit Griff), `Stufenleiste`, `Reiter`, `Anhaenge`, `Notizen`,
 * `Dialogform`, `Hauptkapsel`, `Werkzeug`. Hier steht, was diese App damit
 * tut, und keine eigene Optik.
 *
 * **Die Hauptaktion ist der nächste Schritt des Ablaufs**, den das Backend
 * erlaubt (`darf.nach`): „Zur Freigabe geben“ im Entwurf, danach die Stufe
 * hinter der Freigabe, sobald das Gerät genehmigt hat. Die Stufen daneben
 * stehen als Werkzeug und fragen nach dem Grund. Wartet ein Vorgang auf die
 * Freigabe, gibt es keine Hauptaktion: entschieden wird unter „Freigaben“.
 *
 * Was der Reiter „Daten“ zeigt, kommt von außen (`daten`): die Liste aus
 * Bezeichnung und Wert steht in `liste.tsx`, weil die Muster dort ihre Zeilen
 * einhängen.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Ban, CirclePause, Download, Pencil, Plus, Trash2 } from "@marken/symbole";
import {
  Anhaenge,
  Blatt,
  Dialogform,
  Dokumentanzeige,
  Hauptkapsel,
  Icon,
  Input,
  Knopf,
  Label,
  Meldung,
  Notizen,
  Reiter,
  Stufenleiste,
  Suchauswahl,
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
  Werkzeug,
} from "@marken";
import { useFormular, zahlAus } from "../formular";
import {
  anhangAdresse,
  euro,
  useAnhaengen,
  useAnhaenge,
  useNotieren,
  useNotizen,
  useSpeichern,
  type Auswahl,
  type Datensatz,
  type Position,
  type Stufe,
  type Stufen,
} from "../datensaetze";
import { zeitpunkt, type Vorgang } from "../vorgaenge";

/** Eine Zeile im Formular: so, wie sie getippt wird, mit Komma. */
export interface Zeile {
  text: string;
  menge: string;
  preis: string;
}

export const LEERE_ZEILE: Zeile = { text: "", menge: "1", preis: "" };

/** Für wen ein Eintrag sichtbar ist, wenn er sich auf ein eingeschränktes Feld bezieht (das Backend filtert, K37). */
function nurFuer(felder?: string[]): string {
  return felder?.length ? ` · nur für alle, die ${felder.map((f) => `„${f}“`).join(" oder ")} sehen` : "";
}

export function zeileLesen(zeile: Zeile): Position {
  return { text: zeile.text.trim(), menge: zahlAus(zeile.menge), preis_cent: Math.round(zahlAus(zeile.preis) * 100) };
}

export function alsZeile(position: Position): Zeile {
  return {
    text: position.text,
    menge: position.menge.toLocaleString("de-DE"),
    preis: (position.preis_cent / 100).toLocaleString("de-DE", { minimumFractionDigits: 2 }),
  };
}

/** Die Zeilen, die ans Backend gehen: leere fallen weg, der Rest muss lesbar sein. */
export function positionenAus(zeilen: Zeile[]): { positionen: Position[]; fehler: string | null } {
  const voll = zeilen.filter((z) => z.text.trim() || z.preis.trim());
  const positionen = voll.map(zeileLesen);
  const falsch = positionen.findIndex((p) => !p.text || !Number.isFinite(p.menge) || p.menge <= 0 || !Number.isFinite(p.preis_cent));
  return { positionen, fehler: falsch >= 0 ? `Position ${falsch + 1} braucht eine Leistung, eine Menge und einen Preis.` : null };
}

/** Positionen im Formular: Leistung, Menge, Einzelpreis; die Summe rechnet mit. */
export function PositionenEingabe({ zeilen, aufZeilen, fehler }: { zeilen: Zeile[]; aufZeilen: (z: Zeile[]) => void; fehler?: string | null }) {
  const aendern = (i: number, teil: Partial<Zeile>) => aufZeilen(zeilen.map((z, j) => (j === i ? { ...z, ...teil } : z)));
  const summe = zeilen
    .map(zeileLesen)
    .filter((p) => Number.isFinite(p.menge) && Number.isFinite(p.preis_cent))
    .reduce((s, p) => s + Math.round(p.menge * p.preis_cent), 0);
  return (
    <div className="positionen" data-kennzeichen="positionen">
      {zeilen.map((zeile, i) => (
        <div className="positionen__zeile" key={i} data-kennzeichen="position">
          <Input
            aria-label={`Position ${i + 1}, Leistung`}
            placeholder="Leistung"
            value={zeile.text}
            maxLength={200}
            onChange={(e) => aendern(i, { text: e.target.value })}
          />
          <Input
            aria-label={`Position ${i + 1}, Menge`}
            placeholder="Menge"
            inputMode="decimal"
            value={zeile.menge}
            onChange={(e) => aendern(i, { menge: e.target.value })}
          />
          <Input
            aria-label={`Position ${i + 1}, Einzelpreis in Euro`}
            placeholder="Preis €"
            inputMode="decimal"
            value={zeile.preis}
            onChange={(e) => aendern(i, { preis: e.target.value })}
          />
          <Werkzeug
            symbol={<Icon symbol={Trash2} />}
            beschriftung={`Position ${i + 1} entfernen`}
            disabled={zeilen.length <= 1}
            onClick={() => aufZeilen(zeilen.filter((_, j) => j !== i))}
          />
        </div>
      ))}
      <div className="positionen__fuss">
        <Werkzeug
          symbol={<Icon symbol={Plus} />}
          beschriftung="Position hinzufügen"
          onClick={() => aufZeilen([...zeilen, { ...LEERE_ZEILE }])}
          data-kennzeichen="position-neu"
        />
        <span className="positionen__summe" data-kennzeichen="summe">
          Summe <strong>{euro(summe)}</strong>
        </span>
      </div>
      {fehler && (
        <p className="text-ui-sm text-foreground" role="alert">
          {fehler}
        </p>
      )}
    </div>
  );
}

/** Die Positionen eines Datensatzes als Tabelle mit Summe, aus der `Table` der Bibliothek. */
export function PositionenTabelle({ positionen }: { positionen: Position[] }) {
  if (!positionen.length) return <p className="text-ui-sm text-muted-foreground">Noch keine Position.</p>;
  const zahl = "text-right tabular-nums whitespace-nowrap";
  return (
    <Table data-kennzeichen="positionen-tabelle">
      <TableHeader>
        <TableRow>
          <TableHead>Leistung</TableHead>
          <TableHead className={zahl}>Menge</TableHead>
          <TableHead className={zahl}>Preis</TableHead>
          <TableHead className={zahl}>Betrag</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {positionen.map((p, i) => (
          <TableRow key={i}>
            <TableCell className="whitespace-normal">{p.text}</TableCell>
            <TableCell className={zahl}>{p.menge.toLocaleString("de-DE")}</TableCell>
            <TableCell className={zahl}>{euro(p.preis_cent)}</TableCell>
            <TableCell className={zahl}>{euro(Math.round(p.menge * p.preis_cent))}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={3} className="font-semibold">
            Summe
          </TableCell>
          <TableCell className={`${zahl} font-semibold`}>{euro(positionen.reduce((s, p) => s + Math.round(p.menge * p.preis_cent), 0))}</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}

/**
 * Die Auswahl aus der Liste, oben die drei zuletzt gewählten. „Zuletzt“ sagen die
 * Datensätze selbst: die jüngsten Vorgänge mit einer Auswahl.
 */
export function AuswahlFeld({
  id,
  auswahl,
  zuletzt,
  wert,
  aufWert,
}: {
  id: string;
  auswahl: Auswahl;
  zuletzt: string[];
  wert: string;
  aufWert: (wert: string) => void;
}) {
  const oben = zuletzt.filter((w) => auswahl.eintraege.some((e) => e.wert === w)).slice(0, 3);
  const moeglichkeiten = [
    ...oben.map((w) => {
      const eintrag = auswahl.eintraege.find((e) => e.wert === w)!;
      return { wert: eintrag.wert, name: eintrag.name, hinweis: "zuletzt gewählt" };
    }),
    ...auswahl.eintraege
      .filter((e) => !oben.includes(e.wert))
      .sort((a, b) => a.name.localeCompare(b.name, "de"))
      .map((e) => ({ wert: e.wert, name: e.name, hinweis: e.hinweis })),
  ];
  return (
    <Suchauswahl
      id={id}
      moeglichkeiten={moeglichkeiten}
      wert={wert}
      aufWert={aufWert}
      platzhalter={`${auswahl.titel} wählen`}
      suchPlatzhalter={`${auswahl.titel} suchen …`}
      leerText={`Kein Eintrag passt.`}
      className="w-full sm:w-80"
    />
  );
}

/** Fragt nach dem Satz, der als Grund am Datensatz steht. */
export function GrundDialog({ titel, frage, schliessen, bestaetigen }: { titel: string; frage: string; schliessen: () => void; bestaetigen: (satz: string) => void }) {
  const [satz, setSatz] = useState("");
  const [fehlt, setFehlt] = useState(false);
  const absenden = (e: React.FormEvent) => {
    e.preventDefault();
    if (!satz.trim()) {
      setFehlt(true);
      return;
    }
    bestaetigen(satz.trim());
  };
  return (
    <Dialogform offen beiSchliessen={schliessen} titel={titel} groesse="klein">
      <form onSubmit={absenden} noValidate className="flex flex-col gap-3" data-kennzeichen="grund">
        <Label htmlFor="grund">{frage}</Label>
        <Textarea id="grund" rows={3} value={satz} onChange={(e) => setSatz(e.target.value)} aria-invalid={fehlt || undefined} autoFocus />
        {fehlt && <p className="text-ui-sm text-foreground">Ein Satz genügt, damit die anderen wissen, woran es liegt.</p>}
        <div className="flex justify-end">
          <Hauptkapsel typ="absenden" kennzeichen="grund-ok">
            {titel}
          </Hauptkapsel>
        </div>
      </form>
    </Dialogform>
  );
}

/** Zuständig, Fälligkeit und, solange der Vorgang in Arbeit ist, Auswahl und Positionen ändern. */
function Bearbeiten({ vorgang, datensatz, auswahl, zuletzt, schliessen }: { vorgang: Vorgang; datensatz: Datensatz; auswahl: Auswahl | undefined; zuletzt: string[]; schliessen: () => void }) {
  const speichern = useSpeichern();
  const [zustaendig, setZustaendig] = useState(datensatz.zustaendig ?? "");
  const [faellig, setFaellig] = useState(datensatz.faellig ?? "");
  const [wahl, setWahl] = useState(datensatz.auswahl ?? "");
  const [zeilen, setZeilen] = useState<Zeile[]>(datensatz.positionen.length ? datensatz.positionen.map(alsZeile) : [{ ...LEERE_ZEILE }]);
  const [fehler, setFehler] = useState<string | null>(null);
  const inhalt = datensatz.darf.aendern;
  // Nur, was das Formular fragt oder was schon dasteht: ein Plan ohne Positionen bekommt hier keine.
  const felder = useFormular().data?.felder;
  const fragt = (name: string) => !felder || felder.some((f) => (f.name === name || f.typ === name) && f.sieht !== false && f.aendert !== false);
  const mitPositionen = fragt("positionen") || datensatz.positionen.length > 0;
  const mitZustaendig = fragt("zustaendig") || Boolean(datensatz.zustaendig);
  const mitFaellig = fragt("faellig") || Boolean(datensatz.faellig);

  const absenden = (e: React.FormEvent) => {
    e.preventDefault();
    const { positionen, fehler: falsch } = positionenAus(zeilen);
    if (inhalt && mitPositionen && falsch) {
      setFehler(falsch);
      return;
    }
    speichern.mutate(
      { vorgang: vorgang.id, ...(mitZustaendig ? { zustaendig } : {}), ...(mitFaellig ? { faellig: faellig || null } : {}), ...(inhalt && auswahl?.eintraege.length ? { auswahl: wahl || null } : {}), ...(inhalt && mitPositionen ? { positionen } : {}) },
      { onSuccess: schliessen }
    );
  };

  return (
    <Dialogform offen beiSchliessen={schliessen} titel={`Nr. ${vorgang.id} bearbeiten`} groesse="mittel" schliesstBeiKlickDaneben={false}>
      <form onSubmit={absenden} noValidate className="flex flex-col gap-4" data-kennzeichen="bearbeiten">
        {speichern.isError && (
          <Meldung art="fehler" titel="Nicht gespeichert">
            {speichern.error instanceof Error ? speichern.error.message : "Die App hat keine Verbindung zum Gerät."}
          </Meldung>
        )}
        {inhalt && auswahl && auswahl.eintraege.length > 0 && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="bearbeiten-auswahl">{auswahl.titel}</Label>
            <AuswahlFeld id="bearbeiten-auswahl" auswahl={auswahl} zuletzt={zuletzt} wert={wahl} aufWert={setWahl} />
          </div>
        )}
        {(mitZustaendig || mitFaellig) && (
          <div className="grid gap-4 sm:grid-cols-2">
            {mitZustaendig && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="bearbeiten-zustaendig">Zuständig</Label>
                <Input id="bearbeiten-zustaendig" value={zustaendig} maxLength={120} onChange={(e) => setZustaendig(e.target.value)} />
              </div>
            )}
            {mitFaellig && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="bearbeiten-faellig">Fällig am</Label>
                <Input id="bearbeiten-faellig" type="date" value={faellig} onChange={(e) => setFaellig(e.target.value)} />
              </div>
            )}
          </div>
        )}
        {inhalt && !mitPositionen ? null : inhalt ? (
          <div className="flex flex-col gap-2">
            <Label>Positionen</Label>
            <PositionenEingabe zeilen={zeilen} aufZeilen={setZeilen} fehler={fehler} />
          </div>
        ) : (
          <p className="text-ui-sm text-muted-foreground">Der Vorgang ist eingereicht; Auswahl und Positionen ändern sich nicht mehr.</p>
        )}
        <div className="flex justify-end">
          <Hauptkapsel typ="absenden" kennzeichen="speichern" gesperrt={speichern.isPending}>
            {speichern.isPending ? "Wird gespeichert …" : "Speichern"}
          </Hauptkapsel>
        </div>
      </form>
    </Dialogform>
  );
}

type Bereich = "daten" | "positionen" | "anhaenge" | "notizen";

/** Wie lange etwas her ist, kurz, für Notizen und Anhänge. */
function wann(iso: string): string {
  return zeitpunkt(iso);
}

export interface DatensatzBlattProps {
  vorgang: Vorgang | null;
  datensatz: Datensatz | null;
  stufen: Stufen;
  auswahl: Auswahl | undefined;
  /** Die zuletzt gewählten Werte der Liste, die jüngsten zuerst. */
  zuletzt: string[];
  /** Wen man in einer Notiz mit @ erwähnen kann. */
  personen: string[];
  /** Der Reiter „Daten“: Bezeichnung und Wert, aus `liste.tsx`. */
  daten: ReactNode;
  schliessen: () => void;
  /** In eine Stufe ziehen; eine Stufe daneben fragt vorher nach dem Grund. */
  verschieben: (stufe: Stufe) => void;
}

export function DatensatzBlatt({ vorgang, datensatz, stufen, auswahl, zuletzt, personen, daten, schliessen, verschieben }: DatensatzBlattProps) {
  const [bereich, setBereich] = useState<Bereich>("daten");
  const [bearbeiten, setBearbeiten] = useState(false);
  // Ein PDF ohne Art, von jemandem, der die Beträge sieht: er sagt, ob welche darin stehen (Fremdtest 11 nach K38).
  const [pdfFrage, setPdfFrage] = useState<File | null>(null);
  const [datei, setDatei] = useState<{ id: number; name: string; art: "pdf" | "bild" } | null>(null);
  // Das Blatt gleitet zu; bis dahin zeigt es den letzten Inhalt weiter, statt leer zu werden.
  const letzter = useRef<{ vorgang: Vorgang; datensatz: Datensatz } | null>(null);
  if (vorgang && datensatz) letzter.current = { vorgang, datensatz };
  const offenId = vorgang?.id ?? null;
  useEffect(() => {
    if (offenId !== null) setBereich("daten");
  }, [offenId]);
  const notizen = useNotizen(offenId);
  const anhaenge = useAnhaenge(offenId);
  const notieren = useNotieren(offenId ?? 0);
  const anhaengen = useAnhaengen(offenId ?? 0);
  // Den Reiter „Positionen“ gibt es nur, wenn das Formular Positionen hat (oder schon welche da sind).
  const formularDaten = useFormular().data;
  const formularFelder = formularDaten?.felder;
  // Die Anhänge, die der Plan nennt (Fotos, Frachtbrief): je einer mit eigenem Feld, und sie kommen auch dazu, während
  // entschieden wird (Fremdtests 13 und 14 nach K35).
  const planAnhaenge = (formularDaten?.anhaenge ?? []).filter((a) => a.aendert !== false);

  const geheimeBetraege = (formularFelder ?? []).some((f) => f.typ === "betrag" && f.eingeschraenkt && f.sieht !== false);
  const dazulegen = (neu: File) => {
    if (neu.type === "application/pdf" && geheimeBetraege) setPdfFrage(neu);
    else anhaengen.mutate({ datei: neu });
  };

  const x = letzter.current;
  if (!x) return null;
  const { vorgang: v, datensatz: d } = x;
  const iAblauf = stufen.ablauf.findIndex((s) => s.id === d.stufe);
  const neben = stufen.aus.find((s) => s.id === d.stufe);
  const erlaubt = (s: Stufe) => d.darf.nach.includes(s.id);
  const haupt =
    stufen.ablauf.find((s, i) => i > iAblauf && erlaubt(s)) ??
    (neben ? stufen.ablauf.find((s) => erlaubt(s)) : undefined);
  const daneben = stufen.aus.filter(erlaubt);
  // „Bearbeiten“ nur, wenn es dort etwas zu ändern gibt.
  const fragt = (name: string) => !formularFelder || formularFelder.some((f) => (f.name === name || f.typ === name) && f.sieht !== false && f.aendert !== false);
  const bearbeitbar =
    fragt("zustaendig") || fragt("faellig") || Boolean(d.zustaendig) || Boolean(d.faellig) || (d.darf.aendern && (fragt("positionen") || d.positionen.length > 0 || (auswahl?.eintraege.length ?? 0) > 0));
  const wartet = v.status === "wartet";

  const bereiche = [
    { id: "daten", titel: "Daten" },
    ...(!formularFelder || formularFelder.some((f) => f.typ === "positionen") || d.positionen.length ? [{ id: "positionen", titel: "Positionen", zahl: d.positionen.length }] : []),
    { id: "anhaenge", titel: "Anhänge", zahl: d.anhaenge },
    { id: "notizen", titel: "Notizen", zahl: d.notizen },
  ];

  // Der Knopf nennt die Stufe, wie das Board sie nennt („An „Prüfung“ geben“), nicht „Freigabe“ (Fremdtest 11 nach K34, Runde 4).
  // Aus der Klärung geht er neu an die Stufe, die Nein sagte, oder weiter; welche es ist, sagt der Hinweis (Fremdtest 12 nach K38, Runde 2).
  const hauptText = (s: Stufe) => (s.freigabe && neben?.klaerung ? "Neu einreichen" : s.freigabe ? `An „${s.name}“ geben` : neben ? "Wieder aufnehmen" : s.name);
  // Wartet der Vorgang, dann auf die Stufe, in deren Spalte er steht: die Freigabe oder eine spätere (Fremdtest 14 nach K35:
  // „wartet auf „Qualitätsleitung““, während die Geschäftsführerin entschied).
  const freigabeName = [...stufen.ablauf, ...stufen.aus].find((s) => s.id === d.stufe && (s.freigabe || s.wartet?.length))?.name ?? stufen.ablauf.find((s) => s.freigabe)?.name ?? "Freigabe";

  return (
    <>
      <Blatt
        offen={vorgang !== null}
        beiSchliessen={schliessen}
        oben={<span>{`Nr. ${v.id}${wartet ? ` · wartet auf „${freigabeName}“` : ""}`}</span>}
        titel={v.titel}
        beschreibung={[d.auswahl_name, d.summe_cent ? euro(d.summe_cent) : null].filter(Boolean).join(" · ") || undefined}
        breite="breit"
        kennzeichen="datensatz"
      >
        <div className="flex flex-col gap-4">
          <div className="ara-ds">
            <Stufenleiste stufen={stufen.ablauf.map((s) => s.name)} aktuell={iAblauf} aus={neben?.name} />
            <div className="ara-ds__aktionen">
              {haupt && (
                <Hauptkapsel onKlick={() => verschieben(haupt)} kennzeichen="haupt">
                  {hauptText(haupt)}
                </Hauptkapsel>
              )}
              {daneben.map((s) => (
                <Werkzeug
                  key={s.id}
                  symbol={<Icon symbol={s.abgelehnt ? Ban : CirclePause} />}
                  beschriftung={s.name}
                  onClick={() => verschieben(s)}
                  data-kennzeichen={`nach-${s.id}`}
                />
              ))}
              <span className="ara-ds__rechts">
                {bearbeitbar && <Werkzeug symbol={<Icon symbol={Pencil} />} beschriftung="Bearbeiten" onClick={() => setBearbeiten(true)} data-kennzeichen="bearbeiten" />}
              </span>
            </div>
          </div>

          <Reiter eintraege={bereiche} aktiv={bereich} onWaehlen={(id) => setBereich(id as Bereich)} beschriftung="Bereiche" />
          <div role="tabpanel" aria-labelledby={`ara-reiter-${bereich}`} data-kennzeichen={`bereich-${bereich}`}>
            {bereich === "daten" && daten}
            {bereich === "positionen" && <PositionenTabelle positionen={d.positionen} />}
            {bereich === "anhaenge" && (
              <>
                {anhaengen.isError && (
                  <Meldung art="fehler" titel="Nicht angehängt">
                    {anhaengen.error instanceof Error ? anhaengen.error.message : "Die App hat keine Verbindung zum Gerät."}
                  </Meldung>
                )}
                {planAnhaenge.length > 0 && (
                  <div className="flex flex-col gap-3" data-kennzeichen="plan-anhaenge">
                    {planAnhaenge.map((a) => {
                      const da = (anhaenge.data?.anhaenge ?? []).some((x) => x.name.toLowerCase().startsWith(`${a.bezeichnung.toLowerCase()}:`));
                      return (
                        <div key={a.name} className="flex flex-col gap-1">
                          <Label htmlFor={`anhang-${a.name}`}>
                            {a.bezeichnung}{" "}
                            <span className="text-ui-xs font-normal text-muted-foreground">{da ? "angehängt" : a.pflicht ? "Pflicht, fehlt noch" : a.vorEntscheidung ? "vor der Entscheidung nötig, fehlt noch" : "freiwillig"}</span>
                          </Label>
                          <Input
                            id={`anhang-${a.name}`}
                            type="file"
                            accept="image/*,application/pdf"
                            multiple
                            onChange={(e) => {
                              for (const datei of Array.from(e.target.files ?? [])) anhaengen.mutate({ datei, art: a.name });
                              e.target.value = "";
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
                <Anhaenge
                  kennzeichen="anhaenge"
                  anhaenge={(anhaenge.data?.anhaenge ?? []).map((a) => ({
                    id: String(a.id),
                    name: a.name,
                    art: a.typ === "application/pdf" ? "pdf" : a.typ.startsWith("image/") ? "bild" : "datei",
                    vorschau: a.typ.startsWith("image/") ? anhangAdresse(v.id, a.id) : undefined,
                    unterzeile: `${a.von} · ${wann(a.am)}${nurFuer(a.nur_fuer)}`,
                  }))}
                  beiOeffnen={(a) => setDatei({ id: Number(a.id), name: a.name, art: a.art === "pdf" ? "pdf" : "bild" })}
                  beiHinzufuegen={wartet && !planAnhaenge.length ? undefined : (liste) => liste[0] && dazulegen(liste[0])}
                  annehmen="image/*,application/pdf"
                  hinzufuegenText="Datei anhängen"
                  fotoText="Foto aufnehmen"
                  leerText={wartet && !planAnhaenge.length ? "Kein Anhang. Während der Freigabe kommt keiner dazu." : "Noch kein Anhang. Bild oder PDF bis 2 MB."}
                />
              </>
            )}
            {bereich === "notizen" && (
              <Notizen
                kennzeichen="notizen"
                notizen={(notizen.data ?? []).map((n) => ({ id: String(n.id), wer: n.von, wann: `${wann(n.am)}${nurFuer(n.nur_fuer)}`, text: n.text }))}
                personen={personen}
                beiSenden={async (text) => {
                  await notieren.mutateAsync(text);
                }}
                platzhalter="Notiz schreiben, @ erwähnt"
                sendenText="Senden"
                leerText="Noch keine Notiz."
                beschriftung="Notiz"
              />
            )}
          </div>
        </div>
      </Blatt>

      {bearbeiten && <Bearbeiten vorgang={v} datensatz={d} auswahl={auswahl} zuletzt={zuletzt} schliessen={() => setBearbeiten(false)} />}

      {pdfFrage && (
        <Dialogform offen beiSchliessen={() => setPdfFrage(null)} titel="Stehen Beträge in diesem PDF?" groesse="klein">
          <div className="flex flex-col gap-3" data-kennzeichen="pdf-frage">
            <p className="text-ui-sm">{pdfFrage.name}: Ein Kostenvoranschlag oder eine Rechnung liest nur, wer die Beträge sieht. Eine Anleitung oder ein Protokoll lesen alle mit dem Vorgang.</p>
            <div className="flex flex-wrap justify-end gap-2">
              <Knopf
                kennzeichen="pdf-fuer-alle"
                onKlick={() => {
                  anhaengen.mutate({ datei: pdfFrage, fuerAlle: true });
                  setPdfFrage(null);
                }}
              >
                Keine Beträge, für alle
              </Knopf>
              <Hauptkapsel
                kennzeichen="pdf-geschuetzt"
                onKlick={() => {
                  anhaengen.mutate({ datei: pdfFrage });
                  setPdfFrage(null);
                }}
              >
                Nur, wer Beträge sieht
              </Hauptkapsel>
            </div>
          </div>
        </Dialogform>
      )}

      {datei && (
        <Dialogform offen beiSchliessen={() => setDatei(null)} titel={datei.name} groesse="gross">
          <Dokumentanzeige quelle={anhangAdresse(v.id, datei.id)} art={datei.art} name={datei.name} hoehe="min(70dvh, 760px)" kennzeichen="anhang-anzeige" />
          <div className="flex justify-end pt-2">
            <a className="inline-flex items-center gap-1.5 text-ui-sm underline" href={anhangAdresse(v.id, datei.id)} download={datei.name}>
              <Icon symbol={Download} />
              Herunterladen
            </a>
          </div>
        </Dialogform>
      )}
    </>
  );
}
