# Verfahren: /device

> **Wann brauchst du das?** Bei `/device`: ein Gerät anlegen, prüfen, beurteilen, und
> danach wissen, was als Nächstes kommt. Von der Akte bis zur Abnahme.

## Was `/device` tut

Ein Befehl, zwei Lagen. **Ohne Akte** legt er sie an und prüft das Gerät. **Mit Akte**
prüft er erneut und sagt, wo es steht. Beides macht dasselbe Werkzeug:

```
node .ara/tools/device.mjs --host <adresse> --user <name> --name <gerät>   erstes Mal
node .ara/tools/device.mjs --host <adresse> --name <gerät>                 erstes Mal, nur HTTPS
node .ara/tools/device.mjs --name <gerät>                                  jedes weitere Mal
node .ara/tools/device.mjs --name <gerät> --json                           für die Auswertung
```

**Ohne `--user` entsteht die Akte über HTTPS** (`ssh: none`): Apps bauen braucht kein SSH. Das
Werkzeug misst Adresse und Zertifikat und liest mit einem Kit-Schlüssel den Kontrakt; Hardware und
Urteil bleiben offen, bis `--user` nachgereicht wird. Installation und Lizenz verlangen SSH.

Bei einem Kundengerät kommt `--customer <kunde>` dazu. Das Werkzeug:

1. legt die Akte `device.md` aus `.ara/templates/device.md` an, falls sie fehlt,
2. prüft die SSH-Verbindung mit Schlüssel, ohne Passwortabfrage,
3. lässt auf dem Gerät ein Leseskript laufen: Hardware, System, Speicher, Docker,
   Ollama als Programm oder als Container, Hinweise auf Arasul,
4. erkennt daraus das Gerät, ohne Vorwissen, und sagt, wie gut das belegt ist,
5. fällt das Urteil und schreibt Befund, Profil und Urteil in die Akte, unter „Prüfungen",
6. liest den Kontrakt des Geräts, wenn dort eine Schnittstelle zu erwarten ist, und sagt,
   ob dieses Kit ihn versteht,
7. merkt sich das Gerät in `.ara/state.json`,
8. nennt den nächsten Schritt.

**Schritt 6 ist der, der eine Suche an der falschen Stelle erspart.** Der Kontrakt trägt
die Zahl, auf der das Gerät steht, und das Kit kennt die höchste, die es versteht. Ist das
Gerät weiter, sagt `/device` es beim ersten Kontakt und nennt den einen Weg heraus,
`node .ara/tools/update.mjs`. Bis 0.19.1 kam das erst beim Einspielen heraus, als „Nichts
eingespielt", und am 30.08.2026 suchte ein Partner es drei Stunden in seiner App. Die Zahl
geht als `contract` in die Akte, damit `/init` sie ohne das Gerät wiederfindet. Was nicht
zu lesen war, bleibt ungemessen und wird als solches genannt: eine Plattform, die gerade
hochkommt, sagt nichts über ihre Fassung.

Es liest nur. Eingriffe sind `--install`, `--deploy-key` und `--admin-call` mit einem anderen
Verb als GET, alle weiter unten, alle nur auf Wunsch und nach Bestätigung.

## Was geklärt sein muss

Die Regel steht in `AGENTS.md`, „Every command asks to full depth". Was das Gerät selbst sagen kann (Hardware, System, Docker, Dienste), liest du per SSH, du fragst den Menschen nicht danach.

- Welches Gerät es ist, und ob es einem Kunden oder dem Haus gehört.
- Wie man hinkommt: Adresse, SSH-Benutzer, Port, Name des Schlüssels, und von wo.
- Wozu es dient: welche Last, wie viele Leute, welche Apps. Das entscheidet das Urteil.
- Worauf Arasul laufen soll: ein Server ist da, mieten, kaufen, oder über Arasul (`--where`). Gefragt auch dann, wenn dieser Rechner reichen würde.
- Das Urteil und was daraus folgt, und getrennt davon, ob Sprachmodelle am Gerät laufen oder über einen Anbieter.
- Bei einem gemieteten Server: ob die Firma schon ein privates Netz hat und wer sonst das Konto dafür anlegt, und wohin die Sicherung außerhalb geht (`.ara/knowledge/off-site-backup.de.md`). Steht alles, einmal: privates Netz (empfohlen) oder eine eigene Adresse.
- Arasul: ob schon ein Installationscode da ist, und sonst, welche Stufe passt. Einmal gefragt, ein Nein bleibt vermerkt.
- Wie weit die Einrichtung ist: die Phase im Laufzettel.
- Für den ersten Mitarbeiter: wer, und mit welcher Rolle.
- Wohin die Sicherung geht.
- Bei der Übergabe: wer dabei ist und wer unterschreibt.

Was offen ist, steht als Annahme mit Datum in der Gerätedatei. Ein Hardwarewert ist nie eine Annahme, er wird gemessen.

## Wo die Akte liegt

| Gerät | Ort | Aufruf |
| --- | --- | --- |
| ohne Kunden, beide Zweige | `devices/<gerät>/` | `--name <gerät>` |
| Kundengerät, nur Partner | `customers/<kunde>/devices/<gerät>/` | `--customer <kunde> --name <gerät>` |

Ein Unternehmen hat nur den ersten Fall. Ein Partner hat beide: die eigenen Geräte
(Vorführung, Übung, eigener Betrieb) liegen unter `devices/`, die der Kunden unter dem
Kunden. Kein Scheinkunde für ein eigenes Gerät, das verfälscht jede Auswertung.

**Gerätename:** klein, Ziffern, Bindestriche. Bei Kundengeräten nach Standort oder Rolle
(`zentrale`, `werk2`, `praxis-eg`), nicht nach Modell: das Modell steht in der Akte und
kann sich ändern, der Standort bleibt. Bei Geräten ohne Kunden ist das Modell ein guter
Name (`orin`, `dgx-spark`), weil der Standort sie nicht unterscheidet.

## Erkennung, und wie gut sie belegt ist

**Dem Werkzeug muss über das Gerät nichts gesagt werden.** Es liest, was das Gerät über
sich sagt, und gibt fünf Dinge aus, jedes mit der Stelle, die es hergibt: ob es erreichbar
ist, den Hersteller (`/sys/class/dmi/id/sys_vendor`), das Modell
(`/proc/device-tree/model` oder DMI), die Architektur und das laufende System.

Daraus wird das **Geräteprofil**, und das gibt das Werkzeug als eigenen Abschnitt aus:

- **Das Kit-Profil.** Ein Blatt je Gerät unter `.ara/knowledge/devices/`, und das Blatt
  sagt, von wann es ist und woher seine Kenntnis stammt. Das ist eine Aussage über
  Hardware, nicht über das Produkt, und sie steht geschrieben: zur Laufzeit wird nichts
  recherchiert. Passt kein Blatt, sagt das Werkzeug das, statt etwas Ähnliches
  hinzustellen.
- **Das Katalogprofil.** Das Profil, das das Produkt für diese Hardware führt. Es wird
  nur genannt, wenn der Spiegel es wirklich hat, und nur, wenn der Speicher zur Fassung
  passt: `orin-64` auf einem Orin mit 32 GB wäre eine Zusage über Speicher, die dieses
  Gerät nicht hält.
- **Der Verifikationsstand.** Das Feld `verification` aus dem Katalog, aus dem Spiegel
  gelesen. `live` heißt an echter Hardware verifiziert, `emulation` heißt nur unter
  Emulation geprüft, `follow-up` heißt nach Herstellerdoku gebaut und an keinem Gerät
  erprobt.

**Diese Zeile steht vor jedem Eingriff, nicht danach.** Wer auf einem Gerät installiert,
soll vorher gelesen haben, worauf sich das Kit stützt und wie weit das trägt. Ohne Spiegel
gibt es keine Stufe, und dann sagt das Werkzeug, dass es sie nicht lesen kann. Es rät
keine.

Über ein Gerät, das nicht dasteht, lässt sich auch reden:

```
node .ara/tools/device.mjs --name thor --probe <datei mit befunden>
```

Das ist der Trockenlauf. Dieselbe Erkennung, dasselbe Profil, derselbe
Verifikationsstand, Befunde aus einer Datei statt von einem Gerät. **Er schreibt nichts
und verändert nichts**, und er verweigert `--install`, `--deploy-key` und
`--admin-login`. So findet ein Partner heraus, was das Kit über ein Gerät sagen würde,
bevor er es kauft.

