# Zwei Konten für eine Freigabe: warum der erste Lauf stehen bleibt, und was zu tun ist

> **Wann brauchst du das?** Wenn `--check` oder `--deploy` den Hinweis „ein Lauf mit Freigabe
> braucht 2 Konten mit Zugang“ zeigt, wenn ein Formular „Das Gerät hat den Vorgang nicht
> angenommen“ sagt und wenn der erste Vorgang einer neuen App nicht startet.

## Was es ist, in einfachen Worten

Eine App, die jemanden um eine Freigabe bittet, arbeitet mit zwei Menschen: einer reicht ein, ein
anderer entscheidet. Wer einreicht, entscheidet nie den eigenen Vorgang. Eine frisch eingespielte App
ist niemandem freigegeben, also gibt es am Anfang niemanden, der entscheiden dürfte. Das Gerät weist
den Start dann ab und nennt den Grund wörtlich:

| Das Gerät sagt | Was fehlt |
|---|---|
| „kein aktives Konto, dem die App freigegeben ist“ (der Einreicher hat keinen Zugang) | das Konto, das einreicht, hat die App nicht freigegeben |
| „der Kreis ist leer“ | nur der Einreicher hat Zugang, sonst könnte niemand entscheiden |

Die Regel gehört dem Gerät, nicht dem Kit. Das Handbuch des Geräts sagt sie (`--contract`, Regeln
unter `freigaben`; die Handbücher: `node .ara/tools/mirror.mjs --docs --device <gerät>`). Auch eine
Regel, die Konten nennt (`freigabe.entscheider`), engt den Kreis ein und weitet ihn nie.

## Was das Kit tut

- **`--check` und `--deploy` weisen hin und halten nie an.** Ruft ein Flow der App Freigaben an
  (`freigabe_anfordern`), zählen sie die Konten mit Zugang, wo das Kit lesen darf: mit einer
  Sitzung als Administrator und dem Weg, den das Gerät beschreibt. Weniger als zwei: der Hinweis nennt,
  wer Zugang hat, und den Aufruf zum Freigeben. Wo das Kit nicht lesen kann, steht der Hinweis ohne
  Zahl da.
- **Das Formular der Vorlage zeigt den Satz des Geräts.** Ein Start, den das Gerät mit 400 abweist,
  lautet „Das Gerät hat den Vorgang nicht angenommen: <Satz des Geräts>“, dazu, was zu tun ist,
  statt des allgemeinen „Das Gerät hat die Anfrage abgelehnt“.

## Zwei Konten freigeben

1. Fragen, wer einreicht und wer entscheidet: zwei benannte Menschen des Hauses, nicht derselbe.
2. `node .ara/tools/app.mjs --device <gerät> --app <app> --share <konto>` je Konto einmal (das Kit
   fragt nach dem Passwort des Administrators, wo es das braucht, siehe `.ara/knowledge/security.de.md`).
   Vorgabe ist der Teststand: nach dem Live-Schalten `--stand live`.
3. Prüfen: `--check <ordner>` zeigt keinen Hinweis mehr, und der erste Vorgang startet.

Probe-Konten eines Hauses sind keine Antwort: ein Test mit `probe-`-Konten belegt die Regel, er
ersetzt nicht die zwei echten Menschen.
