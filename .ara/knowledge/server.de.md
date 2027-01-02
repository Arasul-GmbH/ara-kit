# Verfahren: Worauf Arasul läuft

> **Wann brauchst du das?** Bei `/device`, wenn es noch keinen Server gibt, wenn das Urteil nicht
> „unterstützt“ heißt, oder wenn eine Installation auf einem nicht erprobten Gerät anhält.

## Die Frage kommt zuerst

```
node .ara/tools/device.mjs --where
```

Das Werkzeug prüft den Rechner, auf dem das Kit läuft, und legt eine Frage hin: ein Server ist da, einen
mieten, einen kaufen, oder über Arasul. **Stell sie auch, wenn dieser Rechner reichen würde.** Ein Mac
oder Windows ist ein Arbeitsplatz, kein Server, und ein Laptop mit Linux geht abends mit nach Hause.
Nach der Antwort sagt `--where have`, `rent`, `buy` oder `arasul`, was daraus folgt.

**Was ein Server braucht**, gibt das Werkzeug mit Datum aus. Die Zahlen stehen in
`.ara/tools/lib/device.mjs` und sind vorläufig: das letzte Wort hat der Installer am Gerät.

**Sprachmodelle am Gerät sind eine zweite Frage**, und sie stellt sich nur, wo die Grafik sie trägt.
Ohne sie läuft alles außer den Modellen: KI-Schritte nutzen dann einen Anbieter, den die Firma selbst
wählt, und die Inhalte so eines Schritts gehen dorthin. Das Gerät wechselt nie von selbst von lokal zu
einem Anbieter.

## Die fünf Urteile

| Urteil | Was es heißt | Was du sagst |
| --- | --- | --- |
| `supported` | ein Blatt unter `.ara/knowledge/devices/` sagt es | weiter mit der Installation |
| `fits` | ein 64-Bit-Linux auf x86, nichts im Weg | es passt, an genau so einem Gerät hat es niemand erprobt |
| `adapt` | ein anderes 64-Bit-Linux (ARM, ein Raspberry Pi, ein angekündigtes Gerät), oder ein offener Punkt | es kann gehen, es kann scheitern; der Weg ist „Anpassen“ weiter unten |
| `workstation` | ein Mac oder Windows | hier bauen, woanders laufen lassen: `--where` |
| `unsupported` | kein 64-Bit-Linux | es braucht einen anderen Rechner |

**Sag bei `fits` und `adapt` nie „unterstützt“.** Der Mensch entscheidet, und zwar auf den wahren Satz hin.

## Mieten

Ein frisch gemieteter Server hat meist nur `root` und eine öffentliche Adresse. Das reicht dem Kit: den
Benutzer richtet der Installer ein, das private Netz das Kit. Von Hand legst du nichts davon an.

**Vor dem Mieten:**

1. **Angebote jetzt nachsehen**, mit Datum und Quelle. Nenn nie einen Hoster, einen Preis oder einen
   Servertyp aus dem Gedächtnis. Nimm zuerst x86. Den Vertrag schließt die Firma selbst, auch den zur
   Auftragsverarbeitung.
2. **Mit deinem öffentlichen SSH-Schlüssel bestellen**, `.ara/knowledge/remote-access.de.md`, und mit
   einem aktuellen Ubuntu Server oder Debian. Ohne Schlüssel kommt nach der Installation niemand mehr
   herein, denn sie schaltet die Anmeldung mit Passwort ab.

**Danach vier Aufrufe**, jeder Eingriff erst nach einer Bestätigung. Der erste sagt, was dran ist:

```
node .ara/tools/device.mjs --host <adresse> --user root --name <gerät>
node .ara/tools/device.mjs --name <gerät> --install docker
node .ara/tools/device.mjs --name <gerät> --install private-network
node .ara/tools/device.mjs --name <gerät> --install arasul
```

### Das private Netz

