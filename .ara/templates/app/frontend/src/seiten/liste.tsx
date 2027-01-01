/**
 * Die Übersicht: eine Fach-App nach dem einen Muster (Klickentwurf 8).
 *
 * Oben eine schmale Zeile Kennzahlen (`Kennzahlzeile`), nie Kacheln. Darunter
 * das `Board` der Bibliothek: am Rechner die Stufen als Spalten, unter 900 px
 * eine Liste mit den Stufen als Zwischenüberschrift. Eine Karte trägt
 * Titel und Nummer, im Titel bis zu zwei Angaben, an denen man den Fall
 * erkennt, darunter leise Nummer, Akte, bei wem er liegt und was fehlt,
 * und ein Etikett (eilig, die Frist). Gezogen wird über
 * Zeiger-Ereignisse, mit der Maus nach 4 px, mit dem Finger nach 400 ms
 * Halten; das macht das Board selbst.
 *
 * **Wohin eine Karte darf, sagt das Backend** (`darf.nach` am Datensatz, aus
 * `kern/datensatz.mjs`): in die Freigabe ziehen heißt einreichen, hinter die
 * Freigabe kommt eine Karte erst, wenn das Gerät genehmigt hat. Beim Ziehen
 * stehen die gesperrten Stufen blass da und nehmen nichts an. Eine Stufe
 * daneben (Zurückgestellt) fragt nach dem Grund.
 *
 * **Welcher Datensatz offen ist, steht in der Adresse** (`?nr=17`), wie
 * bisher: ein Verweis bleibt einer, und die Suche des Geräts öffnet ihn mit
 * genau diesem Pfad (`kern/suche.mjs`). Er öffnet im `Blatt` daneben, mit
 * Stufenleiste, einer Hauptaktion und den Reitern (`seiten/datensatz.tsx`).
 *
 * **„Neu“ kommt über das Plus des Geräts** (`?neu=1`, siehe `app.tsx`) und
 * über die Seitenleiste, nicht über ein zweites Plus hier.
 *
 * Der Reiter „Daten“ ist `Angaben`, eine Liste aus Bezeichnung und Wert. Die
 * Muster hängen dort ihre Zeilen ein (Mandanten, Belege, Verlauf), deshalb
 * steht sie hier und nicht in `datensatz.tsx`.
 */

import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Board, Hauptkapsel, Input, Kennzahlzeile, Knopf, Kopf, Label, Meldung, Suchauswahl, type BoardKarte, type BoardStufe } from "@marken";
import { AsyncBoundary } from "../rahmen/async-boundary";
import { NeuLaden } from "../rahmen/neu-laden";
import { ansichtAus, type Ansicht } from "../rahmen/seitenleiste";
import { seit, standVon, useLage, useVorgaenge, werEntscheidet, zeitpunkt, type Vorgang } from "../vorgaenge";
import {
  datumText,
  euro,
  frist,
  kartenEtikett,
  kartenFrist,
  useAuswahl,
  useDatensaetze,
  useSpeichern,
  useStufen,
  useVerschieben,
  type Datensatz,
  type Stufe,
  type Stufen,
} from "../datensaetze";
import { DatensatzBlatt, GrundDialog } from "./datensatz";
import { EIGENE_PLAETZE, kernAngaben, useFormular, wertText, type Feld } from "../formular";

function passt(vorgang: Vorgang, ansicht: Ansicht): boolean {
  if (ansicht === "offen") return vorgang.status === "wartet";
  if (ansicht === "entschieden") return vorgang.status !== "wartet" && vorgang.status !== "in arbeit";
  return true;
}

/**
 * Wie ein Vorgang bei der Freigabe steht: das Wort, ein Zeichen daneben, und solange er wartet,
 * seit wann und bei wem. Das Wort steht in der Textfarbe und hält so 4,5:1 in beiden Themen.
 */
function Stand({ vorgang }: { vorgang: Vorgang }) {
  const stand = standVon(vorgang);
  const wartet = vorgang.status === "wartet";
  return (
    <span className="stand" data-art={stand.art}>
      <span className="stand__wort">
        {stand.wort}
        {wartet && ` ${seit(vorgang.gestellt)}`}
      </span>
    </span>
  );
}

