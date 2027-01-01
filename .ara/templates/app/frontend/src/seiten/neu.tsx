/**
 * Die Formularseite: einen Vorgang anlegen.
 *
 * Sie ist aus `Formularseite` und `Feldgruppe` gebaut, den Mustern der
 * Bibliothek, und **fragt, was der Plan unter „Felder je Formular“ nennt**:
 * die Felder kommen vom Backend (`kern/formular.json`, `GET api/formular`),
 * und die Datei entsteht aus dem Plan (`--plan-aktiv`, `--formular`). Wer ein
 * Feld will, schreibt es in den Plan, nicht in diese Seite. Ohne Plan sind es
 * die Felder der Vorlage: Titel, die Auswahl aus einer Liste (oben die drei
 * zuletzt gewählten), die Positionen mit ihrer Summe, wer zuständig ist und bis
 * wann. Der Vorgang entsteht im Entwurf; eingereicht wird er, wenn jemand ihn
 * auf dem Board in die Freigabe zieht, und erst, wenn jedes Pflichtfeld einen
 * Wert hat.
 *
 * Ein `form` bleibt es, und das ist mehr als eine Ansammlung von Eingaben: die
 * Eingabetaste im letzten Feld sendet ab, und der Browser bietet seine Hilfen
 * an. `Label` und `id` gehören zusammen, an jedem Feld. Neben dem Namen steht,
 * ob das Feld sein muss, und nicht erst, wenn es fehlt.
 *
 * **Angelegt wird in zwei Schritten**: erst der Vorgang (`useEinreichen`, wie
 * in jeder App aus der Vorlage), dann sein Datensatz. So bleibt das Anlegen
 * eines Vorgangs eine Sache, die auch ein Muster ersetzen kann (Mandanten),
 * und der Datensatz kommt trotzdem dazu.
 *
 * **Wer ihn anlegt, steht in keinem Feld.** Das sagt die Plattform, und die
 * App liest es aus `api/me`. Zuständig ist vorbelegt mit demselben Namen.
 */

import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, CircleAlert } from "@marken/symbole";
import { AsyncBoundary } from "../rahmen/async-boundary";
import { Feldgruppe, Formularseite, Hauptkapsel, Icon, Input, Kopf, Label, Meldung, Suchauswahl, Textarea, Werkzeug } from "@marken";
import { useAnmeldung } from "../rahmen/anmeldung";
import { useEinreichen } from "../vorgaenge";
import { anhangHochladen, useAuswahl, useDatensaetze, useSpeichern, useStufen, useVerschieben } from "../datensaetze";
import { EIGENE_PLAETZE, erstesFalsches, erstesLeeres, gruppiert, istPflicht, titelAus, useFormular, type Feld, type Formular } from "../formular";
import { AuswahlFeld, LEERE_ZEILE, PositionenEingabe, positionenAus, type Zeile } from "./datensatz";

/** Das Wort neben einem Feldnamen: ob es sein muss oder sein darf. */
function Pflicht({ muss }: { muss: boolean }) {
  return <span className="text-ui-xs font-normal text-muted-foreground">{muss ? "Pflichtfeld" : "freiwillig"}</span>;
}

/** Was unter einem Feld steht: die Hilfe, die Prüfregel und ein Beispiel aus dem Plan. */
function Hilfe({ feld }: { feld: Feld }) {
  // Bei einer Auswahl steht die Regel („eins aus: …“) schon in der Liste; dort nicht noch einmal als Satz.
  const regel = feld.typ === "auswahl" || feld.typ === "janein" ? null : feld.regel;
  const teile = [feld.hilfe, regel, feld.beispiel && feld.typ !== "auswahl" ? `Zum Beispiel: ${feld.beispiel}` : null].filter(Boolean);
  return teile.length ? <p className="text-ui-xs text-muted-foreground">{teile.join(" · ")}</p> : null;
}

/** Wo das Formular steht, solange die Felder geholt werden. */
export function Neu() {
  const formular = useFormular();
  return (
    <AsyncBoundary abfrage={formular} laedt="Das Formular wird geholt">
      {(daten: Formular) => <Formularseite_ formular={daten} />}
    </AsyncBoundary>
  );
}