Der Server steht im Internet, ein Gerät im Büro nicht. Arasul antwortet darum nur in einem privaten Netz,
einer geschlossenen Verbindung zwischen dem Server und den Rechnern der Firma. **Ohne dieses Netz hält das
Kit vor der Installation an.**

- `--install private-network` richtet Tailscale am Server ein und nennt einen Link. **Anmelden tut sich der
  Mensch**, und hat die Firma dort noch kein Konto, legt sie es selbst an. Du legst keines an, gibst nichts
  für sie ein und nennst keinen Preis. Das Werkzeug nennt die Schritte einzeln: geh sie mit dem Menschen
  durch, einen nach dem anderen.
- **Derselbe Befehl noch einmal** sieht, ob die Anmeldung durch ist, und nennt die private Adresse.
- **Dieser Rechner gehört auch hinein**, sonst kann das Kit Arasul nach der Installation nicht prüfen.
- Bei einem Haus mit Berufsgeheimnis sag vorher, dass ein fremder Dienst die Verbindung vermittelt,
  `.ara/knowledge/remote-access.de.md`.
- **Die Firma hat schon ein eigenes Netz**, etwa WireGuard: den Server dort anschließen. Sieht das Kit es
  nicht von selbst, nenn die Adresse des Servers darin, `--install arasul --private-address <adresse>`. Ein
  Netz, das der Hoster zwischen seinen Servern anbietet, zählt nicht von selbst: es kann mit Fremden
  geteilt sein.

### Die Installation

Das Kit gibt dem Installer mit, dass Arasul nur im privaten Netz antwortet und dass er einen gewöhnlichen
Benutzer einrichtet. Kennt die geholte Fassung diese Schalter nicht, hält es an, bevor etwas aufs Gerät
geht. Danach liest es aus der Ausgabe, was gilt, und schreibt es in die Akte: `access`, `api_base` mit der
privaten Adresse, `ssh_user` und `ssh_port`. `address` bleibt die öffentliche und dient nur noch SSH.
**Arasul spricht das Kit ab da nur unter der privaten Adresse an.** Nimm auf einem gemieteten Server kein
`--keep-ssh`: das lässt die Firewall aus.

### Die erste Anmeldung

Der Mensch öffnet die private Adresse im Browser, an einem Rechner im privaten Netz, und meldet sich mit
dem Benutzernamen und dem Startpasswort an, beide nennt das Kit nach der Installation. Arasul verlangt sofort ein neues. Prüf danach von außen, mit einem Handy im
Mobilfunk und ohne das private Netz, dass unter der öffentlichen Adresse keine Seite antwortet.

### Auf Wunsch: eine eigene Adresse

**Im privaten Netz zu bleiben ist für den Anfang die Empfehlung.** Steht die Einrichtung und hat der
Administrator sein eigenes Passwort, biete einmal an, dass Arasul auch unter einem Namen der Firma antworten
kann: `node .ara/tools/address.mjs --device <gerät>`, Verfahren in `.ara/knowledge/own-address.de.md`. Der
Server steht dann im Internet. Vorher geht es nicht: solange irgendwo noch ein Startpasswort gilt oder ein
Administrator keinen zweiten Faktor hat, hält das Kit an. Schalte den Zugang nie von Hand um.

### Die Sicherung

**Außerhalb des Servers.** Arasul sichert nachts, aber auf dieselbe Platte. Ist der Server weg, ist die Sicherung
mit weg. Steht die erste Anmeldung, führ weiter zu einem Ziel außerhalb:
`node .ara/tools/offsite.mjs --device <gerät>`, Verfahren in `.ara/knowledge/off-site-backup.de.md`. Den Zugang
zum Speicher trägt der Administrator selbst in Arasul ein, nie in diesem Chat. Dort steht auch der Weg zurück auf
einen leeren Server.

## Kaufen

Frag, ob Sprachmodelle am Gerät laufen sollen, das entscheidet über die Klasse des Rechners. Ohne sie
reicht ein kleiner x86-Rechner mit SSD. Sieh Angebote jetzt nach. Bevor Geld fließt: trag ein, was das
Datenblatt sagt, und lass das Kit urteilen, `--name <name> --probe <datei>`.

