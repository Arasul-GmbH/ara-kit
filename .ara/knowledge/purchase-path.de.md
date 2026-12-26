# Nachweis: der Kaufweg, Schritt für Schritt

> **Wann brauchst du das?** Wenn jemand wissen will, wie ein Verkauf durch das Kit läuft, von der
> ersten Anfrage bis zum Geld, oder wenn ein Schritt davon geändert wurde und neu belegt werden muss.

Es ist der Weg eines Partners, der einem Kunden ein Arasul-Gerät verkauft. Jeder Schritt nennt den
Befehl, was er hinterlässt und was der Probelauf gezeigt hat. **Der Probekunde war PROBE-KW14**, am
14.10.2026, in einem Wegwerf-Haus mit erfundenen Zahlen und einer Testkontonummer. Es ging keine Mail
raus, nirgends wurde ein Konto angelegt, das Gerät blieb unberührt. Der Selbsttest spielt denselben
Weg ohne Netz nach: `node .ara/tools/selftest.mjs`, die Prüfung "Der Kaufweg ohne Netz".

## Die Schritte

| Nr | Schritt | Befehl | Was liegt danach da |
|---|---|---|---|
| 1 | Die Anfrage kommt | von Hand, in deinen Worten | noch nichts: das Kontaktformular der Website ist Sache der Website, nicht des Kits |
| 2 | Kundenakte | `node .ara/tools/customer.mjs --customer probe-kw14 --new` (der Name, wie er kommt)` | `customers/probe-kw14/customer.md`. Straße, PLZ und Ort trägst du von Hand ein, die Rechnung braucht sie |
| 3 | Liegt jeder Preis vor | `node .ara/tools/calculation.mjs` | neun Zahlen oder die Liste der fehlenden |
| 4 | Angebot als PDF | `node .ara/tools/offer.mjs --customer probe-kw14 --new --position "Text|Preis" --platform-tried "<name>" …` (oder `--platform "<name>"`), dann `offer.mjs --pdf <angebot>.md` | das Angebot als Datei und als PDF. Es weigert sich, solange ein Platzhalter drinsteht |
| 5 | Abo und Installationscode | siehe "Abo und Installationscode" unten | die Stufe, die das Gerät meldet |
| 6 | Rechnung als PDF | `node .ara/tools/invoice.mjs --customer probe-kw14 --new --from-offer <angebot>.md`, `--check`, `--pdf` | Rechnung 2026-0001 mit der Datendatei darin, Stand `gestellt` |
| 7 | Zahlung eingegangen | `node .ara/tools/invoice.mjs --paid 2026-0001 --on <datum>` | Stand `bezahlt` in `business/invoices.md`, mit dem Tag |
| 8 | Mitschreiben | eine Zeile in `customers/<kunde>/history/`, Status in der Akte | der Verlauf |

## Was der Probelauf gezeigt hat

- **Schritt 2.** Der Ordnername muss klein sein: `PROBE-KW14` wird abgelehnt, `probe-kw14` geht, und
  `PROBE-KW14 GmbH` bleibt der Rechtsname.
- **Schritt 4.** Das Angebot füllt Ara aus der Vorlage, es gibt keinen Befehl, der es aus dem
  Kalkulationsblatt schreibt. Das ist Absicht, ein Mensch liest es, bevor es rausgeht. Die Anlagen 1
  und 5 brauchen den Spiegel und das Gerät (`.ara/knowledge/paperwork.de.md`), die ein Wegwerf-Haus
  nicht hat: sie blieben offen, und das Probeangebot sagt es in seinem eigenen Text.
- **Schritt 6.** Eine Rechnung aus dem Angebot war vollständig, sobald die Anschrift des Kunden
  eingetragen war. `--check` und `--validate` waren grün, das PDF trägt die Datendatei.
- **Schritt 7.** **Dieser Schritt fehlte.** Der Nummernkreis kannte `entwurf`, `gestellt` und
  `storniert`, und nichts für Geld. `--paid` ist neu: es geht nur an einer Nummer, die als `gestellt`
  steht, nimmt den Tag des Eingangs und setzt den Stand `bezahlt`. **Das Kit sieht in kein
  Bankkonto.** Du vermerkst, was du auf deinem Kontoauszug gesehen hast.

## Welche Plattform als erprobt gilt

Das Angebot entsteht nicht ohne Entscheidung zur Plattform: `--platform <name>` (nicht auf echter
Hardware erprobt, der Vorbehaltsabsatz steht im Angebot) oder `--platform-tried <name>` (der Absatz
entfällt). Das zweite geht nur für Plattformen, die die eine Liste des Kits als auf echter Hardware
erprobt führt, `.ara/tools/lib/tried-platforms.mjs`, heute der NVIDIA Jetson AGX Orin 64GB. Dieselbe
Liste ist die Quelle für die Leistungsbeschreibung, Abschnitt 2, Zeile `live`. Eine Plattform, die
nicht darauf steht, etwa der DGX Spark, geht nur mit `--platform`. Ein vergessener Schalter streicht
den Vorbehalt nie: das Werkzeug bricht mit einem Satz ab, der beide Wege nennt.

## Abo und Installationscode

Je Kunde ein Arasul-Abo, je Gerät ein Installationscode (`ara_` und 32 Zeichen). Der Weg ist derselbe
wie für jeden anderen: `node .ara/tools/device.mjs --licence --customer <kunde>` legt die Frage nach
der Stufe hin, empfohlen nach `users` in der Kundenakte, `--stage` nennt den Link zur Kasse,
`--store` nimmt den eingefügten Code vom Eingangszettel, und `--install arasul` lädt Arasul damit auf
das Gerät und schaltet es frei. Läuft Arasul dort schon, tauscht `node .ara/tools/device.mjs --name
<gerät> --license` den Code gegen die Lizenz. Siehe `.ara/knowledge/device.de.md`, "Der
Installationscode" und "Die Lizenz". Einspielen ist ein Eingriff der Stufe 2 an einem echten Gerät und
wurde im Probelauf **nicht** gemacht.

Das Abo läuft weiter, solange es bezahlt wird. In die Kundenakte gehört darum das Ende des bezahlten
Zeitraums, in das Angebot der Preis je Jahr und was am Ende geschieht.

Was der Probelauf offline belegt hat, im Selbsttest: Portal und Gerät sind Attrappen, die Schlüssel
entstehen für den Lauf. Das Portal gibt für einen Fingerabdruck eine Lizenz heraus, das Attrappen-Gerät
prüft ihre Signatur selbst und meldet daraus die Stufe, und `unlock` des Kits sagt "professional",
ohne Code oder Lizenz zu zeigen. Eine nachträglich geänderte Lizenz (Stufe `enterprise` statt
`professional`) besteht die Prüfung nicht.

**Was das Kit nicht kann:** eine echte Lizenz machen. Den privaten Schlüssel hat nur der Hersteller,
er liegt in dessen Schlüsselbund. Den Code gibt es nach der Zahlung, auf der Seite und per Mail.

## Offen

- **Anlage 1 und 5** brauchen ein Gerät und den Spiegel. Das Angebot nennt sie als „folgt vor
  Vertragsschluss“.

Im zweiten Lauf (03.12.2026) waren die vier Handgriffe des ersten weg: das Angebot kommt aus
`offer.mjs`, die Einheit druckt als „Stück“, `customer.mjs` nimmt `PROBE-KW14` so, wie es kommt, und
`--paid` schreibt die Verlaufszeile selbst.
