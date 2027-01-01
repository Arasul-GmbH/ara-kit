/**
 * Die Naht zum Gerät: alles, was diese App über Arasul weiß, steht hier.
 *
 * **Diese Datei kennt keinen einzigen Wert, den das Gerät vergibt.** Nicht die
 * Namen der Umgebungswerte, in denen Adresse und Schlüssel ankommen, nicht die
 * Kopfzeile des Schlüssels, nicht die Wege der Schnittstelle. Alles das ist
 * zwischen Kit und Produkt vereinbart, steht im Kontrakt des Geräts, und das
 * Kit legt es beim Einspielen als `arasul.json` daneben. Eine Vorlage, die
 * diese Werte errät, findet auf einem Gerät, das sie anders nennt, nichts,
 * hält das für "hier läuft kein Arasul" und legt jeden Vorgang ohne Lauf ab.
 * Der Freigabe-Schritt wird dann nicht abgelehnt, er wird übersprungen.
 *
 * **Der Schlüssel verlässt diesen Prozess nicht.** Er geht in eine Kopfzeile
 * und in keine Antwort, in kein Protokoll und in keine Datei.
 *
 * **Die App entscheidet nichts.** Sie startet einen Lauf und liest, wie er
 * steht. Entschieden wird in der Oberfläche von Arasul, von einem Menschen,
 * dem die App freigegeben ist. Den Kreis dieser Menschen darf sie beim Start
 * enger ziehen, nie weiter: vier Augen, oder benannte Konten.
 *
 * **Wer angemeldet ist, steht in einer Kopfzeile**, deren Namen ebenfalls die
 * Vereinbarung nennt (`koepfe`). Die Plattform setzt sie vor dem Container und
 * löscht, was von außen kam; fälschen kann sie niemand.
 *
 * **Jeder Modellaufruf nennt den Menschen, für den er geschieht.** Das
 * KI-Protokoll des Geräts erfasst genau die Wege, die die Vereinbarung unter
 * `protokoll.wege` nennt: die äußere Schnittstelle, also `auslesen`, `fragen`
 * und ein eigener Aufruf über `fuer`. Dort steht jeder Aufruf mit App, Weg,
 * Modell und Dauer, den Menschen aber nur, wenn die App ihn nennt: wer
 * `auslesen` oder `fragen` ruft, gibt `nutzer` mit, den Namen aus
 * `angemeldet`. **Die Modellschritte eines Flows stehen darin, wenn
 * `protokoll.wege` den Weg der Flows nennt**: jede Runde mit dem Lauf, und
 * als Mensch sein Einreicher, den `flowStarten` mitgibt. Nennt die Liste ihn
 * nicht, steht der Schritt nur am Lauf in der Oberfläche von Arasul. Welcher
 * Fall gilt, sagt `app.mjs --check`. Wer einer Kanzlei eine
 * Verfahrensdokumentation schreibt, schreibt es so hin, wie das Gerät es sagt.
 *
 * **Ein Auslesen geht nicht verloren, weil es lange rechnet.** Wartet das
 * Gerät nicht mehr, antwortet es mit dem Auftrag und rechnet weiter; die App
 * holt das Ergebnis auf dem Weg ab, den die Vereinbarung unter
 * `wege.dokument_abholen` nennt, und schickt die Datei kein zweites Mal. Zum
 * Gerät gehen höchstens so viele Auslesungen zugleich, wie die Vereinbarung
 * unter `warten.gleichzeitig` erlaubt (das Kit schreibt dort, was das Gerät
 * unter `last` rechnet), ohne Angabe eine; die übrigen warten
 * hier in der Reihe und nicht in der Warteschlange des Geräts, die alle Apps
 * teilen.
 *
 * **Ein Fehler des Geräts erreicht den Menschen als Satz, nie als HTTP-Zeile.**
 * `fehler` sagt je Klasse, was los ist und was jetzt hilft: ausgelastet, bitte
 * erneut; nicht freigegeben; das Modell ist gescheitert. Verb, Weg, Status und
 * die Nachricht des Geräts stehen in `technisch` und gehen ins Protokoll des
 * Containers, für den, der die App betreut. Eine Steuerfachangestellte, die
 * „wurde mit Status 408 beantwortet" liest, hält die App für kaputt, auch wenn
 * sie richtig rechnet.
 */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { KI_ANBIETER } from "./kern/ki.mjs";

/**
 * Die Vereinbarung mit dem Gerät, so wie das Kit sie beim Einspielen aus dem
 * Kontrakt geschrieben hat. Fehlt die Datei oder steht darin nichts, gibt es
 * keinen Rahmen, und das ist kein Fehler, sondern der Weg ohne Arasul.
 */
export function vereinbarungLesen(datei = join(dirname(fileURLToPath(import.meta.url)), "arasul.json")) {
  try {
    const gelesen = JSON.parse(readFileSync(datei, "utf8"));
    return gelesen && typeof gelesen === "object" ? gelesen : {};
  } catch {
    return {};
  }
}

/**
 * Der Inhalt einer Antwort, egal ob sie einen Umschlag trägt.
 *
 * Das Produkt antwortet an manchen Wegen mit `data` darum herum und an anderen
 * ohne. Wer sich auf eine der beiden Formen festlegt, wirft die andere weg, und
 * das sieht danach aus wie eine leere Antwort.
 */
export function inhalt(daten) {
  if (!daten || typeof daten !== "object") return {};
  for (const umschlag of ["data", "body", "ergebnis"]) {
    const innen = daten[umschlag];
    if (innen && typeof innen === "object") return innen;
  }
  return daten;
}

