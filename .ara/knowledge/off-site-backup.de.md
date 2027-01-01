# Verfahren: Sicherung außer Haus

> **Wann brauchst du das?** Wenn ein gemieteter Server eingerichtet ist und seine Sicherung noch auf ihm
> selbst liegt, wenn der Wartungsbericht ein Ziel außer Haus nennt, das fehlt oder gestört ist, oder wenn ein
> Server verloren ging und ein neuer seinen Stand bekommen soll.

**Worum es geht.** Arasul sichert jede Nacht, verschlüsselt, auf die Platte des Geräts. An einem Gerät in der
Firma steckt dafür ein USB-Datenträger, den jemand mitnehmen kann. An einem gemieteten Server steckt nichts:
geht er verloren, geht die Sicherung mit. Ab Arasul 0.16.0 schickt er sie nach jeder Nacht an einen Speicher,
den die Firma bei einem Anbieter hat. Der sieht nur Verschlüsseltes.

**Drei Dinge gehören der Firma und kommen nie in diesen Chat:** der Zugang zum Speicher, das Passwort des
Administrators und der Wiederherstellungscode. Du fragst nicht danach, nimmst sie nicht an und schreibst sie
in keine Datei. Der Administrator trägt alles selbst in Arasul ein.

## Was geklärt sein muss

- Ob es schon einen Speicher außerhalb gibt, mit SFTP oder S3, ob die Firma sich einen holt, oder ob sie jetzt
  keinen will. Ein Nein trägst du mit `--decline` ein, dann bietet das Kit es nicht wieder an.
- Dass der Speicher nicht auf demselben Server liegt, und am besten bei einem anderen Anbieter.
- Wer als Administrator den Zugang einträgt, und wann.
- Wo der Wiederherstellungscode hinkommt, und wer ihn dort findet, wenn diese Person nicht da ist.
- Ob der Vertrag zur Auftragsverarbeitung mit dem Anbieter des Speichers steht. Den schließt die Firma.

## Der Ablauf

Ein Aufruf, den du wiederholst. Er liest nur und nennt den nächsten Schritt:

```
node .ara/tools/offsite.mjs --device <gerät>
```

1. **Die Fassung.** Kennt Arasul am Server noch kein Ziel, nennt das Werkzeug den Aufruf zur Aktualisierung.
   Sie ist ein eigener Eingriff mit eigener Bestätigung.
2. **Der Speicher.** Sieh Angebote jetzt nach, mit Datum und Quelle, und nenn keinen Anbieter und keinen Preis
   aus dem Gedächtnis. Bestellen und bezahlen tut die Firma.
3. **Eintragen**, der Administrator im Browser: **Verwaltung → Daten → Sicherung → Ziel außer Haus**, Knopf
   „Ziel einrichten“. Die Seite prüft die Verbindung, bevor sie etwas behält.
   - Bei SFTP zeigt sie zuerst den Fingerabdruck des fremden Servers, daran erkennt man ihn. Der Administrator
     vergleicht ihn mit dem, den der Anbieter in seiner Anleitung oder Verwaltung nennt. **Stimmt er nicht
     überein, nicht bestätigen**, sondern beim Anbieter fragen.
   - Nimmt der Anbieter SSH-Schlüssel, ist ein eigener nur für diese Sicherung besser als das Passwort des
     Hauptkontos.
4. **Den Code wegschließen.** Auf derselben Seite „Code anzeigen“. Er kommt in den Passwortmanager der Firma
   oder ausgedruckt in den Schrank, nicht auf diesen Server und nicht ans Ziel. Erst wenn er dort liegt, setzt
   der Administrator den Haken. Danach zeigt die Seite ihn nicht noch einmal. **Ohne ihn kommt vom Ziel nichts
   zurück, und niemand kann ihn nachträglich herstellen, auch Arasul nicht.**
5. **Nachsehen, ob etwas ankam**, mit demselben Aufruf. Die erste Übertragung kann Stunden dauern. Fertig ist
   es erst, wenn das Werkzeug sagt, dass nichts offen ist, und nicht schon nach dem Eintragen.

Hat jemand einen Zugang oder den Code trotzdem hier eingefügt, sag es sofort: den Zugang beim Anbieter ändern
und neu eintragen. Ein Code lässt sich nicht ändern, dann gehört geklärt, wer diesen Chat lesen kann.

