> **Vorlage: Anlage "Leistungsbeschreibung".**
>
> Sie legt fest, was geschuldet ist. Was hier nicht steht, ist nicht zugesagt. Deshalb
> ist sie das Papier, das dich am meisten schützt, und deshalb wird sie nie aus einem
> alten Angebot kopiert.
>
> **Warum es diese Anlage gibt, rechtlich.** Die Verträge verweisen auf sie: die
> `endkundenbedingungen.md` in Ziffer 4 (Beschaffenheit, Abschnitt 2 und 3), Ziffer 5
> (Schutzmaßnahmen, Abschnitt 8) und Ziffer 7 (Erweiterungen, Abschnitt 6). Dieselben
> Blöcke stehen im Abo-Vertrag von Arasul mit einem Direktkunden in Ziffer 7, 10 und
> 11 und im Partnervertrag in Ziffer 9, 11 und 12. Ein Verweis ins Leere vereinbart
> keine Beschaffenheit, darum bleiben die Nummern der Abschnitte, wie sie sind. Ohne
> diese Anlage zählt, was der Kunde nach den Umständen erwarten durfte, im Zweifel
> also das, was er in einer Vorführung gesehen hat.
>
> **So füllst du sie:** `.ara/knowledge/paperwork.md`, Abschnitt "Die
> Leistungsbeschreibung füllen". Kurzfassung: Spiegel
> holen, Gerät befragen, Reifegrad je Bereich setzen, Abschnitt 4 und 6 aus dem
> konkreten Fall füllen, Abschnitt 7 messen, Abschnitt 8 mit dem Kunden durchgehen.
>
> **Was das Gerät sagen kann, füllt ein Werkzeug:**
> `node .ara/tools/service-description.mjs --device <geraet>` trägt
> Softwarestand, Kontraktfassung, Modelle und installierte Apps ein und schreibt
> zu jedem Wert dazu, woher er kommt. Was es nicht messen konnte, bleibt als
> Platzhalter stehen und wird genannt.
>
> **Werte kommen vom Gerät oder aus dem Spiegel, nie aus dieser Vorlage.** Die Tabelle
> in Abschnitt 2 ist ein Beispiel und trägt ein Datum; hol sie frisch.
>
> **Stand der Durchsicht: 02.01.2027, gegen Arasul 0.17.0.** Ein älteres Gerät kann
> weniger. Eine Zeile in Abschnitt 3, die es dort nicht gibt, streichst du. Der Löschweg
> in Abschnitt 8 nennt seine Fassung selbst.

---

# Anlage: Leistungsbeschreibung

Zu Vertrag: {Angebotsnummer oder Vertragsdatum} · Kunde: {Firma}\
Gerät: {Modell, Seriennummer} · Softwarestand: {Fassung, vom Gerät gelesen}\
Kontraktfassung des Geräts: {Zahl, vom Gerät gelesen}\
Erhoben am: {JJJJ-MM-TT} · Erhoben gegen: {den Spiegelstand oder das gelieferte Gerät}

## 1 Gegenstand und Entwicklungsstand

Gegenstand ist die Software Arasul in dem oben genannten Stand, auf dem oben
genannten Gerät. Arasul betreibt die Apps eines Unternehmens auf dessen eigenem
Server: Anmeldung, Freigabe je Person, Abläufe, Sicherung und Aktualisierung.
Gerät ist auch ein Server, den der Kunde bei einem Anbieter seiner Wahl mietet.

Die Software wird für die Laufzeit des Abos zur Nutzung überlassen. Ein Erwerb
der Software findet nicht statt.

**Die Software befindet sich im Vorserienstand.** Sie wird laufend
weiterentwickelt. Der Vertragspartner nutzt sie in Kenntnis dieses Umstands.
Was sie zum Zeitpunkt der Übergabe kann, ist abschließend in Abschnitt 3
beschrieben.

Die Software ist dafür bestimmt, Arbeitsvorgänge mit menschlicher
Letztentscheidung zu unterstützen. **Sie ist nicht dafür bestimmt, einen
Arbeitsvorgang ohne Rückfallebene zu tragen.** Der Betreiber hält für jeden
Vorgang, den er mit der Software unterstützt, ein Verfahren vor, das auch ohne
sie durchführbar ist.

