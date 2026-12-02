import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from 'react';

/**
 * Das Board: Stufen nebeneinander, Karten darin, frei ziehbar.
 *
 * Gezogen wird ueber Zeiger-Ereignisse und nie ueber HTML5-Ziehen, denn das
 * kennt kein Touch. Die Maus zieht nach 4 Pixeln Bewegung, ein Finger nach
 * 400 Millisekunden Halten (vorher rollt die Seite). Eine Karte laesst sich
 * auf jede Stufe ziehen, die nicht gesperrt ist: gesperrt ist eine Stufe mit
 * `blass` und jede, fuer die `darfNach` nein sagt (etwa hinter der Freigabe
 * fuer jemanden, der nicht freigeben darf). Waehrend des Ziehens stehen die
 * gesperrten blass da und nehmen nichts an; die Karte gleitet zurueck, ohne
 * Meldung. Ob eine erlaubte Stufe nach einem Grund fragt, entscheidet die App
 * in `beiVerschieben`. Mit der Tastatur: Pfeil links und rechts bei
 * gehaltener Alt-Taste verschiebt auf die Nachbarstufe, Enter oeffnet.
 *
 * Am Rechner stehen die Stufen als Spalten, unter 900 Pixeln als Liste mit
 * den Stufen als Zwischenueberschrift; gezogen wird dort auf die
 * Zwischenueberschrift (oder irgendwo in die Gruppe).
 */
export interface BoardStufe {
  id: string;
  titel: string;
  /** Blass: die Stufe ist fuer diesen Menschen nicht zu bedienen. */
  blass?: boolean;
  /** Eine Stufe neben dem Ablauf (Abgelehnt, Reklamiert): leiser gesetzt. */
  aus?: boolean;
  /** So viele Karten der Stufe sind nicht gezeigt; mit `beiMehr` ein Knopf „N weitere“. */
  mehr?: number;
}

export interface BoardKarte {
  id: string;
  stufe: string;
  titel: string;
  /** Die Nummer, klein und grau. */
  nummer: string;
  /** Hoechstens ein Etikett. */
  etikett?: string;
}

export interface BoardProps {
  stufen: BoardStufe[];
  karten: BoardKarte[];
  beiVerschieben: (karte: BoardKarte, nachStufe: BoardStufe) => void;
  beiOeffnen?: (karte: BoardKarte) => void;
  /** Darf diese Karte in diese Stufe? Ohne Angabe: ja, ausser die Stufe ist blass. */
  darfNach?: (karte: BoardKarte, stufe: BoardStufe) => boolean;
  /** Zeigt die ausgelassenen Karten einer Stufe. */
  beiMehr?: (stufe: BoardStufe) => void;
  /** Die Karte leuchtet kurz auf (eben angelegt oder verschoben). */
  hervorheben?: string | null;
  beschriftung?: string;
  kennzeichen?: string;
  /** Was in einer leeren Stufe steht. */
  leerText?: ReactNode;
  /** Der Text auf dem Knopf fuer ausgelassene Karten. Vorgabe „N weitere“. */
  mehrText?: (anzahl: number) => string;
}

/** Wie lange ein Finger halten muss, bevor die Karte sich ziehen laesst. */
export const ZIEHEN_NACH_MS = 400;
const ZIEHEN_AB_PX = 4;
/** So lange gleitet eine Karte zurueck, die nirgends angenommen wurde. */
const GLEITEN_MS = 200;
/** Am Rand des Boards oder des Fensters rollt es beim Ziehen mit. */
const RAND_PX = 48;

interface Zug {
  id: string;
  pointerId: number;
  art: string;
  x0: number;
  y0: number;
  aktiv: boolean;
  timer?: ReturnType<typeof setTimeout>;
  /** Die Karte im Board; ihr Platz bleibt frei, waehrend die Kopie schwebt. */
  knoten?: HTMLElement;
}

