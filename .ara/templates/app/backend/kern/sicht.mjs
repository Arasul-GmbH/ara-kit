/**
 * Wer welches Feld des Formulars sieht und ändert. Die eine Stelle dafür in dieser App.
 *
 * **Das Backend filtert, nicht nur die Oberfläche.** Was eine Person nicht sehen darf, steht in keiner Antwort an sie:
 * `angabenFuer` nimmt das Feld aus jedem Datensatz, bevor er hinausgeht, und `GET formular` sagt je Feld, ob sie es
 * sieht (`sieht`) und eintragen darf (`aendert`). Ein Feld eintragen, das sie nicht ändern darf, weist der Weg mit 403
 * ab. Was die App selbst rechnet (ob eine Stufe kommt, ob ein Fall eilig ist), liest weiter alle Angaben.
 *
 * `SICHT` nennt je Feld (sein Name aus `kern/formular.json`) die Rollen, die es sehen, und die, die es ändern; ohne
 * `aendern` ändern, die es sehen. Ein Feld, das hier fehlt, sieht und ändert jeder, dem die App freigegeben ist.
 * `ROLLEN` sagt je Rolle, wer dazugehört: `{ konten: ["name"] }` (die Namen der Konten am Gerät), `{ rolle: "admin" }`
 * (die Rolle aus der Anmeldung des Geräts), `{ alle: true }`, `{ stufe: "<flow>" }` (wer diese Stufe entscheidet, aus
 * `ENTSCHEIDER` in kern/weiter.mjs), `{ zugeordnet: true }` (mit Muster 7: wer diese Akte sieht, weil sie ihm zugeordnet ist, „die
 * Objektleitung des Objekts“, nicht wer alle sieht), oder `null`: noch offen, dann gehört niemand dazu.
 *
 * Wer jemand ist, kommt aus den Kopfzeilen, die das Gerät vor den Container setzt (`geraet.angemeldet`), nie aus der
 * Anfrage selbst. Kommt kein Name an (der Kontrakt nennt die Kopfzeile nicht, oder ohne Gerät), sieht die Person nur
 * die Felder ohne Einschränkung: lieber zu wenig als einem Falschen den Betrag.
 *
 * Beides schreibt das Kit aus dem Abschnitt „Sicht je Feld“ des aktiven Plans (`--plan-aktiv`, `--formular`), und
 * `--build` hält an, solange Plan und diese Datei auseinanderliegen.
 */

export const SICHT = {
};

export const ROLLEN = {
};

/**
 * Mit Muster 7 (Akten): die Rollen, die jede Akte sehen, ohne zugeordnet zu sein und ohne eine Stufe zu entscheiden
 * („Technik und Sachbearbeitung sehen alles“). Aus der Zeile „- Alle Akten sehen: …“ im Abschnitt „Sicht je Feld“.
 */
export const ALLE_AKTEN = [];

/** Die Konten der Rollen in `ALLE_AKTEN`, für Muster 7; eine Rolle „wie Stufe“ nimmt die Konten aus `ENTSCHEIDER`. */
export function alleAktenKonten(entscheider = {}, { alleAkten = ALLE_AKTEN, rollen = ROLLEN } = {}) {
  return [...new Set(alleAkten.flatMap((rolle) => {
    const r = rollen[rolle];
    if (r?.konten) return r.konten;
    if (r?.stufe) return entscheider[r.stufe]?.konten ?? [];
    return [];
  }))];
}

/**
 * Die Sicht eines Menschen (`{ benutzer, rolle }` aus der Anmeldung) auf die Felder. `entscheider` ist `ENTSCHEIDER`
 * aus kern/weiter.mjs, für Rollen, die eine Stufe meinen.
 */
export function feldSicht(wer, { entscheider = {}, sicht = SICHT, rollen = ROLLEN, zugeordnet = false } = {}) {
  const name = wer?.benutzer || null;
  const inRolle = (rolle) => {
    const r = rollen[rolle];
    if (!r || !name) return false;
    if (r.alle) return true;
    if (r.zugeordnet) return Boolean(zugeordnet);
    if (r.rolle) return Boolean(wer?.rolle) && wer.rolle === r.rolle;
    if (r.stufe) {
      const e = entscheider[r.stufe];
      if (!e) return false;
      if (e.konten) return e.konten.includes(name);
      if (e.rolle) return wer?.rolle === e.rolle;
      return false;
    }
    return Array.isArray(r.konten) && r.konten.includes(name);
  };
  const eine = (liste) => (liste ?? []).some(inRolle);
  const sieht = (feld) => !sicht[feld] || eine(sicht[feld].sehen);
  const aendert = (feld) => !sicht[feld] || eine(sicht[feld].aendern?.length ? sicht[feld].aendern : sicht[feld].sehen);
  return {
    sieht,
    aendert,
    /** Steht das Feld in der Sicht-Tabelle, sieht es also nicht jeder? */
    eingeschraenkt: (feld) => Boolean(sicht[feld]),
    /** Gehört diese Person zu einer der Rollen? Für „Wer zieht hierher“ am Board (`ziehen` in kern/stufen.mjs). */
    inRolle: (liste) => (liste ?? []).some(inRolle),
    /** Entscheidet diese Person irgendeine Stufe? Nennt der Plan für eine Stufe niemanden, entscheidet dort jeder mit Zugang. */
    entscheidet: () => {
      const je = Object.values(entscheider ?? {});
      return Boolean(name) && (!je.length || je.some((e) => !e || (e.konten ? e.konten.includes(name) : e.rolle ? wer?.rolle === e.rolle : false)));
    },
    /** Die Angaben ohne die Felder, die diese Person nicht sieht. */
    angaben: (angaben) => Object.fromEntries(Object.entries(angaben ?? {}).filter(([feld]) => sieht(feld))),
    /** Die Felder, die sie in `angaben` eintragen will und nicht ändern darf, mit ihrem Satz. */
    verboten: (angaben) => Object.keys(angaben ?? {}).filter((feld) => !aendert(feld)),
    /** Wer ein Feld ändert, in Worten, für die Meldung. */
    wer: (feld) => (sicht[feld]?.aendern?.length ? sicht[feld].aendern : sicht[feld]?.sehen ?? []).join(", "),
    /** Wer ein Feld sieht, in Worten, für die Meldung an jemanden, der es blind überschreiben wollte. */
    werSieht: (feld) => (sicht[feld]?.sehen ?? []).join(", "),
  };
}
