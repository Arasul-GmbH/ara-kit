# Frischer Klon: vertraut der Agent dem Ordner?

Beide Agenten laden Teile eines Ordners erst, wenn der Mensch ihn einmal interaktiv bestätigt hat.
**Stand 29.11.2026**, live in der Dokumentation von Claude Code (`code.claude.com/docs`,
"Project allow rules and workspace trust", "What runs before you trust a folder") und von Codex
(`developers.openai.com/codex/config-advanced`) gelesen, mit Claude Code 2.1.332 und Codex 0.160.0 gemessen.

## Was ohne Bestätigung schiefgeht

- **Claude Code** ignoriert in einem nicht bestätigten Ordner `permissions.allow` aus
  `.claude/settings.json`. Die Befehle des Kits (`node .ara/tools/...`) stehen dann nicht auf der
  Erlaubnisliste. In einer interaktiven Sitzung fragt Claude Code bei jedem Aufruf. Bei `claude -p` und im
  SDK gibt es keinen Dialog und niemanden zum Fragen: der Aufruf wird abgelehnt, und eine Schleife, die auf
  einen Kit-Befehl wartet, bleibt stehen. Claude Code gibt eine einzige Warnung auf der Fehlerausgabe aus
  (`Ignoring N permissions.allow entries ... this workspace has not been trusted`), die ein Skript
  selten liest. Die Hooks des Kits (der Riegel) laufen trotzdem.
- **Codex** lädt in einem nicht bestätigten Ordner weder `.codex/config.toml` (Netz, Fragewerkzeug) noch
  die Hooks (den Riegel) noch die Regeln. `ssh` und `npm` scheitern, und nichts hält einen gefährlichen
  Befehl auf. Einzelheiten: `.ara/knowledge/codex.de.md`.

## Was das Kit dagegen tut

Das Kit ändert die Konfiguration der Agenten nicht, weder `~/.claude.json` noch `~/.codex/config.toml`: das
sind Dateien des Menschen und der Agenten. Es liest sie und nennt den einen Handgriff:

1. `node .ara/tools/trust.mjs` sagt je Agent: bestätigt, NICHT bestätigt oder nicht lesbar. `--json` gibt es
   als Daten.
2. `check-environment.mjs` (Runde 1 von `/init`) meldet dasselbe und führt den fehlenden Handgriff unter
   "Offen".
3. Ein Startschritt in `.claude/settings.json` (`trust.mjs --hook`) läuft zu Beginn jeder Sitzung von Claude
   Code, auch bei `claude -p`, und legt dem Agenten den Handgriff in den Kontext, wenn der Ordner nicht
   bestätigt ist. Ist er es, schweigt er. So sagt ein nicht bestätigter Klon, was fehlt, **bevor** der erste
   Kit-Befehl kommt, und nicht durch eine stille Ablehnung.

## Der eine Handgriff (für den Menschen)

Terminal im Kit-Ordner öffnen, einmal `claude` ohne weitere Worte starten und die Frage "Do you trust this
folder?" mit Ja beantworten. Danach laufen `claude -p` und die Kit-Befehle dort. Bei Codex dasselbe mit
`codex`, danach auch die Hooks bestätigen („Trust all“).

Claude Code legt die Bestätigung auf der Wurzel des Git-Repositorys ab, in einem Worktree auf der Wurzel des
Hauptordners. Ein Klon an anderer Stelle, ein verschobener Ordner oder ein zweiter Klon braucht den Handgriff
noch einmal. Die Bestätigung eines Elternordners zählt für die erlaubten Befehle nicht.

## Was du als Agent tust

- Zu Beginn, wenn der Startschritt oder `trust.mjs` "NICHT bestätigt" sagt: **sag es vor allem anderen in
  einem einfachen Satz**, mit dem Handgriff, und probiere die Kit-Befehle nicht in einer Schleife.
- **Schreib `hasTrustDialogAccepted` nicht für den Menschen in `~/.claude.json`.** Die Dokumentation nennt es
  als Weg für Skripte, aber es ist die Entscheidung des Menschen über den Ordner, also trifft er sie, über den
  Dialog. Nur wenn der Mensch genau das verlangt und den Ordner nennt: sag, was du schreibst, und schreib
  diesen einen Schlüssel.
- Für ein Skript, das ohne Dialog laufen muss, liest `claude -p --setting-sources user` die Einstellungen
  des Ordners gar nicht: die Kit-Befehle müssen dann in den Benutzereinstellungen erlaubt sein.

## Zwei Ursachen, beide in 0.92.0 behoben

1. **Der Ordner ist nicht bestätigt.** Das Kit sagt es jetzt (oben).
2. **Die Regel selbst traf nicht.** `Bash(node .ara/tools/:*)` heißt `node .ara/tools/ *`, mit einem
   Leerzeichen nach `tools/`, also traf `node .ara/tools/remote.mjs` nie, auch nicht in einem bestätigten
   Ordner (gemessen: `uname` lief, `node .ara/tools/...` wurde mit "This command requires approval"
   abgelehnt). Die Regel heißt jetzt `Bash(node .ara/tools/*)`, und der Selbsttest wird rot, wenn sie
   zurückgeht.

## Nachweis

Frischer Klon des Zweigs in einem neuen Ordner, Claude Code 2.1.332, `claude -p`, Orin über `ssh`:

- Nicht bestätigt: die Warnung "Ignoring 22 permissions.allow entries ... this workspace has not been
  trusted" auf der Fehlerausgabe; `claude -p` lehnte den Kit-Befehl ab und blieb stehen. Der Startschritt legte
  dem Agenten den Handgriff in den Kontext (`hook_response` von `SessionStart`, auch bei `-p`), der Agent
  nennt ihn also.
- Nach dem Handgriff (`claude` einmal in tmux, "Yes, I trust this folder"): `trust.mjs` sagte "bestätigt",
  und `node .ara/tools/remote.mjs --device orin --command hostname` brachte die Antwort des Orin mit
  Rückgabecode 0.
- Codex 0.160.0 im selben nicht bestätigten Klon: `ssh` scheiterte mit "Operation not permitted" (die
  Netzfreigabe aus `.codex/config.toml` wird nicht geladen), wie in `.ara/knowledge/codex.de.md` beschrieben.
