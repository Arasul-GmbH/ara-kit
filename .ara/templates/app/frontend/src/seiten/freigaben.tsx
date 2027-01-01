/**
 * Die Freigaben: was auf eine Entscheidung wartet, und die eine, die man gerade prüft.
 *
 * Sie ist das Muster `Freigabe` der Bibliothek. Die App zeichnet keine eigene
 * Fassung davon: Original links (zoombar), erkannte Felder rechts, was zu
 * prüfen ist oben mit „prüfen" und ohne Prozentzahl, ein Satz, was bisher
 * geschah, frühere Stufen zum Aufklappen, und nach der Entscheidung wieder die
 * Liste. Welche Felder ein Mensch ändern darf, erklärt der Flow
 * (`ergebnis.aenderbar` in `flows/freigabe.md`), nicht diese Seite; das Gerät
 * weist eine Änderung an einem anderen Feld ab.
 *
 * **Welche geöffnet ist, steht in der Adresse** (`?freigabe=17`), aus demselben
 * Grund wie bei den Vorgängen: ein Verweis bleibt einer, und die Wege der App
 * bleiben eine Ebene tief, wie es `basis.ts` verlangt. Das Gerät nutzt genau
 * diesen Verweis (`zeigt_freigaben` in `app.json`): ein Klick in „Für Sie"
 * öffnet die App mit `?freigabe=<nummer>`, `app.tsx` führt hierher. Die
 * Nummer bleibt beim Neuladen stehen; eine, die es nicht (mehr) gibt, zeigt die
 * Liste mit einem kurzen Hinweis.
 *
 * **Eine Weiche fragt nach einem Ausgang** (Kontrakt 16): statt „Bestätigen“ steht je Ausgang ein
 * Knopf („Labor“, „Praxis“), und der gewählte geht mit an das Gerät, mit der Begründung, wenn jemand eine schreibt
 * (Kontrakt 17). „Ablehnen“ steht nur daneben, wenn einer der Ausgänge ein Nein ist: wo es kein Nein gibt, gibt es
 * nichts abzulehnen (Marken 6.3.0). Ein ablehnender Ausgang wie „Zurückweisung“ ist ein Knopf wie die anderen.
 *
 * **Was bei einem anderen liegt, steht darunter.** Hat der Administrator eine
 * Standardperson gesetzt, entscheidet nur sie; wer im Kreis ist, sieht die
 * Freigabe dann unter „Bei anderen" und kann sie mit „Übernehmen" an sich
 * ziehen, etwa wenn die Standardperson im Urlaub ist.
 *
 * **Kennt die App eine Liste für ein Feld** (`feldlisten.ts`), etwa die Konten,
 * steht der Name des Vorschlags am Feld, ein Wert außerhalb der Liste wird
 * nicht freigegeben, und eine Änderung auf einen anderen Wert der Liste fragt
 * einmal nach. Handtest 06.10.2026: Porto auf Bürobedarf ging ohne Rückfrage.
 *
 * **Das Muster wirft nicht, diese Seite sagt, was schiefging.** Es lässt das
 * Feld offen und den Text stehen, wenn ein Aufruf scheitert; den Satz dazu
 * zeigt diese Seite.
 */

import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Freigabe, Knopf, Kopf, Liste, ListenEintrag, Meldung, Leerzustand, type FreigabeEintrag } from "@marken";
import { AsyncBoundary } from "../rahmen/async-boundary";
import { NeuLaden } from "../rahmen/neu-laden";
import { useAblehnen, useBeiAnderen, useBestaetigen, useFreigaben, useUebernehmen } from "../freigaben";
import { useDatensaetze } from "../datensaetze";
import { mitNamen, pruefen, useFeldlisten } from "../feldlisten";

/** Die Nummer des Vorgangs aus dem Titel der Freigabe („Vorgang 17 von anna“, so nennt ihn das Backend beim Start), oder `null`. */
function vorgangAus(titel: string): number | null {
  const m = /\bVorgang (\d+)\b/.exec(titel);
  return m ? Number(m[1]) : null;
}

