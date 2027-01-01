# {{name}}: wie sie gebaut ist

> Das hier ist die Beschreibung der Vorlage, aus der {{name}} entstand: was sie von Haus aus
> kann, woher die Bausteine kommen, wie sie das Gerät erreicht. Sie beschreibt das Gerüst, nicht
> die App. Was {{name}} für ihre Benutzer tut, steht in der `README.md`. Angelegt am {{datum}}.

## Was sie kann

Die Vorlage läuft von der ersten Minute an, und das hier ist ihr Stand, bevor der erste
Plan erledigt ist:

- Gefunden werden: wer oben im Gerät in der Suche tippt, findet die Vorgänge dieser App.
- **Die Übersicht ist ein Board** (Bibliothek ab 6.1.0): eine Spalte je Stufe, Entwurf,
  Freigabe, Freigegeben, Erledigt, daneben abgesetzt Zurückgestellt und Abgelehnt. Die
  Stufen stehen in `backend/kern/stufen.mjs`, nicht im Manifest; das Kit schreibt sie aus dem
  Abschnitt „Stände am Board“ des aktiven Plans, und `--build` hält an, solange beide
  auseinanderliegen. Eine Karte zeigt Titel,
  Nummer und, wenn eine Frist gesetzt ist, „überfällig“, „fällig heute“ oder „fällig
  dd.mm.“. Darüber steht eine Zeile mit Kennzahlen: offen, in der Freigabe, diese Woche
  fällig, überfällig. Am Handy wird aus dem Board eine Liste mit der Stufe als
  Zwischenüberschrift.
- **Ziehen geht nur dorthin, wohin es darf.** Wer eine Karte in die Freigabe zieht, reicht
  sie ein, und der Flow `freigabe` startet. Hinter die Freigabe nimmt das Board nichts an:
  dorthin kommt eine Karte nur durch die Entscheidung am Gerät. Zurückgestellt und Abgelehnt
  verlangen einen Grund. Startet das Gerät keinen Lauf, etwa weil noch niemand außer dem
  Einreichenden die App sieht, bleibt die Karte im Entwurf, und darüber steht der Satz des
  Geräts.
- **Ein Datensatz mit Reitern.** Ein Klick auf eine Karte öffnet das Blatt: oben die
  Stufenleiste und die nächste Aktion, darunter die Reiter Daten, Positionen, Anhänge
  (Bild und PDF, mit Vorschau) und Notizen (mit `@`-Erwähnung). Ab 900 Pixeln steht das
  Blatt rechts neben dem Board, darunter kommt es von unten.
- **Wer welches Feld sieht, folgt dem Plan.** `backend/kern/sicht.mjs` (aus „Sicht je Feld“)
  sagt je Feld, welche Rollen es sehen und eintragen, und je Rolle ihre Konten am Gerät. Das
  Backend nimmt ein Feld aus jeder Antwort an jemanden, der es nicht sieht, und weist einen
  Eintrag mit 403 ab; die Oberfläche zeigt nur, was ankommt. Begründungen, Notizen und Anhänge,
  die sich auf ein solches Feld beziehen (sie nennen es oder seinen Betrag, oder sie entstehen in
  einer Stufe, die darüber entscheidet, `backend/kern/bezug.mjs`), bekommt auch nur, wer das Feld
  sieht, und wer sie schrieb. In der Klärung nach einem Nein trägt ein eingeschränktes Feld nur
  ein, wer es sieht, und der Betrag, über den entschieden wurde, bleibt; ändern lässt sich nur ein
  Wert nach dem Nein. Wer an einem Vorgang eine Stufe entschieden hat, entscheidet keine andere
  (vier Augen, `backend/kern/vorgaenge.mjs`).
- **Das Formular „Neu“ folgt dem Plan.** Seine Felder stehen in `backend/kern/formular.json`,
  und die schreibt das Kit aus dem Abschnitt „Felder je Formular“ des aktiven Plans
  (`--plan-aktiv`, noch einmal mit `--formular`); `--build` hält an, solange beide nicht
  übereinstimmen. Typen: Text, Langtext, Zahl, Betrag, Datum, Ja/Nein, Auswahl, E-Mail,
  Telefon, Positionen. Was ein Feld sein darf, prüft das Backend (`kern/formular.mjs`), und in
  die Freigabe geht ein Vorgang erst, wenn jedes Pflichtfeld einen Wert hat. Ohne Felder im
  Plan bleibt das Formular der Vorlage: Titel, Auswahl aus einer Liste (die zuletzt gewählten
  oben; `backend/kern/auswahl.mjs`), Positionen mit laufender Summe, Zuständig, Fällig am und
  eine Beschreibung. Angelegt wird ein Entwurf, eingereicht erst durch das Ziehen. `?neu=1`,
  der Plus-Knopf des Geräts, öffnet das Formular.