/**
 * Hat das Gerät zugestimmt?
 *
 * Gefragt wird nach der Klasse der Antwort und nicht nach einer Zahl. Welche
 * genau ein Weg zurückgibt, ist ein Wert des Produkts: die Vorlage hat sich
 * darauf festgelegt, und beim ersten Weg, der eine andere antwortete, fiel die
 * Nummer des Laufs still unter den Tisch.
 */
export function gelungen(code) {
  return typeof code === "number" && code >= 200 && code < 300;
}

/** Ein Satz des Geräts ohne seinen Schlusspunkt: der Satz der App setzt ihn. */
function satz(text) {
  return String(text).trim().replace(/\.+$/, "");
}

/** Was das Gerät zu einem Fehler geschrieben hat, in welcher der üblichen Formen auch. */
function nachricht(daten) {
  if (typeof daten?.error?.message === "string") return satz(daten.error.message);
  if (typeof daten?.error === "string") return satz(daten.error);
  if (typeof daten?.message === "string") return satz(daten.message);
  return null;
}

/**
 * Der Satz für den Menschen zu einer Antwort, die nicht gelang, je Klasse.
 *
 * `tun` ist das, was der Mensch wiederholen würde, als Verb: „auslesen",
 * „fragen", „einreichen". `modell` sagt, ob hinter dem Weg ein Modell
 * arbeitet: nur dann heißt ein 5xx, dass das Modell gescheitert ist. `0`
 * heißt, es kam keine Antwort, `abgelaufen`, dass die Frist dieser App
 * vorbei war. Kein Status, keine Nachricht des Geräts: die stehen in
 * `technisch`.
 */
export function menschensatz(code, { tun = "es", modell = false, abgelaufen = false } = {}) {
  const erneut = tun === "es" ? "Bitte erneut versuchen." : `Bitte erneut ${tun}.`;
  if (code === 408 || code === 504 || code === 429 || (code === 0 && abgelaufen)) {
    return `Das Gerät war ausgelastet und hat nicht rechtzeitig geantwortet. ${erneut}`;
  }
  if (code === 0) return `Das Gerät war nicht erreichbar. ${erneut}`;
  // Eine volle Warteschlange, auch nach den Versuchen der App: viele fragen gerade zugleich.
  if (code === 503) return "Am Gerät warten gerade sehr viele Anfragen. In einer Minute noch einmal versuchen.";
  if (code === 401) return "Das Gerät hat den Schlüssel dieser App nicht angenommen. Das richtet der Administrator.";
  if (code === 403) {
    return tun === "es"
      ? "Der Administrator hat das für diese App nicht freigegeben."
      : `Der Administrator hat das ${tun[0].toUpperCase()}${tun.slice(1)} für diese App nicht freigegeben.`;
  }
  if (code === 413) return "Die Datei ist dem Gerät zu groß.";
  if (typeof code === "number" && code >= 500) {
    return modell
      ? `Das Modell ist am Gerät gescheitert. ${erneut} Bleibt es dabei, gehört das zum Administrator.`
      : `Das Gerät hat einen Fehler gemeldet. ${erneut} Bleibt es dabei, gehört das zum Administrator.`;
  }
  return "Das Gerät hat die Anfrage abgelehnt. Das richtet, wer die App betreut.";
}

/**
 * Der Satz zu einem Start, den das Gerät mit 400 abweist: sein eigener Satz
 * wörtlich, und bei einem fehlenden Konto oder einem leeren Kreis dazu, was zu tun ist.
 *
 * Eine frisch eingespielte App ist niemandem freigegeben, und wer einreicht,
 * entscheidet nie selbst: ein Lauf braucht darum mindestens zwei Konten mit
 * Zugang. Der Satz des Geräts nennt, woran es gerade fehlt (kein aktives Konto,
 * oder der Kreis ist leer); die Vorlage rät nichts dazu.
 */
export function ablehnungssatz(grund) {
  const text = satz(grund);
  const sagt = `Das Gerät hat den Vorgang nicht angenommen: „${text}“.`;
  if (!/konto|kreis/i.test(text)) return `${sagt} Das richtet, wer die App betreut.`;
  return (
    `${sagt} Eine neue App ist noch niemandem freigegeben, und wer einen Vorgang einreicht, entscheidet ihn nie selbst. ` +
    "Darum muss der Administrator die App mindestens zwei Konten freigeben, dann geht es."
  );
}

/**
 * Die technische Zeile zu einem Fehler: ins Protokoll des Containers, nie in
 * eine Antwort an die Oberfläche. Der Schlüssel steht nicht darin.
 */
function protokollieren(technisch) {
  process.stderr.write(`arasul: ${technisch}\n`);
}

/** Die Betriebsarten, die ein Gerät unter `ki` nennt. */
const BETRIEBSARTEN = ["lokal", "extern", "ohne"];

/** Was der Mensch tun kann, wenn kein Modell antwortet: die App bleibt von Hand benutzbar. */
const VON_HAND = "Die Angaben lassen sich von Hand eintragen.";

/**
 * Warum gerade kein Modell gefragt wird, in einem Satz, oder `null`, wenn nichts dagegen spricht.
 *
 * `ki` ist die Auskunft des Geräts (`betriebsart`), `anbieter` die Antwort aus `kern/ki.mjs`.
 * Ein Gerät, das seine Betriebsart noch nicht nennt, hält nichts auf. Eines, das sie nennen
 * müsste und gerade nicht antwortet, hält auf, solange niemand den Weg nach draußen erlaubt
 * hat: die App wüsste nicht, wohin die Inhalte gehen.
 */
