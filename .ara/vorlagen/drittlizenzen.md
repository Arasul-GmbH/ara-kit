> **Vorlage: Anlage "Drittlizenzen".** Fassung 4 vom 01.01.2027.
>
> Sie trägt Block W5: Ziffer 8 in `endkundenbedingungen.md`, Ziffer 12 im Abo-Vertrag
> von Arasul mit einem Direktkunden, Ziffer 13 im Partnervertrag. Alle drei verweisen
> auf diese Anlage, ohne sie geht der Verweis ins Leere.
>
> **Was hier offen ist, steht im Dokument und wird nicht verschwiegen.** Eine unwahre
> Angabe in einer Vertragsanlage wiegt schwerer als eine offene Stelle (§ 444 BGB).
> Drei Punkte sind am 01.01.2027 nicht geklärt: die Liste der Bibliotheken ist keine
> vollständige Stückliste, PyMuPDF steht unter der AGPL-3.0, und die Bedingungen für
> den Inhalt des Abbilds `dustynv/l4t-pytorch` sind nicht bekannt. Klären kann sie
> nur Arasul. Frag dort nach dem Stand, bevor du die Anlage einem Kunden gibst, der
> das Gerät samt Software von dir bekommt: dann gibst auch du diesen Code weiter.
>
> **Fassungen sind Produktwerte.** Die Tabellen gelten für den Stand, der darüber
> steht. Vor dem Versand werden sie gegen den gelieferten Stand gelesen, und die
> Modelle trägst du vom Gerät ein.

---

# Anlage: Komponenten Dritter

Zu Vertrag: {Angebotsnummer oder Vertragsdatum} · Kunde: {Firma}\
Stand der Liste: 01.01.2027, gelesen gegen Arasul 0.16.0

## 1 Was diese Liste umfasst

Arasul enthält Software Dritter. Für sie gelten die Bedingungen ihrer jeweiligen
Rechteinhaber, sie gehen für diese Teile den Bedingungen von Arasul vor.

Die Liste nennt die fertigen Programme (Abschnitt 2), die Grundlagen der selbst
gebauten Dienste (Abschnitt 3) und die unmittelbar eingebundenen Bibliotheken
(Abschnitt 4). **Sie ist keine vollständige Stückliste.** Nicht einzeln aufgeführt
sind Bibliotheken, die ihrerseits von einer Bibliothek mitgebracht werden, und die
Pakete der Betriebssysteme in den Abbildern. Darunter sind auch Pakete unter der
GPL und der LGPL.

## 2 Fertige Programme

| Komponente | Fassung | Läuft | Lizenz |
| --- | --- | --- | --- |
| PostgreSQL (`postgres`) | 16-alpine | immer | PostgreSQL License |
| Traefik (`traefik`) | v2.11 | immer | MIT |
| Docker Socket Proxy (`tecnativa/docker-socket-proxy`) | 0.3.0 | immer | Apache-2.0 |
| restic | aus Alpine 3.19 | immer, für die Sicherung | BSD-2-Clause |
| Ollama (`ollama/ollama`) | 0.32.12 | nur mit lokaler KI | MIT |
| OpenCloud (`opencloudeu/opencloud-rolling`) | 8.0.1 | nur mit Firmenordner | Apache-2.0 |
| ttyd | 1.7.7 | nur mit Terminal im Browser | MIT |
| cloudflared (`cloudflare/cloudflared`) | 2025.2.1 | nur mit einem Tunnel über Cloudflare | Apache-2.0 |

## 3 Grundlagen der selbst gebauten Dienste

| Grundlage | Fassung | Verwendet für | Lizenz |
| --- | --- | --- | --- |
| Node.js (`node`) | 22-alpine | Verwaltung, Ausgang ins Internet je App | MIT, Pakete der Distribution gesondert |
| Python (`python`) | 3.11.12-slim | Auslesen von Dokumenten, Messwerte, Selbstheilung | PSF License, Pakete der Distribution gesondert |
| nginx (`nginx`) | 1.27-alpine | Oberfläche | BSD-2-Clause, Pakete der Distribution gesondert |
| Alpine Linux (`alpine`) | 3.19 | Sicherung | Distribution mit gemischten Lizenzen, auch GPL |
| Debian (`debian`) | bookworm-slim | Terminal im Browser | Distribution mit gemischten Lizenzen, auch GPL |
| Ubuntu (`ubuntu`) | 22.04 | lokale Sprachmodelle | Distribution mit gemischten Lizenzen, auch GPL |
| L4T PyTorch (`dustynv/l4t-pytorch`) | r36.4.0 | Einbettungen, nur auf NVIDIA Jetson mit lokaler KI | Bauskripte MIT; die Bedingungen für den Inhalt, darunter Software von NVIDIA, sind nicht geklärt |