- Was nur im Entwurf geändert werden darf (Kunde, Positionen), sperrt das Backend, sobald
  ein Lauf wartet; Zuständig und Frist bleiben änderbar. Wer einreicht, kommt von der
  Anmeldung des Geräts und nicht aus dem Formular.
- Links zeichnet die App ihre eigene Seitenleiste: die Ansichten der Liste (alle, offene,
  entschiedene) und der Weg zum Formular. Der Knopf rechts im Seitenkopf klappt sie auf
  Symbolbreite zu und wieder auf. Unter 900 Pixeln steht sie als Blatt über der Seite. Sie
  folgt dem hellen und dem dunklen Erscheinungsbild des Geräts.
- Jede Seite beginnt wie im Gerät mit dem Seitenkopf: links Titel und ein Satz, rechts die
  Werkzeugleiste mit kleinen Knöpfen, etwa „Neu laden" oder „Zurück zu den Vorgängen". Wer
  mit der Maus darauf zeigt, liest, was der Knopf tut.
- Nach der Entscheidung steht am Vorgang, wer entschieden hat, bei einer Ablehnung die
  Begründung, und der Satz, den der Flow danach geschrieben hat.
- Unter „Freigaben" steht, was auf die Entscheidung der angemeldeten Person wartet, gezeichnet
  mit dem Baustein `Freigabe` der Bibliothek und nicht nachgebaut. Wer einen Vorgang
  eingereicht hat, sieht ihn dort nicht: das Gerät liefert nur, was die Person entscheiden
  darf. Bestätigt und abgelehnt wird über dieselben Wege wie in der Verwaltung des Geräts.

## Eine Freigabe, die ein Dokument zeigt

Wurde die App mit `--felder` angelegt (`--aenderbar`, `--original`), liest der Flow
`freigabe` zuerst ein Dokument (Schritt `lesen`, Rolle `leser`). Die Freigabe zeigt dann
**links das Original, zoombar, rechts die erkannten Felder**: was das Gerät nicht sicher
erkannt hat, steht oben mit „prüfen", ohne Prozentzahl. Ändern darf ein Mensch genau die
Felder, die die Rolle unter `ergebnis.aenderbar` nennt, ein anderes weist das Gerät ab.
Gespeichert wird, was die KI vorschlug und was der Mensch geändert hat; der weitere Lauf
arbeitet mit dem neuen Wert. Oben steht ein Satz, was bisher geschah, frühere Stufen
klappen auf, und nach der Entscheidung steht wieder die Liste da.

Das Original kommt aus dem Pfad `original` am Schritt `lesen`, relativ zur App. Die Vorlage
zeichnet unter `backend/kern/blatt.mjs` ein Blatt aus dem Text des Vorgangs; eine App mit
echten Dokumenten liefert stattdessen deren Bytes aus dem Weg in `server.mjs` und lässt den
Pfad auf ihn zeigen. **Der Pfad muss auf `.png`, `.jpg` oder `.pdf` enden**: die
Anzeige erkennt Bild und PDF am Ende des Pfades, und ab Kontrakt 14 liest das Bildmodell das Original selbst, ein SVG kann es nicht lesen. Bei mehreren Stufen gehört die erste der
Erkennung: ist sie unsicher, legt das Gerät dort selbst eine Freigabe an, und die übrigen
Stufen folgen als Schritte des Flows.

Der erste Plan steht unter `plans/offen/`. Was die App danach kann, gehört hierher.

## Woher die Bausteine kommen

**Vom Gerät, zur Laufzeit.** Seitenleiste, Liste, Formular und der Rest kommen aus der
Bibliothek des Designsystems, und die liefert das Gerät selbst aus, unter einer festen
Adresse (`/marken/<Hauptzahl>/`). Die App trägt davon nichts in ihrem Paket. In der
`app.json` steht dafür nur die Hauptzahl (`"marken": "<Hauptzahl>"`), und wenn das Gerät sich
aktualisiert, steht in der App die neue Fassung, ohne dass jemand neu baut.

Unter `frontend/src/marken/` liegt trotzdem eine **Kopie**. Sie ist nur Quelltext: die
Typen für den Editor, und das, was `npm run dev` und eine lokale Vorschau zeigen, wo es
kein Gerät gibt. Ausgerollt wird sie nie, denn ins Paket geht nur das Ergebnis von
`npm run build`. Wer die Bibliothek ausdrücklich mitbringen will, etwa für ein Gerät, das
sie noch nicht ausliefert, schreibt die ganze Fassung der Kopie (drei Zahlen) in `marken` und baut mit
`npm run build:kopie`. `node .ara/tools/marken.mjs --sync` zieht die Kopie nach.

## Wer da ist

