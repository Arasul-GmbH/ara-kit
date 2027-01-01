---
app: {{id}}
titel: {{titel}}
stand: offen
angelegt: {{datum}}
erledigt:
---

# {{titel}}

> Ein Plan ist die Verabredung, was gebaut wird, und die Liste dessen, was dabei
> angenommen wurde. Er wird im Gespräch ausgefüllt, nicht am Stück geschrieben. Was offen
> bleibt, wird eine Annahme und steht unten, nicht in einem Kopf.

## Wozu

Der Arbeitsschritt, um den es geht. Nicht die gewünschte Lösung, sondern das, was heute
jemand von Hand tut: wie oft, wie lange, was danach mit dem Ergebnis passiert.

## Wer es benutzt

Wer die App aufruft, und in welcher Rolle. Wer hineinkommt, entscheidet der Kunde am Gerät,
nicht diese Datei. Was jemand darin sieht, entscheidet die App: sieht jeder alles, oder nur
seine Mandanten, Abteilungen, Akten, und wer pflegt die Zuordnung?

## Was bleiben muss

Was eine neue Fassung, das Schalten nach live und ein Jahr überleben muss. Es liegt in der
Datenbank des Geräts; Test und live haben je eine eigene. Was gelöscht werden darf und was
aufbewahrt werden muss.

## Welche Daten

Was hinein geht, was liegen bleibt, was hinaus geht. Personenbezogenes ausdrücklich
benennen: es bleibt am Gerät, und das ist der Punkt.

## Die Schritte

Was der Reihe nach passiert, aus Sicht des Menschen davor. Ein Schritt je Zeile.

## Bildschirme

Eine Zeile je Seite. Nichts hier ist geraten: was nicht beantwortet wurde, steht unter Annahmen.

| Seite | Weg (eine Ebene tief) | Was darauf steht | Liste oder Einzelheit | Was man zuerst sieht |
| --- | --- | --- | --- | --- |

## Felder je Formular

Eine Zeile je Feld. Pflicht: ja, nein, „bei <Wert>“, „nach Nein“ (ein zweiter Betrag nach einem Nein), „vor der Entscheidung“ (eingereicht wird ohne, nach dem Ja geht es erst damit weiter) oder „nachtragen“ (entsteht erst nach der
Freigabe, etwa ein neuer Voranschlag); „nachtragen bei <Ausgang>“, wenn es das Feld nur auf einem Weg gibt (etwa die Gutschrift bei Kulanz). Prüfregel: „höchstens 12 Zeichen“, „zwischen 1 und 100“,
„nicht negativ“, „größer als 0“; eine Auswahl: „eins aus: A, B, C“.

| Formular | Feld | Typ | Pflicht | Beispielwert | Prüfregel |
| --- | --- | --- | --- | --- | --- |

## Stände am Board

Eine Zeile je Spalte des Boards, in der Reihenfolge des Ablaufs. „Frist“: bis wann ein Fall aus der Spalte weiter sein soll.
Art: „Anfang“, „Freigabe“ (genau eine), „danach“, „daneben“ oder „abgelehnt“ (genau eine). Das Kit
schreibt daraus das Board.

| Stand | Art | Was dort geschieht | Wer zieht hierher | Erst wenn eingetragen | Frist |
| --- | --- | --- | --- | --- | --- |

## Buttons je Rolle

Eine Zeile je Button und Rolle.

| Rolle | Seite | Button | Was danach passiert | Wer Bescheid bekommt |
| --- | --- | --- | --- | --- |

## Automatik

Ein Block je Automatik, alle sechs Zeilen.

- **Auslöser:**
- **Kontext ans Modell:** welche Felder und Dokumente, Personenbezogenes benannt
- **Ergebnis:** was entsteht und wo es landet
- **Prüfer:** welcher Mensch schaut hin, und was er sieht
- **Im Fehlerfall:**
- **Benachrichtigung:** wer, auf welchem Weg

## Rollen und Zuweisung

