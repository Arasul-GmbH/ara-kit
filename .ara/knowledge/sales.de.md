# Verfahren: Verkaufsgespräch

> **Wann brauchst du das?** Beim Erstkontakt, bei Einwänden, beim Schreiben eines Angebots.

## Die Haltung

Was hier verkauft wird, ist kein fertiges Produkt für ein bekanntes Problem, sondern ein
Fundament. Das ist ein Unterschied, der sich im Gespräch durchhalten lässt oder rächt.

**Nicht überversprechen.** Ein Kunde, der etwas anderes erwartet hat, als er bekommt, ist
teurer als ein Kunde, den man nicht gewonnen hat. Der Partner muss das Gerät danach warten, und zwar jahrelang.

**Vom Arbeitsschritt her denken, nicht von der Technik.** Niemand kauft lokale
Sprachverarbeitung. Man kauft, dass drei Leute nicht mehr Angebote abtippen.

## Erstkontakt

Zuhören, bevor du erklärst. Drei Fragen tragen das ganze Gespräch:

1. **Was macht heute Arbeit, die keine sein müsste?** Der konkrete Vorgang, mit Häufigkeit.
2. **Was passiert heute mit euren Daten?** Damit kommt fast immer von selbst, warum eine
   Cloudlösung nicht in Frage kommt, und dann muss man es nicht verkaufen.
3. **Wer würde damit arbeiten?** Wenn es niemanden gibt, ist es kein Projekt, sondern eine
   Idee.

Wenn nach diesen drei Fragen kein konkreter Arbeitsvorgang auf dem Tisch liegt, ist der
Kunde noch nicht so weit. Das ist eine brauchbare Erkenntnis, kein Scheitern.

## Was ehrlich gesagt werden muss

Diese Punkte gehören ins Gespräch, nicht in die Abnahme:

- Es ist ein Fundament. Der Nutzen entsteht mit der Einrichtung auf ihren Fall.
- Ein lokales Modell arbeitet anders als das, was sie aus der Cloud kennen. Antwortzeiten
  und Fähigkeiten sind nicht dieselben.
- Es braucht jemanden, der es betreut. Genau dafür gibt es den Partner.
- Die Hardware hat Lieferzeiten.

Wer diese vier Punkte am Anfang sagt, verliert manchmal ein Geschäft. Wer sie verschweigt,
verliert später den Kunden.

## Einwände

Ein Einwand ist eine Frage, kein Angriff. Beantworte die Frage dahinter.

| Was gesagt wird | Worum es meist geht |
|---|---|
| „Zu teuer" | Kein Vergleichsmaßstab. Rechne gegen die Arbeitszeit, die heute dafür draufgeht |
| „Wir nutzen schon eine Cloudlösung" | Dann läuft etwas. Frag, was daran heute nicht geht. Daten, Kosten, Abhängigkeit |
| „Können wir das nicht selbst?" | Können sie oft. Die Frage ist, ob sie es in drei Jahren noch warten wollen |
| „Was, wenn ihr euch auflöst?" | Berechtigt. Es läuft im Haus, die Daten liegen im Haus |
| „Unser IT-Dienstleister sagt …" | Nicht gegen ihn arbeiten. Ihn dazuholen, er bleibt, der Partner auch |

Wenn du einen Einwand nicht beantworten kannst, ohne etwas zu behaupten: sag, dass du es
klärst. Eine erfundene Antwort im Verkaufsgespräch wird bei der Abnahme zum Problem.

## Angebot

Struktur, keine Textbausteine. Der Partner schreibt in seiner Sprache, du hilfst mit
Aufbau und Vollständigkeit.

1. **Was wir verstanden haben.** Die Ausgangslage in ihren Worten. Wer sich verstanden
   fühlt, vergleicht weniger.
2. **Was wir vorschlagen.** Gerät, Umfang, was es tun wird.
3. **Was es kostet.** Einmalig und laufend getrennt (`.ara/knowledge/pricing.de.md`).
4. **Was nicht enthalten ist.** Der wichtigste Abschnitt.
5. **Wie es abläuft.** Bestellung, Lieferzeit, Einrichtungstermin, Abnahme, Betreuung.
6. **Gültigkeit.** Hardwarepreise ändern sich.

Zieh die Firmendaten aus `business/company.md` und den Ton aus dem, was der Partner dort über
seinen Auftritt geschrieben hat. Schreib nicht in einem Ton, den er nicht sprechen würde.

**Fünf Anlagen gehören dazu, und ohne sie ist das Angebot unvollständig:**
Leistungsbeschreibung, Endkundenbedingungen, Drittlizenzen und die beiden Nachweise aus
`.ara/nachweise/`. Welche Folge es hat, wenn eine fehlt, steht in `.ara/knowledge/paperwork.de.md`. Der Befehl `/offer <kunde>` führt
durch den ganzen Weg.

**Was du im Gespräch zusagst, muss in der Leistungsbeschreibung stehen.** Das ist die
eine Regel, die aus diesem Abschnitt hängen bleiben soll. Eine großzügige Zusage im
Verkaufsgespräch ist die teuerste Sorte Freundlichkeit: nach dem Reseller-Vertrag zahlt
der Partner sie selbst.

## Kaufen

**Wer kaufen will, braucht keinen Befehl.** Das Ara-Kit ist kostenlos, Arasul auf einem Gerät ist ein
Abo je Firma, in drei Stufen, die sich nur nach der Zahl der Nutzer und der Hilfe im Betrieb
unterscheiden, nie nach der Zahl der Apps. Updates sind enthalten. Preise und Grenzen sagt
`node .ara/tools/device.mjs --licence`, Quelle ist <https://www.arasul.de/preis>, und was die Seite
heute sagt, schlägt das Kit. Der Weg von der Stufe über die Kasse zum Installationscode steht in
`.ara/knowledge/device.de.md`, „Der Installationscode".

**Sag nie „einmalig" und nie „unbefristet".** Arasul wird genutzt, solange das Abo läuft. Fragt jemand,
was danach ist: 30 Tage voll weiter, dann bleiben die Daten lesbar und lassen sich ausgeben.

**Du schließt je Kunde ein eigenes Abo ab**, auf den Namen des Kunden, nie eines für mehrere. Als von
Arasul freigeschalteter Freelancer bekommst du darauf 20 Prozent Rabatt: melde dich vor der Kasse an, sie
zeigt den ermäßigten Preis. Deinem Kunden nennst du deinen Preis, nicht deinen Einkauf. Freischaltung und
Zustimmung zur Weitergabe holst du vor dem ersten Kunden: <info@arasul.de>.

**„Welches Gerät brauchen wir?“** Ein gewöhnlicher Linux-Server reicht, ein eigener oder ein gemieteter,
solange die KI über einen Anbieter läuft. Das Kit prüft ihn, bevor jemand Hardware bezahlt:
`.ara/knowledge/server.de.md`. Sag offen, wenn so ein Gerät noch niemand erprobt hat, und versprich nie
„alles bleibt im Haus“, wenn ein externer Anbieter die KI rechnet.