**Nicht aus einem Formularfeld.** Angemeldet wird an Arasul, und das Sitzungscookie fährt
bei jedem Aufruf dieser Seite mit. Wer es ist, sagt `api/me`: dieser eine Weg liegt unter
`api/` und gehört trotzdem der Plattform, damit auch eine App ohne eigenes Backend ihren
Benutzer anzeigen kann. Die Oberfläche liest ihn einmal und hält ihn als Kontext, das
Backend liest denselben Menschen aus den Kopfzeilen vor dem Container.

**Wer hineinkommt, entscheidet das Gerät**: es liefert die App nur dem aus, dem sie
freigegeben ist. **Was jemand darin sieht, entscheidet die App.** Sie darf dafür den Namen
und die Rolle aus den Kopfzeilen auswerten, denn die setzt die Plattform und fälschen kann
sie niemand: eine Zuordnung von Konten zu Mandanten, Abteilungen oder Akten ist Sache der
App und keine zweite Anmeldung. Diese Vorlage zeigt jedem, der hineinkommt, alle Vorgänge.
Wie eine App nach Mandanten trennt, steht in `.ara/knowledge/app-professional.de.md` unter
„Mandanten: wer was sieht“.

## Woher sie weiß, wie sie das Gerät erreicht

**Nicht aus ihrem eigenen Quelltext.** Unter welchem Namen das Gerät ihr die Adresse der
Schnittstelle und den Schlüssel in den Container legt, wie die Kopfzeile für den Schlüssel
heißt und welche Wege es dafür gibt, ist zwischen Kit und Produkt vereinbart und steht im
Kontrakt des einen Geräts. Dasselbe gilt für die Namen der beiden Kopfzeilen, in denen
Benutzer und Rolle ankommen, und für den Umgebungswert mit der Adresse der Datenbank. Das
Kit liest das beim Einspielen dort aus und legt es als `backend/arasul.json` ins Paket.

Steht in dieser Datei nichts, hat die App keinen Rahmen. Dann nimmt sie den Vorgang an, legt
ihn ohne Lauf ab und schreibt an ihn, woran es liegt. `GET /lage` sagt dasselbe, und beim
Start steht es einmal im Protokoll des Containers.

Was daraus folgt, wenn du das Backend weiterbaust: **schreib keinen dieser Werte hinein.**
Eine App, die den Namen eines Umgebungswerts errät, findet auf einem Gerät, das ihn anders
nennt, nichts, hält das für „hier läuft kein Arasul" und sammelt Vorgänge, über die niemand
entscheidet. Genau das ist der Vorlage bis zum 29.08.2026 passiert.

## Wo entschieden wird

**Auf der Seite „Freigaben" dieser App oder in der Oberfläche von Arasul**, unter den offenen
Freigaben: beide zeigen dieselbe Anfrage mit demselben Baustein. Bestätigt und abgelehnt wird
mit der Sitzung des Menschen über die Wege, die auch die Verwaltung des Geräts benutzt; die App
erteilt keine Freigabe aus eigenem Recht und kann niemandem eine geben, der sie nicht bekommen
hat.

**Wer entscheidet, sagt das Gerät.** Im Kreis ist, wem diese App freigegeben ist; wer den
Vorgang eingereicht hat, entscheidet ihn nie selbst und sieht ihn nicht unter seinen
Freigaben. Der Flow nennt keine Person und keine Rolle. Enger ziehen kann den Kreis nur die
App beim Start des Laufs: `regel` in `backend/server.mjs` nennt die Konten, die für einen
Vorgang zuständig sind (Muster 7).

**Bei wem eine Freigabe liegt, setzt der Administrator**, nicht die App: je App und Stufe eine
Standardperson in der Verwaltung des Geräts. Eine neue Freigabe liegt bei ihr, ohne sie bei
allen im Kreis, und entscheiden kann nur, bei dem sie liegt. Die Seite „Freigaben" zeigt
darunter, was bei anderen liegt; mit „Übernehmen" liegt eine Freigabe danach bei einem selbst.
Weitergeben an einen anderen geht in Arasul. Was genau gilt, sagt `--contract` unter
`freigaben`. **Am Orin gesehen am 06.10.2026** mit einer App aus dieser Vorlage (Kit 0.75.0) und
zwei Probekonten: Standardperson der Stufe A, B sah den Vorgang unter „Bei anderen", übernahm
ihn, A sah ihn danach bei B, B gab frei, der Vorgang stand auf „genehmigt", entschieden von B.

**Auf der Karte der Freigabe steht die Nummer des Vorgangs, nicht sein Inhalt.** Was ein
Lauf bekommt, liegt am Gerät bei jedem Lauf und auf der Karte; was im Vorgang steht, liegt
in dieser App. Wer entscheidet, liest den Vorgang hier unter seiner Nummer.

