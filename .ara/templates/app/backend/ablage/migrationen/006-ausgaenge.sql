-- Welchen Ausgang eine Weiche an einem Vorgang gewählt hat (Kontrakt 16): je Flow die Kennung, als JSON,
-- etwa {"freigabe": "labor"}. `weiter` in kern/weiter.mjs braucht ihn nach dem Ja, nach einem Nachtrag und
-- nach einer Klärung noch einmal. Leer heißt: an diesem Vorgang hat noch keine Weiche entschieden.

ALTER TABLE vorgaenge ADD COLUMN ausgaenge TEXT;
