---
description: Gerät anlegen und prüfen. Akte, SSH, Hardware, Urteil, Zustand und nächste Schritte
argument-hint: [<gerät> oder <kunde>/<gerät>]
---

Gerät: **$1**

Lies `.ara/knowledge/device.de.md` und arbeite danach. Wissen, das dieser Befehl lädt:
`.ara/knowledge/device.de.md`, `.ara/knowledge/security.de.md`, `.ara/knowledge/server.de.md`, wenn der
Server offen oder nicht erprobt ist, dazu erst nach dem Urteil
und nur bei Bedarf `.ara/knowledge/own-address.de.md` für eine eigene Adresse im Browser, `.ara/knowledge/off-site-backup.de.md` für die Sicherung eines gemieteten Servers und den Weg zurück auf einen leeren, `.ara/knowledge/remote-access.de.md`, `.ara/knowledge/boot-and-flash.de.md`,
`.ara/knowledge/identify-device.de.md`, das passende Blatt unter
`.ara/knowledge/devices/`, `.ara/knowledge/flash-orin.de.md` bei einem Jetson AGX Orin
ohne Linux, `.ara/knowledge/handover.de.md`, `.ara/knowledge/self-healing.de.md`, sobald
Arasul läuft,
`.ara/knowledge/deploy.de.md`, sobald Arasul auf dem Gerät läuft, und
`.ara/knowledge/live-knowledge.de.md` für jeden Produktwert. Das Profil in
`business/profile.md` liest du vorher: Zweig, Erklärtiefe, Sicherheitsstufe, SSH-Schlüssel.

**Das Argument.** `zentrale` ist ein Gerät ohne Kunden, es liegt unter `devices/zentrale/`.
Das gilt in beiden Zweigen: beim Unternehmen ist es der Normalfall, beim Partner sind es
die eigenen Geräte. `mueller/zentrale` ist ein Kundengerät, es liegt unter
`customers/mueller/devices/zentrale/`, und den Kunden gibt es dann schon (sonst zuerst
`/customer`). Fehlt das Argument: erst der Merker `.ara/state.json`, dann die vorhandenen
Akten. Gibt es genau eine, nimm sie. Sonst frag über das Interview-Werkzeug.

**Noch kein Gerät, oder ein neues:** `node .ara/tools/device.mjs --where` prüft diesen Rechner und legt die
Frage hin, worauf Arasul laufen soll: ein Server ist da, mieten, kaufen, oder über Arasul. Stell sie so,
auch wenn dieser Rechner reichen würde, dann `--where <antwort>`. Verfahren in
`.ara/knowledge/server.de.md`.

**Mit einem Gerät immer zuerst:**

```
node .ara/tools/device.mjs --name <gerät>
```

Mit `--customer <kunde>` bei einem Kundengerät. Gibt es die Akte schon, prüft das
Werkzeug erneut und sagt, wo es steht. Gibt es sie noch nicht, braucht es die Adresse
und den Anmeldenamen: `--host <adresse> --user <name>`, dazu `--port` und `--key`, wenn
sie vom Üblichen abweichen. Wer nur Apps baut und kein SSH hat, lässt `--user` weg: die Akte
entsteht dann über HTTPS, ohne erfundenen Namen. Was du davon nicht weißt, fragst du gebündelt, bevor du
das Werkzeug aufrufst, nicht danach.

Das Werkzeug legt die Akte an, prüft SSH, erkennt Hardware und System, findet Docker,
Ollama und Hinweise auf Arasul und beantwortet zwei Fragen: Trägt das Gerät Arasul, und trägt es selbst
Sprachmodelle. Es liest nur. Sag das Ergebnis in drei Zeilen
und den nächsten Schritt, den es nennt.

**Die Erkennung braucht kein Vorwissen, und du steuerst keines bei.** Das Werkzeug liest,
was das Gerät über sich sagt, und hält es gegen die Blätter unter
`.ara/knowledge/devices/`. Was es unter „Geräteprofil" ausgibt, gibst du unverändert
weiter, besonders den Verifikationsstand: `live` heißt an echter Hardware verifiziert,
`emulation` heißt nur unter Emulation geprüft, `follow-up` heißt nach Herstellerdoku
gebaut. Ohne Spiegel gibt es keine Stufe, und dann sagst du das statt einer Stufe.
**Nenne nie ein Gerät, eine Speichergröße oder eine Stufe aus dem Gedächtnis.**

**Vor einem Eingriff steht diese Zeile zuerst.** `--install` und `--deploy-key` geben den
Profilblock selbst aus, bevor sie anfangen. Lies ihn vor, bevor du den Eingriff bestätigen
lässt: bei einem Gerät, dessen Profil nicht `live` ist, gehört das in die Bestätigung.