## Das Urteil

Zwei Fragen, getrennt beantwortet: Trägt das Gerät Arasul, und trägt es eigene Sprachmodelle
(`local_ai` in der Akte)?

| Urteil | Woran erkannt | Was folgt |
| --- | --- | --- |
| **unterstützt** (`supported`) | ein Blatt unter `.ara/knowledge/devices/`, dessen `support` das sagt | Weiter unten bei „Nach dem Urteil" |
| **passt, an so einem Gerät noch nicht erprobt** (`fits`) | 64-Bit-Linux auf x86, genug Speicher und Platte, mit oder ohne Grafik | Derselbe Weg, ohne Sprachmodelle am Gerät. Sag den Satz, bevor du installierst |
| **noch nicht erprobt, mit geführter Anpassung möglich** (`adapt`) | anderes 64-Bit-Linux, ein angekündigtes Gerät, oder ein offener Punkt wie zu wenig Platte | `.ara/knowledge/server.de.md`, „Anpassen", und `--untried` |
| **ein Arbeitsplatz, kein Server** (`workstation`) | ein Mac, Windows, auch das Linux in Windows | Hier bauen. Worauf Arasul läuft: `--where` |
| **trägt Arasul nicht, wir merken es vor** (`unsupported`) | kein 64-Bit-Linux | Vorgemerkt in der Akte mit Datum. `--where` |

Welche Hardware das Kit mit Namen kennt, steht in den Blättern, ein neues Gerät ist ein neues Blatt; die
Regel für alles andere steht in `.ara/tools/lib/device.mjs`. Was auf einem Gerät gilt (Modell, Engine,
Speicher), steht weiter nur im Spiegel: `.ara/knowledge/identify-device.de.md`. Eine Akte mit dem Urteil
`soon` ist älter als 0.112.0, die nächste Prüfung erneuert es.

**Vormerken** heißt: `verdict` und `noted_on` stehen in der Akte. Damit bleibt sichtbar,
welche Geräte nachgefragt wurden, und der Mensch kann das ans Produktteam geben.

**Ohne Arasul endet es hier, und es endet hilfreich.** Das Werkzeug schließt mit drei
Dingen, und keines davon ist ein Verkaufsgespräch: was Arasul brächte, in einem Satz
(Anmeldung, Teststand und Live-Schaltung für Apps, Freigaben, Flows, Sicherung und
Wartung), welche Geräte es heute tragen, nach den Blättern, und ein ruhiger Satz zur
Lizenz. Das Kit steht unter der Apache-Lizenz 2.0 und bleibt ohne Arasul brauchbar; was
Arasul kostet, steht unten unter „Der Installationscode", und das Werkzeug sagt es in einem Satz.

**Fragen zu Arasul brauchen kein Gerät.** Wer das Kit auf seinem Rechner ausprobiert und
dann fragt, was das eigentlich ist, bekommt eine Antwort, aus
`.ara/knowledge/extensions.de.md` und beim Partner aus dem Skill `sales`, und ein ehrliches
„das weiß ich nicht" dort, wo die Antwort ein Produktwert wäre, an den das Kit nicht
herankommt. Sag nicht mehr, als gefragt war, es sei denn, der Mensch fängt an.

## Wenn SSH nicht steht

Das Werkzeug legt die Akte trotzdem an und trägt `ssh: refused` ein. Dann gilt der
Reihe nach:

1. `node .ara/tools/find-device.mjs --host <adresse>`: antwortet dort überhaupt etwas?
2. Schlüssel ausrollen, Verfahren `.ara/knowledge/remote-access.de.md`. Der private
   Schlüssel bleibt in `~/.ssh`, im Kit steht nur sein Name.
3. Noch einmal `node .ara/tools/device.mjs --name <gerät>`.

Ist das Ziel dieser Rechner selbst (`localhost`) und SSH aus, prüft das Werkzeug lokal
und schreibt `ssh: local` in die Akte. Das reicht für die Akte, nicht für Fernzugriff.

**Apps bauen braucht kein SSH.** Läuft Arasul schon und hat jemand ein Konto als Administrator,
kommt der Kit-Schlüssel über HTTPS, „Der Kit-Schlüssel" weiter unten. SSH braucht es zum
Installieren, für die Prüfung der Hardware und für `/maintain`, nicht für `/app`.

## Docker und Ollama

Das Werkzeug erkennt beide und sagt, ob sie da sind. Aufsetzen tut es nur auf Wunsch:

```
node .ara/tools/device.mjs --name <gerät> --install docker,ollama
```

Das ist ein Eingriff der Stufe 2 (`.ara/knowledge/security.de.md`): vorher Absicht, Ziel
und Rückweg nennen und bestätigen lassen. Es läuft nur auf Linux, braucht Root am Gerät
und nutzt die Installationswege der Hersteller. Auf einem Mac bleibt es Handarbeit, das
sagt das Werkzeug selbst. Nach der Installation prüft es erneut, damit die Akte den
Zustand trägt, nicht die Absicht.

**Verlangt sudo auf dem Server ein Passwort**, wie nach jeder gewöhnlichen Installation von Ubuntu Server,
hält das Kit an, bevor es etwas ändert, und nennt eine Zeile. Der Mensch ruft sie einmal an einem eigenen
Terminal auf und gibt das Passwort dort ein, nie dir. Dasselbe gilt vor `--install arasul`.

**Docker Compose bleibt, wie Docker es liefert.** Nur ältere Fassungen von Arasul brechen mit Compose 5
mittendrin ab. Ob das geholte Artefakt dazugehört, liest das Kit darin nach: dann hält `--install arasul`
vor der Installation an und nennt `--install docker`, und das nimmt die jüngste 2er-Fassung aus der
Paketquelle von Docker. Sonst fasst es Compose nicht an.

**Ein gemieteter Server braucht als Drittes ein privates Netz**, `--install private-network`, und zwar
vor Arasul. Das Kit erkennt so einen Server an seiner öffentlichen Adresse oder am Anbieter und nennt
den Schritt von selbst: `.ara/knowledge/server.de.md`, „Mieten“. Ein Gerät im Firmennetz fragt es nie
danach.

**Ollama kann als Programm auf dem Gerät liegen oder in einem Container fahren.** Das
Werkzeug erkennt beides und sagt, was es gefunden hat: `present` für das Programm,
`container` mit dem Namen des Containers, `missing` für nichts davon. Auf einem Gerät mit
Arasul ist der Container der Normalfall, und dort wäre „fehlt" falsch: ein zweites Ollama
danebenzusetzen hieße, ein zweites Modell in denselben Speicher zu legen. Aufsetzen bietet
das Werkzeug deshalb nur an, wo wirklich nichts läuft.

Auf einem Gerät, das nicht unterstützt ist, sind Docker und Ollama trotzdem sinnvoll:
damit lassen sich Apps bauen und Modelle ausprobieren. Was fehlt, ist Arasul.

## Nach dem Urteil: unterstützt

Ab hier gilt die Schleife jeder Einrichtung: **Vorbedingung prüfen, tun, nachweisen, in
den Laufzettel schreiben.** Das Gedächtnis ist der Laufzettel, nicht das Gespräch, weil
eine Einrichtung Stunden dauert und Sitzungen überlebt.

```
node .ara/tools/runsheet.mjs --create --device <gerät>            anlegen
node .ara/tools/runsheet.mjs --device <gerät> --show               Stand lesen
node .ara/tools/runsheet.mjs --device <gerät> --phase <n> --state <done|paused> \
  --entry "Was getan wurde. Nachweis: was du geprüft hast und was dabei herauskam."
```

Bei Kundengeräten mit `--customer <kunde>`. Ein Eintrag ohne Nachweis ist wertlos.
„SSH gehärtet" sagt nichts. „SSH gehärtet, Anmeldung mit Passwort wird jetzt abgelehnt,
mit Schlüssel geht sie" ist ein Nachweis. Klemmt etwas: `--state paused`, sagen, was du
siehst, nicht über den Fehler hinweg weiterprobieren.

Die Phasen des Laufzettels und was in jeder gilt:

- **0 Vorbereitung.** Netzfrage klären mit dem, der das Netz betreut: feste Adresse,
  Internet, Firewall. Token hinterlegt? `node .ara/tools/secrets.mjs --show` sagt es, ohne
  den Wert zu zeigen. Rückfallplan festlegen: was passiert, wenn es nicht fertig wird.
  Zeit ehrlich schätzen.
