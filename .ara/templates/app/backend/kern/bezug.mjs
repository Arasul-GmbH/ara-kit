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

const FELD = /angaben\.([A-Za-z0-9_]+)/g;

export function stufenBezug({ weiter = null, wartetAuf = {}, beiNein = {}, felder = [], sicht = {}, eilig = {}, klaerung = {} } = {}) {
  const eingeschraenkt = new Set(Object.keys(sicht ?? {}));
  const je = new Map();
  const bedingung = new Set();
  const dazu = (flow, namen) => {
    for (const name of namen) {
      if (!eingeschraenkt.has(name)) continue;
      if (!je.has(flow)) je.set(flow, new Set());
      je.get(flow).add(name);
    }
  };
  // Je Zeile eine Bedingung: was sie liest, ist der Grund der Stufe, die sie zurückgibt.
  for (const zeile of String(weiter ?? "").split("\n")) {
    const m = /\breturn\s+"([a-z0-9_]+)"/.exec(zeile);
    if (!m || !/\bif\s*\(/.test(zeile)) continue;
    const gelesen = [...zeile.matchAll(FELD)].map((x) => x[1]);
    for (const name of gelesen) bedingung.add(name);
    dazu(m[1], gelesen);
  }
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
  return {
    /** Die eingeschränkten Felder, auf die sich die Stufe `flow` bezieht; leer, wenn sie jeder sehen darf. */
    felderDerStufe: (flow) => (flow ? [...(je.get(stammVon(flow)) ?? [])] : []),
    /** Ob in dieser Stufe entsteht, was nicht jeder sieht. */
    eingeschraenkt: (flow) => Boolean(flow) && (je.get(stammVon(flow))?.size ?? 0) > 0,
    /** Die Felder, an denen eine Bedingung hängt, eingeschränkt oder nicht. */
    bedingungsFelder: [...bedingung],
    /** Alle eingeschränkten Felder, auf die sich irgendeine Stufe bezieht. */
    alle: [...new Set([...je.values()].flatMap((s) => [...s]))],
  };
}

/**
 * Erwähnt ein Text ein eingeschränktes Feld? Seine Bezeichnung („Schadenswert“) oder seinen Wert an diesem Vorgang
 * („800 Euro“ bei 80000 Cent). Zurück kommen die Namen der erwähnten Felder.
 */
export function erwaehnteFelder(text, { felder = [], sicht = {}, angaben = {} } = {}) {
  const satz = ` ${String(text ?? "").toLowerCase()} `;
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
  return treffer;
}