**Ein Gerät, das nicht dasteht**, lässt sich trocken fahren: `--probe <datei mit
befunden>` nimmt die Befunde aus einer Datei, erkennt genauso und schreibt nichts. Nimm
das, wenn jemand fragt, was das Kit über ein Gerät sagen würde, das er noch nicht hat.

**Docker und Ollama** setzt es nur auf Wunsch auf, mit `--install docker,ollama`. Das
ist ein Eingriff der Stufe 2: Absicht, Ziel und Rückweg nennen, bestätigen lassen, dann
aufrufen. Nur auf Linux.

**Arasul installieren** geht mit `--install arasul`, auf einem Gerät, dessen
Urteil es zulässt und das noch keins hat; auf einem nicht erprobten nur mit `--untried`, nach
`.ara/knowledge/server.de.md`, „Anpassen“. Ohne passende Grafik installiert es ohne Sprachmodelle, das
ist keine Störung. Dafür braucht es einen Installationscode, und **einen Befehl zum Kaufen gibt
es nicht**: der Weg hängt hier. Lässt das Urteil es zu, läuft nichts von Arasul und ist
kein Code hinterlegt, legt das Werkzeug unter „Arasul kaufen" die fertige Frage hin: die drei
Stufen des Abos mit Preis und Nutzergrenze, eine empfohlen, und „Ich habe schon einen Code".
Stell sie so über das Interview-Werkzeug. Preise nennst du nur, wie das Werkzeug sie ausgibt.
**Eine Stufe:** `node .ara/tools/device.mjs --licence --stage <stufe>` nennt den Link zur
Kasse; zeig ihn und biete an, ihn zu öffnen (`--open`). Dann bitte um den Installationscode.
**Der Code:** der Mensch fügt ihn in den Chat ein, du schreibst ihn mit deinem Dateiwerkzeug
nach `business/.installation-code` und rufst `node .ara/tools/device.mjs --licence --store`
auf, nie in einem Befehl und nie im Text wiederholt. Bei einem Code aus den drei Gratismonaten kommt
`--free` dazu; das Werkzeug legt dann eine Frage zur technischen Rückmeldung hin,
`.ara/knowledge/telemetry.de.md`, und ohne Ja wird nichts gesendet. Das Werkzeug löscht den Zettel, prüft den
Code beim Portal, hinterlegt ihn und sagt, auf welche Akte installiert wird; passen mehrere,
fragst du, welches Gerät. Dann geht es ohne Umweg mit der Installation weiter. Wird der Code
abgelehnt, sagt das Werkzeug warum und was als Nächstes hilft, lies genau das vor. Wer ohne
Gerät nach dem Kauf fragt, bekommt denselben Weg, `node .ara/tools/device.mjs --licence`.
Verfahren in `.ara/knowledge/device.de.md`, „Der Installationscode". In einer Cloud-Sitzung ist
kein Gerät erreichbar, dann verweist du für die Installation auf den eigenen Rechner. Die Installation selbst ist auch
Stufe 2, es dauert, und die Ausgabe des
Installers wird mitgelesen. Der Installer bekommt Startpasswort und Netzname mit, denn
nur dabei entstehen sie am Gerät; das Passwort würfelt das Kit und legt es in die
Geheimnis-Ablage, den Netznamen setzt `--net-name <name>`, sonst gilt der Name der Akte.
Der Installer härtet SSH: anderer Port, nur Schlüssel, Firewall; den Port nennt das Werkzeug,
bevor es anfängt. In derselben Bestätigung fragst du, ob andere Dienste am Gerät SSH so
brauchen, wie es ist, Port 22, Anmeldung mit Passwort oder offene Ports. Wenn ja, bekommt
der Aufruf `--keep-ssh`, und der Installer lässt SSH und Firewall in Ruhe.

**Die Freischaltung gehört zur Installation.** Nach dem Installer holt das Werkzeug den
Fingerabdruck vom Gerät, die Lizenz vom Portal, spielt sie ein und zeigt Stufe, Grenzen und das
Ende der Lizenz unter „Lizenz", das du mit seinen Worten weitergibst. Sag in der Bestätigung, dass der Installationscode
dabei an dieses Gerät gebunden wird. Ein Code ohne Zahlung endet ohne Fehler auf community; dann
bietest du den Kaufdialog an, `--licence --buy`. Auf einem Gerät, auf dem Arasul schon läuft, ist
`--license` derselbe Schritt für sich, Stufe 2, mit `--pipe` für einen eingefügten Code. Code
und Lizenz zeigst du nie an. Verfahren in `.ara/knowledge/device.de.md`, „Die Lizenz".

**Danach liest du drei Dinge vor**, und alle stehen am Ende der Ausgabe: was der
Installer nicht konnte, dass die Akte jetzt `tls: selfsigned` trägt, und die Stufe der Lizenz. Die Absagen des
Installers sind kein Beiwerk: eine fehlgeschlagene Härtung ist für ihn eine Randnotiz und
für ein Gerät im Kundennetz eine offene Tür.

