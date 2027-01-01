/**
 * Wer eine Stufe entscheidet: was das Prozessblatt sagt, was der Plan daraus macht, und was die App am Gerät
 * nennt (`ENTSCHEIDER` in `backend/kern/weiter.mjs`).
 *
 * Nennt das Blatt eine Person („die Leiterin Technik“, „Frau Brückner“) oder eine Rolle („eine Technikerin (Frau
 * Graf oder Frau Ilić)“), darf am Gerät nicht jeder Administrator oder jeder mit Zugang entscheiden: dann stimmte
 * die Technikerin einem Kostenvoranschlag zu, den nur die Leiterin Technik freigeben soll (Fremdtests 11 und 12
 * nach K37, Runde 4). `entscheiderFunde` sagt je Stufe, wo Plan oder App weiter fassen als das Blatt, und was zu
 * tun ist; `process.mjs --check`, `app.mjs --plan-aktiv`, `--formular`, `--build` und `--check` halten daran an.
 *
 * `kontenZuordnen` setzt bei `--new --prozess --device` das Konto ohne Rückfrage, wenn es am Gerät genau eines
 * zu dem Namen aus dem Blatt gibt.
 */

import { existsSync } from "node:fs";
import { join } from "node:path";
import { t } from "./i18n.mjs";
import { conditionalFlowName } from "./felder.mjs";
import { firstClause, isOutside, kontoForm, nameDoppelt, namenAusBlatt, sheetDecisions } from "./process.mjs";

export { kontoForm, namenAusBlatt };

