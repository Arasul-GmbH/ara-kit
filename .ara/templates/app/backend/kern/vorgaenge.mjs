/**
 * Was mit einem Vorgang passiert. Der Kern der App.
 *
 * Er kennt **zwei Anschlüsse** und sonst nichts von der Welt: eine Ablage, in
 * der Vorgänge liegen, und ein Gerät, an dem ein Mensch entscheidet. Beide
 * kommen als Argument herein. Deshalb steht hier kein `fetch`, kein SQL und
 * kein `process.env`, und deshalb lässt sich jeder Fall dieser App prüfen,
 * ohne eine Datenbank oder ein Gerät zu haben.
 *
 * Was ein Anschluss können muss:
 *
 *   `ablage`  anlegen, alle, wartende, eines, fortschreiben, aendern  (`ablage/vorgaenge.mjs`)
 *   `geraet`  warumKeinRahmen, flowStarten, freigaben, lauf  (`arasul.mjs`)
 *
 * Beide antworten asynchron: die Ablage liegt am Gerät in einer Datenbank
 * hinter dem Netz.
 *
 * **In die Freigabeanfrage gehen Verweise, keine Inhalte.** Der Lauf bekommt
 * die Nummer des Vorgangs und den Namen dessen, der ihn eingereicht hat, nicht
 * seinen Titel und nicht seinen Text. Was im Lauf steht, liegt am Gerät bei
 * jedem Lauf und auf jeder Karte, die ein Entscheider sieht; was im Vorgang
 * steht, liegt in dieser App und folgt ihren Regeln, wer was sieht. Der
 * Entscheider liest den Vorgang hier, unter seiner Nummer.
 *
 * **Wer entscheiden darf, zieht die App enger, nie weiter.** Sie nennt dem
 * Gerät den Einreicher, sobald es ihn annimmt, und auf Wunsch eine Regel:
 * `regel` bekommt den Vorgang und gibt `{ ohne_einreicher, entscheider }`
 * zurück oder `null`, auch asynchron. Die Vorlage gibt `null`, dann entscheidet
 * jeder, dem die App freigegeben ist. Eine Fach-App gibt hier die vier Augen und
 * die Konten, die für diesen Vorgang zuständig sind. Gibt sie einen Satz
 * zurück, startet kein Lauf, und der Satz steht am Vorgang: so sagt die App
 * selbst, dass niemand entscheiden könnte, statt das Gerät fragen zu lassen.
 *
 * **Wer entschieden hat, muss es beim Nachziehen noch dürfen.** `zustaendig`
 * bekommt den Vorgang und den Namen aus der Freigabe. Endet eine Zuordnung,
 * während ein Lauf wartet, entscheidet das Gerät weiter nach dem Kreis vom
 * Start; die App zählt eine solche Entscheidung nicht. Die Vorlage lässt
 * jeden gelten. Das Muster Mandanten setzt beides.
 *
 * **Wer wartet, erfährt, auf wen.** Jeder wartende Vorgang in der Liste
 * trägt `entscheidet`: `{ konten, ohne }` aus derselben `regel`, mit der der
 * Lauf startete. `konten` ist `null`, wenn jeder entscheidet, dem die App
 * freigegeben ist, und leer, wenn nach der Regel niemand bleibt; `ohne` nennt
 * den Einreicher, wenn vier Augen gelten. Die Regel gilt heute und nicht beim
 * Start: eine Entscheidung aus dem alten Kreis zählt die App ohnehin nicht,
 * siehe `zustaendig`.
 *
 * **Erst in Arbeit, dann eingereicht.** `anlegen` legt einen Vorgang als
 * "in arbeit" ab, ohne Lauf: Unterlagen kommen dazu, Belege gehen wieder.
 * `einreichen(id)` fragt `bereit` und startet erst dann den Lauf. `bereit`
 * bekommt den Vorgang und gibt `true` oder den Satz, was noch fehlt, auch
 * asynchron; ein Vorgang, der nicht bereit ist, bleibt in Arbeit ohne Lauf,
 * und der Satz steht an ihm. Davor fragt `vollstaendig` dasselbe für das
 * Formular: hat jedes Pflichtfeld aus `kern/formular.json` einen Wert? Die
 * Vorlage setzt nur `vollstaendig`; ein Muster setzt `bereit` (etwa: ein Beleg hängt dran).
 *
 * **Was eingereicht ist, ändert niemand mehr.** `darfAendern(vorgang)` sagt, ob
 * noch etwas dazukommen oder gehen darf: nur in Arbeit. Jede Ablage, die etwas
 * an einen Vorgang hängt oder von ihm löst, fragt das vorher, und der Weg
 * antwortet 409. Der Entscheider gibt frei, was er gesehen hat, und nicht, was
 * danach noch nachgeschoben wurde.
 *
 * **Wer mitschreibt, erfährt es.** `melden` bekommt jedes Ereignis eines Vorgangs als
 * `{ vorgang, was, wer, angaben }`: angelegt, eingereicht, genehmigt, abgelehnt,
 * abgelaufen, nicht gezählt, nicht angefragt. Die Vorlage meldet niemandem; das Muster Verlauf schreibt es
 * in eine Tabelle, an die nur angehängt wird. Ein Fehler beim Mitschreiben hält den
 * Vorgang nicht an, er steht im Protokoll des Containers.
 *
 * **Nach dem Ja einer Stufe kommt, was `weiter` sagt.** `weiter({ vorgang, nach })` gibt den
 * Namen des Flows, der als nächster entscheidet, oder `null`, wenn nichts mehr zu entscheiden ist.
 * `nach` ist `null` beim Einreichen (welcher Flow zuerst) und sonst der Flow, der eben Ja gesagt
 * hat. Eine Stufe, die nur manchmal kommt, ist ein eigener Flow (`flows/freigabe_<stufe>.md`); ob
 * sie kommt, entscheidet `weiter` an den Angaben des Vorgangs, in `kern/weiter.mjs`. Jeder Flow
 * außer dem ersten braucht seinen Anschluss in `geraete` (Name zu Anschluss, `server.mjs`). Die
 * Vorlage beginnt mit `flow` und hört nach dessen Ja auf. Ein Nein in irgendeiner Stufe beendet
 * den Vorgang als abgelehnt; die Karte bleibt in der Freigabe, bis die letzte Stufe Ja sagt.
 * `regel(vorgang, { flow })` und `zustaendig(vorgang, name, { flow })` bekommen den Flow mit:
 * wer in der bedingten Stufe entscheidet, kann ein anderer sein als in der ersten.
 *
 * **Was erst später entsteht, wird nachgetragen.** Hängt eine Stufe an einem Wert, den es beim
 * Einreichen noch nicht gibt (ein neuer Kostenvoranschlag während der Arbeit), bleibt sein Feld im
 * Formular frei und wird am genehmigten Vorgang nachgetragen; `nachgetragen(id)` fragt `weiter`
 * dann noch einmal, und kommt eine Stufe, wartet der Vorgang wieder. **Ein Nein muss nicht alles
 * beenden:** `beiNein` (aus `kern/weiter.mjs`) nennt je Flow, ob sein Nein den Vorgang ablehnt
 * (`"abgelehnt"`, die Vorgabe), das Ja davor stehen lässt (`"genehmigt"`, nur nach einer früheren
 * Stufe) oder ihn zur Klärung zurück in Arbeit gibt (`"klaeren"`, in jeder Stufe; die Ablage braucht
 * dafür `zurueckInArbeit`).
 *
 * `argumente` gibt dem Lauf außer Nummer und Einreicher weitere Argumente mit, aus dem
 * Vorgang, auch asynchron: das Muster Belege nennt dort die Endung des Belegs, damit das
 * Original des Flows auf `.pdf`, `.png` oder `.jpg` endet. Verweise, keine Inhalte.
 *
 * **Kein stilles null.** Jeder Vorgang, der ohne Lauf bleibt, trägt den Satz,
 * warum. "Ohne Arasul" steht nur dann da, wenn das Gerät der App wirklich
 * nichts gegeben hat; alles andere wird benannt, mit Status und Antwort.
 */

import { bisWann } from "./frist.mjs";

/** Wie die Freigabe steht, so steht der Vorgang. Die Namen links kommen vom Gerät. */
const STATUS = {
  offen: "wartet",
  wartet: "wartet",
  bestaetigt: "genehmigt",
  genehmigt: "genehmigt",
  abgelehnt: "abgelehnt",
  abgelaufen: "abgelaufen",
  verfallen: "abgelaufen",
};

/** Der Stand, in dem ein Vorgang entsteht und in dem er sich noch ändern darf. */
export const IN_ARBEIT = "in arbeit";

/**
 * Der Stand nach einem Ja (oder beim Einreichen), wenn `weiter` noch einen Wert braucht, der erst
 * nachgetragen wird (`WARTET_AUF` in kern/weiter.mjs). Der Vorgang bleibt in der Freigabe, bis er da ist.
 */
export const ANGABE_FEHLT = "angabe fehlt";

/** Was nach einem Start gilt, den die App selbst nicht zuließ: es ging nichts ans Gerät, und nichts ist verloren. */
const BLEIBT = "Der Vorgang ist in Arbeit, alle Angaben sind noch da, und er lässt sich danach neu einreichen.";

/** Darf an diesem Vorgang noch etwas dazukommen oder gehen? Nur, solange er in Arbeit ist. */
export function darfAendern(vorgang) {
  return Boolean(vorgang) && vorgang.status === IN_ARBEIT;
}

/**
 * Ist ein Vorgang in Arbeit, weil eine Stufe Nein gesagt hat? Dann steht der Flow am Vorgang, und wer entschied, in `entschieden_je`;
 * nach einer abgelaufenen Frist oder einem Lauf, der nicht zustande kam, steht dort niemand.
 */
export function nachEinemNein(vorgang, stammVon = (flow) => flow) {
  const f = vorgang?.flow;
  if (!f || vorgang.status !== IN_ARBEIT) return false;
  return f.startsWith("weiter:") || Boolean(vorgang.entschieden_je?.[stammVon(f)]);
}

/** Der Merker des Kerns: Vorgänge, für die gerade eine Stufe angefordert wird, und die Zeit des letzten eigenen Versuchs. */
export const vorgangsMerker = () => ({ unterwegs: new Set(), versucht: new Map(), reihe: new Map() });

