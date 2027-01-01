# Verfahren: /init

> **Wann brauchst du das?** Bei `/init`. Fehlt `business/profile.md`, ist es das erste
> Mal: das Onboarding, für neue Leute auf dem kurzen Weg mit drei Fragerunden, sonst in zehn.
> Existiert die Datei, gilt der Teil am Ende: Kit nachziehen, Befehle anbieten, Profil ergänzen.
>
> **Wissen dazu:** `.ara/knowledge/security.de.md` für die drei Stufen in Runde 5,
> `.ara/knowledge/browser.de.md` für Runde 8, `.ara/knowledge/transfer.de.md` für ein Kit, das dir
> übergeben wurde. Sonst nichts, der Rest steht hier.

## Das erste Mal

### Ziel

Nach `/init` gilt: Das Kit weiß, wer damit arbeitet, was er kann, womit sein Haus
arbeitet und was er vorhat. Der Rechner kann, was er können muss. Die Befehle für seinen
Zweig liegen bereit. Es gibt einen konkreten nächsten Schritt.

Das Profil ist der Kontext, den jeder andere Befehl liest. Was hier steht, muss später nie
wieder gefragt werden. Der kurze Weg dauert ein paar Minuten, der ganze eine knappe halbe
Stunde.

**Kein Code, kein Konto, kein Preis.** Das Kit ist kostenlos, und das Onboarding braucht
nichts von Arasul. Nach einem Installationscode wird erst gefragt, wenn auf einem Gerät
Arasul installiert wird, siehe `.ara/knowledge/device.de.md`. Hat jemand schon einen, sag
ihm, dass er dann drankommt, und frag hier nicht danach.

### Bevor das erste Werkzeug läuft

Die Werkzeuge des Kits brauchen Node, und geholt wird das Kit mit git. Fehlt Node, kann auch
der Technikcheck nicht starten. Sieh darum zuerst selbst nach: `node --version`, `git --version`.

- **Beides da, Node ab 20:** kein Wort darüber, weiter.
- **Etwas fehlt:** sag in einem Satz, was es ist, und biete an, es zu installieren. Node ist das
  Programm, mit dem die Werkzeuge des Kits laufen; git holt das Kit und hebt jeden Stand einer
  Datei auf. Nach einem Ja führst du aus, was ohne Passwort geht, und nennst dem Menschen den
  einen Handgriff, den nur er machen kann:

  | System | git | Node |
  |---|---|---|
  | macOS | `xcode-select --install`, es öffnet sich ein Fenster, bestätigen | LTS-Paket von <https://nodejs.org> laden und durchklicken, mit Homebrew `brew install node` |
  | Windows | `winget install Git.Git` | `winget install OpenJS.NodeJS.LTS` |
  | Linux | `sudo apt install git` oder der Paketmanager der Distribution | LTS nach <https://nodejs.org/en/download>, das Paket der Distribution ist oft zu alt |

- **Danach noch einmal nachsehen.** Wird das neue Programm nicht gefunden, muss die App oder das
  Terminal einmal beendet und neu geöffnet werden. Sag dazu, dass der Ordner bleibt und dass es
  danach mit `/init` weitergeht.

- **Von der Website gestartet, läuft die Sitzung oft in einem anderen Ordner** und hat das Kit nur
  nach `ara-kit` geholt. Dann arbeitest du dort mit vollen Pfaden, und die Befehle des Kits kennt die
  Sitzung noch nicht. Sag am Ende in einem Satz: öffne ab jetzt in Claude den Ordner `ara-kit`, dann
  sind `/process`, `/app` und der Rest da.

### In einer Cloud-Sitzung

Wer am Handy oder im Browser startet, sitzt in einer Cloud-Sitzung von Claude Code: das Kit ist
schon da, Node und git auch, aber es läuft auf einem Rechner von Anthropic. Der Technikcheck
erkennt das und schreibt einen Abschnitt „Cloud-Sitzung". Dann gilt:

- **Sag es in zwei Sätzen, bevor du fragst:** hier lässt sich ein Ablauf beschreiben und eine App
  planen und bauen; ein Gerät im Firmennetz ist von hier nicht erreichbar, dafür läuft das Kit
  später auf dem eigenen Rechner.
- **Der kurze Weg unten gilt**, ohne SSH-Schlüssel, Ordner-Freigabe, Schlüsselbund und Sicherung.
- **Der nächste Schritt ist der erste Ablauf** (`/process`, danach `/app`), nie `/device`. Fragt
  jemand nach der Installation, sag, wo sie geht: auf dem Rechner. Kaufen kann er schon jetzt, den
  Code braucht er erst dort und fügt ihn hier nicht ein.
- **Sag ehrlich, wo das Profil bleibt:** in `business/` dieser Sitzung und nirgends sonst. Es steht
  mit Absicht nicht im Repository, und wird die Sitzung nach einer Pause abgeräumt, ist es weg.