Eine Ablehnung braucht eine Begründung. Entscheidet niemand innerhalb der Frist, endet der
Lauf ohne Entscheidung, und der Vorgang steht auf abgelaufen. Das ist kein Fehler.

**Nach dem Ja einer Stufe kommt, was `backend/kern/weiter.mjs` sagt.** `weiter({ vorgang, nach,
angaben })` nennt den Flow, der als nächster entscheidet, oder `null`: dann ist der Vorgang
genehmigt, und die Karte rückt hinter die Freigabe. Eine Stufe, die nur manchmal kommt, ist ein
eigener Flow (`flows/freigabe_<stufe>.md`), ihr Anschluss steht in `server.mjs` unter `geraete`,
ihre Bedingung in `weiter`, an den Angaben aus dem Formular. Solange eine weitere Stufe
entscheidet, wartet der Vorgang weiter und die Karte bleibt in der Freigabe. Ein Nein lehnt den
Vorgang ab, außer `BEI_NEIN` in derselben Datei sagt für diesen Flow `"genehmigt"`: dann bleibt das
Ja davor stehen („bei Nein wird nur das Vereinbarte gemacht“), oder `"klaeren"`: dann geht der
Vorgang zurück in Arbeit, bleibt offen und geht nach der Klärung neu eingereicht wieder an diese Stufe, das Ja davor bleibt („bei Nein klären
sie eine günstigere Lösung“). Wer in einer Stufe entscheiden darf, sagt `regel(vorgang, { flow })`.
Ein Test in `backend/test/` ruft `weiter` mit einem Fall mit und einem ohne die Bedingung; ohne ihn
baut das Kit nicht.

**Kommt keine Stufe in jedem Fall**, gibt es keinen Flow `freigabe`: `ERSTER_FLOW` ist `null`, beim
Einreichen kommt nur die Stufe, deren Bedingung gilt, und sonst ist der Vorgang ohne Freigabe
genehmigt. **Hängt die Bedingung an Feld und Schwelle** („über 1.000 Euro“), schreibt das Kit sie
mit `--plan-aktiv` selbst in `weiter`, samt Test `backend/test/bedingung_<flow>.test.mjs`, sobald
das Formular ein passendes Feld vom Typ Betrag (oder Zahl) hat.

**Was erst später entsteht, wird nachgetragen.** Hängt eine Stufe an einem Wert, den es beim
Einreichen noch nicht gibt (ein neuer Kostenvoranschlag während der Reparatur), bleibt sein Feld im
Formular frei. Am genehmigten Vorgang steht unter „Daten“ dann „Nachtragen“: nur leere Felder, was
genehmigt wurde, bleibt. Danach fragt der Kern `weiter` noch einmal, und gilt die Bedingung jetzt,
wartet der Vorgang auf die Stufe.

**Die Prüfregel des Plans gilt.** „höchstens 12 Zeichen“, „zwischen 1 und 100“, „nicht negativ“,
„größer als 0“ werden zu Grenzen am Feld (`maxLaenge`, `min`, `max`, `groesserAls`), „Pflicht bei
Härtefall“ zu `pflichtWenn`; was das Kit nicht lesen kann, sagt `--plan-aktiv`, und dann ist es Code
in `kern/formular.mjs`. Die Frist einer Freigabe kommt aus „Wann“ im Blatt, wo es eine nennt.

**Ohne Gerät ausprobieren:** in `backend/` `PORT=8080 node server.mjs`, in `frontend/` `npm run
dev`. Die Oberfläche nimmt dann die Kopie der Bibliothek und schickt `api/` an das Backend; eine
Anmeldung und eine Freigabe gibt es ohne Gerät nicht.

## Was sie nicht kann

- **Test und live haben getrennte Daten.** Am Gerät liegen die Vorgänge in der Datenbank,
  die das Gerät der App je Stand gibt, und die überlebt jedes Einspielen und jedes Schalten.
  Wer live schaltet, nimmt die Vorgänge des Teststands nicht mit: der Livestand beginnt mit
  seinen eigenen, beim ersten Mal also leer.
- **Ohne Gerät bleibt nichts.** Über `--compose` oder auf dem eigenen Rechner liegen die
  Vorgänge in einer SQLite-Datei unter `daten/` im Container, und die überlebt das nächste
  Einspielen nicht. `GET /lage` sagt, welcher der beiden Fälle gilt (ohne Gerät `dauerhaft: false`).
- Ohne Arasul entscheidet niemand: der Vorgang wird angenommen und bleibt liegen. Die Seite
  sagt das dann selbst.
- Ein Satz an dieser Stelle erspart später eine Enttäuschung. Trag hier ein, was
  ausdrücklich nicht dazugehört.

## Wie sie aufgebaut ist

