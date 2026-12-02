/**
 * Die Liste, aus der man beim Anlegen wählt, etwa den Kunden eines Angebots.
 *
 * Das Formular „Neu“ zeigt sie als Suchauswahl: oben die drei zuletzt
 * gewählten, darunter alle weiteren, und Tippen sucht darin. Im Datensatz
 * steht danach der Name, gespeichert ist der `wert`.
 *
 * **Die Vorlage bringt eine Beispielliste mit**, damit das Formular von
 * Anfang an zeigt, wie es geht. Wer die App baut, ersetzt sie: eine feste
 * Liste hier (Abteilungen, Maschinen, Kostenstellen), oder eine Abfrage an
 * eine eigene Ablage, wenn die Liste in der App gepflegt wird. `titel` ist der
 * Name des Feldes, `eintraege` je Eintrag `wert` (ASCII, ändert sich nie),
 * `name` und auf Wunsch `hinweis`, eine zweite Zeile in der Auswahl.
 */

export const AUSWAHL = {
  titel: "Kunde",
  eintraege: [
    { wert: "k-001", name: "Beispiel Bau GmbH", hinweis: "Musterstadt" },
    { wert: "k-002", name: "Muster Metall KG", hinweis: "Beispielhausen" },
    { wert: "k-003", name: "Probe Handel AG", hinweis: "Musterstadt" },
    { wert: "k-004", name: "Werkstatt Nord", hinweis: "Nordheim" },
    { wert: "k-005", name: "Stadtwerke Süd", hinweis: "Südstadt" },
  ],
};