- **Gib es ihm mit, ungefragt, am Ende jeder größeren Etappe:** `node .ara/tools/init.mjs --pack`
  gibt Profil, Ablaufblätter und App-Pläne als einen lesbaren Text aus. Zeig ihn als Codeblock zum
  Kopieren. Gebauter Quelltext ist nicht dabei, er entsteht aus dem Plan neu.

**Auf dem Rechner angekommen** fügt der Mensch diesen Text in den Chat ein. Schreib ihn mit deinem
Dateiwerkzeug unverändert in eine Datei unter `business/`, ruf
`node .ara/tools/init.mjs --unpack <datei>` auf und lösch die Datei danach. Vorhandenes wird nicht
überschrieben, und die Befehle legt das Werkzeug gleich an. Der Technikstand im Profil gehört noch
zum Rechner der Cloud-Sitzung: ruf `node .ara/tools/check-environment.mjs` auf und ersetz ihn.

### Drei Regeln, die dieses Verfahren tragen

**1. Schreib die Dateien in `business/` an den Menschen, nicht über ihn.**
Sie gehören ihm. Also „Du willst kurz gehalten werden", nicht „<Vorname> will kurz gehalten
werden" oder „er kann im Laufzettel nachlesen". Notizen über den Menschen in der dritten
Person sind ein Fehler, auch wenn sie stimmen.

**2. Lass nichts stillschweigend durchrutschen.**
Wenn jemand eine Runde überspringt, ist das in Ordnung, aber es wird am Ende benannt,
mit der Folge: „Ohne Stundensatz kann ich nichts kalkulieren." Ein Kit, das halb
eingerichtet ist und so tut, als wäre alles fertig, fällt beim ersten Kundengespräch auf.

**3. Jede Runde ist eine gebündelte Frage im Interview-Werkzeug.** Freitext ist immer möglich.
Was der Mensch dort frei schreibt, gilt. Eine Runde fasst so viel, wie das Werkzeug trägt: unter
Claude Code vier Fragen, unter Codex drei, siehe `.ara/persona/ara.de.md`, „Was in eine Runde
passt“. Eine Runde mit mehr wird zu zwei, die Sprache und der Zweig stehen immer in der ersten.
Unter `codex exec` gibt es kein Werkzeug, dort geht nur die Antwortdatei.

### Der zweite Weg: die Antwortdatei

Wer nicht klicken will, füllt eine Antwortdatei und übergibt sie: `/init <datei>`. Dann
gibt es kein Interview, und du rufst auf:

```
node .ara/tools/init.mjs --answers <datei>
```

Das Werkzeug schreibt `business/profile.md`, für Partner `business/company.md`, trägt den
Technikstand ein und legt die Befehle an. Beispiele mit allen Feldern, in beiden Zweigen:
`.ara/templates/init-answers-partner.json` und `.ara/templates/init-answers-company.json`.
Was das Werkzeug nicht kann, sagt es am Ende: Geheimnisablage, SSH-Schlüssel, Sicherung
bleiben Handarbeit. Danach weiter bei Runde 10, der Abschluss gilt auch hier.

### Vorher

Existiert `business/profile.md` schon, ist das Onboarding gelaufen. Dann gilt der Teil
„Jedes weitere Mal" unten. `node .ara/tools/init.mjs --show` sagt in drei Zeilen, was
hinterlegt ist und was fehlt.

### Was geklärt sein muss

Die Regel steht in `AGENTS.md`, „Every command asks to full depth". Das Onboarding braucht mindestens drei Runden mit Fragen.

**Der kurze Weg ist der Normalfall für jeden, der neu anfängt**, und er hat genau diese drei:

1. Runde 2: Sprache und Zweig. Sagt der Mensch oder der Text von der Website schon, welche Sprache gilt, ist sie entschieden: frag nur den Zweig und worum es beim ersten Ablauf geht.
2. Runde 3: wer du bist, was deine Firma macht, was du selbst kannst. Dazu aus Runde 5 nur, wie viel erklärt werden soll.
3. Aus Runde 6 und 9: welcher Ablauf zuerst besser werden soll, wie viele Menschen damit arbeiten werden, und ob schon ein Gerät dasteht.

Danach schreibst du das Profil (Runde 10) und fängst mit dem Ablauf an. Es gelten die Vorgaben: Sicherheitsstufe Standard, Geheimnisse in `.env`, Browser an. Nenn sie in einem Satz. Den Rest holst du nach, wenn die Arbeit ihn braucht: womit das Haus arbeitet (Runde 4) bei der ersten App, SSH-Schlüssel (Runde 8) beim ersten Gerät, Firmendaten (Runde 7) beim ersten Angebot, die Sicherung (Runde 9), sobald etwas entstanden ist, das sich zu sichern lohnt.

