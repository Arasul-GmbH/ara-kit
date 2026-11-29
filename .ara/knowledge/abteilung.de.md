# Die Abteilung einer App: wo der Store sie einordnet

> **Wann brauchst du das?** Wenn `--check` den Hinweis „Abteilung:“ zeigt, wenn eine bestehende
> App aus „Weitere“ herausgeholt werden soll und wenn `/app` nach der Abteilung fragt.

## Was es ist, in einfachen Worten

Der Store des Geräts ordnet die Apps nach Abteilung: Einkauf, Produktion, Vertrieb, Verwaltung oder
wie das Haus seine Abteilungen nennt. Eine App sagt in `app.json`, wohin sie gehört. Eine App ohne
das Feld bleibt gültig und steht unter „Weitere“.

## Das Feld

| Was | Wie |
|---|---|
| Feld | `abteilung` in `app.json`, freiwillig, ein Text |
| Form | ein kurzer Name, höchstens 40 Zeichen, nicht leer, ohne Steuerzeichen |
| Seit | Kontrakt 15. Ein älteres Gerät weist das Paket ab, deshalb hält `--check` dort an |
| Wert | das Gerät liest ihn nur. Was der Store damit tut: `--contract` |

## Eine bestehende App nachziehen

1. Frag, wer die App nutzt: „Für welche Abteilung ist sie? Einkauf, Produktion, Vertrieb, Verwaltung oder eine andere?“
2. `node .ara/tools/app.mjs --app <app> --abteilung <name>` schreibt das Feld in `app.json`.
3. Prüfen: `node .ara/tools/app.mjs --device <gerät> --check <ordner>` zeigt den Hinweis „Abteilung:“ nicht mehr.
4. Wie gewohnt in die Testfassung einspielen. Im Store erscheint die Änderung erst danach.

Schreib die Abteilung bei allen Apps gleich, sonst zeigt der Store zwei Gruppen.