- **1 Betriebssystem.** Nur, wenn das Gerät noch keins hat oder ein anderes braucht.
  Verfahren `.ara/knowledge/boot-and-flash.de.md`, bei einem Jetson AGX Orin
  `.ara/knowledge/flash-orin.de.md` mit Prüfschritt je Abschnitt. Ein Datenträger wird nur
  nach ausdrücklichem Ja beschrieben.
- **2 Erstkontakt.** Hat `/device` schon erledigt: SSH steht, die Akte hat Adresse,
  Anmeldename, Port und Schlüsselname. Ab jetzt läuft jeder Befehl über
  `node .ara/tools/remote.mjs --device <gerät> --command "…"`.
- **3 Arasul installieren.** Ein Aufruf, siehe „Arasul installieren" weiter unten:
  `node .ara/tools/device.mjs --name <gerät> --install arasul`, mit `--keep-ssh`, wenn SSH
  bleiben muss, wie es ist. Ausgabe mitlesen, bei Fehlern anhalten. Nachweis: der Kontrakt des Geräts lässt sich lesen und passt zum Kit,
  `node .ara/tools/app.mjs --device <gerät> --contract`. Ist der Installer durch und läuft die
  Plattform, setzt das Werkzeug `status: installed`; nach einem abgebrochenen Versuch bleibt `installing`.
- **4 Nachbereitung.** Erst prüfen, ob etwas fehlt, das Produkt erledigt manches
  selbst. Das Standardmodell: der Installer holt es im Hintergrund, ob es kam und wie lange
  das dauert, steht unten unter „Das Standardmodell", Namensauflösung, Zugang härten (erst wenn die
  Schlüsselanmeldung nachweislich läuft, und die laufende Sitzung offen halten),
  Netzabsicherung, Fernzugriff nach `.ara/knowledge/remote-access.de.md`. Ändert sich Port
  oder Anmeldename: sofort in `device.md` nachziehen.
- **5 Nachweis.** Prüfliste in `.ara/knowledge/handover.de.md`. Dienste gesund auch nach
  Neustart, ein echter Fall mit KI liefert eine sinnvolle Antwort, wo KI eingerichtet ist, ein Ablauf
  hält an seiner Freigabe an und läuft weiter, Fernzugriff von außerhalb des Netzes. Der letzte Punkt wird am
  häufigsten übersprungen, Mobilfunk reicht zum Prüfen.
- **6 Abnahme.** `handover.md` aus dem Laufzettel, Kurzanleitung aus
  `.ara/templates/quickstart.md`, Zugänge übergeben, Not-Aus zeigen. `status: live` und
  `accepted_on` in `device.md`, Laufzettel auf `done`. Beim eigenen Gerät gibt es
  niemanden, dem übergeben wird: dann bleiben `device.md`, Laufzettel und der Nachweis
  aus Phase 5.

Trägt das Gerät Arasul schon, wenn `/device` es findet, ist das kein Fall für die
Einrichtung, sondern für den Kit-Schlüssel und danach für `/maintain`.

**Ab dem laufenden Linux arbeitet das Kit selbst**, und das Stück nach der Installation ist
die Selbstheilung: läuft etwas von Arasul nicht mehr, startet
`node .ara/tools/heal.mjs --device <gerät>` es wieder, nur im Verzeichnisbaum von Arasul, nie
am Bootloader, mit jedem Schritt in der Geräteakte und einem Weg zurück je Schritt
(`--undo <id>`). Es fragt erst, wenn es aufgibt. Verfahren:
`.ara/knowledge/self-healing.de.md`.

## Arasul installieren

**Zwei Wege führen zu einem Gerät mit Arasul, und beide enden am selben Punkt:** einem
Gerät, dessen Kontrakt das Kit lesen kann, und einem Kit-Schlüssel in der Akte.

| Lage | Was zu tun ist |
| --- | --- |
| Das Gerät läuft schon (`arasul: running`) | Nur der Schlüssel fehlt: `--deploy-key`, über HTTPS mit einem Konto als Administrator, ohne SSH |
| Das Gerät ist leer, und das Urteil lässt es zu | `--install arasul`, auf einem nicht erprobten mit `--untried`, der Schlüssel kommt danach von selbst |

### Der Installationscode

**Das Kit ist kostenlos, Arasul auf einem Gerät ist ein Abo je Firma.** Darum stellt sich die
Frage nach dem Code hier und sonst nirgends: `/init` braucht keinen und fragt nicht danach.
**Einen Befehl zum Kaufen gibt es nicht.** Der Weg hängt an `/device`, an der Stelle, an der das
Urteil eine Installation zulässt, und führt in einem Zug von der Frage über die Kasse zur Installation.

**Preise und Nutzergrenzen stehen nur an einer Stelle im Kit**, `.ara/tools/lib/plans.mjs`, und
ihre Quelle ist <https://www.arasul.de/preis>. Du nennst sie so, wie das Werkzeug sie ausgibt, und
schreibst sie in keine Akte und kein Verfahren. Zu den Stufen gehört:

- Nutzer ist jedes aktive Konto am Gerät, auch das des Administrators.
- Der Installationscode hat die Form `ara_` und 32 Hexzeichen. Er öffnet den Download und schaltet
  das Gerät frei. Er bindet sich an das erste Gerät, das ihn einlöst, siehe „Die Lizenz". Der Code
  selbst geht nie aufs Gerät, nur die Lizenz.

**Wie es läuft, im Interview-Werkzeug, nie im Fließtext:**

1. `/device` liefert ein Urteil, das eine Installation zulässt, nichts von Arasul läuft, kein Code ist
   hinterlegt. **Vor der Frage liest du vor, was die Prüfung ergab**, und die Zusage zur Erstattung, wenn
   das Werkzeug eine ausgibt. Kaufen geht auch ohne passendes Gerät, `--licence`; sag dann, dass ein
   Server noch fehlt. Nennt das Werkzeug Gratismonate, liest du auch das vor, mit der begrenzten Anzahl.
   **Versprich nie, dass noch ein Platz frei ist**, das zeigt nur die Kasse.
   Unter „Arasul kaufen" legt das Werkzeug die fertige Frage hin: Start, Team, Firma mit Preis und
   Nutzergrenze, und „Ich habe schon einen Code". Du stellst genau diese Frage, die empfohlene
   Stufe zuerst. Empfohlen wird nach `users` im Profil, bei einem Kundengerät aus dessen Akte.
   Steht dort keine Zahl, frag zuerst danach und trag sie ein.
2. **Eine Stufe:** `node .ara/tools/device.mjs --licence --stage <start|team|firma>` nennt den Link
   zur Kasse, mit `--yearly` für die jährliche Zahlung. Zeig den Link und biete an, ihn im Browser
   zu öffnen; bei Ja derselbe Aufruf mit `--open`. Bezahlt wird dort vom Menschen, nie von dir.
   Für die Gratismonate `--free` statt `--yearly`. Steht „Gratis" an der Kasse nicht zur Wahl, sind alle
   Plätze vergeben: die Seite zeigt dann das bezahlte Abo, und das sagst du, bevor jemand abschickt.
   Gehört das Gerät einem Kunden, häng `--customer <kunde>` an: die Kasse fragt dann nach dessen
   Firma, und die Lizenz lautet auf sie.
3. **Bitte um den Code.** Nach der Zahlung steht er auf der Seite, derselbe kommt per Mail. Der
   Mensch fügt ihn hier ins Gespräch ein.
4. **Der Code geht über den Eingangszettel hinein, nie über einen Befehl**, und du wiederholst ihn
   nie im Text. Schreib ihn mit deinem Dateiwerkzeug nach `business/.installation-code`, sonst
   nichts hinein, und ruf auf:

   ```
   node .ara/tools/device.mjs --licence --store
   ```

   Das Werkzeug liest den Zettel und löscht ihn sofort, auch wenn der Code nicht taugt. Es prüft die
   Form, fragt das Portal, legt den Code unter `ARASUL_TOKEN` in der gewählten Ablage ab und sagt,
   auf welche Akten eine Installation passt. **Eine Akte:** es nennt den Aufruf. **Mehrere:** du
   fragst, welches Gerät es sein soll. **Keine:** erst `/device <name>`. Der Riegel blockiert jeden
   Befehl, in dem ein Code steht.
   **Ein Code aus den Gratismonaten geht mit `--store --free` hinein.** Welcher es ist, sagt das Portal
   nicht, frag also, wenn es nicht klar ist. Das Werkzeug zeigt dann die Liste der technischen Rückmeldung
   und eine Frage, siehe `.ara/knowledge/telemetry.de.md`. Ohne Ja wird nichts gesendet.