export function kiSperre(ki, { bild = false, anbieter = null } = {}) {
  if (ki.art === null) {
    return ki.erwartet && anbieter !== "ja"
      ? `Das Gerät sagt gerade nicht, ob es selbst rechnet oder über einen Anbieter. Darum wurde nichts gesendet. Bitte erneut versuchen. ${VON_HAND}`
      : null;
  }
  if (ki.art === "ohne") return `An diesem Gerät ist keine KI eingerichtet. ${VON_HAND} Eine KI richtet der Administrator am Gerät ein.`;
  if (ki.art === "extern" && anbieter !== "ja") {
    return `Dieses Gerät rechnet über einen Anbieter${ki.anbieter ? ` (${ki.anbieter})` : ""}, und für diese App ist nicht freigegeben, dass Inhalte dorthin gehen. Es wurde nichts gesendet. ${VON_HAND}`;
  }
  if (bild ? !ki.bild : !ki.text) return `Dieses Gerät hat kein Modell für ${bild ? "Bilder" : "Texte"}. ${VON_HAND} Ein Modell richtet der Administrator am Gerät ein.`;
  return null;
}

/**
 * Warum dieser Flow gerade nicht startet, in einem Satz, oder `null`, wenn er starten darf.
 *
 * Gefragt wird vor jedem Start neu: der Administrator kann einen Anbieter eintragen, lange nachdem
 * die App eingespielt wurde, und was im Plan steht, galt bis dahin für ein Gerät, das selbst rechnet.
 *
 *   `brauchtKi`  ein Schritt dieses Flows gibt einem Modell Inhalte. Zu einem Anbieter nur mit "ja".
 *   `imHaus`     ohne KI-Schritt schickt dieses Gerät einem Anbieter nichts: dann hält nichts an. Ein
 *                älteres lässt ihn den Schlusssatz schreiben, und dafür braucht es eine Antwort im Plan,
 *                die das zulässt: "ja" oder "kein KI-Schritt".
 *
 * Ohne KI am Gerät hält hier nichts an: das sagt das Gerät selbst (`fehltKi`).
 */
export function ablaufSperre(ki, { anbieter = null, brauchtKi = true, imHaus = false } = {}) {
  if (anbieter === "ja" || (!brauchtKi && (imHaus || anbieter === "kein KI-Schritt"))) return null;
  if (ki.art === null) {
    return ki.erwartet
      ? "Das Gerät sagt gerade nicht, ob es selbst rechnet oder über einen Anbieter. Darum wurde nichts gesendet. Bitte in einer Minute noch einmal einreichen."
      : null;
  }
  if (ki.art !== "extern") return null;
  const wer = `Dieses Gerät rechnet über einen Anbieter${ki.anbieter ? ` (${ki.anbieter})` : ""}`;
  const was = brauchtKi ? "in diesem Ablauf arbeitet eine KI" : "er schreibt hier auch den Schlusssatz einer Freigabe";
  const stand = anbieter === "nein" ? "ist nicht freigegeben, dass Inhalte dorthin gehen" : "hat noch niemand freigegeben, dass Inhalte dorthin gehen";
  const weg = brauchtKi
    ? "Soll das erlaubt sein, trägt es ein, wer die App betreut, und spielt sie neu ein."
    : "Soll das erlaubt sein, trägt es ein, wer die App betreut. Oder der Administrator aktualisiert Arasul: danach neu eingespielt, läuft die Freigabe ohne den Anbieter.";
  return `${wer}, und ${was}. Für diese App ${stand}. Es wurde nichts gesendet. ${weg}`;
}

/** Die Nummer eines Laufs aus einer Antwort, unter welchem der üblichen Namen sie auch steht. */
export function laufnummer(daten) {
  const feld = inhalt(daten);
  for (const name of ["run_id", "lauf", "lauf_id", "id"]) {
    const wert = feld[name];
    if (typeof wert === "number" || (typeof wert === "string" && wert.trim())) return wert;
  }
  return null;
}

/** Eine Liste aus einer Antwort, unter ihrem Namen oder als Antwort selbst. */
export function liste(daten, name) {
  const feld = inhalt(daten);
  if (Array.isArray(feld[name])) return feld[name];
  if (Array.isArray(feld)) return feld;
  if (Array.isArray(daten)) return daten;
  return [];
}

/**
 * JSON aus der Antwort von `fragen`, oder der Grund, warum keines darin steht.
 *
 * `fragen` liefert Text, keine Felder. Am Orin gab ein Bildmodell am
 * 26.09.2026 für dasselbe Foto einmal JSON mit Dezimalkomma, also kein
 * gültiges, und einmal ein falsches Jahr. Repariert wird hier nichts: ein
 * geratener Betrag wäre schlimmer als keiner. Die App prüft danach die Felder
 * gegen ihre Regeln, das Jahr eingeschlossen, und legt den Rest einem Menschen
 * vor.
 */
export function jsonAusAntwort(antwort) {
  const text = typeof antwort === "string" ? antwort : "";
  const block = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const roh = block ? block[1] : text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  if (!roh.trim()) return { daten: null, fehler: "In der Antwort des Modells steht kein JSON." };
  try {
    return { daten: JSON.parse(roh), fehler: null };
  } catch {
    const komma = /\d,\d/.test(roh) ? " Eine Zahl trägt ein Dezimalkomma." : "";
    return { daten: null, fehler: `Die Antwort des Modells ist kein gültiges JSON.${komma}` };
  }
}

/** Wie oft die App ein Auslesen abholt, das noch rechnet. */
export const ABHOLEN_ALLE_MS = 5_000;

/**
 * Wie lange die App wartet, bevor sie es nach einer vollen Warteschlange noch einmal versucht.
 *
 * Das Gerät rechnet eine Anfrage zur Zeit, die übrigen warten in einer Reihe, die alle Apps
 * teilen. Ist sie voll, antwortet es mit 503, und eine App fängt das ab und versucht es nach
 * einigen Sekunden noch einmal, statt es dem Menschen zu zeigen (`last` im Kontrakt). Zwei
 * weitere Versuche; erst danach sieht der Mensch „ausgelastet".
 */
