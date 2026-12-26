#!/usr/bin/env node
/**
 * The offer: fill the template from the files, check it, print it.
 *
 * Ara used to fill `.ara/vorlagen/angebot.md` by hand, and that was one of the
 * hands between the request and the payment. This tool does what comes from files:
 * letterhead and signature from `business/company.md` and `business/profile.md`,
 * the address from the customer's file, the line items, the dates, the payment terms.
 * What a person has to say stays theirs and is passed in as a text.
 *
 *   node .ara/tools/offer.mjs --customer <customer> --new
 *       --position "Text|Price"            one line item, repeatable, net price in euro
 *       --about "…"                        what the customer wants to reach, in their words
 *       --included "a|b|c"                 what is included
 *       --excluded "a|b"                   what is not included
 *       --needs "a|b"                      what the customer has to provide
 *       --schedule "Step|When;Step|When"   the time plan
 *       --valid-days <n>                   validity, default 30
 *       --care-yearly "300,00"             care price from year two, else care_yearly of company.md
 *       --platform <name>                  the platform is not tried on real hardware: the reservation stays in
 *       --platform-tried <name>            the platform is on the kit's list of tried ones: the reservation goes
 *                                          (exactly one of the two is required, the list: lib/tried-platforms.mjs)
 *   node .ara/tools/offer.mjs --pdf <offer.md>   print it. Refuses while a placeholder stands
 *
 * The annexes 1 and 5 need the mirror and the device. This tool does not make them: the
 * offer says in its own text that they follow before the contract is concluded.
 * Nothing goes outside, nothing is sent.
 *
 * === deutsch ===
 *
 * Das Angebot: die Vorlage aus den Dateien füllen, prüfen, drucken.
 *
 * Ara hat `.ara/vorlagen/angebot.md` bisher von Hand gefüllt, und das war einer der
 * Handgriffe zwischen Anfrage und Zahlung. Dieses Werkzeug macht, was aus Dateien
 * kommt: Briefkopf und Unterschrift aus `business/company.md` und `business/profile.md`,
 * die Anschrift aus der Akte des Kunden, die Positionen, die Daten, die Zahlungsbedingung.
 * Was ein Mensch sagen muss, bleibt seins und wird als Text übergeben.
 *
 *   node .ara/tools/offer.mjs --customer <kunde> --new
 *       --position "Text|Preis"            eine Position, mehrfach erlaubt, netto in Euro
 *       --about "…"                        was der Kunde erreichen will, in seinen Worten
 *       --included "a|b|c"                 was enthalten ist
 *       --excluded "a|b"                   was nicht enthalten ist
 *       --needs "a|b"                      was der Kunde stellen muss
 *       --schedule "Schritt|Wann;Schritt|Wann"   der Zeitplan
 *       --valid-days <n>                   Gültigkeit, Vorgabe 30
 *       --care-yearly "300,00"             Betreuung ab Jahr zwei, sonst care_yearly aus company.md
 *       --platform <name>                  die Plattform ist nicht auf echter Hardware erprobt: der Vorbehalt bleibt
 *       --platform-tried <name>            die Plattform steht auf der Liste der erprobten im Kit: der Vorbehalt entfällt
 *                                          (genau eins von beiden ist Pflicht, die Liste: lib/tried-platforms.mjs)
 *   node .ara/tools/offer.mjs --pdf <angebot.md>   drucken. Weigert sich, solange ein Platzhalter steht
 *
 * Die Anlagen 1 und 5 brauchen Spiegel und Gerät. Dieses Werkzeug macht sie nicht: das
 * Angebot sagt in seinem eigenen Text, dass sie vor Vertragsschluss folgen.
 * Es geht nichts nach draußen, nichts wird versendet.
 */

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, customerPath, ensureDir, fail, helpOnly, parseArgs, readFrontmatter, today } from "./lib/kit.mjs";
import { t } from "./lib/i18n.mjs";
import { addDays, formatAmount, isDate } from "./lib/invoice.mjs";
import { triedNames, triedPlatform } from "./lib/tried-platforms.mjs";

helpOnly(import.meta.url);
const arg = parseArgs();
const str = (value) => (typeof value === "string" ? value : null);
const HERE = dirname(fileURLToPath(import.meta.url));

/** parseArgs behält nur den letzten Wert, Positionen kommen aber mehrfach. */
const positionArgs = process.argv
  .slice(2)
  .filter((value, index, all) => index > 0 && all[index - 1] === "--position" && !value.startsWith("--"));

const list = (value) => (str(value) ? value.split("|").map((part) => part.trim()).filter(Boolean) : []);

