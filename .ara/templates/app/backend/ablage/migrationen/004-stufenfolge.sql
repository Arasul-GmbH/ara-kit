-- Welcher Flow gerade über einen Vorgang entscheidet. Nach dem Ja einer Stufe kann eine weitere
-- kommen (`kern/weiter.mjs`), etwa eine, die nur manchmal kommt; dann trägt der Vorgang den Lauf
-- und den Namen dieses Flows. Leer heißt: der erste Flow der App, `freigabe`.

ALTER TABLE vorgaenge ADD COLUMN flow TEXT;