| Ordner | Was darin liegt |
| --- | --- |
| `app.json` | Das Manifest: Kennung, Version, welche Ordner das Paket mitbringt, welcher Port, welche Grenzen |
| `frontend/` | Die Oberfläche: Vite, React, TypeScript, Tailwind. `npm run build` legt sie nach `dist/`, und von dort geht sie ins Paket |
| `backend/` | Node und ein Dockerfile. Gebaut wird am Gerät, nicht hier |
| `flows/freigabe.md` | Der Flow mit dem Freigabe-Schritt. Der Dateiname ist der Name des Flows |
| `plans/` | `offen/`, `aktiv/` und `erledigt/`. Aktiv ist höchstens einer |
| `build/` | Das fertige Paket. Es entsteht beim Bauen und wird nicht von Hand bearbeitet |

Die Oberfläche, von außen nach innen:

| Datei | Was sie tut |
| --- | --- |
| `src/app.tsx` | Der Rahmen: Fehlerwand, Zwischenspeicher, Thema, Seitenleiste, der Knopf der Seitenleiste im Seitenkopf (`KopfVorne`), Wege, Anmeldung |
| `src/rahmen/basis.ts` | Unter welchem Pfad die App hängt. Sie rät ihn nicht, sie liest ihn |
| `src/rahmen/thema.ts` | Das Thema des Geräts, am eigenen Dokument gelesen und mitgeführt |
| `src/rahmen/anmeldung.tsx` | Wer da ist, aus `api/me`, als Kontext |
| `src/rahmen/schnittstelle.ts` | Die eine Stelle, an der etwas geholt wird |
| `src/rahmen/async-boundary.tsx` | Die drei Ausgänge einer Abfrage, an einer Stelle |
| `src/rahmen/seitenleiste.tsx` | Die Bereiche, im Muster `Seitenleiste`: als Spalte, unter 900 px als Blatt über der Seite. Symbole aus `@marken/symbole`, gezeichnet mit `Icon` |
| `src/rahmen/neu-laden.tsx` | Das Werkzeug „Neu laden" für die Werkzeugleiste im Seitenkopf |
| `src/marken/` | Die Bibliothek des Geräts, gespiegelt: Primitive, Muster, Bausteine, beide Stylesheets. Import über `@marken`. Wird ersetzt, nicht bearbeitet |
| `src/vorgaenge.ts` | Typen und Abfragen der einen Entität dieser App |
| `src/datensaetze.ts` | Stufen, Auswahl, Positionen, Notizen, Anhänge: Typen, Abfragen, Summe und Frist |
| `src/seiten/liste.tsx` | Die Übersicht: Kennzahlen und Board, am Handy als Liste |
| `src/seiten/datensatz.tsx` | Das Blatt eines Datensatzes: Stufenleiste, nächste Aktion, Reiter, Positionen, Auswahl |
| `src/seiten/neu.tsx` | Die Formularseite: einen Entwurf anlegen |
| `src/seiten/freigaben.tsx`, `src/freigaben.ts` | Was auf die angemeldete Person wartet, im Muster `Freigabe`, und die Wege dazu |

Das Backend, von außen nach innen:

| Datei | Was sie tut |
| --- | --- |
| `server.mjs` | Wege, Kopfzeilen, Statuscodes. Sonst nichts |
| `kern/vorgaenge.mjs` | Was mit einem Vorgang passiert. Kennt zwei Anschlüsse, die hereingereicht werden, eine Ablage und ein Gerät, und die Welt sonst nicht: so lässt sich jeder Fall ohne beide prüfen |
| `kern/abschluss.mjs` | Was die Abschluss-Route prüft, bevor sie ein Ergebnis annimmt |
| `kern/suche.mjs` | Was die Suche des Geräts bekommt: höchstens zehn Treffer, unter zwei Zeichen keiner, jede Quelle in der Sicht dessen, der fragt |
| `kern/csv.mjs` | Ein Export als CSV |
| `kern/stufen.mjs`, `kern/auswahl.mjs` | Die Stufen des Boards und die Liste, aus der beim Anlegen gewählt wird |
| `kern/formular.json`, `kern/formular.mjs` | Die Felder des Formulars „Neu“, aus dem Plan, und was ein Wert darin sein darf |
| `kern/weiter.mjs` | Was nach dem Ja einer Stufe kommt: eine weitere Stufe, die nur manchmal kommt, oder nichts |
| `kern/ki.mjs` | Ob Inhalte dieser App an einen KI-Anbieter gehen dürfen, aus dem Plan. Womit das Gerät gerade rechnet, fragt die App es im Betrieb (`geraet.betriebsart()`): selbst, über einen Anbieter oder gar nicht. Ohne KI läuft eine Freigabe trotzdem bis zum Ende. Nur ein Flow, der eine KI braucht, oder ein älteres Gerät bricht ab: dann geht der Vorgang zurück in Arbeit, mit allem, was darin steht. Wechselt das Gerät zu einem Anbieter, startet ein Flow mit KI-Schritt nur mit „ja“; sonst bleibt der Vorgang in Arbeit und sagt, was fehlt (`ablaufSperre` in `arasul.mjs`) |
| `kern/sicht.mjs` | Wer welches Feld des Formulars sieht und einträgt, aus dem Plan; das Backend filtert danach |
| `kern/datensatz.mjs` | Was an einem Datensatz erlaubt ist: welche Stufe aus dem Stand am Gerät folgt, wohin gezogen werden darf, was im Entwurf gesperrt ist, welche Anhänge angenommen werden |
| `ablage/datensaetze.mjs` | Das SQL der Datensätze, Notizen und Anhänge |
| `ablage/vorgaenge.mjs` | Die eine Naht zur Datenbank. Hier steht das SQL der Vorgänge, im Dialekt von PostgreSQL. Eine Ablage je Entität, keine zweite |
| `ablage/db.mjs` | Die Datenbank und ihre Migrationen: am Gerät PostgreSQL, ohne Gerät SQLite, dasselbe SQL. Der Stand steht in der Datenbank selbst |
| `ablage/migrationen/` | Eine Datei je Schritt. Was gelaufen ist, wird nie wieder angefasst. Die Vorlage hält 001 bis 009, die Muster je einen Zehner ab 010, eigene Migrationen beginnen bei 100 |
| `package.json` | Die eine Abhängigkeit, `pg`. Das Gerät holt sie beim Bau |
| `arasul.mjs` | Die Naht zum Gerät. Kein Wert darin, den das Gerät vergibt |
| `arasul.json` | Die Vereinbarung mit dem Gerät. Im Quelltext leer, gefüllt wird sie beim Einspielen |

Die Schnittstelle des Backends, hinter `/apps/{{id}}/api/`:

| Weg | Was er tut |
| --- | --- |
| `GET /lage` | Name der App, ob das Gerät ihr eine Schnittstelle gegeben hat, und ob bleibt, was sie ablegt |
| `GET /vorgaenge` | Alle Vorgänge, vorher am Gerät nachgezogen |
| `POST /vorgaenge` | Vorgang einreichen und den Flow starten, mit `entwurf: true` nur anlegen |
| `GET /stufen`, `GET /auswahl` | Die Stufen des Boards und die Liste zum Wählen |
| `GET /datensaetze`, `GET` und `PUT /datensaetze/<nummer>` | Datensätze lesen und ändern |
| `POST /datensaetze/<nummer>/stufe` | Eine Karte verschieben; die Freigabe reicht ein |
| `GET` und `POST /datensaetze/<nummer>/notizen` | Notizen |
| `GET` und `POST /datensaetze/<nummer>/anhaenge`, `GET` und `DELETE …/anhaenge/<nr>` | Anhänge, roh mit Kopfzeile `x-dateiname` |
| `GET /gesund` | Für den Gesundheitscheck des Containers |
| `GET /agent` | Das Feld `agent` der `app.json`, mit Kennung, Name und Version |
| `GET /suche?q=<text>&limit=<n>` | Höchstens zehn Vorgänge für die Suche in der Kopfleiste des Geräts, nur die, die der Fragende sehen darf |
| `POST /abschluss/freigabe` | Das Ergebnis des Flows annehmen, nur vom Gerät |
| `GET /vorgaenge/<nummer>/original.png` | Das Blatt, das die Freigabe links zeigt |

`GET /api/me` steht nicht in dieser Liste: den beantwortet die Plattform.

**Jedes Ding hat genau eine Stelle.** Die Oberfläche ist gebaut wie die des Geräts: Vite, React,
TypeScript, Tailwind, `react-router`, TanStack Query. Fünf Stellen im Rahmen gibt es je einmal:
`rahmen/basis.ts` liest den Pfad, unter dem die App hängt (`/apps/<id>/`, im Teststand
`/apps/<id>/test/`), `rahmen/thema.ts` das Thema, `rahmen/schnittstelle.ts` ist der einzige
`fetch` (Pfad, Anmeldung, Umschlag der Antwort), `rahmen/anmeldung.tsx` sagt, wer da ist und mit
welcher Rolle, und durch `rahmen/async-boundary.tsx` geht jede Abfrage: lädt, ging schief, ist da.

**Sie beschreibt sich selbst für Agenten.** Das Feld `agent` in `app.json` nennt die Routen, die
ein Agent rufen darf, und das Backend beantwortet `GET agent` aus einer Kopie der `app.json`, die
der Bau daneben legt. `--check` und `--deploy` halten das Feld gegen die App. Seine Form und was
das CLI einer Wurzel damit tut: `.ara/knowledge/root.de.md`, „Die Brücke zum Gerät“.

