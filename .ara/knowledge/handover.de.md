# Verfahren: Nachweis und Abnahme

> **Wann brauchst du das?** In Phase 5 und 6 einer Einrichtung, und immer, wenn jemand
> wissen will, ob ein Gerät wirklich betriebsbereit ist.

## Der Grundsatz

**Eine Handlung ist kein Ergebnis.** „Modell installiert" ist eine Handlung. „Eine
Testanfrage wird in vier Sekunden mit einem sinnvollen Absatz beantwortet" ist ein Ergebnis.

Für die Abnahme zählen nur Ergebnisse. Jeder Punkt wird geprüft, und was dabei
herauskam, steht im Laufzettel, auch wenn es unangenehm ist.

## Die Prüfliste

Jeder Punkt bekommt eines von drei Ergebnissen: **erfüllt**, **nicht erfüllt**,
**nicht geprüft**. Es gibt kein „müsste".

### 1. Das Gerät steht auf eigenen Beinen

- Alle Dienste melden sich gesund.
- **Nach einem Neustart des Geräts wieder.** Ein System, das nur läuft, weil es gerade
  aufgesetzt wurde, fällt beim ersten Stromausfall aus.
- Der Neustart-Test ist Pflicht. Er dauert Minuten und erspart Rückfahrten.

### 2. Die Kernfunktion antwortet fachlich

- Ein echter Fall aus dem Arbeitsalltag des Kunden, in einer App oder einem Ablauf mit KI-Schritt,
  keine Testphrase. Einen Chat hat Arasul nicht.
- Die Antwort muss inhaltlich brauchbar sein. Ein System, das mit einer leeren oder
  offensichtlich unsinnigen Antwort reagiert, hat meist gar kein Modell geladen.
- Antwortzeit notieren. Der Kunde wird sie mit dem vergleichen, was er aus der Cloud kennt
 , besser, er hört die Zahl vom Partner als dass er sie selbst entdeckt.

**Rechnet das Gerät über einen Anbieter**, gilt dieselbe Probe, und in den Laufzettel kommt, welcher es ist.
**Ist keine KI eingerichtet**, entfällt dieser Punkt, mit dem Grund „ohne KI vereinbart“ statt
„nicht geprüft“. Geprüft wird dann, dass eine App ihre Felder von Hand annimmt.

### 3. Apps und Freigaben arbeiten

- Mit dem Konto eines Mitarbeiters anmelden: Er sieht nur die Apps, die ihm freigegeben sind.
- Einen Ablauf starten, der auf eine Freigabe wartet. Er hält an und läuft nach dem Ja weiter. Eine
  ältere Fassung, deren Kontrakt kein `flows_ohne_ki` nennt, braucht dafür KI.
- Ist der Firmenordner eingerichtet: eine Datei am Rechner ablegen und am Gerät wiederfinden.
- Testfälle und Testdateien danach wieder entfernen.

### 4. Der Fernzugriff funktioniert von außen

- **Von außerhalb des Kundennetzes geprüft.** Mobilfunk genügt.
- Im Kundennetz funktioniert fast immer alles. Dieser Punkt ist der häufigste Grund, warum
  eine Wartung Wochen später nicht möglich ist.
- Auch prüfen: Kommt man nach einem Neustart des Geräts noch heran?

### 5. Der Zugang ist abgesichert

- Anmeldung mit Passwort wird abgelehnt, mit Schlüssel angenommen, beides geprüft, nicht
  angenommen.
- Nur die Dienste sind erreichbar, die erreichbar sein sollen.
- Zugangsdaten liegen dort, wo sie hingehören, und nicht in einer Kundendatei.

### 6. Der Kunde kann selbst handeln

- Er weiß, wie er die Fernwartung abschaltet, **vorgeführt, nicht erwähnt**.
- Er weiß, wen er anruft und was dann passiert.
- Er hat eine Kurzanleitung, die seine Mitarbeiter verstehen.

### 7 Das Papier ist vollständig

- Die **Leistungsbeschreibung** liegt vor, mit Datum, gegen dieses Gerät erhoben.
- **Jede Zeile, die du im Protokoll abzeichnest, steht dort auf "abgenommen", und
  umgekehrt.** Ein Bereich, der dort zugesagt ist und hier nicht vorgeführt wurde, ist
  ein Widerspruch in deinen eigenen Papieren.
- Die **Endkundenbedingungen** sind vereinbart, und zwar **vor** Vertragsschluss.
  Nachträglich trägt es nicht.
- Die **Drittlizenzen** liegen bei.
- Der Kunde hat die **Schutzmaßnahmen** nach Abschnitt 8 der Leistungsbeschreibung
  eingerichtet und bestätigt das im Protokoll. Ohne diese Bestätigung steht der Hinweis
  auf die Fehlbarkeit von Ausgaben allein, und allein trägt er nicht.

Verfahren: `.ara/knowledge/paperwork.de.md`

## Wenn ein Punkt nicht erfüllt ist

Dann ist das Gerät **nicht abgenommen**. Das ist kein Drama, sondern eine Aussage:

> Vier von sechs Punkten sind erfüllt. Der Fernzugriff von außen funktioniert nicht, das
> Kundennetz lässt die Verbindung nicht zu. Bis das geklärt ist, kann ich das Gerät nicht
> aus der Ferne warten. Vorschlag: Ich notiere es als offenen Punkt, du sprichst mit dem
> Netzbetreuer, und wir holen es nach.

Trag offene Punkte in den Laufzettel und in `handover.md` ein. Ein Kunde, der von einem
offenen Punkt weiß, ist ein zufriedener Kunde. Einer, der ihn ein halbes Jahr später
entdeckt, nicht.

## Die Abnahmedatei

`handover.md` entsteht **aus dem Laufzettel**, nicht aus der Erinnerung. Sie hält fest, was
installiert wurde, wie man herankommt, was geprüft wurde und mit welchem Ergebnis, und was
offen ist.

Weil sie aus dem Protokoll entsteht, beschreibt sie den tatsächlichen Zustand. Genau deshalb
wird sie nicht frei formuliert und nicht geschönt.
