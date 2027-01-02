# Was sich am Ara-Kit geändert hat

Der Stand dieses Kits steht in `.ara/VERSION`. Diese Datei sagt, was zwischen
zwei Ständen dazugekommen ist und bis zu welcher Kontraktfassung ein Stand mit
einem Gerät zusammenarbeitet. `/init` liest beides vor, bevor es einspielt, und
`node .ara/tools/update.mjs --check` sagt, von welchem Stand auf welchen es
ginge.

**Die Zeile `Kontrakt: bis <zahl>` ist keine Aussage über ein Gerät.** Sie sagt,
welche Fassungen dieses Kit versteht. Welche Fassung ein Gerät führt, sagt sein
Kontrakt, und nur der: `node .ara/tools/app.mjs --device <gerät> --contract`.

Aufbau eines Eintrags: `## <nummer> (<datum>)`, darunter die Kontraktzeile und
die Punkte als Aufzählung. Das Werkzeug liest genau diese Form, siehe
`.ara/tools/lib/version.mjs`. Die englische Fassung dieser Datei ist
`.ara/CHANGELOG.md` und trägt dieselben Nummern und dieselben Punkte.

## 0.129.0 (2027-01-02)

Kontrakt: bis 17

- **Das Startpasswort passt jetzt immer zur Regel des Installers:** Großbuchstabe, Kleinbuchstabe und Ziffer. Bisher fehlte in etwa einem von 60 Fällen eines davon. Dann endete die Installation bei „Administrator-Konto“, ohne einen Grund zu nennen. Das gilt auch für ältere Fassungen von Arasul.
- **Liegt noch ein unpassendes Startpasswort in der Ablage, ersetzt das Kit es beim nächsten Versuch** und sagt das. Bisher scheiterte jeder weitere Versuch am selben Eintrag.
- **Das Passwort eines bestehenden Kontos fasst das Kit nicht an.** Ersetzt wird nur, wenn am Gerät sicher noch kein Konto entstanden ist. Lässt sich das nicht lesen, hält das Kit vorher an.

## 0.128.0 (2027-01-02)

Kontrakt: bis 17

- **Vor einer Adresse im Internet fragt das Kit das Gerät selbst,** wer noch ein Startpasswort oder keinen zweiten Faktor hat. Das geht ab Arasul 0.23.0. Ein älteres Gerät fragt das Kit wie bisher.
- **Zurück ins private Netz:** Ab Arasul 0.23.0 merkt sich das Gerät die private Adresse, die jemand von Hand genannt hat, und das Kit verlässt sich darauf. Es nennt sie auch vorher, wenn daneben ein anderes privates Netz läuft.
- **Ist das Zertifikat da, aber Arasul antwortet unter dem Namen noch nicht,** sagt das Kit genau das und was als Nächstes kommt. Bisher hätte es „kein Zertifikat“ gesagt und eine falsche Ursache genannt.

## 0.127.0 (2027-01-02)

Kontrakt: bis 17

- **In den Gratismonaten spricht das Kit nicht mehr von Bezahlung.** Nach dem Freischalten sagt es „Gratis bis <Datum>, endet von selbst“ und nennt keinen Aufruf für eine Verlängerung. Bisher stand dort „Bezahlt bis“, und wer gratis gestartet war, musste eine Abbuchung fürchten.
- **Beim Abo bleibt der Satz, wie er war.** Weiß das Kit nicht sicher, woher der Code stammt, sagt es „Gültig bis <Datum>“: bei einem Code, den ein älteres Kit hinterlegt hat oder der nur für einen Aufruf eingefügt wurde.
- **Sind die Gratismonate vorbei,** sagt das Kit, dass sie von selbst endeten und wie es zu einem Abo kommt, statt zum Erneuern eines Abos aufzufordern, das es nie gab.

## 0.126.0 (2027-01-02)

Kontrakt: bis 17

- **Nach der Installation sagt das Kit, wie es weitergeht, auch in der Firma:** die Adresse für den Browser, den Benutzernamen und wo das Startpasswort liegt. Bisher stand das nur bei einem gemieteten Server da, und der Benutzername nirgends.
- **Verlangt sudo am Server ein Passwort, hält das Kit vorher an.** So kommt jeder gewöhnliche Ubuntu Server aus der Installation. Das Kit ändert nichts und nennt eine Zeile, die der Mensch einmal selbst am Terminal aufruft.
- **Nach der ersten Anmeldung gilt das Startpasswort nicht mehr.** Weist das Gerät es ab, nennt das Kit den Befehl, mit dem der Mensch das neue ablegt.
- **Die Liste nach der Installation trägt nur noch, was etwas sagt.** Hinweise aus fremden Paketen und bloße Zählzeilen fallen weg. Ist kein Schritt ausgefallen, heißt sie „Was dem Installer auffiel“.
- **Eine App freigeben, die noch nicht am Gerät ist:** das Kit sagt es und nennt den Befehl für den Teststand, statt „Invalid reference“.
- **Nach dem Live-Schalten** nennt das Kit die Adresse der App und den Befehl, der sie für live freigibt: eine Freigabe im Teststand gilt dort nicht.
- **Antwortet das Portal nicht, oder reißt das Herunterladen ab,** sagt das Kit das und was hilft, statt „fetch failed“.
- **Die Installation wird auf einem leeren Ubuntu geprüft**, in der Firma und gemietet, vom ersten Befehl bis zur App live, mit Gegenproben zum Installationscode (`.github/workflows/fresh-server.yml`).

## 0.125.0 (2027-01-02)

Kontrakt: bis 17

- **Kein Fall bleibt mehr stecken.** Aus der Klärung führt ein Weg nach „Abgelehnt“, mit Grund. Einen zu niedrigen Betrag berichtigt auch, wer ihn sieht und eine Stufe entscheidet; kann es niemand, sagt das Kit es beim Plan. Ein Haken am falschen Fall lässt sich zurücknehmen, und setzen darf ihn nur, wer den Fall in die Spalte zieht, die ihn verlangt.
- **„Vor der Entscheidung“ in der Spalte Pflicht.** Ein Feld oder Anhang (Schätzung, Kostenvoranschlag) darf beim Einreichen fehlen, aber nach dem Ja geht der Fall erst damit weiter. Die Karte steht so lange in „Wartet auf …“, und ein Notfall behält seine Frist.
- **Frist je Spalte.** Die Tabelle „Stände am Board“ hat eine Spalte „Frist“ („3 Arbeitstage“), auch für „Abgelehnt“. Danach trägt die Karte „überfällig“. Eine Zurückweisung, deren Brief fehlt, zählt als offen.
- **Die Karte sagt, worum es geht:** zwei Angaben aus dem Formular, die Akte, bei wem der Fall liegt, wer klärt und was fehlt. Die Suche des Geräts findet auch Angaben aus dem Formular, aber keine, die der Suchende nicht sieht.
- **Was mit Geld zu tun hat, erkennt die App genauer.** Maße und Nummern in einer Notiz verbergen sie nicht mehr, „2 300 sind viel“ schon. Bei einem PDF ohne Art fragt die App, ob Beträge darin stehen.
- **Positionen und Summe folgen der Sicht je Feld**, und das Kit warnt, wenn ein Betrag verborgen ist und die Summe der Positionen nicht.
- **„Die Zugeordneten“ als Konten einer Rolle:** wer die Akte über seine Zuordnung sieht, etwa die Objektleitung des Objekts. Eine neue Akte legt im Formular „Neu“ an, wer jede Akte sieht, nicht mehr nur die Verwaltung. Fragt das Formular die Adresse, die die Akte schon nennt, weist das Kit darauf hin.
- **Die README der App** nennt, wer die App nicht bekommt, und Muster 7 nur noch, wo es eingebaut ist. Die Anfrage nach einem Nein nennt den Wert, der jetzt zählt.
- **`/init` füllt nichts mehr still.** Eine Vorgabe, die niemand gewählt hat, steht im Profil unter `defaults` und wird genannt.
- **Der Riegel lässt eigene Ordner im Ablageort für Zwischendateien löschen** und hält alles im Benutzerverzeichnis fest, auch über `..`, `$HOME` oder in einem Aufruf ans Gerät.
- **Leistungsbeschreibung, Übergabeprotokoll und Datenverarbeitung** stehen auf Arasul 0.17.0: der Löschweg „Vor Rückgabe oder Verkauf alles löschen“. Aus dem Wissen ist der Chat des Geräts verschwunden, den es nicht gibt.

Eine App von vorher läuft weiter. Die neuen Regeln bekommt sie, wenn sie aus der Vorlage neu angelegt wird.

## 0.124.0 (2027-01-01)

Kontrakt: bis 17

- **Wer entscheidet, folgt dem Prozessblatt.** Nennt das Blatt für eine Stufe eine Person oder Rolle, und Plan oder App geben sie den Administratoren, allen oder lassen sie offen, halten `app.mjs --plan-aktiv`, `--formular`, `--build`, `--check` und `process.mjs --check` an, nennen die Zeile und schlagen die Konten vor. Bisher ging „admin“ mit einem Satz durch.
- **`--new --prozess --device` setzt das Konto von selbst**, wenn genau ein Konto am Gerät den Namen aus dem Blatt trägt. Sonst bleibt die Frage im Interview. `app.mjs --device <gerät> --konten` zeigt die Namen der Konten und sonst nichts.
- **Nur die Konten aus `ENTSCHEIDER` zählen.** Lässt das Gerät jemand anderen entscheiden, zählt es nicht, und die Stufe wird neu angefragt, auch unter dem Muster „clients“ und im Zwilling nach einer Klärung.
- **Ein Eilfall folgt dem Feld des Formulars.** „Bei einem Auto, das nicht mehr fährt“ fragt das Ja/Nein-Feld oder die Auswahl dazu, auch wenn das Feld umgekehrt fragt. Ein Text, der zufällig gleich lautet, macht keinen Fall mehr eilig. Passt kein Feld, sagen es `--build` und `--check`.
- **Eine Bedingung wartet auf ihren Wert.** Eine Stufe „über 500 Euro“ entfällt nicht mehr, weil der Betrag noch fehlt, und nach einem Nein liest sie den neuen Betrag, wenn er dasselbe meint oder das Blatt sagt, dass er stattdessen zählt. Sonst wird die Stufe wieder gefragt: eine kleinere Gutschrift ersetzt keinen Schadenswert. Geprüft wird das auch an Bedingungen, die von Hand geschrieben sind.
- **Passen zwei Beträge, nennst du das Feld:** `app.mjs --app <app> --formular --bedingung <flow>=<feld>`. Bedingung, Warten und Test schreibt das Kit dann selbst.
- **Was genehmigt ist, bleibt, wie es genehmigt wurde.** In der Klärung nach dem Nein einer späteren Stufe sind Titel, Text, Auswahl, Positionen, Anhänge und die Felder der Stufe davor gesperrt, nur der Wert nach dem Nein ändert sich. Solange die erste Stufe entscheidet, lässt keine Berichtigung eine spätere Stufe wegfallen.
- **Nach einem Nein muss der Wert ein neuer sein.** „Kleinere Gutschrift“ liegt unter dem abgelehnten Betrag, und ohne neuen Wert geht derselbe Fall nicht noch einmal an die Stufe, die Nein sagte.
- **Wer eine Begründung liest, hängt an ihrem Inhalt.** Entscheidet eine Stufe über einen eingeschränkten Betrag, ist eine Begründung oder Notiz nur verborgen, wenn sie von Geld spricht; eine Anweisung für die Arbeit liest jeder, der den Fall sieht. Dafür zählt ein Betrag im Text jetzt auch, wenn der Schreibende das Feld nicht sieht.
- **Ein Anhang kann in „Sicht je Feld“ stehen.** Nur wer dort steht, liest ihn und legt ihn dazu, egal wann er hochgeladen wird.
- **Kleineres:** die Beschreibung der App nennt die Schwelle einer Stufe; ein Ausgang nennt die Stufe, die danach kommt; „gebucht: nein“ lässt einen Fall nicht mehr nach „Erledigt“ und kann „ja“ werden; Angaben im Entwurf lassen sich auf der Seite berichtigen; der Satz, warum eine Stufe neu angefragt ist, bleibt stehen.
- **„3.200“ sind dreitausendzweihundert Euro.** Bisher las die App den Punkt als Komma, und die nächste Stufe entfiel.
- **Ein zu niedrig eingetragener Betrag lässt sich nach oben berichtigen**, auch wenn die erste Stufe schon entschieden hat. Verlangt der richtige Betrag eine weitere Stufe, fragt die App sie an. Nach unten geht es nicht.
- **Ein abgelehnter Fall kommt nach „Erledigt“**, sobald eingetragen ist, was zur Ablehnung gehört, etwa der Brief an den Kunden.
- **Eine unklare Kontozeile hält an.** „kowalczyk, nicht alle“ gab die Stufe allen. Tragen zwei Menschen im Blatt denselben Nachnamen, schlägt das Kit kein Konto vor, es fragt.
- **Öffnen zwei Menschen die Liste im selben Moment, fällt keine Stufe mehr aus.** Je Vorgang ändert sich der Stand Schritt für Schritt; bisher konnte er als genehmigt gelten, während die nächste Stufe gerade erst angefragt wurde. Ein Doppelklick reicht einmal ein.
- **Kein Vorgang hängt mehr zwischen zwei Stufen.** War das Gerät kurz nicht erreichbar, fragt die App die Stufe von selbst noch einmal an, höchstens einmal in der Minute, auch die Klärung nach einem Nein.
- **Übergabeprotokoll:** Es hat jetzt eine Zeile für die Fernwartung und eine für Firewall und Aktualisierungen, und der Partner unterschreibt mit eigenem Namen. Die Leistungsbeschreibung nennt dieselbe Schutzmaßnahme in Abschnitt 8.
- **Apps, die es schon gibt, laufen unverändert weiter.** Die neuen Regeln bekommen sie mit dem neuen Gerüst; `--check` nennt, was fehlt.

## 0.123.0 (2027-01-01)

Kontrakt: bis 17

- **Übergabeprotokoll und Nachweise beschreiben das heutige Arasul.** Das Protokoll führt vor, was es gibt: zweiter Faktor, Apps je Person, eine Freigabe im Ablauf, eine Kopie der Sicherung außerhalb des Geräts. Eine Dokumentensuche prüft es nicht mehr. Der Nachweis Datenverarbeitung nennt, womit das Gerät rechnet, und was an einen KI-Anbieter geht.
- **Protokoll und Leistungsbeschreibung passen zusammen.** Alle zehn Schutzmaßnahmen werden im Protokoll bestätigt. Neun Funktionsbereiche haben dort keine Zeile, die Prüfliste am Ende der Leistungsbeschreibung nennt sie: Willst du einen davon als „abgenommen“ zusagen, ergänzt du die Zeile in deiner Kopie.
- **Die Leistungsbeschreibung ist an vier Stellen genauer.** Ohne Wiederherstellungscode öffnet sich die Sicherung auf keinem anderen Gerät, geladene Sprachmodelle bleiben auch nach dem Werksreset, beim Blick nach einer neuen Fassung geht die installierte mit, und das Programm für das Vermittlungsnetz kommt von tailscale.com.
- **Die Prüfliste zur Übergabe verlangt keine Suche in Dokumenten mehr**, sondern eine App, die nur der richtige Mitarbeiter sieht, und einen Ablauf, der an seiner Freigabe anhält.
- **Liegt bei dir schon ein Protokoll für eine anstehende Übergabe**, leg es neu aus der Vorlage an. Unterschriebene bleiben, wie sie sind.

## 0.122.0 (2027-01-01)

Kontrakt: bis 17

- **Die Anlage Leistungsbeschreibung sagt, was Arasul heute ist.** Sie beschrieb einen Chat, eine Suche über Dokumente und einen Wissensgraphen, die es nicht mehr gibt. Jetzt nennt sie 22 Funktionsbereiche, von den Apps und ihrer Freigabe bis zur Sicherung außer Haus, und was ausdrücklich nicht geschuldet ist.
- **Die Verbindungen nach außen stehen vollständig darin**, je mit Ziel, Anlass und dem Weg, sie zu vermeiden: Aktualisierung, Blick nach einer neuen Fassung, Modelle, Bau einer App, die Adressen jeder App, KI-Anbieter, Sicherung außer Haus, Zertifikat, Fernwartung, Terminal.
- **Die Verweise auf die Verträge treffen wieder.** Abschnitt 8 verwies in allen drei Verträgen auf Ziffer 10, das stimmt nur beim Direktkunden. Endkundenbedingungen, Angebot und Anlagen sprechen jetzt vom Abo und nicht mehr vom Kauf, und sie kennen den gemieteten Server.
- **`service-description.mjs` füllt auch, womit das Gerät rechnet**: eigene Modelle, ein Anbieter mit Namen oder keine KI. Sagt das Gerät es nicht, bleibt das Feld offen.
- **`evidence.mjs` läuft.** Es brach bei jedem Aufruf mit einem Kunden ab. Jetzt schreibt es die Anlage ganz, samt dem Abschnitt mit den Bildnachweisen, und eine Zeile, deren Bild fehlt oder verändert wurde, fällt auf „in Erprobung“ zurück.
- **Die Anlage Drittlizenzen ist neu.** Sie führt auf, was Arasul 0.16.0 enthält, und nennt, was noch nicht geklärt ist, darunter PyMuPDF unter der AGPL-3.0. Frag bei Arasul nach, bevor du sie einem Kunden gibst.
- **Schon verschickte Papiere bleiben, wie sie sind.** Für ein neues Angebot erzeugst du die Anlagen neu und kopierst nicht die alten.

## 0.121.0 (2027-01-01)

Kontrakt: bis 17

- **Die Sicherung eines gemieteten Servers verlässt ihn.** Ist er eingerichtet, sagt `/device`, dass sie noch auf demselben Server liegt, und führt zu einem Speicher der Firma, über SFTP oder S3. Der Server braucht Arasul 0.16.0, sonst kommt zuerst die Aktualisierung.
- **Das neue Werkzeug `offsite.mjs` liest nur.** Es sagt, wo es steht, was der Administrator bereithält und ob etwas ankam. Ein Nein wird mit `--decline` notiert.
- **Zugangsdaten und Wiederherstellungscode kommen nie ins Gespräch.** Der Administrator trägt sie selbst in Arasul ein. Die Ausgabe des Kits nennt auch Adresse und Benutzer des Speichers nicht.
- **Der Wartungsbericht nennt ein Ziel, das fehlt, gestört oder veraltet ist**, und einen Code, den niemand als verwahrt bestätigt hat, je mit dem nächsten Schritt. Die letzte Sicherung liest er jetzt über SSH, ohne Passwort.
- **Geräte in der Firma mit Datenträger bekommen keinen Hinweis**, sie sichern dorthin wie bisher.
- **Der Weg zurück auf einen leeren Server steht im neuen Blatt** `off-site-backup`, samt dem eigenen Schlüssel des neuen Servers und der eigenen Domain, die neu eingerichtet wird.

## 0.120.0 (2027-01-01)

Kontrakt: bis 17

- **Wechselt ein Gerät später zu einem KI-Anbieter, fragt die App neu.** Vor jedem Start sieht sie nach, womit das Gerät rechnet. Ein Flow mit KI-Schritt startet über einen Anbieter nur, wenn im Plan „ja“ steht.
- **Sonst bleibt der Vorgang in Arbeit, mit allen Angaben**, und sagt, was fehlt. Wechselt das Gerät zwischen zwei Stufen, geht der Vorgang zurück in Arbeit und neu eingereicht an genau die Stufe, die dran war. Was davor genehmigt war, bleibt.
- **Freigaben ohne KI-Schritt schicken einem Anbieter nichts mehr**, ab Arasul 0.15.1. Sie laufen dort bei jeder Antwort im Plan, und `--check` und `--deploy` halten ihretwegen nicht mehr an.
- **Für ein älteres Gerät bleibt die strengere Auskunft**: dort schreibt der Anbieter den Schlusssatz, und das Kit sagt es vorher. Ist die Fassung unbekannt, gilt dasselbe. Hat im Plan noch niemand geantwortet, startet dort auch die Freigabe nicht. Nach einer Aktualisierung des Geräts die App einmal neu einspielen.
- **Das Muster „Mandanten“ beschreibt den Weg zu den drei Sitzungen, wie er ist**: über `adminSession` in einem Skript des Kits. Kein Aufruf druckt einen Ausweis.
- **Apps, die es schon gibt, laufen unverändert weiter.** Die neue Frage bekommen sie mit dem neuen Gerüst.

## 0.119.0 (2027-01-01)

Kontrakt: bis 17

- **Ein gemieteter Server bekommt auf Wunsch eine eigene Adresse**, etwa `https://arasul.eure-firma.de`, mit einem Zertifikat, dem jeder Browser vertraut. Ara bietet es einmal an, wenn die Einrichtung im privaten Netz steht. Für den Anfang bleibt das private Netz die Empfehlung, und ein Nein wird notiert. Der Server braucht Arasul 0.15.0, sonst kommt zuerst die Aktualisierung.
- **Das neue Werkzeug `address.mjs` prüft erst und öffnet dann.** Es nennt den DNS-Eintrag genau, den die Firma bei ihrem Anbieter setzt, und sieht nach, ob er stimmt. Einen Zugang zum Anbieter braucht es nicht.
- **Niemand wird ausgesperrt.** Umgeschaltet wird erst, wenn jeder Administrator einen zweiten Faktor hat und niemand mehr ein Startpasswort. Wem etwas fehlt, steht mit Namen da.
- **Vor dem Ja steht, was sich ändert**: der Server steht im Internet, Administratoren brauchen eine Authenticator-App, der Name steht in öffentlichen Verzeichnissen, IPv6 braucht Docker ab 28.
- **Jeder Halt nennt den nächsten Schritt**, auch eine Firewall beim Hoster oder ein Zertifikat, das nicht kam. Am Ende prüft das Kit die Adresse über das Internet.
- **Zurück ins private Netz geht es mit einem Aufruf**, `--back`. Gibt es keines mehr, hält er an, statt alle auszusperren.

## 0.118.0 (2027-01-01)

Kontrakt: bis 17

- **Das Kit meldet sich mit einem Konto an, das einen zweiten Faktor hat.** Verlangt das Gerät nach dem Passwort einen Code, fragt das Kit am Terminal danach, verdeckt. Der Code aus der App geht, ein Wiederherstellungscode auch. Niemand muss den zweiten Faktor dafür ausschalten.
- **Das gilt auf jedem Weg mit Passwort**: `device.mjs`, `app.mjs --share`, `upgrade.mjs`, `feedback.mjs` und `login` und `deploy` der Datei `arasul.mjs` im Wurzelordner.
- **Ruft der Agent auf, nennt er die Zeile, die du selbst ausführst.** Der Code kommt nie in den Chat, in einen Befehl oder in eine Datei. Wer ihn aus einem Passwortmanager hat, gibt ihn mit `--code-stdin` mit, bei `arasul.mjs` als zweite Zeile von `--password-stdin`.
- **Ein falscher, verbrauchter oder gebremster Code bekommt einen klaren Satz** mit dem Weg weiter. Nach drei Versuchen hört das Kit auf, bevor das Gerät den Rechner sperrt.
- **Der Firmenordner sagt, welches Passwort er will.** Mit zweitem Faktor nimmt er ein eigenes, das das Gerät in den Einstellungen ausstellt.
- **Ein Update über die Schnittstelle meldet sich einmal an** und behält diese Sitzung, solange das Gerät sie nimmt.
- **Konten ohne zweiten Faktor und ältere Geräte merken nichts.** Ein Wurzelordner, den es schon gibt, braucht die neue `arasul.mjs`: kopier `.ara/templates/root/arasul.mjs` über die alte und gleiche als Administrator ab, alle anderen bekommen sie beim nächsten Abgleich.

## 0.117.0 (2027-01-01)

Kontrakt: bis 17

- **Plan und Flows sagen dasselbe über KI.** Steht im Plan „kein KI-Schritt“ und braucht ein Flow oder eine Route doch eine KI, hält `--deploy` an einem Gerät mit Anbieter an und nennt die Stelle. Mit „ja“ im Plan läuft es durch. An Geräten mit eigener KI und ohne KI ändert sich nichts.
- **Das Kit sagt vorher, was auch ohne KI-Schritt hinausgeht.** Über einen Anbieter schreibt dieser den Schlusssatz jedes Flows, auch einer reinen Freigabe, aus dessen Angaben und Ergebnissen, etwa wer entschieden hat. `--check` und `--deploy` nennen die Flows vor dem Einspielen. Wer das nicht will, antwortet im Plan mit „nein“.
- **`--install docker` setzt Docker Compose nur noch zurück, wo es nötig ist.** Arasul ab 0.12.1 läuft auch mit Compose 5. Das Kit liest im geholten Artefakt nach, ob es die ältere Fassung braucht, und lässt Compose sonst, wie Docker es liefert.

## 0.116.0 (2027-01-01)

Kontrakt: bis 17

- **Freigaben laufen auch auf einem Server ohne jede KI.** Ein Urlaubsantrag wird dort eingereicht, entschieden und abgeschlossen wie überall, und beim Einreichen wartet niemand. Das Gerät braucht dafür Arasul 0.12.2; ein älteres verhält sich wie bisher.
- **Ein Flow, der eine KI braucht, sagt weiter gleich, was fehlt**, und der Vorgang geht zurück in Arbeit. Scheitert ein Flow, der keine braucht, schiebt die App es nicht mehr auf die KI.
- **`--check` und `--deploy` nennen die Flows beim Namen**: welche ohne KI bis zum Ende laufen und welche erst mit einer KI starten. An einem älteren Gerät steht dabei, dass ein Update hilft.
- **Den Schlusssatz eines Flows schreibt die KI.** Ohne sie steht am Vorgang, was die Schritte ergeben haben, etwa wer entschieden hat.
- **Apps, die es schon gibt, laufen unverändert weiter.** Auf einem Server ohne KI warten sie beim Einreichen höchstens anderthalb Sekunden; das entfällt mit der neuen Vorlage.

## 0.115.0 (2026-12-31)

Kontrakt: bis 17

- **Dieselbe App läuft an einem Gerät mit eigener KI, an einem mit Anbieter und an einem ohne KI**, ohne eine Zeile zu ändern. Sie fragt das Gerät im Betrieb, womit es rechnet. Ein Gerät, das dazu nichts sagt, behandelt das Kit wie bisher.
- **Belege lassen sich auch von Hand eintragen.** Das Muster „Auslesen“ hat neben dem Knopf ein Formular, mit denselben Prüfungen und derselben Freigabe. Rechnet das Gerät über einen Anbieter, steht dessen Name vor dem Klick auf der Seite.
- **`/app` fragt bei jedem KI-Schritt, ob die Inhalte an einen Anbieter gehen dürfen**, und schreibt die Antwort in den Plan, neuer Abschnitt „KI über einen Anbieter“. Ohne Antwort gilt Nein, und an einem Gerät mit Anbieter hält das Einspielen dann an.
- **Ohne KI geht nichts verloren.** Startet ein Flow nicht, geht der Vorgang zurück in Arbeit, mit allem, was darin steht, und die App sagt warum.
- **`/maintain` meldet fehlende lokale KI nicht mehr als Störung**, und die Selbstheilung startet den Dienst dort nicht.
- **Bleibt ein Fehler offen, liegt ein Störungsbericht ohne Kundendaten beim Gerät.** Er besteht nur aus festen Listen und Zahlen. Das Kit sagt, wie es weitergeht, und sendet nichts von sich aus.
- **Das Muster „Dokumente“ läuft auch ohne das Muster „Belege“.** Bisher stürzte eine solche App beim ersten Aufruf ab.
- **Apps, die es schon gibt, laufen unverändert weiter.** Für die neue Eingabe von Hand und die Frage nach dem Anbieter braucht eine App die neue Vorlage.

## 0.114.0 (2026-12-31)

Kontrakt: bis 17

- **Ein frisch gemieteter Server kommt mit dem Kit bis zur ersten Anmeldung**, auch wenn er nur `root` und eine öffentliche Adresse hat. Das Kit erkennt ihn, nennt den nächsten Schritt und hält vor der Installation an, solange er kein privates Netz hat. Arasul braucht dafür die Fassung 0.11.0; eine ältere weist das Kit dort ab.
- **Das private Netz richtet das Kit mit ein**, `--install private-network`: Tailscale am Server, dann ein Link und die Schritte einzeln. Das Konto legt die Firma selbst an. Wer schon ein eigenes Netz hat, nennt die Adresse mit `--private-address`.
- **Zugang, Adresse, Benutzer und SSH-Port liest das Kit aus der Ausgabe der Installation** und schreibt sie in die Akte, neues Feld `access`. Danach spricht es Arasul nur unter der privaten Adresse an, nie unter der öffentlichen, und öffentlich erreichbar schlägt es nie vor.
- **Docker Compose 5 hält die Installation nicht mehr mittendrin auf.** Der Installer von Arasul 0.11.0 bricht damit ab, und Docker liefert es seit einiger Zeit von selbst. `--install docker` nimmt die jüngste 2er-Fassung, und vor der Installation sagt das Kit, wenn die neuere im Weg steht.
- **Nach der Härtung bleibt der Server erreichbar.** Auf Ubuntu 24.04 stellte der Installer von Arasul 0.11.0 SSH nur halb um, und die Firewall schloss den Rest: das Kit lädt SSH darum selbst neu. Ließ der Installer die Härtung nach einem abgebrochenen Versuch aus, holt das Kit sie auf einem gemieteten Server nach. Auf gehärteten Geräten nutzt es eine Verbindung gemeinsam, weil die Firewall viele kurz hintereinander abweist.
- **Der Wiederherstellungscode der Sicherungen wird maskiert.** Bisher lief er mit der Ausgabe des Installers über den Bildschirm. Das Kit sagt jetzt, wo der Mensch ihn am Gerät findet.
- **Für Geräte im Firmennetz ändert sich am Aufruf des Installers nichts**: dieselben Schalter, dieselben Felder.

## 0.113.0 (2026-12-31)

Kontrakt: bis 17

- **Technische Rückmeldung an Arasul, nur nach einem Ja.** Geht ein Code aus den drei Gratismonaten hinein (`--licence --store --free`), zeigt das Kit die genaue Feldliste und fragt einmal. Ohne Ja wird nichts gesendet. Danach meldet jedes Werkzeug seinen Schritt von selbst: Schritt, Fassung, Geräteart, und bei einem Fehler ein Wort aus einer festen Liste, nie Namen, Adressen, Pfade oder den Wortlaut. Es läuft im Hintergrund, vom Rechner dessen, der baut, nie vom Server der Firma. Neues Werkzeug `node .ara/tools/telemetry.mjs`: `--sent` zeigt alles je Gesendete, `--off` schaltet ab, `--off --final` widerruft die Zustimmung bei Arasul endgültig und sagt das vorher. Neues Blatt `.ara/knowledge/telemetry.de.md`.
- **Eigene Worte gehen erst nach Ansicht an Arasul**, mit `--text <datei>`, und nur genau der gezeigte Text.
- **„Über Arasul“ sendet die Anfrage selbst.** Nach dem Ja übergibt `--inquiry <datei> --send` sie an Arasul; klappt das nicht, landet sie wie bisher im Mailprogramm. Neues Feld `consultation`, true oder false: eine Anfragedatei von früher braucht es.
- **Drei Wochen vor dem Ende der Gratismonate sagt das Kit, was danach gilt**, einmal am Tag und in der Übersicht dessen, was ansteht.

## 0.112.1 (2026-12-31)

Kontrakt: bis 17

- **Preise wie auf <https://www.arasul.de/preis>, und die Zusage zur Erstattung steht vor dem Kauf.** Gelingt die Installation trotz Kit nicht, gibt es den vollen Betrag zurück, gemeldet innerhalb von 30 Tagen ab Kauf in Textform, so wie es in den Bedingungen steht. Beides nennt `node .ara/tools/device.mjs --licence`.
- **Drei Monate gratis stehen im Kaufdialog**, in begrenzter Anzahl und ohne Zahlungsdaten. `--licence --stage <stufe> --free` nennt den Link. Ob noch ein Platz frei ist, zeigt nur die Kasse, und das Kit sagt es dazu: sind alle vergeben, zeigt die Seite das bezahlte Abo.

## 0.112.0 (2026-12-31)

Contract: up to 17

- **Arasul geht auf gewöhnliche Linux-Server.** Bisher entschied allein NVIDIA. Das Urteil beantwortet zwei Fragen getrennt: Trägt das Gerät Arasul, und trägt es selbst Sprachmodelle (`local_ai` in der Akte)? Ein 64-Bit-Linux auf x86 passt, mit oder ohne Grafik, und wird ohne lokale KI installiert, dafür gibt das Kit dem Installer seinen Schalter mit. Kennt die geholte Fassung ihn nicht, hält das Kit an, bevor etwas aufs Gerät geht. Der Orin Nano gilt nicht mehr als AGX Orin.
- **`/device` fragt, worauf Arasul laufen soll.** `--where` prüft diesen Rechner und legt die Frage hin: ein Server ist da, mieten, kaufen, oder über Arasul. Mac und Windows sind Arbeitsplätze, keine Server. Für „über Arasul“ macht `--inquiry` die Anfrage aus einer festen Feldliste und zeigt sie; hinaus geht sie nur über das Mailprogramm des Menschen. Neues Blatt `.ara/knowledge/server.de.md`.
- **Geführte Anpassung statt Abbruch.** ARM-Server, Raspberry Pi, Orin Nano und angekündigte Geräte installieren mit `--untried`, und das Kit sagt offen, dass es dort niemand erprobt hat. Speicher, Platte, systemd und Speichergrenzen werden vorher geprüft, je mit einem Weg heraus. Geändert wird nur neben Arasul, nie in signierten Dateien, Lizenzprüfung oder Quelltext. Scheitert eine Installation, liegt `installation-report.md` neben der Geräteakte, ohne Adresse und Konto.
- **Kaufen geht ohne passendes Gerät.** Was die Prüfung ergab, steht vor der Frage nach der Stufe. Von Arasul freigeschaltete Freelancer bekommen 20 Prozent, ein Abo je Kunde.
- **Kürzere README für drei Zielgruppen**, selbstständig, angestellt, Inhaber, mit dem Start vom Handy; alles Weitere steht in `.ara/knowledge/kit-in-detail.de.md`.

## 0.111.0 (2026-12-26)

Contract: up to 17

- **Vom Kit zu Arasul in einem Zug.** Das Kit ist kostenlos, Arasul auf einem Gerät ist ein Abo je Firma. Fehlt beim Installieren ein gültiger Installationscode, legt `/device` die fertige Frage hin: Stufe mit Preis und Nutzergrenze, eine empfohlen nach der Zahl der Menschen (`users`, neu im Profil und in der Kundenakte), und „Ich habe schon einen Code“. `--licence --stage <stufe>` nennt den Link zur Kasse, `--yearly` für die jährliche Zahlung, `--open` öffnet ihn, `--buy` stellt die Frage auch, wenn schon ein Code liegt.
- **Der Code steht in keinem Befehl.** Er kommt über den Eingangszettel `business/.installation-code` herein, den das Werkzeug liest und sofort löscht. Der Riegel blockiert jeden Befehl, in dem einer steht. Ein abgelehnter Code bekommt je Grund einen Satz und den nächsten Schritt; gilt er und nur der Download hakt, wird er trotzdem hinterlegt.
- **Abo statt Einmallizenz in allen Texten.** Angebot, Endkundenbedingungen (Fassung 3, noch nicht anwaltlich geprüft), Kalkulationsblatt, Verkauf und Geräteverfahren. Das Blatt braucht neun Zahlen statt zehn; Zeilen „Lizenz“ und „Wartung“ meldet `calculation.mjs` als überholt, und `offer.mjs` nimmt keine Position mehr an, die Arasul einmalig oder unbefristet verspricht. Preise stehen nur in `lib/plans.mjs`, Quelle ist <https://www.arasul.de/preis>.
- **Start aus der Claude-App, auch am Handy.** `/init` hat einen kurzen Weg mit drei Runden, hilft bei fehlendem git oder Node und erkennt eine Cloud-Sitzung: dort wird geplant und gebaut, Gerätewerkzeuge verweisen auf den eigenen Rechner. `init.mjs --pack` gibt Profil und Pläne zum Mitnehmen aus, `--unpack` spielt sie ein, ohne etwas zu überschreiben.
- **Kauf für einen Kunden.** Gehört das Gerät einem Kunden, ist an der Kasse „Ich kaufe für einen Kunden“ schon angekreuzt: die Lizenz lautet auf dessen Firma, die Rechnung geht an den Käufer.

## 0.110.0 (2026-12-07)

Contract: up to 17

- **Keine Stufe lässt sich umgehen (K37, Fremdtests 11 bis 15 nach K37, Runde 1).** (1) **Klärung ohne Wert nach dem Nein:** der Betrag, über den entschieden wurde, bleibt auch dann (409 mit Satz); neu eingereicht entscheidet die Stufe, die Nein sagte, auf demselben Weg noch einmal. Bis 0.109.0 ließ er sich unter die Schwelle senken, und die Zustimmung kam nicht mehr. (2) **Was erst nach der Freigabe entsteht** (`nachher`, „die Buchhaltung bucht die Gutschrift“), geht in der Klärung nicht, und danach nicht über den Betrag, über den entschieden wurde, nach einem Nein über den Wert danach (409, ohne den Betrag zu nennen). (3) **Ausweichweg der Klärung:** kam der Zwilling der klärenden Stufe nicht zustande, merkt sich der Vorgang ihn, und neu eingereicht startet er ihn, mit dem Ausgang der Klärung, statt der ersten Prüfung. Der Zwilling erbt keine Frist mehr, weder im Flow (`frist_minuten`) noch in `frist_bis`. (4) **Vier Augen:** wer an einem Vorgang eine Stufe entschieden hat, entscheidet keine andere; seine Entscheidung zählt nicht, und die Stufe wird neu angefragt (Migration 009, `entschieden_je`). Nennt `ENTSCHEIDER` für die Stufe genau dieses Konto, gilt das Blatt. `--plan-aktiv` sagt es, wenn zwei Stufen beide die Administratoren entscheiden. (5) **Pflichtfeld nur für den ersten Entscheider:** `--plan-aktiv` hält an, wenn ein Pflichtfeld in „Neu“ nur eintragen darf, wer die erste Stufe entscheidet; er müsste selbst einreichen und dürfte dann nicht entscheiden. Die Antwort ist meist „nachtragen“.
- **Sicht, nachgezogen:** eine Begründung, die ein eingeschränktes Feld beim Namen oder Betrag nennt, steht auch in einer Stufe ohne solche Felder nicht mehr am Vorgang. Muster 7 (Mandanten) gibt dem Kern je Sicht den Klärungszwilling und diese Regel mit. Die Zahl der Notizen und Anhänge am Reiter zählt nur, was der Fragende lesen darf, auch in der Antwort auf das Speichern.
- **Nach Runde 2:** wer in der Klärung den Wert nach dem Nein einträgt, zählt für die vier Augen wie eine Stufe (die Prokuristin stimmt ihrer kleineren Gutschrift nicht selbst zu). Ein Betrag, an dem eine spätere Stufe hängt, lässt sich berichtigen, solange die erste Stufe entscheidet (0 Euro vom Anlegen hielte die Zustimmung sonst fern). Die Freigabeseite zeigt die Frist der App (`frist_bis`, Arbeitstage, Tagesende), nicht die Haltezeit des Geräts. Muster 7: entscheiden laut Plan die Administratoren eine Stufe, entscheiden und sehen sie in jeder Akte, ohne Markierung je Mandant.
- **Nach Runde 3:** Bevor jemand an einem wartenden Vorgang etwas ändert, holt die App erst den Stand vom Gerät: hat die erste Stufe dort schon entschieden und die App es noch nicht abgeholt, gilt der Betrag, über den entschieden wurde, und ein kleinerer hält die spätere Stufe nicht mehr fern. Gibt das Gerät keine Auskunft, bleibt ein Betrag, an dem eine Bedingung hängt, wie er ist (409 mit einem Satz). Die Oberfläche bietet diesen Betrag zum Berichtigen an, solange die erste Stufe entscheidet („Berichtigen“, der bisherige Wert als Platzhalter); bisher ging das nur über die Schnittstelle. Eine Begründung an einer Weiche, deren Ausgang der letzte Schritt ist, steht einmal unter den Notizen, nicht ein zweites Mal als „Ja“. Die Antwort auf das Ziehen einer Karte zählt nur die Notizen und Anhänge, die der Fragende lesen darf.
- **Nach Runde 4:** Muster 7 (Mandanten) holt den Stand vom Gerät vor einer Änderung in einer Sicht, die den Vorgang sieht; bisher fand es keinen, und ein gesenkter Betrag hielt die Zustimmung fern. Findet der Kern den Vorgang nicht, bleibt ein Betrag, an dem eine Bedingung hängt, wie ohne Auskunft des Geräts.

## 0.109.0 (2026-12-07)

Contract: up to 17

- **Rechte auch in der Klärung und an Begründungen und Anhängen (K37, Fremdtests 11 bis 14 nach K36, Runde 4).** (1) **Klärung:** nach einem Nein trägt ein eingeschränktes Feld nur ein, wer es laut Sicht je Feld ändern darf und es auch sieht (sonst 403). Gibt es einen Wert nach dem Nein („Kleinere Gutschrift“), ändert sich in der Klärung nur er; der Betrag, an dem die Bedingung hängt, bleibt (409 mit Satz), und neu eingereicht kommt die Stufe wieder, sobald der neue Wert über ihrer Schwelle liegt. Ohne solchen Wert ist der Betrag selbst, was die Klärung ändert. `darf.nachtragen` sagt der Oberfläche dasselbe. (2) **Begründung, Notiz, Anhang:** neues `backend/kern/bezug.mjs` sagt je Stufe, auf welche eingeschränkten Felder sie sich bezieht (aus der Bedingung in `weiter`, `WARTET_AUF` und dem Wert nach dem Nein). Was in einer solchen Stufe entsteht, was ein eingeschränktes Feld beim Namen oder mit seinem Betrag nennt, oder was ausdrücklich so angelegt wird (`felder` an der Notiz, `x-nur-fuer` am Anhang), trägt `nur_fuer` (Migration 008) und geht nur an, wer jedes dieser Felder sieht, und an den, der es schrieb; das Backend filtert Liste und Bytes. Hinweis, Bemerkung und Begründung am Vorgang nennen die Begründung einer solchen Stufe nicht mehr, sie verweisen auf die Notiz; das Ja mit Begründung wird auch Notiz. Am Eintrag steht „nur für, wer … sieht“. (3) **Frist:** nennt das Blatt für eine Stufe keine Frist, hat ihr Schritt kein `frist_minuten` mehr (statt der 24 Stunden der Vorlage), und die Freigabeseite der App zeigt dort keine Frist (`OHNE_FRIST` in `frontend/src/freigaben.ts`). (4) README und `aufbau.md` beschreiben die Regeln, statt vor dem Betrag in der Begründung nur zu warnen.

## 0.108.0 (2026-12-07)

Contract: up to 17

- **Ausgang mit Begründung und Restfunde aus K35 (K36, Kontrakt 17, Marken 6.3.0).** (1) **Kontrakt 17:** zu jedem Ausgang einer Weiche geht eine freiwillige Begründung mit; die Seite Freigaben der App schickt sie (`begruendung`), die App legt sie als Notiz an den Vorgang, und wer in der nächsten Stufe entscheidet, liest sie dort. Eine Weiche ohne Nein zeigt keinen Knopf „Ablehnen“ mehr (Marken 6.3.0, `kenntNein`); ein ablehnender Ausgang („Ablehnung“, „Zurückweisung“) ist ein Knopf wie die anderen und gilt in der App als Nein (`nein: true` in `AUSGAENGE`), auch neben nur einem anderen Ausgang. `--check` hält eine Weiche an einem Gerät vor Kontrakt 17 an. (2) **Spalte je Stufe:** jede Stufe, die nach der ersten entscheidet, bekommt am Board eine Spalte gleich hinter der Freigabe (`jeStufe` in `kern/stufen.mjs`), die Karte steht dort, solange diese Stufe entscheidet, und der Datensatz sagt „wartet auf“ diese Stufe; ein Fall, der nach dem Nein einer späteren Stufe zur Klärung zurückkommt, steht unter „In Klärung“, auch während die frühere noch einmal entscheidet. (3) **Anhänge aus dem Plan:** eine Zeile vom Typ „Anhang“ unter „Felder je Formular“ wird ein Anhang des Formulars mit Pflicht (`anhaenge` in `kern/formular.json`); „Neu“ fragt je Anhang nach Dateien, ein Pflichtanhang hält das Weitergeben an, bis eine Datei seiner Art da ist, und nennt der Plan Anhänge, kommen sie auch dazu, während entschieden wird. (4) **Wer zieht hierher, Erst wenn eingetragen:** die Tabelle „Stände am Board“ hat zwei Spalten mehr; nach einer Spalte zieht nur, wen der Plan nennt (403 sonst, und sie steht für andere nicht unter `darf.nach`), und erst, wenn die genannten Felder eingetragen sind, die ihrerseits erst nach der Entscheidung eingetragen werden. (5) **README:** „Wer was sieht“ schreibt das Kit bei `--plan-aktiv`, `--formular` und Muster 7 jedes Mal neu aus dem, was die App tut (Vorgänge, Felder, Board, Anhänge, Begründung); „So probieren Sie sie aus“ nennt, wer entscheidet, und die Knöpfe beim ersten Mal ohne den Ausgang, den erst die Klärung bringt. (6) **Kleines:** kein zerbrochener Satz zum Ausgang nach der Klärung im Plan, keine Klammer in der Klammer in der Beschreibung eines Flows.
- **Nach Fremdtest-Runden 1 und 2 (K36):** ein Nachtrag unter Muster 7 erreicht die Stufe wieder; ein Feld, auf das eine Entscheidung wartet (`WARTET_AUF`), sperrt „Erst wenn eingetragen“ nicht; „am selben Tag“ ist erst nach Tagesende überfällig; solange eine Stufe entscheidet, gehen nur die Felder, auf die die Entscheidung wartet, ein Feld nach der Entscheidung (eine Gutschrift) wartet; die Begründung eines Neins an jeder Stufe steht wie die eines Ausgangs als Notiz am Vorgang; an einer Weiche nimmt die App eine Wahl nur mit Begründung an; eine Spalte, deren Name einen Ausgang nennt („Bei der Versicherung“), nimmt nur Fälle mit diesem Ausgang; das Eilwort des Blattes trifft sein Feld auch in anderer Form („Hygienebereichen“ und `hygienebereich`); die Karte am Board nennt die Akte von Muster 7 und „wartet auf Nachtrag“; `--plan-aktiv` hält an, wenn ein später nachgetragenes Feld oder eine Spalte unter „Wer zieht hierher“ nur Rollen ohne Konten hat oder eine solche Rolle „alle“ ist; die README nennt das Wort der Akte, die Zuordnung, den Nachtrag und das Nein je Stufe, die Felder, die jeder sieht, und nicht mehr den zerbrochenen Satz und die doppelte Klammer.
- **Nach Fremdtest-Runde 3 (K36):** eine fehlende Begründung an der Weiche ist eine einmalige Rückfrage, keine Sperre (das Feld sagt „freiwillig“); nach der Entscheidung zieht eine Karte Spalte für Spalte, eine Spalte eines anderen Ausgangs fällt aus; „nachtragen bei <Ausgang>“ gibt ein Feld nur auf einem Weg, „Erst wenn eingetragen“ verlangt es auf einem anderen nicht, und der Datensatz sagt unter `darf.nachtragen`, was sich jetzt nachtragen lässt; „Wer zieht hierher“ je Weg („Objektleitung bei Nachreinigung; Buchhaltung bei Gutschrift“, `ziehenBei`); ein genehmigter Fall steht nach dem neuen Einreichen per Knopf nicht mehr unter „In Klärung“; der nächste Schritt eines Ausgangs, den erst die Klärung bringt, sagt, was folgt; die README schreibt `--plan-aktiv` und `--formular` zuletzt, mit wer je Stufe am Gerät entscheidet, den Konten des Plans und dem Wort der Akte in Schritt 1, und dass ein abgelehnter Fall in die letzte Spalte gezogen wird.

## 0.107.0 (2026-12-06)

Contract: up to 16

- **Sicht je Feld und Board-Stände aus dem Plan (K35).** (1) **Sicht je Feld:** das Prozessblatt hat unter „Wer sieht was“ die Tabelle „Feld | Wer sieht es | Wer ändert es“ (`--check` meldet „sehen nur“ ohne Tabelle), der Plan den Abschnitt „Sicht je Feld“ mit den Konten je Rolle („- Konten der Rolle Buchhaltung: petersen“, „admin“, „alle“, „wie Stufe <Name>“). `--plan-aktiv` und `--formular` schreiben daraus `backend/kern/sicht.mjs`, `--build` hält an, solange beide auseinanderliegen. **Das Backend filtert**: wer ein Feld nicht sieht, bekommt es in keiner Antwort (Liste, Einzelheit, nach dem Speichern), `GET formular` sagt je Feld `sieht` und `aendert`, ein Eintrag ohne Recht gibt 403; wer jemand ist, kommt aus der Anmeldung des Geräts, ohne Namen nur die Felder ohne Einschränkung. (2) **Stände am Board:** der Plan hat den Abschnitt „Stände am Board“ (Anfang, genau eine Freigabe, danach, daneben, genau eine abgelehnt), aus dem Blatt vorgeschlagen; das Kit schreibt daraus `backend/kern/stufen.mjs` statt der Stände der Vorlage, und `--build` hält bei einer Abweichung an. (3) **Kleine Funde:** in Muster 7 entscheiden und sehen die Konten einer Stufe jede Akte (`ueberall`), ohne einzeln zugeordnet zu sein; ein Feld „nachtragen“ lässt sich schon eintragen, solange an der Weiche entschieden wird; ein Betrag mit der Pflicht „nach Nein“ (eine kleinere Gutschrift) wird in der Klärung eingetragen und zählt danach in der Bedingung statt des ersten; nennt eine Weiche einen Ausgang „Ablehnung“ neben mindestens zwei anderen, ist er der Knopf „Ablehnen“ (`BEI_NEIN` `"ausgang:<kennung>"`) statt ein zweiter Knopf gleicher Bedeutung; „am selben Tag“ heißt bis zum Ende dieses Tages (`{ arbeitstage: 0 }`, am Wochenende bis Montag abend).
- **Nach Fremdtest-Runde 3 (K35):** ein Ausgang, den erst die Klärung bringt, steht nicht mehr am Flow der Weiche, sondern an ihrem Zwilling `<flow>_klaerung` (`KLAERUNG` in `kern/weiter.mjs`), den die App nur für den Fall startet, der nach dem Nein einer späteren Stufe zurückkommt; die Spalte der Klärung (`klaerung: true`) erreicht ein Fall nur durch ein Nein, nicht von Hand, und der Entwurf des Plans nennt sie „In Klärung“ statt „Zurückgestellt“, wenn ein Nein zur Klärung zurückgeht; der zweite Betrag nach einem Nein sieht und ändert, wer den ersten sieht und ändert, wenn die Sicht-Tabelle ihn nicht eigens nennt; berichtigt wird ein nachgetragenes Feld nur, solange die erste Stufe entscheidet.
- **Nach Fremdtest-Runde 2 (K35):** geht ein Nein zur Klärung zurück und nennt der Plan keine Spalte daneben, setzt das Kit „In Klärung“ dazu; lehnt kein Nein der App ab, lässt das Board „Abgelehnt“ weg; ein Fall nach dem Nein steht auch dann daneben, wenn noch die Spalte der Freigabe gespeichert ist; ein abgelehnter Fall lässt sich nach „Erledigt“ ziehen; ein Ausgang, den erst die Klärung bringt („ob eine Nacharbeit reicht“), gilt beim ersten Mal an der Weiche nicht; der zweite Betrag nach einem Nein lässt sich erst in der Klärung eintragen und dort auch ändern; ein nachgetragenes Feld lässt sich berichtigen, solange entschieden wird; die Karte sagt, bei wem ein wartender Fall liegt; ein Auswahlwert in Anführungszeichen am Anfang behält keines.
- **Nach Fremdtest-Runde 1 (K35):** ein Nein, das an einer Weiche einen Ausgang wählt, setzt den Vorgang ohne Stufe danach auf abgelehnt (Spalte „abgelehnt“), mit dem Ausgang am Vorgang; ein Fall zurück zur Klärung steht daneben mit dem Satz dazu, nicht im Entwurf; „am selben Tag“ fragt das Gerät nach acht Stunden neu an; eine Stufe ohne Frist trägt nach der Wartezeit des Geräts kein „überfällig“; geht ein Nein zur Klärung an eine Weiche und sagt „Bei Nein“, wie sie enden kann („ob eine Nacharbeit reicht“), bekommt die Weiche diesen Ausgang dazu; nennt der Plan ein Wort für die Akte, hält `--build` ohne Muster 7 an; „- Alle Akten sehen: <Rollen>“ in „Sicht je Feld“ lässt in Muster 7 Rollen jede Akte sehen, ohne zu entscheiden, vorgeschlagen aus „… sehen alles“ im Blatt; die README von Muster 7 nennt die Gruppe; „nicht gesagt“ in der Sicht-Tabelle ist keine Rolle; keine doppelte Klammer in der Beschreibung, eine Rolle einmal unter „Wer es benutzt“.

## 0.106.0 (2026-12-06)

Contract: up to 16

- **Die Weiche und der Entscheider je Stufe aus dem Prozessblatt (K34, Kontrakt 16).** (1) **Ausgänge:** die Tabelle „Entscheidungen“ hat die Spalte „Ausgänge“ („Labor: Schritt 4; Praxis: Schritt 3“, zwei bis fünf, „-“ für Ja oder Nein); `process.mjs --check` prüft Anzahl, doppelte Wörter und dass der Schritt danach kommt. `--new --prozess` schreibt sie als `parameter.ausgaenge` in den Flow der Stufe, mit dem Satz, was nach jedem Ausgang geschieht, und nach `AUSGAENGE` in `kern/weiter.mjs`. (2) **Folgestufe je Ausgang:** eine Stufe „nur bei Labor, wenn …“ wird ein bedingter Flow mit Kopfzeile `# Zweig:`; das Kit schreibt `if (nach === "freigabe" && ausgang === "labor" && …) return "freigabe_inhaber";` mit Test, auch ohne Schwelle. `weiter` bekommt `ausgang`, der Kern liest den gewählten Ausgang von der Liste der Freigaben am Gerät, behält ihn am Vorgang (Migration 006, Spalte `ausgaenge`) und startet den Flow danach; ein Ausgang ohne Folgestufe lässt den Vorgang entschieden, mit dem Ausgang. `WARTET_AUF` kennt `flow:ausgang`, damit am Ausgang „Hausmeister“ nicht auf einen Kostenvoranschlag gewartet wird. (3) **Wer entscheidet:** das Blatt nennt Person oder Rolle, der Plan fragt je Stufe „Konten am Gerät“, `--plan-aktiv` und `--formular` schreiben die Antwort in `ENTSCHEIDER`, und die App nennt sie dem Gerät bei jedem Start (`freigabe.entscheider`, enger gezogen mit einer Regel des Hauses). (4) **Die Seite Freigaben** zeigt an einer Weiche die Ausgänge als Knöpfe (Bibliothek 6.2.0) und schickt `{ausgang}`; die Liste zeigt je Weiche den gewählten Ausgang. `--check` meldet eine Weiche mit falscher Zahl Ausgänge, doppelter Kennung oder auf einem Gerät vor Kontrakt 16. Die kleinen Funde aus k17-echter-ablauf: „am nächsten Arbeitstag“ ist eine Frist; „holt einen zweiten Kostenvoranschlag ein“ ist eine Klärung; ein bedingter Flow heißt `freigabe_leitung`, nicht `freigabe_freigabe_leitung`; ein Formular ohne Auswahlfeld leert die Beispielliste der Vorlage, `--auswahl "Titel: A; B"` schreibt eine eigene; der Hinweis netto oder brutto entfällt, wenn „Offen“ die Frage schon nennt; „bei Notfall sofort“ kürzt die Frist: der Fall läuft im Zwilling `flows/<flow>_eilig.md` mit 60 Minuten (`EILIG` in `kern/weiter.mjs`). Nach den Fremdtests 11, 12 und 13 (Dentallabor, Genossenschaft, Spedition): die Entscheidungstabelle hat die Spalte „Frist“ („innerhalb eines Arbeitstags, bei Notfall sofort“), `--check` meldet eine unlesbare; ein Arbeitstag ist ein Tag, „am selben Tag“ acht Stunden; eine abgelaufene Frist lehnt nichts mehr ab, der Fall geht zurück in Arbeit und neu eingereicht an dieselbe Stufe; ein eigenes Wort des Hauses vor einer Frist („bei Kühlware am selben Tag“) ist ein Eilfall, ein Ja-Feld löst ihn aus, und der Eilfall gilt nur für die Stufe, die ihn nennt; zwei Stufen bekommen nie denselben Zwilling; an einer Weiche gibt „Ablehnen“ den Fall zurück, statt ihn abzulehnen, und die Liste zeigt den gewählten Weg statt „genehmigt“; nach einem Nein mit Klärung geht der Fall an die frühere Stufe, deren Entscheider das Blatt als klärend nennt („Frau Brückner prüft noch einmal“), oder die Regel entscheidet neu („holt einen zweiten Kostenvoranschlag ein“: darunter ohne die Leiterin), nur „geht neu an …“ hält die Stufe (`KLAEREN_AN` in `kern/weiter.mjs`); ein entschiedener Fall darf in eine Spalte daneben; „Neu“ hat den Knopf „Anlegen und an … geben“.
- **Nach Fremdtest-Runde 2 (K34):** heißt ein Feld nach `--formular` anders, zieht das Kit seine Bedingung, ihren Test und das Warten nach, statt eine Zeile mit der alten Kennung stehen zu lassen (der Bau blieb grün, die Stufe kam nie); eine gekürzte Kennung endet nicht auf ein Füllwort (`materialkosten`, nicht `materialkosten_der`); Werte einer Auswahl in Anführungszeichen bleiben ganz („zu kurz oder zu lang“); der Plan nennt eine Frist in Stunden oder Tagen, wie das Blatt sie meint, und sagt, dass eine abgelaufene Frist zurück in Arbeit geht.
  Dazu aus Runde 2: **Arbeitstage zählt die App** (`FRIST` in `kern/weiter.mjs`, Migration 007 `frist_bis`): beim Start einer Stufe rechnet sie Montag bis Freitag, die Karte trägt danach „überfällig“ (Kennzahl rot), auch zurück in Arbeit nach dem Ablauf; das Gerät bekommt eine Frist, die jedem Wochenende Platz lässt (ein Arbeitstag: 3 Tage), statt dass eine Meldung vom Freitag am Samstag abläuft. `--check` sagt, wenn ein Nein zur Klärung an eine Weiche zurückgeht, die das Ergebnis der Klärung („Nacharbeit“) nicht als Ausgang kennt. `--new --prozess <blatt> --erneuern` baut eine App vor `--plan-aktiv` neu aus dem berichtigten Blatt und behält den Plan.
  Aus Runde 3: **eine abgelaufene Frist fragt dieselbe Stufe neu an**, der Fall bleibt beim Entscheider und trägt „überfällig“ (nur ohne neuen Lauf zurück in Arbeit); **ein Nein mit Klärung durch eine frühere Stufe** („Frau Brückner prüft noch einmal“) geht gleich an deren Stufe, ohne neu eingereicht zu werden; eine Frist in Arbeitstagen reicht bis zum Ende des Tages; nennt das Blatt keine Frist, wird nichts überfällig (`FRIST` mit `null`); in einer Auswahl trennt „oder“ nur im letzten Glied („Bruch oder Druck, Nässe“ bleibt ein Wert).
  Die Spalte der Freigabe am Board heißt wie die erste Stufe des Blattes, nach einer Weiche heißt die Spalte danach „Entschieden“ statt „Freigegeben“.
  Aus Runde 4: Muster 7 gibt dem Kern je Sicht die Frist mit (sonst wurde dort nichts überfällig); `--check` schweigt zur Klärung an eine Weiche, wenn das Ergebnis („Nacharbeit“) schon Ausgang ist; die Meldung zur Beispielliste sagt, dass Auswahlfelder des Formulars bleiben.

## 0.105.0 (2026-12-04)

Contract: up to 15

- **Die Stufe aus dem Prozessblatt im echten Ablauf (K17, Fremdtests 6 und 7 nach PR 141).** Sieben Funde zur Stufe sind behoben. (1) **Keine Stufe in jedem Fall, kein Flow `freigabe`:** nennt das Blatt nur bedingte Stufen, löscht `--new --prozess` den Flow der Vorlage, `ERSTER_FLOW` in `kern/weiter.mjs` ist `null`, `FLOW` in `server.mjs` nennt den ersten bedingten Flow, und ein Vorgang, dessen Bedingung nicht gilt, ist ohne Freigabe genehmigt; ein später nachgetragener Wert fragt `weiter` wie beim Einreichen. (2) **„Bei Nein“ kennt „zurück zur Klärung“:** `BEI_NEIN` nimmt neben abgelehnt und genehmigt `"klaeren"`, in jeder Stufe, auch der ersten: der Vorgang geht ohne Lauf zurück in Arbeit, lässt sich ändern und neu einreichen („bei Nein klären sie eine günstigere Lösung“); beide Ablagen haben `zurueckInArbeit`. (3) **Die Entscheidung bleibt neben der Erkennung eine Entscheidung:** mit Feldern und `ergebnis_bestaetigen` bleibt der Schritt `entscheiden`, wenn das Blatt dort eine Entscheidung nennt, mit Text und Frist. (4) **Fristen aus Sitzungen:** „Monatssitzung“, „Quartalssitzung“, „Jour fixe“ werden gelesen, auch aus „Wer entscheidet“ ohne eigenen Schritt; jeder Freigabe-Schritt trägt `frist_minuten`, und der Plan behauptet nur Fristen, die in einem Flow stehen. (5) **Das Kit schreibt die Bedingung:** aus Feld und Schwelle („über 1.000 Euro“, „mehr als 2.000 Euro netto“, „ab 5.000 €“) schreiben `--plan-aktiv` und `--formular` die Zeile in `weiter.mjs` und den Test `backend/test/bedingung_<flow>.test.mjs`, sobald das Formular genau ein passendes Feld vom Typ Betrag (oder Zahl, nach seinem Namen) hat; sonst nennt `--build` die genaue Zeile mit dem Wert in Cent. `--new --prozess` schließt jeden bedingten Flow selbst in `server.mjs` an, und `--build` hält an, solange `weiter` ihn nie zurückgibt. (6) **Vorstand und Verein sind nicht außen:** „Vorstand“, „Verein“, „ehrenamtlich“ und „nicht im Büro“ fragen nicht mehr nach einem Konto; Trägerverein, Aufsichtsrat oder Beirat weiterhin. (7) **Feldnamen werden am Wortende gekürzt** (`unterschrift_der_schulleitung`, nicht `…_l`). Vor der Abnahme: „Arbeitstage“ sind eine Frist, „spricht noch einmal mit dem Kunden … geht neu an“ ist eine Klärung, und ein Vorgang, der in einer späteren Stufe zur Klärung ging, geht neu eingereicht wieder an diese Stufe, das Ja davor bleibt. Der Selbsttest trägt beide Blätter als Fall. Nach den Fremdtests 8 und 9 (Elektro, Druckerei): fehlt nach einem Ja noch der Wert, an dem eine spätere Stufe hängt (ein Feld „nachtragen“), steht der Vorgang auf „Angabe fehlt“ statt genehmigt, bis er nachgetragen ist; `WARTET_AUF` in `kern/weiter.mjs` sagt es je Stufe, das Kit schreibt es mit der Bedingung; `NAMEN` gibt jeder Stufe ihren Namen in den Meldungen; Muster 7 trägt nach mit der Sicht des Administrators, sodass die spätere Stufe auch dort startet; ein Feld „nachtragen“ lässt sich nach einer Klärung ändern; Arbeitstage rechnen ein Wochenende ein; der Plan nennt, was beim Ablauf einer Frist geschieht, als offene Annahme; die Beschreibung der App bricht nicht mehr mitten im Nebensatz ab. Nach Fremdtest 10 (Catering): ein Vorgang, der zur Klärung ging, geht neu eingereicht wieder an die Stufe, die Nein sagte, auch wenn ihre Bedingung nach der Änderung nicht mehr gilt (nach einem zweiten Nein ging ein gesenktes Angebot sonst ohne die Inhaberin durch); „innerhalb eines Arbeitstags“, „Werktages“, „Wochenrunde“ und „Montagsrunde“ werden als Frist gelesen; `--symbol` ersetzt ein vorhandenes Symbol, statt das alte zu behalten.

## 0.104.0 (2026-12-03)

Contract: up to 15

- **Die App-Vorlage folgt dem Plan (K17).** (1) **Das Formular „Neu“ kommt aus den Feldern des Plans:** `--plan-aktiv` schreibt das erste Formular aus „Felder und Formulare“ nach `backend/kern/formular.json` (Text, Langtext, Zahl, Betrag, Datum, Auswahl mit Werten, Ja/Nein; Pflicht, Gruppe, Hilfe), die Seite zeichnet daraus, der Kern prüft jede Angabe und lässt einen Vorgang erst in die Freigabe, wenn alle Pflichtfelder gefüllt sind. `--build` hält an, wenn Formular und Plan auseinanderlaufen, und nennt die Felder; `--app <app> --formular` schreibt es neu. (2) **Muster 7 spricht das Wort des Hauses:** das Prozessblatt hat unter „Wer sieht was“ die Zeile „Die Akte heißt im Haus: das Haus, die Häuser“, der Plan übernimmt sie, `--add-pattern clients` und `--akte "<der Fall, die Fälle>"` schreiben das Wort mit Artikel und Fällen in `akte.mjs` und `akte.ts`, und jede Seite und Meldung des Musters nimmt es von dort. Ohne Wort bleibt „Mandant“, und das Werkzeug sagt es. (3) **Ein Platz für den Schritt nach dem Ja:** `backend/kern/weiter.mjs` sagt, welcher Flow nach dem Ja einer Stufe kommt; der Kern startet ihn am selben Vorgang, ein Nein in einer späteren Stufe legt den Vorgang wie bisher zurück, und kommt gar keine Stufe, ist er ohne Freigabe genehmigt. Wer in einer bedingten Stufe entscheidet, steht in `geraete` in `server.mjs`. `--new --prozess` schreibt je bedingte Stufe die Zeile vor, die ihre Bedingung tragen soll. (4) **Entscheider von außen:** entscheidet im Blatt jemand außerhalb des Hauses (Beirat, Kunde, Eigentümer, Behörde), trägt die Zeile im Plan „Konto am Gerät: offen“, `/app` fragt es, und `--plan-aktiv` nimmt den Plan erst, wenn es beantwortet ist; die Frist von 24 Stunden steht für sie als Annahme. (5) **Der Test einer bedingten Stufe prüft die Bedingung:** `--build` verlangt einen Test, der `weiter(` mindestens zweimal aufruft und einmal den Flow, einmal etwas anderes erwartet; nur den Namen zu nennen reicht nicht mehr. Die README der App beschreibt die echten Schritte der Vorlage (Entwurf, in die Freigabe ziehen). Nachgezogen nach zwei Fremdtests (Kfz-Werkstatt, Musikschule): ein Wert, der erst nach dem Einreichen entsteht, wird am genehmigten Vorgang in ein leeres Feld nachgetragen („Nachtragen“), und der Kern fragt `weiter` noch einmal; `BEI_NEIN` in `kern/weiter.mjs` sagt je späterer Stufe, ob ihr Nein alles ablehnt oder das Ja davor stehen lässt, `--new --prozess` schreibt es mit dem Satz des Blattes vor; die Frist jeder Freigabe kommt aus „Wann“ im Blatt; in Muster 7 gilt die Zuordnung nur für den ersten Flow, eine bedingte Stufe entscheidet, wem der Administrator ihren Flow freigibt; Prüfregeln des Plans werden Grenzen am Feld (höchstens N Zeichen, zwischen, nicht negativ, größer als) und „Pflicht bei …“ eine bedingte Pflicht, was das Kit nicht lesen kann, sagt `--plan-aktiv`; die Antwort auf die Kontofrage steht danach im Text der Freigabe; ein Vorstand, Verein, Ehrenamt oder „nicht im Büro“ zählt als Entscheider von außen; `--add-pattern clients` setzt `alleSehen` aus dem Plan und schreibt „Wer was sieht“ in die README; `npm run dev` nimmt ohne Gerät die Kopie der Bibliothek und schickt `api/` an das lokale Backend; `--build` zeigt bei roten Tests den roten Fall; jede Rolle steht im Plan einmal. Nach zwei weiteren Fremdtests (Technikverleih, Pflegedienst): `BEI_NEIN` setzt nur bei ausdrücklichem „nur das Vereinbarte“ auf genehmigt, sonst abgelehnt („es bleibt bei der Absage“ ist eine Ablehnung); „nachtragen“ in der Spalte Pflicht hält ein Feld aus dem Formular „Neu“ heraus, damit niemand beim Einreichen die Bedingung einer Stufe selbst setzt; „am selben Tag“ ist eine Frist; die Meldung zur Bedingung nennt Beträge in Cent; mit und ohne Bedingung dürfen in zwei Testfällen derselben Datei stehen; das Formular prüft Grenzen vor dem Anlegen; der Reiter Positionen erscheint nur mit Positionen; die README nennt die bedingte Stufe unter den Stufen und folgt `alleSehen`; ein Feld, das die Akte von Muster 7 selbst ist, wird gemeldet; Pflege, Verleih und Veranstaltungstechnik haben eigene Bilder, „Meldung“ allein kein Warndreieck; der Auslöser im Plan behält „wie oft“ und „angestoßen von“, „Keine“ wird keine Annahme.

## 0.103.0 (2026-12-03)

Contract: up to 15

- **Das Prozessblatt kommt ohne Vermutung bis zur App, zweiter Lauf (K17, Fremdtest 5).** Sechs Funde aus einer Physiotherapie sind zu. (1) **„immer, bei jedem neuen Rezept“ ist immer:** „In welchen Fällen“ wird als immer, nur manchmal oder unklar gelesen; „immer“ darf eine Erläuterung tragen, „immer wenn …“, „jede Rechnung ab 5.000 Euro“ und „bei Verträgen“ sind bedingt, und was sich weder so noch so lesen lässt („ja“), hält `process.mjs --check` an, statt zu raten. (2) **Das Symbol:** „Rezept“ führt nicht mehr zur Apotheke (Heilmittelverordnung, Physiotherapie, Ergotherapie haben eine eigene Zeile, `clipboard-plus`), und `--app <name> --symbole --prozess <kennung>` wählt aus denselben Worten wie `--new --prozess`, beide nennen dasselbe Bild zuerst. (3) **`--build` hält an**, wenn ein bedingter Flow von keiner Datei des Backends gestartet wird oder der Flow der Vorlage übrig ist; die Meldung nennt die zwei Zeilen, die ihn starten. (4) **Die Beschreibung sagt, was die App tut** („Hält jeden Fall fest … und holt die Entscheidungen ein: Rezeptprüfung (Praxismanagerin); Widerspruch (Inhaber, nur wenn …)“), nicht den Endzustand aus dem Ziel; der Titel des Blattes ist ein Kurzname von höchstens 30 Zeichen, `--check` und `process.mjs --new` sagen es mit einem Vorschlag. (5) **Der Text jeder Freigabe trägt die Entscheidung des Blattes:** wer entscheidet, worauf es sich stützt, wann eine bedingte Stufe kommt und was ein Nein heißt (die Spalte „Bei Nein“); die README nennt die Entscheider je Stufe statt „jede Person im Kreis“ und wer einen Fall anstößt. (6) **`--plan-aktiv` nimmt nur einen beantworteten Plan:** steht unter einer Überschrift noch der Text der Vorlage oder nichts, hält es an und nennt die Überschriften, und der Nachweis trägt kein Interview, das nicht stattfand. Der Selbsttest führt das Blatt des Fremdtests als Fall. Nachgezogen nach dem ersten Fremdtest dieses Laufs (ein Übersetzungsbüro): der Kopf eines bedingten Flows nennt den Zeitpunkt aus dem Blatt (`# Zeitpunkt: nach Schritt …`), und die Meldung von `--build` sagt, was zu schreiben ist (Anschluss, Start zu diesem Zeitpunkt, die Angabe, an der die Bedingung hängt, was ein Nein am Vorgang heißt); als gestartet zählt nur ein Anschluss mit `flow: "<name>"` außerhalb von Tests und Kommentaren. Allgemeine Bürowörter (Auftrag, Vorgang, Antrag, Freigabe, Kunde, Mail) zeigen nicht mehr sicher auf ein Bild, `--new` und `--symbole` sagen es, und Übersetzung hat eine eigene Zeile (`languages`). „nur, wenn“ steht mit Komma und nicht doppelt im Plan, „Bei Nein: …“ statt „heißt: Die …“, jeder bedingte Flow trägt eine eigene Beschreibung, die Beschreibung der App beginnt mit dem Titel. Der Plan nennt die Frist der Vorlage und die Stände am Board als Annahme, die Dienste des Blattes als Annahme statt als Anweisung an Ara; `--connections` fragt zuerst, ob die App den Dienst selbst aufruft. Die README trägt „Gehört nicht dazu“ und keinen Pfad im Zweck. `--plan-aktiv --keine-fragen` schreibt `ohne_fragen: true` in den Schritt `interview`. Der Test des Kerns in der Vorlage prüft an eigenen Stufen, die Stufen der App prüft ein eigener Test. Nachgezogen nach dem zweiten Fremdtest dieses Laufs (eine Tischlerei): der Zeitpunkt einer bedingten Stufe nennt den Schritt ganz und das Ja der Stufen, die vorher immer kommen (zwei Entscheidungen nach demselben Schritt behalten ihre Reihenfolge); ist der bedingte Flow gestartet, verlangt `--build` einen Test in `backend/test/`, der ihn nennt, denn ob er nur unter der Bedingung kommt, sieht das Kit am Code nicht. Die Beschreibung der App nimmt den längsten ganzen Satz, der in 200 Zeichen passt, kürzt den Entscheider auf seinen ersten Satzteil und nennt ihn nicht, wenn er die Stufe selbst ist. „Plattenpreise“ ist keine Reise mehr. Eine Schwelle mit Betrag bekommt in `--check` die Frage netto oder brutto. Der Plan nennt als Annahme, wen die Vorlage von der Freigabe ausschließt, die Beispielfirmen der Auswahlliste (an die `--build` erinnert) und je Flow das Sprachmodell für den Satz nach der Entscheidung, als Art, ohne Namen; die Rollen trennt ein Semikolon. Der Schritt `interview` nennt das Prozessblatt. Nach dem dritten Fremdtest (eine Hausverwaltung): die Beschreibung kürzt nur außerhalb einer Klammer („betroffen ist (Dach, Treppenhaus)“ bleibt ganz), `app.mjs --app <name>` schlägt für eine neue App `--new --prozess` vor, wenn das Haus Prozessblätter hat, und `process.md` sagt, dass `--derive` nur zeigt, was das Blatt trägt.

## 0.102.0 (2026-12-03)

Contract: up to 15

- **Das Prozessblatt kommt ohne Vermutung bis zur App (K17, zweiter Fremdtest).** Drei Stellen, an denen `/app` aus einem vollständigen Blatt noch raten musste, sind zu. (1) **Eine Stufe, die nur in manchen Fällen kommt**, wird nicht mehr in jedem Lauf gefragt: der Flow `freigabe` nimmt nur die Stufen mit „immer“, jede andere wird ein eigener Flow, `flows/freigabe_<stufe>.md` (`freigabe_bedingt` für eine Stufe „Freigabe“), mit ihrer Bedingung im Kopf (`--bedingt "<Stufe>=<wann>|…"`, von `--new --prozess` aus dem Blatt gefüllt). Der Flow des Geräts hat kein Feld für eine Bedingung, also startet die App diesen Flow, und `--check` meldet es, solange keine Datei des Backends ihn nennt und solange der Flow `freigabe` der Vorlage noch in jedem Lauf eine Freigabe einholt, obwohl keine Stufe in jedem Fall kommt. „Wer es benutzt“ im Plan nennt jetzt auch die Rollen, die nur entscheiden. (2) **Verbindungen nur bei echtem Dienst:** das Prozessblatt hat den freiwilligen Abschnitt „Dienste von außen“, und `app.mjs --connections --prozess <kennung>` nennt nur, was dort steht; ein Wort wie „Mail“ in einem Schritt macht keinen Dienst, ein Blatt ohne den Abschnitt erfährt, was zu fragen ist, und `Verbindungen` im Plan wird daraus gefüllt. `process.mjs --check` weist darauf hin, wenn der Abschnitt fehlt. (3) **Das Symbol passt zum Prozess:** `--new --prozess` wählt es aus Titel, Ziel, Papieren und Schritten, das früheste Wort des frühesten Textes zuerst, und ein Bild, auf das viele Worte des Prozesses zeigen, schlägt ein Wort im Titel, Umlaute und ihre Ersatzschreibung zählen gleich, und trifft kein Wort, sagt das Kit, dass es das allgemeine Bild ist; ein langer erster Satz des Ziels wird für die Beschreibung der App am Wortende mit Auslassungspunkten gekürzt; die Wortliste kennt jetzt Tiere, Reinigung, Wartung, Bau, Praxis, Küche, Veranstaltungen, Reisen, Schulung, Reklamation, Versand, Einkauf, Bewerbung, Verein, Garten, Immobilien und Sicherheit.

## 0.101.0 (2026-12-03)

Contract: up to 15

- **Das Angebot streicht den Plattform-Vorbehalt nicht mehr durch einen vergessenen Schalter (M5).** `offer.mjs` braucht genau eins von `--platform <name>` (nicht auf echter Hardware erprobt, der Vorbehaltsabsatz bleibt im Angebot) oder `--platform-tried <name>` (der Absatz entfällt). Das zweite nimmt es nur für eine Plattform an, die die eine Liste des Kits, `.ara/tools/lib/tried-platforms.mjs` (heute der NVIDIA Jetson AGX Orin 64GB), als auf echter Hardware erprobt führt. Ohne beides bricht das Werkzeug mit einem Satz ab, der beide Wege nennt. Der Selbsttest prüft alle drei Fälle und dass Leistungsbeschreibung und Blatt `purchase-path` mit der Liste übereinstimmen.

## 0.100.0 (2026-12-03)

Kontrakt: bis 15

- **Der Kaufweg läuft ohne Handgriff zwischen Anfrage und Zahlung (M5, KW14, zweiter Lauf).** Vier Handgriffe aus dem Probelauf vom 14.10.2026 sind weg: das Angebot entsteht mit einem Kit-Befehl (`offer.mjs --customer <kunde> --new --position "Text|Preis" …`, danach `--pdf`), die gedruckte Einheit heißt „Stück“ statt der ASCII-Schreibweise, `customer.mjs --new` nimmt den Namen, wie er kommt („PROBE-KW14“, „Müller Metall GmbH“) und macht Ordnername und Firmierung daraus, und `invoice.mjs --paid` schreibt die Zeile in den Verlauf des Kunden selbst.
- **Das Angebotswerkzeug füllt, was aus Dateien kommt** (Briefkopf, Anschrift, Daten, Zahlung, Unterschrift) und nimmt, was ein Mensch sagen muss, als Text. Anlage 1 und 5 brauchen weiter ein Gerät und stehen im Angebot als „folgt vor Vertragsschluss“. Der Selbsttest „Der Kaufweg ohne Netz“ spielt den ganzen Weg mit den neuen Befehlen.

## 0.99.0 (2026-12-03)

Kontrakt: bis 15

- **Die App-Vorlage beginnt auf dem Fach-App-Muster (J61, K17), Bibliothek 6.1.0.** Die Übersicht ist ein Board mit einer Spalte je Stufe (Entwurf, Freigabe, Freigegeben, Erledigt, abgesetzt Zurückgestellt und Abgelehnt) und darüber einer Zeile mit Kennzahlen; am Handy wird daraus eine Liste mit der Stufe als Zwischenüberschrift. Ein Klick öffnet den Datensatz im Blatt mit Stufenleiste, nächster Aktion und den Reitern Daten, Positionen, Anhänge, Notizen. Anlegen fragt einen Kunden aus einer Suchliste (die zuletzt gewählten oben), Positionen mit laufender Summe, Zuständig und Fällig am; die Karte zeigt „überfällig“, „fällig heute“ oder „fällig dd.mm.“. Gebaut aus der Bibliothek (Board, Stufenleiste, Reiter, Kennzahlzeile, Suchauswahl, Table), nichts kopiert. Die gespiegelte Bibliothek unter `frontend/src/marken/` steht auf 6.1.0.
- **Ziehen geht nur dorthin, wohin es darf.** In die Freigabe reicht ein und startet den Flow `freigabe`; hinter die Freigabe nimmt das Board nichts an, dorthin bringt eine Karte nur die Entscheidung am Gerät. Zurückgestellt und Abgelehnt fragen nach einem Grund. Startet das Gerät keinen Lauf (eine neue App, die nur der Einreichende sieht), bleibt die Karte im Entwurf, und über dem Board steht der Satz des Geräts.
- **Neu im Backend:** `kern/stufen.mjs`, `kern/auswahl.mjs`, `kern/datensatz.mjs`, `ablage/datensaetze.mjs`, die Migration `003-datensaetze.sql` und die Wege unter `api/datensaetze`, `api/stufen`, `api/auswahl`. `POST api/vorgaenge` mit `entwurf: true` legt nur an. Kunde und Positionen sind gesperrt, sobald ein Lauf wartet; Anhänge nehmen Bilder und PDF bis 2 MB.
- **Muster `clients`:** die neuen Wege sehen die Datensätze in der Sicht der Mandanten und reichen über sie ein (zwei freiwillige Nähte, eine App vor 0.99.0 bekommt gesagt, was sie von Hand ändert).
- Geprüft am Orin: eine Probe-App aus der Vorlage in Test und live, als `probe-admin` bei 1440 und 390 px, danach entfernt.

## 0.98.0 (2026-12-02)

Kontrakt: bis 15

- **`/feedback` schließt den Plan nach „umgesetzt“ selbst ab (K29).** Nach dem Einspielen und `--set <nummern> --to umgesetzt` ruft der Ablauf `app.mjs --plan-erledigt <datei>` auf, ohne zu fragen; `feedback.mjs` nennt die Zeile, sobald jede Meldung des Plans umgesetzt ist. Sonst blieb der Plan aktiv, und die nächste Meldung an dieselbe App hing an ihm (Lauf 1b am Orin, 02.12.2026). Abgeschlossen heißt hier „in der Testfassung“, live schaltet weiter der Mensch.
- **Ein liegengebliebener Plan wird beim Holen geprüft.** Liegt in `apps/<app>/plans/aktiv/` ein Plan, sagt die Übersicht (und `--json` unter `plan_aktiv`), ob er fertig ist: jede seiner Meldungen umgesetzt, nach dem Aktivsetzen in den Teststand dieses Geräts ausgerollt, und die Fassung läuft dort im Test oder live. Dann schließt der Agent ihn ohne Rückfrage; sonst nennt er ihn in einem Satz und nimmt sein Anliegen als Nachtrag in diesen Plan.
- **`app.mjs --plan "<titel>" --meldungen 9,12`** schreibt die Nummern in den Kopf des Plans. Ältere Pläne erkennt das Kit an ihrem Titel („Rückmeldung 9: …“, „Feedback 1 to 4“).
- **Ein Aufruf je Shell-Befehl.** `AGENTS.md` und `/feedback` sagen: Werkzeuge vom Kit-Ordner aus mit Pfaden ab dort, kein `cd` mit Lesen danach, kein `$(…)`, kein `$?`. Claude Code fragt bei solchen Befehlen immer nach, und in `claude -p` antwortet niemand.

## 0.97.0 (2026-12-02)

Kontrakt: bis 15

- **Rechtstexte in Fassung 6 (K33).** Die Bausteine W1 und W2 tragen den neuen Wortlaut, `endkundenbedingungen.md` hält sie wortgleich. Die Leistungsbeschreibung (Abschnitt 9) nennt, dass nach Ende des Abos alle Daten in einem offenen, maschinenlesbaren Format exportiert werden können, ohne ein Format zu versprechen, das die Plattform nicht belegt hat. `BUY_URL` zeigt auf https://www.arasul.de/preis.

## 0.96.0 (2026-12-02)

Kontrakt: bis 15

- **„Hol die Meldung und setz sie um“ läuft ohne Rückfrage bis „umgesetzt“, unter Claude Code und Codex (K29).** Claude Code überhört `defaultMode: bypassPermissions` aus den Projekteinstellungen seit 2.1.257, darum startete `claude -p` im Modus `default` und lehnte das Schreiben unter `apps/` ab. `.claude/settings.json` setzt den Modus nicht mehr und erlaubt stattdessen, was die Arbeit braucht: `Edit(./apps/**)` (deckt auch neue Dateien), `Read(./apps/**)`, `node --test` und `node --check`. Schreiben ins Kit selbst fragt weiter, unter `claude -p` wird es abgelehnt, und der Riegel steht vor jedem Shell-Aufruf. `.codex/config.toml` setzt `sandbox_mode = "workspace-write"`, weil `codex exec` sonst nur lesend startet; ein Modell legt sie nicht fest.
- **Eine Freigabe vorab (`/feedback`).** Sagt schon die Bitte selbst, dass umgesetzt wird, ist sie die Freigabe: der Agent nimmt an, was aus dem Text klar ist, setzt es in der Testfassung um, setzt `umgesetzt` und fragt dazwischen nichts. Was unklar ist, bleibt `neu`, abgelehnt wird nichts ohne den Grund des Menschen.
- **`app.mjs --check` hält bei einer Fassung an, die live schon läuft**, mit dem Satz „Fassung hochzählen“ und der nächsten Nummer, statt „nichts hält an“. `--deploy` hält dort vor dem Hochladen an.
- **Das Einspielen zeigt eine 409 im Klartext und übersteht einen Netzabbruch.** Eine Absage bringt den Satz des Geräts und bei 409 den Weg heraus (Fassung hochzählen). Eine abgebrochene Verbindung (`EPIPE`, `ECONNRESET`) wird einmal selbst wiederholt; bricht auch das ab, sagt das Kit „Netz zum Gerät unterbrochen, noch einmal versuchen“, oder dass die Fassung schon live läuft, wenn es daran lag.

## 0.95.0 (2026-12-02)

Kontrakt: bis 15

- **Kit und Befehlszeile der Wurzel halten unter echtem Windows (K26).** Der Wächter einer Wurzel (`boundary.mjs`) hält jetzt auch unter Windows `rm`, `cp` und Umleitungen in einen geschlossenen Ort an: Pfade mit Laufwerksbuchstaben, Backslash oder `/c/`, in jeder Schreibweise, und Befehle über `cmd` und PowerShell. Die Brücke `arasul.mjs` lässt den Ordner des Ausweises allein dem Benutzer (`icacls`, ohne SYSTEM und Administratoren) und plant ihren Abgleich als geplante Aufgabe. `import()` geht über file-URLs, npm über `npm-cli.js`, Löschen wiederholt bei einer belegten Datei, und der Selbsttest läuft unter Windows mit jeder Prüfung grün oder mit Grund übersprungen. Ein Workflow, der nur von Hand startet (`windows-proof`), belegt das auf `windows-latest`.

## 0.94.0 (2026-11-29)

Kontrakt: bis 15

- **Auch die Verfahren tragen keinen Namen des Inhabers mehr (K17).** Der Beispielsatz in `init.md` und `init.de.md` („… will kurz gehalten werden") nutzt den Platzhalter `<Vorname>`. Die Namensprüfung des Selbsttests deckt jetzt auch `.ara/knowledge` ab; Impressum, Lizenz und `endkundenbedingungen.md` bleiben als Pflichtstellen ausgenommen.

## 0.93.0 (2026-11-29)

Kontrakt: bis 15

- **Das öffentliche Kit trägt keinen Namen des Inhabers und keine internen Spuren mehr (K17).** In `.ara/tools` sind der Name des Inhabers, das GitHub-Konto des Herstellers, ein Schlüssel mit dem Namen des Inhabers und die LAN-Adresse des Herstellergeräts durch neutrale Platzhalter ersetzt (`partner`, `beispiel-org/produkt`, `192.0.2.x`). Die Namensprüfung des Selbsttests deckt jetzt auch den Code in `tools/` ab, nicht nur die Vorlagen, und findet außerhalb von Impressum und Lizenz nichts.
- **Die README beginnt mit drei nummerierten Schritten** (klonen, `claude` oder `codex` im Ordner starten und Vertrauen bestätigen, `/init`), die Einzelheiten folgen. Datierte Messwerte sind daraus verschwunden.
- **Beide Änderungslisten tragen dieselben Einträge.** Der deutschen fehlte 0.64.3, jetzt nachgetragen; der Selbsttest wird rot, wenn die Listen abweichen. Tippfehler in 0.92.0 behoben.
- **Die Ausgabe von `--new` hat keine verrutschte Klammer mehr,** wenn die Kopie des Designsystems aus der Vorlage kommt: der Hinweis, das Artefakt zu holen, steht jetzt hinter der schließenden Klammer.

## 0.92.0 (2026-11-29)

Kontrakt: bis 15

- **Ein frischer Klon sagt von selbst, wenn der Agent dem Ordner nicht vertraut.** Claude Code überhört die erlaubten Befehle eines nicht bestätigten Ordners, und `claude -p` zeigt keinen Dialog, also blieb ein Lauf beim ersten Kit-Befehl stehen. `node .ara/tools/trust.mjs` liest jetzt, wo Claude Code und Codex ihre Bestätigung ablegen (nur lesend, es schreibt keine Datei der Agenten), und nennt den einen Handgriff: einmal `claude` (oder `codex`) im Ordner starten und die Vertrauensfrage mit Ja beantworten. `check-environment.mjs` und `/init` melden es, und ein Startschritt in `.claude/settings.json` legt es dem Agenten zu Beginn jeder Sitzung von Claude Code in den Kontext, auch bei `claude -p`. Vorgehen und Gründe: `.ara/knowledge/trust.md`.
- **Die Erlaubnis für die Werkzeuge des Kits traf nichts.** `Bash(node .ara/tools/:*)` heißt `node .ara/tools/ *` mit einem Leerzeichen nach `tools/`, also wurde nie ein Kit-Werkzeug erlaubt. Jetzt steht dort `Bash(node .ara/tools/*)`; der Selbsttest wird rot, wenn es zurückgeht.
- **Belegt mit einem frischen Klon am Mac**: nicht bestätigt lehnte `claude -p` den Kit-Befehl ab, und der Startschritt nannte den Handgriff; nach dem Handgriff brachte `remote.mjs --device orin --command hostname` die Antwort des Orin. Codex 0.160.0 im nicht bestätigten Klon: `ssh` scheiterte mit "Operation not permitted", wie `.ara/knowledge/codex.md` es sagt. Am Orin wurden kein Probe-Konto, keine Meldung und kein Schlüssel angelegt.

## 0.91.0 (2026-11-29)

Kontrakt: bis 15

- **Ein abgelehnter Freigabelauf nennt seinen Grund.** Weist das Gerät den Start eines Laufs mit 400 ab, zeigt das Formular der Vorlage den Satz des Geräts (zum Beispiel „kein aktives Konto, dem die App freigegeben ist“ oder „der Kreis ist leer“) und sagt, was zu tun ist, statt „Das Gerät hat die Anfrage abgelehnt“. Andere Fehler behalten ihre Sätze.
- **Das Kit sagt vorher, dass zwei Konten Zugang brauchen.** Eine frisch eingespielte App ist niemandem freigegeben, und wer einreicht, entscheidet nie selbst, also braucht ein Lauf mit Freigabe mindestens zwei Konten mit Zugang. `--check` und `--deploy` weisen darauf hin, wenn ein Flow Freigaben anfordert und weniger als zwei Konten Zugang haben (gezählt mit einer Sitzung als Administrator, wo das Gerät den Weg beschreibt, sonst steht der Hinweis ohne Zahl da). Sie halten nie an. Freigeben mit `--share <konto>`; die Schritte stehen in `.ara/knowledge/approval-accounts.de.md`.
- **Am Gerät belegt**: eine frische App aus der Vorlage wurde am Orin ausgerollt, `--deploy` zeigte den Hinweis. Mit einem Probe-Konto freigegeben, zeigte der erste Vorgang den Satz des Geräts „der Kreis ist leer“ samt Rat; `--check` nannte „Nur probe-j36-a hat Zugang“. Mit zwei Probe-Konten war der Hinweis weg, und der Lauf startete („wartet auf alle mit Zugang“). Die Probe-App und der Kit-Schlüssel der Probe sind danach entfernt. Ein Start durch ein Konto ohne Zugang erreicht das Formular nie: die Anmeldung des Geräts hält ihn vorher an, mit eigenem Satz. Der Satz „kein aktives Konto, dem die App freigegeben ist“ ist deshalb nur im Selbsttest belegt.

## 0.90.0 (2026-11-29)

Kontrakt: bis 15

- **Das Kit kennt Kontrakt 15: jede App nennt ihre Abteilung.** `app.json` bekommt das freiwillige Feld `abteilung` (ein kurzer Name, höchstens 40 Zeichen), und der Store des Geräts führt die App darunter; ohne das Feld steht sie unter „Weitere“. `--new --abteilung <name>` schreibt es, `--app <app> --abteilung <name>` setzt es an einer bestehenden App, und `/app` fragt danach (Einkauf, Produktion, Vertrieb, Verwaltung oder freie Antwort).
- **`--check` weist auf eine fehlende Abteilung hin und hält nicht an.** Anhalten tut es nur bei einem Wert, den das Gerät abwiese (leer, zu lang, Steuerzeichen), und beim Feld an einem Gerät vor Kontrakt 15. Wie eine bestehende App nachzieht: `.ara/knowledge/abteilung.de.md`.
- **Am Gerät belegt**: eine frische App aus der Vorlage mit `--abteilung Einkauf` wurde am Orin (Kontrakt 15) eingespielt und stand im Store unter „Einkauf“; die Probe-App wurde danach entfernt.

## 0.89.0 (2026-11-27)

Kontrakt: bis 14

- **Kit und Vorlage stehen auf Bibliothek 6.** Der Spiegel unter `frontend/src/marken/` ist Fassung 6.0.0 (warmer Grund, weiße Karten, das Blau der Marke, eine Kapsel als Hauptknopf, der Linien-Satz, Glasleiste, Dock, Popup, Blatt, Board und Wischzeile), und eine neue App lädt sie von `/marken/6/`. Die Vorlage nimmt die neuen Bausteine: die Hauptaktion einer Seite ist eine `Hauptkapsel`, die Einzelheiten eines Eintrags stehen in einer `Karte` mit Titel. Die Kontraktzahl bleibt 14: das Gerät liefert nur `/marken/6/` aus und weist eine App auf 5 beim Ausrollen ab.
- **Eine App auf Bibliothek 5 wird mit dem Weg zum Nachziehen abgewiesen.** `--check`, `--build` und der Nachweis des Ablaufs (`bibliothek-alt`) nennen die alte Hauptzahl, sagen, dass das Gerät nur die 6 ausliefert, und zeigen auf `node .ara/tools/marken.mjs --sync` und die Schritte in `.ara/knowledge/design-system-upgrade.de.md`. Nichts wird still umgeschrieben: was eine App selbst gebaut hat, bleibt stehen.
- **Am Gerät belegt**: eine frische App aus der Vorlage wurde am Orin in Test angenommen und lädt ohne Konsolenfehler, hell und dunkel, bei 390 und 1440 Pixeln.

## 0.88.0 (2026-11-23)

Kontrakt: bis 14

- **Jede neue App ist aus der Kopfleiste des Geräts zu finden.** Die Vorlage beantwortet `GET suche?q=<text>&limit=<n>` mit `{ data: [{ titel, unterzeile, art, pfad }] }`: höchstens zehn Treffer, unter zwei Zeichen keiner, `pfad` unter der Adresse der App (`/?nr=17`). Die Route steht als Eintrag im Feld `agent` der `app.json`, mit `q` und `limit`; kein neues Feld im Manifest, keine neue Kontraktfassung. `node arasul.mjs call <app> suche q=<wort>` geht aus der Wurzel eines Hauses.
- **Niemand findet, was er nicht sehen darf.** Jede Quelle der Suche baut ihre Ablage wie der Weg ihrer Liste, mit dem Menschen aus den Kopfzeilen des Geräts. Die Muster ziehen beim Einhängen mit: Mandanten sucht in der Sicht dessen, der fragt, Dokumente und Belege hängen die Dokumente an, Belege ebenfalls in der Sicht der Mandanten.
- **Eine Probe belegt es**: `backend/probe/fremde-suche.mjs` im Muster Mandanten, mit denselben drei Sitzungen wie `fremde-akte.mjs`. A findet den eigenen Vorgang und Beleg, B findet sie unter keinem Wort, ohne Anmeldung findet niemand etwas; der Selbsttest lässt sie laufen und zeigt, dass sie rot wird, wenn A und B dieselbe Akte sehen.
- **`--check` gibt einen Hinweis, nie einen Halt**, wenn eine App Listen hat und keine Suchroute, oder die Route ohne `q` nennt; im kurzen Bericht, mit `--verbose` und in `--json` (`search`). Bestehende Apps bleiben gültig. Wie eine bestehende App nachzieht, Schritt für Schritt: `.ara/knowledge/search.de.md`.

## 0.87.1 (2026-11-23)

Kontrakt: bis 14

- **`/feedback` sagt nach dem Setzen eines Stands, was stimmt.** Der Mitarbeiter, der gemeldet hat, sieht den Stand in der Werkstatt unter seinen Meldungen; der Befehl behauptet nicht mehr, er erfahre nichts.
- **Zeiten und Markierungen lesen sich schlicht.** Die Zeit einer Meldung steht mit Zeitzone (`2026-11-22 23:45 (GMT+1)`) statt als bloße UTC-Zeit; die markierte Stelle steht in ganzen Prozent statt mit sechzehn Nachkommastellen.
- **Ohne `--titel` bekommt eine neue App einen lesbaren Namen** („probe-cockpit-1120“ wird „Probe Cockpit 1120“) in Flow, Oberfläche und Beschreibung, nicht die nackte Kennung. Der Kommentar im Stilblatt der Vorlage sagt Werkstatt, nicht „Entwickler-Cockpit“.

## 0.87.0 (2026-11-21)

Kontrakt: bis 14

- **`/app` fragt das Symbol der App ab und legt drei passende vor.** `node .ara/tools/app.mjs --symbole "<Titel und Beschreibung>"` nennt drei Bilder aus Lucide, das naheliegende zuerst, je mit seiner Seite auf lucide.dev; die Frage im Interview bietet sie als Optionen mit freier Antwort an. Die Wahl geht mit `--new --symbol <name>` in die neue App oder mit `--app <app> --symbol <name>` in eine bestehende, beides schreibt `app.json`.
- **Ohne Symbol baut das Kit nicht.** `--build` hält an, solange `app.json` kein Symbol aus dem Bildersatz trägt, und legt die drei Vorschläge vor. Der Nachweis im Paket nennt das Symbol (`symbol`), und die Prüfung weist ein fehlendes oder abweichendes mit dem Code `symbol` ab; das Blatt `.ara/knowledge/nachweis.md` beschreibt es für die Prüfung im Gerät.
- **Die Vorlage folgt dem neuen Aussehen des Geräts.** Ihre Kopie der Bibliothek steht auf 5.9.3, dem Stand des Geräts. Jede Seite beginnt mit dem Seitenkopf samt Werkzeugleiste (`Kopf` mit `werkzeuge`, `Werkzeug`), der Knopf der Seitenleiste steht über `KopfVorne` im Kopf statt in einer eigenen Zeile, und die Ränder der Seite sind die des Geräts. Tabellen und Formulare nutzen die kompakten Bausteine der Bibliothek. Die Muster Dokumente, Auslesen, Mandanten und Belege ziehen mit.
- **Symbole kommen über den Icon-Baustein.** Vorlage und Muster holen Lucide nur aus `@marken/symbole` und zeichnen mit `Icon`; am Gerät lädt der Bau dafür `/marken/5/symbole.js`. Der Standard meldet einen Import aus `lucide-react` als Befund, sobald die Kopie der Bibliothek in der App `symbole.ts` trägt, und `--build` hält dann an.
- **Eine Vorlagen-App kommt wieder durch die Prüfung des Geräts.** Das Kit füllt beim Einspielen die Vereinbarung des Geräts (`backend/arasul.json`), nach dem Bau und damit nach dem Stempel des Nachweises; ein Gerät, das den App-Standard prüft, wies deshalb jede Vorlagen-App mit `paket-geaendert` ab (am Orin am 21.11.2026). Jetzt erneuert das Kit danach Prüfsumme und Siegel des Pakets, nur wenn der Nachweis davor trug.
- **Der Selbsttest prüft es**: Kopf mit Werkzeugen auf jeder Seite von Vorlage und Mustern, keine freien Symbole, `symbole.js` vom Gerät, drei Vorschläge, der Halt ohne Symbol und das Symbol im Nachweis.

## 0.86.1 (2026-11-20)

Kontrakt: bis 14

- **`device.mjs --deploy-key` über SSH legt keinen zweiten Kit-Schlüssel an, solange der hinterlegte noch gilt.** Bevor etwas angelegt wird, fragt das Werkzeug das Gerät, ob der Schlüssel unter `api_key_ref` noch gültig ist; wenn ja, bleibt er und nichts entsteht. Nur ein widerrufener oder fehlender Schlüssel wird ersetzt. Der Selbsttest belegt beide Fälle.

## 0.86.0 (2026-11-20)

Kontrakt: bis 14

- **Ein neuer Befehl, `/feedback`, holt in die Sitzung, was Mitarbeiter zu einer App gemeldet haben.** Mitarbeiter melden über das Icon über jeder App am Gerät; der Befehl holt die offenen Meldungen einer App (`node .ara/tools/feedback.mjs --device <gerät> --app <app>`), fasst zusammen, was dasselbe meint, stellt Fehler vor Wünsche und was mehrere gemeldet haben vor Einzelnes, und schlägt eine Reihenfolge vor. Je Anliegen entscheidet der Mensch: umsetzen, mit Grund ablehnen oder später. Was freigegeben ist, geht nur in die Testfassung, über Plan, Bau mit Tests und Ausrollen wie bei `/app`; live schaltet der Befehl nie. Verfahren: `.ara/knowledge/feedback.de.md`. Gleich in Claude Code und Codex (`$feedback`).
- **Der Stand einer Meldung wird dabei am Gerät nachgetragen.** `--set <nummern> --to angenommen|abgelehnt|umgesetzt`: abgelehnt nur mit Grund, umgesetzt erst, wenn dieses Kit die App später in den Teststand gerollt hat, als die Meldung angenommen wurde. Jeder gesetzte Stand steht mit Zeit in der Geräteakte, ohne Namen und ohne Texte der Mitarbeiter.
- **Meldungen liest das Kit mit einem eigenen Schlüssel.** `feedback.mjs --key` legt ihn über SSH mit dem Skript des Geräts an, oder mit `--via https` über ein Konto als Admin; den Bereich nennt der Kontrakt des Geräts (Abschnitt `rueckmeldungen`), und er liegt in der Geheimnis-Ablage unter `feedback_key_ref`. Der Deploy-Schlüssel liest keine Meldungen.
- **Bildschirmfotos nur, wo der Admin sie je App erlaubt hat.** Ist der Schalter aus, arbeitet der Befehl mit Text, Seite und App, sagt das einmal und fragt das Gerät nach keinem Bild. Ist er an, legt `--image <nr>` das Bild unter `apps/<app>/.rueckmeldungen/` ab, das in kein Paket geht.
- **Das Schlüsselskript des Geräts kommt aus seiner neuesten Fassung.** Bei zwei Ordnern der Plattform nebeneinander nahm das Kit den ersten Fund; am Orin war das 0.8.16, dessen Skript den Bereich der Rückmeldungen nicht kennt.

## 0.85.0 (2026-11-20)

Kontrakt: bis 14

- **Jede App trägt einen Nachweis des Ablaufs, über den sie gebaut wurde.** `--build` lässt die Tests der App laufen und schreibt `nachweis.json` ins Paket: Fassung der Bibliothek, Fassung des Kits, die Schritte Interview, Bau und Test, ob die Tests grün liefen, und Prüfsummen von Quelltext und Paket. Ein neuer Plan (`--plan-aktiv`) beginnt einen neuen Durchlauf, `--deploy` in den Teststand fügt den vierten Schritt in der Akte der App hinzu. Das Format, wo er liegt, ein Beispiel und jeder Fall, in dem er fehlt oder nicht mehr stimmt, stehen in `.ara/knowledge/nachweis.de.md`, so geschrieben, dass die Prüfung im Gerät (Karte J45) dagegen gebaut werden kann.
- **Eine von Hand veränderte App verliert ihren Nachweis, eine kopierte bekommt keinen.** `--nachweis` sagt, ob er trägt, `--nachweis <ordner>` beurteilt ein Paket, wie das Gerät es täte, `--json` gibt die Codes. Ein Paket aus `apps/` ohne gültigen Nachweis wird nicht eingespielt, und `--test` lässt die Tests allein laufen. Die Vorlage bringt sechs Tests mit (`backend/test/`, `npm test`). Der Selbsttest zeigt, dass eine Vorlagen-App den Nachweis trägt und ihn mit einer geänderten Datei, einem geänderten Paket, einer kopierten Datei und einem roten Test verliert.
- **Das Kit spricht die Person an, die in ihrer eigenen Firma baut.** Die Einleitung in `AGENTS.md`, die Persona und die Frage im Interview wenden sich nicht mehr zuerst an einen Partner mit Kunden; der Partnerweg ruht, `/customer` und die Papiere unter `.ara/vorlagen` bleiben, wie sie sind.

## 0.84.0 (2026-10-15)

Kontrakt: bis 14

- **Ein neuer Befehl, `/process`, fragt, wie die Arbeit läuft, bevor daraus eine App wird.** Er interviewt am letzten wirklichen Fall entlang: wer tut was, wann, mit welchem Papier, wo jemand Ja oder Nein sagt, was schiefgeht, wer was sieht. Das Ergebnis ist ein Prozessblatt, `customers/<kunde>/processes/<kennung>.md`, im Unternehmen `business/processes/<kennung>.md`. `node .ara/tools/process.mjs` legt es aus einem Gerüst an (`--new`), sagt, was fehlt und wo (`--check`), listet die Blätter (`--list`) und zeigt, was eine App daraus nimmt (`--derive`). Das Blatt gibt es englisch und deutsch.
- **`/app` baut aus dem Blatt und fragt nicht noch einmal, was darin steht.** `node .ara/tools/app.mjs --app <name> --new --prozess <kennung>` nimmt Titel, Beschreibung, Freigabestufen, die Felder, die das Gerät liest, welche davon änderbar sind, die Art des Flows und den Auslöser aus dem Blatt und schreibt den Plan vorbefüllt, mit einem Entwurf des Flows und jedem offenen Punkt und jeder Ausnahme als Annahme. Ein Blatt mit Lücken hält es an und nennt sie. Der Selbsttest prüft das Blatt, die Ableitung und den vorbefüllten Plan in beiden Sprachen.

## 0.83.0 (2026-10-14)

Kontrakt: bis 14

- **Eine Zahlung lässt sich als eingegangen vermerken.** `node .ara/tools/invoice.mjs --paid <nummer> --on <datum>` setzt eine gedruckte Rechnung im Nummernkreis auf `bezahlt`. Es geht nur an einer Nummer, die als `gestellt` steht, und das Kit sieht in kein Bankkonto. Bisher kannte der Kreis keinen Stand für Geld.
- **Der Kaufweg steht als Nachweis da.** `.ara/knowledge/purchase-path.de.md` führt jeden Schritt von der Kundenakte bis zur Zahlung mit seinem Befehl auf, dazu was der Probekunde PROBE-KW14 gezeigt hat und was offen bleibt. Der Selbsttest spielt den Weg ohne Netz nach: Akte, Kalkulation, Angebot und Rechnung als PDF, Zahlung und eine Lizenz, deren Signatur ein Attrappen-Gerät selbst prüft.

## 0.82.0 (2026-10-14)

Kontrakt: bis 14

- **Der Hauptknopf der App-Vorlage zeigt auch im dunklen Thema den Verlauf des Geräts.** Die Kopie der Bibliothek in der Vorlage steht jetzt auf Fassung 5.6.1 (vorher 5.5.1), in der der Hauptknopf `--gradient-primary` selbst trägt, und `stil.css` färbt ihn nicht mehr um. Eine neue App zeigt denselben Hauptknopf wie die Startseite des Geräts, hell und dunkel. Der Selbsttest prüft, dass `stil.css` den Knopf in Ruhe lässt.

## 0.81.0 (2026-10-07)

Kontrakt: bis 14

- **Die App-Vorlage trägt die gemeinsame Seitenleiste.** Die Kopie der Bibliothek in der Vorlage steht jetzt auf Fassung 5.5.1 (vorher 5.4.0), und `rahmen/seitenleiste.tsx` gibt den App-Namen als `titel` weiter statt als `marke`, damit eine neue App dieselbe Leiste zeigt wie das Gerät selbst: Titel oben, Gruppen, Zeilen zu 32 px. Apps mit eigenem Bau (etwa `belege` und `abschluss`) zeigen sie, sobald sie auf dieser Vorlage neu gebaut sind. Der Selbsttest hat einen Fall für `titel` und für die Fassung der Kopie.

## 0.80.0 (2026-10-07)

Kontrakt: bis 14

- **Jede App hat ein Symbol.** `app.mjs --new` schreibt `symbol` in `app.json`: das aus `--symbol`, sonst eines aus den Worten der App, und sagt welches. Es zählen nur Namen aus dem Lucide-Bildersatz (`file-text`, `receipt`); ein Kürzel wie `BE` wird nicht mehr angenommen, weil die Seitenleiste dann Buchstaben statt eines Bildes zeigt. `--check` und `--deploy` halten eine App an, deren `symbol` fehlt oder nicht im Satz steht, und schlagen einen Namen vor. Die Liste der Namen steht in `.ara/tools/lib/symbole.mjs`. `app.md` nennt die Frage.

## 0.79.0 (2026-10-07)

Kontrakt: bis 14

- **`app.mjs --logs` zeigt die letzten Zeilen des Containers einer App, ohne SSH.** Bei einer leeren Seite oder einem 502 im Teststand sagt nur das Protokoll des Containers, was los ist. `--device <gerät> --app <id> --logs [--live] [--zeilen <n>]` liest den Weg und die Namen seiner Angaben aus dem Kontrakt des Geräts (`endpunkte`), ruft ihn mit dem Kit-Schlüssel und gibt die Zeilen ohne Steuerzeichen aus, dazu ob der Container läuft, seine Neustarts und seinen letzten Rückgabewert. `--live` heißt hier der Livestand und schaltet nichts. Das Gerät schwärzt jeden Wert aus der Umgebung, das Werkzeug gibt aus, was das Gerät schickt. Ein Kontrakt ohne den Weg wird so gesagt. Nach einem gescheiterten `--deploy` oder `--live` nennt das Werkzeug `--logs` als nächsten Schritt; `deploy.md` und `diagnostics.md` nennen es als ersten Schritt bei einer App, die nicht antwortet.

## 0.78.0 (2026-10-07)

Kontrakt: bis 14

- **`app.mjs --add-pattern` hängt ein Muster in eine App ein.** Bis hier war das Handarbeit nach den Köpfen der Dateien, rund 150 Zeilen in `server.mjs`, der größte Zeitfresser im Fremdtest vom 06.10.2026. Das Werkzeug kopiert Dateien und Migrationen (jedes Muster behält seinen Zehner; eine belegte Nummer rückt auf den nächsten freien Zehner, ein alter Name bleibt), setzt die Zeilen in `server.mjs`, die Seiten, die Seitenleiste und die Einzelheiten eines Vorgangs, nennt eine fehlende Voraussetzung mit dem ganzen Aufruf, und ein zweiter Lauf ändert nichts. Was es tut, steht in einer `wiring.json` neben jedem Muster; ein von Hand geänderter Anker wird ein benannter Schritt von Hand.
- **Muster 8 ohne Muster 6.** Ab Kontrakt 14 liest das Gerät den Beleg im Flow; die Migration `040` fasst nur noch die Dokumente an, die Auslesung mit Mandant kommt als `041` nur zusammen mit Muster 6. Das Blatt sagt, welcher der zwei Wege wann. **Ein Flow zeigt PDF und Foto**: das Original ist `vorgaenge/<nr>/beleg.<endung>`, und das Flow-Argument `endung` kommt vom Beleg. Ein Beleg ist PDF, PNG oder JPEG, ein anderes Format bekommt 415. Eine Belegliste zeigt Mandant (umbrochen, nie gekürzt) und Betrag.
- **Muster 10, der Verlauf eines Vorgangs.** Wer was wann, nur angehängt: angelegt, eingereicht, genehmigt oder abgelehnt, abgeschlossen mit dem, was ein Mensch geändert hat. Kern und Abschluss der Vorlage melden jedes Ereignis an `melden` in `server.mjs`; der Verlauf hört zu. Mit Muster 7 folgt er der Sicht des Mandanten.
- **`fremde-akte.mjs` prüft auch Dokumente, Originale und Verlauf**, und sagt, welche Wege nicht eingehängt sind, statt ein 404 als bestanden zu zählen.
- **`--check` und `--deploy` berichten kurz**: Ergebnis, Befunde, nächster Schritt, höchstens 30 Zeilen, das Ergebnis zuerst und zuletzt. Den ganzen Bericht mit den Regeln des Kontrakts gibt `--verbose`.
- **`device.mjs` legt eine Akte ohne SSH-Namen an.** Ohne `--user` geht es über HTTPS: Adresse und Zertifikat gemessen, mit einem Kit-Schlüssel der Kontrakt gelesen, `ssh: none`; der Kit-Schlüssel geht danach von selbst über HTTPS.
- **Die Prüfung der Anrede lässt Prompts an das Modell in Ruhe**: im Flow nur die Zeilen, die ein Mensch liest, im Backend keine Zeichenkette hinter `prompt`, `system` oder `auftrag`.
- **Muster 7 liefert das Blatt der Vorlage, `original.png`, in seiner Sicht**; bis hier antwortete der Weg 404, und ein Flow mit Mandanten hielt mit „Original fehlt“.
- **Am Orin geprüft am 07.10.2026** mit Probekonten: eine Akte nur über HTTPS, der Kit-Schlüssel, die Beleg-App aus Vorlage und `--add-pattern documents,clients,receipts,history`, `--check` in 8 Zeilen (190 mit `--verbose`); ein PDF in 36 s und ein Foto in 10 s gelesen, beide richtig, der Betrag korrigiert und im Verlauf, die eigene Freigabe des Einreichers 403, HEIC 415, der Test „fremde Akte“ 18 von 18; danach entfernt.

## 0.77.0 (2026-10-06)

Kontrakt: bis 14

- **Eine neue App bekommt eine README, die die App beschreibt.** `--new` schreibt Name, Zweck, wer was darf und wie man sie ausprobiert; die lange Beschreibung der Vorlage liegt jetzt daneben in `aufbau.md`. Wird ein Plan aktiv (`--plan-aktiv`), steht sein Abschnitt „Wozu“ als Zweck in der README, wenn er ausgefüllt ist.
- **Der Test „eine fremde Akte gibt 404“ erklärt zuerst den Weg ohne Browser:** `device.mjs --admin-login --token` (oder `adminSession`) mit den Passwörtern aus der Ablage des Kits, der Ausweis als `authorization: Bearer` in einer geschützten Datei; Cookies aus dem Browser sind der Rückfall. Muster 7 sagt dasselbe.
- **`secrets.mjs --set` hält ein Passwort aus der .env heraus**, wenn niemand es ausdrücklich will: ist die Ablage die .env, wird ein Name, der wie ein Passwort heißt oder mit `--password-ref` genannt ist, mit dem Rat zum Schlüsselbund abgewiesen und nimmt `--confirm-env` erst, nachdem der Mensch ja gesagt hat.
- **`app.md` sagt, was gilt, wenn der Mensch keine Fragen will:** die drei Runden weichen, jeder offene Punkt wird Annahme im Plan, ein Preis, ein Produktwert und eine Rechtstatsache bleiben offen.

## 0.76.0 (2026-10-06)

Contract: up to 14

- **Das Kit versteht Kontrakt 14.** Das Modell des Geräts liest jetzt das Original eines erkennenden Schritts (PNG, JPEG, die ersten Seiten eines PDF; die Grenze steht im Kontrakt), ein Flow mit `ergebnis_bestaetigen` hat genau eine Prüfung, die Freigabe der Erkennung, immer mit den Feldern, und ein Lauf trägt einen kurzen `titel`. Ohne das hielt ein Kit nach dem nächsten Update des Geräts an.
- **`--new --felder` schreibt keinen Schritt `entscheiden`, wenn die Erkennung die Prüfung ist** (Art `ergebnis_bestaetigen`): der Flow hatte zwei Freigaben, jetzt eine. Eine weitere Stufe behält ihren Schritt, `autonom` allein ebenfalls. Der Text des Flows spricht nicht mehr von einem Schritt der Entscheidung, den es nicht gibt.
- **Das Gerüst gibt beim Start einen Titel mit.** `flowStarten` schickt `titel` (einen Verweis, „Vorgang 7 von anna“, nie Titel oder Text des Vorgangs, auf 120 Zeichen gekürzt), wenn der Kontrakt des Geräts ihn beim Start nennt; `arasul.json` trägt `freigaben.titel`.
- **`app.md` und Muster 8 erklären das Original:** PNG, JPEG oder PDF, die Grenze aus dem Kontrakt, was ein fehlendes Original tut (der Lauf hält mit einem genannten Grund an), dass die Angaben des Vorgangs nicht mehr in den `auftrag` gehören, und der Titel des Laufs.
- **Das Original, das das Gerüst vorgibt, ist ein PNG, und `--check` nennt ein `.svg`.** Das Blatt, das das Backend aus dem Text eines Vorgangs zeichnet (`kern/blatt.mjs`, Weg `original.png`), ist jetzt ein PNG aus einer eingebauten Punktschrift ohne Abhängigkeit, denn das Bildmodell liest PNG, JPEG und PDF, kein SVG; `ORIGINAL_STANDARD` zeigt darauf. Ein Pfad des Originals auf `.svg` weist `--new --original` ab und `--check` nennt er.

## 0.75.0 (2026-10-06)

Contract: up to 13

- **Der Kit-Schlüssel ohne SSH.** Ein Fremder, der das Kit am 06.10.2026 testete, hatte ein Konto als Administrator, aber kein SSH, und `--deploy-key` ging nur über SSH; er legte den Schlüssel von Hand über einen Weg der API-Referenz an, zweimal daneben. `--deploy-key`, `--keys` und `--revoke-key` gehen jetzt über HTTPS mit der Sitzung eines Administrators, wenn die Akte sagt, dass SSH nicht antwortet, wenn `--password-ref` dabeisteht, oder mit `--via https`. Der Klartext geht aus der Antwort des Geräts direkt in die Ablage, die Akte bekommt `api_key_ref`, `tls`, `arasul` und `contract`, ein hinterlegter Schlüssel, der noch gilt, bleibt, und einer, der sich nicht ablegen lässt, wird sofort widerrufen. `device.md` beschreibt diesen Weg zuerst.
- **Kein Werkzeug zeigt eine Sitzung.** `--admin-login` druckt den Ausweis nicht mehr, `--json` trägt ihn nicht mehr, und `--token` reicht ihn nur an die Werkzeuge des Kits, über einen eigenen Kanal (Deskriptor 3), nie auf einen Bildschirm. Ein Handgriff geht als `--admin-call "<VERB> <weg>"`, dessen Antwort mit jedem Wert maskiert kommt, der ein Geheimnis tragen kann. Die Hilfe zeigt `--admin-login`, `--admin-call`, `--deploy-key`, `--password-ref` und `--login-user` beieinander. `browser.md` sagt: in der Seite anmelden, nie ein Cookie über einen Aufruf des Browsers setzen.
- **Muster lassen sich ohne kollidierende Migrationen zusammensetzen.** Die Vorlage hält 001 bis 009, jedes Muster einen eigenen Zehner (Dokumente 010, Auslesen 020, Mandanten 030 und 031, Belege 040), eigene der App beginnen bei 100. Bis 0.74.0 trugen Vorlage und Dokumente beide eine 002. Der Selbsttest prüft jede Nummer und die Reihenfolge der Voraussetzungen. Eine App, die schon die alten Namen trägt, behält sie.
- **Muster 7: die Verwaltung darf alle Mandanten sehen, und zuweisen geht vor dem ersten Öffnen.** Ein Schalter in den Zeilen des Blatts, `alleSehen`, lässt die Verwaltung jeden Mandanten sehen, ohne zugeordnet zu sein; die Ablagen der Muster 7 und 8 nehmen eine Sicht (`{ benutzer, alle }`). Ein Name, den die App nie gesehen hat, wird beim Zuordnen vorgemerkt; die Verwaltungsseite zeigt ihn als „noch nie geöffnet", bis die Person kommt. Gibt es genau einen Mandanten, ist er im Formular gewählt.
- **Der Test „fremde Akte" nennt seine drei Sitzungen.** Er braucht eine Verwaltung und zwei Mitarbeiter ohne deren Rolle; Kopf und Blatt sagten zwei. Die Sitzungen kommen jetzt aus einer Datei (`--sitzungen`), nicht aus dem Aufruf, und der Test zeigt keine davon, auch nicht, wenn er abbricht.
- **Das Konto kommt aus einer Liste mit Namen.** Die Vorlage hat `kern/feldlisten.mjs` und einen Weg im Backend, der seine Listen der Seite gibt; Muster 9 füllt `konto` aus seinem Kontenrahmen. Die Seite „Freigaben" zeigt den Namen des Vorschlags am Feld, nimmt kein Konto außerhalb der Liste und fragt einmal nach, wenn jemand es ändert („4930 Bürobedarf statt 4910 Porto?").
- **`update.mjs` hält über lokaler Arbeit an.** Liegt das Kit in git und ist eine Datei, die das Update ersetzen würde, geändert und nicht festgehalten, nennt es diese Dateien und ändert nichts; `--overwrite-local` spielt trotzdem ein.
- **Eine Nachstellung im Selbsttest.** „Ein Fremder baut den Belegeingang" setzt Vorlage und Muster 2, 6, 7, 8 und 9 nur nach den Blättern zusammen und prüft Migrationen, die Verwaltung, die alle sieht, Zuweisen vor dem ersten Öffnen, die Freigabe für die Sachbearbeiterin, die Liste der Konten und den Test „fremde Akte" mit drei Sitzungen.
- **`app.md` sagt, was bei Kontrakt 13 für eine Erkennung gilt:** mit `--felder` hat der Flow zwei Freigaben, und das Modell liest, was `lesen` ihm als `auftrag` gibt, nicht das Original links. Das Interview fragt, ob die Verwaltung alle Mandanten sieht.

## 0.74.0 (2026-10-06)

Contract: up to 13

- **„Bau eine App" führt in `/app`.** Ein Befehl lädt sich nie von selbst, ein Skill schon, und auf „bau eine App für Belege mit Freigabe" passte nur der Skill `extensions`, der am Interview, an den Mustern und am Gerüst vorbeiführte. Der neue Skill `build-app` nimmt so einen Wunsch auf und schickt ihn in die Quelle des Befehls in der Sprache des Profils; `extensions` schickt eine App ebenfalls dorthin. Der Selbsttest geht die Kette vom Satz bis `app.md` nach.
- **Freigaben, wie das Gerät sie seit dem 4. Oktober hält.** Wer eingereicht hat, entscheidet nie, ohne Regel der App; der Schalter `VIER_AUGEN` im Gerüst ist weg, `regel` nennt nur noch die Entscheider. Der Administrator setzt je App und Stufe eine Standardperson, und entscheiden kann nur, bei dem eine Anfrage liegt. Die Seite „Freigaben" des Gerüsts zeigt darunter, was bei anderen liegt, und übernimmt es. `app.md` fragt nach der Standardperson je Stufe.
- **Zeitplan und Ereignis wirken am Gerät.** Das Kit sagt nicht mehr, dass sie vielleicht noch nicht wirken, und rät nicht mehr zu einem Zeitplan auf einem zweiten Rechner: ein Zeitplan startet den Flow im Livestand, ein Ereignis meldet die App.
- **Live schalten erklärt den Rückfall.** Kommt die neue Fassung nicht hoch, stellt das Gerät Fassung und Daten von vorher wieder her (`LIVE_ZURUECKGESCHALTET`); `--live` sagt das jetzt und nennt den nächsten Schritt, `deploy.de.md` sagt, warum eine gescheiterte Strukturänderung den Prozess beenden muss. Eine Ablehnung des Geräts zeigt seinen Hilfesatz und das **Ende** der Bau- oder Containerausgabe, wo der Grund steht, statt ihres Anfangs. `deploy.de.md` sagt, wie man den Container der App am Gerät liest.
- **Last.** `--contract` gibt den Abschnitt `last` aus (Wartezeiten, volle Warteschlange), die Vereinbarung nimmt daraus die Zahl gleichzeitiger Anfragen, und das Backend des Gerüsts wartet bei voller Warteschlange (503) und versucht es noch zweimal, bevor ein Mensch „ausgelastet" liest.
- **`AGENTS.md` kürzer und zweigbewusst.** Von 250 auf rund 175 Zeilen: die Werkzeugtabelle nennt die für den App-Bau, was nur ein Partner braucht, steht in einem Abschnitt „Partner only", den ein Unternehmen überspringt. Jeder Pfad `x.md` unter `.ara/` heißt bei `language: de` `x.de.md`; die Skills nennen das deutsche Blatt mit. Der Hinweis, unter Codex dem Ordner zu vertrauen, steht darin. Die Persona beschreibt jemanden, der Apps baut, nicht nur einen Installateur.
- **Kleineres.** `/app` verweist für die Sicherheitsstufen nicht mehr auf `.claude/CLAUDE.md`, `platform-services.de.md` nennt den Abholweg eines Auslesens und sagt, dass nur der Kontrakt alle Wege nennt, `security.de.md` erklärt, warum Claude Code startet, ohne zu fragen. Der Selbsttest vergleicht die Code-Bezeichner jedes Sprachpaares, eine Korrektur in nur einer Sprache wird rot.

## 0.73.1 (2026-10-05)

Contract: up to 13

- **`--check` hält einen Flow-Dateinamen an, den das Gerät abweist.** Das Gerät nimmt den Dateinamen als Namen des Flows und weist einen wie `beleg_pruefen.md` mit 400 ab, was `--check` vorher nicht sagte. Jetzt nennt es die Datei, sagt, wie sie richtig heißt (`beleg-pruefen.md`, auch Umlaute und Leerzeichen sind umgesetzt) und dass ein `name:` im Kopf mitgeht. Die Form kommt aus dem Kontrakt des Geräts, `flow_frontmatter.schema.properties.name.pattern`, nicht aus dem Kit. Ein Gerät, das keine nennt, bekommt keinen Befund. `--new` schreibt nur `freigabe.md`, der Selbsttest hält dessen Namen gegen dieselbe Form. An einem echten Gerät mit einer Wegwerf-App erprobt: `--check` hielt `beleg_pruefen.md` an, und ohne die Prüfung wies das Gerät das Paket mit 400 ab.

## 0.73.0 (2026-10-05)

Contract: up to 13

- **Ein gültiger Flow mit `routen` wird nicht mehr angehalten.** `--check` las `routen` nur als Zeilen und `werkzeuge` nur in Klammern. Ein Flow mit `routen: [{ methode: GET, pfad: <pfad> }]`, mit Einträgen `- { … }` unter `routen` oder mit dem Werkzeug als Zeile unter `werkzeuge` wurde angehalten, obwohl das Gerät ihn annimmt. Jetzt gelten beide Schreibweisen, wie bei `abschluss`. An einem echten Gerät mit einer Wegwerf-App erprobt: beide Schreibweisen eingespielt und registriert.
- **Ein Pfad unter `routen` mit loser Klammer wird angehalten.** `/a/{}`, `/a/{` oder `/a/x}{y` gingen durch, jetzt steht nur ein ganzes `{name}` für ein Wegstück. Die Prüfung des Pfades ist eine Funktion für `abschluss` und `routen`.
- **Name des Geheimnisses und Form der Kennung kommen aus dem Kontrakt.** Die Vorlage las `ARASUL_ABSCHLUSS_TOKEN` und `arasul-lauf-` aus ihrem eigenen Quelltext. Beim Einspielen schreibt das Kit jetzt den Namen aus dem Kontrakt (`umgebung.abschluss_token`) und die Form des `Idempotency-Key` aus seiner Regel in `backend/arasul.json` (`abschluss.kennung`), und die Abschluss-Route liest beides dort. Ohne sie nimmt sie nichts an (503), wie ohne Geheimnis.
- **Die Bibliothek des Designsystems wird an der Adresse gemessen, die der Kontrakt nennt.** `--check` suchte eine feste Adresse in der gebauten Oberfläche; jetzt nimmt es `marken.adresse` aus dem Kontrakt des Geräts. Der Hinweis auf eine gealterte Kopie nennt eine Beispielzahl nur vom Gerät oder aus der Kopie, und keine Fassung des Kits.
- **Der Hinweis auf `zeigt_freigaben` erkennt auch ein gebautes Paket**, das das Muster `Freigabe` nur einbindet.
- **Die README der Vorlage und `/app` sagen, wo eine Freigabe entschieden wird**: auf der Seite „Freigaben“ der App oder in Arasul. Sie widersprachen sich. Die README zählt die Teile der Bibliothek nicht mehr, sagt, wie die Vorlage gebaut ist, und der Befehl `/app` verweist auf sie.
- **`/app` lädt weniger.** Die Beschreibung der Vorlage und der Abschluss stehen in ihrer README, das Bauen in `.ara/knowledge/deploy.de.md`, die Regeln des Fragens einmal in `AGENTS.md`. Der Ladesatz von `/app` für eine Fach-App ist auf Englisch und Deutsch rund 600 Tokens kleiner, unter derselben Grenze.
- **Der Selbsttest wartet auf die Prüfungen der Kontrakte 7 bis 13.** Sie liefen asynchron, ohne dass auf sie gewartet wurde, und standen deshalb immer als bestanden da. Jetzt macht eine scheiternde davon den Selbsttest rot.
- **Innen aufgeräumt.** Eine Tabelle, welcher Kontrakt welches Feld bringt, eine Prüfung eines Ordners aus dem Manifest, ein Gang durch einen Ordner, eine Erkennung der Hauptzahl.

## 0.72.0 (2026-10-04)

Contract: up to 13

- **Das Kit versteht Kontrakt 13.** Ein Gerät mit Kontrakt 13 hält es nicht mehr an. Was er dazugibt, steht im Kontrakt des Geräts und wird nicht aus dem Gedächtnis gesagt: eine App meldet dem Gerät ein Ereignis (`POST /api/v1/external/ereignisse/<name>` mit dem Schlüssel der App), und das Gerät startet jeden Flow dieser App, der unter `ausloeser` auf den Namen hört. Und ein Flow kann Routen einer App rufen: er nennt sie im Kopf unter `routen` (Methode, Pfad, freiwillig `app` und `zweck`, höchstens 20) und ruft sie mit dem Werkzeug `route_aufrufen`.
- **`--check` hält `routen`.** Es hält `routen` ohne das Werkzeug und das Werkzeug ohne `routen` an, dazu eine Methode oder einen Pfad, der nicht gilt, einen Eintrag, der zweimal steht, mehr als 20 Einträge, eine Route der eigenen App ohne `backend`, und beides an einem Gerät vor Kontrakt 13, weil das Gerät den Flow abweist. Wer gerufen werden darf und was das Gerät beim Aufruf prüft, sagt sein Kontrakt, nicht das Kit.
- **In der Vorlagen-README erklärt.** Der Weg zum Ereignis steht aus dem Kontrakt des Geräts in `backend/arasul.json` (`wege.ereignis_melden`). Wie eine App ein Ereignis meldet und wie ein Flow eine Route ruft, steht in `.ara/templates/app/README.md`, damit die Wissensdatei von `/app` in ihrer Grenze bleibt.
- **An einem echten Gerät mit einer Wegwerf-App erprobt.** Die App meldet ein Ereignis mit ihrem Schlüssel, das Ereignis startet einen Flow ohne Modell (der Lauf trägt den Auslöser `ereignis` und den Namen), und das Entfernen der App beendet den wartenden Lauf als abgebrochen.

## 0.71.0 (2026-10-04)

Contract: up to 12

- **Das Kit versteht Kontrakt 12.** Ein Gerät mit Kontrakt 12 hält es nicht mehr an. Was er dazugibt, steht im Kontrakt des Geräts und wird nicht aus dem Gedächtnis gesagt: eine App kann im Manifest sagen, dass sie ihre Freigaben selbst zeigt (`zeigt_freigaben`, freiwillig, ein Wahrheitswert). Das Manifest ist beim Gerät streng, das Feld gilt also erst ab Kontrakt 12. Mit dem Feld öffnet ein Klick in „Für Sie“ die App mit `?freigabe=<nummer>` in der Adresse; ohne es, oder mit `false`, öffnet das Gerät die Freigabe selbst in Arasul.
- **Eine neue App schreibt das Feld und öffnet die Freigabe.** `--new` schreibt `zeigt_freigaben: true` nur, wenn die Vorlage eine Seite für Freigaben hat, und sie hat eine. Die App öffnet bei `?freigabe=<nummer>`, führt zur Seite und zeigt genau diese Freigabe, auch nach dem Neuladen. Eine Nummer, die es nicht (mehr) gibt, zeigt die Liste mit einem kurzen Hinweis.
- **`--check` hält das Feld.** Eine App mit eigener Freigabe-Seite ohne das Feld bekommt einen Hinweis, keinen Halt: ohne das Feld öffnet das Gerät die Freigabe in Arasul und nicht in der App. Das Feld an einem Gerät vor Kontrakt 12 hält an, weil das Gerät das Paket abweist.
- **An einem echten Gerät mit einer Wegwerf-App erprobt.** Eine Freigabe entsteht ohne Modell, ein Mensch klickt sie in „Für Sie“ an und landet in der App bei genau diesem Vorgang.

## 0.70.0 (2026-10-04)

Contract: up to 11

- **Das Kit versteht Kontrakt 11.** Ein Gerät mit Kontrakt 11 hält es nicht mehr an. Was er dazugibt, steht im Kontrakt des Geräts und wird nicht aus dem Gedächtnis gesagt: ein Flow kann sein Ergebnis an eine Route der eigenen App übergeben (`abschluss: { route }`). Nach der letzten Stufe ruft das Gerät sie mit dem Ergebnis, den Feldern, wie sie mit den Korrekturen eines Menschen gelten, und der Nummer des Laufs, mit den Köpfen `Authorization: Bearer <ARASUL_ABSCHLUSS_TOKEN>` und `Idempotency-Key`; erst eine 2xx-Antwort macht den Lauf fertig.
- **Eine neue App schreibt den Abschluss und bringt die Route mit.** Bei einem Flow, der ein Ergebnis liefert (`--felder`, oder die Art `ergebnis_bestaetigen`), schreibt `--new` `abschluss: { route: "/abschluss/freigabe" }` in den Flow. Das Backend der Vorlage hat die Route: sie prüft das Geheimnis (falsch oder ohne: 401, nichts wird angelegt; kennt die App selbst keines: 503), verlangt, dass der `Idempotency-Key` die Nummer des Laufs ist, behält ein Ergebnis je Nummer genau einmal in der neuen Tabelle `abschluesse` (ein zweiter Aufruf mit demselben Schlüssel antwortet 2xx und legt nichts doppelt an, auch wenn sich zwei Aufrufe kreuzen) und antwortet erst nach dem Speichern mit 2xx (scheitert die Ablage: 500, der Lauf bleibt auf „nicht übergeben“). Ein Flow ohne Ergebnis wird geschrieben wie vorher.
- **`--check` hält den Abschluss.** Es hält eine Route an einer App ohne `backend` an, eine Route, die keine Datei des Backends nennt (das Gerät bekäme 404), eine Route, die der Kontrakt verbietet (Schrägstrich am Anfang, nur Buchstaben, Ziffern und `. _ ~ - /`, kein `//`, kein `..`) und ein Gerät vor Kontrakt 11, das den Flow abweist. Die Umlautwarnung lässt die neuen Schlüssel im Kopf in Ruhe.
- **`/app` erklärt es nur, wenn es nötig ist.** Es fragt dazu nichts und sagt in einem Satz, wo das Ergebnis landet, nur wenn der Mensch fragt oder ein Lauf auf „nicht übergeben“ steht.
- **An einem echten Gerät mit einer Wegwerf-App erprobt.** Ein Lauf wird über die Route fertig, zwei weitere Aufrufe über die Schnittstelle lassen das Ergebnis nur einmal in der Tabelle, ohne Modell.

## 0.69.0 (2026-10-04)

Contract: up to 10

- **Das Kit versteht Kontrakt 10.** Ein Gerät mit Kontrakt 10 hält es nicht mehr an. Was er dazugibt, steht im Kontrakt des Geräts und wird nicht aus dem Gedächtnis gesagt: eine Rolle eines Flows kann erklären, welche ihrer erkannten Felder ein Mensch ändern darf (`ergebnis.aenderbar`), ein Schritt, der liest, nennt das Original, das er zeigt (`original`), und eine Rolle kann die Felder, bei denen sie unsicher ist, unter `unsicher` aufzählen.
- **Eine neue App kann eine Freigabe mit dem Baustein des Geräts zeigen.** `--new` nimmt `--felder "Betrag,Datum"` (was das Gerät aus einem Dokument liest, höchstens zehn), `--aenderbar "Datum"` (welche davon ein Mensch in der Freigabe ändern darf, oder `keine`) und `--original <pfad>` (das Dokument, das links steht). Es schreibt eine Rolle `leser` mit der Deklaration und einen Schritt `lesen`, der das Original nennt, in den Flow `freigabe`. Bei zwei oder mehr Stufen gehört die erste der Erkennung, denn das Gerät legt dort selbst eine Anfrage an, wenn es unsicher ist, mit den Feldern; die übrigen Stufen folgen als Schritte. `/app` fragt in einfachen Worten, welche Angaben gelesen werden und welche ein Mensch verbessern darf, und bietet nicht aus Gewohnheit alle an.
- **Die Vorlage zeigt die Freigabe mit dem Muster `Freigabe`, nicht mit einer Kopie.** Eine neue Seite `Freigaben` (`seiten/freigaben.tsx`, `freigaben.ts`) zeigt, was auf die angemeldete Person wartet: links das Original, zoombar, rechts die erkannten Felder, was unsicher ist oben mit „prüfen" und ohne Prozentzahl, ein Satz dazu, was bisher geschah, frühere Stufen zum Aufklappen, und nach der Entscheidung wieder die Liste. Bestätigt und abgelehnt wird über die Wege, die auch die Verwaltung des Geräts benutzt; das Gerät liefert nur, was die Person entscheiden darf. Das Backend zeichnet aus dem Text eines eingereichten Vorgangs ein Blatt (`kern/blatt.mjs`, Weg `original.svg`), damit eine neue App sofort ein Original zeigt; eine App mit echten Dokumenten liefert deren. Die Kopie der Bibliothek in der Vorlage steht jetzt auf Fassung 5.4.0, die das Muster trägt.
- **`--check` hält die Deklaration.** Es nennt ein änderbares Feld, das die Rolle nicht liest, ein Original an einem Schritt, der nichts liest, eine Rolle, die ein Schritt nennt und der Kopf nicht führt, einen Pfad des Originals, den der Kontrakt verbietet (Schrägstrich am Anfang, `..`, Schema, `%`, `?`, `#`) oder der keine Endung hat, die die Anzeige lesen kann (sie erkennt Bild und PDF am Ende des Pfades: `.png`, `.jpg`, `.svg`, `.pdf`), und ein Gerät vor Kontrakt 10, das den ganzen Flow abweist. Die Umlautwarnung lässt die neuen Schlüssel im Kopf in Ruhe.
- **An einem echten Gerät mit einer Wegwerf-App erprobt.** Eine Freigabe mit einem unsicheren Feld, ein festes Modell, damit nichts vom Zufall abhängt, eine Korrektur des Feldes und die Bestätigung, der Satz zur früheren Stufe mit der aufgeklappten Änderung, Original und Felder nebeneinander, Zoom, helles und dunkles Thema.

## 0.68.1 (2026-10-03)

Contract: up to 9

- **Das Kit erkennt den Änderungstext an einem echten Gerät.** Seit 0.66.2 suchte es im Kontrakt nach `"aenderungstext"` in Anführungszeichen, das Gerät nennt das Feld aber nur in einem Satz mit Backticks, am Deploy-Endpunkt. Deshalb ging kein Text mit. Die Prüfung liest jetzt den Schlüssel unter `paket.felder` oder den Satz des Deploy-Endpunkts (der POST, der das Paket annimmt), Wort für Wort. Ein Satz an einem anderen Endpunkt zählt nicht. Der Selbsttest hat einen Kontrakt, der das Feld nur in Backticks nennt.
- **Das Suchfeld der Vorlage zeigt den Anfang seines Platzhalters wieder.** Die eigenen Werkzeugklassen der App stehen im Stylesheet nach denen des Geräts, und ihr `px-3` stach das `pl-8`, das Platz für die Lupe lässt. Eine Regel in `stil.css` ohne Ebene hält den Platz jetzt frei, in jedem Stand des Geräts.
- **Der Hauptknopf der Vorlage hat im dunklen Thema vollen Kontrast.** Das Blau der Marke ist dort ein mattes, helles Blau und wirkte abgeschaltet. Der Knopf trägt jetzt die Textfarbe als Fläche und die Fläche der Seite als Schrift, beides Marken des Geräts. Im hellen Thema bleibt das Blau.

## 0.68.0 (2026-10-03)

Contract: up to 9

- **Eine neue App lädt die Bibliothek des Designsystems vom Gerät.** `--new` schreibt nur die Hauptzahl in `marken` (`"5"`). Die Vorlage baut mit `npm run build` so, dass Bausteine, React und Stylesheet von der festen Adresse kommen, unter der das Gerät sie ausliefert (`/marken/<Hauptzahl>/`, im Kontrakt im Abschnitt `marken` genannt): das Bündel schrumpft auf den eigenen Code der App und trägt keine Kopie, und ein Update des Geräts bringt die neue Fassung ohne Neubau. Ohne Gerät fällt die Vorlage auf die Kopie unter `frontend/src/marken/` zurück: `npm run dev` und `npm run build:kopie`, und eine App, deren Manifest drei Zahlen nennt, baut ebenso. Die Kopie wird nie ausgerollt, ins Paket geht nur das Ergebnis des Baus. `stil.css` trägt jetzt nur die eigenen Regeln der App, `kopie.css` und `geraet.css` sind die zwei Wege zur Bibliothek.
- **`--check` und `--deploy` halten das neue Feld gegen das Gerät.** Eine Hauptzahl, die das Gerät nicht ausliefert (kein Abschnitt `marken` im Kontrakt oder eine andere Hauptzahl in seinem Verzeichnis), und eine gebaute Oberfläche, die nicht von der Adresse des Geräts lädt, halten an. Eine App mit Kopie bleibt gültig, und eine gealterte Kopie ist nur ein Hinweis. Der Abschnitt `marken` des Kontrakts steht wörtlich im Bericht. `marken.mjs --sync` behält die Form, die die App hat.
- **Die Seitenleiste der Vorlage** zeigt je Ansicht ein eigenes Symbol, damit die zugeklappte Leiste etwas sagt.

## 0.67.0 (2026-10-03)

Contract: up to 9

- **Das Kit versteht Kontrakt 9 und das Feld `marken` in beiden Formen.** Ein Gerät mit Kontrakt 9 hält es nicht mehr an. `marken` mit nur der Hauptzahl (`"5"`) heißt, die App lädt die Bibliothek des Designsystems zur Laufzeit vom Gerät; drei Zahlen (`"5.2.1"`) heißen Kopie. Bei der Hauptzahl hält `--check` keine Kopie in der App an einer Fassung fest, bei drei Zahlen wie bisher. Welche Hauptzahl ein Gerät ausliefert, sagt sein Kontrakt, nicht das Kit.

## 0.66.2 (2026-10-03)

Kontrakt: bis 8

- **Das Kit fragt den Kontrakt, nicht eine Versionsnummer, ob das Gerät einen Änderungstext nimmt.** `--deploy` verlangt und schickt `--aenderungstext`, wenn der Kontrakt des Geräts das Feld nennt, nicht mehr ab Kontrakt 8. Das Wissen sagt dasselbe.
- **Aufräumen nach einer Prüfung.** Keine Produktzahlen im Lizenzabschnitt von `device.md` und `sales.md` (die Grenzen nennt das Gerät), keine internen Bezüge (Phasen, Funde, Daten einzelner Fälle) in Wissen, Kommentaren und `AGENTS.md`, echte Umlaute und `t(en, de)` in den sichtbaren Texten, die noch Ersatzschreibungen trugen (Hinweis der Vereinbarung einer eingespielten App, Meldungen der ZUGFeRD-Prüfung, Stände der Rechnung, das Gerüst der Kunden-App). Das Wissensblatt zur Leistungsbeschreibung hat jetzt einen englischen Dateinamen, `service-description.md`. `AGENTS.md` passt wieder zu den Wissensdateien (die Interviewliste von `app.md`, die drei Stellen, der Riegel in der Werkzeugtabelle). Toter Code und ungenutzte Importe sind weg. `readState`, `writeState`, `mirrorDir` und `adminSession` stehen einmal in `lib/kit.mjs`; `upgrade.mjs` reicht jetzt alle fünf Anmelde-Schalter an die Administrator-Anmeldung durch, wie `app.mjs`. Der Kopf von `lib/patterns.mjs` sagt, dass nur das Buchungsstapel-Muster an Wörtern erkannt wird.

## 0.66.1 (2026-10-03)

Contract: up to 8

- **Die Umlautwarnung lässt gebaute Dateien in Ruhe.** `app.mjs --check` und `--deploy` melden `*.min.js` und gebaute Bündel (eine Zeile über 1000 Zeichen) im Frontend nicht mehr als Ersatzschreibung. Echte Ersatzwörter in Prosa werden weiter gemeldet.
- **Der Selbsttest hängt nicht mehr an `devices/`.** Der Fall zum Kaufweg nutzt eigene leere Ordner (`ARA_DEVICES`, neben `ARA_CUSTOMERS`) und bleibt grün, wenn im Kit eine Akte liegt. Beide Befunde haben einen eigenen Fall im Selbsttest.

## 0.66.0 (2026-10-03)

Contract: up to 8

- **Das Kit versteht Kontrakt 8 und schreibt seine neuen Felder.** `--new` nimmt `--symbol` (ein Bildname wie `file-text` oder ein bis drei Großbuchstaben), `--stufen` (benannte Freigabestufen, höchstens fünf), `--arten` und `--ausloeser` (Arten und Auslöser des Flows) und schreibt sie so, wie der Kontrakt des Geräts sie beschreibt: `symbol` in die `app.json`, `arten`, `ausloeser` und `stufen` in den Kopf des Flows, je Stufe ein Freigabe-Schritt mit seiner `stufe`. `--check` hält an dem an, was kein Schema trägt: `faehigkeiten` an einem Werkzeug-Schritt und eine Stufe, die ein Schritt nennt und der Kopf nicht aufführt. `/app` fragt in einfachen Worten nach dem Bild der App und den Stufen, und wo ein Flow es braucht, nach Arten und Auslösern. Das Kit schreibt die Felder und verspricht nicht, dass das Gerät schon danach handelt: das sagt sein Kontrakt.
- **Ein Einspielen braucht ein paar Sätze, was neu ist.** Gegen ein Gerät mit Kontrakt 8 oder mehr hält `--deploy` ohne `--aenderungstext "<text>"` (1 bis 1000 Zeichen) an und schickt ihn als Formularfeld neben dem Paket mit, nicht in der `app.json`. Ein Gerät vor 8 bekommt nichts geschickt. Die Umlautwarnung lässt die neuen Schlüssel im Kopf und die Namen der Stufen in Ruhe, es sind Bezeichner.

## 0.65.3 (2026-10-02)

Contract: up to 7

- **`app.mjs` warnt vor Ersatzschreibungen in sichtbaren Texten.** `--check` und `--deploy` halten `name`, `beschreibung`, die Texte von Flows und Stufen und den sichtbaren Text des Frontends gegen ein Wortmuster mit Ausnahmen: `Messgeraet fuer die Aenderung` schlägt an, `Queue`, `Michael`, aktuell und neue nicht. Kommentare, Bezeichner, Pfade und Adressen bleiben draußen. Es ist eine Warnung und hält das Einspielen nicht an. `AGENTS.md` trägt jetzt die Regel, dass alles, was ein Mensch liest, echte Umlaute trägt, und der Selbsttest belegt einen Fall, der anschlägt, und einen, der nicht anschlägt.

## 0.65.2 (2026-10-02)

Contract: up to 7

- **Der Vergleich vor und nach einem Update zählt die Flows der Apps (K28).** Er las bisher nur `GET /api/flows`, das die eigenen Flows der Plattform nennt, und meldete „Flows 0" an einem Gerät, dessen Apps acht mitbringen. `upgrade.mjs` fragt jetzt vorher und nachher für jede App `GET /api/apps/:id/flows`, und ein Flow, der nachher fehlt, macht den Vergleich rot. Die alte Zeile heißt jetzt „Plattform-Flows". Am Ende eines Laufs wird der Schlüssel für den Anlass auch dann widerrufen, wenn das Gerät „No connection" antwortet (es ist oft noch nicht wieder da): das Kit fragt bis zu sechsmal neu, bevor es den Schlüssel als nicht widerrufen meldet.

## 0.65.1 (2026-10-02)

Contract: up to 7

- **Der Selbsttest ist auch im Zweig Unternehmen grün, wie ihn ein übergebenes Kunden-Repo hat (K25).** In einem Klon, auf dem `commands.mjs --apply --role company` gelaufen ist (Partnerdateien wie `sales.md` fehlen, skip-worktree), wurden fünf Prüfungen rot: die Zahl der Skills, die Prüfung des Schnitts im Klon, die Preisprüfung, die Listen „Was geklärt sein muss" und die Verweise auf Abschnitte in Partnerblättern. Sie messen jetzt nur, was dieser Zweig hat, und sagen für den Rest „übersprungen"; die Zusammenfassung zählt die übersprungenen Prüfungen in einer eigenen Zeile. Der Zweig Partner misst genau wie vorher.

## 0.65.0 (2026-10-02)

Kontrakt: bis 7

- **`/maintain` spielt ein Update über die Schnittstelle des Geräts ein, nicht mehr über SSH (K28).** `upgrade.mjs` bittet das Gerät, sich selbst zu aktualisieren (J39), und sieht zu: das Gerät holt das Paket, prüft die Prüfsumme, sichert zuerst, baut, während es weiterläuft, und schaltet um. Der Plan nennt Fassung am Gerät und neueste, die gemessene Dauer mit Datum und Gerät, den Rückweg so, wie der Kontrakt des Geräts ihn nennt, und den Schlüssel. Der Lauf zeigt jeden Schritt und die neuen Zeilen des Protokolls, wartet, solange das Gerät beim Umschalten nicht antwortet, endet mit dem, was das Gerät meldet (ein Lauf, den es zurückgerollt hat, ist nicht sauber), und vergleicht Konten, Lizenz, Apps, Flows, Modelle und Firmenordner vorher und nachher. Ein Kunde braucht dafür keinen SSH-Zugang.
- **Der Schlüssel.** `system:update` steckt in keinem Schlüssel von selbst und nicht im Kit-Schlüssel. Trägt der Kit-Schlüssel ihn, nimmt das Kit ihn; sonst legt es mit der Sitzung als Administrator einen Schlüssel für diesen einen Anlass an, mit genau diesem Bereich, nach drei Stunden abgelaufen, und widerruft ihn am Ende, auch nach einem gescheiterten Lauf. Er wird nie angezeigt und steht in keinem Bericht.
- **`--back --yes`** bittet das Gerät, auf die vorige Fassung zurückzugehen (das Programm, nicht die Daten), und sagt es in einem Satz, wenn das Gerät keine nennt.
- **SSH ist ein ausdrücklicher Rückfall:** `--ssh` bringt den alten Weg unverändert zurück (Artefakt vom Kit geholt, `install.sh` am Gerät, Neustart des Rechners).
- Am Orin auf 0.8.16 gemessen, dem neuesten Release: Plan, Vorprüfung, die Abweisung „schon aktuell“ und der Weg des Schlüssels (Schlüssel für den Anlass angelegt, Kontrakt gelesen, Stand und neueste Fassung gelesen, dieselbe Fassung mit 409 beantwortet, Schlüssel widerrufen und danach mit 401 abgewiesen). Der Echtlauf mit dem nächsten Release steht noch aus; die Zahlen für die Dauer stammen bis dahin aus der eigenen Messung der Plattform vom 02.10.2026.

## 0.64.5 (2026-10-02)

Kontrakt: bis 7

- **Der Test „eine fremde Akte gibt 404“ erreicht ein Gerät mit selbst ausgestelltem Zertifikat (K24).** In Codex gegen den Orin gelaufen, konnte der Test das Zertifikat nicht annehmen, und der Agent schaltete die Zertifikatsprüfung für den ganzen Prozess ab, um durchzukommen. Der Test kennt jetzt `--unsicher` und nimmt dann dieses Zertifikat nur für seine eigenen Anfragen an; ohne den Schalter sagt er in einem Satz, was nicht stimmt, statt einen Stapelabzug zu drucken. Am Orin in Codex 0.160.0 gemessen: das Interview von `/app` mit der Antwortdatei in drei Runden zu je drei Fragen, die App mit Muster 7, zehn von zehn Prüfungen 404, 403 und 401 wie erwartet, und eine Übernahme mit `transfer.mjs`, `--prove` Ausgang 0.

## 0.64.4 (2026-10-02)

Kontrakt: bis 7

- **`sync --uninstall` widerruft den Ausweis dieses Rechners am Gerät (K26).** Der Ausweis ruft `DELETE /api/ausweise/<seine eigene Nummer>` mit sich selbst auf (das Gerät nimmt das seit J34 an, antwortet 204, und derselbe Wert ist danach ein 401). Die Nummer liegt seit `login` neben dem Ausweis. Die Ausgabe sagt in einfachen Worten, dass er widerrufen und aus diesem Rechner genommen ist, oder warum nicht: ein eingefügter Ausweis hat keine bekannte Nummer, das Gerät kennt die Nummer nicht, das Gerät antwortet nicht. Dann bleibt der Ausweis, und die Ausgabe nennt die Oberfläche des Geräts. Das ersetzt den Satz, ein Ausweis dürfe sich nicht selbst widerrufen.

Kontrakt: bis 7

- **`status` schickt den Ausweis nie an ein Zertifikat, für das noch niemand gebürgt hat (K20).** Passt das Zertifikat, das ein Gerät vorzeigt, nicht mehr zu dem festgehaltenen, nennt `status` die neue CA mit beiden Fingerabdrücken wie bisher, fragt das Gerät aber nicht mehr, ob es den Ausweis noch kennt. Ein Bearer-Token geht nur an ein Gerät, dessen Zertifikat festgehalten ist. Die Zeile zum Ausweis sagt "nicht geprüft, erst neu anmelden", oder dass er zu Ende ging, wenn sein eigenes Ablaufdatum das schon beantwortet. Der eine `login`-Befehl bleibt. Das ersetzt die eine Anfrage an den Weg der Sitzung, die 0.64.2 beschrieb.

## 0.64.3 (2026-10-02)

Kontrakt: bis 7

- **`status` schickt den Ausweis nie an ein Zertifikat, für das niemand gebürgt hat (K20).** Passt das Zertifikat, das ein Gerät vorzeigt, nicht mehr zu dem gespeicherten, nennt `status` die neue Zertifizierungsstelle wie bisher mit beiden Fingerabdrücken, fragt das Gerät aber nicht mehr, ob es den Ausweis noch kennt. Ein Ausweis geht nur an ein Gerät, dessen Zertifikat gespeichert ist. Die Zeile zum Ausweis lautet „nicht geprüft, erst neu anmelden“, oder sie sagt, er sei abgelaufen, wenn sein eigenes Enddatum das sagt. Der eine Befehl `login` bleibt. Das ersetzt die eine Anfrage an die Sitzungsroute, die 0.64.2 beschrieb.

## 0.64.2 (2026-10-02)

Kontrakt: bis 7

- **Die Wurzel sagt, wenn ihr Ausweis tot ist (K20).** Passt das Zertifikat, das ein Gerät vorzeigt, nicht mehr zu dem festgehaltenen, bleibt `status` nicht mehr bei `SELF_SIGNED_CERT_IN_CHAIN` stehen. Es nennt zwei Dinge getrennt: das Zertifikat (eine neue CA seit einem Datum, mit beiden Fingerabdrücken) und den Ausweis (ob das Gerät ihn noch kennt, oder dass er zu Ende ging), danach den einen `login`-Befehl für beides und die Erinnerung, den Fingerabdruck vorher mit dem Gerät zu vergleichen. Für das Zweite schickt `status` den Ausweis einmal, nur an den Weg der Sitzung, an das Zertifikat, das das Gerät jetzt vorzeigt; ein toter Ausweis kostet nichts. Der Firmenordner wird erst gefragt, wenn das Zertifikat wieder passt.
- **`root.mjs --adopt` endet mit den offenen Schritten** login, `sync --keep-mine`, `sync --install`, solange `status` der Brücke noch nie abgeglichen sagt.

## 0.64.1 (2026-10-02)

Kontrakt: bis 7

- **Kleinfunde der Nacht (K24).** `call` auf eine App, die diesem Menschen niemand zugewiesen hat, sagt das und dass die Anmeldung in Ordnung ist, statt "Ausweis abgewiesen (403)". `sync --uninstall` sagt, dass der Ausweis dieses Rechners weiter gilt und wo man ihn widerruft, weil ein Ausweis keine Ausweise widerrufen darf. `app.mjs --patterns` schlägt Muster 9 bei jedem Wort mit `kanzlei` vor, auch bei "Steuerkanzlei". Bei einer App mit `verbindungen` sagt die Planzeile, dass sie nur über den Ausgang des Geräts nach draußen kommt, dass ein Programm, das `HTTPS_PROXY` nicht beachtet, keine Verbindung bekommt und dass das `wget` des kleinen Linux `NO_PROXY` überhört.

## 0.64.0 (2026-10-02)

Kontrakt: bis 7

- **Das Kit versteht Kontrakt 7 (K24).** Die Geräte, die ihn führen, halten das Kit nicht mehr an. Eine App läuft in einem eigenen Netz, das keinen Weg ins Internet hat, und was sie draußen erreichen soll, nennt sie in `verbindungen`, einer Liste von Namen von Seiten. `--contract` gibt das Netz einer App wörtlich vom Gerät aus (`netz`), `--check` hält `verbindungen` gegen das Schema des Geräts und sagt in einem Satz, welche Seiten die App erreicht oder dass sie keine erreicht. Ein Eintrag, der nicht passt (Großbuchstaben, `https://`, Port, Pfad, Stern, Zahlenadresse), bekommt einen Satz, mit dem ein Mensch etwas anfangen kann, neben der Abweisung des Geräts. Das Kit kennt von sich aus keine Seite und setzt keine.
- **Das Wissen sagt es in einfachen Worten:** eine App ohne Eintrag kommt nicht ins Internet. `/app` sagt das dem Menschen einmal, im Interview darüber, was das Gerät verlässt. Ob das Gerät die Liste schon durchsetzt, sagt sein Kontrakt, nicht das Kit.
- **Keine „ungelesenen Felder" mehr beim Gerät.** `netz`, `protokoll`, `auslesen`, `warten` und `bilder` wurden schon gelesen, standen aber nicht als gelesen in der Liste, und ein Gerät mit Kontrakt 7 hörte, das Kit mache nichts daraus.

## 0.63.1 (2026-10-02)

Contract: up to 6

- **Ein zweites `transfer.mjs --accept` sagt, dass der Schlüssel schon gilt (K25).** Es bleibt nicht mehr bei „schon übernommen“: es meldet sich mit dem Schlüssel dieser Kopie an und sagt „dein Schlüssel gilt auf diesem Gerät schon: es ist nichts zu tun, nichts wurde geändert“, oder sagt, dass Vermerk und Gerät nicht zusammenpassen. Die Schlüssel, die `--accept` macht, tragen einen Stempel: der Kommentar des Anmeldeschlüssels ist `ara-kit <Haus> <Name> <Datum>`, der Name des Kit-Schlüssels am Gerät `Ara-Kit <Haus> <Datum>`.

## 0.63.0 (2026-10-02)

Contract: up to 6

- **Die Brücke der Wurzel läuft unter Windows (K26).** `arasul.mjs login` fragt E-Mail (oder Benutzername) und Passwort, lässt sich vom Gerät den Ausweis für diesen Rechner ausstellen und behält nur den. Unter Windows liegt der Ausweis in `%APPDATA%\arasul`, die Zugriffsliste auf den Windows-Benutzer zugeschnitten (`icacls`). `sync --install` übergibt den Abgleich statt an launchd an die Aufgabenplanung (eine Aufgabe des angemeldeten Menschen, ein Starter ohne Fenster, das Protokoll schreibt node selbst, Windows-Toasts bei Konflikt oder Fehler), und der Zugang dafür liegt in einer Datei, die nur dieser Benutzer lesen kann, wo ein Mac den Schlüsselbund hat. Gemessen: ein Mac, der im Selbsttest Windows spielt (Ersatz für `icacls`, `schtasks` und die Mitteilung), und `login`, `status`, `sync --plan`, `sync` als `probe-admin` vom Mac aus am Orin. **Nicht gemessen an einem Windows-Rechner**, die Schritte stehen im Pull Request. Der Hersteller bietet unter seinen Veröffentlichungen kein Klientenpaket für Windows an: der Mensch installiert die Desktop-App, `opencloudcmd.exe` wird an den üblichen Orten gesucht oder mit `--client` genannt.
- **Das Kit übersteht einen Klon unter Windows.** `.gitattributes` (`eol=lf`) hält die Zeilenenden gleich. Einen Link, den git nicht anlegen konnte (`.claude/skills/<name>`), legt `commands.mjs --apply` als Junction wieder an oder kopiert ihn; `update.mjs` weicht genauso aus.

## 0.62.0 (2026-10-02)

Contract: up to 6

- **Muster 9: ein Buchungsstapel für den Steuerberater.** `.ara/templates/app-patterns/datev/` enthält den Schreiber für den DATEV-Buchungsstapel (Versionsnummer 700, Formatversion 13, Windows-1252), eine Beispielliste von SKR03-Konten mit einer Prüfung, die einen Vorschlag dagegen hält, ein Prüfskript `backend/pruefen/stapel.mjs`, das eine fertige Datei liest und Zeile und Feld jeder Abweichung nennt, und zwei Wege (eine Vorschau und die Datei, die nie herausgegeben wird, wenn sie die Prüfung nicht besteht). Format und Quelle stehen in `backend/kern/extf-format.mjs`: die vier Seiten des DATEV Developer Portals mit dem Abrufdatum 02.10.2026 und der Ausdruck der Quelle für jedes Feld. Eine Buchung, die nicht passt (kein Betrag, ein Datum, das es nicht gibt, ein Datum außerhalb des Wirtschaftsjahres), bleibt draußen und wird mit Grund gemeldet. Die Konten sind eine Beispielauswahl, die der Steuerberater durchsehen muss, und das Feld für den Steuerschlüssel wird so geschrieben, wie der Kontenrahmen es kennt, während der Ausdruck der Quelle vier Ziffern verlangt: beides steht im Blatt als offen, und eine Probedatei an den Einlesetest des Steuerberaters bleibt vor dem Livegehen der Beweis.
- **`/app` bietet es an.** `node .ara/tools/app.mjs --patterns "<Beschreibung>"` nennt Muster 9 mit seiner Grenze, wenn eine Beschreibung von einem Büro, einem Steuerberater oder Buchhaltung spricht, und sonst nichts.
- **Am Orin geprüft** mit einer Probe-App aus der Vorlage: die am Gerät geschriebene Datei bestand das Prüfskript, ein fremder Mandant gab 404, ohne Anmeldung kam 401.

## 0.61.0 (2026-10-02)

Kontrakt: bis 6

- **Das Kit lässt sich an den Kunden übergeben und mit eigenen Schlüsseln übernehmen.** `node .ara/tools/transfer.mjs --prepare --to "<Name>"` (Zweig Unternehmen) zeigt einen Plan und setzt mit `--yes` `versioned: business, devices, apps` im Profil und die passenden Ausnahmen in der `.gitignore`, weigert sich, solange eine Datei in diesen Ordnern nach einem Geheimnis aussieht (Kit-Schlüssel, privater Schlüssel, Token, Passwort, eine `.env`; genannt werden Ort und Art, nie der Wert), und schreibt `business/handover.md`: das Blatt für den Neuen in einfachen Worten, dazu je Gerät den Fingerabdruck des alten Anmeldeschlüssels und den Anfang des alten Kit-Schlüssels. Geräteakten behalten nur die Namen ihrer Geheimnisse.
- **`/init` erkennt ein übergebenes Kit.** `init.mjs --show` beginnt mit einer Zeile, wenn ein Gerät noch auf die Schlüssel des Neuen wartet. `transfer.mjs --accept` macht dann je Gerät einen eigenen SSH-Schlüssel, legt dessen öffentliche Hälfte am Gerät ab, beweist die Anmeldung damit, lässt das Gerät einen eigenen Kit-Schlüssel ausstellen und legt ihn ab, und widerruft erst dann den alten Kit-Schlüssel und nimmt den alten Anmeldeschlüssel heraus. Danach zählt es am Gerät nach, was noch gilt, und listet weitere gültige Kit-Schlüssel; `--revoke-others` widerruft sie. Nimmt das Gerät nur Schlüssel und der Neue hat noch keinen, hört es auf und gibt die öffentliche Hälfte aus; mit `--authorize <Datei>` legt sie der Übergebende dort ab.
- **`transfer.mjs --prove` zeigt, dass die alten Schlüssel tot sind.** Der Übergebende führt es in seinem eigenen Klon aus: sein Anmeldeschlüssel und sein Kit-Schlüssel werden am Gerät probiert, Ausgang 0 nur, wenn beide abgewiesen werden, Ausgang 2, wenn sich eine Prüfung nicht machen ließ.
- **Ein Schritt in `/maintain`**, und `.ara/knowledge/transfer.md` mit dem Verfahren. Das Produkt veröffentlicht keine Schnittstelle für Anmeldeschlüssel; das Kit erfindet keine und sagt, wohin jeder Schlüssel geht.

## 0.60.0 (2026-10-01)

Contract: up to 6

- **`/app` fragt immer nach Rollen, Internet und Modell, in einfachen Worten.** Drei Fragen gehören jetzt zu jedem App-Interview und überleben „genug": wer mit der App arbeitet (Vorgabe ein Admin und Mitarbeiter; der Admin weist Mitarbeitern Akten wie Mandanten oder Projekte zu, ein Mitarbeiter sieht nur seine Akten und die Freigaben, die ihn betreffen; eine weitere Rolle nur mit Grund), was das Gerät verlässt (Vorgabe nichts; jeder Dienst von außen und jede Recherche im Internet wird einzeln vereinbart) und welches Modell in welchem Flow arbeitet (ein Vorschlag, den der Admin am Gerät umstellen darf). Die Plan-Vorlage hat für jede einen Abschnitt.
- **Das Kit erkennt Dienste von außen in einer Beschreibung.** `node .ara/tools/app.mjs --connections "<text>"` nennt die Dienste und jede Recherche im Internet, auf die eine Beschreibung hindeutet, und was mit jedem das Gerät verlässt, damit das Interview je Eintrag fragen kann. Die Form eines Eintrags in `verbindungen` wird nicht erfunden: der Kontrakt des Geräts sagt sie. `--check` und `--deploy` halten das Feld gegen den Kontrakt, sobald er es nennt, und sagen bis dahin in einem Satz, dass es ungeprüft ist.
- **Muster 7 bringt den Test „eine fremde Akte gibt 404" mit.** `backend/probe/fremde-akte.mjs` legt zwei Probe-Akten an, weist je eine zwei Mitarbeitern zu und versucht von der einen Seite Ansehen, Ändern, Einreichen, Darin-Anlegen und Auflisten; jede Antwort muss 404 sein. Die Zuordnungen löst er danach wieder. Der Selbsttest lässt ihn gegen ein gespieltes Gerät laufen und einmal mit zwei gleichen Namen, um ihn rot werden zu sehen.
- **Eine Regel für einfache Sprache, in `AGENTS.md` und der Persona.** Wer mit dem Kit baut, ist meist nicht technisch: ein Fachwort bekommt beim ersten Mal einen Satz, ein Fehler sagt, was ein Mensch tun kann. Drei zu technische Stellen sind umgeschrieben (Freigaben in `app-professional`, der Kopf des Blatts zu Muster 7, der Absatz zu `modelle`).
- **Nicht Teil dieser Fassung:** der Freigabe-Baustein aus der Jet-Karte „mitarbeiter-ohne-technik-und-freigaben" ist noch nicht ausgeliefert. Ein neuer Mitarbeiter öffnet die App weiter einmal, bevor man ihm Akten zuweisen kann.

## 0.59.1 (2026-10-01)

Kontrakt: bis 6

- **Ein Abgleich mit `schreiben` hebt die Brücke am Gerät nur über `deploy` und sagt das.** Bisher legte sich eine neuere lokale Brücke schon beim ersten Abgleich ohne Rückfrage in den Raum, und jedes Konto, das die Wurzel nur liest, lief danach mit einer Fassung, die niemand gewählt hatte. Jetzt behalten `sync` und `sync --plan` die neuere Brücke zu Hause, in jedem Lauf und nicht nur im ersten, setzen sie auf die Ausschlussliste des Klienten und nennen `node arasul.mjs deploy` als Weg, die am Gerät zu heben. Eine ältere lokale Brücke nimmt weiter die neuere des Raums und sagt es. `deploy` hebt die neuere Brücke wie bisher.
- **Die Meldung zu einem Namen, den der Klient draußen hält, sagt, wann die Datei kommt.** In einem Ordner, den du nur liest, ergänzt „Benenne die oben um oder nimm sie weg“ jetzt, dass die Datei selbst erst herunterkommt, wenn sie am Gerät neu gespeichert wird.
- **Am Orin gemessen, 01.10.2026,** mit einem gestempelten Probe-Administrator (wieder gelöscht, Papierkorb bei 0) in einer Wurzel im Scratchpad, `ARASUL_CONFIG_DIR` gesetzt: `sync --plan` nennt die neuere Brücke (0.59.0 hier, von vor 0.51.0 am Gerät) und deploy als Weg. Der Schreibfall ist nicht live gemessen: ein Administrator schreibt `firma`, den echten Ordner, und einen Probe-Raum der Wurzel gibt es nicht. Er ist an der Attrappe gehalten, zwei Abgleiche hintereinander, der Raum jedes Mal unverändert.

## 0.59.0 (2026-10-01)

Kontrakt: bis 6

- **`/maintain` spielt eine neue Fassung ein, und das Kit führt den Weg.** Bisher stand im Wissen „dem Weg des Produkts folgend (im Spiegel nachlesen)": ein Kunde ohne Fernzugriff von Arasul gab die Zeilen aus dem Handbuch von Hand an `remote.mjs`, ohne Dauer und ohne Rückweg, und schob das Update auf. Das neue Werkzeug `upgrade.mjs` beginnt mit einem Plan, der nichts ändert: die Fassung am Gerät und die neueste, woher das Artefakt kommt, was passiert, wie lange es dauert (2,5 Minuten Einspielen und 3 Minuten nach einem Neustart, bis die Container gesund sind, mit Datum und Gerät der Messung) und der Rückweg. Den Rückweg liest es aus den Anleitungen am Gerät. Am Orin gemessen nennen sie keinen auf die vorige Fassung, also sagt der Plan genau das, sagt, was die Sicherung zurückbringt (die Daten, nicht die Fassung), und der Kunde hört es vorher.
- **Eingespielt wird nur, was neuer ist.** Bei gleicher oder älterer Fassung endet `--apply` mit einem Satz, bevor etwas gesichert wird. Die Fassung am Gerät wird aus dem Kontrakt, dem Ordner, den `install.sh` zuletzt eingerichtet hat, und der Statusroute gelesen; ein Deploy-Stand wie `20261001-759a2b8` steht neben der Nummer und wird nie als Nummer verglichen.
- **Die Sicherung wird in der Liste geprüft.** `--apply --yes` und `--prepare --yes` bitten das Gerät um eine Sicherung und verlangen neue Einträge in `GET /api/backup/sicherungen`; kein neuer Eintrag, kein Update. Die Sitzung als Administrator kommt aus `device.mjs --admin-login`, mit dem Konto aus dem Aufruf (`--login-user`, `--password-ref`), und das Passwort wird nie angezeigt.
- **Das Artefakt kommt auf dem Kundenweg.** Von `arasul.de/api/download` mit dem Token aus der Geheimnis-Ablage, gehalten gegen die Prüfsumme der Release-Datei; eine falsche Summe beendet den Lauf, bevor das Gerät berührt wird. Ohne Token sagt das Werkzeug das in einem Satz und hält an. Die öffentliche Release-Datei samt Prüfsumme wird nur mit `--github` genommen, als ausdrückliche Wahl.
- **Vorher und nachher.** Konten, Lizenz, Apps mit ihren Datenbanken, Flows, Modelle und Firmenordner werden mit dem Stand vorher verglichen, einmal nach dem Einspielen und einmal nach dem Neustart des Rechners (`--no-reboot` lässt ihn aus, und der Bericht sagt es). Die Wege kommen aus der API-Referenz des Geräts; einen, den sie nicht aufführt, ruft das Werkzeug nicht, und er steht als nicht gemessen da. Fehlt nachher etwas, endet der Lauf rot. Bericht unter `reports/`, Eintrag im Laufzettel, bei einem Kunden auch in `history/`.
- **Am Orin gemessen, 01.10.2026:** der Plan mit 0.8.14 gegen 0.8.14, die Vorprüfung mit einer echten Sicherung (11 neue Einträge, alle Listen danach unverändert) und die Abweisung der gleichen und einer älteren Fassung. Das Einspielen auf die nächste Fassung bleibt ein Nachweis für die Ernte dieses Releases.

## 0.58.0 (2026-10-01)

Kontrakt: bis 6

- **Ein zweites `login` stellt das Standardgerät nicht mehr von selbst um.** Am Orin gemessen: `login --name` unter einem Lese-Konto schrieb seinen Eintrag und machte ihn zum Standard, sodass jeder Aufruf ohne `--device` und ein Abgleich im Hintergrund das andere Konto meinte. Jetzt rückt `default` in `credentials.json` nur, wenn es keines gibt, wenn das Standardgerät selbst sich neu anmeldet, oder mit dem neuen `--default`. Sonst sagt `login` in einem Satz, welches Gerät Standard bleibt und wie man umstellt. `status` kennzeichnet das Standardgerät, und `sync --install` nennt sein Gerät im Agenten fest und folgt dem Standard nie.
- **Eine Datei in einem Lese-Ordner, die nicht hochgeht, versteckt ihre Namensvettern nicht mehr still.** Der Klient hält einen bloßen Namen in jeder Tiefe draußen und verankert keinen oben: am Orin mit dem echten Klienten gemessen, `/x.md`, `./x.md` und `x.m[d/]` hielten nichts draußen. Also bleibt `unter/x.md` am Gerät, solange `x.md` oben liegt. `sync --plan` und `sync` nennen solche Pfade jetzt einzeln, der Plan zählt sie nicht mehr unter runter, und eine Datei, die nach dem Wegfall der Ursache nicht herunterkam, wird mit dem Grund genannt: der Klient sieht in einen Ordner erst wieder, wenn er sich am Gerät ändert.

## 0.57.2 (2026-10-01)

Kontrakt: bis 6

- **Die neuere Brücke eines Lese-Kontos übersteht jeden Abgleich, nicht nur den ersten.** Am Orin mit dem echten Klienten gemessen: der erste Lauf behielt die Brücke, der zweite legte die ältere `arasul.mjs` des Raums an den Namen und die neuere in eine Konfliktkopie. Nach einem Abgleich hält der Stand jede Seite gegen ihre eigene Vergangenheit, das Paar ist dann kein Konflikt mehr, die Brücke wurde nicht erkannt und der Klient bekam keinen Ausschluss dafür. Jetzt wird die Brücke eines Lesers bei jedem Lauf mit der des Raums verglichen, sobald beide verschieden sind. Der Plan zählt sie nicht mehr unter den Konflikten.

## 0.57.1 (2026-10-01)

Kontrakt: bis 6

- **Ein Abgleich ersetzt eine neuere lokale Brücke nie durch eine ältere aus dem Raum, auch für einen Leser nicht.** Am Orin mit einem Lese-Konto gemessen: die ältere `arasul.mjs` des Raums nahm den Namen, die neuere wurde zur Konfliktkopie, und der nächste Lauf fand den geholten Klienten nicht mehr. Jetzt bleibt die neuere Brücke unter ihrem Namen, und es entsteht keine Konfliktkopie. `sync --plan` nennt die Brücke als eigene Zeile: hier neuer, am Gerät älter, und was folgt. Ein Konto mit `schreiben` bekommt den Hinweis auf `deploy`, ein Konto mit `lesen` den Satz, dass jemand mit `schreiben` die Brücke am Gerät heben muss.

## 0.57.0 (2026-10-01)

Kontrakt: bis 6

- **`sync --plan` zeigt für eine byte-gleiche Datei keinen Konflikt.** Eine Datei, die ohne ihre Änderungszeit kopiert wurde (`cp` ohne `-p`, ein entpacktes Archiv), trägt die Zeit der Kopie und machte jede solche Datei beim ersten Abgleich eines neuen Rechners zum Konflikt. Bei gleicher Größe und verschiedener Zeit vergleicht die Brücke jetzt den Inhalt über eine Prüfsumme, hier und über den Dateidienst. Nur diese Dateien werden gelesen: ein Plan über 20 000 Dateien kostet nichts extra, wo die Zeiten übereinstimmen.
- **Eine neue Datei in einem Ordner, den du nur liest, wird als nicht hochladbar genannt.** Der Plan führt sie als „geht nicht hoch, nur lesen" statt unter Hoch und lässt sie aus den Summen und der Grenze heraus; `sync` überspringt sie mit demselben Satz, hält sie über die Liste des Klienten zu Hause und endet grün, statt mit Exit 1 und der englischen Meldung des Klienten.

## 0.56.0 (2026-10-01)

Kontrakt: bis 6

- **Jeder Befehl fragt bis zur vollen Tiefe.** Jeder der neun Befehle führt in seiner Wissensdatei eine Liste „Was geklärt sein muss", und das Interview endet, wenn die Liste erfüllt ist, nicht, wenn eine Runde vorbei ist. Die Regel steht einmal in `AGENTS.md`: eine vage Antwort wird mit fertigen Entwürfen als Optionen nachgebohrt, `/app` und `/init` brauchen mindestens drei Runden, „genug" im Freitext bricht ab und der Rest wird eine Annahme (ein Preis, ein Produktwert oder eine Rechtstatsache bleibt stattdessen offen), und das Interview stellt nie in Frage, ob das Haus Arasul nutzt.
- **`/app` fragt bis zu Bildschirmen, Feldern, Buttons und Automatik.** Vier Ebenen kommen in die Checkliste: die Seiten und was darauf steht, je Formular jedes Feld mit Typ, Pflicht und Prüfregel, die Buttons je Rolle und was folgt, und je Automatik Auslöser, Kontext ans Modell, Ergebnis, Prüfer, Fehlerfall und Benachrichtigung. Die Planvorlage hat für jede einen Abschnitt, ein Plan zeigt also, was beantwortet wurde, und eine Annahme, was nicht. Das Blatt der Muster liefert die Entwürfe für die Folgefrage.
- **Die übrigen acht Befehle bekamen ihre Listen:** `/init`, `/customer` (zwei Stufen nach Status), `/calculation`, `/offer`, `/invoice`, `/device`, `/maintain` und `/root`.
- **Unter Codex sind die Listen dieselben,** bei weniger Fragen je Runde, also mehr Runden, und die Skizze einer Layout-Option steht in einer Zeile ihrer Beschreibung.

## 0.55.0 (2026-10-01)

Kontrakt: bis 6

- **Das Kit läuft in Codex wie in Claude Code, aus denselben Dateien.** `AGENTS.md` ist die eine Quelle der Regeln, `.claude/CLAUDE.md` enthält nur `@../AGENTS.md`. Die Skills liegen in `.agents/skills/`, `.claude/skills/<name>` verlinkt dorthin, und `commands.mjs` schreibt jeden Befehl ein zweites Mal als Codex-Skill, gerufen als `$app`, `$device` und so weiter, mit `allow_implicit_invocation: false`, weil ein Befehl etwas ist, das der Mensch ruft. `.codex/config.toml` schaltet das Rückfragewerkzeug im normalen Modus, das Netz in der Sandbox und den Browser ein; `.codex/hooks.json` hängt den Riegel ein; `.codex/rules/ara.rules` lässt `commands.mjs` nach `.agents/skills` schreiben, was die Sandbox von Codex schreibgeschützt hält. Gemessen mit Codex 0.159.3 in einem frischen Klon: es liest die Regeln ohne Hinweis, `$init` und `$app` fragen über `request_user_input` mit Freitext, der Riegel sperrt `cat .env` und `rm -rf /`, und `remote.mjs` erreicht ein Gerät per SSH.
- **Ein Vertrag für die Rückfragen, für beide Agenten.** Die Persona sagt, was in eine Runde passt: Claude Code vier Fragen mit bis zu vier Optionen, Mehrfachauswahl und eine Skizze; Codex höchstens drei Fragen mit zwei oder drei Optionen, keine Mehrfachauswahl, eine Zeile statt der Skizze, Mehrfachauswahl als Ja-oder-Nein-Fragen oder als eine Option mit Nummern im Freitext. Empfehlung zuerst, Freitext immer. Fehlt das Werkzeug unter Codex, ist der Plan-Modus der Weg und nummerierte Optionen im Text der letzte. In `codex exec` geht `/init` über `init.mjs --answers`. Das neue Blatt `.ara/knowledge/codex.de.md` sagt den Rest: erster Start, Sandbox, was schmaler ist.
- **Der Riegel liest den Umschlag beider Agenten und schließt drei Lücken.** Er hält `remote.mjs --command "rm -rf /"` an, das das schließende Anführungszeichen durchließ, und Einzeiler und Textwerkzeuge auf der `.env` (`node -e`, `python -c`, `grep`, `sed`). Er hält `cp .env.example .env` nicht mehr an, und ein `head` oder `tail` weiter vorn in der Zeile gilt nicht mehr als Lesen einer `.env` weiter hinten.
- **`update.mjs` bringt die neuen Dateien, behält Links und lässt erzeugte Skills in Ruhe.** `.claude/skills/<name>` wird vom Ordner zum Link, `AGENTS.md`, `.agents/skills/` und `.codex/` kommen mit, die Skills, die `commands.mjs` aus den Befehlen gemacht hat, werden weder ersetzt noch entfernt, und ein Unternehmen bekommt die Partner-Skills weiter nicht. Wo sich `.agents` und `.codex` nicht schreiben lassen, wie in der Sandbox von Codex, hält es vor der ersten Datei mit „Nichts eingespielt“ an.
- **Der Selbsttest hält den Aufbau fest.** Eine Regeldatei, Links, die irgendwohin zeigen, der Skill `init` in beiden Agenten gleich, die erzeugten Skills mit Beschreibung und ihrer `$1`-Zeile, die Zeilen in der `.gitignore`, die Einstellungen von Codex gegen `.mcp.json`, und bei installiertem Codex der Schlüssel des Rückfragewerkzeugs in `codex features list`. Seine Kopien des Kits lassen Symlinks Symlinks bleiben, denn eine Kopie mit absolutem Ziel ließ einen Schnitt in der Kopie das Original löschen.
- **Das README nennt beide Agenten** und sagt, was unter Codex schmaler ist.

## 0.54.0 (2026-09-28)

Kontrakt: bis 6

- **`sync --plan` warnt, bevor ein Ordner über die Größengrenze seines Bereichs geht.** Es liest je Ordner aus der Liste des Geräts, wie viel noch hineinpasst (`platz`: belegt, Grenze und frei), zählt je Raum zusammen, was hoch ginge, Bereich und Projekt zusammen, und wo es mehr ist, fragt es das Gerät (`passt`) und sagt dessen Antwort in einer Zeile beim Ordner, mit dem Weg in der Oberfläche des Geräts, wo ein Administrator die Grenze anhebt. `sync` hält diesen Ordner mit demselben Satz an, bevor sein Klient läuft, und gleicht die anderen ab. Ein Gerät ohne diese Zahlen wird nichts gefragt, und der Plan sagt nichts zu einer Grenze.
- **Eine Regel mit vollem Pfad greift auch über einen Link.** Das Freigeben eines Vorschlags, mit `root.mjs --enroll` oder `arasul.mjs login --approve`, schreibt jede Regel mit `{root}` in jeder Schreibweise der Wurzel: der echte Pfad und der über einen Link darüber getippte, `/tmp/haus` neben `/private/tmp/haus`.
- **Im Skill `arasul` einer neuen Wurzel steht kein Platzhalter `<root>` mehr.** Er ruft die Brücke oben in der Wurzel als `node arasul.mjs` auf, und der Vorschlag einer neuen Wurzel erlaubt diese Form wie der einer übernommenen: das Freigeben schreibt sie in die eigene `settings.local.json` der Wurzel in `.claude/`, die die `.gitignore` der Wurzel draußen hält und ihr Prüfskript durchlässt, wenn sie nichts als diese Regeln trägt. Eine vorher angemeldete Wurzel braucht die Zustimmung neu: ihr Vorschlag hat sich geändert.

## 0.53.0 (2026-09-28)

Kontrakt: bis 6

- **Claude Code ruft die Brücke aus einer übernommenen Wurzel ohne Rückfrage.** Der Vorschlag von `root.mjs --adopt` erlaubt `apps` und die lesende Form von `call` in beiden Formen, mit ausgeschriebenem Pfad und als `node arasul.mjs` in der Wurzel, und hält `--write` in beiden zurück. Die zwei Zeilen für die `CLAUDE.md` des Hauses tragen diesen echten Befehl statt des Platzhalters `<wurzel>`. Die Form ohne Pfad geht in die eigene `settings.local.json` der Wurzel in `.claude/` und nie in die Einstellungen des Nutzers, wo sie in jedem Ordner gälte; `login --withdraw` nimmt sie wieder heraus, und ein Abgleich nimmt `settings.local.json` nie mit. Eine vorher freigegebene Wurzel braucht die Freigabe neu: ihr Vorschlag hat sich geändert.
- **`root.mjs --adopt` nennt die Skripte und Laufzeitdateien in `.claude/`**, die in die Wurzel und damit an jedes Konto gingen, etwa `mail.py` und `state.json`, je mit Vorschlag: die Zeilen für die `.gitignore` für das, was läuft, die `.gitignore` oder ein Bereich für ein Skript.
- **Ein Ordner ohne `root.json` spricht beim ersten Plan die Sprache des Hauses.** `sync --plan` und `sync` lesen zuerst die `root.json` im Raum der Wurzel, und `login --language` bleibt für den nächsten Befehl gemerkt.
- **`APP.md`, `sicht.md` und die Freigabe tragen das Datum in der Uhr dieses Rechners**, nicht in UTC. `APP.md` nennt den echten Befehl, aus der Wurzel und mit vollem Pfad. `login --withdraw` sagt „für diese Wurzel“ statt „für .“.

## 0.52.0 (2026-09-28)

Kontrakt: bis 6

- **Ein Abgleich, dessen Klient Minuten läuft, endet grün.** Der Proxy vor dem Dateidienst schließt eine ruhende Verbindung nach 180 Sekunden, und die Brücke brach bei der nächsten Anfrage mit `write EPIPE` ab. Eine Anfrage, die das Gerät zweimal nehmen darf, geht jetzt nach `EPIPE`, `ECONNRESET` oder einem socket hang up noch einmal über eine frische Verbindung; `POST` und `MOVE` nehmen immer eine frische.
- **Ein Ordner, der scheitert, hält keinen anderen an.** Sein Grund steht bei ihm, der nächste Ordner wird abgeglichen, und `status` nennt ihn unter „nicht durch“.

## 0.51.0 (2026-09-28)

Kontrakt: bis 6

- **`root.mjs --adopt` nennt jeden Ordner der Ebene 1, den jedes Konto läse**, Kunden und Firmeninterna zuerst, und schlägt vor, jeden vor dem ersten Abgleich am Gerät als Bereich anzulegen, mit dem Weg dorthin. Es schreibt eine vierte Datei, einen Vorschlag ohne Hook: `apps` und die lesende Form von `call` ohne Rückfrage, `--write` fragt, und zwei Zeilen zu `sicht.md` und `APP.md` für die `CLAUDE.md` des Hauses. `arasul.mjs login` zeigt ihn, `login --approve` trägt die Regeln ein und hängt die Zeilen an, `login --withdraw` nimmt beides zurück.
- **`sync --install` prüft aus launchd selbst**, bevor es etwas ablegt: ein Agent läuft einmal und sagt, welche Adressen aus dem Hintergrund antworten. Erreicht node dort das Gerät nicht, nennt eine Zeile die Ursache, das lokale Netz von macOS, und den Ausweg, `login` unter einer Adresse, die antwortete.
- **Das Gerät nennt jede Adresse seines Dateidienstes** (`adressen`); die Brücke nimmt die erste, die von hier antwortet, im Plan, im Abgleich und im Hintergrund.
- **`--keep-mine` legt die Fassung des Geräts in einen Ordner**, `.claude/geraet-alt/<zeit>/` (`device-old` in einer englischen Wurzel), und beim ersten Abgleich auch jede Datei, die nur das Gerät hat. `sync --plan` nennt jede solche Datei vorher.
- **Eine neuere Brücke löst eine ältere ab**, im Raum der Wurzel und hier, ohne `--keep-mine`, auch aus einem leeren Ordner. Die Brücke trägt die Fassung des Kits, mit der sie kam.
- **Der Plan sagt „sync hält hier an“ nur dem, der die Wurzel schreibt.** Der Abgleich eines Lesers läuft durch.
- **`login` und `sync --install` bieten den Klienten des Dateidienstes an**, wenn er fehlt; `--fetch-client` holt ihn aus den Veröffentlichungen des Herstellers, geprüft an seiner Prüfsumme, entpackt nach `~/.config/arasul/klient/`, nirgends installiert.
- **`status` zeigt Uhrzeiten nach der Uhr dieses Rechners**, nicht in UTC.

## 0.50.0 (2026-09-27)

Kontrakt: bis 6

- **Ein in der Oberfläche weggeworfener oder einem Menschen entzogener Ordner geht nie in die Wurzel.** Bisher ließ der Abgleich der Wurzel nur aus, was das Gerät gerade nannte: gemessen an einem Gerät nahm nach dem Wegwerfen eines Ordners der nächste Abgleich eines Administrators seine Dateien in die Wurzel hoch, die jedes Konto liest, und der Abgleich eines Lesers brach bei jedem Lauf ab. `arasul.mjs sync` kennt einen solchen Ordner jetzt aus dem Stand der letzten Abgleiche und aus dem Journal des Klienten, hält seinen Namen aus der Wurzel draußen und verschiebt ihn, bevor ein Klient läuft, neben die Wurzel, nach `<wurzel>-entzogen/<zeit>/`. Verschoben, nicht gelöscht. `sync --plan` zeigt ihn und verschiebt nichts, `status` sagt in einem Satz, wohin er ging. Eine leere Ordnerliste oder ein Stand eines anderen Dateidienstes verschiebt nichts.

## 0.49.0 (2026-09-27)

Kontrakt: bis 6

- **Nach einer Installation sagt die Akte, was erreicht ist.** Ist der Installer durch und sieht die zweite Prüfung die Plattform laufen, setzt `device.mjs` `status: installed`, einen neuen Stand zwischen `installing` und `live`; nach einem abgebrochenen Versuch bleibt `installing`. `live` bleibt der Abnahme vorbehalten.
- **Hält der Installer an, weil Daten des Projekts am Gerät liegen, schlägt das Kit nicht mehr `--despite-traces` vor.** Es erkennt den Abbruch, nennt die Volumes und gibt die Wege wörtlich weiter, die der Installer nennt: das alte Verzeichnis übernehmen oder das Gerät leeren. Tragen alle Volumes Modelle, sagt es, dass die Reihenfolge erst installieren, dann zurücklegen ist. `.ara/knowledge/device.de.md` hat den neuen Abschnitt „Ein Modell aus der eigenen Sicherung“.
- **Der Kaufschritt sagt „Auf dieses Gerät passt Arasul“**, statt zu behaupten, das Gerät trage Arasul, während zwei Zeilen darüber „keine Hinweise“ stand.
- **Ob die Modellschritte eines Flows im KI-Protokoll des Geräts stehen, sagt der Kontrakt.** `app.mjs --check` und der Kopf der `arasul.mjs` der Vorlage lesen es aus `protokoll.wege`; bisher sagten beide pauschal, sie stünden nicht darin, und das ist falsch, seit das Produkt sie führt.
- **`jsonAusAntwort` in der Vorlage** holt JSON aus dem Text, den `fragen` liefert, oder sagt, warum keines darin steht, etwa ein Dezimalkomma. `app-professional.de.md` sagt, dass ein Bildmodell Text liefert und die App Jahr, Betrag und jedes Feld selbst prüft.
- **Die Anrede-Prüfung übergeht gebaute Dateien**: Namen mit dem Fingerabdruck eines Baus und minifizierte Zeilen. Auf einem gebauten Paket meldete sie ein „dir“ aus pdf.js.
- **`arasul.mjs` spricht die Sprache des Hauses, bevor seine `root.json` da ist**: `--language`, `ARASUL_LANGUAGE`, dann die Sprache, die dieser Rechner sich von der letzten Wurzel gemerkt hat, erst dann `LANG`. Bisher sprach `login` in einem leeren Ordner Englisch bei einem deutschen Haus.
- **`root.mjs --adopt` nimmt die Sprache der `CLAUDE.md` des Ordners**, nicht die des Kit-Profils; `--language` überstimmt.
- **`root.de.md` sagt, wie der Firmenordner eingeschaltet wird**, aus dem Handbuch des Produkts im Spiegel, und dass eine Probe nie in einen Raum kommt, der bleibt: seinen Papierkorb kann der Administrator von Arasul nicht leeren.

## 0.48.0 (2026-09-27)

Kontrakt: bis 6

- **`arasul.mjs sync --install` gleicht den Firmenordner am Mac im Hintergrund ab.** Es prüft das Passwort einmal am Dateidienst, lässt sich damit ein App-Token für diesen Rechner für ein Jahr ausstellen und legt nur das Token in den Schlüsselbund (`Arasul Firmenordner`, ein Eintrag je Wurzel, über die Eingabe von `security` und nie als Argument, in keiner Datei); das Passwort wird nirgends abgelegt. Es übergibt launchd einen Agenten, der `sync --background` sofort und alle fünf Minuten ausführt, `--every <minuten>` einen anderen Abstand. launchd startet ihn bei jeder Anmeldung neu. `sync --uninstall` nimmt Agent und Token zurück und widerruft das Token.
- **Ein Konflikt oder ein Fehler kommt als Mitteilung von macOS**, einmal, wenn er entsteht, und einmal, wenn er vorbei ist. Ein Gerät, das nicht antwortet, wird erst nach einer Viertelstunde gesagt: ein Neustart dauert Minuten. Das gilt auch, wenn der Klient den Dienst mitten im Abgleich verliert, gemessen mit einem Neustart des Geräts während 60 MB hochgingen, die danach Byte für Byte gleich ankamen. `--install` schickt sofort eine Mitteilung und sagt, wo macOS sie erlaubt: am gemessenen Mac durfte der Skripteditor nicht mitteilen.
- **Ein Ordner, der wie ein Mensch heißt, wird aus seinem Projektraum gelesen**, nicht aus dem gleichnamigen eigenen Raum des Menschen, den der Dienst zuerst nennt.
- **Der Ausweis wird bei jedem Lauf zuerst gefragt**, ein in der Oberfläche des Geräts widerrufener Ausweis hält den Abgleich im Hintergrund also mit einem Satz an, bevor der Klient startet. Je Wurzel ein Abgleich zur Zeit: Agent und Terminal teilen eine Sperre.
- **`status` beginnt mit einer Zeile**: zuletzt abgeglichen, seitdem hier offen, Konflikte, und ob er im Hintergrund läuft. Sie kommt aus diesem Rechner und steht auch, wenn das Gerät nicht antwortet.

## 0.47.0 (2026-09-26)

Kontrakt: bis 6

- **`root.mjs --adopt <ordner>` übernimmt einen gewachsenen Ordner als Wurzel und überschreibt nichts.** Es schreibt `root.json` und `places.json` in das `.claude` des Ordners und `arasul.mjs` oben hinein und hält ohne zu schreiben an, wenn eine davon schon liegt. Klone, die die `.gitignore` oben auslässt, werden Orte, mit der GitHub-Adresse ihres Remotes; ein Klon, den sie nicht auslässt, ein Quelltextbaum und jede `.env`-Datei werden mit einem Vorschlag genannt. `/root` bietet es für einen Ordner an, der voll und keine Wurzel ist.
- **`.env` und `.env.*` gehen nie in den Firmenordner, in keiner Tiefe**, `.venv` und `__pycache__` auch nicht. **Die `.gitignore` oben in der Wurzel zählt auch**: gelesen wie git sie liest und dem Klienten als Namen und Pfade gegeben, die er genauso liest.
- **`build` und `dist` bleiben nur in einem Quelltextbaum zu Hause**, einem Ordner mit `package.json` oder einem anderen Manifest. Bis 0.46.0 standen sie als Namen in der Liste und hielten jeden solchen Ordner zu Hause, etwa einen Skill build.
- **`arasul.mjs sync --plan`** zeigt je Ordner, was ein Abgleich hoch und runter bewegte, mit Anzahl und Größe, die Konflikte, was auf einer Seite gelöscht wurde und was zu Hause bleibt, und schreibt nichts. Es listet den Raum über den Dateidienst und vergleicht mit dem Stand des letzten Abgleichs, den `sync` jetzt je Ordner neben dem Ausweis hält.
- **Der Plan vergleicht mit beiden Seiten des letzten Abgleichs und mit zusammengesetzten Namen**: eine leere Datei trägt am Gerät die Zeit ihres Hochladens, und der Klient schreibt einen Umlaut am Mac zerlegt. Beides gemessen am 27.09.2026.
- **Was der Klient hier löscht, landet zuerst in einem Papierkorb** neben dem Ausweis, als harter Link, und `sync` sagt, wo.
- **`sync` und `deploy` halten vor dem Klienten an, wenn eine Datei, die die Wurzel ausmacht, auf beiden Seiten verschieden ist** (`.gitignore`, `.claude/CLAUDE.md`, `root.json`, `places.json`, `arasul.mjs`) und der Mensch die Wurzel schreibt. Gemessen an einem Gerät am 26.09.2026: der Klient legte die `.gitignore` des Geräts an den Namen, und der nächste Abgleich nahm vier Produktklone hoch. `--keep-mine` legt die Fassung des Geräts am Gerät zur Seite und gleicht die des Hauses ab.

## 0.46.0 (2026-09-26)

Kontrakt: bis 6

- **`app.mjs --check` setzt vor jede Überschrift eine Leerzeile**, auch wenn der Kontrakt Regelabschnitte trägt. Bis 0.45.0 stand „Was die App von … bekommt" direkt unter der letzten Regel des Kontrakts, und Markdown las die Überschrift als Teil der Liste. `--contract` geht durch dieselbe Funktion.
- **`secrets.mjs --forget <NAME>`** nimmt einen Namen aus der gewählten Ablage, `.env` oder Schlüsselbund. Was in der anderen Ablage liegt, bleibt und wird genannt: es kann einem anderen Klon gehören. `device.de.md` sagt, wann: ein Eintrag, der nicht mehr gilt, mit einem Ja vorher, denn der Wert ist danach weg.
- **Die Vorlagen einer Firmenwurzel sind ohne Befund von markdownlint.** Der Zeilenplatzhalter der Tabelle „Wohin Neues gehört" steht als Tabellenzeile, die harten Regeln der Methode zählen unter ihrer eigenen Überschrift ab 1, die Adresse in der Beispiel-Roadmap ist ein Verweis. Die Regeln der Methode hatten bei 5 weitergezählt, und die Regeln des Gerüsts haben seitdem eine fünfte: in einer angelegten Wurzel standen zwei Regeln 5.
- **Der Selbsttest baut die Muster 2, 6, 7 und 8 in das Gerüst und misst sie im Browser bei 390 Pixeln**: Dokumente, Auslesen, Mandanten und die Belege am Vorgang. Jeder sichtbare Titel hat Breite, keine Seite ist breiter als das Fenster. Die Gegenprobe baut den Befund vom 26.09.2026 nach (Mandanten 834 Pixel breit, „Zuordnen" 0 Pixel) und muss rot werden.

## 0.45.0 (2026-09-26)

Kontrakt: bis 6

- **Das Gerüst steht auf Marken 5.1.0**, aus dem Paket von Arasul 0.8.9. Die `Datenliste` misst ihren eigenen Kasten statt des Fensters und zeigt unter 640 Pixeln Karten, oder wenn ihre Tabelle nicht hineinpasst; `SidebarInset` trägt `min-w-0`; der Kopf einer Karte bricht um. Eine App im Rahmen des Geräts teilt das Fenster mit ihrer eigenen Seitenleiste: mit 5.0.x stand dort eine Tabelle 100 Pixel über dem Rand. Eine eigene App bekommt das mit `marken.mjs --sync` und einem neuen Bau.
- **Die Einzelheiten der Liste sind höchstens 18rem breit, die Liste nimmt den Rest.** Mit 3 zu 2 hatte die Liste bei 1280 Pixeln 583 und wäre zu Karten geworden; jetzt hat sie 684 und bleibt eine Tabelle. Im Rahmen des Geräts bei 1440 (1052 Pixel) stehen Karten neben den Einzelheiten. Die Muster Dokumente und Auslesen behalten 3 zu 2, ihr Dokument braucht die Breite.
- **`.ara-strom` trägt kein eigenes `min-width: 0` mehr**, das bringt `SidebarInset` mit. Der Selbsttest fragt nach 5.1.0, der messenden Datenliste und `min-w-0` an `SidebarInset`.

## 0.44.0 (2026-09-26)

Kontrakt: bis 6

- **Ein langes Auslesen wird abgeholt, nicht verloren.** Rechnet das Modell nach der Wartezeit des Geräts noch, antwortet das Gerät mit 202 und dem Auftrag, und `arasul.mjs` der Vorlage holt das Ergebnis alle fünf Sekunden auf dem Weg ab, den der Kontrakt unter `warten.wege` zum Weg unter `auslesen.weg` nennt, ohne die Datei ein zweites Mal zu schicken. Das Kit schreibt diesen Weg als `wege.dokument_abholen` in die `arasul.json`, dazu die Wartezeiten. Ein Gerät ohne `warten` nennt keinen Weg; dann endet das Auslesen mit einem Satz statt einer leeren Antwort.
- **Höchstens so viele Auslesungen zugleich, wie der Kontrakt erlaubt.** Die Vorlage reiht ihre Auslesungen ein und gibt sie weiter, wie der Kontrakt es unter `warten.gleichzeitig` oder `auslesen.gleichzeitig` sagt. Kontrakt 6 nennt keine Zahl, also geht eine nach der anderen: die Warteschlange des Geräts teilen alle Apps, und über ihre Größe hinaus weist sie ab.
- **`app.mjs --share <konto>` gibt eine App einem Konto frei, Vorgabe Teststand**, `--stand live` mit Absicht, `--unshare <konto>` nimmt sie zurück. Die Sitzung kommt aus `device.mjs --admin-login`. Weg und Felder liest das Kit aus dem Kontrakt, dem Spiegel oder der API-Referenz am Gerät, nach dem, was ein Weg tut: der POST, dessen Rumpf eine App und ein Konto nennt, der GET der Konten, der DELETE darunter. Nimmt der Weg keinen Stand, gibt das Kit nicht frei, denn die Freigabe fiele auf live. Nach `--deploy` nennt das Kit diesen Befehl statt der API-Referenz.
- **`--admin-login --password-ref <NAME>`** meldet sich mit einem Eintrag an, der schon liegt, zusammen mit `--login-user`. Bis 0.43.0 las die Anmeldung nur `ARASUL_START_<GERÄT>`, und wer das Passwort eines Administrators unter eigenem Namen hielt, legte eine zweite Kopie ab.
- **Der Ladesatz von `/app` ist höchstens 14.000 Tokens groß**, vorher 15.000, und der Selbsttest hält ihn dort.

## 0.43.0 (2026-09-26)

Kontrakt: bis 6

- **Ein Fehler des Geräts erreicht den Menschen als Satz, nie als HTTP-Zeile.** `arasul.mjs` der Vorlage sagt je Klasse, was los ist und was jetzt hilft: 408, 504 und 429 ausgelastet, bitte erneut; 403 vom Administrator nicht freigegeben; 5xx das Modell ist gescheitert, an einem Weg ohne Modell hat das Gerät einen Fehler gemeldet. Verb, Weg, Status und die Nachricht des Geräts stehen in `technisch` und gehen ins Protokoll des Containers, der Schlüssel nie. `hole` in der Oberfläche sagt ebenfalls einen Satz je Status, die Zeile geht ins Protokoll des Browsers.
- **`AsyncBoundary` unterscheidet Nichtgefunden von Gescheitert.** 404 und 403 sind ein Hinweis mit „Zur Übersicht", Netz und 5xx rot mit „Erneut versuchen". Eine unbekannte Adresse der App ist ein Hinweis mit dem Weg zurück, nicht mehr rot.
- **Muster 6 zeigt Beschriftungen und deutsche Werte.** Jedes Feld des Schemas trägt ein `title`, `ARTEN` sagt Datum, Betrag, Währung oder Prozent, die Mängelsätze nennen die Felder mit ihrer Beschriftung: „Belegdatum 14.01.2025", „Betrag brutto 3.550,00 €", „Steuersatz 16 % ist keiner der Sätze 0, 7 oder 19 %". Eine gescheiterte Auslesung steht als Meldung da, mit „Erneut auslesen" darin, und darüber steht nicht „gelesen".
- **Muster 7 stellt den langen Satz in die Karte**, `design-system.de.md` sagt, der `hinweis` einer Karte trägt ein paar Wörter. Muster 2 und 7 halten die Knopfregel: aktiv, ein Klick sagt am Feld, was fehlt.
- **Vorlage und Muster reden wie das Gerät**, mit Sie oder ohne Anrede; die Flow-Vorlage duzt nicht mehr. `--check` und `--build` melden du und dir in Texten der Oberfläche, des Backends und der Flows, mit Datei und Zeile, und halten nichts an.
- **Was das KI-Protokoll erfasst, genau.** `platform-services.de.md`, der Kopf von `arasul.mjs` und `--contract` sagen: die Wege unter `protokoll.wege`, mit dem Menschen, den die App mitgibt; der Modellschritt eines Flows steht am Lauf, mit seinem Einreicher.
- **Kein Wissenspfad geht nach `/init` ins Leere.** Geteilte Blätter nennen Partnerware über Befehl oder Skill, `device.mjs`, `init.mjs` und `service-description.mjs` nennen bei language de die deutschen Blätter. Der Selbsttest legt beide Zweige in beiden Sprachen an und folgt jedem Wissenspfad aus Befehlen, Persona und Skills und jedem, den die Werkzeuge ausgeben.
- **Gemessen am 26.09.2026** mit einer Probe aus Vorlage und Mustern 2, 6 und 7, gebaut aus 0.42.0 und aus diesem Stand, bei 390 Pixeln: die Seite Mandanten war 834 Pixel breit und der Titel „Zuordnen" 0 Pixel, jetzt 390 und 332; die Auslesung zeigte die HTTP-Zeile und `betrag_brutto 3.550`, jetzt den Satz und „Betrag brutto 3.550,00 €"; ein fremder Vorgang bot in Rot „Erneut versuchen" an, jetzt als Hinweis „Zur Übersicht".

## 0.42.0 (2026-09-26)

Kontrakt: bis 6

- **Ein Vorgang entsteht in Arbeit und wird eingereicht, wenn er vollständig ist.** Der Kern der Vorlage trennt `anlegen` von `einreichen(id)`, und `bereit(vorgang)` sagt `true` oder den Satz, was fehlt: ein Vorgang, der nicht bereit ist, bleibt in Arbeit ohne Lauf, der Satz steht an ihm. Das Formular der Vorlage reicht weiter gleich nach dem Anlegen ein, mit dem Titel ist es vollständig.
- **Was eingereicht ist, ändert sich nicht mehr.** `darfAendern(vorgang)` gilt nur in Arbeit. Muster 7 hat `PUT vorgaenge/<id>` und `POST vorgaenge/<id>/einreichen`, Muster 2 prüft beim Anhängen und Entfernen, sobald es die Vorgänge kennt, Muster 8 beim Anhängen und neuen Auslesen: nach dem Einreichen 409. `mitBeleg` in Muster 8 ist das `bereit` für „kein Einreichen ohne Beleg".
- **Sehen heißt nicht entscheiden.** Muster 7 markiert an jeder Zuordnung, ob das Konto entscheidet (`006-entscheider.sql`, Vorgabe nein), `regel` und `zustaendig` nehmen nur Entscheider. Eine App, die die Migration nachträglich bekommt, hat keinen Entscheider, bis die Verwaltung einen markiert, und ihre Vorgänge bleiben mit dem Satz in Arbeit. `app-professional.de.md` stellt die Planfragen „wann ist ein Vorgang vollständig" und „wer gibt frei" mit dem Beispiel einer Kanzlei.
- **Der Satz des Flows nach der Freigabe wird nachgezogen**, bis der Lauf fertig ist. Bis 0.41.0 fragte die App einmal, und war der Lauf in dem Moment nicht fertig, kam der Satz nie.
- **Das Protokoll eines fremden Dokuments ist 404**, nicht mehr 200 mit leerer Liste; das Protokoll eines eigenen Dokuments, das ging, bleibt.
- **`backend/kern/csv.mjs`** schreibt eine CSV für Excel und den Steuerberater: BOM, Semikolon, Dezimalkomma, CRLF, und eine Zelle, die mit `=`, `+`, `-`, `@`, Tab oder CR beginnt, bekommt ein Hochkomma davor.
- **Der Ladesatz von `/app` bleibt unter 15.000 Tokens**: was Muster 7 entscheidet, steht in seinem Blatt und nicht mehr zusätzlich im Wissen, Messgeschichte ging aus dem Wissen.
- **Gemessen am Orin am 26.09.2026** mit zwei Konten, eine Probe mit den Mustern 2, 6, 7 und 8 im Teststand: angelegt in Arbeit ohne Lauf, Einreichen ohne Beleg 409, die Regel nannte nur die Entscheiderin, der Einreicher bekam am Gerät 403 und sah die Anfrage nicht, die Entscheiderin gab frei, Anhängen, Entfernen, neues Auslesen, Ändern und erneutes Einreichen bekamen 409, das Protokoll eines fremden Dokuments 404, der Satz des Flows kam 22 Sekunden nach der Freigabe und wurde nachgezogen.

## 0.41.0 (2026-09-26)

Kontrakt: bis 6

- **Das Gerüst trägt die Designbibliothek 5.0.0**, aus dem Paket des Produkts (`marken-paket.py --ausgabe`, Stand des Produkts vom 26.09.2026). Blau `--primary` ist jetzt `#1e6aa4`, Rot im Hellen `#c42020`, Grau `#666666`: farbiger Text hält 4,5:1 auf hellem Grund. Eine App aus dem Kit sieht erst dann aus wie das Gerät, wenn ihr Spiegel auf derselben Fassung steht; `marken.mjs --sync` zieht bestehende Apps nach.
- **Die Liste nutzt Auswahl und Kürzung der Bibliothek.** `gewaehlt` der `Datenliste` markiert die gewählte Zeile mit `aria-selected` und einer Linie, `kuerzen` an der Spalte hält einen langen Titel auf einer Zeile mit „…" und legt ihn ganz in den `title`. Der Knopf in der Titelzelle und die eigenen Regeln in `stil.css` sind weg, im Gerüst und in den Mustern 2 und 6. Tab erreicht jede Zeile, Eingabe und Leertaste wählen, die Pfeile gehen über `rahmen/pfeile.ts` weiter.
- **Ein Diagramm kommt nur über `@marken/diagramm`.** `Chart`, `Sparkline` und `SERIENFARBEN` stehen nicht mehr im Sammelexport; die `tsconfig.json` des Gerüsts kennt `@marken/*`. `design-system.de.md` sagt es in einer Zeile, der Selbsttest wird rot bei einem Diagramm aus `@marken`.
- **Der Wächter kennt den zweiten Einstieg.** `marken.mjs` zählt `diagramm.ts` als eigenen Einstieg und meldet es nicht mehr als Datei, zu der kein Weg führt.
- **Gemessen am 26.09.2026**, das Gerüst mit den Mustern 2 und 6 gebaut: Einstieg 414,7 KB roh, 130,2 KB gzip, kein Recharts, wie mit 4.1.0. Eine Seite mit nachgeladenem Diagramm bekommt Recharts in einem eigenen Teil von 367 KB, der Einstieg bleibt bei 415 KB. Ohne die Zeile zu `memo` in `vite.config.ts` bleibt das JavaScript gleich und das CSS wächst von 95 auf 106 KB, also bleibt die Zeile. Der Selbsttest misst bei 1280 Pixeln: keine Spalte draußen, eine Zeile mit `aria-selected`, 200 Zeilen in der Tab-Reihenfolge, der Titel ganz im `title`, Pfeil nach unten zur nächsten Zeile, Bündel unter 500 KB.

## 0.40.0 (2026-09-26)

Kontrakt: bis 6

- **Jeder Modellaufruf der Vorlage nennt seinen Menschen.** Ein Gerät vom 26.09.2026 protokolliert jeden Modellaufruf einer App und nennt den Menschen nur, wenn die App ihn nennt; wie, sagt es unter `protokoll`. Das Kit schreibt das in `arasul.json`, und `backend/arasul.mjs` reicht den angemeldeten Namen in denselben Bytes an `document/extract-structured` und `llm/chat` weiter, nie an einen anderen Weg. `geraet.fragen` fragt ein Modell, auch mit Bildern, `geraet.fuer` gibt Kopfzeile und Feld für einen eigenen Aufruf an `/v1`. Ein Gerät ohne den Abschnitt bekommt keine Kopfzeile. `--contract` gibt den Abschnitt aus.
- **Muster 8, Belege je Mandant am Vorgang**, zeigt die Muster 2, 6 und 7 zusammen: eine Spalte `mandant` an Dokumenten und Auslesungen, ein Beleg hängt an einem Vorgang und nimmt dessen Mandanten, jede lesende Abfrage trägt den Filter, das Protokoll bleibt getrennt, wenn das Dokument geht. `BelegeAmVorgang` legt die Belege in die Einzelheiten eines Vorgangs.
- **Muster 6 behält den Auftrag des Geräts** (`auftrag`) an jeder Auslesung, dieselbe Nummer steht im Protokoll des Geräts, und verweist für ein Foto auf `bilder`.
- **Die Seiten der Muster 2 und 6 teilen wie die Liste**: ab 900 Pixeln nebeneinander, darunter als Blatt, jede Zeile per Tastatur wählbar.
- **Deutsche Inhalte der Vorlage tragen echte Umlaute**, in Kommentaren, Sätzen und JSX-Text; Namen im Code bleiben ASCII. Der Selbsttest prüft auch Vorlage und Muster.
- **`--build` sagt, dass die Designprüfung lief**, über wie viele Dateien, auch ohne Befund. Die englische Ausgabe zeigt `<device>` statt `<gerät>`.
- Am Orin am 26.09.2026 eine Probe aus der Vorlage mit den Mustern 2 und 6, im Teststand: für ein Konto freigegeben, stand eine Auslesung als dieser Mensch mit seinem Namen und demselben Auftrag wie an der Auslesung im Protokoll des Geräts, sechs von sechs Feldern in 11 Sekunden. Ohne Namen stand der Aufruf ohne Menschen da; ein Name, dem die App nicht freigegeben ist, wurde mit 400 abgewiesen und hinterließ keine Zeile.

## 0.39.0 (2026-09-26)

Kontrakt: bis 6

- **`--contract` sagt, was das Auslesen antwortet.** Ein Gerät ab dem 26.09.2026 nennt im Kontrakt unter `auslesen` die Antwort von `document/extract-structured` als Schema; `--contract` gibt jedes Feld mit Typ und Beschreibung aus und die Sätze daneben, `--json` das ganze Schema mit Anfrage und Fehlschlag. `data` ist ein Objekt oder null und nicht gegen das Schema der App geprüft. Ein Gerät ohne den Abschnitt bekommt hier keinen.
- **`--contract` sagt, wie ein Bild an ein Modell geht.** Unter `bilder` steht, wie eine App ein Foto über `llm/chat` selbst einem Bildmodell gibt; `--contract` gibt die Sätze wörtlich aus.
- **`app-professional.md` verweist auf beide Abschnitte** statt zu sagen, kein Weg gebe einem Modell ein Bild. Dazu die Messung vom 26.09.2026 am Orin an einem Tankbeleg als Foto: ein Bildmodell sechs von sechs Feldern, die Texterkennung fünf, ein anderes Bildmodell zwei. Für Fotos nennt die App das Modell selbst und misst beide Wege.

## 0.38.0 (2026-09-26)

Kontrakt: bis 6

- **Das Gerüst einer App hält seine Spalten.** Ein Titel mit 120 Zeichen schob die Tabelle der Liste bei 1280 Pixeln auf 1309 Pixel in einem Kasten von 860, und die Spalte Stand lag draußen. Jetzt bekommt der Titel zwei Zeilen, Name und Datum brechen um, und die Seite mit Liste und Einzelheiten bekommt mehr als die Lesebreite. Gemessen von 900 bis 1920 Pixeln: keine Tabelle rollt seitwärts.
- **Liste und Einzelheiten stehen ab 900 Pixeln nebeneinander**, die Einzelheiten laufen mit; darunter öffnen sie sich als Blatt von unten. Vorher standen sie unter der Liste, und bei 200 Zeilen sah niemand, dass ein Klick etwas getan hatte.
- **Jede Zeile ist per Tastatur wählbar**: der Titel ist ein Knopf, Tab führt hin, Eingabe wählt, die Pfeile gehen eine Zeile weiter. Die gewählte Zeile trägt `aria-current` und einen Balken in der Textfarbe.
- **Ein wartender Vorgang sagt, wer entscheidet und seit wann.** Das Backend gibt jedem wartenden Vorgang `entscheidet` mit, aus derselben `regel`, mit der der Lauf startete: alle mit Zugang, alle außer dem Einreicher, oder die Konten des Musters Mandanten. `wartet` ist nicht mehr der blasseste Stand.
- **Das Formular hat an jedem Feld ein Label** und sagt daneben, ob das Feld sein muss. Der Knopf ist nicht mehr grau ohne Grund: ein Klick mit leerem Titel sagt am Feld, was fehlt, und setzt den Fokus dorthin.
- **Laden, Fehler und leer sind Zustände mit Handlung.** Die Liste lädt in ihrer eigenen Form, ein Fehler trägt „Erneut versuchen“, eine leere Liste bietet den ersten Vorgang oder den Weg zurück zu allen an.
- **Der Stand hält 4,5:1 in beiden Themen.** Das Wort steht in der Textfarbe, Blau und Rot sitzen an einem Zeichen daneben. Als Text kam das Blau der Bibliothek im hellen Thema auf 3,22:1, das Rot auf 3,48:1.
- **Recharts kommt nicht mehr in jede App.** `memo` gilt dem Bau als rein, so fallen die Diagramme aus dem Bündel, solange keine Seite eines zeigt: 408 statt 690 KB.
- **Der Selbsttest baut das Gerüst und misst es in Chromium bei 1280 Pixeln**, mit 200 Zeilen und einem Titel von 125 Zeichen: keine Spalte draußen, Einzelheiten im Fenster, jede Zeile ein Knopf, der Stand mindestens 4,5:1, kein Recharts im Bündel. `design-system.de.md` nennt die Regeln in sieben Zeilen.

## 0.37.0 (2026-09-26)

Kontrakt: bis 6

- **`/app` lädt für eine Fach-App halb so viel.** Befehl, `CLAUDE.md`, Persona und das Wissen, das eine Fach-App mit Belegen und Mandanten liest, kamen auf rund 31.000 Tokens, ein Zehntel davon doppelt. Jetzt sind es unter 15.000 in beiden Sprachen, gemessen wie `wc -w` mal 1,4, und der Selbsttest hält diese Linie. Der Befehl sagt für jede Datei, wann ihr Moment kommt; `extensions.md`, `security.md` und `live-knowledge.md` gehören nicht mehr dazu, `CLAUDE.md` trägt die Regeln, die sie beigetragen hätten.
- **`app.md` ist geteilt in Kern und Fachteil.** `app-professional.md` hält Mandanten, Freigaben mit vier Augen, das Auslesen von Dokumenten und Fachstandards und wird nur bei Mandanten, Belegen oder einem Exportformat gelesen.
- **Jedes Thema hat eine Heimat.** Eingespielt ist nicht sichtbar, die Freigabe je Stand, die getrennten Datenbanken von Test und live und Compose ohne Arasul stehen in `deploy.md`; die Anmeldung mit ihren Kopfzeilen, der Kreis der Entscheider und `arasul.json` in `platform-services.md`; dauerhafte Daten und der Lebenslauf in `app.md`; das Auslesen mit den Messwerten vom 25.09.2026 und die Entscheidungen des Mandantenmusters in `app-professional.md`; das Aussehen in `design-system.md`, die Geschichte der `design.css` einmal. Die Sicherung ist nach `maintenance-flow.md` gezogen, der Weg für fremde Werkzeuge nach `extensions.md`, die Fehler der Schnittstelle nach `diagnostics.md`.
- **Die Muster tragen ihr Blatt neben ihrem Code.** `.ara/templates/app-patterns/<muster>/README.de.md` sagt, was du klärst, was das Gerät erreichen muss und was geprüft ist; `app-patterns.md` ist der Überblick, und gelesen wird nur das Blatt des Musters, das der Plan nimmt.
- **`design-system.md` nennt keine Zahlen mehr.** Seine Zahlen zu Dateien, Primitiven, Mustern und Abhängigkeiten waren veraltet, der Spiegel von 0.36.0 trägt 71 Dateien und 15 Abhängigkeiten; was die aktuelle Fassung trägt, sagt `marken.json`. Der Wächter und seine Befunde stehen in `design-guard.md`.
- **Die Werkzeugtabelle in `CLAUDE.md` hat eine Zeile je Werkzeug**, die Schalter stehen in den Verfahren.
- **Englische Verweise zeigen auf englische Abschnittstitel**, und der Selbsttest prüft jeden Verweis der Form `datei.md`, „Titel" gegen die Überschriften in der Sprache des Blattes, das verweist.

## 0.36.0 (2026-09-26)

Kontrakt: bis 6

- **Mandanten sind ein Muster mit Code, keine Prosa.** Muster 7 unter `.ara/templates/app-patterns/clients/` ordnet Konten Mandanten zu, am Namen aus der Kopfzeile der Anmeldung, setzt den Filter `nurZugeordnete` in jede Abfrage der Ablage, beantwortet einen fremden Vorgang mit 404, öffnet die Verwaltungsseite nur der Rolle, die der Kontrakt unter `freigaben.rollen` und `koepfe.rollen` nennt, und gibt dem Gerät die Regel für eine Freigabe: vier Augen, die Entscheider aus der Zuordnung. Eine Entscheidung von jemandem, der nicht mehr zuständig ist, zählt beim Nachziehen nicht. Der Selbsttest lässt es mit zwei Konten und zwei Mandanten gegen ein Gerät laufen, dessen Rollen anders heißen. `app.md` verweist darauf, statt es auf rund 600 Wörtern zu beschreiben; ein Agent, der es aus der Beschreibung entwarf, baute es jedes Mal anders.
- **Der Kern der Vorlage trägt es**: `regel` darf asynchron antworten und mit einem Satz statt einer Regel, dann startet kein Lauf; `zustaendig` prüft eine Entscheidung beim Nachziehen; `einreichen` gibt weitere Felder an die Ablage weiter; `holen` liest einen Vorgang.
- **Modellarbeit einer App läuft über einen Flow oder über das Auslesen eines Dokuments.** `app.md` sagt das in einem Satz, `platform-services.md` nennt den Chat nicht mehr als Weg für das Backend einer App.

## 0.35.0 (2026-09-26)

Kontrakt: bis 6

- **Das Kit sagt die Härtung an und lässt sie abwählen.** Bevor der Installer läuft, sagt `device.mjs --install arasul` in einem Satz, was die Härtung tut: SSH wandert auf den Port, den das geholte Artefakt in `scripts/security/haerten.sh` nennt, danach kommt nur noch ein Schlüssel herein, eine Firewall geht hoch. Die nächsten Schritte sagen dasselbe, bevor jemand installiert. Mit `--keep-ssh` bekommt der Installer `ENABLE_SSH_HARDENING=false` und `ENABLE_FIREWALL=false`, SSH bleibt auf seinem Port mit seiner Anmeldung, die Schlüsselprobe entfällt, und die ausgelassene Härtung steht als Entscheidung im Verlauf, nicht unter „Was der Installer nicht konnte". Am Orin lag SSH nach einem Durchlauf sieben Minuten auf dem neuen Port, ohne Vorwarnung; ein Kunde, dessen andere Dienste Port 22, die Anmeldung mit Passwort oder offene Ports brauchen, verlor so den Zugang.
- **Das Standardmodell kommt im Hintergrund, und das Kit sagt es.** Der Installer holt es seit dem 25.09.2026 selbst und sagt es in einer Zeile. Bis 0.34.0 sagte das Kit zwölf Zeilen darunter, auf einem frischen Gerät liege kein Modell, und schickte den Menschen für einen zweiten Download in die Oberfläche. Jetzt liest es die Zeile und nennt Modell und Fortschritt, oder sagt, dass der Installer keines geholt oder nichts gesagt hat.
- **`mirror.mjs --read` nimmt Pfade mit `docs/` davor**, so wie das Gerät seine Anleitungen nennt, etwa `docs/features/FIRMENORDNER.md`.

## 0.34.0 (2026-09-25)

Kontrakt: bis 6

- **Vor der Härtung prüft das Kit, dass ein Schlüssel hereinkommt.** Der Installer härtet SSH so, dass danach nur noch ein Schlüssel hereinkommt. Wer bisher mit Passwort aufs Gerät kam, sperrte sich mit der Installation aus. Jetzt versucht `device.mjs --install arasul` zuerst eine eigene Verbindung, die nichts als den Schlüssel zulässt und nicht auf einer offenen Sitzung mitfährt, und hält mit einem Satz an, wenn das nicht geht, bevor irgendetwas aufs Gerät geht. Läuft das Kit am Gerät selbst, entfällt die Prüfung. Der Selbsttest spielt das an einem Gerät durch, das nur ein Passwort annimmt.
- **Das README nennt einen kostenlosen Token je Konto**, nicht mehr fünf je Partner, wie am 28.08.2026 beschlossen.

## 0.33.0 (2026-09-25)

Kontrakt: bis 6

- **Das Kit folgt einem geänderten SSH-Port.** Seit dem 25.09.2026 härtet der Installer SSH mit `sudo -n`, und gelingt das, liegt SSH danach auf einem anderen Port. Der Installer sagt es in der Zeile `ARASUL_SSH_PORT=<port>`. Bis 0.32.0 legte das Kit nur seine Warnung unter „Was der Installer nicht konnte" ab, klopfte für die zweite Prüfung, den Kit-Schlüssel und die Freischaltung auf den alten Port und schrieb den alten Port in die Akte: der nächste Befehl stand vor einer Wand. Jetzt liest `device.mjs --install arasul` die Zeile, verbindet sich ab da über den neuen Port, schreibt ihn als `ssh_port` in die Akte und nennt alten und neuen Port im Verlauf. Der Selbsttest schickt genau diese Zeile durch die Ausgabe des Installers und eine Geräteakte.

## 0.32.0 (2026-09-25)

Kontrakt: bis 6

- **Die Vorlage legt ihre Daten in die Datenbank des Geräts.** Seit Kontrakt 5 gibt das Gerät jeder App mit Backend je Stand eine eigene PostgreSQL, und seit dem 25.09.2026 sagt der Kontrakt unter `daten`, dass sie der einzige Ort ist, der ein Einspielen überlebt. Die Vorlage schrieb bis 0.31.0 in eine SQLite-Datei im Container, die das nächste Einspielen löschte, und das Wissen riet, keine andere Ablage zu erfinden. Jetzt liest `backend/ablage/db.mjs` den Namen aus `arasul.json` und öffnet die Datenbank des Geräts über `pg`; ohne Gerät nimmt sie SQLite, mit demselben SQL, und die Route `lage` des Backends sagt, ob bleibt, was sie ablegt. Das Muster Dokumente legt die Bytes in dieselbe Datenbank. Gemessen am 25.09.2026 am Orin: nach dem Einspielen der nächsten Fassung lagen Belege und Protokoll noch da, eine Datei im Container war weg, der Livestand begann mit einer eigenen, leeren Datenbank.
- **`arasul.json` trägt, was einer Fach-App fehlte**: die Namen der Kopfzeilen für Benutzer und Rolle, den Weg zum Auslesen eines Dokuments, ob ein Lauf Einreicher und Regel annimmt, und was der Kontrakt unter `daten` sagt. Kein Kopfzeilenname und kein Dokumentweg steht mehr im Quelltext der Vorlage oder eines Musters; der Selbsttest hält beide daran.
- **Freigaben mit vier Augen und benannten Entscheidern.** Die Vorlage schickt den Einreicher mit, sobald das Gerät ihn annimmt, und ihr Kern kann eine Regel setzen (`ohne_einreicher`, `entscheider`), aber nur an einem Gerät, dessen Kontrakt `freigaben` nennt; ein älteres Gerät bekommt die Felder nicht. In die Freigabeanfrage gehen nur noch Verweise, die Nummer des Vorgangs und der Einreicher, kein Titel und kein Text.
- **Neues Muster 6, Dokument auslesen**, unter `.ara/templates/app-patterns/extract/`: ein Beleg geht an das Gerät, Felder kommen zurück, die App prüft sie gegen das Schema und eigene Regeln, jede Auslesung ist eine Zeile in einem Protokoll, das nur anwächst. Gemessen am 25.09.2026 am Orin: ein erfundener Beleg als PDF sechs von sechs Feldern in 35 Sekunden, eine erfundene Tankquittung als Foto über die Texterkennung des Geräts sechs von sechs Feldern in 13 Sekunden.
- **Das Wissen führt durch eine Fach-App.** `app.md` hat einen Abschnitt zu dauerhaften Daten, zur Sichtbarkeit innerhalb einer App (eine Zuordnung von Konten zu Mandanten am Kopfzeilennamen ist erlaubt und keine zweite Anmeldung), zu Freigaben in einer Fach-App, zu Fotos, gescannten PDFs, Bildmodellen und dem Feld `modelle`, und zu Fachstandards wie DATEV-EXTF, SKR03 und GoBD, die aus ihrer Primärquelle mit Abrufdatum kommen. Leistungsbeschreibung und Endkundenbedingungen sagen jetzt: ein Konto je Person, Freigabe je App, eine Trennung nach Mandanten nur, wenn die Beschreibung der App sie nennt.
- **Die Anleitungen am Gerät, ohne Token.** `node .ara/tools/mirror.mjs --docs --device <gerät>` listet sie aus dem Ordner, aus dem die laufende Plattform gestartet wurde, `--read <pfad>` gibt eine davon aus. Der Hinweis nach `--deploy` und das Wissen zeigen dorthin statt auf einen Spiegel, den es nicht gibt.
- **Kleinere Funde aus dem Fremdtest vom 25.09.2026:** `--status` gibt die Stände lesbar aus statt rohes JSON; nach dem zweiten Einspielen sagt `--deploy`, dass Freigaben bleiben, statt wieder „Gesehen hat es noch niemand“; `--build` verlangt einen aktiven Plan (`--no-plan` für den bewussten Bau ohne); der Zweig Unternehmen markiert die weggeräumten Dateien mit `skip-worktree`, und der Klon bleibt sauber; der Selbsttest lässt sich mit `ARA_SELFTEST_ONLY` auf einzelne Prüfungen einschränken, und das README nennt, wie lange der ganze Lauf dauert.
- `drittlizenzen.md` führt die Fassung von ollama mit Stand und Quelle.

## 0.31.0 (2026-09-25)

Kontrakt: bis 6

- **Kein Schlüssel auf dem Bildschirm während einer Installation, auch kein fetter.** Der Installer druckt den Kit-Schlüssel mit einem Steuerzeichen für Fettdruck direkt davor, und die Maske griff nicht: der Schlüssel stand im Klartext zwei Zeilen unter dem Satz, dass sein Klartext nicht angezeigt wird. Farb- und Cursorzeichen kommen jetzt vor dem Maskieren heraus, auch wenn ein Zeichen in zwei Stücken des Stroms ankommt. Gemessen am 25.09.2026 am Orin mit dem Erstausgabe-Skript des Produkts und einem gestempelten Scheinschlüssel: 0.30.0 zeigte ihn, 0.31.0 zeigt `aras_…`.
- **Nach einer Installation gilt genau ein Kit-Schlüssel.** Der Installer legt einen eigenen an, und das Kit legte bisher einen zweiten daneben und ließ den ersten gültig und ungenutzt liegen. Jetzt merkt sich das Kit den des Installers, ohne ihn zu zeigen, legt seinen eigenen auf den Namen des Partners an, widerruft den des Installers über dessen Präfix und zählt danach am Gerät nach. Kann es keinen eigenen anlegen, übernimmt es den des Installers. Gemessen am 25.09.2026 am Orin mit zwei gestempelten Schlüsseln: der des Installers widerrufen, der des Kits gültig, danach beide wieder widerrufen.
- **Der Actions-Runner von GitHub gilt nicht mehr als Rest von Arasul.** Sein Dienst trägt den Namen des Repos, und eine Installation brauchte seinetwegen `--despite-traces`.
- **Der Bericht nennt den Spiegel, der im selben Lauf geholt wurde**, und liest den Verifikationsstand daraus, statt zu sagen, es gebe keinen Spiegel.
- **Das Wissen sagt, wie das Standardmodell aufs Gerät kommt und wie lange das dauert**: in der Oberfläche, auf der Seite der Modelle, den Standard der Kurzliste; nicht mit einem Pull auf der Befehlszeile des Containers. Gemessen am Orin am 25.09.2026: rund 40 Minuten für 14,25 GB bei rund 6 MB/s, die erste Antwort nach 12 Sekunden. `/device` nennt den Schritt nach einer Installation.

## 0.30.0 (2026-09-25)

Kontrakt: bis 6

- **Das Kit schaltet das Gerät frei.** Ein gekaufter Token ist zugleich der Lizenzcode. Nach `--install arasul` holt das Werkzeug den Fingerabdruck vom Gerät mit `lizenz-geraet.sh fingerabdruck`, tauscht Token und Fingerabdruck bei `POST https://www.arasul.de/api/license/issue` gegen eine an dieses Gerät gebundene Lizenz, spielt sie mit `lizenz-geraet.sh einspielen` über die Standardeingabe ein und liest Stufe und Grenzen mit `status` zurück. Die Stufe landet in der Akte unter `license`, der Vorgang in ihrem Protokoll. Weder Token noch Lizenz stehen auf dem Bildschirm, in der Akte, im JSON oder als Argument am Gerät.
- **Ein kostenloser Token endet ohne Fehler auf community**, mit einem Satz dazu, was community heißt, den Grenzen, die das Gerät meldet, und dem Weg zu einem gekauften Code. Was das Portal ablehnt (`token_unbekannt`, `anderes_geraet`, `zu_viele_anfragen`, `dienst_aus`), kommt mit dem Weg heraus zurück, den der Kontrakt der Website nennt.
- **`--license --name <gerät>` schaltet ein Gerät frei, das schon läuft**, mit dem hinterlegten Token oder mit einem Code über die Leitung (`--pipe`), der nicht abgelegt wird. Ohne `--name` bleibt `--licence` der Kaufweg. `/device` nennt den Schritt, wenn Arasul läuft und die Akte keine Stufe oder community trägt.
- **Kein Preis mehr im Kit.** Was weitere Geräte und der kommerzielle Einsatz kosten, steht auf der Seite unter arasul.de, nicht im Werkzeug, im Wissen oder in den Befehlen. Das Wissen sagt, was community darf (3 Konten, 3 Apps) und dass die gekaufte Lizenz ohne Grenzen ist.

## 0.29.0 (2026-09-22)

Kontrakt: bis 6

- **Die Brücke kennt die Wurzel des Geräts.** Seit dem 22.09.2026 führt ein Gerät eine eigene Wurzel, Ebene 0 mit der Art `wurzel`, und nennt sie jedem aktiven Menschen zuerst in seiner Ordnerliste, mit leerem Pfad und dem Recht, das aus der Rolle folgt: jeder liest, Administratoren schreiben, kein Recht je Person. `sync` und `status` erkennen sie an Ebene und Art und an nichts anderem, nehmen ihre Kennung aus der Antwort, `firma` am gemessenen Gerät, und legen diesen Raum oben in den Baum, die Räume der Ebene 1 und 2 darunter an ihre echte Stelle. Die Brücke von 0.28.0 nannte diese Wurzel eine Form, die sie nicht kennt, und glich nichts ab. Ein Ordner der Ebene 1 mit der Kennung `wurzel`, wie ihn 0.28.0 als Wurzel anlegte, ist heute ein Ordner der Ebene 1 und landet unter seinem Namen. Ebene 0 mit einer anderen Art wird benannt und nicht angelegt.
- **`deploy` nimmt die Wurzel, die das Gerät nennt, und legt nur dann eine an, wenn das Gerät keine führt**: Kennung `firma`, der Name des Hauses, Art `wurzel`, Ebene 0, die Form, die auch die Oberfläche des Geräts vorschlägt, mit einer Sitzung, die genau für diese Anfragen geliehen ist. Ein Recht je Person wird darauf nicht vergeben. Führt das Gerät eine Wurzel und nennt sie diesem Menschen nicht, wird das gesagt und nichts angelegt: 0.28.0 legte einen zweiten Raum `wurzel` neben die Wurzel des Geräts, diese Fassung nie. Ein Gerät, das die Art `wurzel` nicht annimmt, wird als eines von vor dem 22.09.2026 benannt, und an ihrer Stelle wird nichts ausgerollt.
- **`Fatal: Authentication` vom Klienten bekommt einen Satz mehr**, in `deploy` und in `sync`: der Dateidienst hat für diesen Menschen kein Passwort, weil das Gerät ein Passwort beim Setzen in den Dienst spiegelt, ein Konto, dessen Passwort vor dem Einschalten des Firmenordners gesetzt wurde, kommt also erst nach einem Passwortwechsel hinein. Gemessen am 22.09.2026 mit einem Passwort, das der Dienst nicht kannte.
- Gemessen am 22.09.2026 an einem Gerät, das seine Wurzel `firma` führt, aus einer Testwurzel mit zwei Wegwerf-Konten: `--deploy` als Administrator nahm diese Wurzel, legte nichts an, danach lagen alle 16 Dateien im Raum und das Gerät führte weiter genau eine Wurzel; ein Mitarbeiter mit `lesen` auf der Wurzel nach Rolle und `schreiben` auf einem Ordner der Ebene 2 bekam aus einem leeren Ordner die Wurzel oben, den Ordner an seiner Stelle, die Kette darüber lokal angelegt und `sicht.md` vom Gerät; Claude Code, zwei Ebenen tiefer gestartet, lud die `.claude/CLAUDE.md` der Wurzel und ihre Skills, und der Skill `arasul` ließ `arasul.mjs apps` gegen das Gerät laufen.

## 0.28.0 (2026-09-22)

Kontrakt: bis 6

- **Die Wurzel geht aufs Gerät und lebt dort.** `node .ara/tools/root.mjs --path <wurzel> --deploy` übergibt an die Brücke der Wurzel, `arasul.mjs deploy`: zuerst läuft das Prüfskript der Wurzel, und ein Befund hält alles an, der Raum der Wurzel wird in dem gesucht, was das Gerät diesem Menschen freigibt, und fehlt er, wird er als Administrator angelegt, als geteilter Ordner der Ebene 1 mit der Kennung `wurzel`, bis das Gerät die Art kennt, mit einer Sitzung, die genau für diese Anfragen geliehen und danach beendet wird, und das Recht `schreiben` darauf bekommt, wer ihn angelegt hat. Dann geht der Baum über den Kommandozeilen-Klienten des Dateidienstes in den Raum, und der Raum kommt in einen Wegwerfordner wieder herunter, als Beweis: `deploy` sagt, wie viele Dateien gingen, wie viele im Raum liegen und welche nicht ankamen. `settings.json`, Hooks, `.git`, `node_modules`, `.DS_Store`, die Journaldatei des Klienten, `apps/`, `sicht.md` und die Räume, die das Gerät einzeln freigibt, gehen nie mit. Eine Wurzel aus einem älteren Kit bekommt zuerst die Brücke des Kits, weil die alte kein `deploy` kennt.
- **`sync` legt den Raum der Wurzel oben in den Baum**, nicht in einen Ordner darunter, und die Räume der Ebene 1 und 2 darunter an ihre echte Stelle, wie bisher. Ein Raum der Ebene 1 gilt als die Wurzel an der Art `wurzel`, wo das Gerät eine nennt, sonst an der Kennung `wurzel`. Der Abgleich der Wurzel selbst lässt die Namen der anderen Räume, `apps` und `sicht.md` in jeder Tiefe draußen, weil der Klient kein Muster oben im Baum verankert: gemessen, ein Name mit führendem Schrägstrich in der Liste hielt nichts draußen, und im Quelltext des Klienten nachgelesen. Ein leerer Ordner mit `arasul.mjs` allein wird mit `login` und `sync` die Wurzel: die Datei, die den Anfang macht, tritt beiseite, bevor der Klient läuft, weil der Raum die des Hauses trägt und der Klient zwei Fassungen nicht zusammenführen kann, er behielt beide und nannte die zweite eine Konfliktkopie. `sync` und `status` zählen jetzt auch diese Schreibweise eines Konflikts.
- **`sync` schreibt `sicht.md`**, die Sicht dieses Menschen, oben in die Wurzel: den Dateidienst, jeden Ordner mit Ebene, Recht und letztem Abgleich, was am Abgleich vorbeigeht, wie das Gerät es sagt, und die zugewiesenen Apps mit ihren Routen. Das Gerät liefert sie selbst, sobald es auf der Route `sicht` unter der Route des Firmenordners antwortet; bis dahin schreibt das Werkzeug das Blatt aus dem, was das Gerät über Ordner und Apps sagt, und sagt es. Je Mensch, nie abgeglichen, von der `.gitignore` der Wurzel ausgelassen.
- Gemessen am 22.09.2026 an einem Gerät, aus einer Testwurzel mit zwei Wegwerf-Konten: nach `--deploy` lag das Gerüst im Raum `wurzel`, alle 16 Dateien und nichts von diesem Rechner, geprüft mit einem Herunterladen ohne jede Liste; ein zweites Konto mit `lesen` auf dem Raum und `schreiben` auf einem Ordner der Ebene 2 bekam aus einem leeren Ordner die Wurzel oben, den Ordner an seiner Stelle und die Kette darüber lokal angelegt; Claude Code, zwei Ebenen tiefer gestartet, lud die `.claude/CLAUDE.md` der Wurzel und ihre Skills, und ein Aufruf des Skills `arasul` ließ `arasul.mjs apps` gegen das Gerät laufen.

## 0.27.0 (2026-09-22)

Kontrakt: bis 6

- Das CLI der Wurzel gleicht den Firmenordner ab. `node arasul.mjs sync` fragt mit dem Ausweis `GET /api/firmenordner`, bekommt die Adresse des Dateidienstes, den Namen des Menschen dort und je Ordner Kennung, Ebene, Eltern, Pfad und Recht, und legt jeden freigegebenen Ordner an seine echte Stelle im Baum: einen Ordner der Ebene 1 als Raum, der nach seiner Kennung heißt, einen der Ebene 2 über den Raum `Shares` mit `--remote-folder`, und die Kette darüber lokal, auch wo der Mensch auf dem Elternordner kein Recht hat. Das Abgleichen tut der Kommandozeilen-Klient des Dateidienstes aus dem Desktop-Paket des Herstellers, der entpackt läuft; `--client` nennt, wo er liegt. Was eine Maschine macht, was zu diesem Rechner gehört (`.claude/hooks/`, `settings.json`) und was der Klient selbst schreibt, bleibt draußen, seine eigene Journaldatei eingeschlossen, ohne die er Konflikte an sich selbst meldet. `503` vom Gerät heißt, dass dort kein Dateidienst läuft, und wird nie für eine leere Ordnerliste genommen. Konflikte und Symlinks werden aus dem Baum gezählt und benannt, und beide machen `sync` und `status` rot.
- `node arasul.mjs status` sagt je Ordner, wann zuletzt abgeglichen wurde, ob es durchging und wie viele Konflikte und nicht abgeglichene Symlinks darin liegen, dazu wie bisher Gerät, Ausweis und Vorschläge. Der Stand liegt neben dem Ausweis in `firmenordner.json`, nach Wurzel geschlüsselt, und trägt kein Geheimnis.
- Die Anmeldung mit Passwort behält keine Sitzung mehr. Sie benutzt die Sitzung für genau eine Anfrage, `POST /api/ausweise`, und legt nur den Ausweis ab, den das Gerät dort ausstellt: eine Sitzung hat ein Ende und trägt alles, was der Mensch darf, ein Ausweis sagt, wer jemand ist, und öffnet keine Verwaltung. `--credential-name` sagt, unter welchem Namen das Gerät ihn führt, sonst der Name dieses Rechners; ein Name, den es schon gibt, wird gesagt, und nichts wird abgelegt. Das Passwort geht dem Klienten des Dateidienstes in dessen Umgebungsvariablen mit und nie als Argument, und abgelegt wird es nirgends.

## 0.26.0 (2026-09-22)

Kontrakt: bis 6

- Das Kit versteht Kontraktfassung 6. Eine App nennt im Manifest die Routen, die sie einem Agenten anbietet (`agent`): das Kit liest das Feld, reicht es unverändert an das Gerät weiter und hält jede Route, die es nennt, gegen den Quelltext des Backends. Bisher bekam ein Gerät mit Fassung 6 den Satz, was dem Kit fehlt, und es ließ sich nichts darauf einspielen, ganz gleich, wie die App aussah.
- **Die Quelle der Form ist das Schema des Geräts.** Was das Gerät mit seinen Worten bereits abgewiesen hat, sagt `--check` nicht ein zweites Mal in den Worten des Kits. Übrig bleibt, was kein Schema trägt und was über den Aufruf entscheidet: `writes` bei einer Methode, die etwas ändert, dieselbe Route zweimal. Diese Lesung ist die des CLI in der Wurzel, und eine Route, die sie nicht annimmt, ruft das CLI nicht auf.
- Die Suche nach einer Route im Backend findet einen Pfad auch, wenn er in einem regulären Ausdruck steht (`/^\/journal$/`), nicht nur in Anführungszeichen. Ein Backend mit einer Tabelle von Mustern bekam bisher den Befund, seine Route gebe es nicht.
- Gemessen gegen ein Gerät mit Kontraktfassung 6: der Kontrakt liest sich mit Rückgabe 0, die Prüfung einer App mit dem Feld endet ohne Befund, und eine ohne das Feld endet wie zuvor.

## 0.25.0 (2026-09-21)

Kontrakt: bis 5

- Die Wurzel trägt eine Brücke zu den Apps eines Geräts: `arasul.mjs` neben `.claude/`, eine Datei, die mit Node allein läuft. `login` hält einen Ausweis in `~/.config/arasul/credentials.json` (0600, je Gerät ein Eintrag mit Adresse und Token; solange das Gerät keine Token ausstellt, mit Name und Passwort, die Sitzung wird gehalten und weder das Passwort noch etwas davon abgelegt oder je gezeigt), zeigt die Vorschläge für Hooks und Regeln der Wurzel und jedes Ordners der Ebene 2, gibt sie einzeln mit ihrer Prüfsumme frei und sagt, wo jeder Ort auf diesem Rechner liegt. `apps` listet die zugewiesenen Apps mit ihren Routen und schreibt `apps/<id>/APP.md`, `call <app> <route>` ruft nur Routen auf, die die App in ihrem Feld `agent` nennt, und eine, die etwas ändert, braucht `--write`. `sync` und `status` sagen, dass der Dienst für Firmenwissen noch nicht feststeht. Ein Gerät mit eigenem Zertifikat wird einmal mit `--insecure` festgehalten, die Prüfung wird nie abgeschaltet. Der Skill `arasul` in der Wurzel sagt dem Agenten, wie er es nutzt. Kein MCP-Server, kein Dateizugriff für Apps: der Rückweg geht über den Agenten.
- Der Vorschlag der Wurzel erlaubt `apps` und die lesende Form von `call` ohne Rückfrage und hält `call ... --write` unter der neuen Seite `ask` zurück. Gemessen mit `claude -p` 2.1.278: die lesenden Aufrufe liefen, der schreibende wurde zurückgehalten.
- **Behoben:** eine Regel für einen Shell-Befehl im Vorschlag trug `//` vor dem Pfad, die Schreibweise der Leseregeln, und passte nie auf einen Befehl. Die Regel für das Prüfskript der Wurzel wirkte in 0.24.0 nicht. Sie steht jetzt mit dem Pfad, wie er getippt wird. Eine mit 0.24.0 angemeldete Wurzel zeigt den Vorschlag als geändert und will die Freigabe neu.
- Das App-Gerüst trägt das Feld `agent` in `app.json` und beantwortet die Route `agent` damit, samt Kennung, Name und Version. Der Bau legt eine Kopie der `app.json` neben das Backend. `app.mjs --check` und `--deploy` halten das Feld gegen die App: seine Form, und dass jede Route, die es nennt, im Backend steht. **Ein Gerät, dessen Schema für `app.json` das Feld nicht kennt, weist das Paket ab**, und `--check` sagt es.
- Das Prüfskript der Wurzel kennt den Ordner `apps/` und liest `arasul.mjs` nicht auf Felder mit Werten. Ein Haus kann keinen Ordner der Ebene 1 `apps` nennen.
- `root.mjs --enroll` und `arasul.mjs login` legen dieselben Dateien an und nehmen die Freigabe des anderen zurück, der Selbsttest hält sie zusammen.

## 0.24.0 (2026-09-21)

Kontrakt: bis 5

- `/root` legt ein Gerüst an, keine Arbeitsweise. Ohne Schalter trägt die Wurzel `.claude/CLAUDE.md` mit den Regeln, `.claude/skills/` (place, where-things-go) und `.claude/agents/` (place-reader, root-checker), die Liste der Orte, das Prüfskript und die Ordner der Ebene 1, die das Haus mit `--folders` oder im Interview nennt. Das Kit bringt keine eigenen mit. Alles aus 0.23.0, was Arbeit steuert, `company/`, `roadmap/` mit dem Kartenstapel, `experiments/`, `customers/`, `templates/`, `archive/`, das Kartenwerkzeug und sein Skill, ist jetzt ein Zusatz: `--method` legt ihn mit dem Gerüst aus oder in eine bestehende Wurzel, hängt seine Regeln an und überschreibt nichts. Seine Prüfungen laufen unverändert weiter. Das Gerüst liegt unter `.ara/templates/root/`, der Zusatz unter `.ara/templates/root-method/`.
- Nichts im angelegten Baum läuft von selbst. Es liegt keine `settings.json` darin und kein scharfer Hook. Der Grenz-Hook und die Erlaubnisregeln liegen in `.claude/proposal/` als Vorschlag. `--enroll` zeigt, was in die eigenen Einstellungen des Nutzers käme, dazu eine Prüfsumme über Vorschlag und Hook, `--enroll --consent <prüfsumme>` schreibt es, `--unenroll` nimmt genau das zurück. Der Hook, der läuft, ist eine Kopie neben den Einstellungen, eine Änderung im Baum wirkt also erst nach neuer Zustimmung, und `--show` sagt, dass der Vorschlag sich geändert hat. Der Hook wirkt nur in einer Sitzung, die in der Wurzel oder darunter gestartet ist, nicht in einem Ort und nicht anderswo, denn angemeldet hängt er vor jeder Sitzung auf dem Rechner. Das Einloggen an einem Gerät, der Abgleich und das Abfragen von Apps gehören nicht dazu, das bleibt beim CLI der Wurzel.
- Das Prüfskript hat 17 Prüfungen. Neu: keine `settings.json` im Baum (14), Vertrauliches nach Muster in der Wurzel und in Ebene 1 (15), Verweise nur nach oben, kein Nachbar und kein Inhalt eines Ordners in einer Regel der Wurzel (16), kein `.git`, das die Liste nicht nennt, und kein Quelltextbaum im Baum (17). Einzelne Skripte sind überall erlaubt und kein Befund. Ein Ordner, der den Namen eines Ortes ohne lokalen Pfad trägt, gilt als seine Kopie (11).
- Ein unbekannter Schalter von `root.mjs` wird gemeldet und hält das Werkzeug an, ebenso ein loses Argument und eine unbekannte `--language`. `--lang` wurde früher überlesen, und die Wurzel kam in der Sprache des Profils heraus.
- Die Vorzeigefassung folgt dem Gerüst: zwei Ordner der Ebene 1 und nichts, das von selbst läuft, und sie kommt mit der Methode.
- Gemessen in einer echten Sitzung, `claude -p` 2.1.278 mit einer Einstellungsdatei über `--settings`: eine Sitzung eine Ebene unter der Wurzel lädt Regeln, Skills und Agents der Wurzel, mit und ohne `.git`. Die Tilde in `additionalDirectories` wird aufgelöst. Mit Zustimmung hält der Hook ein Schreiben in einen geschlossenen Ort über Werkzeug und Shell an, von der Ebene darunter und aus der Wurzel, und lässt eine Sitzung im Ort in Ruhe. Ohne Zustimmung wirkt er nicht. Nicht gemessen: dasselbe über `~/.claude/settings.json` selbst und in einer interaktiven Sitzung.

## 0.23.0 (2026-09-21)

Kontrakt: bis 5

- Das Kit legt den Wurzelordner eines ganzen Hauses an. `/root` und `node .ara/tools/root.mjs --path <ordner> --name "<haus>"` erzeugen außerhalb des Kits einen Baum mit Regeln und Wahrheitstabelle, `company/`, einer Roadmap mit einem Blatt je Ort und einem Kartenstapel, `experiments/`, `customers/`, `templates/`, `archive/`, einem Prüfskript mit 13 Prüfungen, einem Grenz-Hook mit seinen Fällen, einem Kartenwerkzeug und Rechten je Ordner in `settings.json` nach dem Vorbild des Kits. Das Gerüst liegt unter `.ara/templates/root/` in beiden Sprachen. Nach dem Anlegen braucht die Wurzel das Kit nicht mehr, ihre Skripte laufen mit Node allein.
- Eingebettete Orte sind ein Verweis, nie eine Kopie. Ein Ort ist ein GitHub-Repository oder ein fremder Ordner wie SharePoint, er steht in einer Liste mit dem, wo er lebt, und höchstens mit dem, wo er auf diesem Rechner liegt. Der Hook hält eine Sitzung in der Wurzel davon ab, in einen Ort zu schreiben, über die Werkzeuge und über die Shell, auch über einen Link, denn eine solche Sitzung lädt die Regeln des Ortes nicht. `write: yes` öffnet einen Ort per Beschluss des Hauses. `--place` trägt einen in eine bestehende Wurzel nach und lässt von Hand eingetragene Rechte in Ruhe.
- Eine erfundene Firma liegt als Vorzeigefassung bei: `--example` legt sie aus, mit gefüllten Blättern, Karten in jeder Spalte, einem Experiment, einem Kunden und vier Orten. Ihre Daten zählen vom Tag des Anlegens an, ihr eigenes Prüfskript findet darin also nichts, heute und in einem Jahr.
- Das Gerüst trägt seine Regeln als `rules.md` und nicht unter dem Namen, den der Agent lädt: eine Regeldatei in einem Unterordner wird mitgelesen, sobald eine Datei daneben gelesen wird, und wer am Gerüst arbeitete, arbeitete nach den Regeln einer fremden Wurzel.
- Der Selbsttest legt eine Wurzel in beiden Sprachen an und lässt ihr Prüfskript laufen, baut zwölf Fehler in die Vorzeigefassung und erwartet jeden von seiner eigenen Prüfung, lässt die Fälle der Grenze laufen, bewegt Karten nach ihren Regeln und sucht im Ausgelegten nach Arasul-Eigenem.

## 0.22.0 (2026-09-15)

Kontrakt: bis 5

- Das Wissen zeigt, was eine App jenseits des Formulars ist. `.ara/knowledge/app-patterns.de.md` trägt fünf Muster mit Code, der läuft: mehrere Routen mit Seitenleiste (die Vorlage selbst), ein Dokument hochgeladen und in der Dokumentanzeige der Bibliothek gezeigt, eine Mail aus dem Backend der App über SMTP mit den Werten aus dem Manifest, eine fremde API aus dem Backend gerufen, und ein fremder Container als App hinter der Anmeldung des Geräts. Ein Partner, der nur den Vorgang mit seinem Freigabe-Schritt fand, hielt Arasul für ein Formularwerkzeug. Der Code liegt unter `.ara/templates/app-patterns/`, geteilt wie die Vorlage, und jede Datei sagt in ihrem Kopf, wo sie hingehört.
- `/app` kennt die Muster in der Ideenphase: der Befehl lädt das Blatt, sobald eine Idee entsteht, die Prüfliste des Interviews fragt, welche Gestalt die App annimmt, und `--new` nennt das Blatt.
- Der Spiegel des Designsystems in der Vorlage steht auf 4.1.0: das Muster `Dokumentanzeige` für PDF und Bilder, und `Dateiablage` mit Vorschau. Der Bau der Vorlage legt die Stützdateien der PDF-Bibliothek neben ihre Chunks (`pdf-dateien/`), und `pdfjs-dist` steht in ihrer `package.json`. Seit 4.0.0 kennt die Bibliothek nur Blau, Grau und Rot, deshalb färbt die `stil.css` der Vorlage einen Stand mit dem Akzent und dem leisen Text statt mit den Marken, die weggefallen sind.
- Mail und eine fremde API sind Sache der App und kein Dienst der Plattform; das Blatt sagt das und sagt, wohin ein Passwort und ein Schlüssel nicht gehören: nicht ins Manifest. Ein fremder Container geht mit einem Bauplan aus einer Zeile hinein, weil das Gerät baut und kein fertiges Image nimmt, wie die Regeln seines Kontrakts sagen.
- Der Selbsttest lässt die Muster laufen: die Dokumente im Backend der Vorlage, die Mail durch ein lokales Relais, die fremde API gegen einen lokalen Stellvertreter, das Manifest des fremden Containers durch die Manifestprüfung, und jeden Pfad, den das Blatt nennt, gegen die Dateien.

## 0.21.0 (2026-08-30)

Kontrakt: bis 5

- Ein Unternehmen bekommt bei `/init` keine Partnerware. `BRANCHES` in `commands.mjs` schnitt nur die Befehle nach Zweig; die Skills `customers`, `sales` und `pricing`, die Vorlagen für Angebot, Rechnung und Endkundenbedingungen und das Wissen zu crm, sales, pricing und invoicing kamen zweigblind mit dem Klon, und `update.mjs` spielte sie jedem wieder ein. Ein Unternehmen, das das nach `/init` sah, hielt das Kit für ein Händlerwerkzeug. Jetzt räumt `commands.mjs --apply --role company` sie weg, mit einem leeren Ordner `customers/` dazu, und sagt, was ging und wie es zurückkommt: `role` im Profil, dann `update.mjs`.
- Die Liste ist eine, `PARTNER_ONLY` in `lib/commands.mjs`. `update.mjs` liest sie und lässt die Partnerware für ein Unternehmen aus, auf beiden Seiten des Vergleichs: weder „neu" noch eingespielt. Der Zweig Partner ist unverändert.
- Der Selbsttest führt seine Kunden in einem Wegwerfordner unter `os.tmpdir()`, nicht unter `customers/` im Kit. Bisher legte er `customers/_selftest` unter der Wurzel an und räumte nur den Unterordner, und jeder Lauf hinterließ ein leeres `customers/`, auch im Klon eines Unternehmens. Jedes Werkzeug liest dafür `ARA_CUSTOMERS`, siehe `lib/kit.mjs`. Ohne die Variable gilt `customers/` im Kit, wie bisher.
- Der Selbsttest prüft den Schnitt in einer Wegwerfkopie für beide Zweige, hält das Update gegen ein Unternehmen, das `/init` durchlaufen hat, und überspringt in einem Klon ohne Partnerware die Prüfungen, die sie brauchen, benannt statt rot.

## 0.20.2 (2026-08-30)

Kontrakt: bis 5

- `node .ara/tools/update.mjs --check` nennt die Verträglichkeit des geholten Standes, nicht die des laufenden. Die Zahl kommt aus der Kontraktzeile der geholten Änderungsliste, aus dem Eintrag zu ihrer Nummer. Bisher fragte `standBlock()` den Code des Prozesses, der gerade läuft, und das ist das alte Kit: am 30.08.2026 las ein Klon auf 0.15.0 unter „Neu seit 0.15.0" die Zahl bis 3, während der Stand, den er bekommen hätte, bis 5 verstand. Das ist genau verkehrt herum für die eine Entscheidung, für die die Zeile da ist. Wer liest, dass sich die Zahl nicht bewegt, zieht nicht nach, weil er glaubt, es bringe nichts.
- Nennt ein geholter Stand keine Kontraktzeile, sagt das Werkzeug das, statt die Lücke mit der eigenen Zahl zu füllen. Eine Lücke ist zu nennen und nicht zu raten.
- `--json` trägt dieselbe Aussage maschinenlesbar: `contract.hier` aus dem Code dieses Laufs, `contract.dort` aus der Änderungsliste des geholten Ordners.
- Die Verträglichkeit eines fremden Standes kommt aus seiner Änderungsliste und nicht aus seinem Code. Der Code liegt in einem Ordner, der nicht eingespielt ist, und ihn ausgerechnet beim Nachsehen laufen zu lassen wäre das Gegenteil von nachsehen. Sein eigener Selbsttest hat die Zeile gegen seinen Code gehalten, bevor er ausgeliefert wurde.
- Der Selbsttest hält die beiden auseinander. Der Stand im Testarchiv trägt eine Kontraktzeile über der Grenze des laufenden Kits, und `--check` muss diese vorlesen; bisher waren beide Zahlen im Test gleich, und die Verwechslung war daran nicht zu sehen.

## 0.20.1 (2026-08-30)

Kontrakt: bis 5

- Der Browser des Kits kommt am selbst ausgestellten Zertifikat eines Geräts vorbei. `.mcp.json` startet ihn mit `--ignore-https-errors`, damit erreicht `browser_navigate` die Oberfläche eines Geräts mit `tls: selfsigned` beim ersten Aufruf. Bisher brach er mit `ERR_CERT_AUTHORITY_INVALID` ab, bevor überhaupt eine Seite da war, und ein Partner sah seine App nie im Rahmen.
- Das Blatt zum Browser schickt niemanden mehr auf eine Warnseite, die nicht kommt. Seit 0.19.0 stand dort, man solle sich hindurchklicken, in Chromium "Erweitert" und dann der Link darunter; über den Browser des Kits gibt es nichts zu klicken, der Aufruf bricht vor der Seite ab. An seiner Stelle steht der Schalter, wo er eingetragen ist, und der Satz, dass ein eigener Kontext über `browser_run_code_unsafe` eine Seite weit trägt und nicht weiter.
- Beide Blätter sagen, warum ein Gerät, das ohne den Schalter aufgeht, nichts beweist: der Browser behält eine Entscheidung je Profil, und das Profil liegt auf einem Rechner. Gemessen am 30.08.2026 gegen den Orin, zweimal mit demselben Server und denselben Argumenten, jeweils mit einem eigenen Profil: ohne den Schalter `ERR_CERT_AUTHORITY_INVALID`, mit ihm die Anmeldeseite.
- Der Selbsttest hält beides zusammen. `.mcp.json` muss den Schalter tragen, und beide Blätter müssen ihn zusammen mit der Datei nennen, in der er steht.

## 0.20.0 (2026-08-30)

Kontrakt: bis 5

- Ein Klon, der hinter seinem Gerät liegt, erfährt es beim ersten Kontakt und nicht erst beim Einspielen. `/device` liest nach der Prüfung den Kontrakt des Geräts, sagt, ob dieses Kit die Fassung versteht, die es führt, und nennt den einen Weg heraus: `node .ara/tools/update.mjs`. Am 30.08.2026 stand die Werkstatt auf Kontraktfassung 3 und der Orin führte 5; `--check` nahm das Manifest an und gab trotzdem 1 zurück, `--deploy` brach mit „Nichts eingespielt" ab, und gesucht wurde in der App. Das war schon der Grund, an dem ein Fremder am 29.08. scheiterte.
- Die Zahl, die das Gerät führt, geht als `contract` in seine Akte, am Gerät gelesen und nicht behauptet. `/init` findet sie dort ohne Gerät wieder: `node .ara/tools/init.mjs --show` nennt jedes Gerät, das weiter ist als dieses Kit, mit dem Gerät und mit dem Weg, bevor irgendetwas anderes angefangen wird. Was nicht zu lesen war, bleibt ungemessen und wird als solches genannt, denn eine Plattform, die gerade hochkommt, sagt nichts über ihre Fassung.
- `--check` endet nicht mehr mit Rückgabecode 1 ohne Satz. Der Grund steht am Schluss des Berichts, dort, wo jemand aufhört zu lesen, mit beiden Zahlen und mit dem Weg. Seine erste Zeile sagt, dass das Manifest damit nichts zu tun hat: der Bericht darüber kann im selben Atemzug sagen, dass das Schema des Geräts das Manifest annimmt, und aus diesen beiden sieht eine App wie die Schuldige aus.
- `--deploy` sagt zuerst „Nichts eingespielt" und den Grund gleich dahinter, in einer Zeile. Bis 0.19.1 stand der Grund vor der Absage, und die letzte Zeile, die ein Mensch liest, ist die, nach der er handelt.
- Der Weg ist ein Aufruf und nicht mehr nur ein Befehl im Gespräch. Jede Stelle nennt `node .ara/tools/update.mjs` und sagt, dass `/init` denselben Weg geht: `/init` führt daran vorbei, aber wer gerade abgebrochen ist, liest eine Zeile und kein Verfahren.

## 0.19.1 (2026-08-30)

Kontrakt: bis 5

- Der Spiegel des Designsystems steht auf Fassung 3.1.1. Die Bibliothek schrieb in drei Dateien eine Breite aus einer Variablen in der Kurzform von Tailwind 3 (`sidebar`, `calendar`, `Suchauswahl`); Tailwind 4 packt die nicht mehr in ein `var()`, sondern schreibt `width: --name`, und der Browser lässt die Regel fallen. Im Rahmen des Orin sah man es als Seitenleiste über dem Inhalt, weil der Platzhalter, der ihre Spalte freihält, null breit war. Die Bibliothek hat es in 3.1.1 umgestellt, das Kit zieht nach.
- Die Notzeilen in der `stil.css` der Vorlage sind gestrichen. Sie standen dort seit dem 29.08.2026 mit Datum und dem Satz, dass sie wieder verschwinden, sobald die Bibliothek die Schreibweise umstellt, und setzten die vier Breiten der Seitenleiste noch einmal von Hand. Genau dieser Fall ist eingetreten. Eine App aus der Vorlage trägt damit keine Regel mehr, die eine Ursache abfängt, die es nicht mehr gibt.
- Gemessen am Orin, im Rahmen bei 1440 Pixeln, in Hell und in Dunkel: der Rahmen der App 1042 Pixel breit, der Platzhalter der Seitenleiste 256 Pixel, der Inhalt beginnt bei 256. Ohne die Notzeilen.

## 0.19.0 (2026-08-29)

Kontrakt: bis 5

- Nach einem Deploy sagt das Kit, wer den Teststand sehen darf. Ein Fremder war am 29.08.2026 in dreieinhalb Minuten im Teststand und bekam dort eine 403, weil die App für niemanden freigegeben war, und das Kit sagte nichts dazu. Es nennt die Freigabe jetzt am Ende des Einspielens, dazu die zwei Wege zu einem Administrator: eine Sitzung aus dem Startpasswort, wenn eines in der Ablage liegt, sonst ein Mensch in der Oberfläche des Geräts. Welcher Weg oder welche Seite das ist, steht im Artefakt und nicht im Kit: sein Schlüssel trägt `app:deploy`, und der Kontrakt des Geräts nennt für eine Freigabe keinen Weg.
- `--admin-login` führt zu einem Weg statt zu einem Ende. Auf einem Gerät, das jemand anders installiert hat, gibt es kein Startpasswort, und das Kit kann keines herbeiholen. Bis 0.18.0 sagte das Werkzeug das und hörte auf, mit einem Satz, der nur für seine eigenen Installationen stimmte („steht in der Erstausgabe am Gerät"). Es nennt jetzt drei Wege, und keiner davon braucht das Kit: jemand gibt das Passwort einmal herein, oder es wurde geändert und das heute gültige geht hinein, oder der Administrator tut in der Oberfläche, was die Sitzung getan hätte. Mitarbeiter, Freigaben und sein eigenes Passwort liegen ohnehin dort.
- Das Kit kann seinen eigenen Schlüssel widerrufen. `--keys` listet, was am Gerät liegt, Zeile für Zeile so, wie das Gerät sie schreibt, und markiert den, mit dem dieses Kit arbeitet; erkannt wird er an seinem Präfix, denn Namen wiederholen sich und Präfixe nicht. `--revoke-key` widerruft genau diesen, nimmt den Eintrag aus der Geheimnis-Ablage und leert `api_key_ref` in der Akte: ein Wert, der am Gerät nicht mehr gilt, ist kein Geheimnis, sondern ein toter Zugang. Einen fremden Schlüssel fasst das Kit nie an. Am 29.08.2026 lagen acht Kit-Schlüssel auf einem Orin, drei davon mit demselben Namen, und im Kit gab es keinen Weg, einen zurückzunehmen.
- `forgetSecret` in der Geheimnis-Ablage: es nimmt einen Eintrag aus der **gewählten** Ablage heraus. Bisher konnte das Kit nur schreiben, und ein widerrufener Schlüssel wäre als gültig aussehender Zugang liegen geblieben. Aus der anderen Ablage nimmt es nichts: derselbe Name liegt dort, weil ein anderer Klon auf diesem Rechner ihn abgelegt hat, und die Regel, die seit 0.18.0 fürs Lesen gilt, wiegt beim Löschen schwerer. Was wo liegt, wird genannt und nicht entfernt. Der erste Entwurf von `--revoke-key` leerte beide, und ein Fremdtest hat noch am selben Abend gezeigt, was das kostet.
- Die Antwortdateien für `/init` erklären `ssh_key`. Es ist der Name des privaten Schlüssels in `~/.ssh` auf diesem Rechner, ohne Pfad; das Kit hält den Namen, der Schlüssel bleibt liegen, wo er liegt, und das Gerät muss den passenden öffentlichen kennen.
- Eine Freigabe gilt einem Stand, und `--deploy` sagt das. Ein gerade eingespieltes Paket liegt nur im Teststand; wer allein für den Livestand freigegeben ist, sieht ihn nicht, und dann steht die Freigabe und die Übersicht bleibt leer. Der Fremdtest am 29.08.2026 ist genau daran hängen geblieben, mit gesetztem Häkchen.
- Ohne Spiegel zeigt das Kit nicht mehr auf Anleitungen, die es hier nicht gibt. Bisher schickten `--deploy` und `--admin-login` jeden zu `mirror.mjs --docs`, das antwortete „es gibt keinen Spiegel", `--refresh` antwortete „kein Token hinterlegt", und wer ein bestehendes Gerät übernimmt, stand nach drei Sprüngen vor einer Kauffrage. Wo kein Spiegel liegt, steht das jetzt im selben Satz.
- `/device` nennt `--keys` unter den nächsten Schritten. Dass ein Gerät Kit-Schlüssel sammelt und man seinen eigenen wiederfinden können muss, stand nur im Blatt.
- Das Blatt zum Browser nennt die Warnseite eines Geräts mit `tls: selfsigned` und dass das Hindurchklicken auf einem Gerät, bei dem man sicher ist, erwartet ist. Der Browser lehnte mit `ERR_CERT_AUTHORITY_INVALID` ab, und kein Verfahren sagte ein Wort dazu.
- Die Laufzeit des Geräts redet nicht mehr in den Beleg eines Widerrufs: eine `DeprecationWarning` aus dem Container stand mitten darin. Herausgenommen wird nur, was erkennbar von der Laufzeit stammt; jede andere Zeile bleibt stehen, auch eine unerwartete.

## 0.18.0 (2026-08-29)

Kontrakt: bis 5

- Das Kit versteht die Kontraktfassungen 4 und 5. Bis 0.17.0 verstand es bis 3, und der Orin führt seit dem 29.08.2026 die 5: `--check` nahm ein Manifest noch an, `--deploy` verweigerte, und ein Fremder kam nicht weiter. Fassung 4 bringt `marken` im Manifest, Fassung 5 die drei Umgebungswerte in ihrer Rolle (`umgebung.basis`, `umgebung.schluessel`, `umgebung.datenbank`) und je Endpunkt seinen Weg relativ zur Adresse.
- Eine App aus der Vorlage ruft ihre Wege jetzt relativ zu der Adresse auf, die das Gerät ihr in den Container legt. `ARASUL_API_URL` endet auf dem Vorsatz der äußeren Schnittstelle, und die Pfade der Endpunkte fangen damit an: wer beides aneinanderhängt, ruft ihn zweimal und bekommt einen 404. Welcher der beiden Wege gilt, entscheidet nicht die Vorlage, sondern der Kontrakt: das Kit schreibt beides in die `arasul.json` neben dem Backend.
- Der Spiegel des Designsystems entsteht aus dem Paket des Produkts. `marken.json` nennt Fassung, vierzehn Abhängigkeiten und einundsiebzig Dateien mit ihrem sha256; in die Vorlage gehen davon siebzig, alle drei Sätze samt `primitive/` und `muster/`. Bis 0.17.0 las das Kit einen flachen Ordner und nahm mit, was oben lag: sechs Bausteine, und die `index.ts` darin zeigte auf zwei Ordner, die es im Spiegel nicht gab.
- Der Wächter stellt eine vierte Frage: hat die App, was die Bibliothek braucht. Die Bibliothek wird mit der App übersetzt, also muss deren `package.json` die vierzehn Pakete führen; ohne diese Frage fällt der Bau erst an dem Import, der ins Leere zeigt, und die Meldung nennt dann ein Primitiv und nicht das fehlende Paket. Die Frage nach der Vollständigkeit ist mitgewandert: statt „gibt `index.ts` jeden Baustein aus" heißt sie jetzt „führt von `index.ts` ein Weg zu jeder Datei", denn die Bibliothek hat drei Ebenen.
- Die Vorlage baut aus dem vollen Satz. Die Vorgangsliste ist das Muster `Datenliste` (sortieren, suchen, Leerzustand, und unter 900 Pixeln eine Kartenliste statt einer Tabelle), das Formular ist `Formularseite` mit `Feldgruppe`, und die Navigation ist das Muster `Seitenleiste`. Rund zweihundert Zeilen eigener Nachbau sind dafür weggefallen, dazu `rahmen/fenster.ts`: die eine Schwelle des Produkts steht in der Bibliothek.
- `design.css` gibt es nicht mehr. Die Werte des Geräts stehen seit H3 in der Bibliothek selbst (`theme.css`), und zwei Dateien, die dieselben Marken setzen, sind die zweite Wahrheit: die eine sagte, Hell sei die Vorgabe, die andere Schwarz. Die `stil.css` einer App lädt jetzt die vier Teile in der Reihenfolge, die das Paket nennt, mit den zwei Schichtangaben, die Bedingungen sind.
- Die Vorlage kennt zwei Themen statt drei, und Hell setzt nichts. Das ist der Vertrag des Geräts seit H1; die Vorlage hielt einen anderen und schrieb ihren Rückfall `black` an ihr eigenes `<html>`: in einer hellen Oberfläche stand damit ein schwarzer Rahmen. Gelesen wird jetzt am eigenen Dokument, in das die Shell hineinschreibt, dazu die Nachricht `arasul:theme`, die den Wert ausdrücklich nennt.
- Eine App sagt im Manifest, auf welcher Fassung des Designsystems sie steht (`marken`, Kontrakt 4). Geschrieben wird sie beim Anlegen und beim Nachziehen des Spiegels, also genau dann, wenn sie sich ändert.
- `secrets.mjs` sah bei `secrets_store: env` trotzdem im Schlüsselbund nach, wenn die `.env` den Namen nicht kannte. Auf einem Rechner, auf dem schon einmal ein anderer Klon gearbeitet hat, zeigte `--list` damit fremde Werte als hinterlegt an. Jetzt gilt der Speicher, der im Profil steht.
- Ein Gerät, auf dem Arasul schon lief, brauchte `tls: selfsigned` von Hand in der Akte, sonst brach jeder Aufruf über die Oberfläche am selbst ausgestellten Zertifikat ab. `/device` trägt es jetzt selbst ein, wenn es genau daran scheitert.
- Die Antwortdateien für `/init` nennen den Wertevorrat der Felder, die nur bestimmte Werte kennen. `first_device_state` war der Fund; genannt werden alle sieben.

## 0.17.0 (2026-08-29)

Kontrakt: bis 3

- Die Bibliothek des Geräts liegt jetzt in der App-Vorlage. Bis 0.16.0 brachte sie eine eigene `bausteine.tsx` mit: vier Bausteine, nachgebaut nach den Namen des Designsystems, mit einem Ablaufdatum im Kopf. Jetzt liegt der Spiegel von `packages/marken` darin, Datei für Datei: Kopf, Liste, Karte, Formular, Meldung und Menü, dazu `index.ts`, `fassung.ts` und `marken.css`. Wortgleich, denn ein Spiegel, an dem jemand den Kopf umschreibt, lässt sich nicht mehr gegen seine Quelle halten. Importiert wird über `@marken`, denselben Alias, unter dem die Oberfläche des Geräts die Bibliothek kennt: derselbe Quelltext läuft hier und dort.
- Neben dem Spiegel liegt `mirror.json` mit Fassung, Quelle, Datum und je Datei einem Hash, und darüber wacht `node .ara/tools/marken.mjs`. Er stellt drei Fragen: passt jede Datei zu ihrem Hash, steht der Spiegel auf der Fassung der Quelle, und ist er vollständig. `--sync` zieht die Apps nach, und zwar nur die: die Vorlage liegt in der Versionsverwaltung, und ein Werkzeug, das sie im Klon eines Partners änderte, hinterließe einen schmutzigen Arbeitsordner. `/init` fragt den Wächter, seit diesem Stand als eigener Schritt. Die Quelle ist der Spiegel des Produkts; solange der `packages/marken` nicht mitbringt, tritt die Vorlage des Kits an seine Stelle, denn sie ist das, was `--new` hingelegt hätte. Ihre eigene Quelle ist die Vorlage nie.
- Die Vorlage benutzt alle sechs Bausteine. Die Vorgangsliste ist eine Datenliste aus `Liste` und `ListenEintrag`, der ausgewählte Vorgang steht als `Karte` darunter, und welcher das ist, steht in der Suchanfrage statt im Zustand der Seite. Dazu eine Seitenleiste mit den Ansichten und Wegen: über 900 Pixeln eine Spalte, darunter derselbe Inhalt im `Menue` über der Seite.
- Neu im Wissen: `.ara/knowledge/design-system.md`. Welche sechs Bausteine es gibt und was an jedem wichtig ist, wie eine Seite aus ihnen entsteht, und was verboten ist: keine eigene Farbe, kein eigener Baustein neben einem vorhandenen, nichts im Spiegel ändern, keine zweite Schwelle. Dazu eine Tabelle, was jeder Befund des Wächters heißt.
- Ein Klon, der seine eigene Arbeit versioniert, war nicht vorgesehen. Das Kit fragte an vier Stellen "verfolgt git diese Datei" und meinte "kam sie mit dem Kit". Für einen Partnerklon ist das dasselbe, für einen Betrieb, der seine eigenen Geräte und Apps führt, nicht: drei Prüfungen des Selbsttests fielen, und `--plan-aktiv` verweigerte mitten in der Arbeit. Das neue Feld `versioned:` im Profil nennt die Ordner, die diesem Klon gehören, und trennt die beiden Fragen. Leer heißt weiter: keiner, und dann ist alles wie vorher.
- Ohne Spiegel sagte niemand, wie man an einen kommt. Der Satz zum Verifikationsstand und der Kopf der erzeugten `design.css` nennen jetzt `node .ara/tools/mirror.mjs --refresh`.
- Der Kit-Schlüssel hieß im Unternehmens-Zweig am Gerät "Ara-Kit Partner": `business/company.md` gibt es dort nicht, und der Ausdruck fiel auf seinen letzten Zweig zurück. Der Name kommt jetzt aus dem Profil, wenn es keinen Firmenkopf gibt, und ohne jede Angabe heißt der Schlüssel "Ara-Kit" statt etwas Erfundenes.
- `start_password_ref` stand nur nach einer Installation in der Akte. Ein Gerät, auf dem Arasul schon lief, bekam es nie, obwohl `--admin-login` sich mit genau diesem Eintrag anmeldete. Liegt der Eintrag in der Ablage, steht der Name jetzt in der Akte.
- `/init` zählte im Unternehmens-Zweig `invoice` und `invoice_tool` als Lücke, obwohl es sie selbst leert, und der Weg über die Antwortdatei sagte "Es fehlt nichts", obwohl Felder leer blieben. Beides steht jetzt richtig da: die Felder des anderen Zweigs zählen nicht mit, und der Lauf mit `--answers` endet mit derselben Zeile wie `--show`.

## 0.16.0 (2026-08-29)

Kontrakt: bis 3

- Die Vorlage einer App steht jetzt auf demselben Stapel wie die Oberfläche des Geräts: Vite, React 19, TypeScript, Tailwind 4, `react-router`, TanStack Query. Bisher war es React aus einem Skript-Tag mit handgeschriebenem CSS, und ein Partner, der die Oberfläche von Arasul gesehen hatte, fand darin nichts wieder. `npm run build` lässt `tsc --noEmit` vor dem Bündler laufen, ein Typfehler hält also den Bau an, statt am Gerät als leere Seite anzukommen.
- Die Vorlage kennt ihren eigenen Pfad nicht und darf ihn nicht kennen. Ein Gerät liefert eine App live unter `/apps/<kennung>/` aus und im Teststand unter `/apps/<kennung>/test/`, also bekommt `react-router` seine Basis zur Laufzeit aus der Adresse des Dokuments, und die Bündel bleiben relativ verwiesen. Ein absoluter Bau zeigte aus dem Teststand auf den Livestand, und niemand sähe es der Seite an. Daraus folgt, dass die Wege eine Ebene tief bleiben; das steht im Kopf von `rahmen/basis.ts` und in der README der App.
- Wer angemeldet ist, liest die App jetzt aus `api/me` und hält es als Kontext mit der Rolle. Dieser Weg gehört der Plattform und steht in ihrem Kontrakt, damit auch eine App ohne Backend ihren Benutzer anzeigen kann. Das Backend der Vorlage gibt den Angemeldeten in seiner eigenen Lage-Auskunft nicht mehr zurück: zwei Quellen für dieselbe Sache waren eine zu viel.
- Das Thema kommt vom Gerät. Die App liest `data-theme` am Elternfenster und hört auf Änderungen, wer in Arasul umschaltet, sieht die App also mitgehen; ohne Rahmen gilt die Einstellung des Betriebssystems. `design.css` trägt darum jetzt einen Block je Thema statt nur einer Medienabfrage, und die Werte aller drei kommen aus dem Spiegel. Daneben liegt `marken.css`, gespiegelt aus dem Designsystem des Produkts: sie wird ersetzt und nicht fortgeschrieben, eigene Regeln gehören ans Ende von `stil.css`.
- Das Backend der Vorlage folgt dem Port-Muster. `server.mjs` macht HTTP, `kern/vorgaenge.mjs` macht die Fälle und kennt zwei Anschlüsse und die Welt sonst nicht, eine Ablage und ein Gerät. Je Entität eine Ablage, und in ihr das einzige SQL dazu. Die Ablage ist SQLite aus Node selbst, ohne ein Paket daneben, ihr Stand steht in `pragma user_version` und je Migration eine Datei; eine, die gelaufen ist, läuft nicht noch einmal. Was darin liegt, überlebt einen Neustart des Containers und nicht das nächste Einspielen, weil ein Gerät einer App keinen eigenen Datenordner gibt, und das steht in der README der App.
- `--check` prüft jetzt auch den Bau. Ins Paket geht das Ergebnis von `npm run build` und nicht der Ordner davor; das steht als Regel im Kontrakt jedes Geräts und wurde von niemandem geprüft. Liegen im Frontend des Pakets noch `package.json`, `src/` oder eine `tsconfig.json`, hält das Werkzeug vor dem Gerät an: eingespielt bekäme der Browser eine `index.html`, die auf `/src/main.tsx` zeigt, und der Mensch im Rahmen sähe eine leere Seite ohne einen Hinweis darauf, woran es liegt.
- Platzhalter wurden in neun Dateiarten ersetzt und in `.ts` und `.tsx` nicht. Jede App aus der Vorlage hätte `{{name}}` in ihrer Oberfläche getragen. Jetzt stehen sie mit in der Liste.
- Was der Browser hinterlässt, `.playwright-mcp/`, ist aus der Versionsverwaltung heraus. Der Ordner entsteht, sobald Ara den Browser benutzt, und ohne diese Zeile war der Arbeitsordner jedes Kit-Repositories danach schmutzig.

## 0.15.0 (2026-08-29)

Kontrakt: bis 3

- Eine App aus der Vorlage startete keinen Lauf. Gemessen am 29.08.2026 gegen ein gespieltes Gerät, das seine Werte in seinem Kontrakt nennt: der POST auf die Vorgangsroute der App antwortete 201, `vorgang.lauf` stand auf `null`, der Vorgang auf "ohne entscheidung" mit dem Satz "Dieses Gerät hat der App keine Schnittstelle gegeben", und das Gerät hatte in der ganzen Zeit keinen einzigen Aufruf gehört. Der Freigabe-Schritt wurde nicht abgelehnt, er wurde übersprungen, und weil der Vorgang dabei aussah wie einer ohne Arasul, hat drei Erklärungen lang niemand an der richtigen Stelle gesucht.
- Die Ursache stand im Backend der Vorlage: sechs Werte, die zwischen Kit und Produkt vereinbart sind, standen dort aus dem Kopf. `ARASUL_API_URL` und `ARASUL_API_SCHLUESSEL` als Namen der beiden Werte, die das Gerät in den Container legt, `x-api-key` als Kopfzeile des Schlüssels, drei Pfade ohne den Vorsatz der äußeren Schnittstelle. Keiner davon steht im Kontrakt, keiner im Spiegel. Findet die App die beiden Namen nicht, bleiben Adresse und Schlüssel leer, sie ruft gar nicht erst an und hält das Ergebnis für ein Gerät ohne Arasul.
- Die Vorlage kennt jetzt keinen dieser Werte mehr. Das Kit liest sie beim Einspielen aus dem Kontrakt des einen Geräts und legt sie als `backend/arasul.json` ins Paket: die Namen der beiden Umgebungswerte, die Kopfzeile des Schlüssels und die drei Wege, jeder erst, nachdem das Gerät ihn in seinen Endpunkten selbst nennt. `--check` gibt das vorher aus und zählt auf, was dieses Gerät nicht verspricht. Im Klon liegt die Datei leer, und sie geht mit ins Image, sonst sähe der Container sie nicht.
- Kein stilles `null` mehr. Bleibt ein Vorgang ohne Lauf, steht der Grund an ihm, und "ohne Arasul" steht nur da, wenn das Gerät der App wirklich nichts gegeben hat. Ein leerer Umgebungswert, ein Weg, den der Kontrakt nicht führt, ein Status, den das Gerät zurückgibt, eine Antwort ohne Nummer: jeder Fall bekommt seinen eigenen Satz, am Vorgang, in der Lage-Auskunft der App und einmal im Protokoll des Containers beim Start.
- Die Vorlage legt sich auch nicht mehr auf eine Antwortform fest. Angenommen wird jede Antwort der 2xx-Klasse statt genau 202, die Nummer des Laufs wird gelesen, ob sie nackt oder in einem Umschlag steht, und die Freigabe zu einem Lauf sucht die App in der Liste ihrer eigenen Freigaben statt über einen Frageparameter, den kein Kontrakt nennt.
- Der Selbsttest hat den Fehler mitgetragen. Das gespielte Gerät antwortete genau das, was die Vorlage riet: dieselben Namen, dieselbe Kopfzeile, dieselben Pfade, 202 und die Nummer ohne Umschlag. Bewiesen war damit, dass die Vorlage mit sich selbst einig ist. Es vergibt jetzt eigene Namen, eine eigene Kopfzeile, legt seine Wege unter den Vorsatz der äußeren Schnittstelle und antwortet 200 mit Umschlag; dazu kommen drei Prüfungen: dass im Quelltext der Vorlage keiner dieser Werte mehr steht, dass die Vereinbarung im Paket ankommt, und dass ein stehender Rahmen ohne Lauf nicht als "ohne Arasul" durchgeht.

## 0.14.6 (2026-08-29)

Kontrakt: bis 3

- Ein frischer Klon von GitHub fiel im eigenen Selbsttest durch. Gemessen am 29.08.2026 um 01:05: `git clone`, dann `node .ara/tools/selftest.mjs`, und der erste Befehl, den ein Fremder ausführt, sagte "Das Kit ist in diesem Zustand nicht verlässlich". Zwei Prüfungen waren rot, beide, weil der Selbsttest sich ein Kalenderdatum aus `toISOString()` schnitt, und das rechnet in UTC. In Mitteleuropa ist es zwischen 22 Uhr und Mitternacht dort noch der Vortag: eine Wartung, die "in zehn Tagen" angelegt wurde, kam als neun zurück, und die Leistungsbeschreibung suchte ihr Papier unter dem Datum von gestern. Im Worktree lief derselbe Stand grün, weil dort niemand nachts gemessen hat.
- Ein Datum im Kit ist jetzt der Tag, den der Mensch vor dem Rechner sieht. `day(offset)` in `.ara/tools/lib/kit.mjs` ist die eine Stelle, an der ein Datum entsteht, `today()` ist `day(0)`, und beide rechnen vor Ort. Der Schritt über die Bestandteile statt über Millisekunden hält auch an den Tagen der Zeitumstellung, an denen ein Tag keine 24 Stunden hat.
- `addDays` in der Rechnung und die Bauzeit einer App gingen denselben Weg über UTC. Beide rechnen jetzt vor Ort, wie jedes andere Datum im Kit.
- Zwei Prüfungen dagegen, dass es wiederkommt. Die eine nagelt die Daten an festen Zeitpunkten fest, darunter der gemessene Fehlschlag selbst, damit sie nicht davon abhängt, wann der Selbsttest läuft. Die andere baut in einem Wegwerfordner einen blanken Klon nach, nur was in der Versionsverwaltung liegt, ohne Profil, Spiegel und Geräteakte, und lässt dort den ganzen Selbsttest laufen.

## 0.14.5 (2026-08-28)

Kontrakt: bis 3

- Eine wegen zu vieler Versuche abgewiesene Anmeldung (429) las sich, als stimmten die Feldnamen nicht. Das Gerät zählt die Anmeldungen, zehn je fünfzehn Minuten, und jeder Lauf von `check-docs.mjs` klopft dort ebenfalls einmal an. Sie bekommt jetzt eine eigene Antwort: warten, dann derselbe Aufruf noch einmal.
- Die Route des Portals stand in `device.md` ohne ihren Rechnernamen da, als `GET /api/download`. Der Dokumentations-Selbsttest hielt sie deshalb gegen das Gerät, wo es sie nicht gibt, und meldete das Wissen des Kits als falsch. Sie nennt jetzt ihren Rechnernamen, und alle 20 Routen des Wissens gibt es an einem Gerät mit 0.3.0.

## 0.14.4 (2026-08-28)

Kontrakt: bis 3

- Der Selbsttest löschte Akten, die ihm nicht gehörten. Nach Trockenläufen, die nichts anlegen, räumte er `devices/orin`, `devices/mac`, `devices/thor` und `devices/dgx-spark` weg, und genau so heißt ein Gerät ohne Kunden nach dem eigenen Wissen des Kits. Am 28.08.2026 löschte jeder Selbsttestlauf die Akte und den Laufzettel eines frisch installierten Jetson AGX Orin. Er vergleicht jetzt den Stand vorher gegen den Stand danach, statt aufzuräumen, und eine eigene Prüfung verbietet, unter `devices/`, `customers/` oder `apps/` etwas zu löschen, das der Selbsttest nicht selbst angelegt hat.
- `--admin-login` konnte an einem echten Gerät nicht funktionieren. Jede Antwort ohne `data`-Umschlag fiel in `call()` weg, und die Anmeldung von Produkt 0.3.0 antwortet ohne einen: das Kit sagte "kein Ausweis in der Antwort", während er dort stand. Die Antwort trägt jetzt `body` neben `data`.
- Die Felder der Anmeldung hießen im Rückfall des Kits `benutzer` und `passwort`. An einem Jetson AGX Orin mit 0.3.0 gemessen: das Gerät weist die beiden mit einem Validierungsfehler ab und nimmt `username` und `password`. Der Rückfall sagt jetzt, was gemessen wurde. Was das Artefakt sagt, sticht ihn weiter, und was im Aufruf steht, sticht beides.
- `--login-user-field` und `--login-password-field` geben die beiden Feldnamen im Aufruf mit, und die Absage nennt sie. Vorher sagte der Fehler, mit welchen Feldern gerufen wurde, und bot keinen Weg, andere mitzugeben.
- Die Attrappe im Selbsttest antwortete, wie das Kit es sich wünschte, mit dem Ausweis in einem `data`-Umschlag. Sie antwortet jetzt wie das echte Gerät, und der Fall mit Umschlag wird daneben geprüft.

## 0.14.3 (2026-08-28)

Kontrakt: bis 3

- "Was der Installer nicht konnte" ließ genau das weg, wofür es da ist. Gemessen an einem Jetson AGX Orin, erste echte Installation: die Liste hörte bei zwölf Zeilen auf, und die zwölf waren das Rauschen. `SSH-Hardening fehlgeschlagen`, `Firewall-Setup fehlgeschlagen` und `must be run as root` kamen später in der Ausgabe und fielen hinten heraus, und das Gerät ging als fertig durch, ohne Härtung und ohne Firewall. Dieselbe Warnung mit wechselndem Zeitstempel zählt jetzt als eine Zeile, Absagen kommen vor Warnungen, wenn die Liste abschneiden muss, Farbcodes fallen weg, und was abgeschnitten wurde, wird mit seiner Zahl gesagt.
- Der Selbsttest maß das an sechs erfundenen Zeilen, wo nichts etwas verdrängen kann. Er misst es jetzt ein zweites Mal in der Menge, in der es wirklich vorkommt.
- Drei Prüfungen maßen den Arbeitsordner statt das Kit und wurden auf jedem Rechner rot, der einmal installiert hat: der Spiegel ist das Artefakt des Produkts, geholt und nie vom Kit geschrieben, und er trägt Gedankenstriche, Verweise auf eigene Dateien und eigene Befehle. Gedankenstriche, Verweise und Befehle halten jetzt vor `.ara/mirror/` an.
- `Spiegel holt und packt aus` reichte sein Token über die Prozessumgebung, und die kommt in `getSecret` zuletzt. Mit einem echten Token im Schlüsselbund trat der abgelehnte Fall nie ein. Die Prüfung läuft jetzt gegen eine umgelenkte `.env`, und dann zählt nur sie.

## 0.14.2 (2026-08-28)

Kontrakt: bis 3

- Ein Geheimnis ging in den macOS-Schlüsselbund und war danach nicht da. `security add-generic-password -w` fragt den Wert zweimal ab, zur Bestätigung, und wer ihn einmal über die Leitung schickt, bekommt "passwords don't match", einen leeren Eintrag und trotzdem Status 0: das Kit meldete Erfolg und hatte nichts abgelegt. Gefunden beim Messen der Abnahme A2 an einem Jetson AGX Orin, wo das Download-Token der leere Eintrag war und die Installation daran nicht erreichbar war. Der Wert geht jetzt zweimal hinein und wird danach zurückgelesen, und ein Wert, der sich anders zurückliest, ist ein Fehler und kein abgelegtes Geheimnis. Getroffen hätte es auch das Startpasswort und den Kit-Schlüssel, und beide werden genau einmal genannt.
- Der Selbsttest schreibt einmal wirklich in den Schlüsselbund und liest zurück, unter einem eigenen Namen, den er wieder wegräumt, denn ein Eintrag, der existiert, ist kein Eintrag, der stimmt.
- `Ein frischer Klon spricht Englisch` maß den Arbeitsordner statt das Kit: der englische Fall lief im echten Kit, und das hat ein Profil, sobald jemand einmal `/init` gerufen hat. Beide Fälle laufen jetzt in einem Wegwerf-Klon.

## 0.14.1 (2026-08-28)

Kontrakt: bis 3

- `--compose`, der Weg auf ein Gerät ohne Arasul, schreibt in den Merker wie jeder andere Weg an ein Gerät, als `compose` und nicht als Teststand oder live. Gefunden bei der Messung der Abnahme A3 an einem Jetson AGX Orin: die App antwortete unter `http://<gerät>:8080/`, und `node .ara/tools/app.mjs --app <name>` sagte, vom Kit sei noch nichts eingespielt worden. `lastStand` zählt einen Compose-Stand mit, die Lagezeile nennt ihn mit Fassung, Zeit, Adresse und dem Satz, dass Arasul dort nicht ist. Die Schritte bleiben, wie sie waren: `--check` und `--deploy` sind weiter das, was kommt, wenn das Gerät Arasul bekommt.

## 0.14.0 (2026-08-28)

Kontrakt: bis 3

- Der Weg, Arasul zu kaufen, hängt an `/device`, und einen Befehl dafür gibt es nicht: keinen Befehl namens kaufen oder lizenz. Ist das Urteil unterstützt, läuft nichts von Arasul und ist kein Token hinterlegt, sagt das Werkzeug das unter „Nächste Schritte", mit dem Link `https://www.arasul.de/kaufen`, und die Frage, ob installiert wird, läuft über das Interview-Werkzeug. Konto und Token holt der Mensch dort selbst: ein Konto ist kostenlos und bringt genau einen kostenlosen Geräte-Token für den persönlichen Gebrauch, jede weitere Installation wird gekauft, kommerzieller Einsatz braucht die Lizenz zu 3.000 Euro netto. Die Fakten stehen an einer Stelle, `.ara/tools/lib/licence.mjs`, und in `.ara/knowledge/device.de.md` unter „Das Token"; die Geschichte von fünf Token je Partner aus dem Portal ist aus jedem Blatt und jedem Werkzeug verschwunden.
- Der eingefügte Token geht über die Leitung hinein, nie als Argument: `printf '%s' "$TOKEN" | node .ara/tools/device.mjs --licence --store`. Das Werkzeug prüft die Form, `ara_` und 32 Hexzeichen, fragt das Portal mit `pruefen=1`, ohne das Artefakt zu holen, legt ihn unter `ARASUL_TOKEN` ab und sagt, auf welche Akte installiert wird: eine passende Akte wird mit ihrem Aufruf genannt, bei mehreren verlangt das Werkzeug die Frage im Interview, bei keiner zeigt es auf `/device`. Ein abgelehnter Token kommt mit der Begründung des Portals zurück, und hinterlegt wird nichts. Wer ohne Gerät nach dem Kauf fragt, bekommt denselben Weg, `node .ara/tools/device.mjs --licence`, und `sales.de.md` sagt das auch.
- Der Selbsttest spielt das Portal und hält all das fest: die Form, den abgelehnten Token, den hinterlegten, eine Akte, zwei Akten, ein laufendes Gerät, das kein Ziel ist, den Kaufblock an einem unterstützten Gerät ohne Token und den schlichten Aufruf mit einem. `ARA_ENV_FILE` lenkt die `.env` genau dafür um, dann zählt nur sie.

## 0.13.0 (2026-08-28)

Kontrakt: bis 3

- Die Wurzel des Repositories trägt eine README, die, die GitHub zeigt. Ihre deutsche Hälfte liegt unter `.ara/README.de.md`, in der ersten Zeile verlinkt, und der Selbsttest kennt den Ort: das Paar wird weiter gezählt, nur der Ort der zweiten Hälfte steht ausdrücklich in der Liste. Die Regeln für die Dokumentprüfung sind nach `.ara/.markdownlint-cli2.jsonc` gewandert, der Aufruf bekommt den Pfad mit: `npx --yes markdownlint-cli2@0.18.1 --config .ara/.markdownlint-cli2.jsonc "**/*.md"`.
- Der Klon bringt keine App mehr mit. Die Referenz-App unter `apps/urlaubsantrag/` ist weg, samt ihrer Ausnahme in der `.gitignore` und ihrem Plan; `apps/` gehört ganz dem Nutzer. Was sie zeigte, steht jetzt in der Vorlage unter `.ara/templates/app/`: eine mit `--new` angelegte App reicht einen Vorgang ein, startet den Flow `freigabe`, hält an der Freigabe an, ein Mensch entscheidet in Arasul, und danach steht der Vorgang auf genehmigt oder abgelehnt, mit dem Namen dessen, der entschieden hat, und dem Satz, den der Flow geschrieben hat. Ohne Arasul bleibt der Vorgang ohne Entscheidung, und die Seite sagt das. Der Selbsttest fährt genau das gegen das Backend der Vorlage, mit einem gespielten Gerät.
- Die Oberfläche der Vorlage ist aus sechs Bausteinen gebaut, die die Namen des Arasul-Designsystems tragen, Kopf, Liste, Karte, Formular, Meldung, Menü, in `frontend/src/bausteine.jsx`, mit den Regeln in `stil.css` und den Werten in `design.css` aus dem Spiegel. Die Seite in `app.jsx` ist nur daraus zusammengesetzt, damit, wer dazubaut, einen Baustein nimmt und keine zweite Karte neben die erste schreibt. Die Bausteine aus dem Produkt selbst, `packages/marken` aus Phase D7, liegen noch nicht bei: dafür braucht es den Spiegel, und das ist der offene Punkt nach diesem Stand.

## 0.12.0 (2026-08-28)

Kontrakt: bis 3

- Der Orin, bevor er ein Linux hat, ist eine Anleitung mit Prüfschritt je Abschnitt, `.ara/knowledge/flash-orin.de.md`: der x86-64-Host, das Release-Paket, der erste Benutzer vor dem Flash mit `l4t_create_default_user.sh`, der Recovery-Handgriff, der Flash, das Netz über das USB-C-Kabel unter `192.168.55.1`, und ab dort das Kit von selbst. Dokumentiert, nicht automatisiert. Jeder Schritt nennt, ob er aus NVIDIAs Dokumentation zur Fassung 36.4.4 kommt oder von einem laufenden Orin, und nichts darin gilt als verifiziert: das Testgerät wurde dafür nicht geflasht. Der Selbsttest hält fest, dass jeder Abschnitt einen Prüfschritt trägt.
- Ab dem laufenden Linux arbeitet das Kit selbst, und das Stück nach der Installation ist die Selbstheilung: `node .ara/tools/heal.mjs --device <gerät>` startet, was von Arasul nicht läuft, ein Container nach dem anderen, prüft, dass es gewirkt hat, und protokolliert jeden Schritt in der Geräteakte unter Prüfungen und in `interventions.json` daneben, mit Zustand davor, Zustand danach und dem Weg zurück als Befehl. `--undo <id>` führt genau diesen Weg zurück aus und weist nach, dass der Stand davor wieder da ist. `--plan` sagt, was es täte, und ändert nichts.
- Drei Grenzen, im Code und im Selbsttest: nur Container des Arasul-Verzeichnisbaums, nie der Bootloader oder das System, und nur, was einen Weg zurück hat. Ein Container außerhalb des Baums bleibt liegen und steht so im Bericht. Ein Container, der läuft und unhealthy meldet, bräuchte einen Neustart, und der hat keinen Weg zurück: das Kit fragt stattdessen, mit den letzten Protokollzeilen des Containers. Es fragt erst, wenn es aufgibt.

## 0.11.0 (2026-08-28)

Kontrakt: bis 3

- `/device` erkennt ein Gerät, ohne dass ihm etwas darüber gesagt wird. Es liest, was das Gerät über sich sagt, Hersteller aus `/sys/class/dmi/id/sys_vendor`, Modell, Architektur, laufendes System, Erreichbarkeit, und gibt jede Angabe mit der Stelle aus, die sie hergibt.
- Welche Hardware das Kit kennt, steht jetzt unter `.ara/knowledge/devices/`, ein Blatt je Gerät, in beiden Sprachen, für Orin, Thor und DGX Spark. Jedes Blatt trägt seinen Stand und seine Quelle, und zur Laufzeit wird nichts recherchiert. Ein neues Gerät ist ein neues Blatt und keine neue Zeile mehr in `lib/device.mjs`.
- Vor jedem Lauf, und vor jedem Eingriff ein zweites Mal, sagt `/device`, wie gut das Profil belegt ist: das Feld `verification` aus dem Plattformkatalog des Produkts, aus dem Spiegel gelesen. `live` heißt an echter Hardware verifiziert, `emulation` heißt nur unter Emulation geprüft, `follow-up` heißt nach Herstellerdoku gebaut. Ohne Spiegel sagt das Kit, dass es die Stufe nicht lesen kann, und rät keine.
- Das Katalogprofil landet nur dann in `device.md`, wenn der Spiegel es wirklich führt und der Speicher zur Fassung passt. `orin-64` auf einem Orin mit 32 GB wäre eine Zusage über Speicher, die dieses Gerät nicht hält.
- `--probe <datei>` ist der Trockenlauf: Befunde aus einer Datei statt von einem Gerät, dieselbe Erkennung, dasselbe Profil, derselbe Verifikationsstand, aber geschrieben wird nichts und verändert auch nichts. Er verweigert `--install`, `--deploy-key` und `--admin-login`. So führt der Selbsttest Thor und DGX Spark, und verifiziert ist damit keines von beiden.
- Auf einem Rechner, der Arasul nicht trägt, endet der Lauf hilfreich: welche Geräte es heute tragen, nach den Blättern, dass Fragen zu Arasul kein Gerät brauchen, und ein ruhiger Satz zur Lizenz. Das Kit steht unter der Apache-Lizenz 2.0 und bleibt ohne Arasul brauchbar.
- `.gitignore` verankert die Nutzerordner am Wurzelverzeichnis. Ohne den führenden Schrägstrich schloss `devices/` auch `.ara/knowledge/devices/` aus, und dann wären die Geräteprofile in einem Klon nicht angekommen.

## 0.10.0 (2026-08-28)

Kontrakt: bis 3

- Englisch ist die Hauptsprache des Kits, Deutsch ist gleichwertig und vollständig. Jedes Dokument gibt es als Paar: `x.md` ist englisch, `x.de.md` deutsch, für das README, die Persona, das Wissen, die Befehle und die Gerüste unter `.ara/templates/`. Der Selbsttest zählt die Paare, damit keine Sprache still zurückfällt.
- `/init` fragt die Sprache in der ersten Runde mit Fragen, zusammen mit der Weiche Partner oder Unternehmen. Die Antwort steht als `language: de|en` in `business/profile.md`, und aus dem Feld liest jedes Werkzeug, in welcher Sprache es ausgibt. Im frischen Klon, bevor es ein Profil gibt, gilt Englisch.
- `commands.mjs` kopiert den Befehl in der Sprache des Profils, `--language` überstimmt das für `/init`, das die Befehle anlegt, bevor die Antwort im Profil steht. Was in `.claude/commands/` landet, behält immer den blanken Namen.
- Werkzeugausgaben stehen als Paar `t(en, de)` an der Stelle, an der sie entstehen. Der deutsche Zweig trägt wörtlich den Wortlaut, den das Kit vorher hatte.
- `--help` trägt beide Sprachen in einem Kopfblock, getrennt durch `=== deutsch ===`. Damit bleibt die Eigenschaft erhalten, wegen der es die Kopfhilfe gibt: sie kann nicht von der Erklärung wegdriften.
- Das Kit stellt sich als Selfhosting-Werkzeug für jedes Gerät auf, das per SSH erreichbar ist. Arasul ist im README ein eigener Abschnitt statt einer Voraussetzung.
- Impressum nach § 5 DDG im README, verlinkt aus der ersten Zeile. Das Vertragspapier unter `.ara/vorlagen/` und die Nachweise unter `.ara/nachweise/` bleiben deutsch: es ist rechtlich gebundener Text für den DACH-Raum.
- `.ara/commands/alle/` heißt jetzt `all/`, und `/kalkulation` heißt `/calculation`. Der abgelöste Befehl steht in `RETIRED` und wird beim nächsten `--apply` weggeräumt.
- Der Nummernkreis in `business/invoices.md` trägt sein Schema englisch (`## Assigned numbers`, Spalten `Number | Date | ...`). Ein früher angelegter Nummernkreis behält seine deutschen Namen, gelesen werden beide, und geschrieben wird in die Überschrift, die in der Datei steht.
- Die Skills unter `.claude/skills/` und `.env.example` sind englisch. Beides sind Anweisungen an Ara oder an den, der den Klon aufmacht, beides wird unter genau einem Namen geladen, und beides bleibt einsprachig wie `CLAUDE.md`. Die Skills hießen außerdem noch `kalkulation`, `diagnose`, `erweiterungen` und `verkauf`; jetzt heißt jeder wie sein Ordner.

## 0.9.1 (2026-08-28)

Kontrakt: bis 3

- Das Startpasswort des Administrators kommt aus dem Kit wieder heraus, ohne sichtbar zu werden. `node .ara/tools/device.mjs --name <geraet> --admin-login` meldet sich am Gerät an und gibt die Sitzung aus, `--token` gibt nur den Ausweis. Weg und Benutzername kommen aus `arasul-release.json`, wenn das Artefakt sie nennt, sonst aus `--login-path` und `--login-user`, und das Werkzeug sagt jedes Mal, woher es sie hat. Der Weg geht an der Schnittstelle entlang und nicht über SSH, er kommt darum ohne Anmeldenamen und Schlüssel aus und nimmt die Adresse aus `address` oder `api_base`.
- `secrets.mjs --show` zählt jeden Namen auf, den das Kit vergibt, nicht nur die Kit-Schlüssel. Das Startpasswort lag vorher unter `ARASUL_START_<geraet>` da, und dieses Blatt nannte den Namen nicht.
- Die Ausgabe des Installers wird mitgelesen statt durchgereicht, und dabei maskiert: Kit-Schlüssel und Startpasswort gehen nicht mehr im Klartext über den Bildschirm. Der Satz "Klartext wird nicht angezeigt" stimmt jetzt wieder.
- Neu am Ende von `/device`: **Was der Installer nicht konnte.** Seine Absagen, etwa eine fehlgeschlagene SSH-Härtung oder ein Firewall-Setup ohne Root-Rechte, stehen danach beisammen und in der Akte, statt in mehreren hundert Zeilen unterzugehen.
- Nach einer eigenen Installation trägt die Akte `tls: selfsigned`. Das Gerät stellt sein Zertifikat aus einer eigenen Geräte-CA aus, und der erste Aufruf gegen die Schnittstelle scheiterte sonst an `SELF_SIGNED_CERT_IN_CHAIN`.
- Die Fassung des Artefakts liest das Kit aus `arasul-release.json`, wenn keine Datei `VERSION` dabei ist. Spiegel, Geräteakte und der Ordnername am Gerät sagten sonst "unbekannt", obwohl die Zahl danebenlag.
- `/app` weiß ohne `--device`, was es selbst an ein Gerät geschickt hat: welche Fassung im Teststand steht und welche live ist, je App und Gerät. Ist die gebaute Fassung live, wird nicht wieder `--check` und `--deploy` vorgeschlagen, sondern der Plan und die README.
- Der Plan der Referenz-App lässt sich nicht mehr verschieben: `--plan-aktiv` und `--plan-erledigt` verweigern jeden Plan, der in der Versionsverwaltung liegt. Der Spiegel behält beim Auspacken seinen `.gitkeep`. Beides machte den frischen Klon schmutzig.

## 0.9.0 (2026-08-28)

Kontrakt: bis 3

- Der Installer wird so gerufen, wie das Artefakt es sagt: der Einstiegspunkt kommt aus `arasul-release.json`, nicht aus dem Gedächtnis des Kits, und er bekommt Startpasswort und Netzname mit. Nur dabei entstehen am Gerät Netzname, Fassung, Startpasswort und die Erstausgabe. Nennt das Artefakt keinen Einstiegspunkt, hält das Kit an, statt zu raten.
- Das Startpasswort würfelt das Kit und legt es in die Geheimnis-Ablage. Die Geräteakte trägt nur den Namen des Eintrags, in `start_password_ref`, und den Netznamen in `net_name`.
- Das Artefakt wird nach `$HOME/arasul-<fassung>` geschoben und nicht mehr nach `$HOME/arasul`. Das Kit fand sonst beim nächsten Lauf sein eigenes Paket und hielt es für eine Installation.
- Die Spurensuche unterscheidet drei Lagen statt zwei: die Plattform läuft, es liegen nur Reste da, oder da ist nichts. Über Reste hinweg wird nur mit `--despite-traces` installiert, und das gehört vorher bestätigt.
- Überall, wo das Kit packt oder auspackt, bleiben die `._`-Beiwerkdateien von macOS draußen. 1124 davon gingen mit einem Artefakt an ein Gerät, und Traefik stieg an einer davon aus.
- `secrets.mjs --set` nimmt den Wert von der Standardeingabe, wenn kein Terminal dranhängt. Ohne das blieb ein Token in einer nicht-interaktiven Sitzung auf "fehlt".
- Jedes Werkzeug beantwortet `--help` mit seiner Kopfhilfe und tut sonst nichts. Vorher führte `device.mjs --help` eine Geräteprüfung aus und `mirror.mjs --help` lud den Spiegel.
- Neu: `node .ara/tools/mirror.mjs --docs` zeigt, welche Anleitungen mit dem Artefakt kamen. Das Wissen zu `/device` und `/maintain` nennt darüber den Weg zum ersten Mitarbeiter und zur ersten Freigabe, auch ohne Browser.
- `.env.example` schickt niemanden mehr zu `/start`. Den Befehl gibt es seit E1 nicht mehr.

## 0.8.0 (2026-08-27)

Kontrakt: bis 3

- Neuer Befehl `/invoice`, nur im Partnerzweig und nur mit `invoice: yes` im Profil: die Rechnung entsteht aus dem Angebot der Kundenakte, bekommt ihre Nummer aus dem Nummernkreis und wird als ZUGFeRD-PDF gedruckt. Im PDF steckt die Rechnung noch einmal als `factur-x.xml` nach EN 16931, damit die Buchhaltung des Kunden sie einliest, statt sie abzutippen.
- Die Pflichtangaben nach § 14 Abs. 4 UStG sind eine Prüfliste, die vor dem Druck rot wird. Fehlt eine, wird nicht gedruckt: eine unvollständige Rechnung berechtigt den Kunden nicht zum Vorsteuerabzug, und das fällt bei ihm auf.
- Der Nummernkreis liegt in `business/invoices.md` und gehört dem Partner. Fortlaufend je Jahr, ohne Lücke, ohne Zurückdrehen. Eine verworfene Rechnung wird storniert, nicht gelöscht, und ihre Nummer bleibt vergeben.
- Ein Beleg, eine Wahrheit: die Zahlen im XML kommen aus derselben Tabelle, die gedruckt wird. Geprüft wird das Ergebnis gegen die Geschäftsregeln der EN 16931, und der Selbsttest sagt dazu, was ungeprüft bleibt.
- Die Kundenakte führt jetzt die Anschrift in `street`, `postcode` und `city`, dazu `country` und `vat_id`. Eine Rechnung braucht sie einzeln, ein Angebot ohnehin.
- `pdf.mjs` druckt kein Frontmatter mehr. Ein Beleg trägt seine maschinenlesbaren Felder im Kopf, und die sind keine Zeile für den Kunden.

## 0.7.0 (2026-08-27)

Kontrakt: bis 3

- Das Wissen ist auf die Plattformdienste geschnitten: `.ara/knowledge/platform-services.md` beschreibt Anmeldung, Freigaben, Flows, die KI-Schnittstelle mit Schlüssel und den Weg für fremde Werkzeuge, dazu die Sicherung und was ohne Arasul fehlt. Als Verfahren, ohne einen einzigen abgeschriebenen Produktwert.
- Neues Werkzeug `check-docs.mjs`: es liest jede Route, die im Wissen des Kits steht, und prüft sie mit `--device` live am Gerät, mit dessen eigener Endpunktliste als Maßstab. Was dort nicht mehr existiert, fällt auf, bevor ein Partner danach arbeitet.
- Neues Werkzeug `service-description.mjs`: die Leistungsbeschreibung entsteht mit Werten vom Gerät, Softwarestand, Kontraktfassung, Modelle und Apps, jeder Wert mit seiner Quelle im Dokument. Was ungemessen blieb, bleibt Platzhalter und wird genannt.
- `/maintain` liest mit, welche Modelle am Gerät liegen, gefunden über den Kontrakt und nicht über einen geratenen Pfad.
- Der Stand des Kits hat eine Nummer. `/init` nennt Stand, Neues und die Verträglichkeit zum Gerät, statt nur eine Liste geänderter Dateien zu zeigen.

## Vor 0.7.0

Frühere Stände trugen keine Nummer. Was vor 0.7.0 geschah, steht in der
Git-Geschichte des Kits, hier die Reihe der abgeschlossenen Phasen:

| Datum | Phase |
|---|---|
| 2026-08-27 | E6: der Kunde hat Geräte, das Angebot rechnet aus dem Blatt, die Wartung misst am Gerät |
| 2026-08-27 | E5: `/app` baut eine App aus der Vorlage und hält sie an, bis ein Mensch entscheidet |
| 2026-08-27 | E4: das Kit versteht Kontraktfassungen, packt Flows mit, findet die Schnittstelle hinter einem Tunnel |
| 2026-08-26 | E3: `/device` legt die Akte an, prüft SSH, erkennt Hardware und urteilt |
| 2026-08-26 | E2: `/init` mit der Weiche Partner oder Unternehmen |
| 2026-08-26 | E1: Grundriss, `/init` statt `/start` und `/update`, das Papier unter `.ara/` |