**Liegen Reste da, läuft aber nichts** (`arasul: traces`), sieh erst nach, was dort liegt,
sag es dem Menschen und lass dir das Darüberhinweg bestätigen. Dann
`--install arasul --despite-traces`. Läuft die Plattform dagegen wirklich, ist das kein
Aufsetzen mehr, sondern ein Update, und das ist ein anderer Weg.

**Läuft Arasul schon**, fehlt nur der Kit-Schlüssel für den Deploy, und **er braucht kein SSH**:
`--deploy-key --via https` legt ihn mit einem Konto als Administrator über HTTPS an und hinterlegt
ihn (`--password-ref <NAME> --login-user <name>` für ein Passwort, das der Mensch in die Ablage
gelegt hat). Ohne `--via` nimmt das Werkzeug HTTPS von selbst, wenn SSH nicht antwortet. In der
Akte steht nur sein Name, nie sein Wert. Leg nie einen Schlüssel von Hand über einen Weg der
API-Referenz an: dessen Antwort trägt den Schlüssel im Klartext.
Danach ist der erste Nachweis der Kontrakt:
`node .ara/tools/app.mjs --device <gerät> --contract`.

**Am Gerät sammeln sich die Schlüssel.** Jeder Lauf mit `--deploy-key` lässt einen liegen,
und nach ein paar Proben stehen mehrere mit demselben Namen da. `--keys` listet, was dort
liegt, Zeile für Zeile so, wie das Gerät sie schreibt, und markiert den, mit dem dieses Kit
arbeitet; erkannt wird er an seinem Präfix, nicht an seinem Namen. `--revoke-key` widerruft
genau diesen, nimmt den Eintrag aus der Ablage und leert `api_key_ref`. Das ist ein Eingriff
der Stufe 2, lass ihn bestätigen: danach rollt das Kit nichts mehr auf dieses Gerät, bis
`--deploy-key` einen neuen anlegt. **Einen fremden Schlüssel widerrufst du nie über das
Kit.**

**Der erste Mitarbeiter und die erste Freigabe** gehören noch zur Abnahme. Ohne Browser
geht das über die Verwaltungsschnittstelle der Plattform. Die Sitzung dafür holt
`--admin-login`: das Startpasswort aus der Installation geht aus der Geheimnis-Ablage
direkt in die Anmeldung, und angezeigt werden weder Passwort noch Ausweis. Ein Aufruf mit
dieser Sitzung ist `--admin-call "<VERB> <weg>"`, seine Antwort kommt mit jedem Geheimnis
maskiert; welcher Weg, sagt `node .ara/tools/mirror.mjs --docs`. Ein Ausweis oder ein
Sitzungscookie kommt nie in einen eigenen Befehl oder Aufruf des Browsers. Das Gerät zählt die
Anmeldungen: ein 429 ist keine Fehlbedienung, sondern die Grenze, und dann wird gewartet.
Hat das Konto einen zweiten Faktor, nennt der Aufruf eine Zeile, die der Mensch selbst ausführt;
der Code kommt nie in den Chat.
Verfahren in `.ara/knowledge/device.de.md`.

**Auf einem Gerät, das das Kit nicht installiert hat, gibt es kein Startpasswort**, und dann
nennt `--admin-login` drei Wege, statt aufzuhören: jemand gibt das Passwort einmal herein,
oder es wurde geändert und das neue geht hinein, oder der Administrator tut es in der
Oberfläche, wo Mitarbeiter und Freigaben ohnehin liegen. Lies den dritten Weg vor, statt
nach einem Passwort zu fragen, das niemand hat. Das Ausrollen von Apps hängt nicht daran,
dafür ist der Kit-Schlüssel da.

**Auf einem Rechner, der Arasul nicht trägt, schließt es hilfreich.** Das Werkzeug schließt von selbst mit
dem, was Arasul brächte, mit den Geräten, die es tragen, und mit einem ruhigen Satz zur
Lizenz. Gib das weiter und leg nichts drauf. Fragt der Mensch danach nach Arasul, antworte
ihm: das braucht kein Gerät, und `.ara/knowledge/extensions.de.md` ist dafür da, beim Partner
auch der Skill `sales`. Wo die Antwort
ein Produktwert wäre, an den du nicht herankommst, sag, dass du ihn nicht weißt. Mit Arasul
auf einem unterstützten Gerät geht es nach dem Verfahren weiter.

**Tiefe.** Wann die Fragen enden, entscheidet die Liste „Was geklärt sein muss" in `.ara/knowledge/device.de.md`, nicht das Ende einer Runde. Die Regel steht in `AGENTS.md`, „Every command asks to full depth": vage Antworten mit fertigen Entwürfen nachbohren, „genug" im Freitext bricht ab, der Rest wird eine Annahme.