/** Was die Zeile einer Stufe im Plan nach „Konten am Gerät:“ sagt. */
export function antwortLesen(roh) {
  const antwort = String(roh ?? "")
    .replace(/\.\s+(?:Frage für|Question for) \/app:.*$/i, "")
    .replace(/\.\s+(?:Vorschlag aus dem Blatt|Proposal from the sheet):.*$/i, "")
    .replace(/\s*\((?:fragt|asks)[^)]*\)\s*$/i, "")
    .replace(/^(?:Annahme|Assumption):\s*/i, "")
    .replace(/[.\s]+$/, "")
    .trim();
  if (/^(?:offen|open)\b/i.test(antwort)) return { art: "offen", antwort };
  if (/^(?:alle|jeder|jede|all|everybody|anyone)\b/i.test(antwort)) return { art: "alle", antwort };
  if (/^(?:admin|administrator(?:en)?|die administratoren|the administrators)$/i.test(antwort)) return { art: "admin", antwort };
  const konten = antwort
    .replace(/\([^)]*\)/g, " ")
    .split(/\s*[,;]\s*|\s+(?:und|oder|and|or)\s+/)
    .map((x) => x.trim().replace(/^[„"']|[“"']$/g, ""))
    .filter((x) => /^[A-Za-z0-9._@-]{1,100}$/.test(x));
  // „kowalczyk. Nicht admin oder alle.“ gab das Konto „alle“, und jeder hätte entschieden (Fremdtest 13 nach K38, Runde 2): ein
  // Wort, das kein Konto ist, oder Text mitten in der Zeile macht sie unlesbar, und der Plan hält an.
  const keinKonto = /(?:^|[\s,;.(])(?:alle|jeder|jede|jedem|everybody|anyone|all|admin|administrator(?:en|s)?|nicht|not|offen|open|frage|question)(?=$|[\s,;.)])/i;
  const ohneHinweis = antwort.replace(/\([^)]*\)/g, " ");
  if (keinKonto.test(ohneHinweis)) return { art: "unlesbar", antwort };
  return konten.length ? { art: "konten", antwort, konten } : { art: "unlesbar", antwort };
}

/** Je Stufe die Antwort aus dem Plan: Zeilen „- Nach Schritt N, <Stufe>: … Konten am Gerät: <Antwort>“. */
export function planEntscheider(planText) {
  const je = new Map();
  for (const m of String(planText ?? "").matchAll(/^- (?:Nach Schritt|After step) \d+, ([^:\n]+?): .*?(?:Konten am Gerät|accounts on the device): (.+?)\s*$/gim)) {
    je.set(m[1].trim(), antwortLesen(m[2]));
  }
  return je;
}

/** Der Flow einer Stufe in der gebauten App: ihr eigener, wenn es ihn gibt, sonst `freigabe`. */
export function flowDerStufeIn(appDir, stufe) {
  const bedingt = conditionalFlowName(stufe);
  return appDir && existsSync(join(appDir, "flows", `${bedingt}.md`)) ? bedingt : "freigabe";
}

/** Je Flow, was `ENTSCHEIDER` in `kern/weiter.mjs` nennt: `null` (jeder), `admin` oder die Konten. */
export function weiterEntscheider(weiterText) {
  const je = new Map();
  const block = String(weiterText ?? "").match(/^export const ENTSCHEIDER = \{\n([\s\S]*?)^\};/m)?.[1] ?? "";
  for (const m of block.matchAll(/^ {2}([A-Za-z0-9_]+): ([^\n]*?),(?: \/\/[^\n]*)?$/gm)) {
    const code = m[2].trim();
    if (code === "null") je.set(m[1], { art: "alle" });
    else if (/rolle:\s*["']admin["']/.test(code)) je.set(m[1], { art: "admin" });
    else {
      const konten = [...code.matchAll(/"([^"]+)"/g)].map((x) => x[1]);
      je.set(m[1], konten.length ? { art: "konten", konten } : { art: "unlesbar" });
    }
  }
  return je;
}

/** Sagt das Blatt selbst, dass die Administratoren entscheiden? Dann ist „admin“ die Antwort, nicht zu weit. */
const nenntAdmins = (wer) => /\badministrator\w*|\bIT[- ](?:Abteilung|Leitung)\b/i.test(String(wer ?? "").replace(/\b(?:Frau|Herrn?)\s+\S+/g, ""));

/** Die Stufen aus dem Blatt, die eine Person oder Rolle im Haus entscheidet. */
function stufenImHaus(sheet) {
  return sheetDecisions(sheet).filter((e) => e.entscheider && !isOutside(e.wer) && !nenntAdmins(e.wer));
}

function vorschlagText(e, sheet) {
  const namen = namenAusBlatt(e.wer);
  // Heißen zwei im Blatt so („Frau Albers“ und „Herr Albers senior“), wäre „albers“ vielleicht das Konto der anderen.
  if (namen.some((n) => nameDoppelt(sheet, n))) return null;
  return namen.length ? namen.map(kontoForm).filter(Boolean).join(", ") : null;
}

/**
 * Wo Plan oder App eine Stufe weiter fassen als das Blatt. `streng`: der Plan ist aktiv oder die App gebaut, dann
 * hält auch „offen“ an (bis der Plan die Konten nennt, entscheidet jeder mit Zugang). Zurück: `{ stufe, stufen, text }`
 * je Fund, `stufen` nur bei einem Hinweis (`hinweis: true`), der nicht anhält.
 */
export function entscheiderFunde(sheet, { planText = null, weiterText = null, appDir = null, streng = false, aufruf = null } = {}) {
  if (!sheet) return [];
  const plan = planText ? planEntscheider(planText) : new Map();
  const app = weiterText ? weiterEntscheider(weiterText) : null;
  const weiter = aufruf ?? t("then --plan-aktiv again (once the plan is active: --formular)", "dann noch einmal --plan-aktiv (ist der Plan schon aktiv: --formular)");
  const funde = [];
  for (const e of stufenImHaus(sheet)) {
    const person = e.entscheider.art === "person";
    const wer = firstClause(e.wer).replace(/\s+/g, " ");
    const vorschlag = vorschlagText(e, sheet);
    const wasTun = person
      ? t(
          `Write the account of this one person into the line of "${e.stufe}" in the plan ("accounts on the device: <account>"${vorschlag ? `, e.g. "accounts on the device: Assumption: ${vorschlag}"` : ""}); if the house does not know the name yet, as an assumption the administrator confirms on the device`,
          `Schreib das Konto dieser einen Person in die Zeile von „${e.stufe}“ im Plan („Konten am Gerät: <konto>“${vorschlag ? `, etwa „Konten am Gerät: Annahme: ${vorschlag}“` : ""}); kennt das Haus den Namen noch nicht, als Annahme, die der Administrator am Gerät bestätigt`
        )
      : t(
          `Write the accounts of exactly those who have this role into the line of "${e.stufe}" in the plan, with commas ("accounts on the device: <account>, <account>"${vorschlag ? `, e.g. "accounts on the device: Assumption: ${vorschlag}"` : ""}); if the house does not know the names yet, as an assumption the administrator confirms on the device`,
          `Schreib die Konten genau derer, die diese Rolle haben, mit Komma in die Zeile von „${e.stufe}“ im Plan („Konten am Gerät: <konto>, <konto>“${vorschlag ? `, etwa „Konten am Gerät: Annahme: ${vorschlag}“` : ""}); kennt das Haus die Namen noch nicht, als Annahme, die der Administrator am Gerät bestätigt`
        );
    const blatt = person
      ? t(`according to the process sheet ${wer} decides it, one person`, `laut Prozessblatt entscheidet sie ${wer}, eine Person`)
      : t(`according to the process sheet ${wer} decides it, a role`, `laut Prozessblatt entscheidet sie ${wer}, eine Rolle`);
    const p = plan.get(e.stufe);
    if (p && (p.art === "admin" || p.art === "alle" || p.art === "unlesbar" || (p.art === "offen" && streng))) {
      const weit = {
        admin: t(`the plan gives it to "admin", so every administrator on the device decides it`, `der Plan gibt sie „admin“, also entscheidet jeder Administrator am Gerät`),
        alle: t(`the plan gives it to "alle", so everybody the app is released to decides it`, `der Plan gibt sie „alle“, also entscheidet jeder, dem die App freigegeben ist`),
        unlesbar: t(`the plan's line does not say clearly which accounts ("${p.antwort}"); behind "accounts on the device:" stand only account names, with commas`, `die Zeile im Plan sagt nicht eindeutig, welche Konten („${p.antwort}“); hinter „Konten am Gerät:“ stehen nur Kontonamen, mit Komma`),
        offen: t(`the plan still says "open", and until it names the accounts everybody the app is released to decides it`, `im Plan steht noch „offen“, und bis er die Konten nennt, entscheidet jeder, dem die App freigegeben ist`),
      }[p.art];
      funde.push({ stufe: e.stufe, text: t(`Stage "${e.stufe}": ${blatt}, but ${weit}. ${wasTun}; ${weiter}.`, `Stufe „${e.stufe}“: ${blatt}, aber ${weit}. ${wasTun}; ${weiter}.`) });
      continue;
    }
    if (p?.art === "offen") {
      funde.push({ stufe: e.stufe, hinweis: true, text: t(`Stage "${e.stufe}": ${blatt}; the plan does not name the account yet. Ask the interview${vorschlag ? ` (proposal from the sheet: ${vorschlag})` : ""}.`, `Stufe „${e.stufe}“: ${blatt}; der Plan nennt das Konto noch nicht. Frag es im Interview${vorschlag ? ` (Vorschlag aus dem Blatt: ${vorschlag})` : ""}.`) });
      continue;
    }
    if (!app || !streng) continue;
    const flow = flowDerStufeIn(appDir, e.stufe);
    const a = app.get(flow);
    if (a && (a.art === "admin" || a.art === "alle")) {
      const weit =
        a.art === "admin"
          ? t(`the app gives it to the administrators (ENTSCHEIDER, ${flow}: { rolle: "admin" } in backend/kern/weiter.mjs)`, `die App gibt sie den Administratoren (ENTSCHEIDER, ${flow}: { rolle: "admin" } in backend/kern/weiter.mjs)`)
          : t(`the app gives it to everybody with access (ENTSCHEIDER, ${flow}: null in backend/kern/weiter.mjs)`, `die App gibt sie jedem mit Zugang (ENTSCHEIDER, ${flow}: null in backend/kern/weiter.mjs)`);
      const quelle =
        p?.art === "konten"
          ? t(`The plan names ${p.konten.join(", ")}: node .ara/tools/app.mjs --app <app> --formular writes it into the app again.`, `Der Plan nennt ${p.konten.join(", ")}: node .ara/tools/app.mjs --app <app> --formular schreibt es wieder in die App.`)
          : t(`${wasTun}; then --formular writes it into the app.`, `${wasTun}; dann schreibt --formular es in die App.`);
      funde.push({ stufe: e.stufe, text: t(`Stage "${e.stufe}": ${blatt}, but ${weit}. ${quelle}`, `Stufe „${e.stufe}“: ${blatt}, aber ${weit}. ${quelle}`) });
    }
  }
  return funde;
}

/**
 * Die Konten am Gerät zu den Namen aus dem Blatt, für `--new --prozess --device`. Ein Name gilt als eindeutig, wenn
 * genau ein Konto ihn als Kontonamen trägt (ganz, oder als Teil wie „s.brueckner“) oder als Nachnamen im
 * angezeigten Namen. Zurück je Stufe `{ konten, warum }` bei Eindeutigkeit, sonst `{ offen: <Satz> }`.
 */
export function kontenZuordnen(sheet, konten) {
  const liste = (konten ?? []).map((k) => ({ name: String(k.name ?? ""), anzeige: String(k.anzeige ?? "") })).filter((k) => k.name);
  const je = new Map();
  for (const e of stufenImHaus(sheet)) {
    const namen = namenAusBlatt(e.wer);
    if (!namen.length) {
      je.set(e.stufe, { offen: t(`the sheet names no person by name (${firstClause(e.wer)})`, `das Blatt nennt niemanden mit Namen (${firstClause(e.wer)})`) });
      continue;
    }
    // Eine Person laut Blatt mit zwei Namen ist keine eindeutige Zuordnung.
    if (e.entscheider.art === "person" && namen.length > 1) {
      je.set(e.stufe, { offen: t(`the sheet names one person and several names (${namen.join(", ")})`, `das Blatt nennt eine Person und mehrere Namen (${namen.join(", ")})`) });
      continue;
    }
    const doppelt = namen.find((n) => nameDoppelt(sheet, n));
    if (doppelt) {
      je.set(e.stufe, { offen: t(`two people in the sheet are called ${doppelt}; ask which account belongs to ${firstClause(e.wer)}`, `im Blatt heißen zwei Personen ${doppelt}; frag, welches Konto zu ${firstClause(e.wer)} gehört`) });
      continue;
    }
    const gefunden = [];
    let offen = null;
    for (const name of namen) {
      const form = kontoForm(name);
      const treffer = liste.filter((k) => {
        const kn = kontoForm(k.name);
        const teile = kn.split(/[._@-]+/);
        const anzeige = String(k.anzeige).split(/\s+/).map(kontoForm);
        return kn === form || teile.includes(form) || anzeige.includes(form);
      });
      if (treffer.length === 1) gefunden.push(treffer[0].name);
      else {
        offen = treffer.length
          ? t(`"${name}" fits several accounts on the device (${treffer.map((k) => k.name).join(", ")})`, `„${name}“ passt zu mehreren Konten am Gerät (${treffer.map((k) => k.name).join(", ")})`)
          : t(`no account on the device fits "${name}"`, `zu „${name}“ passt kein Konto am Gerät`);
        break;
      }
    }
    je.set(e.stufe, offen ? { offen } : { konten: gefunden, warum: namen.join(", ") });
  }
  return je;
}

/** Setzt im frisch geschriebenen Plan je eindeutiger Stufe die Konten ein, ohne Rückfrage. Zurück: Text und Sätze. */
export function kontenInPlan(planText, zuordnung) {
  const saetze = [];
  const text = String(planText).replace(/^(- (?:Nach Schritt|After step) \d+, ([^:\n]+?): .*?)((?:Konten am Gerät|accounts on the device): )(?:offen|open)\b.*$/gim, (ganz, kopf, stufe, marke) => {
    const z = zuordnung.get(stufe.trim());
    if (!z) return ganz;
    if (z.konten) {
      saetze.push(t(`${stufe.trim()}: decides on the device as ${z.konten.join(", ")} (the only account to ${z.warum}).`, `${stufe.trim()}: entscheidet am Gerät als ${z.konten.join(", ")} (das einzige Konto zu ${z.warum}).`));
      return `${kopf}${marke}${z.konten.join(", ")} (${t(`from the device: the only account to ${z.warum}`, `vom Gerät: das einzige Konto zu ${z.warum}`)})`;
    }
    saetze.push(t(`${stufe.trim()}: account stays open, ${z.offen}; the interview asks.`, `${stufe.trim()}: Konto bleibt offen, ${z.offen}; das Interview fragt.`));
    return ganz;
  });
  return { text, saetze };
}