function Formularseite_({ formular }: { formular: Formular }) {
  const anmeldung = useAnmeldung();
  // Was erst nach der Freigabe nachgetragen wird (`nachher`), steht hier nicht: wer einreicht, setzt es nicht selbst.
  // Was die Person nicht eintragen darf (`kern/sicht.mjs`), steht nicht in ihrem Formular; das Backend wiese es ab.
  const felder = formular.felder.filter((f) => !f.nachher && !f.nachNein && f.aendert !== false);
  const hat = (name: string) => felder.some((f) => f.name === name);
  const [werte, setWerte] = useState<Record<string, string>>(() => (hat("zustaendig") ? { zustaendig: anmeldung.nutzer ?? "" } : ({} as Record<string, string>)));
  const [zeilen, setZeilen] = useState<Zeile[]>([{ ...LEERE_ZEILE }, { ...LEERE_ZEILE }]);
  const [fehlt, setFehlt] = useState<string | null>(null);
  const [warum, setWarum] = useState<string | null>(null);
  const [zeilenFehler, setZeilenFehler] = useState<string | null>(null);
  // Die Dateien je Anhang des Plans (Fotos, Frachtbrief), und welcher Pflichtanhang fehlt (Fremdtests 13 und 14 nach K35:
  // „Neu“ hatte keinen Anhang, und eingereicht ließ sich keiner mehr anhängen).
  const planAnhaenge = (formular.anhaenge ?? []).filter((a) => a.aendert !== false);
  const [dateien, setDateien] = useState<Record<string, File[]>>({});
  const [anhangFehlt, setAnhangFehlt] = useState<string | null>(null);
  const [hochladen, setHochladen] = useState<string | null>(null);
  const feldRefs = useRef<Record<string, HTMLElement | null>>({});
  const einreichen = useEinreichen();
  const daten = useSpeichern();
  // Wer anlegt, gibt den Fall oft gleich in die erste Entscheidung (Fremdtest 12 nach K34: „die Technikerin bewertet jede Meldung“).
  const stufen = useStufen();
  const verschieben = useVerschieben();
  const freigabeStufe = stufen.data?.ablauf.find((s) => s.freigabe);
  const gleich = useRef(false);
  const auswahl = useAuswahl();
  const bisher = useDatensaetze();
  const weiter = useNavigate();
  const laeuft = einreichen.isPending || daten.isPending || verschieben.isPending || hochladen !== null;
  const zuletzt = [...(bisher.data ?? [])]
    .sort((a, b) => b.vorgang - a.vorgang)
    .map((d) => d.auswahl)
    .filter((w): w is string => Boolean(w));
  const setze = (name: string, wert: string) => setWerte((alt) => ({ ...alt, [name]: wert }));

  // Der Knopf ist nie grau, solange nichts läuft. Ein grauer Knopf sagt
  // nicht, warum; ein Klick darauf sagt es am Feld und setzt den Fokus hin.
  const absenden = (ereignis: React.FormEvent) => {
    ereignis.preventDefault();
    if (laeuft) return;
    const leer = erstesLeeres(felder, werte);
    const titel = titelAus(felder, werte);
    // Erst prüfen, dann anlegen: ein Wert außerhalb der Grenzen legte sonst einen leeren Vorgang an (Fremdtest D nach PR 140).
    const falsch = leer ? null : erstesFalsches(felder, werte);
    if (leer || !titel || falsch) {
      const feld = leer ?? falsch?.feld ?? felder[0];
      setFehlt(feld?.name ?? null);
      setWarum(falsch?.satz ?? null);
      if (feld) feldRefs.current[feld.name]?.focus();
      return;
    }
    setFehlt(null);
    setWarum(null);
    // Ein Pflichtanhang hält nur das Weitergeben an, nicht das Anlegen: angelegt lässt er sich im Datensatz nachreichen.
    const ohne = gleich.current ? planAnhaenge.find((a) => a.pflicht && !(dateien[a.name]?.length)) : undefined;
    setAnhangFehlt(ohne?.name ?? null);
    if (ohne) {
      feldRefs.current[`anhang-${ohne.name}`]?.focus();
      return;
    }
    const { positionen, fehler } = hat("positionen") ? positionenAus(zeilen) : { positionen: [], fehler: null };
    setZeilenFehler(fehler);
    if (fehler) return;
    const angaben = Object.fromEntries(felder.filter((f) => !EIGENE_PLAETZE.includes(f.name)).map((f) => [f.name, werte[f.name] ?? ""]));
    const text = werte.text ?? "";
    einreichen.mutate({ titel, text }, {
      onSuccess: ({ vorgang }) =>
        daten.mutate(
          {
            vorgang: vorgang.id,
            ...(hat("auswahl") ? { auswahl: werte.auswahl || null } : {}),
            ...(hat("positionen") ? { positionen } : {}),
            ...(hat("zustaendig") ? { zustaendig: werte.zustaendig ?? "" } : {}),
            ...(hat("faellig") ? { faellig: werte.faellig || null } : {}),
            angaben,
          },
          // Auch wenn der Datensatz nicht ankam: der Vorgang ist da, und im Blatt lässt er sich nachtragen.
          {
            onSettled: async () => {
              // Erst die Anhänge, dann weitergeben: wer entscheidet, sieht Fotos und Frachtbrief schon in der Freigabe.
              const fehlgeschlagen: string[] = [];
              for (const a of planAnhaenge) {
                for (const datei of dateien[a.name] ?? []) {
                  setHochladen(`${a.bezeichnung}: ${datei.name}`);
                  try {
                    await anhangHochladen(vorgang.id, datei, a.name);
                  } catch {
                    fehlgeschlagen.push(datei.name);
                  }
                }
              }
              setHochladen(null);
              if (gleich.current && freigabeStufe && !fehlgeschlagen.length) {
                verschieben.mutate({ vorgang: vorgang.id, stufe: freigabeStufe.id }, { onSettled: () => weiter(`/?nr=${vorgang.id}`) });
              } else {
                weiter(`/?nr=${vorgang.id}`);
              }
            },
          }
        ),
    });
  };

  // Ein Feld nach seinem Typ. Die Liste der Vorlage und die Positionen haben ihre eigenen Bausteine.
  // Eine Funktion und kein Baustein: ein Baustein, der hier drin entstünde, wäre bei jedem Tastendruck
  // ein neuer, und das Feld verlöre den Fokus.
  const eingabeFuer = (feld: Feld) => {
    const id = `feld-${feld.name}`;
    const wert = werte[feld.name] ?? "";
    const falsch = fehlt === feld.name;
    const gemeinsam = {
      id,
      "aria-required": istPflicht(feld, werte) ? ("true" as const) : undefined,
      "aria-invalid": falsch || undefined,
      "aria-describedby": falsch ? `${id}-fehlt` : undefined,
    };
    const ref = (el: HTMLElement | null) => {
      feldRefs.current[feld.name] = el;
    };
    let eingabe: React.ReactNode;
    if (feld.typ === "positionen") {
      return <PositionenEingabe zeilen={zeilen} aufZeilen={setZeilen} fehler={zeilenFehler} />;
    }
    if (feld.typ === "liste") {
      if (!auswahl.data) return null;
      eingabe = <AuswahlFeld id={id} auswahl={auswahl.data} zuletzt={zuletzt} wert={wert} aufWert={(w) => setze(feld.name, w)} />;
    } else if (feld.typ === "auswahl" || feld.typ === "janein") {
      const moeglichkeiten = (feld.typ === "janein" ? ["ja", "nein"] : feld.werte ?? []).map((w) => ({ wert: w, name: w }));
      eingabe = (
        <Suchauswahl id={id} moeglichkeiten={moeglichkeiten} wert={wert} aufWert={(w) => setze(feld.name, w)} platzhalter={`${feld.bezeichnung} wählen`} className="w-full sm:w-80" />
      );
    } else if (feld.typ === "langtext") {
      eingabe = <Textarea {...gemeinsam} ref={ref} value={wert} onChange={(e) => setze(feld.name, e.target.value)} rows={4} />;
    } else {
      const art = { datum: "date", email: "email", telefon: "tel", zahl: "text", betrag: "text" }[feld.typ as string] ?? "text";
      const modus = feld.typ === "zahl" || feld.typ === "betrag" ? ("decimal" as const) : undefined;
      eingabe = (
        <Input
          {...gemeinsam}
          ref={ref}
          type={art}
          inputMode={modus}
          value={wert}
          maxLength={feld.maxLaenge ?? (feld.typ === "text" ? 200 : undefined)}
          placeholder={feld.typ === "betrag" ? "0,00 €" : undefined}
          onChange={(e) => setze(feld.name, e.target.value)}
        />
      );
    }
    return (
      <div className="flex flex-col gap-2">
        <Label htmlFor={id}>
          {feld.name === "auswahl" && auswahl.data ? auswahl.data.titel : feld.bezeichnung} <Pflicht muss={istPflicht(feld, werte)} />
        </Label>
        {eingabe}
        <Hilfe feld={feld} />
        {falsch && (
          // Der Satz in Textfarbe, das Zeichen in Rot: Rot als Text
          // hielte im hellen Thema keine 4,5:1.
          <p id={`${id}-fehlt`} className="flex items-center gap-1.5 text-ui-sm text-foreground">
            <Icon symbol={CircleAlert} className="text-destructive" />
            {warum ?? `${feld.bezeichnung} fehlt noch. Ohne diese Angabe geht der Vorgang nicht in die Freigabe.`}
          </p>
        )}
      </div>
    );
  };

  return (
    <>
      <Kopf
        titel={formular.titel}
        beschreibung={
          anmeldung.nutzer
            ? `Angelegt als ${anmeldung.nutzer}. Er beginnt im Entwurf${freigabeStufe ? `, oder gleich bei „${freigabeStufe.name}“` : ""}.`
            : "Das Gerät nennt keinen Namen für diese Sitzung."
        }
        werkzeuge={
          <Werkzeug
            symbol={<Icon symbol={ArrowLeft} />}
            beschriftung="Zurück zur Übersicht"
            onClick={() => weiter("/")}
            data-kennzeichen="zurueck"
          />
        }
      />

      {einreichen.isError && (
        <Meldung art="fehler" titel="Der Vorgang ist nicht angekommen">
          {einreichen.error instanceof Error ? einreichen.error.message : "Die App hat keine Verbindung zum Gerät."}{" "}
          Was eingetragen ist, steht noch da; Anlegen versucht es noch einmal.
        </Meldung>
      )}

      {/* `noValidate`: die Meldung steht am Feld in den Worten der App und
          nicht als Blase des Browsers, die bei jedem anders aussieht. */}
      <form onSubmit={absenden} noValidate>
        <Formularseite>
          {gruppiert(felder).map((gruppe) => (
            <Feldgruppe key={gruppe.titel} titel={gruppe.titel} beschreibung={gruppe.felder.length === 1 ? gruppe.felder[0]?.hilfe : undefined}>
              <div className="flex flex-col gap-4">
                {gruppe.felder.map((feld) => (
                  <div key={feld.name}>{eingabeFuer(feld)}</div>
                ))}
              </div>
            </Feldgruppe>
          ))}

          {planAnhaenge.length > 0 && (
            <Feldgruppe titel="Anhänge" beschreibung="Bild oder PDF bis 2 MB. Was erst später da ist, kommt im Datensatz unter „Anhänge“ dazu, auch während entschieden wird.">
              <div className="flex flex-col gap-4">
                {planAnhaenge.map((a) => {
                  const id = `anhang-${a.name}`;
                  const falsch = anhangFehlt === a.name;
                  return (
                    <div key={a.name} className="flex flex-col gap-2">
                      <Label htmlFor={id}>
                        {a.bezeichnung} <Pflicht muss={Boolean(a.pflicht)} />
                      </Label>
                      <Input
                        id={id}
                        ref={(el: HTMLElement | null) => {
                          feldRefs.current[id] = el;
                        }}
                        type="file"
                        accept="image/*,application/pdf"
                        multiple
                        aria-invalid={falsch || undefined}
                        aria-describedby={falsch ? `${id}-fehlt` : undefined}
                        onChange={(e) => {
                          const liste = Array.from(e.target.files ?? []);
                          setDateien((alt) => ({ ...alt, [a.name]: liste }));
                        }}
                      />
                      {a.beispiel && <p className="text-ui-xs text-muted-foreground">{`Zum Beispiel: ${a.beispiel}`}</p>}
                      {falsch && (
                        <p id={`${id}-fehlt`} className="flex items-center gap-1.5 text-ui-sm text-foreground">
                          <Icon symbol={CircleAlert} className="text-destructive" />
                          {`${a.bezeichnung} fehlt noch. Ohne diesen Anhang geht der Vorgang nicht an „${freigabeStufe?.name ?? "die Freigabe"}“; „Anlegen“ legt ihn im Entwurf an.`}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </Feldgruppe>
          )}
          {hochladen && <Meldung art="hinweis">{`Wird angehängt: ${hochladen}`}</Meldung>}

          <div className="flex justify-end gap-3">
            <Hauptkapsel typ="absenden" kennzeichen="einreichen" gesperrt={laeuft} onKlick={() => (gleich.current = false)}>
              {einreichen.isPending ? "Wird angelegt …" : "Anlegen"}
            </Hauptkapsel>
            {freigabeStufe && (
              <Hauptkapsel typ="absenden" kennzeichen="anlegen-und-einreichen" gesperrt={laeuft} onKlick={() => (gleich.current = true)}>
                {laeuft && gleich.current ? "Wird angelegt …" : `Anlegen und an „${freigabeStufe.name}“ geben`}
              </Hauptkapsel>
            )}
          </div>
        </Formularseite>
      </form>
    </>
  );
}