/** "1.234,50" oder "1234.50" in Cent. null, wenn es keine Zahl ist. */
function cents(text) {
  const clean = String(text).replace(/\s|Euro|€/g, "");
  const normal = /,/.test(clean) ? clean.replace(/\./g, "").replace(",", ".") : clean;
  if (!/^\d+(\.\d{1,2})?$/.test(normal)) return null;
  return Math.round(Number(normal) * 100);
}

// --- Drucken -----------------------------------------------------------------

if (arg.pdf) {
  const file = str(arg.pdf) || arg._[0];
  if (!file) fail(t("--pdf needs the offer file.", "--pdf braucht die Angebotsdatei."));
  const run = spawnSync("node", [join(HERE, "pdf.mjs"), resolve(file)], { stdio: "inherit" });
  process.exit(run.status ?? 1);
}

if (!arg.new) {
  fail(
    t(
      "Call: offer.mjs --customer <customer> --new --position \"Text|Price\" …  or  offer.mjs --pdf <file>.",
      'Aufruf: offer.mjs --customer <kunde> --new --position "Text|Preis" …  oder  offer.mjs --pdf <datei>.'
    )
  );
}

// --- Anlegen -----------------------------------------------------------------

const customer = str(arg.customer);
if (!customer) fail(t("To create one I need --customer <customer>.", "Zum Anlegen brauche ich --customer <kunde>."));
const customerFile = join(customerPath(customer), "customer.md");
if (!existsSync(customerFile)) fail(t(`There is no customer "${customer}".`, `Den Kunden "${customer}" gibt es nicht.`));
if (!positionArgs.length) {
  fail(t('At least one --position "Text|Price" is needed.', 'Mindestens eine --position "Text|Preis" ist nötig.'));
}

// Plattform-Vorbehalt: die Entscheidung wird erzwungen, nicht vorausgesetzt.
const platform = str(arg.platform);
const platformTried = str(arg["platform-tried"]);
if (platform && platformTried) {
  fail(t("--platform and --platform-tried exclude each other: say which one holds.", "--platform und --platform-tried schließen einander aus: sag, welches gilt."));
}
if (!platform && !platformTried) {
  fail(
    t(
      `No offer without a decision on the platform: pass --platform <name> (not tried on real hardware, the reservation stands in the offer) or --platform-tried <name> (only for ${triedNames()}, then the reservation is struck).`,
      `Kein Angebot ohne Entscheidung zur Plattform: gib --platform <name> an (nicht auf echter Hardware erprobt, der Vorbehalt steht im Angebot) oder --platform-tried <name> (nur für ${triedNames()}, dann entfällt der Vorbehalt).`
    )
  );
}
if (platformTried && !triedPlatform(platformTried)) {
  fail(
    t(
      `"${platformTried}" is not on the kit's list of platforms tried on real hardware (${triedNames()}). Use --platform "${platformTried}" so the reservation stands in the offer.`,
      `"${platformTried}" steht nicht auf der Liste der auf echter Hardware erprobten Plattformen des Kits (${triedNames()}). Nimm --platform "${platformTried}", dann steht der Vorbehalt im Angebot.`
    )
  );
}

const company = readFrontmatter(join(ROOT, "business", "company.md")).fields;
const profile = readFrontmatter(join(ROOT, "business", "profile.md")).fields;
const buyer = readFrontmatter(customerFile).fields;

const missing = [];
for (const key of ["legal_name", "address", "iban", "payment_terms"]) if (!company[key]) missing.push(`business/company.md: ${key}`);
if (!profile.name) missing.push("business/profile.md: name");
for (const key of ["legal_name", "street", "postcode", "city"]) if (!buyer[key]) missing.push(`customers/${customer}/customer.md: ${key}`);
if (missing.length) {
  fail(
    t("The offer cannot be written, this is missing:\n", "Das Angebot lässt sich nicht schreiben, es fehlt:\n") +
      missing.map((m) => `  - ${m}`).join("\n")
  );
}

const rows = positionArgs.map((text, index) => {
  const [name, price, quantity] = text.split("|").map((part) => part.trim());
  const unit = cents(price ?? "");
  const count = Number(quantity || "1");
  if (!name || unit === null || !Number.isFinite(count) || count <= 0) {
    fail(
      t(
        `Line item ${index + 1} is not readable: "${text}". Form: "Text|Price" or "Text|Price|Quantity".`,
        `Position ${index + 1} ist nicht lesbar: "${text}". Form: "Text|Preis" oder "Text|Preis|Menge".`
      )
    );
  }
  if (/arasul/i.test(name) && /einmalig|unbefristet|einmallizenz/i.test(name)) {
    fail(
      t(
        `Line item ${index + 1} promises Arasul for good: "${name}". Arasul is a subscription per company. Write for example "Arasul-Abo, Stufe Team, ein Jahr" with the price for a year.`,
        `Position ${index + 1} verspricht Arasul auf Dauer: "${name}". Arasul ist ein Abo je Firma. Schreib zum Beispiel "Arasul-Abo, Stufe Team, ein Jahr" mit dem Preis für ein Jahr.`
      )
    );
  }
  return { name, unit, count, total: Math.round(unit * count) };
});
const net = rows.reduce((sum, row) => sum + row.total, 0);

