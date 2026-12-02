/**
 * Fassung und Leitung beim Einspielen einer App.
 *
 * Zwei Dinge, die eine Schleife ohne Menschen sonst anhalten (J47, Lauf 1 am 02.12.2026):
 *
 * 1. **Eine Fassung, die live schon läuft.** Das Gerät nimmt dieselbe Nummer nicht noch einmal,
 *    weil die Dateien je Fassung liegen und sonst die Seite getauscht würde, mit der die
 *    Belegschaft gerade arbeitet. `--check` sagte bis Kit 0.95.0 dazu „nichts hält an“, und erst das
 *    Einspielen scheiterte. Jetzt sagt es `--check` vorher, mit der nächsten Nummer.
 * 2. **Ein Abbruch der Leitung.** Über WLAN bricht ein Paket von einigen hundert KB manchmal ab
 *    (`EPIPE`, `ECONNRESET`). Ein zweiter Versuch geht meist durch; scheitert auch er, sagt das Kit
 *    das in einem Satz, den ein Mensch versteht.
 */

import { NETZABBRUCH } from "./arasul.mjs";
import { t } from "./i18n.mjs";

/** Die nächste Fassung: die letzte Zahl um eins höher, `3.2.1` wird `3.2.2`. Ohne Zahl am Ende `null`. */
export function naechsteFassung(version) {
  const text = String(version ?? "");
  const treffer = text.match(/^(.*?)(\d+)([^\d]*)$/);
  if (!treffer) return null;
  return `${treffer[1]}${Number(treffer[2]) + 1}${treffer[3]}`;
}

/**
 * Hält diese Fassung an, weil sie am Gerät schon live ist? Dann ein Satz mit dem Weg heraus,
 * sonst `null`. `live` ist die Fassung im Livestand des Geräts oder `null`, `datei` der Ort der
 * Nummer, den ein Mensch ändert.
 */
export function liveKonflikt({ id, version, live, place, datei }) {
  if (!live || !version || String(live) !== String(version)) return null;
  const naechste = naechsteFassung(version);
  const wo = datei ? ` in ${datei}` : "";
  return t(
    `Version ${version} of ${id} already runs live on ${place}, the device does not take the same number again. Raise the version${naechste ? `: "version": "${naechste}"` : ""}${wo}, then build again and check.`,
    `Fassung ${version} von ${id} läuft auf ${place} schon live, dieselbe Nummer nimmt das Gerät nicht noch einmal. Fassung hochzählen${naechste ? `: "version": "${naechste}"` : ""}${wo}, dann neu bauen und prüfen.`
  );
}

/** Der Satz, wenn die Leitung auch beim zweiten Versuch abbricht. Welches Gerät, sagt die Zeile davor. */
export function netzSatz() {
  return t("Network to the device interrupted, try again.", "Netz zum Gerät unterbrochen, noch einmal versuchen.");
}

/** War das ein Abbruch der Leitung, keine Absage des Geräts? */
export function istNetzabbruch(error) {
  return Boolean(error && NETZABBRUCH.has(error.code));
}

/**
 * Ruft `aufruf` und bei einem Abbruch der Leitung genau ein zweites Mal. Jeder andere Fehler geht
 * unverändert weiter, eine Antwort des Geräts (auch eine Absage) ebenso. `meldung` erfährt den
 * zweiten Versuch, damit er auf dem Schirm steht.
 */
export async function einmalWiederholen(aufruf, { warte = 3_000, meldung = () => {} } = {}) {
  try {
    return await aufruf();
  } catch (error) {
    if (!istNetzabbruch(error)) throw error;
    meldung(error);
    await new Promise((weiter) => setTimeout(weiter, warte));
    return aufruf();
  }
}
