/**
 * Womit ein Gerät rechnet, und ob die Inhalte einer App dorthin dürfen.
 *
 * Ein Gerät rechnet selbst (`lokal`), über einen Anbieter (`extern`) oder gar nicht (`ohne`).
 * Welches davon gilt, sagt sein Kontrakt unter `ki.stand`; ein Gerät von davor sagt dazu nichts,
 * und dann bleibt alles, wie es war. Die App ist in allen drei Fällen dieselbe: sie fragt das
 * Gerät im Betrieb (`betriebsart` in `backend/arasul.mjs` der Vorlage).
 *
 * Ob Inhalte an einen Anbieter gehen dürfen, entscheidet ein Mensch. `/app` fragt es, die Antwort
 * steht im Plan unter „KI über einen Anbieter“, `--plan-aktiv` schreibt sie nach
 * `backend/kern/ki.mjs`, und an einem Gerät mit Anbieter hält `--deploy` ohne sie an.
 *
 * Die oberen Funktionen sind rein; `kiAnwenden` und `kiStellen` lesen und schreiben im Ordner der App.
 */

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ROOT } from "./kit.mjs";
import { t } from "./i18n.mjs";
import { compareVersions } from "./version.mjs";

export const KI_KOPF = Object.freeze({ en: "AI over a provider", de: "KI über einen Anbieter" });

const BETRIEBSARTEN = ["lokal", "extern", "ohne"];
const KI_DATEI = join("backend", "kern", "ki.mjs");
const VORLAGE = join(ROOT, ".ara", "templates", "app", KI_DATEI);

/**
 * Der Stand aus dem Kontrakt: `{ art, text, bild, einbettung, anbieter, flowsOhneKi }`, oder `null`, wenn
 * dieses Gerät seine Betriebsart nicht nennt. Eine Betriebsart, die das Kit nicht kennt, ist keine Auskunft.
 * `flowsOhneKi` heißt: ein Flow ohne KI-Schritt läuft ohne KI bis zum Ende. Nennt das Gerät es nicht,
 * bricht es ohne KI jeden Lauf ab.
 */
export function kiStand(contract) {
  const stand = contract?.ki?.stand;
  if (!stand || !BETRIEBSARTEN.includes(stand.betriebsart)) return null;
  return {
    art: stand.betriebsart,
    text: stand.text === true,
    bild: stand.bild === true,
    einbettung: stand.einbettung === true,
    anbieter: typeof stand.anbieter === "string" && stand.anbieter.trim() ? stand.anbieter.trim() : null,
    flowsOhneKi: stand.flows_ohne_ki === true,
  };
}

/** Ab dieser Fassung schickt ein Gerät bei einem Flow ohne KI-Schritt nichts an den Anbieter (J77). */
const IM_HAUS_AB = "0.15.1";

/**
 * Bleibt ein Flow ohne KI-Schritt auch bei einem Anbieter ganz am Gerät? Ja, wenn der Kontrakt es unter
 * `ki.regeln` sagt oder eine Fassung ab 0.15.1 nennt. Die Regel zählt für sich: ein Gerät zwischen zwei
 * Veröffentlichungen nennt ein Datum statt einer Nummer. Sagt es beides nicht, gilt das Strengere: nein.
 */
export function ohneSchrittImHaus(contract) {
  const regeln = Array.isArray(contract?.ki?.regeln) ? contract.ki.regeln : [];
  if (regeln.some((r) => /Flow ohne KI-Schritt schickt nichts an den Anbieter/i.test(String(r)))) return true;
  return compareVersions(contract?.arasul, IM_HAUS_AB) >= 0;
}

/** Der Stand in einem Satz, für jeden, der nie Software gebaut hat. */
export function kiSatz(stand) {
  const wer = stand.anbieter ? ` (${stand.anbieter})` : "";
  if (stand.art === "ohne") {
    return stand.flowsOhneKi
      ? t(
          "No AI is set up on this device. That is an operating mode, not a fault: apps run, approvals without an AI step too, and fields are filled in by hand.",
          "An diesem Gerät ist keine KI eingerichtet. Das ist eine Betriebsart und keine Störung: Apps laufen, auch Freigaben ohne KI-Schritt, und Felder werden von Hand ausgefüllt."
        )
      : t(
          "No AI is set up on this device. That is an operating mode, not a fault: apps run, and their fields are filled in by hand.",
          "An diesem Gerät ist keine KI eingerichtet. Das ist eine Betriebsart und keine Störung: Apps laufen, und ihre Felder werden von Hand ausgefüllt."
        );
  }
  if (stand.art === "extern") {
    return t(
      `This device computes over a provider${wer}: what an app gives a model leaves the device.${stand.bild ? "" : " No model for images is set up."}`,
      `Dieses Gerät rechnet über einen Anbieter${wer}: was eine App einem Modell gibt, verlässt das Gerät.${stand.bild ? "" : " Ein Modell für Bilder ist nicht eingerichtet."}`
    );
  }
  const fehlt = [stand.text ? null : t("text", "Texte"), stand.bild ? null : t("images", "Bilder")].filter(Boolean);
  return t(
    `This device computes itself: what an app gives a model stays on it.${fehlt.length ? ` No model for ${fehlt.join(" and ")} is installed.` : ""}`,
    `Dieses Gerät rechnet selbst: was eine App einem Modell gibt, bleibt darauf.${fehlt.length ? ` Ein Modell für ${fehlt.join(" und ")} ist nicht installiert.` : ""}`
  );
}

