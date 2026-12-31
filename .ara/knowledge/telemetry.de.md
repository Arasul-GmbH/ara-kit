# Technische Rückmeldung an Arasul

> **Wann brauchst du das?** Wenn ein Code aus den drei Gratismonaten hinterlegt ist, wenn jemand fragt, was
> das Kit sendet, es abschalten will oder Arasul etwas in eigenen Worten sagen möchte.

Wer die drei Gratismonate startet, stimmt an der Kasse zu, dass das Kit technische Daten senden darf.
**Allein deshalb sendet das Kit nichts.** Es zeigt hier die genaue Feldliste und fragt einmal. Erst wenn
beides zugestimmt ist, geht etwas hinaus.

## Die Frage

Nach `--licence --store --free` gibt das Werkzeug die Liste und die Frage aus. Zeig die Liste vollständig,
dann frag über das Interview-Werkzeug, mit den zwei Antworten, wie das Werkzeug sie nennt, und empfiehl
keine. Danach `node .ara/tools/telemetry.mjs --yes` oder `--no`. Ein Nein gilt, du fragst nicht noch einmal.
„genug“ oder keine Antwort ist kein Ja: es wird nichts gesendet.

Wurde der Code ohne `--free` hinterlegt oder von einem älteren Kit: `node .ara/tools/telemetry.mjs --ask`.

## Was hinausgeht

Nach jedem Schritt eine Meldung: Installationscode, Schritt, Ergebnis, bei einem Fehler ein Wort aus einer
festen Liste, die Fassungen von Kit und Arasul, dazu Prozessor, Speicherklasse und System des Servers.
`--fields` zeigt jeden erlaubten Wert. **Nie Namen, Adressen, Pfade, der Wortlaut eines Fehlers oder etwas
aus einer App.** Was das Kit nicht sicher erkennt, heißt `sonstiges`.

- Gesendet wird vom Rechner dessen, der baut, nie vom Server der Firma und nie aus einer Cloud-Sitzung.
- Es läuft im Hintergrund. Ohne Internet fällt eine Meldung weg, keine Arbeit wartet darauf.
- Arasul löscht sie nach zwölf Monaten.

## Nachsehen, abschalten, widerrufen

| Was der Mensch will | Aufruf |
|---|---|
| Wird etwas gesendet? | `node .ara/tools/telemetry.mjs` |
| Alles, was gesendet wurde | `node .ara/tools/telemetry.mjs --sent` |
| Abschalten, später wieder an | `node .ara/tools/telemetry.mjs --off`, `--yes` |
| Die Zustimmung bei Arasul widerrufen | `node .ara/tools/telemetry.mjs --off --final`, mit `--delete` wird dort alles Gesendete gelöscht |

**Der Widerruf ist endgültig**: zu diesem Code kann niemand noch einmal zustimmen. Das Werkzeug sagt es,
bevor es widerruft, und du lässt es dir als Schritt der Stufe 3 bestätigen. Gratismonate, Download und
Lizenz bleiben. Eine Mail an info@arasul.de widerruft genauso.

## Eigene Worte

Jemand will Arasul etwas sagen: schreib den Text in eine Datei, dann `--text <datei>`. Das Werkzeug zeigt
ihn genau so, wie er hinausginge. Weise auf Namen, Adressen und Pfade darin hin. Nach dem Ja derselbe Aufruf
mit `--send`; ist die Datei seither geändert, zeigt es sie neu, statt zu senden. **Schreib nie von dir aus
einen solchen Text und sende nie einen, den niemand gelesen hat.**

## Das Ende der Gratismonate

Drei Wochen vor dem Ende sagt das Kit einmal am Tag, wann sie enden und was danach gilt. Gib es dem Menschen
vollständig weiter. `node .ara/tools/telemetry.mjs` und `--licence` nennen den Tag jederzeit.
