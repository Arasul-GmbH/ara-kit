/**
 * Worauf sich eine Stufe bezieht, das nicht jeder sieht. Die eine Stelle dafür in dieser App (K37).
 *
 * **Eine Begründung handelt vom Betrag, über den entschieden wird.** Sagt die Geschäftsführerin „zu teuer, 520 Euro“,
 * gehört der Satz zu dem Feld, das nur Büro und Inhaber sehen; ein Zahntechniker, dem das Backend den Betrag vorenthält,
 * läse ihn sonst in der Notiz (Fremdtests 11, 12 und 14 nach K36, Runde 4). Darum hat jede Stufe ihre eingeschränkten
 * Felder, und was in ihr entsteht (Begründung, Notiz, Anhang), sieht nur, wer diese Felder sieht.
 *
 * Woraus es sich ergibt, ohne zweite Liste neben dem Code:
 *
 *   - die Bedingung, unter der die Stufe kommt (`if (…) return "<flow>";` in `weiter`, kern/weiter.mjs): die Felder darin
 *     sind das, worüber sie entscheidet;
 *   - `WARTET_AUF` an ihrer Stelle (`<flow>` oder `<flow>:<ausgang>`): was für ihre Entscheidung nachgetragen wird;
 *   - der Wert nach einem Nein (`nachNein` im Formular), wenn ihr Nein zur Klärung führt (`BEI_NEIN` „klaeren“).
 *
 * Eingeschränkt heißt: das Feld steht in `SICHT` (kern/sicht.mjs). Ein Zwilling (eilig, nach der Klärung) hat die Felder
 * seines Flows.
 *
 * **Die Felder einer Bedingung bleiben in der Klärung.** Über sie wurde entschieden; gibt es einen Wert nach dem Nein
 * („Kleinere Gutschrift“), ist er, was die Klärung ändert, nicht der Betrag davor (Fremdtest 13 nach K36, Runde 4: der
 * Schadenswert ging in der Klärung von 800 auf 100 Euro, und die Zustimmung kam nicht mehr). `bedingungsFelder` nennt sie.
 */

