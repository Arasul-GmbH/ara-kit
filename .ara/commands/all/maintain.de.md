---
description: Laufendes Gerät betreuen. Zustand, Diagnose, Update, Erweiterung
argument-hint: <gerät> oder <kunde>/<gerät>
---

Betreuung für: **$1**

Lies `.ara/knowledge/maintenance-flow.de.md` und arbeite danach. Wissen, das dieser Befehl
lädt: `.ara/knowledge/maintenance-flow.de.md`, `.ara/knowledge/security.de.md`,
`.ara/knowledge/self-healing.de.md`, wenn etwas von Arasul nicht läuft,
`.ara/knowledge/diagnostics.de.md` bei einer Störung, `.ara/knowledge/extensions.de.md` bei
einer Erweiterung, `.ara/knowledge/off-site-backup.de.md`, wenn es um die Sicherung
außerhalb eines gemieteten Servers geht, `.ara/knowledge/platform-services.de.md`, wenn es um einen Dienst der Plattform geht, `.ara/knowledge/transfer.de.md`, wenn das Kit an den Kunden
geht, `.ara/knowledge/live-knowledge.de.md` für jeden Produktwert. Das Profil
in `business/profile.md` liest du vorher.

**Das Argument.** `zentrale` ist ein Gerät ohne Kunden unter `devices/zentrale/`.
`mueller/zentrale` ist ein Kundengerät unter `customers/mueller/devices/zentrale/`. Nur
ein Kundenname ohne Gerät meint dessen Gerät, und hat er mehrere, fragst du, welches.
Fehlt das Argument: erst der Merker `.ara/state.json`, dann die vorhandenen Akten. Gibt
es genau eine, nimm sie. Sonst frag über das Interview-Werkzeug.

## Zuerst die Statuszeile, dann die Frage

**Bevor du irgendetwas sagst, misst du.**

```
node .ara/tools/maintain.mjs --device <gerät>                       eigenes Gerät
node .ara/tools/maintain.mjs --customer <kunde> --device <gerät>    Kundengerät
```

Das Werkzeug geht zwei Wege und keiner ist Bedingung für den anderen: über SSH den
Zustand des Rechners, über die Schnittstelle mit dem Kit-Schlüssel das, was die
Plattform von sich weiß. Es liest nur.

Die erste Zeile seiner Ausgabe ist die Statuszeile: Version, Apps mit ihren Ständen,
letzte Sicherung, Auffälliges. **Die gibst du weiter, wörtlich oder in einem Satz
zusammengefasst, und dann fragst du, was ansteht.** Kein Vorschlagskatalog, keine
Aufzählung dessen, was alles ginge.

Was das Werkzeug nicht messen konnte, steht in seinem Abschnitt "Was fehlt". **Sag es
dazu.** Ein Bericht ohne diesen Satz liest sich wie ein heiles Gerät, und genau darauf
verlässt sich hinterher jemand.

**Kein Argument angegeben:** Bei einem Partner die Kunden auflisten
(`node .ara/tools/customer.mjs`), je eine Zeile mit Geräten und letztem Kontakt, und
fragen, um welches Gerät es geht. Beim Unternehmen die Geräte aus `devices/`.

## Dann kommt Freitext

Der Mensch sagt in seinen Worten, was los ist. „Der Admin sagt, die Urlaubs-App hängt."
„Nur mal nachsehen." „Wir wollen updaten." Aus dem Anliegen erkennst du, was zu tun ist,
und ziehst das passende Verfahren:

| Anliegen | Verfahren |
|---|---|
| Es klemmt | `.ara/knowledge/diagnostics.de.md`. Erst feststellen, dann ändern |
| Nur nachsehen | Der Bericht ist die Antwort. Ergebnis in den Verlauf, auch wenn alles in Ordnung war |
| Eine App hängt | Stand aus dem Bericht, dann `/app`: zurückschalten auf die vorige Fassung ist der schnellste Rückweg |
| Update einspielen | `node .ara/tools/upgrade.mjs --device <gerät> ...` zeigt erst den Plan (Fassungen, Dauer, Rückweg); `.ara/knowledge/maintenance-flow.de.md`, Abschnitt "Update einspielen". Das Werkzeug sichert, prüft die Sicherung, holt das Artefakt auf dem Kundenweg und vergleicht vorher und nachher |
| Erweiterung | `.ara/knowledge/extensions.de.md` |
| Das Kit an den Kunden übergeben | `node .ara/tools/transfer.mjs --prepare --to "<Name>"` zeigt zuerst den Plan (nur Zweig Unternehmen); `.ara/knowledge/transfer.de.md`. Die Schlüssel des Neuen lösen deine ab, und danach zeigt `--prove`, dass deine tot sind |

Bei einer Störung gilt: keine Reparatur ohne Befund, keine zwei Änderungen gleichzeitig.

## Der Bericht

```
node .ara/tools/maintain.mjs --device <gerät> --report
```

Legt den Bericht unter `<geräteordner>/reports/JJJJ-MM-TT-wartung.md` ab und schreibt
eine Zeile in den Laufzettel. Nimm das, wenn jemand nachweisen können soll, was wann
gemessen wurde: bei einer Wartung nach Vertrag, vor und nach einem Update, und immer
dann, wenn du selbst etwas verändert hast.

## Was das Werkzeug nicht tut

`maintain.mjs` startet nichts neu, spielt nichts ein und räumt nichts auf. Ein Update geht
über `upgrade.mjs`, das erst Dauer und Rückweg sagt und ohne `--yes` nichts ändert.
**Jeder Eingriff ist eine eigene Entscheidung**, mit Absicht, Ziel und Rückweg, und bei einem Kundengerät mit einer
Bestätigung davor (`.ara/knowledge/security.de.md`). Ein Wartungsvertrag erlaubt Wartung, er
ist kein Freibrief für einen Neustart um elf Uhr vormittags.

**Eine Ausnahme, mit Grenzen: die Selbstheilung.** Sagt die Statuszeile, dass ein
Container von Arasul nicht läuft, ist `node .ara/tools/heal.mjs --device <gerät>` der
erste Schritt, nicht die Diagnose: es startet, was nicht läuft, nur im Verzeichnisbaum von
Arasul, protokolliert jeden Schritt in der Geräteakte und nimmt jeden auf Wunsch zurück
(`--undo <id>`). Es fragt erst, wenn es aufgibt. Der Aufruf ist die Bestätigung der Stufe
2, bei einem Kundengerät nennst du ihn darum vorher. Verfahren:
`.ara/knowledge/self-healing.de.md`.

Es rät auch keinen Pfad. Findet es zu einem Punkt nichts im Kontrakt des Geräts, steht
dort "bietet dieses Gerät nicht an", und das ist die Antwort. Nicht ergänzen.

Jeder Einsatz endet mit einem Eintrag: bei einem Kundengerät unter
`customers/<kunde>/history/`, sonst im Laufzettel des Geräts.

**Tiefe.** Wann die Fragen enden, entscheidet die Liste „Was geklärt sein muss" in `.ara/knowledge/maintenance-flow.de.md`, nicht das Ende einer Runde. Die Regel steht in `AGENTS.md`, „Every command asks to full depth": vage Antworten mit fertigen Entwürfen nachbohren, „genug" im Freitext bricht ab, der Rest wird eine Annahme.