Immer ausgefüllt. Vorgabe: ein Admin und Mitarbeiter. Wer Admin ist, wie die „Akte" im Haus heißt
(Mandant, Projekt, Fall), wer wem Akten zuweist, und dass ein Mitarbeiter nur die ihm zugewiesenen
Akten und die Freigaben sieht, die ihn betreffen. Eine weitere Rolle nur mit ihrem Grund in den
Worten des Menschen. Die Seite, auf der Akten zugewiesen werden, und der Test „eine fremde Akte
gibt 404" mit seinem Ergebnis im Teststand.

## Sicht je Feld

Eine Zeile je Feld, das nicht jeder mit Zugang sieht: wer es sieht, wer es ändert. Darunter je Rolle
ihre Konten am Gerät („- Konten der Rolle Buchhaltung: petersen“), mit Muster 7 auch „- Alle Akten
sehen: <Rollen>“. „Jeder sieht jedes Feld“ ist eine Antwort.

| Feld | Wer sieht es | Wer ändert es |
| --- | --- | --- |

## Verbindungen

Immer ausgefüllt. Was das Gerät verlässt, eine Zeile je Dienst von außen oder Recherche im Internet:
wozu, von Anfang an oder nur auf Wunsch, ob personenbezogene Daten mitgehen. „Nichts verlässt das
Gerät" ist eine Antwort. Die Einträge für `verbindungen` in der app.json folgen, sobald der Kontrakt
des Geräts das Feld nennt.

## Modelle je Flow

Eine Zeile je Stelle, an der ein Sprachmodell arbeitet: der Flow, die Aufgabe, die Art Modell als
Vorschlag, der Grund, und dass der Admin es am Gerät umstellen darf. Kein Modellname aus dem Kopf.

| Flow | Aufgabe | Vorschlag (Art) | Grund | Wer umstellen darf |
| --- | --- | --- | --- | --- |

## KI über einen Anbieter

Immer ausgefüllt. Ein Gerät ohne eigene KI kann über einen Anbieter rechnen: was die App einem Modell
gibt, geht dann an ihn. Darf das sein? Die erste Zeile heißt „- Antwort: ja“, „- Antwort: nein“ oder
„- Antwort: kein KI-Schritt“. Darunter: was hinausginge, Personenbezogenes benannt, und wer es
entschieden hat. Bei „nein“ füllt dort ein Mensch die Felder aus. „Kein KI-Schritt“ gilt, wenn Flows nur
Werkzeuge rufen: dann geht nichts an einen Anbieter, außer an einem älteren Gerät, dort schreibt er den
Schlusssatz; `--check` sagt es. Die App hält sich an die Antwort, auch wenn das Gerät erst später wechselt.

## Wo ein Flow gebraucht wird

Wo ein Sprachmodell arbeitet und wo nicht. Ein Flow, der nur Daten hin und her schiebt,
ist ein Programm und kein Flow.

## Wo ein Mensch entscheidet

Wo ein Lauf anhalten und auf eine Freigabe warten soll, und was der Mensch dabei sieht,
um entscheiden zu können. Wer darüber hinaus entscheiden darf: jeder, dem die App
freigegeben ist, oder enger, etwa nicht der Einreicher und nur die Zuständigen. Auf die
Karte kommen Verweise, keine Inhalte.

## Welche Fachstandards gelten

Formate, Kontenrahmen, Aufbewahrungsregeln, jeweils mit Primärquelle und Abrufdatum. Was
sich nicht prüfen ließ, steht unter Annahmen.

## Was ausdrücklich nicht dazugehört

Der Absatz, der später die Enttäuschung erspart.

## Woran man erkennt, dass es fertig ist

Ein Satz, den man prüfen kann: nicht „läuft rund", sondern „ein Antrag geht durch, der
Flow hält an, jemand bestätigt, der Antrag steht auf genehmigt".

## Annahmen

Was gefragt wurde und offen blieb, mit der Annahme, die stattdessen gilt. Jede Zeile ist
eine Stelle, an der jemand später widersprechen darf.