## 4 Unmittelbar eingebundene Bibliotheken

**Mit Pflichten bei der Weitergabe (Copyleft):**

| Bibliothek | Fassung | Verwendet für | Lizenz |
| --- | --- | --- | --- |
| PyMuPDF, mit MuPDF | 1.28.2 | Text aus PDF-Dateien lesen, auf jedem Gerät | AGPL-3.0 oder kommerzielle Lizenz von Artifex |
| Poppler (`poppler-utils`) | aus Debian | Seiten einer PDF-Datei als Bild, auf jedem Gerät | GPL |
| psycopg2 | 2.9.12 | Zugriff auf die Datenbank | LGPL mit Ausnahmen |

**Ohne solche Pflichten, mit Hinweis auf Urheber und Lizenztext:**

| Bereich | Bibliotheken | Lizenzen |
| --- | --- | --- |
| Auslesen von Dokumenten | pdfplumber, python-docx, pdf2image, PyYAML, Flask, Flask-CORS, Pillow, pytesseract, Tesseract | MIT, BSD-3-Clause, HPND, Apache-2.0 |
| Lokale KI und Einbettungen | sentence-transformers, transformers, flashrank, einops, numpy, protobuf, gunicorn | Apache-2.0, MIT, BSD-3-Clause |
| Messwerte und Selbstheilung | aiohttp, psutil, pynvml, python-dotenv, docker, requests | Apache-2.0, MIT, BSD-3-Clause |
| Verwaltung | Express und Erweiterungen, pg, axios, zod, winston, jsonwebtoken, bcrypt, multer, helmet, dockerode, docx, pdfkit, js-yaml, tar, dotenv | MIT, Apache-2.0, BSD-2-Clause, `BlueOak-1.0.0` |
| Oberfläche | React, React Router, Radix UI, TanStack Query, Tailwind CSS, Recharts, PDF.js, lucide, zustand | MIT, Apache-2.0, ISC |

Quelltext und Lizenztext jeder Komponente stehen in ihrem öffentlichen Verzeichnis.
Anfragen dazu beantwortet Arasul.

## 5 Sprachmodelle

Sprachmodelle sind nicht Teil der Software. Sie werden bei der Installation oder
später durch einen Administrator aus einem öffentlichen Verzeichnis geladen. Für
jedes Modell gelten die Bedingungen seines Herausgebers, manche schränken die
gewerbliche Nutzung oder die Weitergabe ein.

| Modell bei der Übergabe | Lizenz, wie das Modell sie nennt |
| --- | --- |
| {Kennung, vom Gerät gelesen, oder "keines"} | {Lizenz} |

## 6 Nicht Bestandteil der Lieferung

Apps, Abläufe und weitere Software, die auf dem Gerät installiert oder daran
angebunden werden, sind nicht Bestandteil der Lieferung, auch wenn die Plattform
ihre Installation vorsieht oder erleichtert. Wer sie installiert, lizenziert und
betreibt sie selbst.

| Erweiterung | Lizenzgeber | Bedingungen |
| --- | --- | --- |
| {keine, oder je Erweiterung eine Zeile} | {Lizenzgeber} | {Bedingungen} |

---

<!--
WIE DIESE LISTE ENTSTANDEN IST, am 01.01.2027, gegen den Hauptzweig des Produkts:
- Abschnitt 2: die image-Zeilen der Compose-Dateien und die Programme, die ein
  Dockerfile dazuholt
- Abschnitt 3: die FROM-Zeilen der Dockerfiles
- Abschnitt 4: requirements.txt je Dienst und package.json von Verwaltung und
  Oberfläche, Lizenzen nach der Angabe auf PyPI und npm. Keine Stückliste

VOR DEM VERSENDEN ABARBEITEN:
- [ ] Fassungen gegen den gelieferten Stand gelesen, nicht nur gegen diese Vorlage
- [ ] Bei Arasul nach dem Stand der offenen Punkte gefragt: PyMuPDF unter AGPL-3.0,
      Inhalt von dustynv/l4t-pytorch, vollständige Stückliste
- [ ] Abschnitt 5: die Modelle vom Gerät. Die Lizenz nennt die Verwaltung beim Modell
- [ ] Abschnitt 6: dieselben Erweiterungen wie in Abschnitt 6 der Leistungsbeschreibung
- [ ] Kein {Platzhalter} mehr im Text
-->
