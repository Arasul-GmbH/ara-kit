/**
 * Muster Mandanten: die Verwaltungsseite, und die Auswahl des Mandanten beim
 * Einreichen.
 *
 * Liegt in einer App aus der Vorlage unter `frontend/src/seiten/mandanten.tsx`.
 * Eingehängt wird sie mit `app.mjs --add-pattern clients`: ein Weg in `app.tsx` und ein
 * Eintrag in `rahmen/seitenleiste.tsx`, der nur für die Verwaltung dasteht:
 *
 *   <Route path="/mandanten" element={<Mandanten />} />
 *
 *   const { data } = useMandanten();
 *   ...(data?.verwaltung
 *     ? [{ titel: "Verwaltung", eintraege: [{ kennung: "weg-mandanten", name: "Mandanten", symbol: <UsersIcon />,
 *           aktiv: ort.pathname === "/mandanten", aufKlick: () => gehe("/mandanten") }] }]
 *     : [])
 *
 * In `seiten/neu.tsx` kommt `MandantWahl` als erste Feldgruppe dazu, und
 * `useAnlegenBeiMandant` aus `../mandanten` ersetzt `useEinreichen`. Der
 * Knopf heißt dann „Anlegen": der Vorgang entsteht in Arbeit.
 *
 *   const [mandant, setMandant] = useState("");
 *   const einreichen = useAnlegenBeiMandant();
 *   ...
 *   einreichen.mutate({ titel, text, mandant: Number(mandant) }, { onSuccess: () => weiter("/") });
 *   ...
 *   <MandantWahl wert={mandant} aufWert={setMandant} />
 *
 * Eingereicht wird in den Einzelheiten, in `Angaben` von `seiten/liste.tsx`:
 *
 *   import { VorgangEinreichen } from "./mandanten";
 *   ...
 *   <VorgangEinreichen vorgang={vorgang} />
 *
 * **Wer die Seite sieht, sagt das Backend.** Sie fragt `api/zuordnungen` nur,
 * wenn `api/mandanten` die Verwaltung bestätigt. Ruft jemand sie über die
 * Adresse auf, steht ein Satz da und keine Liste: das Backend hätte ohnehin
 * mit 403 geantwortet.
 *
 * **Zugeordnet wird aus den gesehenen Konten, oder vorgemerkt.** Die App kann
 * die Konten des Geräts nicht auflisten. Wer sie schon geöffnet hat, steht zur
 * Wahl; wer noch nie da war, wird mit seinem Kontonamen vorgemerkt und steht
 * in der Liste als „noch nie geöffnet", bis er kommt. Ein Tippfehler fällt dort
 * auf.
 *
 * **Gibt es genau einen Mandanten, ist er gewählt.** Niemand wählt aus einer
 * Liste mit einem Eintrag (Handtest 06.10.2026).
 *
 * **Die Knöpfe bleiben aktiv, solange nichts läuft.** Fehlt ein Feld, sagt ein
 * Klick am Feld, was fehlt, und setzt den Fokus hin, wie in `seiten/neu.tsx`.
 * Ein grauer Knopf sagt nicht, warum. **Ein Satz steht im Inhalt einer Karte**,
 * nicht in ihrem `hinweis`: der trägt ein paar Wörter und nimmt bei 390 px
 * sonst dem Titel den Platz. **Angeredet wird wie am Gerät**, mit Sie oder
 * ohne Anrede.
 */

import { useEffect, useState, type ReactNode } from "react";
import { CircleAlert } from "@marken/symbole";
import {
  Button,
  Checkbox,
  Datenliste,
  Feldgruppe,
  Icon,
  Input,
  Karte,
  Kopf,
  Label,
  Meldung,
  Suchauswahl,
  type Spalte,
} from "@marken";
import { AsyncBoundary } from "../rahmen/async-boundary";
import { NeuLaden } from "../rahmen/neu-laden";
import {
  useLoesen,
  useMandantAnlegen,
  useMandanten,
  useVerwaltung,
  useVorgangEinreichen,
  useZuordnen,
  type Konto,
  type Mandant,
  type Zuordnung,
} from "../mandanten";
import { zeitpunkt, type Vorgang } from "../vorgaenge";
import { WORT, akten, er, gross, mit, neu } from "../akte";

/** Der Satz zu einem Fehler der Schnittstelle, oder ein allgemeiner. */
function satz(fehler: unknown): string {
  return fehler instanceof Error ? fehler.message : "Die App hat keine Verbindung zum Gerät.";
}

/**
 * Was an einem Feld fehlt, direkt darunter. Der Satz in Textfarbe, das
 * Zeichen in Rot: Rot als Text hielte im hellen Thema keine 4,5:1.
 */