5. Danach `--install arasul` auf der gewählten Akte, als Eingriff der Stufe 2, weiter unten.
6. **Nein:** es bleibt in der Akte vermerkt, sonst passiert nichts, und du fragst in derselben
   Sitzung kein zweites Mal.

**Was schiefgehen kann**, und das Werkzeug sagt zu jedem Fall einen Satz und den nächsten Schritt:

| Fall | Was es heißt | Was weiterhilft |
|---|---|---|
| Form stimmt nicht | unvollständig kopiert | noch einmal vollständig einfügen |
| `token_ungueltig` | vertippt, widerrufen oder noch nicht bezahlt; das Portal unterscheidet das nicht | neu kopieren; bei Lastschrift ein paar Tage warten, danach gilt derselbe Code |
| `wartung_beendet` | das Abo oder die Gratismonate sind beendet, das Portal unterscheidet es nicht | das Abo unter <https://www.arasul.de/portal> erneuern oder neu abschließen; nach den Gratismonaten ein Abo abschließen |
| `artefakt_fehlt`, `quelle_weg` | der Code gilt und wird hinterlegt, nur der Download geht gerade nicht | dieselbe Installation in ein paar Minuten |
| `dienst_aus`, keine Antwort | über den Code sagt das nichts | später noch einmal, Verbindung prüfen |
| an ein anderes Gerät gebunden | zeigt sich erst beim Freischalten, nach der Installation | siehe „Die Lizenz" |

**Fragt jemand von sich aus nach dem Kauf, einer Lizenz oder einem Code**, in beliebigen Worten und
ohne Gerät im Satz: derselbe Weg, `node .ara/tools/device.mjs --licence`. Liegt schon ein Code und
soll ein weiteres Gerät dazukommen, `--licence --buy`.

**In einer Cloud-Sitzung** lässt sich kaufen, aber nicht installieren. Den Code fügt der Mensch erst
auf seinem Rechner ein, hier wäre er mit der Sitzung weg.

Du liest den Code nie selbst aus und zeigst seinen Wert nie an. `node .ara/tools/secrets.mjs
--show` sagt, ob einer hinterlegt ist, ohne den Wert.

### Der Ablauf

```
node .ara/tools/device.mjs --name <gerät> --install arasul
node .ara/tools/device.mjs --name <gerät> --install arasul --net-name werk2
```

Das ist ein **Eingriff der Stufe 2**, und er dauert. Vorher Absicht, Ziel und Rückweg
nennen und bestätigen lassen. Das Werkzeug hält vorher an sechs Stellen an, und jede ist
ein Nein und kein Vielleicht: keine Verbindung, ein Gerät, das Arasul nicht trägt, eine laufende
Plattform, kein Docker, ein gemieteter Server ohne privates Netz, kein Installationscode. Dann geht
es los:

1. **Der Installer wird geholt**, über `www.arasul.de/api/download` mit dem Installationscode, und landet
   als Spiegel in `.ara/mirror/`, mit Stand und Quelle in `STATE.json`. **Der Spiegel
   entsteht genau hier und sonst nirgends.**
2. **Er wird an das Gerät geschoben**, über die schon geprüfte SSH-Verbindung, nach
   `$HOME/arasul-<fassung>`, und dort ausgepackt. Der Code bleibt auf dem Rechner, von dem
   aus installiert wird.
3. **Der Installer läuft auf dem Gerät.** Wie er heißt, sagt das Artefakt selbst in
   `arasul-release.json`; das Kit liest es dort und rät nicht, und es liest dort auch die
   Fassung. Gerufen wird er mit Startpasswort und Netzname, denn **nur dabei entstehen
   Netzname, Fassung, Startpasswort und die Erstausgabe am Gerät**. Seine Ausgabe läuft
   über den Bildschirm, du liest mit, und das Kit liest mit: es maskiert dabei, was wie
   ein Schlüssel oder ein Passwort aussieht, auch wenn der Installer es fett oder farbig
   druckt. Bricht er ab, wird nichts schöngeredet: Ursache lesen, beheben, denselben
   Befehl noch einmal.
4. **Der Kit-Schlüssel wird angelegt**, und der, den der Installer angelegt hat, wird
   widerrufen, siehe unten.
5. **Der Bericht nennt den Spiegel**, der in diesem Lauf entstanden ist, mit Fassung, Datum
   und Quelle, und liest den Verifikationsstand daraus.

**`tls: selfsigned` trägt die Akte danach von selbst.** Ein frisch installiertes Gerät
stellt sein Zertifikat aus einer eigenen Geräte-CA aus. Ohne diesen Eintrag scheitert der
erste Aufruf gegen die Schnittstelle an `SELF_SIGNED_CERT_IN_CHAIN`, und zwar nach einer
Installation, die das Kit selbst gemacht hat. Bekommt das Gerät später ein Zertifikat, das
sich prüfen lässt, nimmst du den Eintrag von Hand wieder heraus.

**Das Startpasswort würfelt das Kit und legt es sofort in die Geheimnis-Ablage**, unter
dem Namen, den die Akte in `start_password_ref` trägt. Es steht in keinem Protokoll, in
keiner Ausgabe und in keiner Datei des Kits. Am Gerät steht es zusätzlich in der
Erstausgabe, die der Installer schreibt: das ist die Fassung, die dem Administrator des
Geräts gehört. Wer ein eigenes vergeben will, legt es vorher selbst ab, mit mindestens 8 Zeichen,
Großbuchstabe, Kleinbuchstabe und Ziffer, sonst nimmt der Installer es nicht an:

```
printf '%s' "<passwort>" | node .ara/tools/secrets.mjs --set <eintrag>
```

Passt ein abgelegtes nicht zu dieser Regel, ersetzt das Kit es vor der Installation und sagt das, aber nur,
solange am Gerät noch kein Konto entstanden sein kann. Liegt dort schon eine Datenbank oder eine `.env` von
Arasul, bleibt der Eintrag, wie er ist.

**Die erste Anmeldung macht der Mensch.** Nach der Installation nennt das Werkzeug alles dafür: die Adresse,
den Benutzernamen und wo das Startpasswort liegt. Gib alle drei weiter und sag dazu, dass der Browser beim
ersten Mal vor dem Zertifikat warnt. Das Passwort liest du nie aus. Danach ist der Eintrag in der Ablage
veraltet, denn Arasul verlangt sofort ein neues: vor dem ersten `--share` legt der Mensch seines an einem
eigenen Terminal ab, `node .ara/tools/secrets.mjs --set <eintrag>`.

**Der Netzname** ist ohne Angabe der Name der Akte. `--net-name <name>` setzt einen
anderen. Er landet in `net_name` in der Geräteakte.

### Ohne Sprachmodelle am Gerät

Auf einem Server ohne passende Grafik ruft das Kit den Installer **ohne lokale KI**; `--no-local-ai` tut
dasselbe auf einem Gerät, das Modelle tragen könnte, `--local-ai` versucht sie auf nicht erprobter Grafik.
Kennt die geholte Fassung den Schalter nicht, hält das Kit an, bevor etwas aufs Gerät geht. Danach steht
`ai: provider` in der Akte: das Standardmodell kommt nicht, **das ist keine Störung**, und KI-Schritte
brauchen den Zugang zu einem Anbieter, `.ara/knowledge/server.de.md`.

**Scheitert eine Installation**, schreibt das Kit `installation-report.md` neben die Geräteakte, ohne
Adresse und Konto, und nennt, was als Nächstes kommt.

### Was der Installer nicht konnte

Der Installer erledigt nicht alles, und er sagt das mitten in mehreren hundert Zeilen. Das
Kit liest seine Ausgabe mit, sammelt diese Zeilen und legt sie am Ende noch einmal hin,
unter **„Was der Installer nicht konnte"**, dazu in die Akte unter Prüfungen.
Fiel kein Schritt aus und gab es nur Warnungen, heißt die Überschrift „Was dem Installer auffiel“.

