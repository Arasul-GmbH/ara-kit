-- Wer an einem Vorgang welche Stufe entschieden hat, als JSON (`{"freigabe": "brueckner"}`), K37: wer eine Stufe entschied,
-- entscheidet eine andere desselben Vorgangs nicht (vier Augen, `kern/vorgaenge.mjs`). Leer heißt: noch niemand.

ALTER TABLE vorgaenge ADD COLUMN entschieden_je TEXT;