/** Eine Zeile der Daten: was es ist, und was dazu dasteht. */
function Angabe({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 sm:grid sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-3">
      <dt className="text-ui-xs text-muted-foreground sm:text-ui-sm">{name}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}

function Angaben({ vorgang, datensatz, auswahlTitel = "Auswahl" }: { vorgang: Vorgang; datensatz?: Datensatz; auswahlTitel?: string }) {
  const wer = vorgang.status === "wartet" ? werEntscheidet(vorgang) : null;
  // Die Felder aus dem Plan (kern/formular.json), die keinen eigenen Platz in der Vorlage haben.
  const felder = useFormular().data?.felder;
  // Ein Feld, das die Person nicht sehen darf, kommt vom Backend ohne Wert (`kern/sicht.mjs`); es steht hier gar nicht.
  const eigene = (felder ?? []).filter((f) => !EIGENE_PLAETZE.includes(f.name) && f.sieht !== false);
  const eintragbar = (felder ?? []).filter((f) => !EIGENE_PLAETZE.includes(f.name) && (f.aendert !== false || datensatz?.darf?.nachtragen?.includes(f.name)));
  // Was sich jetzt nachtragen lässt, sagt das Backend (`darf.nachtragen`); eine ältere App ohne diese Angabe bietet alles an.
  const jetzt = (f: Feld) => !datensatz?.darf?.nachtragen || datensatz.darf.nachtragen.includes(f.name);
  // Während entschieden wird: was das Backend nennt; eine ältere App ohne `darf.nachtragen` nur die Felder für danach.
  const imWarten = (f: Feld) => (datensatz?.darf?.nachtragen ? datensatz.darf.nachtragen.includes(f.name) : Boolean(f.nachher));
  // Zuständig und Fälligkeit nur, wenn das Formular sie fragt oder ein Wert da ist: ein Plan ohne sie zeigt sie nicht.
  const fragt = (name: string) => !felder || felder.some((f) => f.name === name);
  return (
    <dl className="flex flex-col gap-3 text-ui-sm">
      {eigene.map((feld) => (
        <Angabe key={feld.name} name={feld.bezeichnung}>
          {wertText(feld, datensatz?.angaben?.[feld.name]) || "nicht angegeben"}
        </Angabe>
      ))}
      {datensatz?.auswahl_name && <Angabe name={auswahlTitel}>{datensatz.auswahl_name}</Angabe>}
      {(fragt("zustaendig") || datensatz?.zustaendig) && <Angabe name="Zuständig">{datensatz?.zustaendig || vorgang.von}</Angabe>}
      {(fragt("faellig") || datensatz?.faellig) && (
        <Angabe name="Fällig am">
          {datensatz?.faellig ? `${datumText(datensatz.faellig)}${frist(datensatz.faellig) === "ueberfaellig" ? ", überfällig" : ""}` : "ohne Frist"}
        </Angabe>
      )}
      {datensatz?.frist_bis && <Angabe name="Frist der Stufe">{kartenEtikett({ faellig: null, frist_bis: datensatz.frist_bis }).replace(/^Frist /, "bis ")}</Angabe>}
      {datensatz && datensatz.positionen.length > 0 && <Angabe name="Summe">{euro(datensatz.summe_cent)}</Angabe>}
      {datensatz?.grund && <Angabe name="Grund">{datensatz.grund}</Angabe>}
      <Angabe name="Freigabe">
        <Stand vorgang={vorgang} />
      </Angabe>
      {wer && <Angabe name="Entscheidet">{wer}</Angabe>}
      <Angabe name="Angelegt">
        {vorgang.von}, {zeitpunkt(vorgang.gestellt)}
      </Angabe>
      {vorgang.text && vorgang.text !== "ohne Angabe" && <Angabe name="Beschreibung">{vorgang.text}</Angabe>}
      {vorgang.entschieden_von && (
        <Angabe name="Entschieden von">
          {vorgang.entschieden_von}
          {vorgang.begruendung ? `: ${vorgang.begruendung}` : ""}
        </Angabe>
      )}
      {(vorgang.weichen ?? []).map((weiche) => (
        <Angabe key={weiche.stufe} name={weiche.stufe}>
          {weiche.wort}
          {weiche.weiter ? `, weiter: ${weiche.weiter}` : ""}
        </Angabe>
      ))}
      {vorgang.bemerkung && <Angabe name="Bemerkung">{vorgang.bemerkung}</Angabe>}
      {/* In der Klärung steht derselbe Satz schon unter „Grund“. */}
      {vorgang.hinweis && vorgang.hinweis !== datensatz?.grund && <Angabe name="Hinweis">{vorgang.hinweis}</Angabe>}
      {/* Auch nach einer Ablehnung, was zu ihr gehört („Brief raus“), und ein zu niedriger Betrag, über den keine spätere Stufe entschied: das Backend nennt sie. */}
      {(vorgang.status === "genehmigt" || vorgang.status === "angabe fehlt" || (vorgang.status === "abgelehnt" && datensatz?.darf?.nachtragen)) && datensatz && <Nachtragen vorgang={vorgang.id} leer={eintragbar.filter((f) => jetzt(f) && f.sieht !== false && (datensatz.darf?.nachtragen || !wertText(f, datensatz.angaben?.[f.name])))} angaben={datensatz.angaben} zurueck={datensatz.darf?.zuruecknehmen} />}
      {/* Im Entwurf lässt sich jede Angabe aus „Neu“ berichtigen (Fremdtest 13 nach K38, Runde 1: es ging nur über die Schnittstelle). */}
      {vorgang.status === "in arbeit" && !vorgang.flow && datensatz && <Nachtragen vorgang={vorgang.id} leer={eintragbar.filter((f) => !f.nachher && !f.nachNein && f.sieht !== false)} angaben={datensatz.angaben} />}
      {/* Nach einem Nein zur Klärung: der zweite Betrag (etwa die kleinere Gutschrift), bevor der Vorgang neu eingereicht wird. */}
      {/* Auch wenn er schon steht: nach einem zweiten Nein wird er noch einmal geändert (Fremdtest 13 nach K35, Runde 2). */}
      {vorgang.status === "in arbeit" && vorgang.flow && datensatz && eintragbar.some((f) => f.nachNein && jetzt(f) && f.sieht !== false) && (
        <Nachtragen vorgang={vorgang.id} leer={eintragbar.filter((f) => f.nachNein && jetzt(f) && f.sieht !== false)} />
      )}
      {/* Solange entschieden wird, nur was ohnehin nachgetragen wird: der Entscheider trägt es vor seiner Wahl ein oder berichtigt es. */}
      {/* Dazu, solange die erste Stufe entscheidet, ein Betrag, an dem eine spätere Stufe hängt: das Backend nennt ihn unter */}
      {/* `darf.nachtragen`, und die Oberfläche bietet ihn an (Fremdtest 13 nach K37, Runde 3: es ging nur über die Schnittstelle). */}
      {vorgang.status === "wartet" && datensatz && eintragbar.some((f) => imWarten(f) && f.sieht !== false) && (
        <Nachtragen vorgang={vorgang.id} leer={eintragbar.filter((f) => imWarten(f) && f.sieht !== false)} angaben={datensatz.angaben} />
      )}
    </dl>
  );
}

/**
 * Was erst nach der Freigabe entsteht (ein neuer Kostenvoranschlag), in ein leeres Feld nachtragen.
 * Was genehmigt wurde, bleibt; hängt an dem Wert eine Stufe (`kern/weiter.mjs`), wartet der Vorgang
 * danach wieder auf sie. Was das Backend unter `darf.zuruecknehmen` nennt (ein Haken am falschen Fall), lässt sich wieder leeren.
 */
function Nachtragen({ vorgang, leer, angaben, zurueck }: { vorgang: number; leer: Feld[]; angaben?: Record<string, unknown>; zurueck?: string[] }) {
  const [name, setName] = useState(leer[0]?.name ?? "");
  const [wert, setWert] = useState("");
  const speichern = useSpeichern();
  const feld = leer.find((f) => f.name === name) ?? leer[0];
  if (!feld) return null;
  // Steht schon ein Wert, heißt es berichtigen, und der bisherige steht als Platzhalter da.
  const bisher = wertText(feld, angaben?.[feld.name]);
  const tun = bisher ? "berichtigen" : "nachtragen";
  const moeglich = feld.typ === "auswahl" || feld.typ === "janein" ? (feld.typ === "janein" ? ["ja", "nein"] : feld.werte ?? []) : null;
  return (
    <form
      className="flex flex-col gap-2 border-t border-border pt-3"
      onSubmit={(e) => {
        e.preventDefault();
        speichern.mutate({ vorgang, angaben: { [feld.name]: wert } }, { onSuccess: () => setWert("") });
      }}
    >
      <Label htmlFor="nachtragen-wert">{bisher ? "Berichtigen" : "Nachtragen"}</Label>
      {leer.length > 1 && (
        <Suchauswahl id="nachtragen-feld" moeglichkeiten={leer.map((f) => ({ wert: f.name, name: f.bezeichnung }))} wert={feld.name} aufWert={(w) => { setName(w); setWert(""); }} platzhalter="Feld wählen" />
      )}
      {moeglich ? (
        <Suchauswahl id="nachtragen-wert" moeglichkeiten={moeglich.map((w) => ({ wert: w, name: w }))} wert={wert} aufWert={setWert} platzhalter={`${feld.bezeichnung} wählen`} />
      ) : (
        <Input id="nachtragen-wert" type={feld.typ === "datum" ? "date" : "text"} value={wert} placeholder={bisher ? `bisher ${bisher}` : feld.bezeichnung} onChange={(e) => setWert(e.target.value)} />
      )}
      {speichern.isError && <p className="text-ui-sm">{(speichern.error as Error).message}</p>}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {bisher && zurueck?.includes(feld.name) && (
          <Knopf kennzeichen="zuruecknehmen" gesperrt={speichern.isPending} onKlick={() => speichern.mutate({ vorgang, angaben: { [feld.name]: null } }, { onSuccess: () => setWert("") })}>
            {`„${bisher}“ zurücknehmen`}
          </Knopf>
        )}
        <Hauptkapsel typ="absenden" kennzeichen="nachtragen" gesperrt={speichern.isPending || !wert}>
          {speichern.isPending ? (bisher ? "Wird berichtigt …" : "Wird nachgetragen …") : `${feld.bezeichnung} ${tun}`}
        </Hauptkapsel>
      </div>
    </form>
  );
}

/** Die Kennzahlen der Übersicht: offen, in der Freigabe, diese Woche fällig, überfällig. */
function Kennzahlen({ datensaetze, stufen }: { datensaetze: Datensatz[]; stufen: Stufen }) {
  const ende = new Set([stufen.ablauf.at(-1)?.id, ...stufen.aus.filter((s) => s.abgelehnt).map((s) => s.id)]);
  // Die Freigabe und die Spalten der Stufen danach: überall dort wird entschieden.
  const entscheidend = new Set(stufen.ablauf.filter((s) => s.freigabe || s.wartet?.length).map((s) => s.id));
  // Offen ist auch eine Zurückweisung, deren Brief noch nicht raus ist: das Backend sagt je Fall, was fehlt (Fremdtest 14 nach K38).
  const offen = datensaetze.filter((d) => !ende.has(d.stufe) || (d.offen?.length ?? 0) > 0);
  const ueberfaellig = offen.filter((d) => kartenFrist(d) === "ueberfaellig").length;
  return (
    <Kennzahlzeile
      kennzeichen="kennzahlen"
      eintraege={[
        { zahl: offen.length, text: "offen" },
        { zahl: datensaetze.filter((d) => entscheidend.has(d.stufe)).length, text: "in der Freigabe" },
        { zahl: offen.filter((d) => ["heute", "woche"].includes(kartenFrist(d) ?? "")).length, text: "diese Woche fällig" },
        { zahl: ueberfaellig, text: "überfällig", warnung: ueberfaellig > 0 },
      ]}
    />
  );
}

export function Vorgaenge() {
  const [suche, setSuche] = useSearchParams();
  const ansicht = ansichtAus(suche);
  const gewaehlt = Number(suche.get("nr")) || null;
  const lage = useLage();
  const vorgaenge = useVorgaenge();
  const datensaetze = useDatensaetze((vorgaenge.data ?? []).map((v) => `${v.id}:${v.status}`).join(","));
  const stufen = useStufen();
  const auswahl = useAuswahl();
  const felder = useFormular().data?.felder ?? [];
  const verschieben = useVerschieben();
  const [grund, setGrund] = useState<{ vorgang: number; stufe: Stufe } | null>(null);
  const [hervor, setHervor] = useState<string | null>(null);

  const waehlen = (id: number | null) => {
    const naechste = new URLSearchParams(suche);
    if (id === null) naechste.delete("nr");
    else naechste.set("nr", String(id));
    setSuche(naechste);
  };

  const jeVorgang = useMemo(() => new Map((datensaetze.data ?? []).map((d) => [d.vorgang, d])), [datensaetze.data]);
  // Die zuletzt gewählten Werte der Liste: die jüngsten Vorgänge zuerst, jeder Wert einmal.
  const zuletzt = useMemo(
    () => [...new Set([...(datensaetze.data ?? [])].sort((a, b) => b.vorgang - a.vorgang).map((d) => d.auswahl).filter((w): w is string => Boolean(w)))],
    [datensaetze.data]
  );
  const personen = useMemo(
    () => [...new Set([...(vorgaenge.data ?? []).map((v) => v.von), ...(datensaetze.data ?? []).map((d) => d.zustaendig ?? "")].filter((n) => n && n !== "unbekannt"))],
    [vorgaenge.data, datensaetze.data]
  );

  const ziehen = (vorgang: number, stufe: Stufe, satz?: string) => {
    verschieben.mutate({ vorgang, stufe: stufe.id, grund: satz }, { onSuccess: () => setHervor(String(vorgang)) });
  };
  const bitte = (vorgang: number, stufe: Stufe, alle: Stufen) => {
    if (alle.aus.some((s) => s.id === stufe.id)) setGrund({ vorgang, stufe });
    else ziehen(vorgang, stufe);
  };

  return (
    <>
      <Kopf
        titel="Übersicht"
        beschreibung="Ziehen Sie eine Karte in die nächste Stufe."
        werkzeuge={<NeuLaden schluessel={["vorgaenge"]} />}
      />

      {/* Warum kein Flow anhält, sagt die App selbst: "ohne Arasul" und "das
          Gerät hat den Wert nicht gesetzt" sehen gleich aus und sind es nicht. */}
      <AsyncBoundary abfrage={lage} laedt={null} fehlerTitel="Der Rahmen ließ sich nicht lesen">
        {(stand) =>
          stand.arasul ? null : (
            <Meldung art="warnung" titel="Über diese Vorgänge entscheidet niemand">
              {stand.hinweis ?? "Diese App erreicht kein Arasul."} Ein Vorgang in der Freigabe bleibt dort liegen.
            </Meldung>
          )
        }
      </AsyncBoundary>

      {verschieben.isError && (
        <Meldung art="hinweis" titel="Die Karte bleibt, wo sie war" kennzeichen="nicht-verschoben">
          {verschieben.error instanceof Error ? verschieben.error.message : "Die App hat keine Verbindung zum Gerät."}
        </Meldung>
      )}

      <AsyncBoundary abfrage={vorgaenge} laedt={null} fehlerTitel="Die Vorgänge ließen sich nicht holen">
        {(alle) => (
          <AsyncBoundary abfrage={stufen} laedt={null} fehlerTitel="Die Stufen ließen sich nicht holen">
            {(st) => {
              const sichtbar = alle.filter((vorgang) => passt(vorgang, ansicht));
              const offen = alle.find((vorgang) => vorgang.id === gewaehlt) ?? null;
              const boardStufen: BoardStufe[] = [
                ...st.ablauf.map((s) => ({ id: s.id, titel: s.name })),
                ...st.aus.map((s) => ({ id: s.id, titel: s.name, aus: true })),
              ];
              const alleStufen = [...st.ablauf, ...st.aus];
              const karten: BoardKarte[] = sichtbar
                .filter((vorgang) => jeVorgang.has(vorgang.id))
                .map((vorgang) => {
                  const d = jeVorgang.get(vorgang.id)!;
                  // Bei wem ein wartender Fall liegt, sagt die Karte: die Spalte ist die der Freigabe, auch wenn schon eine spätere Stufe
                  // entscheidet (Fremdtest 13 und 14 nach K35, Runde 2).
                  const bei = vorgang.status === "wartet" ? werEntscheidet(vorgang) : null;
                  // Wartet die Entscheidung auf einen Nachtrag, sagt es die Karte: sonst sähe der Fall aus, als läge er noch bei der Stufe
                  // (Fremdtest 12 nach K36). Mit Muster 7 nennt sie die Akte, über die man den Fall sucht („Lindenstraße 12“).
                  const nachtrag = vorgang.status === "angabe fehlt" ? "wartet auf Nachtrag" : "";
                  const fehlt = d.offen?.length ? `offen: ${d.offen.join(", ")}` : "";
                  const klaert = d.klaert?.length ? `klärt: ${d.klaert.join(", ")}` : "";
                  // Der gewählte Ausgang erst nach der Entscheidung, und nicht, wenn die Spalte ihn schon sagt.
                  const weg = ["genehmigt", "angabe fehlt"].includes(vorgang.status) ? (d.wege ?? []).join(", ") : "";
                  // Das Etikett ist kurz: woran der Fall eilt und bis wann. Alles andere steht als leise Zeile unter dem Titel.
                  const etikett = [d.eilig ?? "", kartenEtikett(d)].filter(Boolean).join(" · ");
                  const zeile = [`Nr. ${vorgang.id}`, vorgang.akte_name ?? "", weg, bei ? `bei ${bei}` : "", klaert, fehlt || nachtrag].filter(Boolean).join(" · ");
                  return { id: String(vorgang.id), stufe: d.stufe, titel: [vorgang.titel, ...kernAngaben(felder, d.angaben, `${vorgang.titel} ${d.eilig ?? ""}`)].join(" · "), nummer: zeile, etikett: etikett || undefined };
                });
              return (
                <>
                  <Kennzahlen datensaetze={datensaetze.data ?? []} stufen={st} />
                  {alle.length === 0 ? (
                    <p className="text-ui-sm text-muted-foreground" data-kennzeichen="leer">
                      Noch leer. Legen Sie den ersten Vorgang über das Plus oder „Neuer Vorgang“ an.
                    </p>
                  ) : (
                    <Board
                      kennzeichen="board"
                      beschriftung="Vorgänge nach Stufe"
                      stufen={boardStufen}
                      karten={karten}
                      beiVerschieben={(karte, nach) => {
                        const stufe = alleStufen.find((s) => s.id === nach.id);
                        if (stufe) bitte(Number(karte.id), stufe, st);
                      }}
                      beiOeffnen={(karte) => waehlen(Number(karte.id))}
                      darfNach={(karte, stufe) => jeVorgang.get(Number(karte.id))?.darf.nach.includes(stufe.id) ?? false}
                      hervorheben={hervor}
                      leerText="Leer"
                    />
                  )}
                  <DatensatzBlatt
                    vorgang={offen && jeVorgang.has(offen.id) ? offen : null}
                    datensatz={offen ? (jeVorgang.get(offen.id) ?? null) : null}
                    stufen={st}
                    auswahl={auswahl.data}
                    zuletzt={zuletzt}
                    personen={personen}
                    daten={offen ? <Angaben vorgang={offen} datensatz={jeVorgang.get(offen.id)} auswahlTitel={auswahl.data?.titel} /> : null}
                    schliessen={() => waehlen(null)}
                    verschieben={(stufe) => offen && bitte(offen.id, stufe, st)}
                  />
                  {grund && (
                    <GrundDialog
                      titel={grund.stufe.name}
                      frage={`Warum „${grund.stufe.name}“?`}
                      schliessen={() => setGrund(null)}
                      bestaetigen={(satz) => {
                        ziehen(grund.vorgang, grund.stufe, satz);
                        setGrund(null);
                      }}
                    />
                  )}
                </>
              );
            }}
          </AsyncBoundary>
        )}
      </AsyncBoundary>
    </>
  );
}
