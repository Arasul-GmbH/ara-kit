/**
 * Wer eine App sehen darf, und warum ein Lauf mit Freigabe zwei davon braucht.
 *
 * **Die Regel gehört dem Gerät** (`docs/features/FLOWS.md` des Geräts, Abschnitt zu den Freigaben):
 * eine frisch eingespielte App ist niemandem freigegeben, und wer einen Vorgang einreicht, entscheidet
 * ihn nie selbst. Ein Lauf mit Freigabe braucht darum mindestens zwei Konten mit Zugang. Fehlt das,
 * weist das Gerät den Start mit 400 ab (»kein aktives Konto, dem die App … freigegeben ist« oder
 * »der Kreis ist leer«). Das Kit sagt es vorher, damit die erste App nicht an
 * »Das Gerät hat die Anfrage abgelehnt« steht. Die Zahl zwei steht hier als Hinweis, nicht als Wert
 * des Produkts: das Gerät entscheidet, das Kit zählt nur mit.
 *
 * Es bleibt ein Hinweis und hält nie an: ein Gerät kann die Konten später bekommen, und manche Apps
 * schicken ihre Freigaben an eine benannte Person.
 *
 * Reine Funktionen und eine Dateiprobe, ohne Netz.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { t } from "./i18n.mjs";

/** Wie viele Konten mit Zugang ein Lauf mit Freigabe mindestens braucht. */
export const KONTEN_MINDESTENS = 2;

/** Nutzt die App Freigaben? Dann ruft einer ihrer Flows das Werkzeug `freigabe_anfordern` auf. */
export function nutztFreigaben(dir) {
  const ordner = join(dir, "flows");
  if (!existsSync(ordner)) return false;
  return readdirSync(ordner)
    .filter((name) => /\.md$/i.test(name))
    .some((name) => /^\s*werkzeug:\s*freigabe_anfordern\b/m.test(readFileSync(join(ordner, name), "utf8")));
}

/** Die Namen der Konten mit Zugang aus der Antwort der Freigaben, ohne Doppelte. */
export function kontenMitZugang(eintraege, appId) {
  const namen = new Set();
  for (const e of Array.isArray(eintraege) ? eintraege : []) {
    if (e?.app_id !== undefined && String(e.app_id) !== String(appId)) continue;
    const name = e?.username ?? e?.benutzername ?? e?.name ?? e?.benutzer_id ?? e?.user_id;
    if (name !== undefined && name !== null) namen.add(String(name));
  }
  return [...namen];
}

/**
 * Der Hinweis für `--check` und `--deploy`, oder nichts, wenn zwei Konten Zugang haben.
 *
 * `konten` sind die Namen, oder `null`, wenn das Kit sie nicht lesen konnte (keine Sitzung als
 * Administrator); dann steht der Hinweis ohne Zahl da. `shareCall` ist der Aufruf zum Freigeben.
 */
export function kreisHinweis({ konten, shareCall }) {
  if (konten && konten.length >= KONTEN_MINDESTENS) return [];
  const stand =
    konten === null
      ? t("The kit could not read who has access yet.", "Das Kit konnte nicht lesen, wer schon Zugang hat.")
      : konten.length === 0
        ? t("Nobody has access yet.", "Noch niemand hat Zugang.")
        : t(`Only ${konten.join(", ")} has access.`, `Nur ${konten.join(", ")} hat Zugang.`);
  return [
    t(
      `Hint: a run with approval needs ${KONTEN_MINDESTENS} accounts with access, and a new app is shared with nobody. ${stand} Share: ${shareCall}`,
      `Hinweis: ein Lauf mit Freigabe braucht ${KONTEN_MINDESTENS} Konten mit Zugang, eine neue App ist niemandem freigegeben. ${stand} Freigeben: ${shareCall}`
    ),
  ];
}
