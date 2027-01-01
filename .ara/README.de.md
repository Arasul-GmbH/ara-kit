# Ara-Kit

**Ersetze die Excel-Liste, über die sich alle ärgern. Beschreib den Ablauf, bau die App mit Claude,
betreib sie auf einem Server, der der Firma gehört.**

[Schnellstart](#schnellstart) · [So geht es](#so-geht-es) · [Doku](knowledge/kit-in-detail.de.md) · [English](../README.md) · [Impressum](#impressum)

![Eine Angebots-App auf Arasul: Angebot öffnen, prüfen, freigeben](images/quotes-de.gif)

*Eine Angebots-App auf Arasul. Firma und Daten sind erfunden.*

Das Ara-Kit ist ein kostenloser, offener Werkzeugkasten für **Claude Code** und **Codex**. Es fragt,
wie die Arbeit heute läuft, macht aus den Antworten einen Plan, baut mit dir die App und bringt sie auf
einen Server. Programmieren musst du nicht können.

## Schnellstart

Öffne Claude Code oder Codex und füge ein:

```text
Lade das Ara-Kit von https://github.com/Arasul-GmbH/ara-kit und richte es mit mir ein.
```

**Am Handy oder im Browser** läuft das Kit in einer Cloud-Sitzung auf [claude.ai/code](https://claude.ai/code),
mit demselben Satz: dort lernst du es kennen, planst und baust. Einen Server erreicht es von dort nicht,
installiert wird später an deinem eigenen Rechner. Nimm Profil und Pläne mit, bevor die Sitzung endet, Ara
zeigt dir wie.

Lieber von Hand? Du brauchst Node.js ab Version 20, `git` und `ssh`.

```bash
git clone https://github.com/Arasul-GmbH/ara-kit.git
cd ara-kit
claude   # oder: codex
```

Bestätige, dass du dem Ordner vertraust, und gib `/init` ein (in Codex `$init`). Ara fragt, wer du bist
und wie du arbeitest, und richtet alles ein. Planen und bauen kannst du ohne Server.

## Was baust du zuerst?

Nimm einen Ablauf, der jede Woche nervt:

- **Angebote:** von der Preisliste zum fertigen Dokument, mit Freigabe ab einer Grenze.
- **Urlaub:** beantragen, genehmigen, im Kalender sehen.
- **Belege:** hochladen, prüfen, an die Buchhaltung geben.
- **Prüfungen:** vor Ort erfassen, mit Fotos, und niemand tippt es noch einmal ab.

Das sind Ideen, keine fertigen Apps. Ara baut deine so, wie die Firma wirklich arbeitet.

## So geht es

| Schritt | Du | Ara |
|---|---|---|
| **1. Fragen** `/process` | Erzählst, wie der letzte echte Fall lief | Schreibt ein Prozessblatt, eine Seite |
| **2. Bauen** `/app` | Liest den Plan und sagst Ja | Baut Oberfläche, Backend und den ersten Ablauf, mit Tests |
| **3. Ausprobieren** | Testest mit ein paar Leuten | Mit Arasul: bringt sie in die Testfassung, nie direkt live. Ohne: bringt sie zum Vorführen auf einen einfachen Server |
| **4. Verbessern** `/feedback` | Entscheidest, was gemacht wird | Sammelt, was Mitarbeiter melden, und schlägt eine Reihenfolge vor |

Mit Arasul schaltest du selbst live, und eine App sieht nur, für wen sie freigegeben ist.

## Für wen es ist

- **Bei Kunden:** Du bist selbstständig und baust für Firmen in deiner Nähe.
- **In deiner Firma:** Du bist angestellt und kennst den Ablauf, der alle nervt.
- **Im eigenen Betrieb:** Du baust die Software, die dir bisher fehlt.

## Wo läuft es?

Auf einem Linux-Server, der da ist, gekauft oder gemietet wird. `/device` fragt danach, prüft ihn und
richtet ihn ein. Die KI läuft am Gerät, wenn dessen Grafik sie trägt, sonst über einen Anbieter eurer Wahl.
Hat so ein Gerät noch niemand erprobt, sagt Ara das und führt dich durch die Anpassung. Einen gemieteten Server
nimmt sie zuerst in ein privates Netz, das nur deine Firma erreicht, und auf Wunsch weiter bis zu einer
eigenen Adresse wie `https://arasul.eure-firma.de`. Sie führt dich auch zu einer Sicherung außerhalb davon.

| | Blanker Server | Mit Arasul |
|---|---|---|
| Gut für | eine Vorführung | die tägliche Arbeit |
| Daten nach dem nächsten Einspielen | weg | bleiben |
| Anmeldung und Rechte je App | nein | dabei |
| Freigaben und nachvollziehbare Abläufe | nein | dabei |
| Test und Live nebeneinander | nein | dabei |
| Sicherung und Updates | nein | dabei |
| Kosten | dein Server | [Abo je Firma](https://www.arasul.de/preis) |

**Das Kit ist kostenlos. Planen, bauen und vorführen geht ohne Arasul.** Für echte Daten und den Alltag
kommt Arasul auf den Server: ein eigenes Produkt mit eigener Lizenz, bezahlt je Firma.

## Gut zu wissen

- **Wo die Daten liegen:** Mit Arasul bleiben App und Daten auf dem Server der Firma, dem eigenen
  oder einem gemieteten. Läuft die KI über einen Anbieter, geht dorthin, was der KI-Schritt braucht. Beim Bauen liest Claude oder
  Codex, was du ihm zeigst, nimm also Beispieldaten.
- **Was das Kit darf:** Es fragt, bevor es ein Kundengerät verändert, und ein Riegel sperrt die Befehle,
  die keinen Rückweg haben. Auf Arasul legt `/device` einen Schlüssel für das Kit an: `--keys` listet
  die Schlüssel, `--revoke-key` nimmt deinen zurück.
- **Was das Kit meldet:** nichts, außer du startest die drei Gratismonate von Arasul und sagst Ja zu der
  Liste, die es dir zeigt. Dann sendet es Arasul jeden Schritt als technische Daten, nie Namen, Pfade oder
  Inhalte. `node .ara/tools/telemetry.mjs --sent` zeigt alles, `--off` schaltet es ab.
- **Deine Dateien bleiben deine:** `business/`, `customers/`, `devices/` und `apps/` gehören nicht zum
  Repository, und ein Update fasst sie nie an.
- **Vertragspapier:** Die Vorlagen sind deutsch und für Deutschland, Österreich und die Schweiz gedacht.

## Du kommst nicht weiter?

Frag zuerst Ara in der Sitzung, sie kennt das Kit. Das Kit selbst prüfst du mit
`node .ara/tools/selftest.mjs`. Fehler gefunden, oder fehlt etwas?
[Schreib ein Issue](https://github.com/Arasul-GmbH/ara-kit/issues).

Jeder Befehl, die Unterschiede unter Codex und die Einzelheiten zur Sicherheit:
[Das Kit im Einzelnen](knowledge/kit-in-detail.de.md).

## Impressum

Angaben nach § 5 DDG:

Kolja Schöpe, Dresden, Deutschland.

Die vollständigen Angaben stehen unter <https://arasul.de/impressum>.

Dieser Abschnitt ist das Impressum dieses Repositorys. Auf ihn zeigt das GitHub-Profil.

## Lizenz

Das Kit ist offen unter Apache License 2.0, siehe [LICENSE](../LICENSE).
