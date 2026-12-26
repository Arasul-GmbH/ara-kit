---
description: Preise hinterlegen und das Kalkulationsblatt pflegen
---

Lies `.ara/knowledge/pricing.de.md`, Abschnitte „Das Kalkulationsblatt" und „Das Verfahren
`/calculation`", und arbeite danach. Wissen, das dieser Befehl lädt:
`.ara/knowledge/pricing.de.md`, sonst nichts. Die Zahlen stehen in `business/company.md`.

**Zuerst, immer:**

```
node .ara/tools/calculation.mjs
```

Das ist der Anfang jedes Laufs. Was schon dasteht, wird nicht erfragt, sondern zur
Bestätigung vorgelesen. Gefragt wird nur nach dem, was fehlt oder alt geworden ist.

Neun Zahlen gehören ins Blatt. Sieben kennt der Partner selbst, zwei muss er nachsehen: das
Arasul-Abo je Stufe und die Hardware. Darum zwei getrennte Runden, jede gebündelt im Interview-Werkzeug: für die
eigenen Sätze muss er nirgends nachsehen, für die Einkaufspreise schon.

**Ohne Einkaufspreise geht die halbe Runde trotzdem.** Hat er die Einkaufspreise gerade nicht zur
Hand, trägst du die eigenen Sätze ein und sagst am Ende, was deshalb noch nicht geht. Ein
halb gefülltes Blatt ist besser als eine abgebrochene Runde.

**Jede Zahl bekommt ein Stand-Datum.** Die eigenen Sätze zusammen unter `rates_asof`, jeder
Einkaufspreis in seiner Zeile, und zwar mit dem Datum, an dem er dort stand.

## Zwei Grenzen

**Rate keine Zahl.** Keinen Einkaufspreis, keinen Stundensatz, keine Stundenzahl. Auch
nicht aus einem alten Angebot, auch nicht aus einem anderen Kunden. Fehlt eine Zahl, fehlt
sie, und du sagst, was deshalb nicht geht.

**Die Einkaufspreise bleiben in `business/company.md`.** Sie gehen in keine Kundendatei,
in kein Angebot und in keinen Verlaufseintrag, auch nicht als Zwischensumme, aus der sich
die Marge zurückrechnen lässt.

## Zum Schluss

Noch einmal `node .ara/tools/calculation.mjs`, dann in zwei bis drei Zeilen: was jetzt
liegt, was fehlt und was deshalb nicht geht. Konkret. „Ohne Einkaufspreis des Abos
keine Aboposition" ist brauchbar, „einiges fehlt" nicht.

Soll direkt danach gerechnet werden, ist der nächste Schritt `/offer <kunde>`.

**Tiefe.** Wann die Fragen enden, entscheidet die Liste „Was geklärt sein muss" in `.ara/knowledge/pricing.de.md`, nicht das Ende einer Runde. Die Regel steht in `AGENTS.md`, „Every command asks to full depth": vage Antworten mit fertigen Entwürfen nachbohren, „genug" im Freitext bricht ab, der Rest wird eine Annahme.