**Die Suche des Geräts findet ihre Vorgänge.** `GET suche` steht im Feld `agent`, und wer oben im
Gerät tippt, findet die Vorgänge, die er auch in der Liste sieht, mit einem Klick dorthin. Wie das
aussieht und wie ein Muster oder eine eigene Liste mitzieht: `backend/kern/suche.mjs` und
`.ara/knowledge/search.de.md` im Kit.

## Womit man arbeitet

```
node .ara/tools/app.mjs --app {{id}}                        Lage und nächster Schritt
node .ara/tools/app.mjs --app {{id}} --build                Paket bauen
node .ara/tools/app.mjs --device <gerät> --app {{id}} --check
node .ara/tools/app.mjs --device <gerät> --app {{id}} --deploy
node .ara/tools/app.mjs --device <gerät> --app {{id}} --live
```

Auf einem Gerät ohne Arasul geht dieselbe App über Compose:
`node .ara/tools/app.mjs --device <gerät> --app {{id}} --compose`. Was dann fehlt, sagt das
Werkzeug in dem Moment, in dem es aufsetzt.

Beim Bauen läuft `tsc --noEmit` vor `vite build`: ein Typfehler hält den Bau an, statt am
Gerät als leere Seite anzukommen.

## Wie sie aussieht

Ein Stück, und es gehört dem Gerät: die Bibliothek unter `frontend/src/marken/`. Sie ist
ein **Spiegel** des Pakets `packages/marken` aus dem Produkt, Datei für Datei, und
`frontend/src/marken/mirror.json` sagt, aus welcher Fassung sie kommt, welche
Dateien und Abhängigkeiten sie hat und mit welchen Hashes. Drei Sätze liegen darin:

| Satz | Wo |
| --- | --- |
| Primitive | `marken/primitive/` |
| Muster | `marken/muster/` |
| Bausteine (laufen auch ohne Bau) | `marken/*.tsx` |

Dazu die beiden Stylesheets: `marken/theme.css` trägt die Werte beider Themen,
`marken/marken.css` die Regeln der Bausteine. Die `stil.css` dieser App lädt sie in
der Reihenfolge, die das Paket nennt, und mit den zwei Schichtangaben, die dort stehen.

**Das Thema kommt vom Gerät und nicht aus dieser App.** Es gibt zwei, Hell und Dunkel, und
Hell setzt gar nichts: `:root` ist hell. Die Shell schreibt Klasse und `data-theme` in das
Dokument dieser App, bei jedem Wechsel und bei jedem Laden, und schickt denselben Wert als
Nachricht (`{typ: "arasul:theme", theme}`). `rahmen/thema.ts` liest das und rät nicht. Ohne Rahmen gilt die Einstellung des
Betriebssystems, und erst dann schreibt die App selbst.

**Der ganze Ordner wird ersetzt, nicht fortgeschrieben.** Wer darin eine Zeile ändert,
verliert sie beim nächsten Stand, und bis dahin meldet der Wächter des Kits sie:

```
node .ara/tools/marken.mjs          steht der Spiegel an seiner Quelle
node .ara/tools/marken.mjs --sync   ihn nachziehen
```

**Neue Oberfläche entsteht aus diesen Teilen**, importiert über `@marken`, denselben
Namen, unter dem die Oberfläche von Arasul sie kennt. Kein eigenes `<div>` daneben, das
aussieht wie eine Karte, und keine eigene Farbe: eigene Regeln gehören ans Ende von
`stil.css` und benutzen nur die Namen der Marken (`var(--ara-kante)`, `bg-card`), keinen
einzigen Farbwert.

Die Abhängigkeiten der Bibliothek stehen in `frontend/package.json`. Sie wird **mit** dieser
App übersetzt, ist also kein npm-Paket: was sie braucht, muss die App holen. Der Wächter
fragt danach.

**Die Wege der Oberfläche bleiben eine Ebene tief**, also `/vorgaenge` und nicht `/vorgaenge/17`;
die Wege des Backends unter `api/` dürfen tiefer gehen.
Warum, steht im Kopf von `src/rahmen/basis.ts`: die Seite verweist relativ auf ihre Bündel,
weil sie beim Bauen nicht weiß, ob sie im Teststand oder live hängt. Was ein Verweis auf ein
einzelnes Ding braucht, gehört in die Suchanfrage.

## Das Ergebnis eines Flows geht an die App zurück

Liefert der Flow ein Ergebnis (`--felder`, oder ein Mensch bestätigt es), steht im Kopf von
`flows/freigabe.md` `abschluss: { route: "/abschluss/freigabe" }`. Nach der letzten Stufe ruft das Gerät
diese Route des Backends mit dem Ergebnis, den Feldern samt den Korrekturen eines Menschen und der Nummer
des Laufs. **Erst wenn die App mit 2xx antwortet, ist der Lauf fertig**; sonst steht er auf „nicht
übergeben", und ein Administrator löst in der Läufe-Ansicht „erneut" aus.