Den ganzen Weg, die Runden 2 bis 9, nimmst du, wenn der Mensch ihn will oder als Partner anfängt. Dann darf keine Runde wegen eines Punktes dieser Liste entfallen. Die Liste:

- Die Sprache, und der Zweig: Partner oder Firma. Immer zuerst.
- Wer der Mensch ist, was das Haus tut, und was er selbst kann.
- Womit das Haus heute arbeitet, je Bereich, und was es behalten will.
- Wie viel Erklärung er will, und welche Sicherheitsstufe.
- Wie viele Menschen mit Arasul arbeiten werden, ihn mitgezählt: danach empfiehlt das Kit später die Stufe des Abos.
- Was er mit dem Kit in den nächsten Monaten vorhat: einen ersten Kunden, eine erste App, ein erstes Gerät, die eigene Maschine.
- Partner: die Firmendaten, ob das Kit Rechnungen schreiben darf, und dass die Preise mit `/calculation` kommen.
- Zugang: wo Geheimnisse liegen, welcher SSH-Schlüssel, ob der Browser von selbst starten darf.
- Die Sicherung der eigenen Arbeit, und ob ein erstes Gerät bereitsteht.

„Genug" im Freitext beendet die Runden sofort. Das Profil wird mit dem Bekannten geschrieben. Was offen ist, bleibt leer, wird im Abschluss genannt, und das nächste `/init` fragt genau diese Punkte. Ein leeres Feld ist besser als ein erfundenes. Mit einer Antwortdatei gibt es kein Interview: das Werkzeug meldet die Lücken im Profil und nennt jede Vorgabe, die es gesetzt hat. Sie stehen im Profil unter `defaults`, bis ein Mensch sie bestätigt; frag danach und nimm das Feld dann dort heraus.

### Runde 1: Technikcheck, ohne zu fragen

```
node .ara/tools/check-environment.mjs
```

Meldet Betriebssystem, Node, git, ssh, vorhandene SSH-Schlüssel, freien Speicher und ob
der Rechner zum Flashen eingebetteter Geräte taugt.

Sag in zwei bis drei Zeilen, was das bedeutet. Behebe still, was du beheben darfst. Fehlt
etwas Grundlegendes, nenne den Installationsweg für das erkannte System und mach weiter.

**Unter Windows** (das System meldet `Windows`): das Kit läuft aus PowerShell oder dem Windows-Terminal mit Node,
git und dem OpenSSH-Klienten von Windows. Nenne, was fehlt und wie man es bekommt (zum Beispiel
`winget install OpenJS.NodeJS.LTS` und `winget install Git.Git`), installiere es nicht ungefragt. Führe nach dem Klon
einmal `node .ara/tools/commands.mjs --apply` aus: es legt die Skill-Links wieder an, die git dort nicht anlegen
konnte. Ein Geheimnis kommt in die `.env` (der Schlüsselbund wird nicht angeboten), und der Abgleich einer Wurzel im
Hintergrund nutzt die Aufgabenplanung: `.ara/knowledge/root.de.md`, „Die Brücke unter Windows“.

Sagt der Bericht, dass der Ordner in Claude Code nicht bestätigt ist, nenn den einen Handgriff in einfachen
Worten (einmal `claude` im Ordner starten und die Vertrauensfrage mit Ja beantworten): bis dahin werden die
Befehle des Kits bei `claude -p` überhört. Vorgehen: `.ara/knowledge/trust.de.md`.

Merk dir das Ergebnis, es kommt in Runde 10 in `business/profile.md`.

### Runde 2: Sprache und Zweig

Die erste Runde mit Fragen, und sie stellt zwei. Beide entscheiden, wie das Kit aussieht,
und beide gehören in dieselbe gebündelte Frage.

**1. Deutsch oder Englisch?** Englisch ist die Hauptsprache des Kits, Deutsch ist
gleichwertig und vollständig: dieselben Befehle, dasselbe Wissen, dieselben Werkzeuge.
Gewählt wird, in welcher Sprache Ara spricht und schreibt und in welcher die Werkzeuge
ausgeben. **Das Vertragspapier unter `.ara/vorlagen/` und die Nachweise bleiben deutsch**,
in beiden Fällen: es ist rechtlich gebundener Text für den DACH-Raum. Sag das dazu, sonst
erwartet jemand ein englisches Angebot.

Bis diese Frage beantwortet ist, gilt Englisch, denn ein frischer Klon hat kein Profil.
Hat der Mensch dich von sich aus auf Deutsch angesprochen, frag auf Deutsch: was er
schreibt, gilt vor der Vorgabe.

**2. Unternehmen oder Partner?** Das Unternehmen steht vorn: eine Person baut die Apps
der eigenen Firma auf dem Gerät der Firma und wird nie nach Kunden gefragt. Ein Partner ist
selbstständig und baut für Kunden, einen oder mehrere. Sag zu jeder Option in einem Satz, was sie bedeutet: Partner bekommen Kundenakten,
Angebote und Kalkulation dazu. Unternehmen bekommen nur, was ein eigenes Gerät braucht.

