# Verfahren: Diagnose

> **Wann brauchst du das?** Wenn etwas nicht funktioniert, bei `/maintain` oder wenn
> jemand „bei Müller kommen keine Freigaben mehr an“ sagt.

## Der Grundsatz

**Erst feststellen, dann ändern.** Keine Reparatur ohne Befund. Kein „probier mal einen
Neustart" als erste Handlung.

Der Grund ist nicht Ordnungsliebe: Ein Neustart löscht die Spur. Wenn du vorher nicht weißt,
was los war, weißt du es danach nie, und in drei Wochen steht dasselbe Problem wieder da,
und du fängst von vorn an.

**Das Eine, das vor dem Befund handeln darf, ist die Selbstheilung**,
`.ara/knowledge/self-healing.de.md`, und sie darf es, weil sie keine Spur löscht: sie
startet, was nicht läuft, nur im Verzeichnisbaum von Arasul, startet nichts neu, löscht
nichts, und schreibt jeden Schritt mit seinem Weg zurück in die Geräteakte. Wo sie aufgibt,
beginnt diese Kette, und ihr Protokoll ist das Erste, was du liest.

## Die Kette

Arbeite von außen nach innen. Jede Stufe beantwortet eine Frage, bevor du zur nächsten
gehst.

1. **Was genau passiert?** Nicht „geht nicht". Was hat wer gemacht, was hätte passieren
   sollen, was ist stattdessen passiert, wann zuletzt gut? Wenn der Kunde das nicht weiß,
   lass es dir zeigen.
2. **Ist das Gerät erreichbar?** `node .ara/tools/find-device.mjs --host <adresse>`,
   dann `node .ara/tools/remote.mjs --customer <k> --check`. Wenn nicht: Verfahren in
   `.ara/knowledge/remote-access.de.md`, Abschnitt „Wenn ein Gerät nicht mehr erreichbar ist".
3. **Lebt das Gerät selbst?** Läuft es seit dem letzten Start durch? Ist Speicherplatz da?
   Ist die Systemzeit richtig? Ein volles Dateisystem und eine falsche Uhr sind die zwei
   Ursachen, die sich als alles Mögliche tarnen.
4. **Laufen die Dienste?** Welche laufen, welche nicht, welche starten immer wieder neu.
   Ein Dienst, der in Schleife neu startet, ist die häufigste Ursache für „antwortet
   manchmal, manchmal nicht".
5. **Was sagen die Protokolle?** Vom Zeitpunkt des Fehlers, nicht die letzten tausend
   Zeilen. Wenn der Kunde sagt „seit gestern Nachmittag", dann schau dort.
6. **Was hat sich geändert?** Update, Stromausfall, neuer Router, neue Firewall, jemand hat
   etwas eingerichtet. Ein System, das monatelang lief und plötzlich nicht mehr, hat fast
   immer eine Ursache außerhalb seiner selbst.

Wie man das jeweils abfragt, steht im Produkt. Lies es im Spiegel nach, statt Befehle aus
dem Gedächtnis zu verwenden.

## Häufige Muster

| Symptom | Wo du zuerst schaust |
|---|---|
| KI-Schritte sagen, es sei kein Modell da, alles andere läuft | Rechnet das Gerät selbst, über einen Anbieter oder gar nicht? `--contract` sagt es, sonst `ai: provider` in der Akte. Ohne lokale KI ist keine Störung. Hat der Administrator den Zugang zum Anbieter eingetragen (Verwaltung, KI-Zugang)? |
| Ein KI-Schritt antwortet nicht, das Gerät rechnet selbst | Läuft die Sprachverarbeitung? Ist ein Modell geladen? |
| Ein KI-Schritt antwortet leer oder unsinnig | Meist kein Modell geladen, sieht aus wie ein Denkfehler, ist ein fehlendes Modell |
| Ein KI-Schritt dauert sehr lange | Läuft die Berechnung auf der Grafikeinheit oder auf dem Hauptprozessor? |
| Eine App oder ein Flow liest ein Dokument nicht | Kam die Datei in der App an, und ist das Format überhaupt lesbar? Was sagt der Lauf des Flows? |
| Weboberfläche nicht erreichbar | Netzweg, Zertifikat, oder Dienst dahinter |
| Eine App zeigt eine leere Seite oder ein 502 | **Zuerst** das Protokoll des Containers der App, ohne SSH: `node .ara/tools/app.mjs --device <gerät> --app <id> --logs` (`--live` für den Livestand). Verfahren: `deploy.de.md`, „Wenn die App im Teststand nicht läuft“ |
| Ging gestern noch | Update, Neustart, Änderung im Kundennetz |

Die Tabelle ersetzt die Kette nicht. Sie sagt nur, wo man zuerst hinschaut.

## Wenn die Aufrufe des Kits keine Antwort bekommen

`app.mjs` und `maintain.mjs` sprechen mit dem Kit-Schlüssel die Schnittstelle des Geräts an.

- **Zertifikat lässt sich nicht prüfen**: im Kundennetz meist selbst ausgestellt. Sicher, dass es
  dieses Gerät ist: `tls: selfsigned` in die Akte, oder einmalig `--insecure`. Hat das Kit es selbst
  installiert, steht der Eintrag schon da.
- **401**: der Schlüssel wurde widerrufen oder gehört zu einem anderen Gerät.
  `device.mjs --name <gerät> --keys` markiert den des Kits, sonst `--deploy-key`.
- **Der Endpunkt steht nicht im Kontrakt**: das Kit ruft ihn nicht, Kit und Gerät passen nicht
  zusammen.
- **Die Schnittstelle sitzt woanders als SSH**, Tunnel oder anderer Zertifikatsname: `api_base` in
  die Akte. Es schlägt `address`, `--base <url>` schlägt beide für einen Versuch.
- **Keine Antwort**: `node .ara/tools/find-device.mjs --host <adresse>`, dann die Kette oben.

## Bevor du etwas änderst

Sag den Befund in zwei Sätzen: was du festgestellt hast und was du daraus schließt. Dann
den Vorschlag, mit Rückweg. Erst dann handeln.

> Der Dienst für die Sprachverarbeitung startet seit gestern 14 Uhr alle zwei Minuten neu,
> im Protokoll steht ein Speicherfehler. Das passt dazu, dass gestern ein größeres Modell
> geladen wurde. Vorschlag: zurück auf das Modell aus dem Geräteprofil. Rückweg: das
> größere lässt sich jederzeit wieder laden. Soll ich?

## Was du nicht tust

- **Nicht mehrere Dinge gleichzeitig ändern.** Dann weißt du nicht, was geholfen hat.
- **Nicht in Kundendaten stöbern.** Protokolle ja, Dokumente und Gesprächsverläufe nein.
- **Nicht raten und dann prüfen, ob es geholfen hat.** Das ist keine Diagnose, das ist
  Würfeln mit fremder Infrastruktur.

## Danach

Was war, was du getan hast, was es gebracht hat, in `customers/<k>/history/`. Beim nächsten
Mal ist das der erste Ort, an dem du nachsiehst. Wenn dieselbe Ursache zum zweiten Mal
auftritt, ist das keine Störung mehr, sondern ein Konstruktionsfehler, und der gehört
gemeldet.