export function Freigaben() {
  const [suche, setSuche] = useSearchParams();
  const freigaben = useFreigaben();
  const bestaetigen = useBestaetigen();
  const ablehnen = useAblehnen();
  const beiAnderen = useBeiAnderen();
  const uebernehmen = useUebernehmen();
  const listen = useFeldlisten().data ?? {};
  // Die Rückfrage, die schon einmal dastand: wer danach mit denselben Werten bestätigt, meint es.
  const [gesehen, setzeGesehen] = useState<string | null>(null);
  const [meldung, setzeMeldung] = useState<{ art: "erfolg" | "fehler" | "warnung"; text: string } | null>(null);
  const gewaehlt = suche.get("freigabe");
  // Was der Plan vor der Entscheidung verlangt und an dem geöffneten Fall noch fehlt: wer entscheidet, liest es, bevor er klickt.
  const datensaetze = useDatensaetze().data ?? [];
  const offene = freigaben.data?.find((eintrag) => String(eintrag.id) === gewaehlt);
  const nummer = offene ? vorgangAus(offene.titel) : null;
  const fehltNoch = nummer === null ? [] : (datensaetze.find((d) => d.vorgang === nummer)?.offen ?? []);

  const waehlen = (id: FreigabeEintrag["id"] | null) => {
    const naechste = new URLSearchParams(suche);
    if (id === null) naechste.delete("freigabe");
    else naechste.set("freigabe", String(id));
    setSuche(naechste);
  };

  const fehler = (text: unknown) =>
    setzeMeldung({ art: "fehler", text: text instanceof Error ? text.message : "Das hat nicht geklappt. Bitte erneut versuchen." });

  return (
    <>
      <Kopf
        titel="Freigaben"
        beschreibung="Was auf Ihre Entscheidung wartet."
        werkzeuge={<NeuLaden schluessel={["freigaben"]} />}
      />
      {meldung && (
        <Meldung art={meldung.art} kennzeichen="freigabe-meldung">
          {meldung.text}
        </Meldung>
      )}
      {gewaehlt && !meldung && freigaben.data && !freigaben.data.some((eintrag) => String(eintrag.id) === gewaehlt) && (
        <Meldung art="hinweis" kennzeichen="freigabe-unbekannt">
          Diese Freigabe gibt es nicht mehr, oder sie wartet nicht auf Sie. Hier steht, was auf Ihre Entscheidung wartet.
        </Meldung>
      )}
      {fehltNoch.length > 0 && (
        <Meldung art="hinweis" kennzeichen="freigabe-fehlt">
          Zu Vorgang {nummer} fehlt noch: {fehltNoch.join(", ")}. Eintragen oder anhängen lässt es sich in der Übersicht am Vorgang; ohne es geht er nach Ihrem Ja nicht weiter.
        </Meldung>
      )}
      <AsyncBoundary
        abfrage={freigaben}
        laedt="Die Freigaben werden geholt"
        fehlerTitel="Die Freigaben ließen sich nicht holen"
      >
        {(eintraege) => (
          <Freigabe
            // Was eilt, steht oben (das Backend schreibt „Eilig:“ vor den Titel); sonst bleibt die Reihenfolge des Geräts.
            eintraege={[...eintraege].sort((a, b) => Number(b.titel.startsWith("Eilig:")) - Number(a.titel.startsWith("Eilig:"))).map((eintrag) => mitNamen(eintrag, listen))}
            // Eine Adresse, die auf eine längst entschiedene Freigabe zeigt, führt zur Liste.
            gewaehlt={eintraege.some((eintrag) => String(eintrag.id) === gewaehlt) ? gewaehlt : null}
            beiWahl={waehlen}
            beiBestaetigen={async (eintrag, geaendert, ausgang, begruendung) => {
              setzeMeldung(null);
              // An einer Weiche ist die Begründung freiwillig (Kontrakt 17), aber wer als Nächstes entscheidet, stützt sich darauf: ohne sie
              // fragt die Seite einmal nach, ein zweiter Klick auf denselben Knopf entscheidet ohne (Fremdtests 11 nach K36, Runden 2 und 3).
              const ohneGrund = `ohne-grund:${eintrag.id}:${ausgang}`;
              if (ausgang && !String(begruendung ?? "").trim() && gesehen !== ohneGrund) {
                const wort = eintrag.ausgaenge?.find((a) => a.name === ausgang)?.bezeichnung ?? ausgang;
                const satz = `„${wort}“ ohne Begründung? Sie steht danach am Vorgang unter „Notizen“, und wer als Nächstes entscheidet, stützt sich darauf. Schreiben Sie sie dazu, oder klicken Sie noch einmal auf „${wort}“, um ohne zu entscheiden.`;
                setzeMeldung({ art: "warnung", text: satz });
                setzeGesehen(ohneGrund);
                throw new Error(satz);
              }
              const geprueft = pruefen(eintrag, geaendert, listen, gesehen);
              if (!geprueft.ok) {
                // Werfen hält das Feld offen und den Text stehen; der Satz steht oben.
                setzeMeldung({ art: geprueft.art === "fehlt" ? "fehler" : "warnung", text: geprueft.satz });
                if (geprueft.art === "rueckfrage") setzeGesehen(geprueft.schluessel);
                throw new Error(geprueft.satz);
              }
              setzeGesehen(null);
              try {
                await bestaetigen.mutateAsync({ id: eintrag.id, felder: geaendert, ausgang, begruendung });
                const anzahl = geaendert ? Object.keys(geaendert).length : 0;
                const wort = ausgang ? (eintrag.ausgaenge?.find((a) => a.name === ausgang)?.bezeichnung ?? ausgang) : null;
                setzeMeldung({
                  art: "erfolg",
                  text: `${wort ? `Entschieden: ${wort}` : "Freigegeben"}${anzahl ? `, ${anzahl === 1 ? "1 Feld" : `${anzahl} Felder`} geändert` : ""}.`,
                });
              } catch (grund) {
                fehler(grund);
                throw grund;
              }
            }}
            beiAblehnen={async (eintrag, grund) => {
              setzeMeldung(null);
              try {
                await ablehnen.mutateAsync({ id: eintrag.id, grund });
                setzeMeldung({ art: "erfolg", text: "Abgelehnt." });
              } catch (fehlerGrund) {
                fehler(fehlerGrund);
                throw fehlerGrund;
              }
            }}
            leer={
              <Leerzustand
                titel="Nichts wartet auf Ihre Entscheidung"
                beschreibung="Sobald ein Vorgang auf Sie wartet, steht er hier."
              />
            }
          />
        )}
      </AsyncBoundary>
      {!gewaehlt && beiAnderen.data && beiAnderen.data.length > 0 && (
        <Liste beschriftung="Bei anderen">
          {beiAnderen.data.map((eintrag) => (
            <ListenEintrag
              key={eintrag.id}
              titel={eintrag.titel}
              unterzeile={eintrag.liegtBei ? `Liegt bei ${eintrag.liegtBei}` : "Liegt bei allen"}
              kennzeichen="freigabe-bei-anderen"
              hinweis={
                <Knopf
                  gesperrt={uebernehmen.isPending}
                  onKlick={async () => {
                    setzeMeldung(null);
                    try {
                      await uebernehmen.mutateAsync(eintrag.id);
                      setzeMeldung({ art: "erfolg", text: "Übernommen. Die Freigabe liegt jetzt bei Ihnen." });
                    } catch (grund) {
                      fehler(grund);
                    }
                  }}
                >
                  Übernehmen
                </Knopf>
              }
            />
          ))}
        </Liste>
      )}
    </>
  );
}