function Fehlt({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="flex items-center gap-1.5 text-ui-sm text-foreground">
      <Icon symbol={CircleAlert} className="text-destructive" />
      {children}
    </p>
  );
}

/**
 * Die Auswahl des Mandanten für ein Formular. Sie zeigt nur, was dieser Mensch
 * sieht; ein fremder Mandant steht nicht zur Wahl, und schickte ihn jemand von
 * Hand, antwortete das Backend mit 404.
 */
export function MandantWahl({ wert, aufWert }: { wert: string; aufWert: (wert: string) => void }) {
  const abfrage = useMandanten();
  const liste = abfrage.data?.mandanten ?? [];
  const einziger = liste.length === 1 && liste[0] ? String(liste[0].id) : null;
  useEffect(() => {
    if (einziger && !wert) aufWert(einziger);
  }, [einziger, wert, aufWert]);
  const anlegen = useMandantAnlegen();
  const [name, setName] = useState("");
  const neue = () => {
    if (name.trim()) anlegen.mutate(name.trim(), { onSuccess: ({ mandant }) => (setName(""), aufWert(String(mandant.id))) });
  };
  return (
    <Feldgruppe titel={WORT.einzahl} beschreibung="Wozu der Vorgang gehört. Ihn sehen die Zugeordneten, wer eine Stufe entscheidet und wer laut Plan alles sieht.">
      <AsyncBoundary abfrage={abfrage} laedt={`${WORT.mehrzahl} werden geholt`}>
        {({ mandanten }) =>
          mandanten.length ? (
            <div className="flex flex-col gap-2">
              <Label htmlFor="mandant">{WORT.einzahl}</Label>
              <Suchauswahl
                id="mandant"
                moeglichkeiten={mandanten.map((m) => ({ wert: String(m.id), name: m.name }))}
                wert={wert}
                aufWert={aufWert}
                platzhalter={`${WORT.einzahl} wählen`}
              />
            </div>
          ) : (
            <Meldung art="hinweis" titel={`Noch ${mit("kein")} zugeordnet`}>
              Das macht die Verwaltung dieser App. Danach steht {er()} hier.
            </Meldung>
          )
        }
      </AsyncBoundary>
      {abfrage.data?.darf_anlegen && (
        <div className="mt-3 flex flex-col gap-2">
          <Label htmlFor="mandant-neu">{`${neu()}, falls ${er()} fehlt`}</Label>
          <div className="flex gap-2">
            <Input
              id="mandant-neu"
              value={name}
              maxLength={120}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                // Enter legt hier die Akte an und schickt nicht das ganze Formular ab.
                if (e.key !== "Enter") return;
                e.preventDefault();
                neue();
              }}
            />
            <Button type="button" variant="outline" disabled={anlegen.isPending} onClick={neue} data-kennzeichen="mandant-anlegen-hier">
              Anlegen
            </Button>
          </div>
          {anlegen.isError && <p className="text-ui-sm">{satz(anlegen.error)}</p>}
        </div>
      )}
    </Feldgruppe>
  );
}

/**
 * Einreichen, solange der Vorgang in Arbeit ist. Fehlt noch etwas, steht der
 * Satz des Backends da, und der Vorgang bleibt in Arbeit. Danach verschwindet
 * der Knopf: was eingereicht ist, ändert sich nicht mehr.
 */
export function VorgangEinreichen({ vorgang }: { vorgang: Vorgang }) {
  const einreichen = useVorgangEinreichen(vorgang.id);
  // In der Klärung steht „Neu einreichen“ schon bei den Angaben: zwei Knöpfe für dasselbe wären einer zu viel.
  if (vorgang.status !== "in arbeit" || vorgang.hinweis) return null;
  return (
    <div className="flex flex-col gap-2" data-kennzeichen="einreichen">
      {einreichen.isError && (
        <Meldung art="hinweis" titel="Noch nicht eingereicht">
          {satz(einreichen.error)}
        </Meldung>
      )}
      <Button variant="solid" className="self-end" disabled={einreichen.isPending} onClick={() => einreichen.mutate()}>
        {einreichen.isPending ? "Wird eingereicht …" : "Einreichen"}
      </Button>
    </div>
  );
}