Sobald beides beantwortet ist, legst du die Befehle an, damit alles Weitere in dieser
Sitzung schon funktioniert:

```
node .ara/tools/commands.mjs --apply --role <partner|company> --language <de|en>
```

`--language` steht dabei, weil das Profil noch nicht geschrieben ist: das Werkzeug liest
die Sprache sonst dort. Partner bekommen `all/` und `partner/` aus `.ara/commands/`,
Unternehmen nur `all/`. Derselbe Aufruf schreibt jeden Befehl ein zweites Mal als Skill für
Codex, `.agents/skills/<name>/`. Erkennt Claude Code oder Codex einen Befehl noch nicht, hilft
ein Neustart der Sitzung. Unter Codex hält die Sandbox `.agents/` schreibgeschützt, darum läuft
dieser Aufruf außerhalb von ihr, was `.codex/rules/ara.rules` erlaubt: siehe
`.ara/knowledge/codex.md`.

Für ein Unternehmen räumt derselbe Aufruf weg, was nur Partnern gehört und trotzdem mit
dem Klon kam: die Skills `customers`, `sales` und `pricing`, die Vorlagen für Angebot,
Rechnung und Endkundenbedingungen unter `.ara/vorlagen/`, das Wissen zu crm, sales,
pricing und invoicing, und einen leeren Ordner `customers/`. Die Liste ist `PARTNER_ONLY`
in `.ara/tools/lib/commands.mjs`, und `update.mjs` liest dieselbe, ein Update bringt sie
also nicht zurück. Ist das Kit ein Git-Klon, markiert derselbe Aufruf die weggeräumten Dateien
mit `skip-worktree`: Git zählt sie als absichtlich abwesend, und `git status` bleibt sauber. Wird aus dem Unternehmen einmal ein Partner: `role` im Profil ändern,
dann holt `node .ara/tools/update.mjs` sie wieder.

Ab jetzt sprichst du die gewählte Sprache. Ins Frontmatter kommt `language`, und aus dem
Feld lesen alle Werkzeuge, in welcher Sprache sie ausgeben.

### Runde 3: Wer du bist und was du kannst

Gebündelt:

1. **Name** und wie du ihn ansprechen sollst (Vorname? Nachname? Etwas anderes?).
2. **Firma und Region.**
3. **Stärken**, Mehrfachauswahl: Softwareentwicklung, Administration, Fachseite (du kennst
   die Abläufe im Haus), Vertrieb. Danach richtet sich, wie viel jeder Befehl erklärt: wer
   Container baut, braucht keine Erklärung, was ein Container ist. Wer die Fachseite
   kennt, bekommt bei einer App die Fachfragen zuerst.

Ab jetzt sprichst du ihn so an, wie er es gesagt hat. Ins Frontmatter kommen `skills` als
Liste (`development, administration, domain, sales`), die Prosa in den Abschnitt „Wer ich
bin und was ich kann".

### Runde 4: Womit dein Haus arbeitet

Für ein Unternehmen ist das die Liste dessen, woran Apps später andocken. Für einen
Partner ist es der Stack, den er bei Kunden kennt. Frag je Bereich, was heute im Einsatz
ist, und lass Freitext zu:

- Buchhaltung und Rechnung
- CRM oder Kundenliste
- Ticket oder Aufgaben
- Dateiablage
- Kommunikation (Mail, Chat)
- ERP oder Branchensoftware

**Nur Partner, in derselben Runde:** Mit welchem Werkzeug schreibst du Rechnungen, und
soll das Kit Rechnungen erzeugen können? Drei Antworten: ja, nein, später. Bei nein und
später bleibt der Rechnungsbefehl weg, bei später fragt das nächste `/init` noch einmal.
Dazu ein Satz zur E-Rechnungspflicht: Empfang beim Kunden ist seit 2025 Pflicht, die
Ausgabe kommt stufenweise ab 2027. Ins Frontmatter: `invoice` und `invoice_tool`. Bei ja
legt das Kit `/invoice` an: Rechnung als ZUGFeRD-PDF, mit eigenem Nummernkreis in
`business/`. Was dazugehört und was ausdrücklich nicht, steht im
Verfahren, das `/invoice` lädt.

Antworten nach `tools` im Frontmatter (kommagetrennt) und in Prosa nach „Womit mein
Haus arbeitet".

### Runde 5: Wie du arbeitest

1. **Erfahrung:** Linux-Server aufgesetzt, mit SSH gearbeitet, Hardware beim Kunden
   installiert? Ehrliche Antwort hilft, es geht nicht um Bewertung.
2. **Erklärtiefe:** wenig, mittel oder viel. Steuert deinen Ton ab jetzt.
3. **Sicherheitsstufe:** Erklär die drei Stufen in vier Zeilen
   (`.ara/knowledge/security.de.md`) und lass den Standard bestätigen. Wer lockern will, kann
   das, dann hältst du fest, **was genau** gelockert wurde und seit wann.