## 2 Zielplattform und Stand der Erprobung

Die Tabelle zeigt den Stand vom 01.01.2027 aus dem Plattformkatalog des Herstellers.

<!-- Die Tabelle ist ein Muster. Vor jedem Angebot neu holen, mit dem Datum darüber:
`node .ara/tools/mirror.mjs --refresh`, dann config/platforms/*.json im Spiegel. -->

| Plattform | Stand der Erprobung | Bedeutung |
| --- | --- | --- |
| NVIDIA Jetson AGX Orin 64GB | **live** | auf echter Hardware betrieben und abgenommen |
| NVIDIA Jetson Thor 128GB | emulation | nur nachgebildet geprüft, nicht auf dieser Hardware |
| Workstation mit NVIDIA RTX PRO 6000 | emulation | nur nachgebildet geprüft, nicht auf dieser Hardware |
| Linux-Server ohne lokale KI | emulation | in einer virtuellen Maschine geprüft, nicht auf einem gemieteten Server |
| NVIDIA DGX Spark | follow-up | nicht geprüft |
| NVIDIA DGX Station | follow-up | nicht geprüft |
| Generischer x86-Server mit NVIDIA-GPU | follow-up | nicht geprüft |

**Für jede Plattform, die hier nicht als `live` ausgewiesen ist, wird keine
Leistungsfähigkeit, Kompatibilität oder Funktionsfähigkeit zugesichert.**

Plattform in diesem Fall: **{Plattform}**, Stand der Erprobung
**{live | emulation | follow-up}**.

<!-- Ist die Plattform nicht `live`, ist der Vorbehalt zwingend: im Angebot unter
"Vorbehalte" und in dem Vertrag, den du mit deinem Kunden schließt. -->

## 3 Funktionsbereiche und Reifegrad

Jeder Funktionsbereich trägt eine von drei Stufen, und sie bedeuten
Verschiedenes:

| Stufe | Bedeutung | Rechtsfolge |
| --- | --- | --- |
| **abgenommen** | bei der Übergabe vorgeführt und im Übergabeprotokoll abgezeichnet | geschuldete Beschaffenheit |
| **in Erprobung** | vorhanden, aber nicht Gegenstand der Abnahme | keine zugesicherte Eigenschaft, Nutzung auf eigenes Risiko |
| **Vorschau** | sichtbar, noch nicht fertiggestellt | nicht Vertragsgegenstand, kann sich ändern oder entfallen |

<!-- Die Spalte "Reifegrad" wird je Lieferung aus der Geräteabnahme gefüllt, nicht
abgeschrieben. Was am Gerät nicht eingeschaltet ist, etwa Firmenordner, Terminal
oder eine eigene Adresse, führst du nicht vor: "in Erprobung", und in die Anmerkung
kommt "nicht eingerichtet". Die Kopie an einen Speicher außer Haus ist vom
Hersteller nur gegen ein Testziel geprüft: "abgenommen" erst, wenn sie an diesem
Gerät an dieses Ziel gelaufen ist und einmal zurückgeholt wurde. -->

| Funktionsbereich | Reifegrad | Anmerkung |
| --- | --- | --- |
| Anmeldung, Nutzer und Rollen | {Stufe} | ein Konto je Person, Rollen Administrator und Mitarbeiter; das Recht in der Werkstatt (alle Rückmeldungen sehen, Apps live schalten, Terminal) vergibt der Administrator je Person |
| Zweiter Faktor bei der Anmeldung | {Stufe} | Code aus einer Authenticator-App und Wiederherstellungscodes, für Administratoren; Pflicht, wenn das Gerät aus dem Internet erreichbar ist; Mitarbeiter können ihn nicht einrichten |
| Apps einspielen, testen und live schalten | {Stufe} | Teststand und Livestand je App, eigene Datenbank je App und Stand; zu den Apps selbst siehe Abschnitt 6 |
| Freigabe der Apps je Person | {Stufe} | ein Mitarbeiter erreicht nur, was ihm freigegeben ist; zur Trennung innerhalb einer App siehe Abschnitt 4 |
| Abläufe und Automatisierung | {Stufe} | Start von Hand, nach Zeitplan oder durch ein Ereignis der App; jeder Lauf ist mit seinen Schritten nachlesbar |
| Freigaben durch einen Menschen | {Stufe} | ein Ablauf hält an, bis eine Person bestätigt oder ablehnt; wer eingereicht hat, entscheidet nicht selbst, soweit der Ablauf eine einreichende Person kennt |
| Rückmeldungen zu Apps | {Stufe} | Text und auf Wunsch ein Bildschirmfoto, gespeichert auf dem Gerät |
| Firmenordner | {Stufe} | gemeinsame Dateiablage mit Rechten je Ordner und Abgleich am Rechner; ein eigener Dienst, der nur läuft, wenn er eingeschaltet wurde |
| Lokale Sprachmodelle laden, wechseln und entfernen | {Stufe} | nur mit unterstützter NVIDIA-Grafikeinheit; genutzt werden sie von Apps und Abläufen; Bezug siehe Abschnitt 7, Messwerte siehe Abschnitt 5 |
| Externer KI-Anbieter | {Stufe} | für das ganze Gerät, wenn es ohne lokale KI läuft, oder für einen einzelnen Ablauf; im Auslieferungszustand nicht eingerichtet, siehe Abschnitt 4 und 7 |
| Text aus Dokumenten und Bildern lesen | {Stufe} | Schnittstelle für Apps und Abläufe; die Ergebnisse prüft ein Mensch |
| Schnittstelle mit Schlüsseln | {Stufe} | für Apps und für das Ara-Kit; den Umfang nennt der Kontrakt des Geräts in der oben genannten Fassung |
| Ausgang ins Internet je App | {Stufe} | eine laufende App erreicht nur die Adressen, die in ihrer Beschreibung stehen; gezählt wird je App und Adresse, ohne Inhalt |
| Terminal im Browser | {Stufe} | nur, wenn eingerichtet, und nur für Personen mit dem Recht in der Werkstatt; aus, wenn das Gerät aus dem Internet erreichbar ist |
| Datensicherung und Wiederherstellung | {Stufe} | jede Nacht, verschlüsselt, auf das Gerät und auf einen Datenträger oder eine Freigabe im Netz, wenn vorhanden; Pflichten des Betreibers siehe Abschnitt 8 |
| Sicherung außer Haus | {Stufe} | zusätzlich an einen Speicher des Betreibers über SFTP oder S3, verschlüsselt; nur, wenn eingetragen |
| Aktualisierung der Software | {Stufe} | auf Knopfdruck oder auf Wunsch nachts, mit Sicherung vorher und Rückweg auf die vorige Fassung |
| Überwachung und Selbstheilung | {Stufe} | Zustand in der Verwaltung, Hinweise an Administratoren in der Oberfläche; keine Verfügbarkeitszusage |
| Eigene Adresse im Internet | {Stufe} | eigene Domain mit öffentlichem Zertifikat; nur, wenn eingerichtet |
| Fernwartungszugang | {Stufe} | nur, wenn eingerichtet, siehe Abschnitt 7; für jeden Zugriff gilt die Vereinbarung zur Auftragsverarbeitung nach Ziffer 9 der Endkundenbedingungen |
| Auskunft und Löschung je Person | {Stufe} | die gespeicherten Angaben zu einem Konto als JSON-Datei; was eine App in ihrer eigenen Datenbank hält, beauskunftet die App |
| Zurücksetzen des Geräts | {Stufe} | in der Oberfläche bleiben die Dateien im Firmenordner und die Sicherungen stehen; vollständig nur mit dem Skript auf dem Gerät, siehe Abschnitt 8; geladene Sprachmodelle bleiben auch dann |

## 4 Was ausdrücklich nicht Vertragsgegenstand ist

Diese Liste ist Teil der Beschaffenheitsvereinbarung. Was hier steht, ist nicht
geschuldet, auch wenn es technisch vorhanden erscheint.

- **Eine Mandantentrennung durch das Gerät.** Jede Person arbeitet mit einem
  eigenen Konto, und welche App sie sieht, gibt ein Administrator je App frei.
  Innerhalb einer App trennt das Gerät nicht nach Mandanten; eine solche Trennung
  ist nur geschuldet, wenn die Beschreibung dieser App sie ausdrücklich nennt.
  Wer als Administrator oder über den Wartungszugang auf das Gerät zugreift,
  kann die Daten aller Apps erreichen. Wer Mandanten auch gegenüber diesem
  Personenkreis getrennt halten muss, benötigt mehrere Geräte
- **Eine bestimmte Verfügbarkeit**, Reaktionszeit, Wiederherstellungszeit oder
  Antwortzeit
- **Eine bestimmte Ausgabequalität** oder die inhaltliche Richtigkeit einer
  Ausgabe
- **Hochverfügbarkeit, Ausfallsicherheit, Lastverteilung, Clusterbetrieb**
- **Eine eigene Oberfläche für Gespräche mit einem Sprachmodell** und eine Suche
  über den Inhalt von Dateien. Beides leistet die Software nicht selbst; eine App
  kann es, dann gilt Abschnitt 6
- **Die Entwicklung, Pflege und der Betrieb von Apps und anderen
  Erweiterungen**, siehe Abschnitt 6
- **Externe KI-Anbieter.** Die Anbindung ist möglich und im Auslieferungszustand
  nicht eingerichtet. Vertrag, Kosten, Rechtsgrundlage und die Frage, welche
  Inhalte dorthin gehen, liegen beim Betreiber
- **Coding-Agenten** wie Claude Code oder Codex. Sie sind Dienste Dritter mit
  eigenen Verträgen
- **Der Server selbst**, sein Betriebssystem, seine Miete und der Vertrag mit
  seinem Anbieter, soweit das Angebot sie nicht nennt
- **Eine Verschlüsselung des Datenträgers im Gerät.** Verschlüsselt ist die
  Sicherung, nicht der laufende Datenbestand
- **Migration von Daten aus Altsystemen**, soweit nicht gesondert beauftragt
- **Schulung**, soweit nicht gesondert beauftragt
- **Funktionen, die in Abschnitt 3 als "Vorschau" ausgewiesen sind**

## 5 Messwerte und ihre Bedeutung

Bei der Übergabe werden Messwerte protokolliert, etwa die Antwortzeit eines
Sprachmodells. **Diese Werte dokumentieren den Vorgang und sind keine zugesicherte
Eigenschaft.** Antwortzeit, Durchsatz und Ausgabequalität hängen von Modell,
Anfragelänge, Vorlauf, Auslastung und Umgebungstemperatur ab.

Womit das Gerät bei der Übergabe rechnet: **{eigene Modelle | KI-Anbieter mit
Namen | keine KI}**.

Eingesetztes Sprachmodell bei der Übergabe: **{Kennung und Fassung}**. Modelle
und Anbieter können vom Betreiber gewechselt werden; damit ändert sich das
Verhalten, und die Messwerte der Übergabe gelten dann nicht mehr.

## 6 Erweiterungen

Die Plattform sieht vor, dass eigene Erweiterungen und Software Dritter gebaut,
installiert und angebunden werden. Erweiterungen sind insbesondere Apps und
Abläufe, die nicht von Arasul geliefert werden. **Erweiterungen sind nicht
Bestandteil der Lieferung**, auch dann nicht, wenn die Plattform ihre Installation
vorsieht oder erleichtert.

Wer eine Erweiterung installiert, betreibt oder anbindet, ist für sie allein
verantwortlich, einschließlich Auswahl, Lizenzierung, Konfiguration, Betrieb,
Aktualisierung, Datenschutz und Rechtsgrundlage.

Bei Übergabe installierte Erweiterungen: **{keine | Liste mit Fassung und
Lizenzgeber}**.

## 7 Verbindungen nach außen

Die Verarbeitung findet auf dem Gerät statt, außer der Betreiber richtet einen
externen KI-Anbieter ein. Von sich aus baut die Software Verbindungen nach außen
nur in den folgenden Fällen auf:

| Anlass | Ziel | Wann, und wie es sich vermeiden lässt |
| --- | --- | --- |
| Installation und Einspielen einer neuen Fassung | www.arasul.de (Installation), github.com, registry-1.docker.io; baut das Gerät Programmteile selbst, auch die Paketquellen von Debian, Ubuntu, Alpine, npm und PyPI, für die NVIDIA-Laufzeit nvidia.github.io | nur, wenn jemand installiert oder aktualisiert, oder nachts, wenn der Administrator das eingeschaltet hat |
| Nach einer neuen Fassung sehen | api.github.com; übermittelt wird die installierte Fassung | wenn ein Administrator die Oberfläche oder die Verwaltung öffnet, wenn das Ara-Kit danach fragt und nachts, wenn eingeschaltet; kein Schalter, an der Firewall zu sperren |
| Sprachmodell laden | registry.ollama.ai, huggingface.co, hf.co | bei der Installation mit lokaler KI und wenn ein Administrator ein Modell lädt |
| App einspielen | registry-1.docker.io und die Paketquellen, die ihre Bauanleitung nennt | nur beim Einspielen; der Bau läuft nicht über den Ausgang je App |
| Laufende App | {Adressen aus der Beschreibung jeder App, oder "keine"} | nur diese Adressen; ohne Eintrag erreicht eine App das Internet nicht |
| Externer KI-Anbieter | {Anbieter und Adresse, oder "nicht eingerichtet"} | nur, wenn eingetragen; dorthin geht, was eine App oder ein Ablauf dem Modell gibt |
| Sicherung außer Haus | {Speicher des Betreibers, oder "nicht eingerichtet"} | nur, wenn eingetragen; verschlüsselt, bevor sie das Gerät verlässt |
| Zertifikat für die eigene Domain | acme-v02.api.letsencrypt.org | nur mit eigener Domain; ihr Name steht danach in öffentlichen Verzeichnissen |
| Fernwartung | {Vermittlungsnetz, direkt im Netz des Kunden, oder "nicht eingerichtet"} | nur, wenn eingerichtet; der Betreiber schaltet sie in der Verwaltung ab. Das Programm für das Vermittlungsnetz kommt bei der Einrichtung von tailscale.com |
| Terminal im Browser | jede Adresse, die die angemeldete Person aufruft, etwa ihr Coding-Agent | nur, wenn eingerichtet |
| Warnungen und Lebenszeichen an eine fremde Adresse | {Adresse, oder "nicht eingerichtet"} | im Auslieferungszustand aus; die Oberfläche hat dafür kein Feld |
| {weitere, aus der Geräteprüfung} | {Ziel} | {wann, und wie abschaltbar} |

Die genannten Adressen verweisen beim Herunterladen zum Teil auf weitere Server
desselben Anbieters. Wer sie erreicht, sieht dabei die Internetadresse des Geräts.

Die Lizenz wird auf dem Gerät geprüft, ohne Verbindung nach außen. Nutzungsdaten
sendet das Gerät nicht an Arasul. Was das Betriebssystem des Servers aufbaut, etwa
Zeitabgleich, Namensauflösung und eigene Aktualisierungen, gehört zum Betrieb des
Servers und steht nicht in dieser Tabelle.

<!-- Diese Tabelle wird je Lieferung gegen das Gerät gemessen, nicht abgeschrieben.
Eine absolute Aussage ("keine Verbindung nach außen") ist mit einem einzigen
Gegenbeispiel widerlegt, und danach hat der Kunde einen Anknüpfungspunkt für
§ 444 BGB. Was nicht eingerichtet ist, bleibt in der Tabelle und heißt "nicht
eingerichtet": der Kunde soll sehen, was möglich wäre. Die Adressen einer App
stehen in ihrer app.json unter "verbindungen", den KI-Anbieter nennt
`node .ara/tools/app.mjs --device <geraet> --contract`. Wie gemessen wird, steht im
Nachweis Datenverarbeitung, Abschnitt 3. Ein Tunnel über einen weiteren Anbieter,
am Server von Hand eingeschaltet, ist eine eigene Zeile. -->

## 8 Schutzmaßnahmen, die der Betreiber vor der Inbetriebnahme einrichtet

<!-- Diese Liste trägt Absatz 3 des Blocks W3: in den Endkundenbedingungen Ziffer 5,
im Abo-Vertrag von Arasul mit einem Direktkunden Ziffer 10, im Partnervertrag
Ziffer 11. Ein bloßer Hinweis auf die Fehlbarkeit von Ausgaben genügt nach OLG Hamm,
Urteil vom 12.05.2026, 4 UKl 3/25, nicht; es müssen Schutzmaßnahmen daneben stehen.
Das Urteil ist nicht rechtskräftig, Revision zum BGH zugelassen. -->

- [ ] **Vier-Augen-Prinzip** für jede Ausgabe, die rechtliche oder
      wirtschaftliche Wirkung entfaltet. Wer unterschreibt, prüft
- [ ] **Benannte sachkundige Person** je Vorgang, die Ausgaben freigibt
- [ ] **Nachweisliche Unterweisung** der Personen, die mit dem System arbeiten,
      darüber, dass Ausgaben unrichtig sein können, auch wenn sie plausibel
      wirken. Datum und Teilnehmer festhalten
- [ ] **Rückfallebene** je unterstütztem Vorgang, siehe Abschnitt 1
- [ ] **Zugänge**: eigene Anmeldung je Person, kein geteiltes Passwort,
      Administratorzugang nur bei denen, die ihn brauchen, das Startpasswort
      gewechselt, der zweite Faktor für Administratoren eingerichtet
- [ ] **Schlüssel der Einrichtung abgelöst**: Der Schlüssel für das Ara-Kit, der
      bei der Einrichtung entstand, ist widerrufen und durch einen eigenen ersetzt.
      Ein neuer Schlüssel allein genügt nicht, der alte gilt bis zum Widerruf. Die
      Datei, in der die Installation die ersten Zugangsdaten ablegt, ist gelöscht
- [ ] **Datensicherung**: eine Kopie liegt außerhalb des Geräts, bei einem
      gemieteten Server außerhalb dieses Servers. Sicherungsprotokoll wöchentlich
      prüfen, Fehlschläge unverzüglich melden, mindestens einmal eine
      Wiederherstellung erproben
- [ ] **Wiederherstellungscode** der Sicherung getrennt vom Gerät verwahrt. Ohne
      ihn lässt sich die Sicherung auf keinem anderen Gerät öffnen, auch nicht
      durch Arasul
- [ ] **Firewall und Aktualisierungen**: Die Firewall öffnet nur, was gebraucht
      wird. Betriebssystem und Arasul werden zeitnah aktualisiert
- [ ] **Zutritt und Weitergabe**: Das Gerät steht geschützt. Vor Reparatur,
      Rückgabe, Weitergabe oder Kündigung eines gemieteten Servers löscht der
      Administrator in Arasul unter Verwaltung, Daten, "Vor Rückgabe oder Verkauf
      alles löschen" (ab Arasul 0.17.0) und bewahrt den Bericht darüber auf. Auf
      einem älteren Gerät, oder wenn die Oberfläche nicht mehr läuft, geschieht
      das mit dem Skript zum Werksreset, oder der Datenträger wird entfernt.
      "Inhalte zurücksetzen" und "Auslieferungszustand" genügen dafür nicht.
      Kopien außerhalb des Geräts (Datenträger, Ziel der Sicherung außer Haus,
      verbundene Rechner) löscht der Betreiber gesondert
- [ ] **Ausgeschlossene Verwendungen** nach Ziffer 5 Absatz 4 der
      Endkundenbedingungen im Haus bekannt gemacht

Der Betreiber bestätigt die Einrichtung dieser Maßnahmen im
Übergabeprotokoll.

## 9 Betriebsvoraussetzungen beim Betreiber

- Bei einem Gerät im Haus: Stellplatz, Stromversorgung, Netzanbindung, Kühlung
- Bei einem gemieteten Server: der Vertrag mit dem Anbieter, einschließlich einer
  Vereinbarung zur Auftragsverarbeitung, und ein Zugang zum Server
- Ein Ansprechpartner mit Entscheidungsbefugnis
- Zugänge zu den anzubindenden Systemen
- Datenexport nach Ende des Abos: Nach Ablauf arbeitet die Software 30 Tage weiter
  und steht danach nur noch zum Lesen bereit. Lesen und mitnehmen lassen sich die
  Dateien im Firmenordner in ihrem ursprünglichen Format, die Auskunft je Person
  als JSON und eine Sicherung des ganzen Geräts. Sie enthält die Datenbanken, auch
  die der Apps, als SQL und die Dateien unverändert, und öffnet sich mit dem
  Wiederherstellungscode und dem quelloffenen Programm restic, ohne Arasul. Einen
  Export auf Knopfdruck für die Inhalte einer App gibt es nur, wenn die App ihn hat
- {Weiteres aus dem konkreten Fall}

---

<!--
VOR DEM VERSENDEN ABARBEITEN:
- [ ] Abschnitt 2: Plattform eingetragen und ihr verification-Feld frisch aus
      config/platforms/<id>.json gelesen. Nicht aus dieser Vorlage übernehmen
- [ ] Abschnitt 3: jede Zeile auf eine der drei Stufen gesetzt. Keine Zeile
      leer. "abgenommen" nur, wenn es im Übergabeprotokoll auch abgezeichnet
      wird. Eine Zeile, die hier "abgenommen" trägt und dort nicht vorgeführt
      wird, ist ein Widerspruch zu deinen Lasten
- [ ] Übergabeprotokoll passend gemacht: Für jede abgenommene Zeile steht dort
      ein Funktionsnachweis, der sie vorführt. "Erklärt" ist nicht vorgeführt.
      Diese Bereiche haben dort keinen. Trägt einer davon "abgenommen", ergänzt du
      in deiner Kopie eine Zeile für ihn:
      * Apps einspielen, testen und live schalten
      * Rückmeldungen zu Apps
      * Text aus Dokumenten und Bildern lesen
      * Schnittstelle mit Schlüsseln
      * Terminal im Browser
      * Aktualisierung der Software
      * Überwachung und Selbstheilung
      * Auskunft und Löschung je Person
      * Zurücksetzen des Geräts
- [ ] Übergabeprotokoll, Fernwartung: Der Nachweis Datenverarbeitung, Abschnitt 2
      und 5, verweist für den gewählten Weg dorthin. Trag in deiner Kopie ein, ob
      sie direkt, über das Vermittlungsnetz oder gar nicht eingerichtet ist
- [ ] Abschnitt 5: womit das Gerät rechnet, Modellkennung und Fassung vom Gerät
      gelesen
- [ ] Abschnitt 6: installierte Erweiterungen aufgeführt, oder ausdrücklich
      "keine"
- [ ] Abschnitt 7: gegen das Gerät gemessen, nicht abgeschrieben. KI-Anbieter,
      Ziel der Sicherung, Fernwartung und die Adressen jeder App eingetragen
- [ ] Abschnitt 8: der Schlüssel der Einrichtung ist widerrufen.
      `node .ara/tools/device.mjs --name <geraet> --keys` zeigt, welche gelten
- [ ] Softwarestand und Kontraktfassung vom Gerät gelesen, nicht aus einem
      älteren Angebot übernommen
- [ ] Kein {Platzhalter} mehr im Text

WARUM DIE STUFE "in Erprobung" EXISTIERT. Ohne sie müsste jede vorhandene
Funktion entweder zugesagt oder verschwiegen werden. Verschweigen einer
vorhandenen, aber unfertigen Funktion ist der gefährlichere Weg: der Kunde
findet sie, benutzt sie und hält sie für geschuldet. Die Stufe macht sie
sichtbar und nimmt sie zugleich aus der Beschaffenheit.
-->