## Wenn es hakt

Das Werkzeug und `/maintain` nennen jede Störung als Satz mit dem nächsten Schritt. Lies genau den vor.

- **Die Sicherung am Server selbst läuft bei jeder dieser Störungen weiter.** Es eilt, aber es brennt nicht.
- **Anderer Fingerabdruck:** es ging nichts hinaus. Erst der Anbieter, dann neu bestätigen, nie umgekehrt.
- **Voll:** Arasul löscht dort keine älteren Stände, um Platz zu schaffen. Lösch auch von Hand nichts.
- **Am Ziel liegen fremde Sicherungen:** der Server wartet mit Absicht. Ersetzt er einen früheren, kommt der
  nächste Abschnitt zuerst, sonst entscheidet der Administrator, ohne Zurückholen weiter zu sichern.
- **Der Code ist schon bestätigt und trotzdem nicht zu finden:** solange der Server lebt, ist er nicht
  verloren. Ein Mensch liest ihn am Server selbst nach, in einem eigenen Terminal. Der Weg steht in der
  Anleitung am Gerät, `BACKUP_SYSTEM.md`, „Der Wiederherstellungscode“, zu finden mit
  `node .ara/tools/mirror.mjs --docs --device <gerät>`. Ruf ihn nicht selbst auf, sonst steht der Code hier.

## Zurück auf einen leeren Server

Der alte Server ist weg. Gebraucht werden drei Dinge, und die Firma hat sie: **das Ziel mit seinem Ordner, der
Zugang dazu und der Wiederherstellungscode des alten Servers.** Fehlt der Code, sag es gleich: dann kommt von
dort nichts zurück.

1. **Den neuen Server einrichten**, wie jeden gemieteten: `.ara/knowledge/server.de.md`, „Mieten“, bis zur
   ersten Anmeldung. Nimm dieselbe Fassung von Arasul oder eine neuere. Richte noch keine Konten und keine
   Apps ein, das Zurückholen ersetzt sie.
2. **Dasselbe Ziel eintragen**, mit demselben Ordner, auf der Seite „Ziel außer Haus“, den Fingerabdruck
   wieder vergleichen.
3. **Zurückholen**, auf derselben Seite unter „Zurückholen“: das ganze Gerät, Woher „Ziel außer Haus“, den Code
   des alten Servers eingeben, den Stand wählen. Das ersetzt alles am neuen Server, ist Stufe 3 nach
   `.ara/knowledge/security.de.md`, und der Administrator löst es selbst aus.
4. **Neu anmelden**, mit Passwort und zweitem Faktor des **alten** Servers. Das Startpasswort des neuen gilt
   nicht mehr.
5. **Der neue Server hat einen eigenen Schlüssel.** Seine Sicherungen liegen am Ziel neben den alten und öffnen
   sich nur mit seinem eigenen Code. Der wird genauso weggeschlossen. Den alten aufheben, solange die alten
   Sicherungen noch gebraucht werden.
6. **Eine eigene Domain kommt nicht von selbst zurück.** Der DNS-Eintrag zeigt noch auf den alten Server, und
   das Zertifikat fehlt: neu einrichten nach `.ara/knowledge/own-address.de.md`.
7. **Prüfen, nicht glauben:** jede App öffnen und einen Vorgang aus den letzten Tagen suchen, eine Datei im
   Firmenordner öffnen, dann `/maintain`. Was seit der letzten Übertragung entstand, fehlt. Sag das mit Datum.
   Nimmt der Server den Kit-Schlüssel nicht mehr an, hol einen neuen:
   `node .ara/tools/device.mjs --name <gerät> --deploy-key`.

**Einmal üben, bevor es ernst wird.** Eine Sicherung, die nie zurückkam, ist eine Vermutung. Ohne zweiten Server
geht es im Kleinen: einen Stand vom Ziel wählen und einen Probe-Bereich des Firmenordners zurückholen.

## Was das Kit nicht tut

Es trägt kein Ziel ein, löst keine Übertragung aus, holt nichts zurück und liest keinen Code. Es sagt, wie es
steht. Ein Gerät in der Firma mit Datenträger braucht nichts davon, kann aber ein Ziel dazu bekommen.