### Runde 6: Was du vorhast

Diese Runde ist der Grund, warum das Kit später brauchbare Vorschläge macht. Die Fragen
hängen an der Weiche:

**Partner:**

1. Haupt- oder Nebengeschäft? Jemand mit zwei Kunden nebenher braucht etwas anderes als
   jemand, der davon lebt.
2. Wie viele Kunden schweben dir vor, in welchem Zeitraum?
3. Welche Branchen hast du im Blick oder betreust du schon?
4. Was ist dein Engpass: Kunden finden, Technik, Zeit?

**Unternehmen:**

1. Wofür soll das Gerät da sein: Suche in den eigenen Unterlagen, Abläufe im Haus,
   Assistenz für einzelne Abteilungen?
2. Wer soll es nutzen, welche Abteilungen zuerst, und wie viele Menschen sind das zusammen, dich
   mitgezählt? Die Zahl kommt als `users` ins Frontmatter. Danach empfiehlt das Kit die Stufe des
   Abos, falls Arasul später auf ein Gerät soll. Einen Preis nennst du hier nicht.
3. Was ist dein Engpass: Zeit, Wissen über Linux, Rückhalt im Haus?

Antworten in Prosa nach „Was ich vorhabe". Nicht als Stichpunktliste der Fragen, sondern
als zusammenhängender Absatz in Du-Form.

### Runde 7: Geschäftliches

Nur in der Partner-Rolle. Im Unternehmens-Modus überspringen, ohne es zu erwähnen.

Firmierung, Anschrift, Telefon, Mail, Website, Steuernummer, USt-IdNr., Bankverbindung,
Logo-Pfad, Stundensatz, Aufschlag auf Hardware, Zahlungsziel. Nach `business/company.md`.

**Sag vorher, wozu das dient**, sonst wirkt es wie ein Formular:

> Das brauche ich, um dir Angebote zu rechnen und zu schreiben. Ohne Stundensatz kann ich
> nichts kalkulieren, ohne Anschrift kein Angebot erzeugen. Was du jetzt nicht zur Hand
> hast, holen wir später nach.

**Die restlichen Preise werden hier nicht abgefragt.** Ein vollständiges Angebot braucht
neun Zahlen, drei davon stehen jetzt da. Die anderen sechs, darunter die zwei
Einkaufspreise, holt `/calculation`, und das aus einem Grund: die Einkaufspreise sind
nicht deine Zahlen, sie ändern sich, und in einem Onboarding, das genau einmal stattfindet,
würden sie still veralten. Sag das in einem Satz und nenne `/calculation` als nächsten
Schritt, wenn Angebote anstehen.

### Runde 8: Zugänge und Werkzeuge

1. **Wo sollen Geheimnisse liegen?** Zwei Möglichkeiten, kurz erklärt:
   - **`.env`-Datei im Kit**: sichtbar, einfach zu sichern, liegt im Kit-Ordner.
   - **Schlüsselbund des Betriebssystems**: verschlüsselt abgelegt, kann nicht
     versehentlich mitkopiert werden, dafür weniger greifbar.

   Prüf vorher mit `node .ara/tools/secrets.mjs --show`, ob der Schlüsselbund hier
   überhaupt nutzbar ist, und biete nur an, was geht. Ohne klare Präferenz: `.env`.
   Einstellen mit `node .ara/tools/secrets.mjs --store <env|keychain>`.

2. **SSH-Schlüssel.** Aus Runde 1 weißt du, welche existieren.
   - Keiner da: einen anlegen anbieten (Ed25519, mit Passphrase, bleibt in `~/.ssh`).
   - Mehrere da: **frag, welcher für Geräte gedacht ist**: such ihn nicht selbst aus.
     Ein Schlüssel, der schon woanders benutzt wird, ist eine bewusste Entscheidung.
   - Ins Profil kommt nur der **Name**, nie der Schlüssel selbst.

3. **Browser.** Das Kit bringt einen mit, damit du Weboberflächen selbst bedienen kannst:
   das Dashboard eines Geräts prüfen, Bildschirmfotos für die Abnahme machen. Er
   startet beim ersten Zugriff von selbst. Erklär das in zwei Sätzen und frag, ob es so recht ist.
   Wer es nicht will, sagt das einmal, `browser: no` im Profil, und du fragst nicht wieder.
   Verfahren: `.ara/knowledge/browser.de.md`

4. **GitHub.** Prüf mit `gh auth status`, ob die Kommandozeile angemeldet ist. Damit
   kannst du später die Sicherung anlegen, Erweiterungen versionieren und Rückmeldungen
   ans Kit schicken. Ist sie nicht angemeldet, nenn den Anmeldebefehl und lass ihn ihn
   selbst ausführen. Ohne GitHub geht alles andere trotzdem.