const date = str(arg.date) || today();
if (!isDate(date)) fail(t(`"${arg.date}" is not a date in the form YYYY-MM-DD.`, `"${arg.date}" ist kein Datum in der Form JJJJ-MM-TT.`));
const validDays = Number(str(arg["valid-days"]) || 30);
if (!Number.isInteger(validDays) || validDays < 1) fail(t("--valid-days is a whole number.", "--valid-days ist eine ganze Zahl."));
const until = addDays(date, validDays);

const documents = ensureDir(join(customerPath(customer), "documents"));
const sequence = readdirSync(documents).filter((n) => /-angebot-\d+\.md$/.test(n)).length + 1;
const number = `${date.slice(0, 4)}-A${String(sequence).padStart(3, "0")}`;
const target = join(documents, `${date}-angebot-${sequence}.md`);
if (existsSync(target)) fail(t(`${relative(ROOT, target)} already exists.`, `${relative(ROOT, target)} gibt es schon.`));

// --- Die Vorlage füllen ------------------------------------------------------

let text = readFileSync(join(ROOT, ".ara", "vorlagen", "angebot.md"), "utf8");
/** Alles bis zur ersten Trennlinie ist Anweisung an Ara und kommt nicht ins Angebot. */
text = text.slice(text.indexOf("\n---\n") + 5).replace(/\n<!--[\s\S]*?-->\s*$/, "\n");

const euro = (value) => `${formatAmount(value)} Euro`;
const section = (heading, body) => {
  const pattern = new RegExp(`(## ${heading}\\n\\n)[\\s\\S]*?(?=\\n## |$)`);
  if (!pattern.test(text)) fail(`Vorlage: Abschnitt "${heading}" fehlt.`);
  text = text.replace(pattern, (_, head) => `${head}${body}\n`);
};
const bullets = (items, fallback) => (items.length ? items.map((i) => `- ${i}`).join("\n") : fallback);

const about = str(arg.about);
const included = list(arg.included);
const excluded = list(arg.excluded);
const needs = list(arg.needs);
const schedule = (str(arg.schedule) || "")
  .split(";")
  .map((step) => step.split("|").map((p) => p.trim()))
  .filter((step) => step[0] && step[1]);

const noted = [];
const open = (what, fallback) => {
  noted.push(what);
  return fallback;
};

// Briefkopf, Absender, Anschrift
const contact = [company.phone, company.email, company.website].filter(Boolean).join(" · ");
text = text
  .replace(
    /\*\*\{legal_name\}\*\* · \{address\}\\\n\{phone\} · \{email\} · \{website\} · USt-IdNr\. \{vat_id\}/,
    `**${company.legal_name}** · ${company.address}` +
      (contact || company.vat_id || company.tax_number
        ? `\\\n${[contact, company.vat_id ? `USt-IdNr. ${company.vat_id}` : company.tax_number ? `Steuernummer ${company.tax_number}` : ""].filter(Boolean).join(" · ")}`
        : "")
  )
  .replace("{Angebotsnummer}", number)
  .replace(/Datum: \{JJJJ-MM-TT\} · Gültig bis: \{[^}]*\}/, `Datum: ${date} · Gültig bis: ${until}`)
  .replace(
    /An\\\n\{Firma\}\\\n\{Ansprechpartner\}\\\n\{Straße\}\\\n\{PLZ Ort\}/,
    ["An", buyer.legal_name, buyer.contact_person, buyer.street, `${buyer.postcode} ${buyer.city}`]
      .filter((line, i) => i === 0 || line)
      .join("\\\n")
  );

section("Worum es geht", about || open("--about", "{Was der Kunde erreichen will}"));