export const NOCHMAL_NACH_MS = Object.freeze([4_000, 10_000]);

/**
 * Eine Reihe, die höchstens `grenze` Aufgaben zugleich laufen lässt. Die
 * übrigen warten, in der Reihenfolge, in der sie kamen.
 */
export function zugleich(grenze) {
  let laufend = 0;
  const wartend = [];
  return async function inDerReihe(aufgabe) {
    if (laufend >= grenze) await new Promise((dran) => wartend.push(dran));
    else laufend += 1;
    try {
      return await aufgabe();
    } finally {
      const naechste = wartend.shift();
      if (naechste) naechste();
      else laufend -= 1;
    }
  };
}

/**
 * Das Gerät, so weit diese App es erreicht.
 *
 * `umgebung` ist `process.env` und wird übergeben statt gelesen: damit lässt
 * sich der Fall "das Gerät hat den Wert nicht gesetzt" prüfen, ohne einen
 * Prozess zu starten.
 */
export function geraet(vereinbarung, umgebung, { name, flow, abholenAlleMs = ABHOLEN_ALLE_MS, nochmalNachMs = NOCHMAL_NACH_MS, anbieter = KI_ANBIETER }) {
  const kopf = vereinbarung.kopf || null;
  const wege = vereinbarung.wege || {};
  const basisName = vereinbarung.umgebung?.basis || null;
  const schluesselName = vereinbarung.umgebung?.schluessel || null;
  const basis = basisName ? String(umgebung[basisName] || "").replace(/\/+$/, "") : "";
  const schluessel = schluesselName ? String(umgebung[schluesselName] || "") : "";
  const protokoll = vereinbarung.protokoll?.kopf ? vereinbarung.protokoll : null;
  const warten = vereinbarung.warten || {};
  const reihe = zugleich(Number.isInteger(warten.gleichzeitig) && warten.gleichzeitig > 0 ? warten.gleichzeitig : 1);

  /**
   * Die Kopfzeile mit dem Menschen, für den die App ein Modell fragt, oder
   * nichts.
   *
   * Nur an einen Weg, den das Gerät als Modellaufruf protokolliert: ein Weg,
   * der nichts protokolliert, braucht den Namen nicht. Der Name geht so, wie
   * die Plattform ihn der App gegeben hat: `angemeldet` hat die Bytes als
   * UTF-8 gelesen, hier werden sie wieder zu denselben Bytes. Ohne den
   * Rückweg käme „Jürgen" als ein anderer Name an, und das Gerät wiese ihn
   * mit 400 ab.
   */
  function fuerWen(pfad, nutzer) {
    if (!protokoll || !nutzer) return {};
    const ohneAnfrage = pfad.split("?")[0];
    if (!(protokoll.wege || []).some((w) => ohneAnfrage.endsWith(`/${w}`))) return {};
    return namensKopf(nutzer);
  }

  function namensKopf(nutzer) {
    return { [protokoll.kopf]: Buffer.from(String(nutzer), "utf8").toString("latin1") };
  }

  /**
   * Warum diese App keinen Flow starten kann, in einem Satz, oder `null`, wenn
   * sie es kann. Der Satz nennt die Stelle und nicht das Ergebnis: "ohne
   * Arasul" ist eine Aussage über das Gerät, "der Wert ist leer" eine über
   * den Container, und die beiden zu verwechseln hat den Freigabe-Schritt Tage
   * gekostet.
   */
  function warumKeinRahmen() {
    if (!basisName || !schluesselName || !kopf) {
      return (
        "Dieses Gerät hat der App keine Schnittstelle gegeben: neben dem Backend liegt keine " +
        "ausgefüllte arasul.json. Ohne Arasul hält kein Flow an und niemand entscheidet."
      );
    }
    if (!basis) return `Das Gerät hat ${basisName} nicht in den Container gelegt, die App kennt ihre Schnittstelle nicht.`;
    if (!schluessel) return `Das Gerät hat ${schluesselName} nicht in den Container gelegt, die App hat keinen Schlüssel.`;
    if (!wege.flow_starten) {
      return `Dieses Gerät nennt in seinem Kontrakt keinen Weg, einen Flow zu starten. ${name} kann ${flow} dort nicht anfordern.`;
    }
    return null;
  }

  /**
   * Ein Weg aus der Vereinbarung, mit Werten statt Platzhaltern.
   *
   * Genommen wird `relativ`, wenn er dasteht, und sonst `pfad`. Der
   * Unterschied ist der Vorsatz der äußeren Schnittstelle: die Adresse in
   * `basis` endet darauf, und `pfad` fängt damit an. Wer beides
   * aneinanderhängt, ruft ihn zweimal und bekommt einen 404 -- der Fund vom
   * Orin. Welcher der beiden gilt, entscheidet nicht diese Datei, sondern das
   * Gerät: das Kit hat es aus dem Kontrakt hierher geschrieben.
   */
  function weg(schalter, werte = {}) {
    const eintrag = wege[schalter];
    const roh = typeof eintrag?.relativ === "string" ? eintrag.relativ : eintrag?.pfad;
    if (!roh) return null;
    return {
      verb: eintrag.verb || "GET",
      pfad: roh.replace(/\{([a-z_]+)\}/g, (ganz, schluesselName) =>
        schluesselName in werte ? encodeURIComponent(String(werte[schluesselName])) : ganz
      ),
    };
  }

  /** Ein Aufruf, der bei voller Warteschlange (503) wartet und es noch einmal versucht. */
  async function mitGeduld(abschicken, pausen = nochmalNachMs) {
    for (const pause of pausen) {
      const antwort = await abschicken();
      if (antwort.status !== 503) return antwort;
      await antwort.arrayBuffer().catch(() => null);
      await new Promise((weiter) => setTimeout(weiter, pause));
    }
    return abschicken();
  }

  /**
   * Ein Aufruf an die Schnittstelle des Geräts.
   *
   * Zurück geht, was sie antwortet, und im Fehlerfall ein Satz darüber, was
   * schiefging. Ein Aufruf, der still nichts zurückgibt, wäre hier der
   * teuerste Fehler: die App sähe aus wie eine, auf der niemand entscheidet.
   */
  async function rufen(schalter, werte, rumpf, { nutzer = null, frist = 30_000, tun = "es", modell = false, grundNennen = false, pausen = nochmalNachMs } = {}) {
    const ziel = weg(schalter, werte);
    if (!ziel) return { code: null, daten: null, fehler: `Der Kontrakt dieses Geräts nennt den Weg ${schalter} nicht.` };
    try {
      const antwort = await mitGeduld(() =>
        fetch(`${basis}${ziel.pfad}`, {
          method: ziel.verb,
          headers: {
            [kopf]: schluessel,
            ...fuerWen(ziel.pfad, nutzer),
            ...(rumpf ? { "content-type": "application/json" } : {}),
          },
          body: rumpf ? JSON.stringify(rumpf) : undefined,
          signal: AbortSignal.timeout(frist),
        }),
        pausen
      );
      const text = await antwort.text();
      let daten = null;
      try {
        daten = text ? JSON.parse(text) : null;
      } catch {
        daten = null;
      }
      return beantwortet(ziel, antwort.status, daten, { tun, modell, grundNennen });
    } catch (fehler) {
      return unbeantwortet(ziel, fehler, { tun, modell });
    }
  }

  /**
   * Eine Antwort in der Form, die jeder Aufruf zurückgibt: `fehler` für den
   * Menschen, `technisch` für das Protokoll. Beide `null`, wenn es gelang.
   */
  function beantwortet(ziel, code, daten, { tun, modell, grundNennen = false }) {
    if (gelungen(code)) return { code, daten, fehler: null, technisch: null };
    const grund = nachricht(daten);
    const technisch = `${ziel.verb} ${ziel.pfad} wurde mit Status ${code} beantwortet${grund ? `: ${grund}` : ""}.`;
    protokollieren(technisch);
    // Ein 400 beim Start eines Laufs nennt den genauen Grund des Geräts, und der hilft dem Menschen.
    const fehler = grundNennen && code === 400 && grund ? ablehnungssatz(grund) : menschensatz(code, { tun, modell });
    return { code, daten, fehler, technisch };
  }

  /** Keine Antwort: das Netz, oder die Frist dieser App war vorbei. */
  function unbeantwortet(ziel, fehler, { tun, modell }) {
    const abgelaufen = fehler?.name === "TimeoutError";
    const technisch = `${ziel.verb} ${ziel.pfad} ${abgelaufen ? "hat die Frist überschritten" : `war nicht erreichbar: ${fehler?.message}`}`;
    protokollieren(technisch);
    return { code: 0, daten: null, fehler: menschensatz(0, { tun, modell, abgelaufen }), technisch };
  }

  /**
   * Womit das Gerät gerade rechnet: `{ art, text, bild, anbieter, flows_ohne_ki, erwartet }`.
   *
   * `art` ist `lokal`, `extern` oder `ohne`, und `null`, wenn das Gerät es nicht sagt.
   * `flows_ohne_ki` heißt: ein Flow ohne KI-Schritt läuft dort auch ohne KI bis zum Ende.
   * `erwartet` heißt: sein Kontrakt nennt die Betriebsart, die Auskunft fehlt also nur gerade.
   * Gefragt wird jedes Mal und nichts gemerkt: der Administrator kann einen Anbieter eintragen,
   * während die App läuft, und danach gingen Inhalte an einen anderen Ort.
   */
  async function betriebsart() {
    const unbekannt = { art: null, text: null, bild: null, anbieter: null, flows_ohne_ki: false, erwartet: vereinbarung.ki_stand === true };
    if (!basis || !schluessel || !kopf || !wege.modelle_lesen) return unbekannt;
    const { code, daten } = await rufen("modelle_lesen", {}, null, { frist: 10_000, pausen: [] });
    const ki = gelungen(code) ? daten?.ki ?? inhalt(daten).ki : null;
    if (!ki || !BETRIEBSARTEN.includes(ki.betriebsart)) return unbekannt;
    return {
      art: ki.betriebsart,
      text: ki.text === true,
      bild: ki.bild === true,
      anbieter: typeof ki.anbieter === "string" && ki.anbieter.trim() ? ki.anbieter.trim() : null,
      flows_ohne_ki: ki.flows_ohne_ki === true,
      erwartet: true,
    };
  }

  /** Der Satz, warum jetzt kein Modell gefragt wird, oder `null`, siehe `kiSperre`. */
  const gesperrt = async (bild = false) => kiSperre(await betriebsart(), { bild, anbieter });

  /**
   * Ein Dokument an das Gerät, als Formular mit der Datei und den Feldern.
   *
   * Der eine Aufruf dieser App, der kein JSON schickt: das Gerät nimmt die
   * Datei als `multipart/form-data`, und `fetch` baut das aus einem
   * `FormData` selbst. Er wartet, bis das Modell geantwortet hat, deshalb ist
   * die Frist hier länger als bei den anderen.
   */
  async function senden(schalter, felder, { datei, name, art }, frist, nutzer = null, { tun = "es", modell = false } = {}) {
    const ziel = weg(schalter);
    if (!ziel) return { code: null, daten: null, fehler: `Der Kontrakt dieses Geräts nennt den Weg ${schalter} nicht.` };
    const formular = new FormData();
    formular.append("file", new Blob([datei], { type: art || "application/octet-stream" }), name);
    for (const [feld, wert] of Object.entries(felder)) {
      if (wert !== undefined && wert !== null) formular.append(feld, typeof wert === "string" ? wert : JSON.stringify(wert));
    }
    try {
      const antwort = await mitGeduld(() =>
        fetch(`${basis}${ziel.pfad}`, {
          method: ziel.verb,
          headers: { [kopf]: schluessel, ...fuerWen(ziel.pfad, nutzer) },
          body: formular,
          signal: AbortSignal.timeout(frist),
        })
      );
      const text = await antwort.text();
      let daten = null;
      try {
        daten = text ? JSON.parse(text) : null;
      } catch {
        daten = null;
      }
      return beantwortet(ziel, antwort.status, daten, { tun, modell });
    } catch (fehler) {
      return unbeantwortet(ziel, fehler, { tun, modell });
    }
  }

  /**
   * Eine Auslesung am Gerät, von der Datei bis zum Ergebnis.
   *
   * `wartezeit` sind die Sekunden, die das Gerät auf das Modell wartet, bevor
   * es mit dem Auftrag antwortet; ohne Angabe gilt seine Vorgabe. Antwortet
   * es so, holt die App ab, bis das Ergebnis da ist, höchstens so lange, wie
   * das Gerät es aufbewahrt.
   */
  async function auslesenJetzt({ datei, dateiname, art, schema, anweisung, nutzer, wartezeit }) {
    const beginn = Date.now();
    const felder = { schema, instructions: anweisung };
    if (wartezeit) felder.timeout_seconds = String(wartezeit);
    // Eine Minute länger, als das Gerät höchstens wartet: sonst bricht die App
    // ab, und mit ihr das Gerät den Auftrag.
    const frist = warten.hoechstens_sekunden ? (warten.hoechstens_sekunden + 60) * 1000 : 11 * 60_000;
    let { code, daten, fehler, technisch } = await senden(
      "dokument_auslesen",
      felder,
      { datei, name: dateiname, art },
      frist,
      nutzer,
      { tun: "auslesen", modell: true }
    );
    if (laeuftNoch(code, daten)) ({ code, daten, fehler, technisch } = await abholen(daten.job_id));
    const antwort = daten && typeof daten === "object" ? daten : {};
    const protokoll = {
      modell: antwort.model ?? null,
      dauer_ms: typeof antwort.processing_time_ms === "number" ? antwort.processing_time_ms : Date.now() - beginn,
      texterkennung: antwort.metadata?.ocr_used ?? null,
      zeichen: antwort.char_count ?? null,
      // Derselbe Wert steht im Protokoll des Geräts: damit findet sich zu
      // einem Vorschlag der Aufruf, der ihn gemacht hat.
      auftrag: antwort.job_id ?? null,
    };
    if (!gelungen(code)) return { felder: null, fehler, technisch, ...protokoll };
    // Das Modell hat geantwortet, aber kein JSON. Das Gerät gibt dann die
    // rohe Antwort mit; sie gehört ins Protokoll und nicht in die Felder.
    if (!antwort.data || typeof antwort.data !== "object") {
      return {
        felder: null,
        fehler: "Das Modell hat geantwortet, aber keine Felder in der verlangten Form.",
        roh: typeof antwort.raw_response === "string" ? antwort.raw_response.slice(0, 2000) : null,
        ...protokoll,
      };
    }
    return { felder: antwort.data, fehler: null, ...protokoll };
  }

  /** Das Gerät rechnet noch: 202 mit dem Stand `laeuft` und einem Auftrag. */
  function laeuftNoch(code, daten) {
    return code === (warten.status || 202) && daten?.status === "laeuft" && typeof daten.job_id === "string";
  }

  /**
   * Ein Auslesen abholen, das nach der Wartezeit des Geräts noch rechnete.
   *
   * Gefragt wird alle fünf Sekunden, so lange, wie das Gerät das Ergebnis
   * aufbewahrt. Die Antwort hat danach dieselbe Form wie eine, auf die die
   * App gewartet hätte. Ohne Weg zum Abholen sagt sie, dass das Ergebnis am
   * Gerät liegt und hier nicht ankommt.
   */
  async function abholen(auftrag) {
    if (!wege.dokument_abholen) {
      protokollieren(`Auftrag ${auftrag} rechnet noch, und der Kontrakt nennt keinen Weg, ihn abzuholen.`);
      return {
        code: 0,
        daten: { job_id: auftrag },
        fehler: "Das Gerät rechnet noch und kann das Ergebnis dieser App nicht nachreichen. Bitte später erneut auslesen.",
        technisch: null,
      };
    }
    // Eine Zeile für den, der die App betreut: das Gerät hat nicht zu Ende
    // gewartet, und das ist kein Fehler.
    protokollieren(`Auftrag ${auftrag} rechnet nach der Wartezeit des Geräts noch, die App holt ihn ab.`);
    const ende = Date.now() + (warten.aufbewahrt_sekunden || 3600) * 1000;
    for (;;) {
      await new Promise((weiter) => setTimeout(weiter, abholenAlleMs));
      const antwort = await rufen("dokument_abholen", { auftrag }, null, { frist: 60_000, tun: "auslesen", modell: true });
      if (!laeuftNoch(antwort.code, antwort.daten) && antwort.code !== 0) {
        if (gelungen(antwort.code)) protokollieren(`Auftrag ${auftrag} abgeholt.`);
        return antwort;
      }
      if (Date.now() > ende) {
        protokollieren(`Auftrag ${auftrag} war nach der Aufbewahrungszeit des Geräts nicht fertig.`);
        return { ...antwort, code: 0, fehler: menschensatz(0, { tun: "auslesen", modell: true, abgelaufen: true }) };
      }
    }
  }

  return {
    warumKeinRahmen,
    betriebsart,

    /** Warum ein Modell hier gerade nichts bekommt, oder `null`. Mit `bild`, wenn es eines sehen soll. */
    kiSperre: gesperrt,

    /**
     * Bricht das Gerät einen Lauf dieses Flows ab, weil ihm eine KI fehlt? Dann wird niemand gefragt,
     * und der Kern holt den Vorgang gleich zurück, statt ihn warten zu lassen.
     *
     * Ein Gerät, das `flows_ohne_ki` nennt, bricht nur ab, was eine KI braucht; welche Flows das sind,
     * schreibt das Kit beim Einspielen nach `ki_flows`. Eines, das es nicht nennt, bricht jeden Lauf ab.
     */
    async fehltKi() {
      const ki = await betriebsart();
      if (ki.art !== "ohne") return false;
      return !ki.flows_ohne_ki || (Array.isArray(vereinbarung.ki_flows) && vereinbarung.ki_flows.includes(flow));
    },

    /** Ein Satz für das Protokoll beim Start. Der Schlüssel steht nicht darin, nur sein Name. */
    herkunft() {
      return `${name} spricht mit ${vereinbarung.geraet || "dem Gerät"} über ${basisName}, Schlüssel aus ${schluesselName}.`;
    },

    geraetename() {
      return vereinbarung.geraet || null;
    },

    /**
     * Wer angemeldet ist, aus den Kopfzeilen der Anfrage: `{ benutzer, rolle }`.
     *
     * Die Namen der Kopfzeilen kommen aus der Vereinbarung. Node liest
     * Kopfzeilen als Latin-1, die Plattform legt Namen als UTF-8 ab; ohne den
     * Umweg stünde "JÃ¼rgen" auf dem Bildschirm. Ohne Vereinbarung ist
     * niemand angemeldet, und das ist ehrlicher als ein geratener Name.
     */
    angemeldet(kopfzeilen) {
      const lesen = (kopfname) => {
        const wert = kopfname ? kopfzeilen[String(kopfname).toLowerCase()] : null;
        return wert ? Buffer.from(String(wert), "latin1").toString("utf8") : null;
      };
      return { benutzer: lesen(vereinbarung.koepfe?.benutzer), rolle: lesen(vereinbarung.koepfe?.rolle) };
    },

    /** Kann dieses Gerät Dokumente auslesen? Dann nennt die Vereinbarung den Weg. */
    kannAuslesen() {
      return !warumKeinRahmen() && Boolean(wege.dokument_auslesen);
    },

    /**
     * Ein Dokument vom Gerät in Felder auslesen lassen.
     *
     * `schema` beschreibt die Felder als JSON-Schema, `anweisung` sagt dem
     * Modell, worauf es achten soll. Das Gerät holt den Text selbst aus der
     * Datei, auch aus einem Foto oder einem gescannten PDF, und lässt ein
     * Sprachmodell die Felder füllen. Zurück kommen die Felder, oder `null`
     * mit dem Satz, warum nicht, und immer das, was fürs Protokoll zählt:
     * welches Modell, wie lange, ob Texterkennung lief.
     *
     * Kein Modellname aus dieser App: das Gerät nimmt seine Vorgabe, und die
     * Antwort sagt, welches es war.
     */
    async auslesen({ datei, name: dateiname, art, schema, anweisung, nutzer = null, wartezeit = null }) {
      const fehlt = warumKeinRahmen();
      if (fehlt) return { felder: null, fehler: fehlt };
      if (!wege.dokument_auslesen) {
        return { felder: null, fehler: "Dieses Gerät nennt in seinem Kontrakt keinen Weg, ein Dokument auszulesen." };
      }
      const zu = await gesperrt();
      if (zu) return { felder: null, fehler: zu };
      return reihe(() => auslesenJetzt({ datei, dateiname, art, schema, anweisung, nutzer, wartezeit }));
    },

    /** Kann dieses Gerät ein Modell direkt fragen? Dann nennt die Vereinbarung den Weg. */
    kannFragen() {
      return !warumKeinRahmen() && Boolean(wege.modell_fragen);
    },

    /**
     * Ein Modell fragen, auf Wunsch mit Bildern, und auf die Antwort warten.
     *
     * `bilder` sind Base64-Zeichenketten, PNG oder JPEG; dann nimmt das Gerät
     * ein Modell, das Bilder liest. Wie viele und wie groß, und was ohne
     * `modell` geschieht, sagt der Kontrakt unter `bilder`
     * (`app.mjs --contract`). `modell` bleibt leer, solange kein Mensch am
     * Gerät des Kunden gemessen hat, welches Modell besser liest.
     */
    async fragen({ prompt, bilder = null, modell = null, nutzer = null }) {
      const fehlt = warumKeinRahmen();
      if (fehlt) return { antwort: null, fehler: fehlt };
      if (!wege.modell_fragen) {
        return { antwort: null, fehler: "Dieses Gerät nennt in seinem Kontrakt keinen Weg, ein Modell zu fragen." };
      }
      const zu = await gesperrt(Boolean(bilder?.length));
      if (zu) return { antwort: null, fehler: zu };
      const beginn = Date.now();
      const rumpf = { prompt, wait_for_result: true };
      if (modell) rumpf.model = modell;
      if (bilder?.length) rumpf.images = bilder;
      const { code, daten, fehler, technisch } = await rufen("modell_fragen", {}, rumpf, {
        nutzer,
        frist: 11 * 60_000,
        tun: "fragen",
        modell: true,
      });
      const feld = inhalt(daten);
      return {
        antwort: gelungen(code) && typeof feld.response === "string" ? feld.response : null,
        fehler: gelungen(code) ? (typeof feld.response === "string" ? null : "Das Modell hat keine Antwort gegeben.") : fehler,
        technisch,
        modell: feld.model ?? null,
        dauer_ms: typeof feld.processing_time_ms === "number" ? feld.processing_time_ms : Date.now() - beginn,
        auftrag: feld.job_id ?? null,
      };
    },

    /**
     * Für einen eigenen Modellaufruf, etwa über `/v1` mit einem OpenAI-Client:
     * die Kopfzeile und das Feld, die den Menschen nennen, so wie die
     * Vereinbarung sie nennt. Leer, wenn das Gerät keines nennt.
     */
    fuer(nutzer) {
      if (!protokoll || !nutzer) return { kopfzeilen: {}, openai: {} };
      return {
        kopfzeilen: namensKopf(nutzer),
        openai: protokoll.feld_openai ? { [protokoll.feld_openai]: String(nutzer) } : {},
      };
    },

    /**
     * Einen Lauf anfordern. Zurück kommt seine Nummer, oder der Grund, warum keine kam.
     *
     * `einreicher`, `freigabe` und `titel` gehen nur mit, wenn das Gerät sie
     * annimmt: ein Gerät vor dem 25.09.2026 weist einen Start mit einem Feld,
     * das es nicht kennt, ab (`titel` kam mit Kontrakt 14). Ob es sie kennt,
     * sagt die Vereinbarung unter `freigaben`, und die kommt aus dem Kontrakt.
     * Der Titel steht vorn an jeder Freigabe des Laufs; ohne ihn bildet das
     * Gerät einen aus den erkannten Feldern.
     */
    async flowStarten(argumente, { einreicher = null, freigabe = null, titel = null } = {}) {
      const kann = vereinbarung.freigaben || {};
      const rumpf = { args: argumente, wait_for_result: false };
      if (einreicher && kann.einreicher) rumpf.einreicher = einreicher;
      const kurz = typeof titel === "string" ? titel.trim().slice(0, 120).trim() : "";
      if (kurz && kann.titel) rumpf.titel = kurz;
      if (freigabe && kann.regel) rumpf.freigabe = freigabe;
      if (freigabe && !kann.regel) {
        return {
          lauf: null,
          fehler:
            "Dieser Vorgang verlangt eine Regel für die Freigabe, und dieses Gerät nimmt keine an. " +
            "Ohne sie entschiede jeder, dem die App freigegeben ist; darum startet kein Lauf.",
        };
      }
      // Auch über diesen Weg geht nur hinaus, was der Plan erlaubt (`ablaufSperre`). `gesperrt`: es ging
      // nichts ans Gerät, der Vorgang bleibt in Arbeit und lässt sich neu einreichen. Hat beim Einspielen
      // niemand nachgesehen, welche Flows eine KI brauchen, gilt dieser als einer davon.
      const brauchtKi = !Array.isArray(vereinbarung.ki_flows) || vereinbarung.ki_flows.includes(flow);
      const lage = { anbieter, brauchtKi, imHaus: vereinbarung.ki_ohne_schritt_im_haus === true };
      // Hielte auch ein Anbieter nichts auf, wird das Gerät nicht erst gefragt.
      const zu = ablaufSperre({ art: "extern" }, lage) ? ablaufSperre(await betriebsart(), lage) : null;
      if (zu) return { lauf: null, fehler: zu, gesperrt: true };
      const { code, daten, fehler, technisch } = await rufen("flow_starten", { flow }, rumpf, { tun: "einreichen", grundNennen: true });
      const nummer = gelungen(code) ? laufnummer(daten) : null;
      if (nummer !== null) return { lauf: nummer, fehler: null, technisch: null };
      if (fehler) return { lauf: null, fehler, technisch };
      const zeile = `Der Flow ${flow} wurde mit Status ${code} angenommen, in der Antwort stand aber keine Nummer des Laufs.`;
      protokollieren(zeile);
      return {
        lauf: null,
        fehler: "Das Gerät hat den Vorgang angenommen, aber nicht gesagt, unter welcher Nummer er läuft. Das richtet, wer die App betreut.",
        technisch: zeile,
      };
    },

    /**
     * Die Freigaben, die dieser App gehören.
     *
     * Die App fragt nicht nach fremden und könnte es nicht: der Namensraum
     * steckt im Schlüssel, nicht in der Anfrage.
     */
    async freigaben() {
      const { code, daten, fehler } = await rufen("freigaben_lesen");
      if (!gelungen(code)) return { eintraege: [], fehler };
      // Auf eine Form gebracht, bevor sie den Kern erreichen: unter welchem
      // Namen die Nummer des Laufs im Eintrag steht, ist ein Wert des Geräts
      // und geht den Kern nichts an.
      const eintraege = liste(daten, "freigaben").map((eintrag) => ({
        lauf: laufnummer(eintrag),
        status: eintrag.status ?? null,
        entschieden_von: eintrag.entschieden_von ?? null,
        begruendung: eintrag.begruendung ?? null,
        // Wann entschieden wurde, wenn die Liste des Geräts es nennt; sonst weiß die App nur, wann sie es erfuhr.
        entschieden_am: eintrag.entschieden_am ?? null,
        // Seit Kontrakt 16: an einer Weiche der gewählte Ausgang (seine Kennung), bei Ja/Nein "ja" oder "nein".
        ausgang: typeof eintrag.ausgang === "string" ? eintrag.ausgang : null,
      }));
      return { eintraege, fehler: null };
    },

    /** Wie ein Lauf steht, und was er geschrieben hat. */
    async lauf(nummer) {
      const { code, daten } = await rufen("lauf_lesen", { lauf: nummer });
      return gelungen(code) ? inhalt(daten) : null;
    },
  };
}
