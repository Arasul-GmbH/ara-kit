# Verfahren: Eigene Adresse im Browser

> **Wann brauchst du das?** Wenn ein gemieteter Server im privaten Netz läuft und die Firma Arasul unter
> einem eigenen Namen öffnen will, etwa `https://arasul.eure-firma.de`, ohne Warnung vor dem Zertifikat und
> ohne das private Netz auf jedem Rechner.

**Die Empfehlung für den Anfang bleibt das private Netz.** Biete diesen Weg einmal an, wenn die Einrichtung
steht, und dräng nicht. Ein Nein trägst du mit `--decline` ein, dann fragt das Kit nicht wieder.

Er gilt für einen Server im Internet. Ein Gerät im Büro hinter dem Router bekommt kein öffentliches
Zertifikat, dort hilft `.ara/knowledge/remote-access.de.md`.

## Was geklärt sein muss

- Ob die Firma das will, nachdem sie gehört hat, was sich ändert. Das Werkzeug gibt es aus, lies es vor.
- Der Name. Schlag `arasul.<domain der Firma>` vor, die Domain steht in `business/company.md` oder bei der
  Website. Nie die ganze Domain und nie `www`: dort steht die Website.
- Wer die Domain verwaltet und den Eintrag setzen kann. Oft ist es die Agentur, die die Website gebaut hat.
- Wer Administrator ist, und ob jede dieser Personen ihr Telefon jetzt zur Hand hat.
- Ob jeder die Wiederherstellungscodes woanders aufbewahrt als auf diesem Telefon.

## Der Ablauf

Ein Aufruf, den du wiederholst. Er liest nur, sagt zu jedem Punkt „erledigt“ oder „OFFEN“ und zu jedem
offenen den nächsten Schritt:

```
node .ara/tools/address.mjs --device <gerät>
node .ara/tools/address.mjs --device <gerät> --domain <name>
```

1. **Die Fassung.** Kann Arasul am Server noch keine eigene Adresse, nennt das Werkzeug den Aufruf zur
   Aktualisierung. Biete sie an, sie ist ein eigener Eingriff mit eigener Bestätigung.
2. **Der DNS-Eintrag.** Das Werkzeug nennt Typ, Name und Wert. Den Eintrag setzt der Mensch beim eigenen
   Anbieter. **Frag nie nach einem Zugang dorthin**, und nimm keinen an. Zeigt der Name schon auf etwas
   anderes, klärt ihr erst, was das ist: überschreiben kann die Website der Firma kosten.
3. **Der zweite Faktor, für jeden Administrator, noch im privaten Netz.** Nach der Anmeldung mit dem
   Passwort fragt Arasul dann nach einem Code vom Telefon. Das Werkzeug nennt, wem er fehlt. Solange einer
   fehlt oder irgendwo ein Startpasswort gilt, wird nicht umgeschaltet, und dafür gibt es keinen Schalter.
   Ab Arasul 0.23.0 sagt das Gerät selbst, wem etwas fehlt, ein älteres fragt das Werkzeug über die Datenbank.
4. **Das Ja.** Steht alles auf „erledigt“, druckt das Werkzeug, was sich ändert. Lies es vor und frag über
   das Interview-Werkzeug. Das ist Stufe 2 nach `.ara/knowledge/security.de.md`, bis auf einen Punkt, der
   bleibt: der Name steht danach auf Dauer in öffentlichen Verzeichnissen.
5. **Umschalten**, nach dem Ja:

```
node .ara/tools/address.mjs --device <gerät> --domain <name> --open --yes
```

Der Server öffnet sich, das Kit klopft von außen an, erst dann holt der Server das Zertifikat, und am Ende
ruft das Kit die Adresse über das Internet auf und prüft das Zertifikat voll. In der Akte stehen danach
`access: public`, `domain` und `api_base` mit dem Namen.

**Zuletzt prüft ein Mensch** mit dem Handy im Mobilfunk und ohne das private Netz: Seite öffnen, mit Passwort
und Code anmelden. Das private Netz bleibt an, es ist der Weg hinein, wenn mit dem Namen etwas nicht stimmt.

## Wenn es hakt

Das Werkzeug sagt zu jedem Halt, woran es liegt, was jetzt gilt und was als Nächstes kommt. Lies genau das vor.

- **Port 443 zu.** Fast immer die Firewall des Hosters, in dessen Verwaltung. Das Kit merkt es, bevor das
  Zertifikat angefragt wird.
- **Kein Zertifikat.** Der Aussteller erlaubt nur wenige Fehlversuche. Erst die Ursache beheben, dann ein
  neuer Versuch, nie mehrere hintereinander.
- **Zertifikat da, aber Arasul antwortet unter dem Namen noch nicht.** Das meldet ein Gerät ab Arasul 0.23.0.
  Meist startet Arasul noch: zwei Minuten warten, dann derselbe Befehl, er verbraucht keinen Versuch beim
  Aussteller. Bleibt es dabei, `/maintain`.
- **Ohne Zertifikat ist der Server schon offen, der Browser warnt nur.** Ausgesperrt ist niemand. Ist die Ursache
  nicht am selben Tag zu beheben, empfiehl den Weg zurück.
- **Telefon weg, kein Wiederherstellungscode mehr.** Am Server selbst, nach Bestätigung und nur, wenn du weißt,
  dass die Bitte wirklich von dieser Person kommt. `<ordner>` ist der Ordner von Arasul am Server:
  `node .ara/tools/remote.mjs --device <gerät> --command "cd <ordner> && ./arasul zweiter-faktor aus <benutzer>"`.
  Danach genügt das Passwort, und Arasul verlangt sofort die neue Einrichtung.

## Zurück ins private Netz

```
node .ara/tools/address.mjs --device <gerät> --back
node .ara/tools/address.mjs --device <gerät> --back --yes
```

Der erste Aufruf sagt, was dann gilt, der zweite tut es und prüft von außen, dass nichts mehr antwortet. Gibt
es kein privates Netz mehr, hält er an, sonst käme niemand mehr hinein. Hat jemand die private Adresse von Hand
genannt, gilt sie wieder: ab Arasul 0.23.0 merkt sie sich das Gerät, bei einem älteren steht sie in der Akte. Die Konten behalten ihren zweiten
Faktor. Den DNS-Eintrag löscht der Mensch beim Anbieter.

## Danach

- Jeder neue Administrator richtet den zweiten Faktor bei der ersten Anmeldung ein, Arasul zeigt ihm vorher
  nichts anderes.
- Das Zertifikat erneuert sich selbst. Der erste Aufruf oben prüft es jederzeit, auch bei `/maintain`.
- Wer keinen Firmenordner verbunden hat und einen zweiten Faktor trägt, braucht dafür ein eigenes Passwort aus
  den Einstellungen.
