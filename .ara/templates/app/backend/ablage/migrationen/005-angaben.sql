-- Die Angaben aus dem Formular „Neu“, wie sie `kern/formular.json` nennt: je Feld des Plans ein
-- Wert. Als JSON-Text in einer Spalte, wie die Positionen: das Formular folgt dem Plan, und ein
-- neues Feld braucht so keine neue Migration.

ALTER TABLE datensaetze ADD COLUMN angaben TEXT NOT NULL DEFAULT '{}';
