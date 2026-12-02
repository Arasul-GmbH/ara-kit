/**
 * Die Formularseite: einen Vorgang anlegen.
 *
 * Sie ist aus `Formularseite` und `Feldgruppe` gebaut, den Mustern der
 * Bibliothek, und fragt, was eine Fach-App beim Anlegen braucht: worum es
 * geht, die Auswahl aus einer Liste (oben die drei zuletzt gewählten), die
 * Positionen mit ihrer Summe, wer zuständig ist und bis wann. Der Vorgang
 * entsteht im Entwurf; eingereicht wird er, wenn jemand ihn auf dem Board in
 * die Freigabe zieht.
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
import { Feldgruppe, Formularseite, Hauptkapsel, Icon, Input, Kopf, Label, Meldung, Textarea, Werkzeug } from "@marken";
import { useAnmeldung } from "../rahmen/anmeldung";
import { useEinreichen } from "../vorgaenge";
import { useAuswahl, useDatensaetze, useSpeichern } from "../datensaetze";
import { AuswahlFeld, LEERE_ZEILE, PositionenEingabe, positionenAus, type Zeile } from "./datensatz";

/** Das Wort neben einem Feldnamen: ob es sein muss oder sein darf. */
function Pflicht({ muss }: { muss: boolean }) {
  return <span className="text-ui-xs font-normal text-muted-foreground">{muss ? "Pflichtfeld" : "freiwillig"}</span>;
}

export function Neu() {
  const anmeldung = useAnmeldung();
  const [titel, setTitel] = useState("");
  const [text, setText] = useState("");
  const [wahl, setWahl] = useState("");
  const [zeilen, setZeilen] = useState<Zeile[]>([{ ...LEERE_ZEILE }, { ...LEERE_ZEILE }]);
  const [zustaendig, setZustaendig] = useState(anmeldung.nutzer ?? "");
  const [faellig, setFaellig] = useState("");
  const [versucht, setVersucht] = useState(false);
  const [zeilenFehler, setZeilenFehler] = useState<string | null>(null);
  const titelFeld = useRef<HTMLInputElement>(null);
  const einreichen = useEinreichen();
  const daten = useSpeichern();
  const auswahl = useAuswahl();
  const bisher = useDatensaetze();
  const weiter = useNavigate();
  const titelFehlt = versucht && !titel.trim();
  const laeuft = einreichen.isPending || daten.isPending;
  const zuletzt = [...(bisher.data ?? [])]
    .sort((a, b) => b.vorgang - a.vorgang)
    .map((d) => d.auswahl)
    .filter((w): w is string => Boolean(w));

  // Der Knopf ist nie grau, solange nichts läuft. Ein grauer Knopf sagt
  // nicht, warum; ein Klick darauf sagt es am Feld und setzt den Fokus hin.
  const absenden = (ereignis: React.FormEvent) => {
    ereignis.preventDefault();
    if (laeuft) return;
    if (!titel.trim()) {
      setVersucht(true);
      titelFeld.current?.focus();
      return;
    }
    const { positionen, fehler } = positionenAus(zeilen);
    setZeilenFehler(fehler);
    if (fehler) return;
    einreichen.mutate({ titel, text }, {
      onSuccess: ({ vorgang }) =>
        daten.mutate(
          { vorgang: vorgang.id, auswahl: wahl || null, positionen, zustaendig, faellig: faellig || null },
          // Auch wenn der Datensatz nicht ankam: der Vorgang ist da, und im Blatt lässt er sich nachtragen.
          { onSettled: () => weiter(`/?nr=${vorgang.id}`) }
        ),
    });
  };

  return (
    <>
      <Kopf
        titel="Neuer Vorgang"
        beschreibung={
          anmeldung.nutzer
            ? `Angelegt als ${anmeldung.nutzer}. Er beginnt im Entwurf.`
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
          <Feldgruppe titel="Worum es geht" beschreibung="Ein Satz, an dem man den Vorgang wiedererkennt.">
            <div className="flex flex-col gap-2">
              <Label htmlFor="titel">
                Titel <Pflicht muss />
              </Label>
              <Input
                id="titel"
                ref={titelFeld}
                value={titel}
                onChange={(e) => setTitel(e.target.value)}
                maxLength={200}
                aria-required="true"
                aria-invalid={titelFehlt || undefined}
                aria-describedby={titelFehlt ? "titel-fehlt" : undefined}
              />
              {titelFehlt && (
                // Der Satz in Textfarbe, das Zeichen in Rot: Rot als Text
                // hielte im hellen Thema keine 4,5:1.
                <p id="titel-fehlt" className="flex items-center gap-1.5 text-ui-sm text-foreground">
                  <Icon symbol={CircleAlert} className="text-destructive" />
                  Ohne Titel findet den Vorgang niemand wieder. Ein Satz genügt.
                </p>
              )}
            </div>
            {auswahl.data && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="auswahl">
                  {auswahl.data.titel} <Pflicht muss={false} />
                </Label>
                <AuswahlFeld id="auswahl" auswahl={auswahl.data} zuletzt={zuletzt} wert={wahl} aufWert={setWahl} />
              </div>
            )}
          </Feldgruppe>

          <Feldgruppe titel="Positionen" beschreibung="Leistung, Menge und Einzelpreis. Die Summe rechnet mit.">
            <PositionenEingabe zeilen={zeilen} aufZeilen={setZeilen} fehler={zeilenFehler} />
          </Feldgruppe>

          <Feldgruppe titel="Zuständig und Frist" beschreibung="Wer sich kümmert und bis wann.">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="zustaendig">
                  Zuständig <Pflicht muss={false} />
                </Label>
                <Input id="zustaendig" value={zustaendig} maxLength={120} onChange={(e) => setZustaendig(e.target.value)} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="faellig">
                  Fällig am <Pflicht muss={false} />
                </Label>
                <Input id="faellig" type="date" value={faellig} onChange={(e) => setFaellig(e.target.value)} />
              </div>
            </div>
          </Feldgruppe>

          <Feldgruppe titel="Was dazu zu sagen ist" beschreibung="Was der braucht, der entscheidet.">
            <div className="flex flex-col gap-2">
              <Label htmlFor="text">
                Beschreibung <Pflicht muss={false} />
              </Label>
              <Textarea id="text" value={text} onChange={(e) => setText(e.target.value)} rows={4} />
            </div>
          </Feldgruppe>

          <div className="flex justify-end">
            <Hauptkapsel typ="absenden" kennzeichen="einreichen" gesperrt={laeuft}>
              {einreichen.isPending ? "Wird angelegt …" : "Anlegen"}
            </Hauptkapsel>
          </div>
        </Formularseite>
      </form>
    </>
  );
}