export function vorgaenge({
  ablage,
  geraet,
  name,
  flow = "freigabe",
  geraete = {},
  weiter = ({ nach }) => (nach === null ? flow : null),
  regel = () => null,
  zustaendig = () => true,
  bereit = () => true,
  vollstaendig = () => true,
  beiNein = {},
  argumente = () => ({}),
  melden = () => {},
  wartetAuf = async () => [],
  namen = {},
  ausgaenge = {},
  entscheider = {},
  eilig = {},
  klaerung = {},
  eilFall = async () => false,
  klaerenAn = {},
  // Nach welchen Flows eine Stufe kommt, aus dem Code von `weiter` (`stufenBezug().davor`, kern/bezug.mjs), oder `null`: dann gilt nur die Frage an `weiter`.
  davor = () => null,
  // Was gerade läuft und wann die App zuletzt selbst nachfragte. Baut eine App den Kern je Anfrage (Muster Mandanten), gibt sie
  // jedes Mal denselben Merker mit: sonst starteten zwei Abfragen zugleich dieselbe Stufe zweimal.
  merker = vorgangsMerker(),
  frist = {},
  jetzt = () => new Date(),
  // Je Flow die Bezeichnungen der eingeschränkten Felder, auf die sich seine Stufe bezieht (`kern/bezug.mjs`, K37): ihre
  // Begründung steht dann nicht in Hinweis, Bemerkung und Begründung des Vorgangs, die jeder liest, sondern nur in der
  // Notiz, die das Backend filtert.
  geheim = () => [],
  // Was der Plan vor der Entscheidung verlangt und was an diesem Vorgang noch fehlt, in Worten (Pflicht „vor der Entscheidung“, K52).
  vorEntscheidung = async () => [],
  // Die Felder, die nach einem Nein einzutragen sind („Kleinere Gutschrift“), in Worten: der Satz nach dem Nein nennt sie.
  nachNeinFelder = () => [],
}) {
  /**
   * Der Flow, für den ein Zwilling läuft: ein eiliger Fall („bei Notfall sofort“) läuft in einem Flow mit
   * kürzerer Frist (`EILIG` in kern/weiter.mjs) und entscheidet sonst dieselbe Stufe. `weiter`, `BEI_NEIN` und
   * die Namen kennen nur die Stufe.
   */
  const zwillinge = Object.fromEntries([...Object.entries(eilig).map(([stamm, z]) => [z.flow, stamm]), ...Object.entries(klaerung).map(([stamm, z]) => [z, stamm])]);
  const stammVon = (welcher) => zwillinge[welcher] ?? welcher;
  /** Der Ausgang, den eine Weiche an diesem Vorgang gewählt hat, oder `null`. */
  const ausgangVon = (vorgang, welcher) => (welcher ? vorgang?.ausgaenge?.[stammVon(welcher)] ?? null : null);
  /** `weiter` mit dem Ausgang, den die Stufe `nach` gewählt hat. */
  const weiterNach = (vorgang, nach) => weiter({ vorgang, nach: nach ? stammVon(nach) : nach, ausgang: ausgangVon(vorgang, nach) });
  /** Wie eine Stufe heißt, die ein Mensch liest: die Bezeichnung aus dem Blatt, sonst der Name des Flows. */
  const nameVon = (welcher) => namen[stammVon(welcher)] ?? stammVon(welcher);
  /** Der Satz am Vorgang, solange ein Wert fehlt, an dem die nächste Stufe hängt. */
  const fehltSatz = (fehlt, nach, vorgang = null) =>
    fehlt.vorher
      ? `Vor der Freigabe fehlt noch ${fehlt.join(", ")}: bitte nachtragen. Bis dahin ist der Vorgang nicht freigegeben.`
      : `${nach ? (ausgangVon(vorgang, nach) ? `${nameVon(nach)}: „${ausgaenge[stammVon(nach)]?.[ausgangVon(vorgang, nach)]?.wort ?? ausgangVon(vorgang, nach)}“ gewählt. ` : `${nameVon(nach)} hat zugestimmt. `) : ""}Ob noch eine Freigabe nötig ist, steht erst mit ${fehlt.join(", ")} fest: bitte nachtragen. Bis dahin ist der Vorgang nicht freigegeben.`;
  /**
   * Was der Plan vor der Entscheidung verlangt (Schätzung, Kostenvoranschlag) und was noch fehlt: nach dem Ja der ersten Stufe geht
   * der Vorgang erst damit weiter (Fremdtests 14 und 15 nach K38). Nicht bei einem ablehnenden Ausgang: dort ist nichts mehr zu rechnen.
   */
  async function fehltVorher(vorgang, nach) {
    const fehlt = nach && !ausgaenge[stammVon(nach)]?.[ausgangVon(vorgang, nach)]?.nein ? [...((await vorEntscheidung(vorgang)) ?? [])] : [];
    if (fehlt.length) fehlt.vorher = true;
    return fehlt;
  }
  /** Was vor dem nächsten Schritt noch fehlt: erst, was der Plan vor der Entscheidung verlangt, dann, woran die nächste Stufe hängt. */
  async function nochOffen(vorgang, nach) {
    const vorher = await fehltVorher(vorgang, nach);
    return vorher.length ? vorher : await wartetAuf(vorgang, nach ? stammVon(nach) : nach);
  }
  /** Der Anschluss, über den ein Flow startet: der erste über `geraet`, jeder weitere aus `geraete`. */
  const anschlussFuer = (name) => (!name || name === flow ? geraet : geraete[name] ?? null);
  /**
   * Bis wann der Flow `welcher` entscheiden soll, ab jetzt (`FRIST` in kern/weiter.mjs), als ISO-Zeitpunkt, oder
   * `null`. Arbeitstage zählen Montag bis Freitag, bis zum Ende des letzten; ein Start am Wochenende zählt ab Montag.
   */
  function fristBis(welcher) {
    // Der Zwilling nach einer Klärung hat nur eine Frist, wenn das Blatt ihm eine nennt (`FRIST` unter seinem Namen): er erbt
    // nicht die Frist der ersten Prüfung („am selben Arbeitstag“ gilt der neuen Reklamation, nicht dem Rückruf bei der Praxis,
    // Fremdtest 11 nach K37, Runde 1). Der eilige Zwilling hat seine eigene Frist ohnehin.
    const ausKlaerung = Object.values(klaerung).includes(welcher);
    const f = frist[welcher] ?? (ausKlaerung ? null : frist[stammVon(welcher)]);
    return bisWann(f, jetzt());
  }
  /** Ob die Frist der App am Vorgang (`frist_bis`) noch läuft. */
  /** Ob das Blatt dieser Stufe keine Frist gibt (`null` in `FRIST`); ein Zwilling nach der Klärung ohne eigene hat keine. */
  const ohneFrist = (welcher) => (frist[welcher] !== undefined ? frist[welcher] === null : Object.values(klaerung).includes(welcher) || frist[stammVon(welcher)] === null);
  const fristLaeuft = (vorgang) => Boolean(vorgang?.frist_bis) && new Date(vorgang.frist_bis).getTime() > new Date(jetzt()).getTime();
  /** Der Vorgang, der eben an `welcher` zu warten begann, mit der Frist dieser Stufe. */
  async function mitFrist(vorgang, welcher) {
    if (!vorgang || typeof ablage.fristSetzen !== "function") return vorgang;
    return (await ablage.fristSetzen(vorgang.id, fristBis(welcher))) ?? vorgang;
  }

  /**
   * Wartet der Vorgang im Zwilling nach der Klärung (`KLAERUNG`)? Dann fragt eine neue Anfrage derselben Stufe (Entscheidung
   * zählt nicht, Frist des Geräts lief ab) wieder den Zwilling an, nicht die erste Prüfung: sonst fehlte der Ausgang der Klärung
   * („Nacharbeit“), und der Fall trüge eine Frist, die die Klärung nicht hat (Fremdtest 11 nach K38, Runde 3).
   */
  const imKlaerungsZwilling = (vorgang) => Boolean(vorgang?.flow) && Object.values(klaerung).includes(vorgang.flow);

  /** Steht ein Vorgang in Arbeit nach dem Nein einer späteren Stufe, und das Ja davor gilt neu eingereicht weiter? */
  async function jaDavorGilt(vorgang) {
    const f = vorgang?.flow;
    if (!f || vorgang.status !== IN_ARBEIT || Object.values(klaerung).includes(f)) return false;
    if (f.startsWith("weiter:")) return f.length > "weiter:".length;
    return (await stufeDavor(vorgang, f)) !== null;
  }

  /** Vorgänge, für die gerade die nächste Stufe angefordert wird: zwei Abfragen starten sie nicht doppelt. */
  const { unterwegs, versucht: zuletztVersucht, reihe } = merker;

  /**
   * An einem Vorgang arbeitet immer nur einer: was seinen Stand ändert, läuft je Nummer nacheinander. Öffnen zwei Menschen die
   * Liste im selben Augenblick, hält jeder den Stand von eben in der Hand; ohne die Reihe schrieb der zweite „genehmigt“, während
   * der erste die nächste Stufe anforderte, und deren Entscheider wurde nie gefragt.
   */
  async function nacheinander(id, tun) {
    const davor = reihe.get(id) ?? Promise.resolve();
    const dran = davor.then(tun, tun);
    const ende = dran.catch(() => null);
    reihe.set(id, ende);
    try {
      return await dran;
    } finally {
      if (reihe.get(id) === ende) reihe.delete(id);
    }
  }

  /** `tun` mit dem Vorgang, wie er jetzt ist, wenn sein Stand noch der ist, den der Aufrufer sah; sonst hat ihn schon jemand weitergebracht. */
  const wennNochSo = (gesehen, tun) =>
    nacheinander(gesehen.id, async () => {
      const da = await ablage.eines(gesehen.id);
      if (!da) return gesehen;
      const gleich = da.status === gesehen.status && String(da.lauf ?? "") === String(gesehen.lauf ?? "") && (da.flow ?? null) === (gesehen.flow ?? null);
      return gleich ? await tun(da) : da;
    });

  /**
   * Einen Flow für einen Vorgang starten. Zurück kommt `{ lauf, fehler }` wie von `flowStarten`, oder
   * ein Satz, warum keiner startete: kein Anschluss für den Flow, oder die Regel lässt niemanden zu.
   */
  async function starten(vorgang, gewuenscht, { ausKlaerung = false, zusatz = "" } = {}) {
    // Ein eiliger Fall läuft im Zwilling mit der kürzeren Frist, wenn es einen gibt; ein Fall zurück aus der Klärung einer
    // späteren Stufe im Zwilling mit dem Ausgang, den erst die Klärung bringt (`KLAERUNG`, Fremdtest 11 nach K35, Runde 3).
    const zwilling = eilig[gewuenscht];
    const welcher = ausKlaerung && klaerung[gewuenscht] ? klaerung[gewuenscht] : zwilling && (await eilFall(vorgang, zwilling.wort)) ? zwilling.flow : gewuenscht;
    const ziel = anschlussFuer(welcher);
    if (!ziel) {
      return { lauf: null, fehler: `Für den Flow ${welcher} hat ${name} keinen Anschluss: in backend/server.mjs fehlt er unter \`geraete\`.` };
    }
    const freigabe = mitEntscheider(await regel(vorgang, { flow: welcher }), stammVon(welcher));
    if (typeof freigabe === "string") return { lauf: null, fehler: freigabe, regel: true };
    // Der Titel steht vorn an jeder Freigabe des Laufs, und die Karte sieht jeder, der entscheiden darf:
    // wie die Anfrage selbst nennt er einen Verweis (Nummer, Einreicher), nie Titel oder Text des Vorgangs.
    const gestartet = await ziel.flowStarten(
      { ...(await argumente(vorgang)), vorgang: String(vorgang.id), von: vorgang.von },
      { einreicher: vorgang.von === "unbekannt" ? null : vorgang.von, freigabe, titel: `${zwilling && welcher === zwilling.flow ? "Eilig: " : ""}Vorgang ${vorgang.id} von ${vorgang.von}${zusatz}` }
    );
    return { ...gestartet, flow: welcher };
  }

  /**
   * Die Regel des Laufs, enger gezogen auf den Entscheider der Stufe (`ENTSCHEIDER` in kern/weiter.mjs): nennt
   * das Blatt eine Person oder Rolle, entscheidet nur sie, nicht jeder im Kreis (Fremdtests 11 und 12). Nennt
   * die Regel schon Konten, bleiben die, die beide nennen; bleibt niemand, startet kein Lauf.
   */
  function mitEntscheider(freigabe, stufe) {
    const soll = entscheider[stufe];
    if (!soll || typeof freigabe === "string") return freigabe;
    const da = freigabe?.entscheider ?? null;
    if (!da) return { ...(freigabe ?? {}), entscheider: soll.konten ? { konten: [...soll.konten] } : { rolle: soll.rolle } };
    if (soll.konten && da.konten) {
      const beide = da.konten.filter((k) => soll.konten.includes(k));
      if (!beide.length) return `Die Stufe „${nameVon(stufe)}“ entscheidet nur ${soll.konten.join(", ")}, und für diesen Vorgang ist keiner davon zuständig.`;
      return { ...freigabe, entscheider: { konten: beide } };
    }
    // Rolle und Konten zugleich kann eine Regel nicht nennen: dann gilt die engere, die der Konten.
    return { ...freigabe, entscheider: da.konten ? da : soll.konten ? { konten: [...soll.konten] } : da };
  }

  /**
   * Nach dem Ja einer Stufe: kommt noch eine? Dann startet sie, und der Vorgang wartet weiter, mit dem
   * neuen Lauf. Zurück kommt der Vorgang danach, oder `null`, wenn keine Stufe mehr kommt.
   */
  async function naechsteStufe(vorgang, freigabe) {
    const jetzt = vorgang.flow || flow;
    const vorher = await fehltVorher(vorgang, jetzt);
    const danach = vorher.length ? null : await weiterNach(vorgang, jetzt);
    if (!danach) {
      // Hängt die nächste Stufe an einem Wert, der noch fehlt, ist der Vorgang noch nicht freigegeben.
      const fehlt = vorher.length ? vorher : await wartetAuf(vorgang, jetzt ? stammVon(jetzt) : jetzt);
      if (!fehlt.length) return null;
      await melde(vorgang, "genehmigt", freigabe.entschieden_von, { flow: jetzt, wartet_auf: [...fehlt] });
      return await ablage.fortschreiben(vorgang.id, { ...vorgang, status: ANGABE_FEHLT, entschieden_von: freigabe.entschieden_von || null, begruendung: null, bemerkung: null, hinweis: fehltSatz(fehlt, jetzt, vorgang) });
    }
    if (danach === jetzt) {
      return await ablage.fortschreiben(vorgang.id, { ...vorgang, hinweis: `Nach dem Ja in ${jetzt} nennt die App denselben Flow noch einmal; das wäre eine Schleife (backend/kern/weiter.mjs).` });
    }
    if (typeof ablage.weiterLaufen !== "function") {
      return await ablage.fortschreiben(vorgang.id, { ...vorgang, hinweis: `Nach dem Ja kommt ${danach}, und die Ablage dieser App kennt keinen zweiten Lauf (weiterLaufen fehlt in backend/ablage/vorgaenge.mjs).` });
    }
    await melde(vorgang, "genehmigt", freigabe.entschieden_von, { flow: jetzt, weiter: danach, ...(ausgangVon(vorgang, jetzt) ? { ausgang: ausgangVon(vorgang, jetzt) } : {}) });
    const { lauf, fehler, gesperrt, flow: gestartet } = await starten({ ...vorgang, flow: danach }, danach);
    if (gesperrt && typeof ablage.zurueckInArbeit === "function") {
      return await gesperrtZurueck(vorgang, danach, `„${nameVon(jetzt)}“ ist entschieden, „${nameVon(danach)}“ wurde noch nicht gefragt.`, fehler);
    }
    if (lauf === null) {
      return await ablage.fortschreiben(vorgang.id, {
        ...vorgang,
        status: "ohne lauf",
        entschieden_von: freigabe.entschieden_von || null,
        hinweis: `„${nameVon(jetzt)}“ hat zugestimmt; die nächste Stufe („${nameVon(danach)}“) kam nicht zustande: ${ohneBitte(fehler)} ${VONSELBST}`,
      });
    }
    await melde(vorgang, "eingereicht", vorgang.von, { lauf, flow: gestartet ?? danach });
    return await mitFrist(await ablage.weiterLaufen(vorgang.id, { lauf, flow: gestartet ?? danach }), gestartet ?? danach);
  }

  /**
   * Der Flow, nach dessen Ja `welcher` kam, oder `null`, wenn `welcher` beim Einreichen kam. Gefragt wird
   * `weiter` selbst, mit jedem Flow, den die App kennt: so steht die Reihenfolge an einer Stelle.
   */
  async function stufeDavor(vorgang, welcher) {
    const stufe = stammVon(welcher);
    // Erst der Code und wer an diesem Vorgang entschied, dann die Werte: nach „Kleinere Gutschrift: 250 Euro“ nennt `weiter` die
    // Stufe nicht mehr, und ohne diese Zeile galt das Ja davor als nicht mehr da (Titel und Text gingen auf).
    const stand = ((await davor(stufe)) ?? []).filter((nach) => nach && vorgang.entschieden_je?.[nach]);
    if (stand.length) return stand.at(-1);
    if ((await weiterNach(vorgang, null)) === stufe) return null;
    for (const kandidat of [flow, ...Object.keys(geraete)].filter((k) => !zwillinge[k])) {
      if (kandidat !== stufe && (await weiterNach(vorgang, kandidat)) === stufe) return kandidat;
    }
    return null;
  }

  /** Ein Ereignis an den, der mitschreibt. Was dabei scheitert, hält den Vorgang nicht an. */
  async function melde(vorgang, was, wer, angaben = null) {
    try {
      await melden({ vorgang, was, wer: wer || null, angaben });
    } catch (fehler) {
      process.stderr.write(`Verlauf: "${was}" an Vorgang ${vorgang?.id} nicht mitgeschrieben: ${fehler.message}\n`);
    }
  }

  /** Die Stufe, an die ein Vorgang aus der Arbeit wieder geht; `null`: beim ersten Einreichen fragt `weiter` neu, mit den Angaben, wie sie dann sind. */
  async function wiederAn(vorgang, welcher) {
    if (Object.values(klaerung).includes(welcher)) return welcher;
    return (await stufeDavor(vorgang, welcher)) === null ? null : stammVon(welcher);
  }

  /**
   * Eine spätere Stufe darf gerade nicht starten, weil ihre Inhalte an einen Anbieter gingen (`gesperrt` aus
   * `flowStarten`): das Gerät hat gewechselt, während der Vorgang lief. Er geht zurück in Arbeit, mit allem, was
   * darin steht, und neu eingereicht an genau diese Stufe; was davor genehmigt war, bleibt. Auf „ohne lauf“
   * käme er nicht weiter, auch wenn die Freigabe für den Anbieter längst da ist.
   */
  async function gesperrtZurueck(vorgang, welcher, davor, fehler) {
    await melde(vorgang, "nicht angefragt", null, { flow: stammVon(welcher), grund: "Anbieter nicht freigegeben" });
    return await ablage.zurueckInArbeit(vorgang.id, { flow: await wiederAn(vorgang, welcher), hinweis: `${davor} ${fehler} ${BLEIBT}` });
  }

  /**
   * Ein wartender Vorgang, zu dem keine Freigabe da ist: hat das Gerät den Lauf abgebrochen, bevor
   * es jemanden gefragt hat? Dann wartet niemand auf ihn, und stünde er weiter auf „wartet“, fände
   * das erst jemand, der nachfragt. Ohne KI am Gerät geht das jedem Lauf so, der eine braucht.
   *
   * Der Vorgang geht zurück in Arbeit, mit allem, was darin steht, und neu eingereicht an dieselbe
   * Stufe. Läuft der Lauf noch oder sagt das Gerät nichts, bleibt alles, wie es ist.
   */
  async function ohneFreigabe(vorgang) {
    if (vorgang.status !== "wartet" || typeof ablage.zurueckInArbeit !== "function") return vorgang;
    const jetzt = vorgang.flow || flow;
    const anschluss = anschlussFuer(jetzt) ?? geraet;
    const lauf = typeof anschluss.lauf === "function" ? await anschluss.lauf(vorgang.lauf) : null;
    if (lauf?.status !== "fehler") return vorgang;
    // Zwischen der Liste und dieser Frage kann eine Freigabe dazugekommen sein: dann gilt sie.
    const neu = await geraet.freigaben();
    if (neu.fehler || neu.eintraege.some((eintrag) => String(eintrag.lauf) === String(vorgang.lauf))) return vorgang;
    const fehltKi = typeof anschluss.fehltKi === "function" && (await anschluss.fehltKi());
    await melde(vorgang, "nicht angefragt", null, { flow: stammVon(jetzt), grund: fehltKi ? "keine KI am Gerät" : "Lauf gescheitert" });
    return await ablage.zurueckInArbeit(vorgang.id, {
      flow: await wiederAn(vorgang, jetzt),
      hinweis:
        `„${nameVon(jetzt)}“ wurde nicht gefragt: ` +
        (fehltKi
          ? "an diesem Gerät ist keine KI eingerichtet, und ohne sie startet es diesen Ablauf nicht. Der Administrator richtet sie am Gerät ein. "
          : "das Gerät hat den Ablauf vorher abgebrochen. Den Grund sieht der Administrator am Gerät. ") +
        "Der Vorgang ist zurück in Arbeit, alle Angaben sind noch da, und er lässt sich danach neu einreichen.",
    });
  }

  /**
   * Gleich nach dem Einreichen, wenn dem Gerät für diesen Flow eine KI fehlt: der Lauf scheitert in
   * Sekundenbruchteilen, und der Mensch steht noch vor dem Formular. Er soll es dort erfahren und nicht
   * erst beim nächsten Öffnen. Jeder andere Lauf wartet auf seine Freigabe, und hier wartet niemand.
   */
  async function gleichGescheitert(vorgang) {
    const anschluss = anschlussFuer(vorgang.flow) ?? geraet;
    if (typeof anschluss.fehltKi !== "function" || !(await anschluss.fehltKi())) return vorgang;
    for (let mal = 0; mal < 5; mal += 1) {
      const danach = await ohneFreigabe(vorgang);
      if (danach.status !== "wartet") return danach;
      await new Promise((weiterfragen) => setTimeout(weiterfragen, 300));
    }
    return vorgang;
  }

  /**
   * Den Stand eines Vorgangs nachziehen.
   *
   * Gesucht wird die Freigabe zu genau diesem Lauf. Ist keine dabei, bleibt der
   * Vorgang, wie er ist: eine Freigabe, die noch nicht in der Liste steht, ist
   * keine Aussage darüber, dass niemand entschieden hat. Nur wenn der Lauf selbst
   * gescheitert ist, geht der Vorgang zurück (`ohneFreigabe`).
   */
  async function nachziehen(vorgang, freigaben) {
    if (freigaben.fehler) {
      return await ablage.fortschreiben(vorgang.id, { ...vorgang, hinweis: freigaben.fehler });
    }
    const freigabe = freigaben.eintraege.find((eintrag) => String(eintrag.lauf) === String(vorgang.lauf));
    if (!freigabe) return await ohneFreigabe(vorgang);
    // An einer Weiche (Kontrakt 16) steht der gewählte Ausgang an der Freigabe; „ja“ und „nein“ sind keiner.
    const gewaehlt = freigaben.eintraege
      .filter((eintrag) => String(eintrag.lauf) === String(vorgang.lauf))
      .map((eintrag) => eintrag.ausgang)
      .find((a) => typeof a === "string" && a && a !== "ja" && a !== "nein");

    let stand = STATUS[freigabe.status];
    if (!stand) {
      return await ablage.fortschreiben(vorgang.id, {
        ...vorgang,
        hinweis: `Das Gerät nennt die Freigabe "${freigabe.status}", und diesen Stand kennt ${name} nicht.`,
      });
    }

    // Eine Entscheidung eines Kontos, das `ENTSCHEIDER` nicht nennt, fragt die Stufe neu an, mit denselben Konten.
    async function neuAnfragen(stufe, satz) {
      if (typeof ablage.weiterLaufen === "function" && !unterwegs.has(vorgang.id)) {
        unterwegs.add(vorgang.id);
        try {
          const { lauf, fehler, gesperrt, flow: gestartet } = await starten(vorgang, stufe, { ausKlaerung: imKlaerungsZwilling(vorgang) });
          if (gesperrt && typeof ablage.zurueckInArbeit === "function") return await gesperrtZurueck(vorgang, stufe, `${satz}.`, fehler);
          if (lauf !== null) {
            const neu = await ablage.weiterLaufen(vorgang.id, { lauf, flow: gestartet ?? stufe });
            return await ablage.fortschreiben(vorgang.id, { ...neu, hinweis: `${satz}; die Stufe ist neu angefragt.` });
          }
        } finally {
          unterwegs.delete(vorgang.id);
        }
      }
      return await ablage.fortschreiben(vorgang.id, {
        ...vorgang,
        status: "ohne entscheidung",
        entschieden_von: freigabe.entschieden_von,
        hinweis: `${satz}; die Stufe wird neu angefragt, sobald das Gerät sie annimmt.`,
      });
    }

    // Nicht genannt (K38, Fremdtests 11 und 15 nach K38, Runde 1): nennt `ENTSCHEIDER` für die Stufe Konten, zählt nur deren
    // Entscheidung. Die App nennt sie dem Gerät beim Start; lässt das Gerät doch jemand anderen entscheiden (ein Administrator,
    // der den Kreis in der Verwaltung weiter zog), zählt es nicht, und die Stufe wird neu angefragt. Das steht vor der
    // Zuständigkeit der Mandanten (Muster 7), die dieselben Konten fragt und den Grund sonst „nicht mehr zuständig“ nennt.
    if (freigabe.entschieden_von && (stand === "genehmigt" || stand === "abgelehnt")) {
      const stufe = stammVon(vorgang.flow || flow);
      const soll = entscheider[stufe];
      if (Array.isArray(soll?.konten) && soll.konten.length && !soll.konten.includes(freigabe.entschieden_von)) {
        await melde(vorgang, "nicht gezählt", freigabe.entschieden_von, { grund: "nicht genannt", flow: stufe });
        return await neuAnfragen(stufe, `${freigabe.entschieden_von} hat „${nameVon(stufe)}“ entschieden, entscheiden soll laut Plan ${soll.konten.join(" oder ")}. Die Entscheidung zählt nicht`);
      }
    }

    // Entschieden hat jemand, der für diesen Vorgang nicht mehr zuständig
    // ist. Das Gerät hat es angenommen, die App zählt es nicht.
    if (freigabe.entschieden_von && (stand === "genehmigt" || stand === "abgelehnt")) {
      if (!(await zustaendig(vorgang, freigabe.entschieden_von, { flow: vorgang.flow || flow }))) {
        await melde(vorgang, "nicht gezählt", freigabe.entschieden_von, { grund: "nicht mehr zuständig" });
        return await ablage.fortschreiben(vorgang.id, {
          ...vorgang,
          status: "ohne entscheidung",
          entschieden_von: freigabe.entschieden_von,
          hinweis: `${freigabe.entschieden_von} hat entschieden und ist für diesen Vorgang nicht mehr zuständig. Die Entscheidung zählt nicht; die Stufe wird neu angefragt, sobald jemand zuständig ist.`,
        });
      }
    }

    // Vier Augen (Fremdtest 11 nach K37, Runde 1): wer an diesem Vorgang schon eine andere Stufe entschieden hat, entscheidet
    // diese nicht; ebenso, wer in der Klärung den Wert nach dem Nein eintrug (`klaerung`, wege/datensaetze.mjs). „Frau Brückner wählt Labor“ und „der Inhaber stimmt zu“ sind zwei Menschen, auch wenn beide Administratoren
    // sind und der Kreis am Gerät beide nennt. Nennt `ENTSCHEIDER` für diese Stufe genau dieses eine Konto, gilt das Blatt.
    if (freigabe.entschieden_von && (stand === "genehmigt" || stand === "abgelehnt")) {
      const stufe = stammVon(vorgang.flow || flow);
      const soll = entscheider[stufe];
      const nurEr = Array.isArray(soll?.konten) && soll.konten.length === 1 && soll.konten[0] === freigabe.entschieden_von;
      const schon = Object.entries(vorgang.entschieden_je ?? {}).filter(([s, konto]) => s !== stufe && konto === freigabe.entschieden_von).map(([s]) => s);
      if (schon.length && !nurEr) {
        await melde(vorgang, "nicht gezählt", freigabe.entschieden_von, { grund: "vier augen", flow: stufe, schon });
        const tat = (s) => (s === "klaerung" ? "in der Klärung den Wert nach dem Nein eingetragen" : `„${nameVon(s)}“ entschieden`);
        const satz = `${freigabe.entschieden_von} hat an diesem Vorgang schon ${schon.map(tat).join(" und ")}; „${nameVon(stufe)}“ entscheidet jemand anderes. Die Entscheidung zählt nicht`;
        if (typeof ablage.weiterLaufen === "function" && !unterwegs.has(vorgang.id)) {
          unterwegs.add(vorgang.id);
          try {
            const { lauf, fehler, gesperrt, flow: gestartet } = await starten(vorgang, stufe, { ausKlaerung: imKlaerungsZwilling(vorgang) });
            if (gesperrt && typeof ablage.zurueckInArbeit === "function") return await gesperrtZurueck(vorgang, stufe, `${satz}.`, fehler);
            if (lauf !== null) {
              const neu = await ablage.weiterLaufen(vorgang.id, { lauf, flow: gestartet ?? stufe });
              return await ablage.fortschreiben(vorgang.id, { ...neu, hinweis: `${satz}; die Stufe ist neu angefragt.` });
            }
          } finally {
            unterwegs.delete(vorgang.id);
          }
        }
        return await ablage.fortschreiben(vorgang.id, { ...vorgang, status: "ohne entscheidung", hinweis: `${satz}; die Stufe wird neu angefragt, sobald das Gerät sie annimmt.` });
      }
      if (typeof ablage.entscheiderMerken === "function" && vorgang.entschieden_je?.[stufe] !== freigabe.entschieden_von) {
        await ablage.entscheiderMerken(vorgang.id, stufe, freigabe.entschieden_von);
      }
      vorgang = { ...vorgang, entschieden_je: { ...(vorgang.entschieden_je ?? {}), [stufe]: freigabe.entschieden_von } };
    }

    // Ein ablehnender Ausgang („Zurückweisung“, `nein: true` in `AUSGAENGE`) ist seit Kontrakt 17 ein Knopf wie die anderen: das
    // Gerät meldet ihn als Ja mit diesem Ausgang. Für die App ist er das Nein, das diesen Ausgang wählt (unten, `neinAusgang`).
    const alsNein = Boolean(gewaehlt && stand === "genehmigt" && ausgaenge[stammVon(vorgang.flow || flow)]?.[gewaehlt]?.nein);
    if (alsNein) stand = "abgelehnt";

    // Ein Ausgang, den erst die Klärung nach dem Nein einer späteren Stufe bringt (`nachKlaerung` in `AUSGAENGE`), gilt erst,
    // wenn diese Weiche schon einmal entschieden hat: beim ersten Mal gewählt, ginge die spätere Stufe nie (Fremdtest 11
    // nach K35, Runde 2). Der Vorgang geht dann zurück in Arbeit, mit dem Satz dazu, und wird neu eingereicht.
    if (gewaehlt && stand === "genehmigt" && ausgaenge[stammVon(vorgang.flow || flow)]?.[gewaehlt]?.nachKlaerung && !ausgangVon(vorgang, vorgang.flow || flow)) {
      const stufe = stammVon(vorgang.flow || flow);
      const wort = ausgaenge[stufe][gewaehlt].wort ?? gewaehlt;
      const andere = Object.entries(ausgaenge[stufe]).filter(([, a]) => !a.nachKlaerung && !a.nein).map(([, a]) => `„${a.wort}“`);
      const hinweis = `„${wort}“ gilt erst nach der Klärung, die ein späteres Nein anstößt. Beim ersten Mal ist ${andere.join(" oder ")} zu wählen: bitte neu einreichen.`;
      await melde(vorgang, "ausgang zu früh", freigabe.entschieden_von, { flow: stufe, ausgang: gewaehlt });
      return await ablage.fortschreiben(vorgang.id, { ...vorgang, status: "in arbeit", entschieden_von: freigabe.entschieden_von, hinweis });
    }

    // Den Ausgang behält der Vorgang: `weiter` braucht ihn nach dem Ja, nach einem Nachtrag und nach einer Klärung.
    if (gewaehlt && stand === "genehmigt" && ausgangVon(vorgang, vorgang.flow || flow) !== gewaehlt) {
      const stufe = stammVon(vorgang.flow || flow);
      vorgang = { ...vorgang, ausgaenge: { ...(vorgang.ausgaenge ?? {}), [stufe]: gewaehlt } };
      if (typeof ablage.ausgangMerken === "function") await ablage.ausgangMerken(vorgang.id, stufe, gewaehlt);
      // Die Begründung zum Ausgang (Kontrakt 17) geht mit: die App legt sie als Notiz an den Vorgang, dort liest sie die nächste Stufe.
      await melde(vorgang, "ausgang", freigabe.entschieden_von, { flow: stufe, ausgang: gewaehlt, wort: ausgaenge[stufe]?.[gewaehlt]?.wort ?? gewaehlt, name: nameVon(stufe), ...(freigabe.begruendung ? { begruendung: freigabe.begruendung } : {}) });
    }

    // Ja in dieser Stufe, und es kommt noch eine: der Vorgang wartet weiter, mit dem Lauf der nächsten.
    if (stand === "genehmigt" && vorgang.status === "wartet" && !unterwegs.has(vorgang.id)) {
      unterwegs.add(vorgang.id);
      try {
        const weiterGelaufen = await naechsteStufe(vorgang, freigabe);
        if (weiterGelaufen) return weiterGelaufen;
      } finally {
        unterwegs.delete(vorgang.id);
      }
    }

    // Die Frist lief ab, und niemand hat entschieden: das ist kein Nein. Dieselbe Stufe wird neu angefragt, der Vorgang
    // bleibt beim Entscheider und trägt „überfällig“ (die Frist bleibt die alte). Bis Runde 3 nach K34 ging er zurück in
    // Arbeit und lag, bis jemand ihn neu einreichte: ein Notfall fiel nach einer Stunde aus der Liste (Fremdtests 12, 13).
    // Nur wenn kein neuer Lauf zustande kommt, geht er zurück in Arbeit.
    let gesperrtWeil = null;
    if (stand === "abgelaufen" && vorgang.status === "wartet" && typeof ablage.weiterLaufen === "function" && !unterwegs.has(vorgang.id)) {
      const stufe = vorgang.flow || flow;
      unterwegs.add(vorgang.id);
      try {
        const { lauf, fehler, gesperrt, flow: gestartet } = await starten(vorgang, stammVon(stufe), { ausKlaerung: imKlaerungsZwilling(vorgang) });
        if (gesperrt) gesperrtWeil = fehler;
        if (lauf !== null) {
          await melde(vorgang, "abgelaufen", null, { flow: stammVon(stufe), neu_angefragt: true, lauf });
          const neu = await ablage.weiterLaufen(vorgang.id, { lauf, flow: gestartet ?? stufe });
          return await ablage.fortschreiben(vorgang.id, {
            ...neu,
            // Nennt das Blatt für die Stufe keine Frist, ist nichts überfällig: das Gerät hat nur nach seiner Zeit neu angefragt
            // (Fremdtest 12 nach K35: „Leitung“ ohne Frist trug nach einem Tag „überfällig“).
            // Läuft die Frist der App noch (`frist_bis`, „am selben Tag“ bis Tagesende), hat nur das Gerät nach seinen Minuten neu
            // angefragt: der Vorgang ist noch nicht überfällig (Fremdtest 13 nach K36: Kühlware um 16 Uhr „überfällig“).
            hinweis: !ohneFrist(stufe) && !(fristLaeuft(vorgang))
              ? `Die Frist von „${nameVon(stufe)}“ ist abgelaufen, ohne dass jemand entschieden hat. Die Stufe ist neu angefragt, der Vorgang ist überfällig.`
              : fristLaeuft(vorgang)
                ? `„${nameVon(stufe)}“ hat noch nicht entschieden; das Gerät hat die Stufe nach seiner Wartezeit neu angefragt. Die Frist läuft noch bis ${new Date(vorgang.frist_bis).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" })}.`
                : `„${nameVon(stufe)}“ hat noch nicht entschieden; das Gerät hat die Stufe nach seiner Wartezeit neu angefragt. Eine Frist nennt das Blatt hier nicht.`,
          });
        }
      } finally {
        unterwegs.delete(vorgang.id);
      }
    }
    if (stand === "abgelaufen" && vorgang.status === "wartet" && typeof ablage.zurueckInArbeit === "function") {
      const stufe = vorgang.flow || flow;
      await melde(vorgang, "abgelaufen", null, { flow: stammVon(stufe) });
      return await ablage.zurueckInArbeit(vorgang.id, {
        flow: stammVon(stufe),
        fristBleibt: true,
        hinweis: `Die Frist von „${nameVon(stufe)}“ ist abgelaufen, ohne dass jemand entschieden hat. Der Vorgang ist zurück in Arbeit; neu eingereicht geht er wieder an „${nameVon(stufe)}“.${gesperrtWeil ? ` ${gesperrtWeil}` : ""}`,
      });
    }

    // Nein, und das Blatt sagt: dann wird geklärt, nicht abgelehnt (`BEI_NEIN` in kern/weiter.mjs, „klaeren“). Der
    // Vorgang geht zurück in Arbeit, ohne Lauf: er lässt sich ändern und nach der Klärung neu einreichen. In jeder
    // Stufe, auch der ersten (Fremdtest 6 nach PR 141: „bei Nein klären sie eine günstigere Lösung“).
    const jetzt = vorgang.flow || flow;
    // Die Begründung einer Stufe mit eingeschränkter Sicht steht nur in der gefilterten Notiz (K37, Fremdtests 11, 12 und 14
    // nach K36, Runde 4: „zu teuer, 520 €“ stand als Grund an der Karte, für jeden, auch ohne Sicht auf den Betrag).
    // Auch eine Begründung, die ein eingeschränktes Feld nennt (Bezeichnung oder Wert), in einer Stufe ohne solche Felder:
    // „Fehler beim Labor, Materialkosten 380 Euro“ an der Prüfung (Fremdtests 11, 13 und 15 nach K37, Runde 1).
    const geheimHier = freigabe.begruendung ? (await geheim(stammVon(jetzt), freigabe.begruendung, vorgang)) ?? [] : [];
    const nurFuer = () => geheimHier;
    const offeneBegruendung = (stufe) => (nurFuer(stufe).length ? null : freigabe.begruendung || null);
    const grundTeil = (stufe, vor) =>
      !freigabe.begruendung ? "" : nurFuer(stufe).length ? `; die Begründung steht unter „Notizen“ (sichtbar für alle, die ${nurFuer(stufe).map((x) => `„${x}“`).join(" oder ")} sehen)` : `${vor}${String(freigabe.begruendung).trim().replace(/[.!?]+$/, "")}`;
    // Nein an einer Weiche, deren einer Ausgang „Ablehnung“ heißt: das Nein ist dieser Ausgang (`BEI_NEIN` „ausgang:<kennung>“).
    // Der Vorgang ist entschieden, mit der Begründung, und es geht weiter wie nach diesem Ausgang; sonst stünden „Ablehnen“
    // und „Ablehnung“ als zwei Knöpfe nebeneinander (Fremdtest 13 nach K34, Runde 4).
    const neinAusgang = alsNein ? gewaehlt : /^ausgang:(.+)$/.exec(String(beiNein[stammVon(jetzt)] ?? ""))?.[1] ?? null;
    if (stand === "abgelehnt" && vorgang.status === "wartet" && neinAusgang && !unterwegs.has(vorgang.id)) {
      const stufe = stammVon(jetzt);
      const wort = ausgaenge[stufe]?.[neinAusgang]?.wort ?? neinAusgang;
      vorgang = { ...vorgang, ausgaenge: { ...(vorgang.ausgaenge ?? {}), [stufe]: neinAusgang } };
      if (typeof ablage.ausgangMerken === "function") await ablage.ausgangMerken(vorgang.id, stufe, neinAusgang);
      await melde(vorgang, "ausgang", freigabe.entschieden_von, { flow: stufe, ausgang: neinAusgang, wort, name: nameVon(stufe), ...(freigabe.begruendung ? { begruendung: freigabe.begruendung } : {}) });
      unterwegs.add(vorgang.id);
      try {
        const weiterGelaufen = await naechsteStufe(vorgang, freigabe);
        if (weiterGelaufen) return weiterGelaufen;
      } finally {
        unterwegs.delete(vorgang.id);
      }
      // Ohne Stufe danach ist der Vorgang abgelehnt, mit dem Ausgang am Vorgang: so steht er am Board unter der Spalte
      // „abgelehnt“ und nicht zwischen den Vorgängen, die weitergehen (Fremdtests 13 und 14 nach K35).
      return await ablage.fortschreiben(vorgang.id, {
        ...vorgang,
        status: "abgelehnt",
        entschieden_von: freigabe.entschieden_von || null,
        begruendung: offeneBegruendung(stufe),
        bemerkung: `${nameVon(stufe)}: „${wort}“${grundTeil(stufe, ", Begründung: ")}.`,
        hinweis: null,
      });
    }
    if (stand === "abgelehnt" && vorgang.status === "wartet" && beiNein[stammVon(jetzt)] === "klaeren" && typeof ablage.zurueckInArbeit === "function") {
      await melde(vorgang, "abgelehnt", freigabe.entschieden_von, { flow: jetzt, name: nameVon(jetzt), es_gilt: "klaeren", ...(freigabe.begruendung ? { begruendung: freigabe.begruendung } : {}) });
      // Was vor dieser Stufe genehmigt war, bleibt, und neu eingereicht geht der Vorgang wieder an genau diese Stufe
      // („die Reklamation geht dann neu an den Geschäftsführer“), auch wenn ihre Bedingung nach der Änderung nicht
      // mehr gilt: wer Nein gesagt hat, sieht die Änderung (Fremdtest 10 nach PR 141, 7.900 statt 14.800 Euro).
      // Sagt das Blatt, wer klärt, und entscheidet der eine frühere Stufe („Frau Brückner prüft noch einmal“,
      // `KLAEREN_AN` in kern/weiter.mjs), geht der Vorgang neu eingereicht an diese Stufe; sonst an die, die Nein sagte.
      const ziel = klaerenAn[stammVon(jetzt)] ?? stammVon(jetzt);
      // Klärt der Entscheider einer früheren Stufe („Frau Brückner prüft noch einmal mit der Praxis“), muss niemand
      // etwas ändern: der Fall geht gleich an seine Stufe, statt in Arbeit zu liegen, bis ihn jemand neu einreicht
      // (Fremdtest 11 nach K34, Runde 3).
      let klaertSelbst = false;
      if (ziel !== "weiter" && ziel !== stammVon(jetzt) && typeof ablage.weiterLaufen === "function" && !unterwegs.has(vorgang.id)) {
        unterwegs.add(vorgang.id);
        try {
          klaertSelbst = true;
          const { lauf, flow: gestartet } = await starten({ ...vorgang, flow: ziel }, ziel, { ausKlaerung: true });
          if (lauf !== null) {
            await melde(vorgang, "eingereicht", freigabe.entschieden_von, { lauf, flow: gestartet ?? ziel, nach_nein: jetzt });
            const neu = await mitFrist(await ablage.weiterLaufen(vorgang.id, { lauf, flow: gestartet ?? ziel }), gestartet ?? ziel);
            return await ablage.fortschreiben(vorgang.id, {
              ...neu,
              hinweis: `„${nameVon(jetzt)}“ hat abgelehnt${freigabe.entschieden_von ? ` (${freigabe.entschieden_von})` : ""}${grundTeil(jetzt, ": ")}. Der Vorgang liegt zur Klärung wieder bei „${nameVon(ziel)}“.`,
            });
          }
        } finally {
          unterwegs.delete(vorgang.id);
        }
      }
      const neu = ziel === "weiter";
      const davor = ziel === stammVon(jetzt) || neu ? await stufeDavor(vorgang, jetzt) : null;
      const wohin = neu
        ? `Dann prüft die App neu, ob „${nameVon(jetzt)}“ noch einmal entscheidet`
        : `Dann geht er wieder an „${nameVon(ziel)}“`;
      const eintragen = (await nachNeinFelder(vorgang)) ?? [];
      const schritt = eintragen.length ? `${eintragen.map((x) => `„${x}“`).join(" oder ")} eintragen und neu einreichen` : "klären, ändern und neu einreichen";
      return await ablage.zurueckInArbeit(vorgang.id, {
        // "weiter:<stufe davor>": neu eingereicht fragt der Fall `weiter` ab dort, nicht die Stufe selbst.
        // Klärt eine frühere Stufe und kam ihr Zwilling eben nicht zustande, merkt sich der Vorgang den Zwilling: neu eingereicht
        // startet er ihn, mit dem Ausgang, den erst die Klärung bringt, und nicht die erste Prüfung, an deren Ende die Stufe, die
        // Nein sagte, ausbliebe (Fremdtest 11 nach K37, Runde 1).
        flow: neu ? `weiter:${davor ?? ""}` : ziel !== stammVon(jetzt) && klaerung[ziel] ? klaerung[ziel] : ziel,
        hinweis: `„${nameVon(jetzt)}“ hat abgelehnt${freigabe.entschieden_von ? ` (${freigabe.entschieden_von})` : ""}${grundTeil(jetzt, ": ")}. Der Vorgang ist zurück in Arbeit: ${schritt}. ${wohin}${davor ? `; das Ja von „${nameVon(davor)}“ bleibt` : ""}.${klaertSelbst ? ` „${nameVon(ziel)}“ ${KLAERUNG_HAENGT}. ${VONSELBST}` : ""}`,
      });
    }

    // Nein in einer späteren Stufe, nach der das Ja davor stehen bleibt (`BEI_NEIN` in kern/weiter.mjs).
    if (stand === "abgelehnt" && vorgang.status === "wartet" && stammVon(jetzt) !== flow && beiNein[stammVon(jetzt)] === "genehmigt") {
      await melde(vorgang, "abgelehnt", freigabe.entschieden_von, { flow: jetzt, name: nameVon(jetzt), es_gilt: "genehmigt", ...(freigabe.begruendung ? { begruendung: freigabe.begruendung } : {}) });
      return await ablage.fortschreiben(vorgang.id, {
        status: "genehmigt",
        entschieden_von: freigabe.entschieden_von || null,
        begruendung: offeneBegruendung(jetzt),
        bemerkung: `„${nameVon(jetzt)}“ hat abgelehnt${grundTeil(jetzt, ": ")}. Es gilt, was vorher genehmigt war.`,
        hinweis: null,
      });
    }

    if (stand !== vorgang.status && stand !== "wartet") {
      const angaben = {
        ...(freigabe.begruendung ? { begruendung: freigabe.begruendung, name: nameVon(jetzt), flow: jetzt } : {}),
        ...(freigabe.entschieden_am ? { entschieden_am: freigabe.entschieden_am } : {}),
      };
      await melde(vorgang, stand, freigabe.entschieden_von, Object.keys(angaben).length ? angaben : null);
    }
    // Sie wartet noch, und am Vorgang steht, warum sie neu angefragt ist: der Satz bleibt, bis entschieden ist, sonst sah ihn nur,
    // wer als Erster nachsah (Fremdtest 14 nach K38, Runde 1).
    if (stand === "wartet" && vorgang.status === "wartet" && /neu angefragt|zur Klärung wieder bei/.test(vorgang.hinweis ?? "")) return vorgang;
    return await ablage.fortschreiben(vorgang.id, {
      status: stand,
      entschieden_von: freigabe.entschieden_von || null,
      begruendung: offeneBegruendung(jetzt),
      bemerkung: stand === "genehmigt" ? await satzDanach(vorgang) : null,
      hinweis: null,
    });
  }

  /**
   * Der Satz, den der Flow nach der Bestätigung schreibt, oder `null`, solange
   * der Lauf nicht fertig ist. Ein fertiger Lauf ohne Satz gibt einen leeren:
   * dann fragt niemand mehr.
   */
  async function satzDanach(vorgang) {
    const lauf = await (anschlussFuer(vorgang.flow) ?? geraet).lauf(vorgang.lauf);
    return lauf?.status === "fertig" ? lauf.result || lauf.ergebnis || "" : null;
  }

  /**
   * Ein genehmigter Vorgang, dem der Satz noch fehlt. Die Ablage gibt ihn unter
   * den wartenden, bis der Lauf fertig ist; die Freigabe ist gezählt und wird
   * nicht noch einmal geprüft, eine später gelöste Zuordnung nimmt sie nicht
   * zurück. Bis 0.41.0 wurde nur beim ersten Nachziehen gefragt, und war der
   * Lauf da noch nicht fertig, fehlte der Satz für immer.
   */
  async function satzNachziehen(vorgang) {
    const bemerkung = await satzDanach(vorgang);
    return bemerkung === null ? vorgang : await ablage.fortschreiben(vorgang.id, { ...vorgang, bemerkung });
  }

  /**
   * Ein Vorgang, der zwischen zwei Stufen hängt: die nächste ist fällig, und ihr Lauf kam nicht zustande (das Gerät war kurz nicht
   * erreichbar, es war noch kein Entscheider zugelassen). Niemand kann ihn einreichen, denn eingereicht ist er. Also fragt die App
   * selbst noch einmal, bei jeder Auskunft, höchstens einmal in der Minute. Vier Stände:
   *   „ohne lauf“ nach einem Ja: die Stufe danach; „ohne entscheidung“ nach einer Entscheidung, die nicht zählt: dieselbe Stufe;
   *   „angabe fehlt“ oder „genehmigt“, wenn der Nachtrag eine Stufe fällig machte und sie nicht kam;
   *   „in arbeit“ nach einem Nein, das eine frühere Stufe klärt, und ihr Lauf kam nicht (Fremdtest 11 nach K38, Runde 3).
   */
  const VONSELBST = "Die App fragt von selbst noch einmal an.";
  /** „Bitte erneut einreichen“ stimmt hier nicht: eingereicht ist der Vorgang schon. */
  const ohneBitte = (fehler) => String(fehler ?? "").replace(/\s*Bitte erneut einreichen\./, "");
  /** Die Stufe, die nach einem Nein klärt, war nicht anzufragen (das Gerät war kurz weg): der Fall liegt in Arbeit, und niemand hat ihn. */
  const KLAERUNG_HAENGT = "ließ sich zur Klärung noch nicht anfragen";
  const klaerungHaengt = (vorgang) => vorgang.status === "in arbeit" && Boolean(vorgang.flow) && String(vorgang.hinweis ?? "").includes(KLAERUNG_HAENGT);
  const kannHaengen = (vorgang) => klaerungHaengt(vorgang) || ["ohne lauf", "ohne entscheidung", ANGABE_FEHLT].includes(vorgang.status) || (vorgang.status === "genehmigt" && String(vorgang.hinweis ?? "").includes(HAENGT));
  const HAENGT = "und die Stufe kam nicht zustande";
  async function nocheinmal(vorgang) {
    const nachJa = vorgang.status === "ohne lauf" && vorgang.lauf && /die nächste Stufe .* kam nicht zustande/.test(vorgang.hinweis ?? "");
    const nichtGezaehlt = vorgang.status === "ohne entscheidung" && vorgang.lauf && /Entscheidung zählt nicht/.test(vorgang.hinweis ?? "");
    const nachNachtrag = ["genehmigt", ANGABE_FEHLT].includes(vorgang.status) && String(vorgang.hinweis ?? "").includes(HAENGT)
      || (vorgang.status === ANGABE_FEHLT && !(await nochOffen(vorgang, vorgang.flow || null)).length);
    const zurKlaerung = klaerungHaengt(vorgang);
    if (!(nachJa || nichtGezaehlt || nachNachtrag || zurKlaerung) || unterwegs.has(vorgang.id) || typeof ablage.weiterLaufen !== "function") return vorgang;
    const uhr = new Date(jetzt()).getTime();
    if (uhr - (zuletztVersucht.get(vorgang.id) ?? 0) < 60_000) return vorgang;
    zuletztVersucht.set(vorgang.id, uhr);
    if (nachNachtrag) return await nachDemNachtrag(vorgang);
    unterwegs.add(vorgang.id);
    try {
      const stand = vorgang.flow || flow;
      const ziel = nichtGezaehlt || zurKlaerung ? stammVon(stand) : await weiterNach(vorgang, stand);
      if (!ziel || (nachJa && ziel === stammVon(stand))) return vorgang;
      const { lauf, flow: gestartet } = await starten({ ...vorgang, flow: ziel }, ziel, { ausKlaerung: zurKlaerung || (nichtGezaehlt && imKlaerungsZwilling(vorgang)) });
      if (lauf === null) return vorgang;
      zuletztVersucht.delete(vorgang.id);
      await melde(vorgang, "eingereicht", vorgang.von, { lauf, flow: gestartet ?? ziel });
      const neu = await mitFrist(await ablage.weiterLaufen(vorgang.id, { lauf, flow: gestartet ?? ziel }), gestartet ?? ziel);
      // Warum die Stufe noch einmal fragt, bleibt am Vorgang stehen.
      if (zurKlaerung) return await ablage.fortschreiben(vorgang.id, { ...neu, hinweis: `${String(vorgang.hinweis).replace(/ Der Vorgang ist zurück in Arbeit: .*$/s, "")} Der Vorgang liegt zur Klärung wieder bei „${nameVon(ziel)}“.` });
      return nichtGezaehlt ? await ablage.fortschreiben(vorgang.id, { ...neu, hinweis: `${String(vorgang.hinweis).replace(/; die Stufe wird neu angefragt.*$/, "")}; die Stufe ist neu angefragt.` }) : neu;
    } finally {
      unterwegs.delete(vorgang.id);
    }
  }

  /** Wer einen wartenden Vorgang entscheidet, aus der Regel der App. */
  async function wer(vorgang) {
    const freigabe = mitEntscheider(await regel(vorgang, { flow: vorgang.flow || flow }), stammVon(vorgang.flow || flow));
    // Ein Satz heißt: nach heutiger Regel könnte niemand entscheiden.
    if (typeof freigabe === "string") return { konten: [], ohne: null };
    if (!freigabe || typeof freigabe !== "object") return { konten: null, ohne: null };
    const konten = Array.isArray(freigabe.entscheider?.konten) ? freigabe.entscheider.konten : null;
    return { konten, ...(freigabe.entscheider?.rolle ? { rolle: freigabe.entscheider.rolle } : {}), ohne: freigabe.ohne_einreicher ? vorgang.von : null };
  }

  /** Siehe `nachgetragen`: hier in der Reihe, mit dem Vorgang, wie er jetzt ist. */
  async function nachDemNachtrag(vorgang) {
    if (!vorgang || !["genehmigt", ANGABE_FEHLT].includes(vorgang.status) || unterwegs.has(vorgang.id)) return vorgang;
    unterwegs.add(vorgang.id);
    try {
      // Lief noch keine Stufe (beim Einreichen war keine fällig), fragt der Nachtrag wie beim Einreichen: nach = null;
      // sonst ab der Stufe, deren Ja zuletzt stand.
      const jetzt = vorgang.lauf ? vorgang.flow || flow : vorgang.flow || null;
      const danach = vorgang.status === ANGABE_FEHLT && (await fehltVorher(vorgang, jetzt)).length ? null : await weiterNach(vorgang, jetzt);
      if (!danach && vorgang.status === ANGABE_FEHLT) {
        // Fehlt noch etwas, bleibt er stehen; sonst ist jetzt klar, dass keine Stufe mehr kommt.
        const fehlt = await nochOffen(vorgang, jetzt);
        if (fehlt.length) return await ablage.fortschreiben(vorgang.id, { ...vorgang, hinweis: fehltSatz(fehlt, jetzt, vorgang) });
        await melde(vorgang, "genehmigt", null, { grund: "nach dem Nachtrag keine Stufe fällig" });
        return await ablage.fortschreiben(vorgang.id, { ...vorgang, status: "genehmigt", bemerkung: "Mit dem Nachtrag steht fest: keine weitere Freigabe ist fällig.", hinweis: null });
      }
      if (!danach || danach === stammVon(jetzt) || typeof ablage.weiterLaufen !== "function") return vorgang;
      const { lauf, fehler, gesperrt, flow: gestartet } = await starten({ ...vorgang, flow: danach }, danach);
      // Ein schon genehmigter Vorgang bleibt genehmigt, mit dem Satz: seinen Stand hat jemand entschieden.
      if (gesperrt && vorgang.status === ANGABE_FEHLT && typeof ablage.zurueckInArbeit === "function") {
        return await gesperrtZurueck(vorgang, danach, `Nach dem Nachtrag kommt „${nameVon(danach)}“, und die Stufe wurde noch nicht gefragt.`, fehler);
      }
      if (lauf === null) return await ablage.fortschreiben(vorgang.id, { ...vorgang, hinweis: `Nach dem Nachtrag kommt „${nameVon(danach)}“, ${HAENGT}: ${ohneBitte(fehler)} ${VONSELBST}` });
      await melde(vorgang, "eingereicht", vorgang.von, { lauf, flow: gestartet ?? danach, nach: "nachtrag" });
      return await mitFrist(await ablage.weiterLaufen(vorgang.id, { lauf, flow: gestartet ?? danach }), gestartet ?? danach);
    } finally {
      unterwegs.delete(vorgang.id);
    }
  }

  /**
   * Aus der Klärung nach einem Nein ablehnen: der Kunde will auch die kleinere Gutschrift nicht, der Hersteller stimmt keiner Lösung zu
   * (Fremdtests 13 und 15 nach K38: der Fall hing in der Klärung, neu einreichen war der einzige Weg). Nur mit Grund, und nur, wenn
   * eine Stufe Nein gesagt hat; eine abgelaufene Frist ist kein Nein.
   */
  async function nachNeinAblehnenJetzt(id, { wer = null, grund = "" } = {}) {
    let vorgang = await ablage.eines(id);
    if (!vorgang) return { status: 404, vorgang: null, fehler: `Vorgang ${id} gibt es nicht.` };
    if (!nachEinemNein(vorgang, stammVon)) return { status: 409, vorgang, fehler: `Vorgang ${id} ist nicht in der Klärung nach einem Nein; ablehnen geht nur über die Freigabe.` };
    const satz = String(grund ?? "").trim().slice(0, 500);
    if (!satz) return { status: 400, vorgang, fehler: "Warum der Vorgang abgelehnt wird, steht noch nicht da. Ein Satz genügt." };
    const stufe = vorgang.flow.startsWith("weiter:") ? null : stammVon(vorgang.flow);
    // Der Weg vor dem Nein („Gutschrift“) gilt nicht mehr: nennt eine Weiche einen ablehnenden Ausgang, ist es jetzt dieser, mit dem,
    // was das Blatt dazu verlangt („Brief raus“); sonst keiner.
    for (const [flowDerWeiche, kennung] of Object.entries(vorgang.ausgaenge ?? {})) {
      const nein = Object.entries(ausgaenge[flowDerWeiche] ?? {}).find(([, a]) => a?.nein)?.[0] ?? null;
      if (kennung === nein) continue;
      if (typeof ablage.ausgangMerken === "function") await ablage.ausgangMerken(id, flowDerWeiche, nein);
      vorgang = { ...vorgang, ausgaenge: { ...vorgang.ausgaenge, [flowDerWeiche]: nein } };
    }
    const nurFuer = (await geheim(stufe, satz, vorgang)) ?? [];
    await melde(vorgang, "abgelehnt", wer, { ...(stufe ? { flow: stufe } : {}), name: "Klärung", aus_klaerung: true, begruendung: satz });
    return {
      status: 200,
      vorgang: await ablage.fortschreiben(id, {
        ...vorgang,
        status: "abgelehnt",
        entschieden_von: wer,
        begruendung: nurFuer.length ? null : satz,
        bemerkung: `Nach der Klärung abgelehnt${nurFuer.length ? `; die Begründung steht unter „Notizen“ (sichtbar für alle, die ${nurFuer.map((x) => `„${x}“`).join(" oder ")} sehen)` : ""}.`,
        hinweis: null,
      }),
      fehler: null,
    };
  }

  /** Siehe `einreichen`: hier in der Reihe. */
  async function einreichenJetzt(id, { wer = null } = {}) {
    let vorgang = await ablage.eines(id);
    if (!vorgang) return { status: 404, vorgang: null, fehler: `Vorgang ${id} gibt es nicht.` };
    if (!darfAendern(vorgang)) {
      return { status: 409, vorgang, fehler: `Vorgang ${id} ist schon eingereicht und steht auf "${vorgang.status}".` };
    }

    // Erst das Formular (jedes Pflichtfeld hat einen Wert, `kern/formular.mjs`), dann was die App sonst verlangt.
    const ausgefuellt = await vollstaendig(vorgang);
    const fertig = ausgefuellt === true ? await bereit(vorgang) : ausgefuellt;
    if (fertig !== true) {
      const satz = typeof fertig === "string" && fertig ? fertig : `Vorgang ${id} ist noch nicht vollständig.`;
      // In der Klärung bleibt der Satz des Neins am Vorgang stehen: wer Nein sagte und warum, sucht der Nächste dort.
      return { status: 409, vorgang: vorgang.flow && vorgang.hinweis ? vorgang : await ablage.fortschreiben(id, { ...vorgang, hinweis: satz }), fehler: satz };
    }

    // Ohne Rahmen gibt es keinen Lauf und damit keine Freigabe. Der Vorgang
    // bleibt liegen, und es steht dran, warum: erfinden wäre schlimmer.
    const fehlt = geraet.warumKeinRahmen();
    if (fehlt) {
      return { status: 200, vorgang: await ablage.fortschreiben(id, { ...vorgang, status: "ohne entscheidung", hinweis: fehlt }), fehler: null };
    }

    // Die zweite Anfrage nach einem Nein sagt, welcher Wert jetzt zählt, beim Namen und ohne den Betrag: der Flow nennt weiter die
    // erste Bedingung, „Reparaturkosten über 1.000 Euro“, und es geht um den Anteil (Fremdtest 15 nach K38).
    const neue = nachEinemNein(vorgang, stammVon) ? ((await nachNeinFelder(vorgang)) ?? []) : [];
    const zusatz = neue.length ? `, nach dem Nein: jetzt zählt ${neue.map((x) => `„${x}“`).join(" oder ")}` : "";
    // Welche Stufe zuerst entscheidet, sagt `weiter`; keine heißt: für diesen Vorgang ist keine Freigabe fällig.
    // Kommt der Vorgang aus einer Klärung (`flow` in Arbeit: die Stufe, die Nein gesagt hat), geht er wieder dorthin.
    // "weiter:<stufe>": nach einer Klärung fragt `weiter` ab der Stufe davor neu, mit den geänderten Angaben.
    const neuAb = typeof vorgang.flow === "string" && vorgang.flow.startsWith("weiter:") ? vorgang.flow.slice("weiter:".length) || null : undefined;
    // Am Vorgang steht danach die Stufe davor, nicht die Marke: ein späterer Nachtrag fragt `weiter` ab dort.
    if (neuAb !== undefined && typeof ablage.zurueckInArbeit === "function") {
      vorgang = (await ablage.zurueckInArbeit(id, { flow: neuAb, hinweis: vorgang.hinweis })) ?? { ...vorgang, flow: neuAb };
    }
    const nachKlaerung = neuAb === undefined && vorgang.flow ? stammVon(vorgang.flow) : null;
    const erster = nachKlaerung || (await weiterNach(vorgang, neuAb ?? null));
    if (!erster) {
      const fehlt = await wartetAuf(vorgang, neuAb ?? null);
      if (fehlt.length) {
        await melde(vorgang, "eingereicht", wer || vorgang.von, { wartet_auf: fehlt });
        return { status: 200, vorgang: await ablage.fortschreiben(id, { ...vorgang, status: ANGABE_FEHLT, hinweis: fehltSatz(fehlt, neuAb ?? null, vorgang) }), fehler: null };
      }
      await melde(vorgang, "genehmigt", null, { grund: "keine Stufe fällig" });
      return {
        status: 200,
        vorgang: await ablage.fortschreiben(id, {
          ...vorgang,
          status: "genehmigt",
          bemerkung: neuAb !== undefined ? "Nach der Klärung ist nach der Regel der App keine weitere Freigabe fällig; was davor genehmigt war, gilt." : "Für diesen Vorgang war nach der Regel der App keine Freigabe fällig.",
          hinweis: null,
        }),
        fehler: null,
      };
    }
    // Kommt kein Lauf zustande, steht wieder da, wohin der Fall aus der Klärung geht: sonst ginge er beim nächsten Einreichen an
    // die Stufe davor, oder bliebe auf „ohne lauf“ liegen.
    const ausDerKlaerung = neuAb !== undefined || nachKlaerung !== null;
    const liegt = async (hinweis) =>
      neuAb !== undefined && typeof ablage.zurueckInArbeit === "function"
        ? await ablage.zurueckInArbeit(id, { flow: `weiter:${neuAb ?? ""}`, hinweis, fristBleibt: true })
        : await ablage.fortschreiben(id, { ...vorgang, hinweis });
    const ausKlaerung = Boolean(nachKlaerung && klaerung[nachKlaerung] && vorgang.flow === klaerung[nachKlaerung]);
    const { lauf, fehler, regel: nachRegel, gesperrt, flow: gestartet = erster } = await starten(vorgang, erster, { ausKlaerung, zusatz });
    if (gesperrt) {
      const satz = `${fehler} ${BLEIBT}`;
      return { status: 409, vorgang: await liegt(satz), fehler: satz };
    }
    if (nachRegel) {
      return { status: 409, vorgang: await liegt(fehler), fehler };
    }
    if (lauf !== null) {
      await melde(vorgang, "eingereicht", wer || vorgang.von, { lauf, ...(gestartet !== flow ? { flow: gestartet } : {}) });
      // Nach einer Klärung steht schon ein Flow am Vorgang; `weiterLaufen` setzt Lauf und Flow neu.
      const eingereicht =
        (nachKlaerung || neuAb !== undefined || gestartet !== erster) && typeof ablage.weiterLaufen === "function"
          ? await mitFrist(await ablage.weiterLaufen(id, { lauf, flow: gestartet }), gestartet)
          : await mitFrist(await ablage.fortschreiben(id, { ...vorgang, status: "wartet", lauf, flow: gestartet, hinweis: null }), gestartet);
      const danach = await gleichGescheitert(eingereicht);
      if (danach.status === "wartet") return { status: 200, vorgang: danach, fehler: null };
      return { status: 409, vorgang: danach, fehler: danach.hinweis };
    }

    // Der Rahmen steht, der Lauf kam trotzdem nicht zustande. Das ist etwas
    // anderes als "ohne Arasul", und es wird auch anders benannt: sonst sucht
    // der Nächste den Fehler dort, wo keiner ist.
    if (ausDerKlaerung) {
      const satz = `${fehler} ${BLEIBT}`;
      return { status: 409, vorgang: await liegt(satz), fehler: satz };
    }
    return { status: 200, vorgang: await ablage.fortschreiben(id, { ...vorgang, status: "ohne lauf", hinweis: fehler }), fehler: null };
  }

  return {
    /**
     * Alle Vorgänge, vorher am Gerät nachgezogen.
     *
     * Vor jeder Auskunft der Stand vom Gerät: ein Vorgang, der hier auf
     * "wartet" steht, während der Mensch längst entschieden hat, wäre eine
     * Auskunft, die nicht stimmt. Gefragt wird einmal und nicht je Vorgang.
     */
    async auflisten() {
      const wartende = await ablage.wartende();
      if (wartende.length) {
        const freigaben = wartende.some((vorgang) => vorgang.status === "wartet") ? await geraet.freigaben() : null;
        for (const vorgang of wartende) {
          if (vorgang.status === "genehmigt") await wennNochSo(vorgang, satzNachziehen);
          else await wennNochSo(vorgang, (da) => nachziehen(da, freigaben));
        }
      }
      let alle = await ablage.alle();
      let neu = false;
      for (const vorgang of alle) if (kannHaengen(vorgang)) neu = (await wennNochSo(vorgang, nocheinmal), true);
      if (neu) alle = await ablage.alle();
      for (const vorgang of alle) {
        if (vorgang.status === "wartet") vorgang.entscheidet = await wer(vorgang);
        // Was eine Weiche gewählt hat, in Worten: „Prüfung: Labor (weiter mit Schritt 4 …)“.
        const gewaehlt = Object.entries(vorgang.ausgaenge ?? {}).filter(([, kennung]) => kennung);
        if (gewaehlt.length) {
          vorgang.weichen = gewaehlt.map(([stufe, kennung]) => ({
            stufe: nameVon(stufe),
            ausgang: kennung,
            wort: ausgaenge[stufe]?.[kennung]?.wort ?? kennung,
            weiter: ausgaenge[stufe]?.[kennung]?.weiter ?? null,
          }));
        }
      }
      return alle;
    },

    /**
     * Nach einem Nachtrag an einem genehmigten Vorgang: kommt jetzt eine Stufe? Dann startet sie, und
     * der Vorgang wartet wieder. Zurück kommt der Vorgang danach.
     */
    nachgetragen: (id) => nacheinander(id, async () => nachDemNachtrag(await ablage.eines(id))),

    /**
     * Einen wartenden Vorgang am Gerät nachziehen, bevor jemand an ihm etwas ändert. Sonst ließe sich ein Betrag senken,
     * nachdem die Stufe schon entschieden hat und bevor die App es abholt, und die spätere Stufe käme nie (Fremdtest 11 nach
     * K37, Runde 3). Zurück kommt `{ vorgang, unsicher }`: `unsicher` heißt, das Gerät gab keine Auskunft.
     */
    async aktuell(id) {
      const vorgang = await ablage.eines(id);
      if (!vorgang || vorgang.status !== "wartet") return { vorgang, unsicher: false };
      const freigaben = await geraet.freigaben();
      if (freigaben?.fehler) return { vorgang, unsicher: true };
      await wennNochSo(vorgang, (da) => nachziehen(da, freigaben));
      return { vorgang: await ablage.eines(id), unsicher: false };
    },

    /** Genau einer, wie die Ablage ihn gibt, oder `null`. */
    async holen(id) {
      return await ablage.eines(id);
    },

    /**
     * Einen Vorgang anlegen, in Arbeit und ohne Lauf.
     *
     * Wer ihn anlegt, steht in `von` und kommt aus der Anmeldung: stände es im
     * Rumpf, könnte jeder für jeden einreichen.
     *
     * Was eine Fach-App dazu mitgibt, der Mandant etwa, geht als `zusatz`
     * unverändert an die Ablage. `null` heißt: die Ablage hat ihn nicht
     * angenommen, im Muster Mandanten etwa für einen fremden Mandanten.
     */
    async anlegen({ titel, text, von, ...zusatz }) {
      const vorgang = await ablage.anlegen({
        ...zusatz,
        titel,
        text: text || "ohne Angabe",
        von: von || "unbekannt",
        gestellt: new Date().toISOString(),
        status: IN_ARBEIT,
        lauf: null,
        hinweis: null,
      });
      if (vorgang) await melde(vorgang, "angelegt", vorgang.von);
      return vorgang;
    },

    /**
     * Titel und Text eines Vorgangs in Arbeit ändern. Zurück kommt
     * `{ status, vorgang, fehler }` wie beim Einreichen: 404, 409 nach dem
     * Einreichen, sonst 200.
     */
    async aendern(id, { titel, text }) {
      const vorgang = await ablage.eines(id);
      if (!vorgang) return { status: 404, vorgang: null, fehler: `Vorgang ${id} gibt es nicht.` };
      if (!darfAendern(vorgang)) {
        return { status: 409, vorgang, fehler: `Vorgang ${id} ist eingereicht und ändert sich nicht mehr.` };
      }
      // In der Klärung nach dem Nein einer späteren Stufe gilt das Ja davor weiter: Titel und Text bleiben, worüber sie entschied,
      // wie die Angaben (`fruehesJaBleibt` in kern/datensatz.mjs; Fremdtest 14 nach K38, Runde 3: über Muster 7 ging es).
      if (await jaDavorGilt(vorgang) && ((titel && titel !== vorgang.titel) || (text && text !== vorgang.text))) {
        return { status: 409, vorgang, fehler: `Vorgang ${id} ist in der Klärung, und was davor genehmigt wurde, gilt weiter: Titel und Text bleiben. Ist der Fall selbst ein anderer, legen Sie ihn neu an.` };
      }
      const neu = await ablage.aendern(id, { titel: titel || vorgang.titel, text: text || vorgang.text });
      return neu ? { status: 200, vorgang: neu, fehler: null } : { status: 409, vorgang, fehler: `Vorgang ${id} wurde gerade eingereicht.` };
    },

    /**
     * Einen Vorgang in Arbeit einreichen und den Lauf anfordern.
     *
     * Zurück kommt `{ status, vorgang, fehler }` mit dem Statuscode für den Weg:
     * 404, wenn es ihn nicht gibt, 409, wenn er schon eingereicht ist oder noch
     * nicht bereit, sonst 200 mit dem Stand danach. Ein Vorgang, der nicht
     * bereit ist oder den nach der Regel niemand entscheiden könnte, bleibt in
     * Arbeit, und der Satz steht als `hinweis` an ihm: es ging nichts ans Gerät,
     * also kann er nach der Nachbesserung noch einmal eingereicht werden.
     *
     * Die Anfrage verweist auf die Nummer des Vorgangs, und die gibt es, weil
     * er schon liegt.
     */
    einreichen: (id, { wer = null } = {}) => nacheinander(id, () => einreichenJetzt(id, { wer })),

    /** Aus der Klärung nach einem Nein ablehnen, mit Grund. Zurück kommt `{ status, vorgang, fehler }` wie beim Einreichen. */
    nachNeinAblehnen: (id, { wer = null, grund = "" } = {}) => nacheinander(id, () => nachNeinAblehnenJetzt(id, { wer, grund })),
  };
}