const FELD = /\bangaben\s*(?:\?\.|\.)\s*([A-Za-z0-9_]+)|\bangaben\s*(?:\?\.)?\s*\[\s*["'`]([A-Za-z0-9_]+)["'`]\s*\]/g;
const felderIn = (text) => [...String(text).matchAll(FELD)].map((m) => m[1] ?? m[2]);

/** Der Code ohne Kommentare; was in Anführungszeichen steht, bleibt, wie es ist. */
const ohneKommentare = (text) => String(text ?? "").replace(/("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (_, wort) => wort ?? " ");

/** Die Stelle der schließenden Klammer zu der öffnenden an `ab`. */
function klammerZu(text, ab) {
  let tiefe = 0;
  for (let i = ab; i < text.length; i += 1) {
    const c = text[i];
    if (c === '"' || c === "'" || c === "`") {
      for (i += 1; i < text.length && text[i] !== c; i += 1) if (text[i] === "\\") i += 1;
    } else if ("([{".includes(c)) tiefe += 1;
    else if (")]}".includes(c) && --tiefe === 0) return i;
  }
  return text.length - 1;
}

/**
 * Die Bedingungen in `weiter` (kern/weiter.mjs), auch von Hand geschriebene: je `return "<flow>"` der Flow, nach welchem Flow
 * und an welchem Ausgang er kommt, und die Felder, die seine Bedingung liest, auch über mehrere Zeilen, verschachtelt, oder über
 * eine Zwischengröße (`const betrag = angaben.kleinere ?? angaben.betrag`). Zurück kommt `[{ flow, nach, ausgang, felder }]`;
 * `nach` ist `null` beim Einreichen und `undefined`, wenn der Code es nicht wörtlich sagt.
 *
 * Bis K38 las die App je Zeile: eine Bedingung über zwei Zeilen hatte keine Felder, und ihr Betrag ließ sich senken.
 */
export function bedingungenLesen(weiter) {
  const text = ohneKommentare(weiter);
  // Zwischengrößen: welches Feld steckt in welchem Namen, auch über zwei Schritte.
  const namen = new Map();
  for (const m of text.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*([^;]+);/g)) namen.set(m[1], m[2]);
  for (const m of text.matchAll(/\b(?:const|let|var)\s*\{([^}]*)\}\s*=\s*angaben\b/g)) {
    for (const teil of m[1].split(",")) {
      const [, feld, als] = teil.match(/^\s*([\w$]+)\s*(?::\s*([\w$]+))?/) ?? [];
      if (feld) namen.set(als ?? feld, `angaben.${feld}`);
    }
  }
  const gelesen = (ausdruck, schon = new Set()) => {
    const felder = new Set(felderIn(ausdruck));
    for (const [name, wert] of namen) {
      if (schon.has(name) || !new RegExp(`(?<![\\w$.])${name.replace(/\$/g, "\\$")}(?![\\w$])`).test(ausdruck)) continue;
      for (const f of gelesen(wert, new Set([...schon, name]))) felder.add(f);
    }
    return [...felder];
  };
  const aus = [];
  const bloecke = [];
  let gleich = [];
  const marke = /\bif\s*\(|\belse\b|\breturn\b|[{}]|;/g;
  let davor = "";
  for (let m = marke.exec(text); m; m = marke.exec(text)) {
    if (m[0].startsWith("if")) {
      const auf = m.index + m[0].length - 1;
      const zu = klammerZu(text, auf);
      davor = text.slice(auf + 1, zu);
      gleich.push(davor);
      marke.lastIndex = zu + 1;
    } else if (m[0] === "else") {
      // Der andere Zweig hängt an denselben Feldern.
      gleich.push(davor.replace(/\b(?:nach|ausgang)\b/g, "_"));
    } else if (m[0] === "{") {
      bloecke.push(gleich);
      gleich = [];
    } else if (m[0] === "}") {
      davor = (bloecke.pop() ?? []).at(-1) ?? davor;
      gleich = [];
    } else if (m[0] === ";") gleich = [];
    else {
      const ende = text.indexOf(";", m.index) < 0 ? text.length : text.indexOf(";", m.index);
      const wert = text.slice(m.index + 6, ende);
      const bedingung = [...bloecke.flat(), ...gleich, wert].join(" && ");
      for (const f of wert.matchAll(/["'`]([a-z0-9_]+)["'`]/g)) {
        // Ein Wort, mit dem der Ausdruck nur vergleicht (`ausgang === "labor" ? …`), ist kein Flow.
        if (/[=!]=\s*$/.test(wert.slice(0, f.index))) continue;
        const nach = /\bnach\s*===?\s*(?:["'`]([a-z0-9_]+)["'`]|(null))/.exec(bedingung);
        const ausgang = /\bausgang\s*===?\s*["'`]([a-z0-9_]+)["'`]/.exec(bedingung);
        aus.push({ flow: f[1], nach: nach ? nach[1] ?? null : undefined, ausgang: ausgang?.[1] ?? null, felder: gelesen(bedingung) });
      }
      gleich = [];
      marke.lastIndex = ende + 1;
    }
  }
  return aus;
}

export function stufenBezug({ weiter = null, wartetAuf = {}, beiNein = {}, felder = [], sicht = {}, eilig = {}, klaerung = {} } = {}) {
  const eingeschraenkt = new Set(Object.keys(sicht ?? {}));
  const je = new Map();
  const bedingung = new Set();
  const jeBedingung = new Map();
  const merke = (flow, namen) => jeBedingung.set(flow, new Set([...(jeBedingung.get(flow) ?? []), ...namen]));
  // Nach welcher Stufe eine Stufe kommt (`null`: beim Einreichen), wie der Code es sagt, unabhängig von den Werten eines Falls.
  const stellen = new Map();
  const dazu = (flow, namen) => {
    for (const name of namen) {
      if (!eingeschraenkt.has(name)) continue;
      if (!je.has(flow)) je.set(flow, new Set());
      je.get(flow).add(name);
    }
  };
  // Was eine Bedingung liest, ist der Grund der Stufe, die sie zurückgibt.
  for (const { flow, nach, felder: gelesen } of bedingungenLesen(weiter)) {
    if (!stellen.has(flow)) stellen.set(flow, new Set());
    stellen.get(flow).add(nach);
    for (const name of gelesen) bedingung.add(name);
    merke(flow, gelesen);
    dazu(flow, gelesen);
  }
  // Was `weiter` sonst liest, bleibt ebenso stehen, auch wenn der Code es keiner Stufe zuordnet.
  for (const name of felderIn(ohneKommentare(weiter))) bedingung.add(name);
  for (const [stelle, namen] of Object.entries(wartetAuf ?? {})) {
    const flow = String(stelle).split(":")[0];
    for (const name of namen ?? []) bedingung.add(name);
    if (flow !== "einreichen") dazu(flow, namen ?? []);
  }
  const nachNein = (felder ?? []).filter((f) => f.nachNein).map((f) => f.name);
  for (const [flow, art] of Object.entries(beiNein ?? {})) if (art === "klaeren") dazu(flow, nachNein);
  const stamm = {
    ...Object.fromEntries(Object.entries(eilig ?? {}).map(([flow, e]) => [e?.flow, flow])),
    ...Object.fromEntries(Object.entries(klaerung ?? {}).map(([flow, zwilling]) => [zwilling, flow])),
  };
  const stammVon = (flow) => {
    const name = String(flow ?? "").replace(/^weiter:/, "");
    return stamm[name] ?? name;
  };
  const felderDerStufe = (flow) => (flow ? [...(je.get(stammVon(flow)) ?? [])] : []);
  const istZahl = (name) => ["betrag", "zahl"].includes((felder ?? []).find((f) => f.name === name)?.typ);
  return {
    /**
     * Die eingeschränkten Felder, auf die sich ein Text bezieht, der in der Stufe `flow` entsteht (Begründung, Notiz). Geht es
     * der Stufe um Beträge, zählt das nur, wenn der Text von Geld spricht (`sprichtVonGeld`): „Nur die Dichtung wechseln, Wasser
     * vorher abstellen“ liest auch der Hausmeister, der danach arbeitet (Fremdtests 11, 12 und 14 nach K38, Runde 1).
     */
    felderDesTextes: (flow, text) => felderDerStufe(flow).filter((name) => !istZahl(name) || sprichtVonGeld(text)),
    /** Die Stufen, deren Bedingung das Feld liest. */
    stufenMit: (name) => [...jeBedingung].filter(([, namen]) => namen.has(name)).map(([flow]) => flow),
    /** Kommt die Stufe `flow` gleich nach `nach` (`null`: beim Einreichen)? Sagt der Code es nicht wörtlich, dann nicht. */
    kommtNach: (flow, nach) => Boolean(stellen.get(flow)?.has(nach === null ? null : stammVon(nach))),
    /** Die Felder, an denen die Bedingung der Stufe `flow` hängt, eingeschränkt oder nicht. */
    bedingungDerStufe: (flow) => [...(jeBedingung.get(stammVon(flow)) ?? [])],
    /** Die eingeschränkten Felder, auf die sich die Stufe `flow` bezieht; leer, wenn sie jeder sehen darf. */
    felderDerStufe,
    /** Ob in dieser Stufe entsteht, was nicht jeder sieht. */
    eingeschraenkt: (flow) => Boolean(flow) && (je.get(stammVon(flow))?.size ?? 0) > 0,
    /**
     * Die Flows, nach deren Ja die Stufe `flow` kommt (`null`: beim Einreichen), oder `null`, wenn der Code es nicht wörtlich
     * sagt. Gelesen wird der Code, nicht ein Fall: nach „Kleinere Gutschrift: 250 Euro“ käme die Zustimmung nicht mehr, und das
     * Ja der Prüfung davor steht trotzdem.
     */
    davor: (flow) => {
      const aus = flow ? stellen.get(stammVon(flow)) : null;
      return aus && !aus.has(undefined) ? [...aus] : null;
    },
    /** Die Felder, an denen eine Bedingung hängt, eingeschränkt oder nicht. */
    bedingungsFelder: [...bedingung],
    /** Alle eingeschränkten Felder, auf die sich irgendeine Stufe bezieht. */
    alle: [...new Set([...je.values()].flatMap((s) => [...s]))],
  };
}

const GELDWORT = /€|%|(?<!\p{L})(?:euro?|cent|geld\p{L}*|teuer\p{L}*|teur\p{L}*|billig\p{L}*|lohnt|prozent|hälfte|drittel|kva?)(?!\p{L})|kost|preis|betrag|beträg|summe|anteil(?!\p{L}*\s+(?:der|des)(?!\p{L}))|rabatt|nachlass|günstig|budget|gutschr|erstatt|angebot|voranschlag|tausend|hundert/iu;
// „Zu viel“ allein meint den Betrag, „zu viel Spiel“ und „zu viel Druck“ die Arbeit.
const ZU_VIEL = /(?<!\p{L})[Zz]u\s+viel(?!\p{L})(?!\s+\p{Lu})/u;
// Worte, die nach Geld klingen und keines meinen: „kostenlos nacharbeiten“, „drei Hundertstel zu hoch“.
const KEIN_GELD = /(?<!\p{L})kosten(?:los|frei|neutral)\p{L}*|\p{L}*(?:hundertstel|tausendstel|zehntel)\p{L}*/giu;
// Ein Maß ist kein Betrag: „0,05 mm“, „70.000 Kilometer“, „200 x 300 cm“.
const ZAHLWERT = "\\d+(?:[.,]\\d+)*(?:[ \\u00a0\\u202f]\\d{3}(?!\\d))*";
const MASS = new RegExp(
  `(?<![\\p{L}\\d])${ZAHLWERT}(?:\\s*(?:bis|x|×|[-\u2013/])\\s*${ZAHLWERT})*[\\s-]*(?:st(?:ü|ue)ck|stk|km|kilometer|kilometern|kg|kilo|kilogramm|gramm|g|tonnen?|mm|cm|dm|m|nm|µm|meter|metern|millimeter|millimetern|zentimeter|zentimetern|qm|m²|m³|qm²|liter|litern|l|ml|bar|volt|ampere|kw|kwh|watt|ps|zoll|°\\s*c?|grad|uhr|sekunden|minuten|min|stunden|std|h|tage|tagen|wochen|monate|monaten|jahre|jahren|paletten|kartons|seiten|umdrehungen)(?![\\p{L}²³])`,
  "giu"
);
/** Eine Zahl ab 100, auch mit Punkt oder Leerzeichen als Tausendertrenner („1.400“, „2 300“), oder mit zwei Stellen nach dem Komma. */
const ZAHL = /(?<![\d.,:/+-])(?<!\d\s)(?:([1-9]\d{0,2}(?:[. \u00a0\u202f]\d{3})+|[1-9]\d{2,})(?:,\d{1,2})?|\d+,\d{2})(?![\d:/-]|[.,]\d|\s*\d)/gu;
const NUMMERIERT = /(?:^|[^\p{L}])(?:\p{L}*(?:nummer|nr|code|stand|raum|saal|zimmer|halle|klasse)\.?|patient(?:in)?|kundin|kunde|op|station|haus|wohnung|auftrag|vorgang|tour|telefon|tel\.?|durchwahl|lieferschein|seite|plz|tor|fall|akte|artikel|charge|fahrzeug|kennzeichen|laufleistung|lieferung|block|gebäude|etage|linie|platz|farbe|ral|modell|typ|serie|baujahr|maß|spalt|länge|breite|höhe|tiefe|durchmesser|radius|stärke|toleranz|januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember|seit|jahr)\s*[:#]?\s*$/iu;

/** Ein Text ohne die Worte und Maße, die nach Geld aussehen und keines meinen. */
const ohneMasse = (text) => String(text ?? "").replace(KEIN_GELD, " ").replace(MASS, " ");

/**
 * Spricht ein Text von Geld? Ein Wort dafür („teuer“, „Kosten“, „die Hälfte“), ein Betrag („1.400“, „12,50“, „750 Euro“) oder eine
 * bloße Zahl ab 100 („Reparatur ca. 2500“, „2 300 sind viel“). Nicht „Patient 4711“, „Auftrag 24-1187“, „Saal 214“, „0,05 mm“,
 * „kostenlos“ oder „Krone ist zu hoch“: solche Sätze sind die Anweisung für die, die danach arbeiten (Fremdtests 11, 13 und 15 nach
 * K38, Runde 2; 11, 14 und 15 in Runde 3).
 */
export function sprichtVonGeld(text) {
  const satz = ohneMasse(text);
  if (GELDWORT.test(satz) || ZU_VIEL.test(satz)) return true;
  for (const m of satz.matchAll(ZAHL)) {
    if (/^(?:19|20)\d{2}$/.test(m[0]) || NUMMERIERT.test(satz.slice(0, m.index))) continue;
    return true;
  }
  return false;
}

/**
 * Erwähnt ein Text ein eingeschränktes Feld? Seine Bezeichnung („Schadenswert“) oder seinen Wert an diesem Vorgang
 * („800 Euro“ bei 80000 Cent). Spricht er sonst von Geld („wir übernehmen 750 Euro“, „Kunde zahlt die Hälfte“), erwähnt er jeden eingeschränkten Betrag, auch wenn er
 * an diesem Vorgang nicht steht (Fremdtest 15 nach K38, Runde 1). Zurück kommen die Namen der erwähnten Felder.
 */
export function erwaehnteFelder(text, { felder = [], sicht = {}, angaben = {} } = {}) {
  const satz = ` ${String(text ?? "").replace(KEIN_GELD, " ").toLowerCase()} `;
  if (!satz.trim()) return [];
  const treffer = [];
  for (const name of Object.keys(sicht ?? {})) {
    const feld = (felder ?? []).find((f) => f.name === name);
    const bezeichnung = String(feld?.bezeichnung ?? "").toLowerCase().trim();
    const worte = [bezeichnung, name.replace(/_/g, " ")].filter((w) => w.length >= 4);
    if (worte.some((w) => satz.includes(w))) {
      treffer.push(name);
      continue;
    }
    const wert = angaben?.[name];
    if (wert === undefined || wert === null || wert === "") continue;
    const formen = [];
    if (feld?.typ === "betrag" && Number.isFinite(Number(wert))) {
      const cent = Math.round(Number(wert));
      const euro = Math.floor(cent / 100);
      const rest = String(cent % 100).padStart(2, "0");
      const mitPunkt = euro.toLocaleString("de-DE");
      formen.push(`${euro},${rest}`, `${mitPunkt},${rest}`, `${euro}.${rest}`);
      if (cent % 100 === 0) formen.push(String(euro), mitPunkt);
    } else {
      const roh = String(wert).toLowerCase().trim();
      if (roh.length >= 3) formen.push(roh);
    }
    // Eine Zahl zählt nur als ganze Zahl im Satz, nicht als Teil einer längeren („800“ nicht in „18000“).
    if (formen.some((form) => new RegExp(`(^|[^0-9.,])${form.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^0-9])`).test(satz))) treffer.push(name);
  }
  // Ein Geldbetrag, der an keinem dieser Felder steht: dann kann er jedes von ihnen meinen.
  if (!treffer.length && sprichtVonGeld(text)) return Object.keys(sicht ?? {}).filter((name) => (felder ?? []).find((f) => f.name === name)?.typ === "betrag");
  return treffer;
}