**„Nicht kritisch" sagt der Installer über seinen eigenen Lauf, nicht über das Gerät beim
Kunden.** Eine fehlgeschlagene SSH-Härtung und eine nicht eingerichtete Firewall sind für
den Installer eine Randnotiz und für ein Gerät im fremden Netz eine offene Tür. Geh die
Liste durch, bevor das Gerät ausgeliefert wird: Zugang härten nach
`.ara/knowledge/remote-access.de.md`, alles andere am Gerät mit Root-Rechten. Was du geholt
hast und was offen bleibt, schreibst du in den Laufzettel.

**Bevor der Installer läuft, sagt das Kit, was die Härtung tut.** Mit sudo ohne Passwort
legt der Installer SSH auf einen anderen Port, lässt danach nur noch den Schlüssel herein und
richtet eine Firewall ein. Den Port nennt das Kit aus dem geholten Artefakt
(`scripts/security/haerten.sh`), auswendig kennt es ihn nicht. **Wer am Gerät Port 22, die
Anmeldung mit Passwort oder andere offene Ports braucht, lässt die Härtung aus**:
`node .ara/tools/device.mjs --name <gerät> --install arasul --keep-ssh` gibt dem Installer
`ENABLE_SSH_HARDENING=false` und `ENABLE_FIREWALL=false`. Frag vor der Installation, ob
andere Dienste beim Kunden auf SSH angewiesen sind, so wie es ist, und schreib die Antwort
in den Laufzettel. Mit `--keep-ssh` hat das Gerät keine Firewall und nimmt weiter ein
Passwort an: das ist ein offener Punkt für Phase 4, später härten nach
`.ara/knowledge/remote-access.de.md`.

**Bevor der Installer läuft, prüft das Kit, dass die Anmeldung mit Schlüssel geht.** Die
Härtung lässt danach nur noch den Schlüssel herein, wer bisher mit Passwort aufs Gerät kam,
stünde vor der Tür. Das Kit versucht eine eigene Verbindung, die nichts als den Schlüssel
zulässt und nicht auf einer offenen Sitzung mitfährt, und hält mit einem Satz an, wenn das
nicht geht. Den Schlüssel richtest du nach `.ara/knowledge/remote-access.de.md` ein, dann
denselben Befehl noch einmal. Läuft das Kit am Gerät selbst, gibt es nichts auszusperren,
und die Prüfung entfällt, ebenso mit `--keep-ssh`.

**Gelingt die Härtung, liegt SSH danach auf einem anderen Port.** Der Installer sagt das in
einer Warnung und in einer eigenen Zeile, `ARASUL_SSH_PORT=<port>`. Das Kit liest diese
Zeile, verbindet sich für alles Weitere im selben Lauf über den neuen Port und schreibt ihn
als `ssh_port` in die Akte. Jeder spätere Befehl, `remote.mjs`, `maintain.mjs` und
`device.mjs` selbst, nimmt ihn von dort. Der Eintrag der Installation im Verlauf nennt alten
und neuen Port. Ohne die Zeile bleibt der Port, wie er war: das Kit rät keinen Port.

**Auf neueren Ubuntu-Systemen lädt das Kit SSH danach selbst neu**, in derselben Sitzung. Manche Fassung
des Installers schafft den Wechsel dort nicht, und die Firewall ließe niemanden mehr herein. Antwortet
SSH auf dem neuen Port trotzdem nicht, sagt das Kit es: dann hilft ein Neustart über die Konsole des
Hosters oder am Gerät.

**Nach der Härtung lässt die Firewall nur wenige neue Verbindungen in kurzer Zeit zu.** Das Kit nutzt darum
eine gemeinsam. „Connection refused“ kurz nach vielen eigenen `ssh`-Aufrufen heißt warten, nicht kaputt.

**Der Wiederherstellungscode der Sicherungen erscheint nicht auf dem Bildschirm.** Der Installer schreibt ihn
in die Erstausgabe am Gerät. Der Mensch schreibt ihn dort ab und bewahrt ihn außerhalb auf, du liest ihn nie.

**Kamst du als `root`, wechselt auch der Benutzer.** Arasul läuft nicht als `root`: der Installer richtet
einen gewöhnlichen Benutzer ein, gibt ihm die SSH-Schlüssel von `root` und macht als dieser weiter. Das
Kit liest den Namen aus der Ausgabe, meldet sich ab da so an und schreibt ihn als `ssh_user` in die Akte,
auch wenn die Installation danach scheitert.

### Reste, aber nichts läuft

Die Spurensuche kennt drei Antworten, und der Unterschied entscheidet, was als Nächstes
geht:

| `arasul:` in der Akte | Woran erkannt | Was folgt |
| --- | --- | --- |
| `running` | ein Container der Plattform läuft | kein Aufsetzen mehr, das wäre ein Update. Fehlt nur der Schlüssel: `--deploy-key` |
| `traces` | Ordner oder Dienste da, aber nichts läuft | Installieren geht, ausdrücklich: `--install arasul --despite-traces` |
| `none` | nichts gefunden | der normale Weg |

**Der Actions-Runner von GitHub ist kein Rest.** Sein Dienst trägt den Namen des Repos, für
das er baut, `actions.runner.<besitzer>-<repo>.<gerät>.service`, und er zählt nicht als Rest
der Plattform.

`traces` ist der Zustand nach einem abgebrochenen Versuch oder nach einem Werksreset, bei
dem etwas stehen geblieben ist. **Sieh vorher nach, was da liegt** (`node
.ara/tools/remote.mjs --device <gerät> --command "ls -la ~"`), sag dem Menschen, was du
gefunden hast, und lass dir das Darüberhinweg bestätigen. Eine Installation über Reste
kann auf Vorhandenes treffen, und das ist kein Fall für ein stilles Ja.

**Hält der Installer selbst an, weil Daten des Projekts am Gerät liegen, hilft
`--despite-traces` nicht.** Der Schalter geht über die Reste, die das Kit sieht; die Volumes
prüft der Installer danach selbst und hält wieder an. Das Kit erkennt diesen Abbruch, nennt
die Volumes und gibt die Wege wörtlich weiter, die der Installer dazu nennt: das alte
Verzeichnis übernehmen oder das Gerät leeren. Welcher passt, fragst du den Menschen, nachdem
du nachgesehen hast, was in den Volumes liegt. Leeren ist nicht umkehrbar.

### Der Kit-Schlüssel

Damit rollt das Kit später Apps auf das Gerät: **kein SSH, kein Passwort, keine Sitzung,
nur ein Schlüssel mit dem Bereich `app:deploy`.** Er entsteht am Gerät, gehört dem
Administrator dort und ist von ihm jederzeit widerrufbar.

**Auf einem Gerät, das schon läuft, geht es über HTTPS mit einem Konto als Administrator.** Das
braucht kein SSH, nur die Adresse in der Akte und das Passwort eines Administrators in der Ablage:

```
node .ara/tools/device.mjs --name <gerät> --deploy-key --via https
node .ara/tools/device.mjs --name <gerät> --deploy-key --via https --password-ref <NAME> --login-user <name>
```

Die erste Zeile nimmt das Startpasswort aus der Installation; auf einem Gerät, das das Kit nicht
installiert hat, legt der Mensch das Passwort des Administrators einmal in die Ablage
(`printf '%s' "<passwort>" | node .ara/tools/secrets.mjs --set <NAME>`), und du nennst es mit
`--password-ref`, zusammen mit dem Kontonamen. **Ohne `--via` nimmt das Werkzeug HTTPS von
selbst**, wenn die Akte sagt, dass SSH nicht antwortet (`ssh: refused`), oder wenn
`--password-ref` im Aufruf steht. Das Werkzeug meldet sich an, lässt das Gerät den Schlüssel
anlegen, legt ihn aus der Antwort direkt in die Ablage, liest damit zum Beweis den Kontrakt und
schreibt `api_key_ref`, `tls`, `arasul` und `contract` in die Akte. **Ein hinterlegter Schlüssel,
der noch gilt, bleibt**, ein zweiter Lauf legt keinen zweiten an. Schlüssel anlegen darf am Gerät
nur die Rolle admin; für jedes andere Konto sagt das Werkzeug es.

**Leg den Schlüssel nie von Hand über einen Weg aus der API-Referenz an.** Die Antwort trägt ihn
einmal im Klartext, und was ein Aufruf zeigt, steht im Protokoll der Arbeit. Am 06.10.2026 hat ein
Fremder, der das Kit testete, genau das getan, zweimal daneben, und zwei unbenutzte Schlüssel
liegen lassen.