/** Wo die Karte beim Greifen stand, im Fenster gemessen. */
interface Griff {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function Board({
  stufen,
  karten,
  beiVerschieben,
  beiOeffnen,
  darfNach,
  beiMehr,
  hervorheben,
  beschriftung = 'Board',
  kennzeichen,
  leerText = 'Leer',
  mehrText = n => `${n} weitere`,
}: BoardProps) {
  const wurzel = useRef<HTMLDivElement>(null);
  const zug = useRef<Zug | null>(null);
  const [zieht, setZieht] = useState<string | null>(null);
  const [gleitet, setGleitet] = useState<string | null>(null);
  const [ziel, setZiel] = useState<string | null>(null);
  const [versatz, setVersatz] = useState({ x: 0, y: 0 });
  const [griff, setGriff] = useState<Griff | null>(null);
  /** Nach einem Zug folgt ein Klick; der oeffnet nichts. */
  const jungerZug = useRef(false);

  const gezogen = zieht ? karten.find(k => k.id === zieht) : undefined;
  /** Die Karte, deren Kopie gerade schwebt oder zurueckgleitet. */
  const schwebt = karten.find(k => k.id === (zieht ?? gleitet));
  const gesperrt = (karte: BoardKarte | undefined, stufe: BoardStufe): boolean =>
    Boolean(stufe.blass) || Boolean(karte && darfNach && !darfNach(karte, stufe));

  // Ein Finger, der zieht, rollt die Seite nicht. `touch-action` laesst sich
  // mitten in einer Beruehrung nicht mehr aendern; ein nicht passiver
  // Zuhoerer auf `touchmove` haelt das Rollen an, solange ein Zug laeuft.
  useEffect(() => {
    const el = wurzel.current;
    if (!el) return undefined;
    const halten = (e: TouchEvent) => {
      if (zug.current?.aktiv) e.preventDefault();
    };
    el.addEventListener('touchmove', halten, { passive: false });
    return () => el.removeEventListener('touchmove', halten);
  }, []);

  /**
   * Die Stufe unter dem Zeiger. Die schwebende Kopie liegt selbst unter ihm
   * (ohne Zeiger-Ereignisse, also meist gar nicht in der Liste); sie wird
   * uebersprungen.
   */
  const stufeUnter = (x: number, y: number): string | null => {
    const unter = document.elementsFromPoint
      ? document.elementsFromPoint(x, y)
      : [document.elementFromPoint(x, y)];
    for (const knoten of unter) {
      if (!knoten || (knoten as HTMLElement).closest?.('.ara-board__kopie')) continue;
      const el = (knoten as HTMLElement).closest?.<HTMLElement>('[data-stufe]');
      if (el && wurzel.current?.contains(el)) return el.dataset.stufe ?? null;
      if (el) return null;
    }
    return null;
  };

  const aktivieren = (z: Zug, knoten: HTMLElement) => {
    z.aktiv = true;
    z.knoten = knoten;
    // Gezogen wird eine Kopie, die fest im Fenster schwebt: das Board rollt
    // waagrecht und schnitte eine Karte darin am Rand ab.
    const r = knoten.getBoundingClientRect();
    setGriff({ left: r.left, top: r.top, width: r.width, height: r.height });
    setVersatz({ x: 0, y: 0 });
    setZieht(z.id);
    setGleitet(null);
    knoten.setPointerCapture?.(z.pointerId);
  };

  const runter = (karte: BoardKarte, e: PointerEvent<HTMLElement>) => {
    if (e.button > 0) return;
    const z: Zug = {
      id: karte.id,
      pointerId: e.pointerId,
      art: e.pointerType,
      x0: e.clientX,
      y0: e.clientY,
      aktiv: false,
    };
    zug.current = z;
    if (e.pointerType !== 'mouse') {
      const knoten = e.currentTarget;
      z.timer = setTimeout(() => {
        if (zug.current === z) aktivieren(z, knoten);
      }, ZIEHEN_NACH_MS);
    }
  };

  /** Nahe am Rand rollt das Board waagrecht und das Fenster senkrecht mit. */
  const mitrollen = (x: number, y: number) => {
    const el = wurzel.current;
    if (el && el.scrollWidth > el.clientWidth) {
      const r = el.getBoundingClientRect();
      if (x < r.left + RAND_PX) el.scrollLeft -= 12;
      else if (x > r.right - RAND_PX) el.scrollLeft += 12;
    }
    if (document.documentElement.scrollHeight <= window.innerHeight) return;
    if (y < RAND_PX) window.scrollBy(0, -12);
    else if (y > window.innerHeight - RAND_PX) window.scrollBy(0, 12);
  };

  const bewegt = (e: PointerEvent<HTMLElement>) => {
    const z = zug.current;
    if (!z || z.pointerId !== e.pointerId) return;
    const dx = e.clientX - z.x0;
    const dy = e.clientY - z.y0;
    if (!z.aktiv) {
      if (z.art === 'mouse' && Math.hypot(dx, dy) > ZIEHEN_AB_PX) aktivieren(z, e.currentTarget);
      else if (z.art !== 'mouse' && Math.hypot(dx, dy) > 10) {
        // Ein Finger, der vor der Haltezeit wandert, will rollen, nicht ziehen.
        clearTimeout(z.timer);
        zug.current = null;
      }
      return;
    }
    mitrollen(e.clientX, e.clientY);
    setVersatz({ x: dx, y: dy });
    setZiel(stufeUnter(e.clientX, e.clientY));
  };

  const loslassen = (karte: BoardKarte, e: PointerEvent<HTMLElement>, abgebrochen: boolean) => {
    const z = zug.current;
    if (!z || z.pointerId !== e.pointerId) return;
    clearTimeout(z.timer);
    zug.current = null;
    setZieht(null);
    setZiel(null);
    if (!z.aktiv) return;
    jungerZug.current = true;
    setTimeout(() => (jungerZug.current = false), 0);
    const nach = abgebrochen ? null : stufeUnter(e.clientX, e.clientY);
    const stufe = stufen.find(s => s.id === nach);
    if (stufe && stufe.id !== karte.stufe && !gesperrt(karte, stufe)) {
      setVersatz({ x: 0, y: 0 });
      beiVerschieben(karte, stufe);
      return;
    }
    // Nirgends angenommen: die Kopie gleitet an den Platz der Karte zurueck,
    // dorthin, wo sie jetzt steht (das Board kann inzwischen gerollt sein).
    setGleitet(karte.id);
    const ort = z.knoten?.getBoundingClientRect();
    requestAnimationFrame(() =>
      setVersatz(v =>
        ort && griff ? { x: ort.left - griff.left, y: ort.top - griff.top } : { x: v.x, y: v.y }
      )
    );
    setTimeout(() => setGleitet(g => (g === karte.id ? null : g)), GLEITEN_MS + 40);
  };

  const aufTaste = (karte: BoardKarte, e: KeyboardEvent<HTMLElement>) => {
    if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    const i = stufen.findIndex(s => s.id === karte.stufe);
    const schritt = e.key === 'ArrowRight' ? 1 : -1;
    // Die naechste Stufe in dieser Richtung, die nicht gesperrt ist.
    for (let j = i + schritt; j >= 0 && j < stufen.length; j += schritt) {
      const nach = stufen[j]!;
      if (!gesperrt(karte, nach)) {
        beiVerschieben(karte, nach);
        return;
      }
    }
  };

  return (
    <div
      ref={wurzel}
      className="ara-board"
      role="group"
      aria-label={beschriftung}
      data-testid={kennzeichen}
      data-zieht={zieht ? 'true' : undefined}
      style={{ '--ara-board-spalten': stufen.length } as CSSProperties}
    >
      {stufen.map(stufe => {
        const inStufe = karten.filter(k => k.stufe === stufe.id);
        const zahl = inStufe.length + (stufe.mehr ?? 0);
        const blass = stufe.blass || (gezogen ? gesperrt(gezogen, stufe) : false);
        return (
          <section
            key={stufe.id}
            className="ara-board__stufe"
            data-stufe={stufe.id}
            data-aus={stufe.aus ? 'true' : undefined}
            data-blass={blass ? 'true' : undefined}
            data-ziel={ziel === stufe.id && zieht && !blass ? 'true' : undefined}
            aria-label={`${stufe.titel}, ${zahl}`}
          >
            <h3 className="ara-board__kopf">
              <span>{stufe.titel}</span>
              <span className="ara-board__zaehler">{zahl}</span>
            </h3>
            <div className="ara-board__karten">
              {zahl === 0 && <p className="ara-board__leer">{leerText}</p>}
              {inStufe.map(karte => {
                const verschoben = zieht === karte.id || gleitet === karte.id;
                return (
                  <button
                    key={karte.id}
                    type="button"
                    className="ara-board__karte"
                    data-karte={karte.id}
                    data-platz={verschoben ? 'true' : undefined}
                    data-neu={hervorheben === karte.id ? 'true' : undefined}
                    onPointerDown={e => runter(karte, e)}
                    onPointerMove={bewegt}
                    onPointerUp={e => loslassen(karte, e, false)}
                    onPointerCancel={e => loslassen(karte, e, true)}
                    onContextMenu={e => {
                      // Langes Druecken am Handy oeffnet sonst das Menue des Browsers.
                      if (zug.current) e.preventDefault();
                    }}
                    onKeyDown={e => aufTaste(karte, e)}
                    onClick={() => {
                      if (!jungerZug.current) beiOeffnen?.(karte);
                    }}
                  >
                    <span className="ara-board__titel">{karte.titel}</span>
                    <span className="ara-board__nummer">{karte.nummer}</span>
                    {karte.etikett && <span className="ara-board__etikett">{karte.etikett}</span>}
                  </button>
                );
              })}
              {stufe.mehr && beiMehr ? (
                <button
                  type="button"
                  className="ara-board__mehr"
                  onClick={() => beiMehr(stufe)}
                  data-testid={kennzeichen ? `${kennzeichen}-mehr-${stufe.id}` : undefined}
                >
                  {mehrText(stufe.mehr)}
                </button>
              ) : null}
            </div>
          </section>
        );
      })}
      {schwebt && griff && (
        <div
          className="ara-board__karte ara-board__kopie"
          aria-hidden="true"
          data-zieht={zieht ? 'true' : undefined}
          data-gleitet={gleitet ? 'true' : undefined}
          style={{
            left: griff.left,
            top: griff.top,
            width: griff.width,
            height: griff.height,
            transform: `translate(${versatz.x}px, ${versatz.y}px)`,
          }}
        >
          <span className="ara-board__titel">{schwebt.titel}</span>
          <span className="ara-board__nummer">{schwebt.nummer}</span>
          {schwebt.etikett && <span className="ara-board__etikett">{schwebt.etikett}</span>}
        </div>
      )}
    </div>
  );
}