/** Der Abschnitt für `--contract`: der Stand dieses Geräts, dann die Regeln wörtlich. */
export function kiSection(contract) {
  const stand = kiStand(contract);
  const regeln = Array.isArray(contract?.ki?.regeln) ? contract.ki.regeln : [];
  if (!stand && !regeln.length) return [];
  return [
    "",
    t("## What the device computes with", "## Womit das Gerät rechnet"),
    "",
    ...(stand ? [kiSatz(stand), ""] : []),
    ...(regeln.length ? [t("The rules stand word for word in the contract, under `ki`:", "Die Regeln stehen wörtlich im Kontrakt, unter `ki`:"), "", ...regeln.map((r) => `- ${r}`)] : []),
  ];
}

/** Der Text unter der Überschrift des Plans, oder `null`, wenn der Plan sie nicht hat. */
function abschnitt(planText) {
  const teile = String(planText).split(/^## /m).slice(1);
  const teil = teile.find((x) => Object.values(KI_KOPF).includes(x.split("\n", 1)[0].trim()));
  return teil === undefined ? null : teil.slice(teil.indexOf("\n") + 1).trim();
}

/**
 * Die Antwort des Plans: `{ antwort, klar }`, oder `null`, wenn der Plan den Abschnitt nicht hat (ein
 * Plan von davor). `antwort` ist „ja“, „nein“ oder „kein KI-Schritt“. Ohne eine klare Antwort gilt
 * „nein“ und `klar` ist falsch: dass Inhalte das Haus verlassen, nimmt niemand an.
 */
export function kiAusPlan(planText) {
  const text = abschnitt(planText);
  if (text === null) return null;
  const zeile = /^\s*[-*]?\s*\**(?:Antwort|Answer)\**\s*:\**\s*(.+)$/im.exec(text)?.[1] ?? "";
  const wort = zeile.replace(/^(?:Annahme|Assumption)\s*:\s*/i, "").replace(/^[„"'*]+/, "").trim();
  if (/^(?:kein(?:en)? KI-Schritt|no AI step)\b/i.test(wort)) return { antwort: "kein KI-Schritt", klar: true };
  if (/^(?:ja|yes)(?![\p{L}\p{N}]|\s*\/|\s+(?:oder|or)\b)/iu.test(wort)) return { antwort: "ja", klar: true };
  if (/^(?:nein|no)(?![\p{L}\p{N}/])/iu.test(wort)) return { antwort: "nein", klar: true };
  return { antwort: "nein", klar: false };
}

/** Die Antwort, die in der App steht, oder `null`: noch keine, oder eine App von vor dieser Frage. */
export function kiDerApp(dir) {
  const datei = join(dir, KI_DATEI);
  if (!existsSync(datei)) return null;
  return /^export const KI_ANBIETER = "(ja|nein|kein KI-Schritt)";/m.exec(readFileSync(datei, "utf8"))?.[1] ?? null;
}

/** Die Antwort des Plans in die App schreiben. Zurück kommen die Sätze für den Menschen. */
export function kiAnwenden(dir, planText) {
  const plan = kiAusPlan(planText);
  if (!plan || !existsSync(join(dir, "backend"))) return [];
  const datei = join(dir, KI_DATEI);
  if (!existsSync(datei)) {
    mkdirSync(dirname(datei), { recursive: true });
    cpSync(VORLAGE, datei);
  }
  // Ein späterer Plan ohne klare Antwort nimmt eine frühere nicht zurück: die hat jemand gegeben.
  const bisher = kiDerApp(dir);
  if (!plan.klar && bisher) {
    return [t(`AI over a provider: this plan gives no clear answer, the earlier one stays: "${bisher}".`, `KI über einen Anbieter: dieser Plan gibt keine klare Antwort, die frühere bleibt: „${bisher}“.`)];
  }
  const text = readFileSync(datei, "utf8");
  const zeile = /^export const KI_ANBIETER = .*;$/m;
  if (!zeile.test(text)) {
    return [
      t(
        `The line KI_ANBIETER in ${KI_DATEI} is missing; write: export const KI_ANBIETER = "${plan.antwort}";`,
        `Die Zeile KI_ANBIETER in ${KI_DATEI} fehlt; schreib: export const KI_ANBIETER = "${plan.antwort}";`
      ),
    ];
  }
  writeFileSync(datei, text.replace(zeile, `export const KI_ANBIETER = "${plan.antwort}";`));
  if (!plan.klar) {
    return [
      t(
        `AI over a provider: the plan gives no clear answer, so "nein" applies: nothing goes to a provider. Write "- Answer: ja", "nein" or "kein KI-Schritt" under "${KI_KOPF.en}" once somebody has decided.`,
        `KI über einen Anbieter: der Plan gibt keine klare Antwort, also gilt „nein“: nichts geht an einen Anbieter. Schreib „- Antwort: ja“, „nein“ oder „kein KI-Schritt“ unter „${KI_KOPF.de}“, sobald es jemand entschieden hat.`
      ),
    ];
  }
  return [
    {
      ja: t("AI over a provider: yes. If a device computes over one, the app gives it contents.", "KI über einen Anbieter: ja. Rechnet ein Gerät über einen, gibt die App ihm Inhalte."),
      nein: t(
        "AI over a provider: no. If a device computes over one, the app sends it nothing: fields are filled in by hand, and no flow with an AI step starts.",
        "KI über einen Anbieter: nein. Rechnet ein Gerät über einen, schickt die App ihm nichts: Felder werden von Hand ausgefüllt, und kein Flow mit KI-Schritt startet."
      ),
      "kein KI-Schritt": t(
        `AI over a provider: no step of this app needs AI. If a device computes over one, nothing goes there from Arasul ${IM_HAUS_AB} on; an older device still lets it write the closing sentence of every flow.`,
        `KI über einen Anbieter: kein Schritt dieser App braucht eine KI. Rechnet ein Gerät über einen, geht ab Arasul ${IM_HAUS_AB} nichts an ihn; ein älteres lässt ihn den Schlusssatz jedes Flows schreiben.`
      ),
    }[plan.antwort],
  ];
}

/** Jede Quelldatei unter `dir`, ohne Tests und Abhängigkeiten. */
function quellen(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (["node_modules", "test", "probe", "daten"].includes(e.name)) return [];
    const pfad = join(dir, e.name);
    return e.isDirectory() ? quellen(pfad) : /\.(?:mjs|js)$/.test(e.name) ? [pfad] : [];
  });
}

/** Die Formate von `ausgabe`, bei denen das Gerät ein Dokument schreibt: Text und Prüfung kommen vom Modell. */
const DOKUMENTE = ["markdown", "pdf", "docx"];

/** Die Zeilen unter einem Schlüssel ganz links im Kopf, mit dem, was hinter ihm auf seiner Zeile steht. */
function unter(kopf, schluessel) {
  const zeilen = kopf.split("\n").map((z) => z.replace(/\s+#.*$/, ""));
  const ab = zeilen.findIndex((z) => z.startsWith(`${schluessel}:`));
  if (ab < 0) return null;
  const bis = zeilen.findIndex((z, i) => i > ab && /^[^\s#-]/.test(z));
  return { hier: zeilen[ab].slice(schluessel.length + 1).trim(), zeilen: zeilen.slice(ab + 1, bis < 0 ? undefined : bis) };
}

/**
 * Braucht dieser Flow am Gerät ein Modell? Die Regel steht im Kontrakt unter `ki.regeln`: er nennt keine
 * `schritte`, ein Schritt geht an eine Rolle, oder er verlangt ein Dokument. Was sich nicht lesen lässt,
 * gilt als Ja: ein Flow, der wartet, obwohl das Gerät ihn abgebrochen hat, wäre der teurere Irrtum.
 */
export function flowBrauchtKi(text) {
  const kopf = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1].replace(/\r/g, "");
  if (!kopf) return true;
  const ausgabe = unter(kopf, "ausgabe");
  const format = /\bformat:\s*["']?(\w+)/.exec([ausgabe?.hier ?? "", ...(ausgabe?.zeilen ?? [])].join("\n"))?.[1];
  if (DOKUMENTE.includes(format)) return true;
  const zeilen = unter(kopf, "schritte")?.zeilen ?? [];
  const einzug = /^( *)- /.exec(zeilen.find((z) => /^ *- /.test(z)) ?? "")?.[1];
  if (einzug === undefined) return true;
  const schritte = zeilen.filter((z) => z.startsWith(`${einzug}- `)).length;
  // Nur der Schlüssel des Schritts selbst: auch ein Parameter kann `typ` heißen, der steht tiefer.
  const werkzeuge = zeilen.filter((z) => new RegExp(`^${einzug}(?:- |  )typ:\\s*["']?werkzeug["']?\\s*$`).test(z)).length;
  return werkzeuge !== schritte;
}

/**
 * Wo in dieser App ein Modell arbeitet: `{ flows, mitKi, direkt }`. `flows` sind alle Dateien unter
 * `flows/`: ein Modell am Gerät schreibt jedem Lauf den Schlusssatz. `mitKi` sind die, die ohne eines
 * nicht laufen; `direkt` die Quelldateien, die ein Dokument oder eine Frage selbst an eines geben.
 */
export function kiStellen(dir) {
  const flowOrdner = join(dir, "flows");
  const flows = existsSync(flowOrdner) ? readdirSync(flowOrdner).filter((n) => n.endsWith(".md")).map((n) => n.replace(/\.md$/, "")) : [];
  return {
    flows,
    mitKi: flows.filter((name) => flowBrauchtKi(readFileSync(join(flowOrdner, `${name}.md`), "utf8"))),
    direkt: quellen(join(dir, "backend"))
      .filter((pfad) => !pfad.endsWith(join("backend", "arasul.mjs")) && /\.(?:auslesen|fragen)\(\s*\{/.test(readFileSync(pfad, "utf8")))
      .map((pfad) => pfad.slice(dir.length + 1).split("\\").join("/")),
  };
}

/**
 * Was am Paket nicht zu einem Gerät mit Anbieter passt. Lokal, ohne KI und an einem Gerät, das
 * nichts dazu sagt, hält nichts an. „Kein KI-Schritt“ im Plan gilt nur, solange es stimmt: braucht
 * ein Flow oder eine Quelldatei doch ein Modell, hält es an. Der Schlusssatz einer reinen Freigabe
 * hält nicht an, `schlusssatzHinaus` nennt ihn. Schickt das Gerät dabei nichts hinaus
 * (`ohneSchrittImHaus`), hält eine App ohne KI-Schritt bei keiner Antwort an, auch ohne eine.
 */
export function kiFindings(contract, dir) {
  const stand = kiStand(contract);
  if (stand?.art !== "extern") return [];
  const { flows, mitKi, direkt } = kiStellen(dir);
  if (!flows.length && !direkt.length) return [];
  const imHaus = ohneSchrittImHaus(contract);
  if (imHaus && !mitKi.length && !direkt.length) return [];
  const antwort = kiDerApp(dir);
  if (antwort === "ja" || (antwort === "kein KI-Schritt" && !mitKi.length && !direkt.length)) return [];
  const wer = stand.anbieter ?? t("a provider", "einen Anbieter");
  const weg = t(
    `Ask the human, write the answer under "${KI_KOPF.en}" into the plan and run --plan-aktiv.`,
    `Frag den Menschen, schreib die Antwort unter „${KI_KOPF.de}“ in den Plan und ruf --plan-aktiv auf.`
  );
  // Die Namen stehen vorn: der kurze Bericht kürzt einen langen Befund hinten.
  const wo = [...mitKi.map((name) => t(`flow ${name}`, `Flow ${name}`)), ...direkt].join(", ");
  if (antwort === "nein") {
    const still = imHaus
      ? t(`This would stand still here: ${wo}.`, `Hier stünde still: ${wo}.`)
      : t("The app would read nothing here and start no flow.", "Die App läse hier nichts und startete keinen Flow.");
    // Eine App ohne KI-Schritt hält nur am älteren Gerät an: dann ist das Update der einfachere Weg.
    const ausweg = wo
      ? t("Either it goes onto a device with its own AI, or somebody decides anew.", "Entweder kommt sie auf ein Gerät mit eigener KI, oder jemand entscheidet neu.")
      : t(`Update the device: from Arasul ${IM_HAUS_AB} on its flows send the provider nothing. Or somebody decides anew.`, `Das Gerät aktualisieren: ab Arasul ${IM_HAUS_AB} schicken ihre Flows dem Anbieter nichts. Oder jemand entscheidet neu.`);
    return [
      t(
        `This device computes over ${wer}, and the plan says no contents may go there. ${still} ${ausweg} ${weg}`,
        `Dieses Gerät rechnet über ${wer}, und der Plan sagt, dass keine Inhalte dorthin dürfen. ${still} ${ausweg} ${weg}`
      ),
    ];
  }
  if (antwort === "kein KI-Schritt") {
    return [
      t(
        `Needs AI, but the plan says "no AI step": ${wo}. Contents would go to ${wer}. ${weg}`,
        `Braucht eine KI, der Plan sagt aber „kein KI-Schritt“: ${wo}. Inhalte gingen an ${wer}. ${weg}`
      ),
    ];
  }
  return [
    t(
      `This device computes over ${wer}, and nobody has said yet whether contents of this app may go there. ${weg}`,
      `Dieses Gerät rechnet über ${wer}, und noch hat niemand gesagt, ob Inhalte dieser App dorthin gehen dürfen. ${weg}`
    ),
  ];
}

/**
 * Was an einem Gerät mit Anbieter auch ohne KI-Schritt hinausgeht, in einem Satz, oder `null`.
 *
 * Ab Arasul 0.15.1 nichts (`ohneSchrittImHaus`). Davor, nachgelesen am 01.01.2027 an 0.12.3: nach dem
 * letzten Schritt schreibt das Modell den Schlusssatz jedes Flows, auch einer reinen Freigabe. Dafür
 * bekommt es den Rumpf des Flows, die Angaben des Laufs und die Ausgaben der Schritte. Das hält nichts an, aber der Mensch soll es vorher lesen. Sagt der Plan
 * „nein“, kommt die App gar nicht erst auf so ein Gerät.
 */
export function schlusssatzHinaus(contract, dir) {
  const stand = kiStand(contract);
  if (stand?.art !== "extern" || ohneSchrittImHaus(contract) || kiDerApp(dir) === "nein") return null;
  const { flows, mitKi } = kiStellen(dir);
  const ohneSchritt = flows.filter((name) => !mitKi.includes(name));
  if (!ohneSchritt.length) return null;
  const wer = stand.anbieter ?? t("the provider", "der Anbieter");
  return t(
    `Contents leave the device without an AI step too: ${ohneSchritt.join(", ")}. ${wer} writes the closing sentence from the flow's details and the results of its steps, such as who decided. From Arasul ${IM_HAUS_AB} on this falls away. Not wanted until then: answer "nein" in the plan.`,
    `Auch ohne KI-Schritt geht etwas hinaus: ${ohneSchritt.join(", ")}. Den Schlusssatz schreibt ${wer} aus den Angaben und Ergebnissen des Flows, etwa wer entschieden hat. Ab Arasul ${IM_HAUS_AB} entfällt das. Soll es bis dahin nicht sein: Antwort „nein“ im Plan.`
  );
}

/**
 * Was man vor dem Einspielen wissen sollte und was nichts anhält. Je Satz ein Hinweis: der kurze Bericht
 * kürzt einen langen, und dann fehlte der Name des Flows.
 */
export function kiHints(contract, dir) {
  const stand = kiStand(contract);
  if (!stand || stand.art === "lokal") return [];
  const { flows, mitKi, direkt } = kiStellen(dir);
  if (!flows.length && !direkt.length) return [];
  if (stand.art === "extern") return [kiSatz(stand), schlusssatzHinaus(contract, dir)].filter(Boolean);
  // Ein Gerät, das `flows_ohne_ki` nicht nennt, bricht ohne KI jeden Lauf ab.
  const steht = stand.flowsOhneKi ? mitKi : flows;
  const laeuft = flows.filter((name) => !steht.includes(name));
  return [
    kiSatz(stand),
    laeuft.length
      ? t(
          `Without AI these flows run to the end: ${laeuft.join(", ")}. The closing sentence is missing there, the result is what the steps return.`,
          `Ohne KI bis zum Ende laufen: ${laeuft.join(", ")}. Den Schlusssatz schreibt dort niemand, das Ergebnis ist die Ausgabe der Schritte.`
        )
      : null,
    steht.length
      ? t(
          `These flows do not start here until the administrator has set up an AI: ${steht.join(", ")}. A case that is submitted there goes back into work, with everything in it.`,
          `Erst mit einer KI, die der Administrator einrichtet, starten: ${steht.join(", ")}. Ein dort eingereichter Vorgang geht zurück in Arbeit, mit allem, was darin steht.`
        )
      : null,
    steht.some((name) => !mitKi.includes(name))
      ? t(
          "A newer version of Arasul also runs approvals without AI: update the device, then this falls away for every flow without an AI step.",
          "Eine neuere Fassung von Arasul holt Freigaben auch ohne KI ein: nach einem Update des Geräts entfällt das für jeden Flow ohne KI-Schritt."
        )
      : null,
  ].filter(Boolean);
}