**Am Orin geprüft am 06.10.2026**, mit einem Probekonto als Administrator und einer Akte ohne SSH:
angelegt, damit den Kontrakt gelesen, ein zweiter Lauf legte keinen an, `--keys` markierte ihn,
`--revoke-key` widerrief ihn; kein Schlüssel und keine Sitzung stand in einer Ausgabe.

**Über SSH** (`--via ssh`, oder wenn SSH geht und kein `--password-ref` dabeisteht) legt ihn ein
Skript am Gerät an. Nach `--install arasul` passiert das von selbst.

**Nach einer Installation gilt genau ein Kit-Schlüssel, der des Kits.** Der Installer legt
einen eigenen an (er nennt ihn „Ara-Kit (Erstinstallation)"), druckt ihn in seine
Erstausgabe und schreibt ihn am Gerät in eine Datei. Das Kit maskiert ihn auf dem
Bildschirm, merkt ihn sich, ohne ihn zu zeigen, legt seinen eigenen auf den Namen des
Partners an und widerruft danach den des Installers über dessen Präfix. Den hat niemand
gesehen, und die Datei am Gerät trägt danach einen toten Schlüssel statt eines lebenden.
Kann das Kit keinen eigenen anlegen, übernimmt es den des Installers, statt ohne
dazustehen. Am Ende zählt es am Gerät nach und sagt, wie viele gültige Kit-Schlüssel es
gibt; sind es mehr als einer (eine Installation über Reste kann einen älteren finden),
zeigt `--keys`, welcher wem gehört.

**Der Klartext erscheint genau einmal.** Das Werkzeug legt ihn in die Geheimnis-Ablage
und schreibt nur den Namen des Eintrags in die Akte, unter `api_key_ref`. Er steht in
keiner Datei des Kits, in keinem Protokoll und **nie im Portal**: das Portal gibt
Download-Token aus, keine Geräteschlüssel. Ist er verloren, legst du einen neuen an und
lässt den alten am Gerät widerrufen, nachschlagen geht nicht.

**Wer einen anlegt, lässt einen liegen.** Ein Gerät sammelt Kit-Schlüssel: jeder Lauf mit
`--deploy-key` legt einen dazu, und am 29.08.2026 lagen acht davon auf einem Orin, drei mit
demselben Namen. Was dort liegt und welcher davon deiner ist:

```
node .ara/tools/device.mjs --name <gerät> --keys
```

Über HTTPS (`--via https`) listet das Gerät nur die Schlüssel, die das angemeldete Konto angelegt
hat; die anderer Konten und die über SSH angelegten stehen am Gerät unter Einstellungen,
API-Schlüssel. Die Liste kommt vom Gerät, Zeile für Zeile so, wie es sie schreibt. Das Kit setzt eine
Marke dazu: der Schlüssel, dessen Präfix zu dem Wert in deiner Ablage passt, ist deiner.
Namen wiederholen sich, Präfixe nicht.

**Widerrufen gilt dem eigenen Schlüssel und nur ihm:**

```
node .ara/tools/device.mjs --name <gerät> --revoke-key
```

Das ist ein Eingriff der Stufe 2, vorher fragen. Widerrufen wird genau der eine Schlüssel,
mit dem das Kit gearbeitet hat, der Eintrag kommt aus der Ablage heraus und `api_key_ref`
in der Akte wird leer: ein Wert, der am Gerät nicht mehr gilt, ist kein Geheimnis, sondern
ein toter Zugang, und der nächste Aufruf damit wäre eine 401, deren Grund niemand sieht.
Danach rollt das Kit nichts mehr auf dieses Gerät, bis `--deploy-key` einen neuen anlegt.
Einen fremden Schlüssel fasst das Kit nie an; wer das will, tut es am Gerät, als der
Administrator, dem er gehört.

### Die Lizenz

**Ein Gerät ohne Lizenz läuft auf community**, mit Grenzen bei Konten und Apps. **Das Abo hebt sie
auf**, bis zur Nutzergrenze der Stufe, und gilt, solange es läuft: Updates sind darin enthalten, eine
eigene Wartung des Produkts gibt es nicht zu kaufen. Welche Grenzen ein bestimmtes Gerät gerade hat,
sagt das Gerät selbst, und das Werkzeug zeigt es an.

**Was am Ende eines Abos geschieht**, sagst du auf Nachfrage so: Arasul läuft 30 Tage voll weiter,
danach lassen sich die Daten weiter lesen und ausgeben, aber nicht mehr bearbeiten. Es geht nichts
verloren. Verbindlich ist, was die Bedingungen auf arasul.de sagen.

**Nach `--install arasul` schaltet das Werkzeug das Gerät von selbst frei**, mit dem hinterlegten
Installationscode:

1. **Fingerabdruck vom Gerät**, über SSH: `lizenz-geraet.sh fingerabdruck`. Das Skript
   gehört zur Plattform, das Kit sucht es im höchsten Fassungsordner und rät keinen Pfad.
2. **Lizenz vom Portal**: `POST https://www.arasul.de/api/license/issue` mit Code und
   Fingerabdruck. Beim ersten Mal bindet das Portal den Code an diesen Fingerabdruck.
3. **Eingespielt am Gerät**: `lizenz-geraet.sh einspielen`, die Lizenz über die
   Standardeingabe, nie als Argument.
4. **Zurückgelesen**: `lizenz-geraet.sh status`, Stufe und Grenzen, wie das Gerät sie meldet.
   Die Stufe landet in der Akte unter `license`, der Vorgang im Protokoll der Akte.

Die Lizenz trägt ihr Ende, und das Werkzeug nennt es. **Sag es mit seinen Worten**, sie hängen daran,
woher der Code stammt: aus den Gratismonaten „Gratis bis, endet von selbst“, ohne ein Wort von Zahlung
oder Verlängerung; beim Abo „Bezahlt bis“, und nach einer Verlängerung holt derselbe Aufruf die neue
Datei; weiß es das Kit nicht sicher, „Gültig bis“. Sind es dann doch die Gratismonate:
`node .ara/tools/telemetry.mjs --ask`, danach weiß es das Kit. Die Bestätigung der Installation schließt die
Freischaltung ein: sag vorher, dass der Code dabei an dieses Gerät gebunden wird.

**Ein Code ohne Zahlung ist kein Fehler.** Das Portal antwortet `nicht_bezahlt`, das Gerät bleibt
auf community, und das Werkzeug sagt in einem Satz, was das heißt. Dann bietest du den Kaufdialog an,
`--licence --buy`.

**An einem Gerät, auf dem Arasul schon läuft**, ist es ein eigener Aufruf, ein Eingriff der
Stufe 2, weil der Code dabei an dieses Gerät gebunden wird:

```
node .ara/tools/device.mjs --name <gerät> --license
node .ara/tools/device.mjs --name <gerät> --license --pipe
```

Ohne `--pipe` nimmt er den hinterlegten Code, mit `--pipe` den eingefügten vom Eingangszettel, der
nur für diesen Aufruf gilt und nicht abgelegt wird. Ohne beides liest er nur die Stufe und ändert
nichts. Ohne `--name` ist `--licence` weiter der Kaufweg von oben.

**Was das Portal ablehnt, sagt das Werkzeug mit dem Weg heraus**, nach dem Kontrakt der
Website: `token_unbekannt` (den Code gibt es nicht), `anderes_geraet` (der Code ist an ein
anderes Gerät gebunden: unter <https://www.arasul.de/portal> „Gerät lösen", oder ein eigenes Abo für
dieses), `abo_offen` (die letzte Zahlung ist offen), `abo_beendet` (erneuern, nach den Gratismonaten ein Abo abschließen),
`zu_viele_anfragen` (eine Minute warten), `dienst_aus` (später noch einmal). **Ein Partner mit
mehreren Kunden braucht je Kunde ein Abo und je Gerät einen Code.** Die Installation selbst gilt auch
dann als gelungen, das Gerät läuft auf community, bis der richtige Code eingespielt ist.

**Nie gibt das Kit Code oder Lizenz aus**: nicht auf dem Bildschirm, nicht in der Akte,
nicht im JSON, nicht als Argument am Gerät. Eine Lizenz wieder zu entfernen ist Sache des
Administrators am Gerät, über dessen Schnittstelle. Das Kit tut es nicht.

### Das Standardmodell

Nur für ein Gerät, das selbst rechnet. Ohne lokale KI gilt „Ohne Sprachmodelle am Gerät“ weiter oben.

**Der Installer holt das Standardmodell selbst, im Hintergrund.** Er sagt es in einer
Zeile, welches Modell und wohin der Fortschritt geht, und das Kit liest diese Zeile und
wiederholt sie in den nächsten Schritten. **Ein zweiter Download ist nicht nötig**: stoß in
der Oberfläche keinen an, solange der erste läuft. Schritte mit KI in einem Flow antworten, sobald das
Modell da ist. Sagt der Installer, dass er keines geholt hat, oder sagt er nichts, sagt das Kit auch
das, und es gilt der Weg unten. Flows mit einem KI-Schritt brauchen das Standardmodell, also
gehört es in Phase 4 und nicht in den ersten Tag beim Kunden.

**Welches es ist, sagt das Gerät**, nicht das Kit: in der Oberfläche unter den Modellen,
angemeldet als Administrator, markiert die Kurzliste den Standard. Dieselbe Liste steht im
Spiegel (`node .ara/tools/mirror.mjs --docs`, Admin-Handbuch und API-Referenz, Abschnitt
Modellverwaltung). Das Kit nennt kein Modell.

**Wie es draufkommt, wenn der Installer es nicht geholt hat:** in der Oberfläche, als Administrator, auf der Seite der Modelle den
Standard der Kurzliste laden. Das geht durch die Plattform, Katalog und Installationsstand
bleiben so im Gleichschritt, und der Fortschritt ist dort zu sehen. Wer ohne Browser
arbeitet, nimmt die Sitzung des Administrators (`--admin-login`) und den Weg zum
Herunterladen aus der API-Referenz im Spiegel. **Nicht mit einem Pull auf der
Befehlszeile des Containers**: ein so geholtes Modell bleibt für die Plattform unsichtbar,
bis jemand abgleicht, das sagt die API-Referenz selbst.

**Wie lange es dauert**, gemessen am Orin am 25.09.2026:

| Schritt | Gemessen | Wie |
| --- | --- | --- |
| Herunterladen | rund 40 Minuten für 14,25 GB | 2 GB von der Quelle des Modells nach `/dev/null` geholt: 5,8 MB/s über eine Verbindung, 6,1 MB/s über vier. Die Leitung war die Grenze, nicht das Gerät |
| Erste Antwort | 12 Sekunden | die erste Anfrage nach dem Start des Sprachmodell-Dienstes, aus seinem Protokoll: Laden in den Speicher plus Antwort |

Das Herunterladen wächst mit der Größe und der Leitung. Die Größe steht im Katalog des
Geräts neben dem Modell; die Leitung beim Kunden ist eine andere als bei dir.
Schätze die Zeit als Größe durch Bandbreite und plane sie vor der Übergabe ein, nicht
währenddessen. Danach bleibt das Modell nach jeder Nutzung eine Weile im Speicher und lädt
bei der nächsten wieder, dann wieder in Sekunden.

**Nachweis** ist Phase 5: die Oberfläche zeigt das Modell als vorhanden, und ein Flow
mit einem KI-Schritt liefert ein sinnvolles Ergebnis.

### Ein Modell aus der eigenen Sicherung

Wer die Modelle eines Geräts selbst gesichert hat, spart auf einem frischen Gerät den
Download. Ein Knopf dafür steht weder im Kit noch im Produkt; der Weg ist Handarbeit am
Gerät und wurde am 26.09.2026 am Orin einmal ganz gegangen. Jeder Schritt am Gerät ist eine
Änderung und braucht vorher die Bestätigung.

1. **Erst installieren, dann zurücklegen.** Lag das Modell-Volume schon vor der Installation
   da, kann der Installer es für Daten eines früheren Geräts halten und anhalten, so am
   26.09.2026 (siehe „Reste, aber nichts läuft“).
2. **Der Download im Hintergrund darf nicht gleichzeitig schreiben.** Steht das Modell in
   der Sicherung, das der Installer gerade holt, beende diesen Download zuerst, nach dem Weg,
   den das Admin-Handbuch im Spiegel dafür nennt, und verwirf seine halben Dateien.
3. **Kopieren**: Manifeste und Blobs der Sicherung in den Modellspeicher des
   Sprachmodell-Dienstes, vorhandene Dateien überspringen, Besitzer so, wie die übrigen
   Dateien dort ihn tragen. Wo der Speicher liegt, sagt das Gerät (`docker volume inspect`),
   nicht das Kit.
4. **Prüfen und abgleichen**: die Prüfung des Standardmodells, die das Admin-Handbuch nennt,
   vergleicht den Digest; danach macht der Abgleich aus der API-Referenz das Modell für die
   Plattform sichtbar. Ohne ihn bleibt es unsichtbar, wie nach einem Pull von Hand.

**Nachweis** wie oben: die Oberfläche führt das Modell als vorhanden, und eine echte Frage
bekommt eine Antwort.

### Der Nachweis

Installiert ist nicht abgenommen. Der erste Nachweis ist der Kontrakt:

```
node .ara/tools/app.mjs --device <gerät> --contract
```

Antwortet er, dann steht die Plattform, der Schlüssel gilt und das Kit passt zu diesem
Gerät. Wie ein fertiges Paket dorthin kommt, steht in `.ara/knowledge/deploy.de.md`; wie aus
einem Kundenwunsch überhaupt eine App wird, in `.ara/knowledge/app.de.md`. Der nächste
Befehl ist dann `/app`.

**Antwortet er nicht, obwohl SSH steht**, liegt die Schnittstelle woanders als der Zugang:
hinter einem Tunnel, unter einem anderen Namen, auf einem anderen Port. Dann trägt die
Akte `api_base`, die Adresse mit Vorsatz, unter der die Schnittstelle wirklich antwortet.
Sie sticht `address`, bleibt in der Akte stehen und muss nicht bei jedem Aufruf mitgetippt
werden. `--base <url>` gibt es weiter, für den einen Versuch, der nicht in die Akte gehört.

**Bei einem gemieteten Server trägt das Kit `api_base` selbst ein**, mit der privaten Adresse, und dazu
`access: private`. Antwortet er nicht, ist meist dieser Rechner nicht im privaten Netz. Ersetz die Adresse
nie durch die öffentliche: dort antwortet Arasul mit Absicht nicht. Will die Firma einen eigenen Namen im
Internet, geht das nur über `.ara/knowledge/own-address.de.md`; danach steht `access: public` und der Name da.

## Der erste Mitarbeiter und die erste Freigabe

Nach der Installation läuft die Plattform, und **niemand darf hinein außer dem
Administrator**, dessen Startpasswort aus Schritt 3 stammt. Bevor ein Mensch beim Kunden
etwas sieht, braucht es zwei Dinge: einen Mitarbeiter und eine Freigabe für das, was er
benutzen soll. Beides gehört zur Abnahme und nicht zum Nachher.

**Der übliche Weg ist die Oberfläche**, im Browser am Gerät, angemeldet als Administrator.

### Die Sitzung: `--admin-login`

Das Kit hat einen Kit-Schlüssel mit `app:deploy` und keine Sitzung. Eine Sitzung holt es
sich aber, und zwar aus dem Startpasswort, das bei der Installation entstanden ist:

```
node .ara/tools/device.mjs --name <gerät> --admin-login
node .ara/tools/device.mjs --name <gerät> --admin-login --password-ref <NAME> --login-user <name>
```

Das meldet sich am Gerät an und sagt, ob die Sitzung hält. **Weder Passwort noch Ausweis werden
angezeigt**: das Passwort geht aus der Geheimnis-Ablage direkt in die Anmeldung, und der Ausweis
bleibt in den Werkzeugen. Der Weg läuft über die Schnittstelle und nicht über SSH: es braucht dafür
weder einen Anmeldenamen noch einen Schlüssel, nur `address` oder `api_base` in der Akte. Wer das
Passwort eines Administrators schon unter eigenem Namen hält, nennt diesen Eintrag, statt eine
zweite Kopie abzulegen, mit `--password-ref` und `--login-user`; **jeder Aufruf unten nimmt diese
beiden Schalter**.

**Ein Konto mit zweitem Faktor** wird nach dem Passwort nach einem Code gefragt. Am Terminal fragt
jeder dieser Aufrufe danach, verdeckt; der Code aus der App geht, ein Wiederherstellungscode auch.
Du hast kein Terminal, darum hält der Aufruf an und nennt die Zeile, die der Mensch selbst
ausführt. Gib sie so weiter. **Frag nie im Gespräch nach dem Code**, und rate nie, den zweiten Faktor
auszuschalten, um einen Rechner zu verbinden. `--code-stdin` nimmt ihn aus der ersten Zeile der
Eingabe, für einen Passwortmanager. Jeder Code gilt einmal; nach drei falschen hört das Kit auf,
bevor das Gerät diesen Rechner sperrt. Zum Ausrollen von Apps genügt der Kit-Schlüssel, er braucht
keinen Code.

**Ein Handgriff, für den das Kit keinen Befehl hat**, geht als ein Aufruf mit dieser Sitzung:

```
node .ara/tools/device.mjs --name <gerät> --admin-call "GET <weg>"
node .ara/tools/device.mjs --name <gerät> --admin-call "POST <weg>" --body '{"...": "..."}'
```

Die Antwort kommt zurück, jeder Wert, der ein Geheimnis tragen kann, maskiert (`…`): ein Ausweis,
ein Passwort, ein Schlüssel, den der Aufruf angelegt hat. Ein Aufruf mit einem anderen Verb als
GET ändert am Gerät etwas und wird vorher bestätigt. **Leg nie einen Ausweis oder ein
Sitzungscookie in einen eigenen Befehl oder einen Aufruf des Browsers**: was in einem Aufruf
steht, steht im Protokoll der Arbeit. `--token` gibt es nur für die Werkzeuge des Kits; es reicht
ihnen den Ausweis und druckt nichts.

Eine App einem Konto freigeben geht über dieselbe Sitzung, `app.mjs --share`, siehe
`.ara/knowledge/deploy.de.md`. Den Kit-Schlüssel über dieselbe Sitzung: „Der Kit-Schlüssel" oben.

Der Weg dorthin ist `POST /api/auth/login`, und das ist eine Angabe über das Produkt wie
jede andere: **sie gehört an einem Gerät geprüft.** Das tut der Doku-Selbsttest:

```
node .ara/tools/check-docs.mjs --device <gerät>
```

Nennt das Artefakt in `arasul-release.json` einen anderen Weg oder einen anderen Namen für
den Administrator, gilt der. Stimmt beides nicht, gibst du es im Aufruf mit:
`--login-path <weg>` und `--login-user <name>`, und wie die beiden Felder der Anmeldung dort
heißen, sagen `--login-user-field <name>` und `--login-password-field <name>`. Das Werkzeug
schreibt jedes Mal dazu, woher es seine Angaben hat, und seine Absage nennt die Felder, mit
denen es gerufen hat.

Weist das Gerät die Anmeldung ab, hat das meist einen von zwei Gründen: der Administrator
heißt dort anders, oder das Startpasswort wurde am Gerät schon geändert. Dann ist der
Eintrag in der Ablage veraltet, und der Mensch, der es geändert hat, kennt das neue.

**Auf einem Gerät, das das Kit nicht installiert hat, gibt es kein Startpasswort**, und das
Kit kann keines herbeiholen: es entsteht bei der Installation. Das Werkzeug nennt dann drei
Wege, statt aufzuhören, und alle drei führen weiter:

1. **Jemand kennt es**, der Administrator des Geräts oder die Erstausgabe der Installation.
   Dann geht es einmal in die Ablage, und derselbe Aufruf läuft danach durch:
   `printf '%s' "<passwort>" | node .ara/tools/secrets.mjs --set <eintrag>`.
2. **Es wurde am Gerät geändert.** Derselbe Weg, mit dem, das heute gilt.
3. **Niemand kennt es.** Dann tut der Administrator in der Oberfläche, was die Sitzung getan
   hätte: Mitarbeiter, Freigaben und sein eigenes Passwort liegen dort, und für keines davon
   braucht es das Kit. Welche Seite was trägt, steht im Admin-Handbuch des Artefakts,
   `node .ara/tools/mirror.mjs --docs`.

**Sag den dritten Weg laut**, statt nach einem Passwort zu fragen, das niemand hat. Das
Ausrollen von Apps hängt nicht daran: dafür ist der Kit-Schlüssel da, und der kommt über SSH
vom Gerät, oder über HTTPS mit dem Passwort eines anderen Administrators.

**Welche Namen die Ablage führt**, sagt `node .ara/tools/secrets.mjs --show`. Dort steht
auch der Eintrag mit dem Startpasswort, mit dem Gerät daneben. Werte stehen dort nie.

**Ein Eintrag, der nicht mehr gilt, geht hinaus**, er bleibt nicht als Falle liegen, die in
einer 401 endet: `node .ara/tools/secrets.mjs --forget <eintrag>`, für die `.env` und den
Schlüsselbund gleich. Angefasst wird nur die gewählte Ablage; liegt der Name auch in der
anderen, sagt das Werkzeug es und lässt ihn liegen, er kann einem anderen Klon gehören. Der
Wert ist danach weg, das ist also Stufe 3: Eintrag nennen und was daran hängt, und auf das Ja
warten. Ein widerrufener Kit-Schlüssel geht mit `--revoke-key`, das vergisst ihn selbst.

### Weg und Rumpf stehen im Artefakt

Was du mit der Sitzung dann aufrufst, steht nicht im Kit, sondern im Artefakt. Der Spiegel
bringt die Anleitungen mit, die zu genau dieser Fassung gehören, und das Gerät selbst trägt
sie auch, in der Fassung, die dort läuft. Am Gerät liest das Kit sie ohne Token, auch wenn
jemand anders installiert hat:

```
node .ara/tools/mirror.mjs --docs
node .ara/tools/mirror.mjs --docs --device <gerät>
node .ara/tools/mirror.mjs --docs --device <gerät> --read <pfad>
```

Zwei davon brauchst du hier, unter `.ara/mirror/docs/` oder unter `docs/` am Gerät:

- **Das Admin-Handbuch**, Kapitel zu Mitarbeitern und zu Freigaben. Es sagt, was ein
  Mitarbeiter ist, was eine Freigabe erlaubt und in welcher Reihenfolge beides angelegt
  wird.
- **Die API-Referenz.** Sie nennt die Wege dafür, die verlangten Felder und die Antwort.

Der Aufruf hat die Form, die jede Schnittstelle dort hat: ein Ausweis in der Kopfzeile,
sonst nichts.

```
curl -sS -X POST \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '<rumpf aus der API-Referenz>' \
  https://<gerät>/<weg aus der API-Referenz>
```

**Drei Dinge, die du dabei nicht rätst:**

1. **Den Weg und den Rumpf.** Beide stehen in der API-Referenz dieser Fassung. Schreib sie
   nicht aus dem Gedächtnis und nicht aus einem älteren Blatt ab.
2. **Den Token.** Er kommt aus `--admin-login`, sonst aus dem Weg, den die API-Referenz
   beschreibt. Der Kit-Schlüssel ist es **nicht**: der trägt `app:deploy` und sonst
   nichts, und das Gerät weist ihn hier ab. Das ist keine Panne, sondern die Trennung, für
   die es ihn gibt.
3. **Das Passwort.** Der Administrator gibt das Startpasswort beim ersten Mal weiter und
   ändert es danach. Es steht in der Erstausgabe am Gerät und in der Geheimnis-Ablage des
   Kits, unter dem Namen aus `start_password_ref`. Du zeigst es nie an, du benutzt es über
   `--admin-login`.

**Was du aufschreibst:** dass ein Mitarbeiter angelegt wurde, wer es war, was ihm
freigegeben ist und auf welchem Weg du es gemacht hast. Das gehört in den Laufzettel,
Phase 6, und es ist der Punkt, an dem ein Kunde nach einem halben Jahr nachfragt.

## Nach dem Urteil: noch nicht erprobt

Der Weg ist offen, und er ist geführt: `.ara/knowledge/server.de.md`, „Anpassen“. Zugang darf schon
gehärtet werden (`.ara/knowledge/remote-access.de.md`), Docker darf aufgesetzt werden. Ein Profil im
Katalog heißt noch nicht erprobt, `.ara/knowledge/identify-device.de.md` sagt, wie du das liest und dem
Menschen ehrlich sagst.