## Über Arasul

Eine Anfrage, kein Kauf: erst ein Beratungstermin, dann holt die Firma den Server oder Arasul tut es, und
er wird eingerichtet. Frag nur, was die Anfrage braucht, schreib es nach `business/inquiry.json` und ruf
auf:

```
node .ara/tools/device.mjs --inquiry business/inquiry.json
```

Das Werkzeug zeigt den Text genau so, wie er hinausgeht, und weist unbekannte Felder ab. **Ohne Ja sendet
es nichts.** Zeig den Text Wort für Wort und frag. Nach dem Ja sendet derselbe Aufruf mit `--send` genau
diesen Text an Arasul; ist die Datei seither geändert, zeigt er sie stattdessen neu. Die Bestätigung kommt
per Mail an die Adresse in der Anfrage. Klappt das Senden nicht, landet der Text im Mailprogramm des
Menschen, und gesendet wird dort von ihm. Lieber gleich per Mail: `--open`.

## Anpassen

Für ein Gerät, das noch niemand erprobt hat. Jeder Schritt ist ein Eingriff der Stufe 2,
`.ara/knowledge/security.de.md`.

**Drei Stellen sind erlaubt, und alle liegen neben Arasul:**

1. **Einstellungen**, die Arasul selbst vorsieht, in seiner Einstellungsdatei.
2. **Eine Ergänzung zu Compose** in einer eigenen Datei, die Werte überschreibt. Welchen Namen Arasul
   dafür liest, siehst du am Gerät nach.
3. **Systempakete** und Systemeinstellungen des Linux darunter.

**Nie angefasst:** signierte Dateien, die Lizenzprüfung, der Quelltext von Arasul, seine Images. Wer dort
etwas ändert, hat ein Gerät, das kein Update mehr annimmt. Geht es nur so, dann geht es nicht, und das
sagst du.

**Die Schleife, eine Änderung je Runde:**

1. **Offene Punkte klären**, die die Prüfung nennt. Sie kommen vor dem ersten Versuch.
2. **Versuchen**: `node .ara/tools/device.mjs --name <gerät> --install arasul --untried`. Scheitert es,
   schreibt das Kit `installation-report.md` neben die Geräteakte.
3. **Die Ursache lesen**, an der ersten Zeile, die scheiterte, nicht an der letzten. Ohne Ursache keine
   Änderung.
4. **Nachschlagen** in der Dokumentation des Systems oder des Herstellers, mit Quelle.
5. **Absicht, Stelle und Rückweg nennen**, bestätigen lassen, genau eine Sache ändern.
6. **Derselbe Befehl noch einmal.** Änderung, Ergebnis und Rückweg in den Bericht schreiben, unter „Was
   versucht wurde“. Was nicht half, nimmst du zurück.

**Wann Schluss ist:** dieselbe Ursache nach drei Runden, eine Änderung, die in Arasul selbst müsste, oder
der Mensch hat genug. Dann:

- Sag in einem Satz, woran es scheitert, und dass dieses Gerät Arasul heute nicht trägt.
- Mach den Bericht fertig und lass ihn den Menschen lesen. Er nennt weder Adresse noch Konto; nach Namen
  von Menschen und Firmen siehst du selbst. Gesendet wird er vom Menschen, nie von dir.
- Lies vor, was das Werkzeug zur Erstattung sagt, wenn es etwas sagt. Versprich nichts darüber hinaus.
- Biete den anderen Weg an: `--where`. Was gebaut ist, bleibt, eine App läuft auch auf dem nächsten Server.

**Klappt es**, heißt es trotzdem nicht „unterstützt“. Sag, dass es auf diesem einen Gerät läuft, und
schreib in den Laufzettel, was geändert wurde, denn das nächste Update trifft wieder darauf.