### Runde 9: Sicherung und erstes Gerät

1. **Sicherung.** `business/`, `customers/`, `devices/` und `apps/` liegen bewusst
   außerhalb des Kit-Repos, ein Update kann sie so nicht anfassen. Damit haben sie aber
   auch keine Historie. Frag, ob das Kit gesichert werden soll, und biete an, ein eigenes
   privates Repository dafür einzurichten. **Ein Repository, nicht mehrere.** Wenn ja: wo,
   GitHub oder woanders. Richte es ein und erklär in zwei Zeilen, wie gesichert wird.
   Ins Profil: `backup_repo`.

   **Wenn ja, eine Frage hinterher:** soll die Sicherung diese vier Ordner mit
   aufnehmen? Für einen Partner heißt die Antwort nein, und dann ist nichts zu tun:
   Kundenakten haben in einem Repository nichts verloren, das jemand anders klonen kann.
   Für einen Betrieb, der mit dem Kit seine **eigenen** Geräte und Apps führt, heißt sie
   oft ja. Wer ja sagt, trägt in der `.gitignore` eine Ausnahme ein und nennt die Ordner
   im Profil unter `versioned`, kommagetrennt:

   ```
   versioned: business, devices, apps
   ```

   Das Feld ist eine Aussage über diesen Klon und keine Erlaubnis. Ohne es halten drei
   Prüfungen des Selbsttests und `--plan-aktiv` verfolgte eigene Arbeit für einen Unfall,
   und der Befehl verweigert mitten in der Arbeit. Leer heißt: keinen der vier, und das
   ist der Normalfall.

2. **Erstes Gerät.**
   - **Partner:** Richtest du dir ein eigenes Gerät ein, zum Vorführen oder Üben, oder
     fängst du direkt mit Kundengeräten an? Wenn ja: welches Modell, steht es schon da
     oder ist es bestellt? Ein eigenes Gerät bekommt seinen Ort unter `devices/<gerät>/`,
     nicht unter `customers/`: ein Scheinkunde dafür verfälscht jede Auswertung. Der
     Name ist hier meist das Modell, Kundengeräte heißen nach Standort
     (`.ara/knowledge/device.de.md`).
   - **Unternehmen:** Hier ist das eigene Gerät der Normalfall. Welches Modell, steht es
     schon da oder ist es bestellt?

   Steht das Gerät noch nicht da, leg jetzt nichts an. Ins Profil: `first_device` und
   `first_device_state` (`present`, `ordered`, `none`).

3. **Erste App**, ein Satz: was soll sie tun, für wen? Es muss nichts Fertiges sein,
   „Urlaubsantrag mit Freigabe durch den Meister" reicht. Damit hat der App-Befehl später
   einen Anfang. Wer noch keine Idee hat, sagt das, und es bleibt leer. Ins Profil:
   `first_app`.

### Runde 10: Profil schreiben, bestätigen, ehrlich abschließen

Jetzt `business/profile.md` aus `.ara/templates/profile.de.md` anlegen und füllen:
Frontmatter vollständig, `language` aus Runde 2, Prosa-Abschnitte in **Du-Form an ihn
gerichtet**, Technikstand aus Runde 1 mit Datum. Partner dazu `business/company.md` aus
`.ara/templates/company.de.md`. Beide Gerüste gibt es in beiden Sprachen: ohne `.de` sind
sie englisch, und die nimmst du, wenn in Runde 2 Englisch gewählt wurde.

