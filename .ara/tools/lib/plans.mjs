/**
 * Die Stufen des Arasul-Abos: Preis und Nutzergrenze, an genau dieser einen Stelle im Kit.
 *
 * **Quelle ist https://www.arasul.de/preis.** Weicht die Seite ab, gilt die Seite, und diese
 * Datei wird nachgezogen. Kein Verfahren, kein Befehl, keine Vorlage und keine README nennt
 * den Betrag selbst: sie verweisen auf `node .ara/tools/device.mjs --licence`, und das liest
 * hier. Der Selbsttest hält das fest.
 *
 * Beträge netto in Euro, im Monat, je Firma. Nutzer ist jedes aktive Konto am Gerät, auch das
 * des Administrators. Das Kit selbst kostet nichts, das Abo braucht erst, wer Arasul auf einem
 * Gerät installiert.
 */

import { t } from "./i18n.mjs";

export const PRICE_URL = "https://www.arasul.de/preis";
/** Wann die Zahlen zuletzt gegen die Seite gehalten wurden. */
export const PLANS_ASOF = "2026-12-31";

export const PLANS = Object.freeze([
  Object.freeze({ id: "start", name: "Start", month: 39, users: 5 }),
  Object.freeze({ id: "team", name: "Team", month: 199, users: 25 }),
  Object.freeze({ id: "firma", name: "Firma", month: 690, users: null }),
]);

/** Jährlich im Voraus kostet so viele Monatspreise. */
export const YEAR_IN_MONTHS = 10;

/**
 * Die Zusage zur Erstattung, in beiden Sprachen, nach Ziffer 5 der Bedingungen,
 * https://www.arasul.de/agb. `null`, falls sie dort einmal nicht mehr steht: das Kit verspricht
 * kein Geld, das die Bedingungen nicht zusagen.
 */
export const REFUND = Object.freeze({
  en: "For Linux servers. The kit checks your device and sets it up. If the installation does not succeed despite the kit, you get the full amount you paid for the subscription back. Report it within 30 days of the purchase in writing, a mail to info@arasul.de is enough. The subscription ends with the refund.",
  de: "Für Linux-Server. Das Kit prüft dein Gerät und richtet es ein. Gelingt die Installation trotz Kit nicht, bekommst du den vollen Betrag zurück, den du für das Abo gezahlt hast. Melde es innerhalb von 30 Tagen ab Kauf in Textform, eine Mail an info@arasul.de genügt. Mit der Erstattung endet das Abo.",
});

/**
 * Drei Monate gratis, nach Ziffer 4 der Bedingungen. `null`, sobald die Seite das Angebot nicht
 * mehr führt. Ob noch ein Platz frei ist, weiß nur die Kasse: sind alle vergeben, zeigt derselbe
 * Link die bezahlte Zahlung, und das muss der Mensch vor dem Abschicken wissen.
 */
export const FREE_OFFER = Object.freeze({
  en: "Three months free, in limited number, once per company: without payment details, ends by itself, no subscription comes of it. The checkout asks for consent that the kit may send technical data to Arasul, never customer data. Whether a place is still free only the checkout shows: if \"Free\" is not offered there, all are taken, and the page shows the paid subscription.",
  de: "Drei Monate gratis, in begrenzter Anzahl, einmal je Firma: ohne Zahlungsdaten, endet von selbst, ein Abo wird daraus nicht. Die Kasse fragt nach der Einwilligung, dass das Kit technische Daten an Arasul senden darf, nie Kundendaten. Ob noch ein Platz frei ist, zeigt nur die Kasse: steht „Gratis“ dort nicht zur Wahl, sind alle vergeben, und die Seite zeigt das bezahlte Abo.",
});

/**
 * Was nach den Gratismonaten gilt, nach Ziffer 4 Absatz 3 und Ziffer 6 Absatz 4 der Bedingungen,
 * https://www.arasul.de/agb. Das Kit sagt es rechtzeitig vorher, siehe lib/telemetry.mjs.
 */
export const FREE_END = Object.freeze({
  en: "They end by themselves, nothing is charged and no subscription comes of it. After that Arasul keeps working for 30 days, then it can only be read: all data can be viewed and exported, nothing new entered and no app added. The data stays on your server. To keep working, take out a subscription before that: node .ara/tools/device.mjs --licence --buy. It comes with a new installation code.",
  de: "Sie enden von selbst, es wird nichts abgebucht, und ein Abo wird daraus nicht. Danach arbeitet Arasul noch 30 Tage weiter, dann lässt es sich nur noch lesen: alle Daten ansehen und exportieren geht, Neues eintragen und Apps hinzufügen nicht. Die Daten bleiben auf eurem Server. Wer weiterarbeiten will, schließt vorher ein Abo ab: node .ara/tools/device.mjs --licence --buy. Dazu gehört ein neuer Installationscode.",
});

export function planById(id) {
  return PLANS.find((plan) => plan.id === String(id || "").toLowerCase()) || null;
}

export function usersText(plan) {
  return plan.users === null
    ? t("no limit on users", "ohne Nutzergrenze")
    : t(`up to ${plan.users} users`, `bis ${plan.users} Nutzer`);
}

export function priceText(plan) {
  return t(`${plan.month} euros net per month`, `${plan.month} Euro netto im Monat`);
}

/** Die erste ganze Zahl einer Angabe wie „12", „ca. 12" oder „10 bis 15": bei einer Spanne die größte. */
export function peopleCount(value) {
  const numbers = String(value || "").match(/\d+/g);
  if (!numbers) return null;
  const count = Math.max(...numbers.map(Number));
  return count > 0 ? count : null;
}

/**
 * Welche Stufe das Kit empfiehlt, und warum. Gerechnet aus `users` im Profil, bei einem
 * Kundengerät aus der Akte des Kunden. Steht dort nichts, wird nichts geraten: empfohlen ist
 * dann die kleinste, mit dem Satz, dass die Zahl fehlt.
 */
export function recommendPlan(value) {
  const people = peopleCount(value);
  if (people === null) {
    return {
      plan: PLANS[0],
      people,
      reason: t(
        "nothing on file says how many people will work with it, so this is the smallest stage; ask for the number first and take the stage that fits",
        "in den Akten steht nicht, wie viele Menschen damit arbeiten, darum die kleinste Stufe; frag zuerst nach der Zahl und nimm die Stufe, die passt"
      ),
    };
  }
  const plan = PLANS.find((entry) => entry.users === null || people <= entry.users);
  return {
    plan,
    people,
    reason: t(`${people} people are on file, the administrator counts as one`, `in den Akten stehen ${people} Menschen, der Administrator zählt mit`),
  };
}

/**
 * Die Adresse der Kasse für eine Stufe. `base` ist das Portal, im Alltag https://www.arasul.de.
 * `client` wählt dort „Ich kaufe für einen Kunden" vor: die Lizenz lautet dann auf dessen Firma.
 */
export function checkoutUrl(plan, { base, language, yearly = false, free = false, client = false }) {
  const url = new URL(language === "de" ? "/kaufen" : "/en/buy", base);
  url.searchParams.set("stufe", plan.id);
  if (free) url.searchParams.set("zahlung", "gratis");
  else if (yearly) url.searchParams.set("zahlung", "jahr");
  if (client) url.searchParams.set("kunde", "1");
  url.searchParams.set("von", "kit");
  return url.toString();
}