Die Route steht in `backend/server.mjs`, was sie prüft in `backend/kern/abschluss.mjs`:

- **Das Geheimnis.** Der Aufruf trägt `Authorization: Bearer <Geheimnis>`. Unter welchem Namen das Gerät es
  in den Container legt, schreibt das Kit beim Einspielen aus dem Kontrakt nach `backend/arasul.json`
  (`umgebung.abschluss_token`). Ohne oder mit einem falschen antwortet die App 401 und legt nichts an. Kennt
  sie selbst keines (eine laufende App bekommt es erst mit dem nächsten Einspielen), antwortet sie 503.
- **Die Kennung.** `Idempotency-Key` trägt die Nummer des Laufs in der Form, die der Kontrakt nennt; das Kit
  schreibt sie nach `backend/arasul.json` (`abschluss.kennung`), fehlt sie dort, antwortet die App 503. Zu
  einer Nummer liegt ein Ergebnis genau einmal in `abschluesse`; derselbe Aufruf bei „erneut" bekommt wieder
  2xx und legt nichts doppelt an.
- **Erst speichern, dann 2xx.** Scheitert die Ablage, antwortet die App 500, und der Lauf bleibt „nicht
  übergeben".

Die Tabelle `abschluesse` hält das Ergebnis, die Felder und die Korrekturen als Text; was die App damit
tut, steht dort noch nicht: das Gerüst legt es nur sicher ab. Eine Fach-App liest von hier und führt ihre
Vorgänge nach.

Ein Flow ohne Ergebnis, der nur eine Entscheidung festhält, bekommt keine Route und wird fertig wie bisher.
`/app` fragt nach alldem nicht. Erst wenn jemand wissen will, wo das Ergebnis landet, oder ein Lauf auf
„nicht übergeben" steht, sagt es in einem Satz: der Lauf ist erst fertig, wenn die App das Ergebnis
angenommen hat, und ein Administrator löst in der Läufe-Ansicht „erneut" aus. `--check` hält eine
Abschluss-Route ohne `backend` an, eine Route, die keine Datei des Backends nennt, eine, die der Kontrakt
nicht erlaubt, und ein Gerät vor Kontrakt 11.

## Die App zeigt ihre Freigaben selbst

In `app.json` steht `"zeigt_freigaben": true`, weil diese App eine Seite für Freigaben hat. Damit öffnet
ein Klick in „Für Sie" die App mit `?freigabe=<nummer>` in der Adresse (ohne das Feld öffnet das Gerät die
Freigabe in Arasul). `src/app.tsx` führt vom Anfang der App zur Seite `src/seiten/freigaben.tsx`, die genau
diese Freigabe zeigt, auch nach dem Neuladen. Eine Nummer, die es nicht (mehr) gibt, zeigt die Liste mit einem
kurzen Hinweis. Wer die Seite entfernt, nimmt das Feld mit heraus.

## Ein Ereignis melden, eine Route rufen (Kontrakt 13)

Eine App kann dem Gerät sagen, dass etwas geschehen ist: über den Weg `wege.ereignis_melden` aus
`backend/arasul.json`, mit dem Schlüssel der App, Körper `{"daten": {…}, "einreicher": "<Konto>"}`, beides freiwillig. Das Gerät startet jeden
Flow dieser App, der im Kopf unter `ausloeser` `{typ: ereignis, ereignis: <name>}` nennt, und antwortet sofort
mit `laeufe` und `nicht_gestartet`, ohne auf die Läufe zu warten. `daten` werden die Argumente des Flows mit
demselben Namen. Den Weg schreibt das Kit beim Einspielen aus dem Kontrakt dorthin; steht dort `null`, kennt
das Gerät ihn nicht. Den Auslöser schreibt `--ausloeser "ereignis:<name>"` bei `--new`.

Ein Flow kann umgekehrt Routen einer App rufen: im Kopf `routen` (je Eintrag `methode`, `pfad`, freiwillig `app`
und `zweck`, höchstens 20), im Ablauf das Werkzeug `route_aufrufen`. Das eine gilt nur mit dem anderen. Beide Schreibweisen gehen,
als Zeilen und in Klammern (`routen: [{ methode: GET, pfad: /vorgaenge }]`, `werkzeuge: [route_aufrufen]`).
`--check` hält beides zusammen. Wer das Ereignis melden darf, wen das Gerät als Rufenden einsetzt und was es
vor dem Aufruf prüft, sagt `app.mjs --device <gerät> --contract`, nicht diese Seite.