function Verwalten({
  mandanten,
  konten,
  zuordnungen,
  alleSehen,
}: {
  mandanten: Mandant[];
  konten: Konto[];
  zuordnungen: Zuordnung[];
  alleSehen?: boolean;
}) {
  const [name, setName] = useState("");
  const [konto, setKonto] = useState("");
  const [neuesKonto, setNeuesKonto] = useState("");
  const [mandant, setMandant] = useState("");
  const [entscheidet, setEntscheidet] = useState(false);
  const [nameVersucht, setNameVersucht] = useState(false);
  const [zuordnenVersucht, setZuordnenVersucht] = useState(false);
  const nameFehlt = nameVersucht && !name.trim();
  const gewaehlt = neuesKonto.trim() || konto;
  const kontoFehlt = zuordnenVersucht && !gewaehlt;
  const mandantFehlt = zuordnenVersucht && !mandant;
  const anlegen = useMandantAnlegen();
  const zuordnen = useZuordnen();
  const loesen = useLoesen();
  const nameVon = new Map(mandanten.map((m) => [m.id, m.name]));

  const spaltenZuordnung: ReadonlyArray<Spalte<Zuordnung>> = [
    {
      schluessel: "benutzer",
      titel: "Konto",
      zelle: (z) => (z.vorgemerkt ? `${z.benutzer} (noch nie geöffnet)` : z.benutzer),
      wert: (z) => z.benutzer,
    },
    { schluessel: "mandant", titel: WORT.einzahl, zelle: (z) => nameVon.get(z.mandant) ?? z.mandant, wert: (z) => nameVon.get(z.mandant) ?? "" },
    {
      schluessel: "entscheidet",
      titel: "Darf",
      zelle: (z) => (
        // Umschalten ist dieselbe Zuordnung noch einmal, mit der anderen Angabe.
        <Button
          variant="ghost"
          disabled={zuordnen.isPending}
          onClick={() => zuordnen.mutate({ benutzer: z.benutzer, mandant: z.mandant, entscheidet: !z.entscheidet })}
          title={z.entscheidet ? "Nur noch sehen lassen" : "Entscheiden lassen"}
          data-kennzeichen="entscheidet"
        >
          {z.entscheidet ? "sieht und entscheidet" : "sieht"}
        </Button>
      ),
      wert: (z) => (z.entscheidet ? "entscheidet" : "sieht"),
    },
    { schluessel: "seit", titel: "Seit", zelle: (z) => `${zeitpunkt(z.seit)}, von ${z.zugeordnet_von}`, wert: (z) => z.seit },
    {
      schluessel: "loesen",
      titel: "",
      ausrichtung: "rechts",
      zelle: (z) => (
        <Button
          variant="ghost"
          disabled={loesen.isPending}
          onClick={() => loesen.mutate({ benutzer: z.benutzer, mandant: z.mandant })}
          data-kennzeichen="loesen"
        >
          Lösen
        </Button>
      ),
    },
  ];

  const spaltenKonto: ReadonlyArray<Spalte<Konto>> = [
    { schluessel: "benutzer", titel: "Konto", zelle: (k) => k.benutzer, wert: (k) => k.benutzer },
    { schluessel: "zuerst", titel: "Zuerst gesehen", zelle: (k) => zeitpunkt(k.zuerst), wert: (k) => k.zuerst },
    { schluessel: "zuletzt", titel: "Zuletzt gesehen", zelle: (k) => zeitpunkt(k.zuletzt), wert: (k) => k.zuletzt },
  ];

  const fehler = anlegen.error ?? zuordnen.error ?? loesen.error;

  return (
    <>
      {fehler && (
        <Meldung art="fehler" titel="Das ging nicht">
          {satz(fehler)}
        </Meldung>
      )}

      {alleSehen && (
        <Meldung art="hinweis" titel={`Die Verwaltung sieht alle ${akten()}`}>
          Wer die Rolle der Verwaltung hat, sieht alle {akten()}, ohne zugeordnet zu sein. Entscheiden darf trotzdem nur,
          wer bei {mit("ein", "dat")} als Entscheider markiert ist.
        </Meldung>
      )}

      <Karte titel={neu()} kennzeichen="mandant-neu">
        <form
          className="flex flex-col gap-2"
          onSubmit={(ereignis) => {
            ereignis.preventDefault();
            if (anlegen.isPending) return;
            if (!name.trim()) {
              setNameVersucht(true);
              document.getElementById("mandant-name")?.focus();
              return;
            }
            anlegen.mutate(name, {
              onSuccess: () => {
                setName("");
                setNameVersucht(false);
              },
            });
          }}
          noValidate
        >
          <Label htmlFor="mandant-name">Name</Label>
          <Input
            id="mandant-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
            aria-required="true"
            aria-invalid={nameFehlt || undefined}
            aria-describedby={nameFehlt ? "mandant-name-fehlt" : undefined}
          />
          {nameFehlt && <Fehlt id="mandant-name-fehlt">{`Ohne Namen gibt es ${mit("kein", "akk")}.`}</Fehlt>}
          <div className="flex justify-end">
            <Button type="submit" variant="solid" disabled={anlegen.isPending} data-kennzeichen="mandant-anlegen">
              Anlegen
            </Button>
          </div>
        </form>
      </Karte>

      <Karte titel="Zuordnen" kennzeichen="zuordnen">
        <div className="flex flex-col gap-2">
          <p className="text-ui-sm text-muted-foreground">
            Zur Wahl steht, wer die App schon einmal geöffnet hat. Wer noch nie da war, wird mit dem Namen seines Kontos
            vorgemerkt und sieht seine {akten()} beim ersten Öffnen. Sehen heißt nicht entscheiden: freigeben darf nur,
            wer als Entscheider markiert ist.
          </p>
          <Label htmlFor="zuordnen-konto">Konto</Label>
          <Suchauswahl
            id="zuordnen-konto"
            moeglichkeiten={konten.map((k) => ({ wert: k.benutzer, name: k.benutzer, hinweis: `zuletzt ${zeitpunkt(k.zuletzt)}` }))}
            wert={konto}
            aufWert={setKonto}
            platzhalter="Konto wählen"
          />
          <Label htmlFor="zuordnen-neu">Oder ein Konto, das die App noch nicht geöffnet hat</Label>
          <Input
            id="zuordnen-neu"
            value={neuesKonto}
            onChange={(e) => setNeuesKonto(e.target.value)}
            maxLength={100}
            autoComplete="off"
            placeholder="Name des Kontos, genau wie am Gerät"
          />
          {kontoFehlt && <Fehlt id="zuordnen-konto-fehlt">Welches Konto? Eines wählen oder den Namen eintragen.</Fehlt>}
          <Label htmlFor="zuordnen-mandant">{WORT.einzahl}</Label>
          <Suchauswahl
            id="zuordnen-mandant"
            moeglichkeiten={mandanten.map((m) => ({ wert: String(m.id), name: m.name }))}
            wert={mandant}
            aufWert={setMandant}
            platzhalter={`${WORT.einzahl} wählen`}
          />
          {mandantFehlt && <Fehlt id="zuordnen-mandant-fehlt">{`${gross(mit("welch"))}? Bitte wählen.`}</Fehlt>}
          <div className="flex items-center gap-2">
            <Checkbox id="zuordnen-entscheidet" checked={entscheidet} onCheckedChange={(wert) => setEntscheidet(wert === true)} />
            <Label htmlFor="zuordnen-entscheidet">{`Entscheidet über die Vorgänge ${mit("dies", "gen")}`}</Label>
          </div>
          <div className="flex justify-end">
            <Button
              variant="solid"
              disabled={zuordnen.isPending}
              onClick={() => {
                if (!gewaehlt || !mandant) {
                  setZuordnenVersucht(true);
                  document.getElementById(gewaehlt ? "zuordnen-mandant" : "zuordnen-konto")?.focus();
                  return;
                }
                zuordnen.mutate(
                  { benutzer: gewaehlt, mandant: Number(mandant), entscheidet },
                  {
                    onSuccess: () => {
                      setZuordnenVersucht(false);
                      setNeuesKonto("");
                    },
                  }
                );
              }}
              data-kennzeichen="zuordnen"
            >
              Zuordnen
            </Button>
          </div>
        </div>
      </Karte>

      <Datenliste
        daten={zuordnungen}
        spalten={spaltenZuordnung}
        kennung={(z) => `${z.benutzer}-${z.mandant}`}
        beschriftung={`Zuordnungen: ${zuordnungen.length}`}
        filter
        filterPlatzhalter="In den Zuordnungen suchen …"
        leer={{ titel: "Noch niemand ist zugeordnet." }}
      />

      <Datenliste
        daten={konten}
        spalten={spaltenKonto}
        kennung={(k) => k.benutzer}
        beschriftung={`Gesehene Konten: ${konten.length}`}
        leer={{ titel: "Noch hat niemand die App geöffnet." }}
      />
    </>
  );
}

export function Mandanten() {
  const uebersicht = useMandanten();
  const verwaltung = useVerwaltung(uebersicht.data?.verwaltung === true);

  return (
    <>
      <Kopf
        titel={WORT.mehrzahl}
        beschreibung={`Wer ${mit("welch", "akk")} sieht und über die Vorgänge entscheidet.`}
        werkzeuge={<NeuLaden schluessel={["mandanten"]} />}
      />
      <AsyncBoundary abfrage={uebersicht} laedt={`${WORT.mehrzahl} werden geholt`}>
        {({ verwaltung: darf }) =>
          darf ? (
            <AsyncBoundary abfrage={verwaltung} laedt="Zuordnungen werden geholt">
              {(daten) => <Verwalten {...daten} />}
            </AsyncBoundary>
          ) : (
            <Meldung art="hinweis" titel={`${WORT.mehrzahl} pflegt die Verwaltung`}>
              Welche {akten()} Sie sehen, legt die Verwaltung dieser App fest.
            </Meldung>
          )
        }
      </AsyncBoundary>
    </>
  );
}
