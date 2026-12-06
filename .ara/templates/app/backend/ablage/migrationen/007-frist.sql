-- Bis wann die Stufe, an der ein Vorgang wartet, entscheiden soll (ISO-Zeitpunkt), aus `FRIST` in kern/weiter.mjs
-- beim Start der Stufe gerechnet. Läuft die Frist am Gerät ab, geht der Vorgang zurück in Arbeit, und der Zeitpunkt
-- bleibt: die Karte steht als überfällig da, bis er neu eingereicht ist. Leer heißt: keine Frist bekannt.

ALTER TABLE vorgaenge ADD COLUMN frist_bis TEXT;
