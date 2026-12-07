-- Wer eine Notiz oder einen Anhang sehen darf, wenn er sich auf ein Feld bezieht, das nicht jeder sieht (K37): die
-- Namen dieser Felder als JSON-Liste (`["schadenswert"]`). Leer heißt: jeder, der den Vorgang sieht. Das Backend gibt
-- die Zeile nur hinaus, wenn der Fragende jedes dieser Felder sieht oder sie selbst geschrieben hat (`kern/bezug.mjs`).

ALTER TABLE notizen ADD COLUMN nur_fuer TEXT;
ALTER TABLE anhaenge ADD COLUMN nur_fuer TEXT;