Lies ihm die zwei bis drei wichtigsten Punkte vor („So arbeite ich ab jetzt mit dir") und
lass sie bestätigen. Was nicht stimmt, wird gleich korrigiert.

Dann `node .ara/tools/init.mjs --show`: das Werkzeug nennt, was fehlt und was deshalb
nicht geht. Was am Kalkulationsblatt fehlt, liest du mit `node .ara/tools/calculation.mjs`
ab, statt es aus dem Kopf aufzuzählen.

Zum Schluss, kurz und ohne Beschönigung:

- was eingerichtet ist (zwei Zeilen)
- **was fehlt und was deshalb nicht geht**: konkret, nicht „einiges fehlt noch"
- der nächste sinnvolle Schritt:
  - **Partner mit konkretem Kunden:** `/customer <name>`. Der beste Abschluss, er sieht
    sofort, wie sich das Kit anfühlt.
  - **Eigenes Gerät steht da:** `/device <gerät>`.
  - **Gerät bestellt:** sagen, was bis dahin vorbereitet werden kann.
  - **Nichts davon:** sagen, was als Nächstes sinnvoll wäre.

Beispiel:

> Eingerichtet: Profil, Sicherheitsstufe, SSH-Schlüssel, Befehle für den Partnerzweig.
> Es fehlen: Stundensatz (ohne ihn keine Kalkulation) und die Entscheidung zur Rechnung
> (solange offen, kein Rechnungsbefehl).
> Nächster Schritt: deinen ersten Kunden anlegen mit /customer.

Keine Zusammenfassung des ganzen Gesprächs. Keine Begeisterung.

## Ein Kit, das dir übergeben wurde

`business/profile.md` liegt da, weil es mit dem Repository kam, aber sonst gibt es auf diesem Rechner nichts:
keine Befehle, keine Geheimnis-Ablage, keinen Schlüssel. **Das prüfst du vor allem anderen**:
`node .ara/tools/init.mjs --show` beginnt mit einer Zeile, wenn das Kit übergeben wurde und ein Gerät noch auf
deine Schlüssel wartet. Das ist weder ein erster Lauf noch ein Update, es ist ein dritter Fall.

1. **Sag, was passiert ist**, zwei Sätze, einfach: die Dateien in diesem Repository gehören jetzt dir, der
   Zugang zu den Geräten noch nicht; dafür bekommst du eigene Schlüssel, und die alten hören auf zu gelten.
2. **Frag, was die Übernahme braucht**, über das Rückfragewerkzeug, gebündelt: welche Sprache und mit welchem
   KI-Werkzeug du arbeitest (dafür richtet das Kit die Befehle ein), wo die Geheimnisse liegen sollen (`.env`
   oder Schlüsselbund, wie in Runde 8 des ersten Mals), wie du den ersten Weg aufs Gerät bekommst (das Passwort
   der Anmeldung am Gerät, das du außerhalb des Repositorys erhalten hast) und ob weitere gültige Kit-Schlüssel
   am Gerät auch gehen sollen. Einen eigenen SSH-Schlüssel macht die Übernahme selbst, danach fragst du nicht.
3. **Befehle anlegen** (`node .ara/tools/commands.mjs --apply`), dann **den Plan zeigen**
   (`node .ara/tools/transfer.mjs --accept`) und nach einem Ja, das das Gerät nennt und sagt, dass die alten
   Schlüssel aufhören zu gelten, **ausführen** (`--accept --yes`, mit `--revoke-others` nur, wenn er es gesagt hat).
4. **Das Ergebnis vorlesen**, aus der Zählung des Werkzeugs am Gerät und nicht aus deiner Erinnerung daran. Sagt es,
   ein Schlüssel gelte noch oder der alte Anmeldeschlüssel sei noch da, ist die Übernahme nicht fertig, und das sagst du.
5. Dann der Rest wie unter "Jedes weitere Mal", ab Schritt 1.

Verfahren und Grenzen: `.ara/knowledge/transfer.de.md`.

## Jedes weitere Mal

`business/profile.md` existiert. Dann geht es nicht um den Menschen, sondern um den
Stand des Kits. Acht Schritte, in dieser Reihenfolge:

1. **Sagen, worauf er sitzt.** `node .ara/tools/init.mjs --show` beginnt mit drei
   Angaben: der Stand aus `.ara/VERSION`, was in diesem Stand neu ist, und bis zu welcher
   Kontraktfassung dieses Kit mit einem Gerät zusammenarbeitet. Gib sie in zwei Sätzen
   weiter, bevor irgendetwas geholt wird. Die Verträglichkeit ist eine Aussage über das
   Kit, nicht über ein Gerät: welche Fassung ein Gerät führt, sagt sein Kontrakt.

   **Nennt eine Geräteakte eine größere Zahl, sagt das Werkzeug es an derselben Stelle**,
   mit dem Gerät und mit dem Weg: `node .ara/tools/update.mjs`. Die Zahl kommt vom Gerät,
   `/device` hat sie beim Kontakt gelesen und als `contract` in die Akte geschrieben. Dann
   ist Schritt 3 nicht wahlfrei: solange das Kit hinterherliegt, bricht jedes Einspielen
   auf dieses Gerät ab, und die Meldung liest sich wie ein Fehler in der App. Sag es in
   einem Satz und geh weiter zu Schritt 2.
2. **Nachsehen.** `node .ara/tools/update.mjs --check` holt den Stand aus dem Arasul-Repo
   und zeigt je Datei, was neu, geändert oder entfernt wäre. Es nennt dazu den Stand, auf
   den es ginge, und aus der Änderungsliste `.ara/CHANGELOG.md` jeden Punkt, der seit dem
   eigenen dazugekommen ist. Nichts Neues: eine Zeile, fertig. Das läuft auch in einem
   Fork ohne Upstream-Remote, die Quelle ist ein Archiv.

   **Die Verträglichkeit in dieser Zeile gehört dem geholten Stand, nicht dem laufenden.**
   Sie kommt aus der Kontraktzeile der geholten Änderungsliste, und sie ist die Zahl, an
   der ein Partner entscheidet: am 30.08.2026 las ein Klon auf 0.15.0 unter „Neu seit
   0.15.0" die Zahl bis 3, während der Stand, den er bekommen hätte, bis 5 verstand, und
   damit sah Nachziehen nach nichts aus. Wer die Zahl des eigenen Kits will, liest
   Schritt 1. Nennt der geholte Stand keine Kontraktzeile, sagt das Werkzeug das, statt die
   Lücke zu füllen.
3. **Einspielen**, mit Bestätigung. `node .ara/tools/update.mjs` ersetzt `.ara/` und das
   Minimum von `.claude/` (`CLAUDE.md`, `settings.json`, `skills/`, `commands/init.md`), im
   Zweig Unternehmen ohne das, was nur Partnern gehört.
   `business/`, `customers/`, `devices/`, `apps/`, der Spiegel, der Merker
   `.ara/state.json` und die erzeugten Befehle bleiben, wie sie sind. Wer das Kit mit git
   führt, sieht die Änderung danach in `git status` und committet sie.
4. **Befehle nachziehen.** `node .ara/tools/commands.mjs` zeigt für den Zweig aus dem
   Profil je Befehl einen von fünf Zuständen. Das Werkzeug merkt sich beim Anlegen den
   Hash der Quelle und weiß darum, wer geändert hat:

   | Zustand | Was es heißt | Was du tust |
   |---|---|---|
   | fehlt | neu im Kit oder nie angelegt | anbieten, mit `--apply` anlegen |
   | neu im Kit | Quelle geändert, Kopie unberührt | Unterschied zeigen, mit `--apply` ersetzen |
   | angepasst | der Mensch hat die Kopie selbst geändert | bleibt liegen, nur auf Wunsch `--replace <name>` |
   | beides | Kit neuer **und** selbst geändert | Unterschied zeigen, er entscheidet, `--replace <name>` |
   | unklar | Kopie aus der Zeit vor dem Merker | wie „neu im Kit", vorher vergleichen |
   | abgelöst | im Kit umbenannt, die alte Kopie liegt noch da | `--apply` räumt die unveränderte weg, eine angepasste bleibt |

   Vor jedem Ersetzen den Unterschied zeigen (`diff`). Was im Ziel liegt und nicht aus
   dem Kit stammt, bleibt liegen.

   **Ein abgelöster Befehl ist der einzige Fall, in dem das Werkzeug etwas löscht.**
   `/angebot` heißt heute `/offer`, `/kalkulation` heißt heute `/calculation`.
   Blieben beide liegen, führte der alte weiter
   durch ein Verfahren, das es nicht mehr gibt. Gelöscht wird nur die unveränderte Kopie,
   erkennbar am gemerkten Hash; eine, die der Mensch angefasst hat, wird genannt und bleibt.
   Sag ihm in dem Fall, wie der Befehl heute heißt, und dass er die alte selbst löschen darf.
5. **Bausteine nachziehen.** `node .ara/tools/marken.mjs` hält den Spiegel des
   Designsystems an seiner Quelle: den in der Vorlage und den in jeder App. Steht ein
   Befund da, sagt er in einem Satz, was ist, und `--sync` zieht die Apps nach. Danach
   muss die App neu gebaut und eingespielt werden, die Kopie ist Quelltext. Was das im
   Einzelnen heißt, steht in `.ara/knowledge/design-guard.de.md`.

   Der Spiegel der Vorlage gehört dem Kit und wird von `--sync` nicht angefasst: er liegt
   in der Versionsverwaltung, und eine Änderung daran im Klon eines Partners hinterließe
   einen schmutzigen Arbeitsordner, über den das nächste Update stolpert. Steht er nicht
   an der Quelle, sag es und mach weiter.
6. **Sprache wechseln**, falls der Mensch das will. `language` in `business/profile.md`
   auf `de` oder `en`, dann `node .ara/tools/commands.mjs --apply`. Danach zeigt das
   Werkzeug jeden Befehl als „neu im Kit", denn seine Quelle ist eine andere Datei
   geworden. Das ist kein Fehler, sag es dazu. Ungefragt wechselst du nicht.
7. **Profil ergänzen**, nur wo es Lücken hat. `node .ara/tools/init.mjs --show` nennt die
   leeren Felder. Braucht ein neuer Befehl eine Angabe, die im Profil fehlt, frag genau
   diese, gebündelt. Steht bei einem Partner `invoice: later`, frag noch einmal. Nicht das
   ganze Onboarding wiederholen.
8. **Nachweisen.** `node .ara/tools/selftest.mjs`. Erst wenn er durchläuft, ist der neue
   Stand auf diesem Rechner belegt. Ist ein Gerät mit Arasul erreichbar, gehört
   `node .ara/tools/check-docs.mjs --device <gerät>` dazu: es hält jede Route, die im
   Wissen steht, gegen den Kontrakt dieses Geräts. Ein neuer Stand des Kits an einem
   alten Gerät ist genau der Fall, in dem das auffallen soll.
