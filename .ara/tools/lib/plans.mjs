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
export const PLANS_ASOF = "2026-12-26";

export const PLANS = Object.freeze([
  Object.freeze({ id: "start", name: "Start", month: 39, users: 5 }),
  Object.freeze({ id: "team", name: "Team", month: 199, users: 25 }),
  Object.freeze({ id: "firma", name: "Firma", month: 690, users: null }),
]);

/** Jährlich im Voraus kostet so viele Monatspreise. */
export const YEAR_IN_MONTHS = 10;

/**
 * Die Zusage zur Erstattung, in beiden Sprachen, wie die Seite sie gibt. `null`, solange sie dort
 * nicht steht: das Kit verspricht kein Geld, das die Bedingungen nicht zusagen.
 */
export const REFUND = Object.freeze({
  en: "For Linux servers. The kit checks your device and sets it up. If that does not work, you get your money back: the full amount, within 30 days of the purchase, if the installation does not succeed despite the kit.",
  de: "Für Linux-Server. Das Kit prüft dein Gerät und richtet es ein. Klappt es nicht, bekommst du dein Geld zurück: den vollen Betrag, binnen 30 Tagen ab Kauf, wenn die Installation trotz Kit nicht gelingt.",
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
export function checkoutUrl(plan, { base, language, yearly = false, client = false }) {
  const url = new URL(language === "de" ? "/kaufen" : "/en/buy", base);
  url.searchParams.set("stufe", plan.id);
  if (yearly) url.searchParams.set("zahlung", "jahr");
  if (client) url.searchParams.set("kunde", "1");
  url.searchParams.set("von", "kit");
  return url.toString();
}
