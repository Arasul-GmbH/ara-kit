/**
 * Das Feld `abteilung` (Kontrakt 15): unter welcher Abteilung die App im Store des Geräts steht.
 *
 * **Was das Gerät damit tut, steht in seinem Kontrakt** (`--contract`, Regel zu `abteilung`): der
 * Store gruppiert die Apps danach, ohne das Feld steht eine App unter „Weitere“. Das Gerät liest den
 * Wert nur. Das Feld ist freiwillig, deshalb ist eine fehlende Abteilung hier ein Hinweis und nie ein
 * Befund, der anhält. Anhalten tut nur, was das Gerät abweisen würde: ein Wert über 40 Zeichen, leer,
 * mit Steuerzeichen, oder das Feld an einem Gerät vor Kontrakt 15 (das Manifest ist dort streng).
 *
 * Die Vorschläge sind Entwürfe für die Frage in `/app`, keine Liste, die das Gerät kennt: jeder kurze
 * Name geht.
 *
 * Reine Funktionen, ohne Netz und ohne Dateien.
 */
import { FELD_SEIT, geraetZuAlt } from "./felder.mjs";
import { t } from "./i18n.mjs";

export const ABTEILUNG_MAX = 40;
export const ABTEILUNG_VORSCHLAEGE = Object.freeze(["Einkauf", "Produktion", "Vertrieb", "Verwaltung"]);

/** Der Wert, wie das Gerät ihn nimmt: getrimmt. `error` sagt, warum nicht. */
export function parseAbteilung(value) {
  if (value === true || value === undefined) return { error: t("--abteilung needs a name, e.g. --abteilung Vertrieb.", "--abteilung braucht einen Namen, zum Beispiel --abteilung Vertrieb.") };
  const text = String(value).trim();
  if (!text) return { error: t("The department must not be empty.", "Die Abteilung darf nicht leer sein.") };
  if ([...text].length > ABTEILUNG_MAX) return { error: t(`The department is too long (at most ${ABTEILUNG_MAX} characters).`, `Die Abteilung ist zu lang (höchstens ${ABTEILUNG_MAX} Zeichen).`) };
  if ([...text].some((c) => c.charCodeAt(0) < 32)) return { error: t("The department must not contain control characters.", "Die Abteilung darf keine Steuerzeichen enthalten.") };
  return { abteilung: text };
}

/** Das Feld in app.json, hinter `symbol`, sonst hinter `beschreibung`, sonst am Ende. */
export function setAbteilung(manifest, abteilung) {
  const rest = Object.entries(manifest).filter(([key]) => key !== "abteilung");
  const anker = rest.some(([key]) => key === "symbol") ? "symbol" : rest.some(([key]) => key === "beschreibung") ? "beschreibung" : null;
  const out = {};
  for (const [key, value] of rest) {
    out[key] = value;
    if (key === anker) out.abteilung = abteilung;
  }
  if (!("abteilung" in out)) out.abteilung = abteilung;
  return out;
}

/** Was `--check` anhält: ein Wert, den das Gerät abwiese, und das Feld vor Kontrakt 15. */
export function abteilungFindings(manifest, deviceContract) {
  if (manifest?.abteilung === undefined) return [];
  const out = [];
  if (typeof manifest.abteilung !== "string") {
    out.push(t("`abteilung` must be a text.", "`abteilung` muss ein Text sein."));
  } else {
    const parsed = parseAbteilung(manifest.abteilung);
    if (parsed.error) out.push(parsed.error.replace(/^/, "abteilung: "));
  }
  if (geraetZuAlt("abteilung", deviceContract)) {
    out.push(
      t(
        `The manifest names \`abteilung\`, and this device carries contract ${deviceContract}: the field came with contract ${FELD_SEIT.abteilung}, and the manifest is strict, an older device refuses the package. Take the field out, or bring the device up to date.`,
        `Das Manifest nennt \`abteilung\`, und dieses Gerät trägt Kontrakt ${deviceContract}: das Feld kam mit Kontrakt ${FELD_SEIT.abteilung}, und das Manifest ist streng, ein älteres Gerät weist das Paket ab. Das Feld herausnehmen, oder das Gerät auf den neuen Stand bringen.`
      )
    );
  }
  return out;
}

/** Ein Hinweis, kein Halt: die App nennt keine Abteilung und steht im Store unter „Weitere“. */
export function abteilungHints(manifest, deviceContract) {
  if (!manifest || manifest.abteilung !== undefined) return [];
  if (geraetZuAlt("abteilung", deviceContract)) return [];
  return [
    t(
      `Department: app.json names no \`abteilung\`, so the app stands under "Weitere" in the store (.ara/knowledge/abteilung.md). It stays valid. Set one: node .ara/tools/app.mjs --app ${manifest.id ?? "<app>"} --abteilung <name>`,
      `Abteilung: app.json nennt keine \`abteilung\`, die App steht im Store unter „Weitere“ (.ara/knowledge/abteilung.de.md). Gültig bleibt sie. Eine setzen: node .ara/tools/app.mjs --app ${manifest.id ?? "<app>"} --abteilung <name>`
    ),
  ];
}