// Leistungen: die Tabelle kommt aus den Positionen, nicht aus der Vorlage
const table = [
  "| Pos | Leistung | Menge | Einzelpreis netto | Gesamt netto |",
  "| --- | --- | --- | --- | --- |",
  ...rows.map((r, i) => `| ${i + 1} | ${r.name} | ${r.count} | ${euro(r.unit)} | ${euro(r.total)} |`),
  `| | **Summe netto** | | | **${euro(net)}** |`,
].join("\n");
text = text.replace(/\| Pos \| Leistung[\s\S]*?\*\*Summe netto\*\*[^\n]*\n/, `${table}\n`);
// Der Absatz zum Abo gilt nur, wenn eines in der Tabelle steht, der zur Betreuung ebenso.
// Der Preis der Betreuung ab dem zweiten Jahr kommt aus company.md (care_yearly) oder aus --care-yearly.
if (!rows.some((r) => /\babo(nnement)?\b/i.test(r.name))) {
  text = text.replace(/Das Arasul-Abo ist ein laufender Posten[\s\S]*?nicht mehr bearbeiten\.\n\n/, "");
}
const careYearly = cents(str(arg["care-yearly"]) || "") ?? cents(company.care_yearly || "");
if (!rows.some((r) => /betreuung|wartung/i.test(r.name))) {
  text = text.replace(/Meine Betreuung ist davon getrennt[\s\S]*?kündbar\.\n\n/, "");
} else if (careYearly !== null) {
  text = text.replace(/\{Betrag\} Euro\s+netto pro Jahr/, `${euro(careYearly)} netto pro Jahr`);
} else {
  noted.push("--care-yearly");
}

section("Was enthalten ist", bullets(included, open("--included", "- {Was der Kunde nach der Installation tun kann}")));
section("Was nicht enthalten ist", bullets(excluded, open("--excluded", "- {Was nicht enthalten ist}")));
section("Voraussetzungen beim Kunden", bullets(needs, open("--needs", "- {Was der Kunde stellt}")));
section(
  "Zeitplan",
  schedule.length
    ? ["| Schritt | Wann |", "| --- | --- |", ...schedule.map(([s, w]) => `| ${s} | ${w} |`)].join("\n")
    : open("--schedule", "| Schritt | Wann |\n| --- | --- |\n| {Schritt} | {Frist} |")
);

// Anlagen 1 und 5 brauchen Spiegel und Gerät: ehrlich als nachgereicht ausweisen.
text = text
  .replace(
    /erhoben am \{JJJJ-MM-TT\} gegen \{den Spiegelstand\s+oder das angebotene Gerät\}\./,
    "wird vor Vertragsschluss erhoben, gegen den dann gültigen Spiegelstand, und Ihnen nachgereicht."
  )
  .replace(/\{Gemessen am \{JJJJ-MM-TT\} am gelieferten Gerät\. \| (Die Messung[\s\S]*?nachgereicht\.)\}/, "$1")
  .replace(/dir nachgereicht\./, "Ihnen nachgereicht.");

// Plattform-Vorbehalt: nur mit --platform im Angebot, gestrichen nur mit --platform-tried.
text = text.replace(/\{Nur wenn Position 1[\s\S]*?\}\n(Die Plattform "\{Plattform\}"[\s\S]*?Kaufvertrag, den\s+du mit dem Kunden schließt\.)\n\n/, (_, body) =>
  platform ? `${body.replace("{Plattform}", platform).replace(/ Derselbe Vorbehalt[\s\S]*$/, "")}\n\n` : ""
);

// Zahlung
const terms = String(company.payment_terms);
section(
  "Zahlung",
  `Rechnungen sind ohne Abzug innerhalb von ${terms} Tagen ab Zugang zur Zahlung fällig. Bei Zahlungsverzug gelten die\ngesetzlichen Regelungen.\n\nBankverbindung: ${company.iban}`
);
text = text.replace(/Mit freundlichen Grüßen\\\n\{Unterschriftsname\}\\\n\{legal_name\}/, `Mit freundlichen Grüßen\\\n${profile.name}\\\n${company.legal_name}`);

writeFileSync(target, `# Angebot ${number}\n\n${text.replace(/^\s+/, "")}`);

const left = (text.match(/\{[^}\n]+\}/g) || []).length;
console.log(
  [
    t(`Offer written: ${relative(ROOT, target)}`, `Angebot geschrieben: ${relative(ROOT, target)}`),
    t(`Number ${number}, ${rows.length} line item(s), net ${euro(net)}, valid until ${until}.`, `Nummer ${number}, ${rows.length} Position(en), netto ${euro(net)}, gültig bis ${until}.`),
    left
      ? t(`Still open (${left} placeholder(s)): ${noted.join(", ") || "see file"}.`, `Noch offen (${left} Platzhalter): ${noted.join(", ") || "siehe Datei"}.`)
      : t(`Next: node .ara/tools/offer.mjs --pdf ${relative(ROOT, target)}`, `Als Nächstes: node .ara/tools/offer.mjs --pdf ${relative(ROOT, target)}`),
    t(
      "Annex 1 and 5 need the mirror and the device and are not made here.",
      "Anlage 1 und 5 brauchen Spiegel und Gerät und entstehen hier nicht."
    ),
  ].join("\n")
);
