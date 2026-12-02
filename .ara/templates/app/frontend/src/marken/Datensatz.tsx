import { useId, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Linie } from './Linien';
import { Stufenleiste } from './Stufen';

/**
 * Die Bausteine einer Fach-App nach dem einen Muster (6.1.0, Klickentwurf 7
 * und 8): eine Zeile Kennzahlen ueber dem Board, der Kopf eines Datensatzes
 * mit Stufenleiste und EINER Hauptaktion, darunter in den Reitern „Daten |
 * Anhaenge | Notizen“ die Anhaenge als Raster und die Notizen mit @.
 *
 * Alle auf reinem CSS (`marken.css`, Klassen `ara-kz`, `ara-ds`, `ara-anh`,
 * `ara-notizen`) und damit im Buendel: eine App ohne Bau bekommt dieselbe
 * Fach-App wie eine mit Bau.
 */

export interface KennzahlEintrag {
  /** Die Zahl, schon geschrieben („12“, „48.300 €“). */
  zahl: ReactNode;
  /** Ein bis zwei Woerter danach („offen“, „diese Woche“). */
  text: string;
  /** Rot, wenn die Zahl nicht null ist und etwas brennt („ueberfaellig“). */
  warnung?: boolean;
}

export interface KennzahlzeileProps {
  eintraege: KennzahlEintrag[];
  beschriftung?: string;
  kennzeichen?: string;
}

/** Kennzahlen als eine schmale Zeile, nur in der Fach-App, nie als Kacheln. */
export function Kennzahlzeile({
  eintraege,
  beschriftung = 'Kennzahlen',
  kennzeichen,
}: KennzahlzeileProps) {
  return (
    <p className="ara-kz" aria-label={beschriftung} data-testid={kennzeichen}>
      {eintraege.map(e => (
        <span
          key={e.text}
          className="ara-kz__eintrag"
          data-warnung={e.warnung ? 'true' : undefined}
        >
          <b className="ara-kz__zahl">{e.zahl}</b>
          {e.text}
        </span>
      ))}
    </p>
  );
}

export interface DatensatzkopfProps {
  /** Die Nummer, klein und grau oben, gern mit einem Satz dahinter. */
  nummer: ReactNode;
  titel: ReactNode;
  /** Die Stufen der App in der Reihenfolge des Ablaufs. */
  stufen: string[];
  /** Index der aktuellen Stufe; unter 0 steht der Datensatz neben dem Ablauf. */
  aktuell: number;
  /** Der Name der Stufe neben dem Ablauf (Abgelehnt), wenn `aktuell` unter 0. */
  aus?: string;
  /** Die EINE Hauptaktion: eine `Hauptkapsel` oder ein Knopf der App. */
  haupt?: ReactNode;
  /** Weitere Aktionen als Icon-Knoepfe neben der Hauptaktion. */
  neben?: ReactNode;
  /** Rechts: Bearbeiten, Loeschen, Drucken. */
  werkzeuge?: ReactNode;
  /** Steht der Kopf auf eigener Seite (h1) oder in einem Blatt (h2, Vorgabe)? */
  ebene?: 1 | 2;
  titelKennung?: string;
  kennzeichen?: string;
}

export function Datensatzkopf({
  nummer,
  titel,
  stufen,
  aktuell,
  aus,
  haupt,
  neben,
  werkzeuge,
  ebene = 2,
  titelKennung,
  kennzeichen,
}: DatensatzkopfProps) {
  const Titel = ebene === 1 ? 'h1' : 'h2';
  return (
    <div className="ara-ds" data-testid={kennzeichen}>
      <p className="ara-ds__nr">{nummer}</p>
      <Titel className="ara-ds__titel" id={titelKennung}>
        {titel}
      </Titel>
      <Stufenleiste stufen={stufen} aktuell={aktuell} aus={aus} />
      {(haupt || neben || werkzeuge) && (
        <div className="ara-ds__aktionen">
          {haupt}
          {neben}
          {werkzeuge && <span className="ara-ds__rechts">{werkzeuge}</span>}
        </div>
      )}
    </div>
  );
}

export interface Anhang {
  id: string;
  name: string;
  art: 'bild' | 'pdf' | 'datei';
  /** Adresse eines Vorschaubilds; ohne steht die Art als Wort. */
  vorschau?: string;
  /** Wer und wann, klein darunter. */
  unterzeile?: string;
}

export interface AnhaengeProps {
  anhaenge: Anhang[];
  beiOeffnen?: (anhang: Anhang) => void;
  /** Ohne diesen Rueckruf gibt es kein Hinzufuegen. */
  beiHinzufuegen?: (dateien: FileList) => void;
  /** Was das Dateifeld annimmt. Vorgabe Bilder und PDF. */
  annehmen?: string;
  hinzufuegenText?: string;
  fotoText?: string;
  leerText?: string;
  kennzeichen?: string;
}

/**
 * Die Anhaenge eines Datensatzes: ein Raster aus Vorschaubildern. Oben zwei
 * Icon-Knoepfe, „Datei anhaengen“ und „Foto aufnehmen“ (am Handy oeffnet das
 * die Kamera, `capture`).
 */
export function Anhaenge({
  anhaenge,
  beiOeffnen,
  beiHinzufuegen,
  annehmen = 'image/*,application/pdf',
  hinzufuegenText = 'Datei anhängen',
  fotoText = 'Foto aufnehmen',
  leerText = 'Noch kein Anhang.',
  kennzeichen,
}: AnhaengeProps) {
  const datei = useRef<HTMLInputElement>(null);
  const foto = useRef<HTMLInputElement>(null);
  const nehmen = (el: HTMLInputElement) => {
    if (el.files?.length) beiHinzufuegen?.(el.files);
    el.value = '';
  };
  return (
    <div className="ara-anh" data-testid={kennzeichen}>
      {beiHinzufuegen && (
        <div className="ara-anh__werkzeug">
          <span className="ara-anh__zahl">{anhaenge.length || ''}</span>
          <span className="ara-anh__knoepfe">
            <button
              type="button"
              className="ara-iknopf"
              data-art="flach"
              data-hinweis={fotoText}
              aria-label={fotoText}
              onClick={() => foto.current?.click()}
            >
              <Linie name="kamera" groesse={20} />
            </button>
            <button
              type="button"
              className="ara-iknopf"
              data-art="flach"
              data-hinweis={hinzufuegenText}
              aria-label={hinzufuegenText}
              onClick={() => datei.current?.click()}
              data-testid={kennzeichen ? `${kennzeichen}-hinzu` : undefined}
            >
              <Linie name="anhang" groesse={20} />
            </button>
          </span>
          <input
            ref={datei}
            type="file"
            accept={annehmen}
            hidden
            onChange={e => nehmen(e.currentTarget)}
          />
          <input
            ref={foto}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={e => nehmen(e.currentTarget)}
          />
        </div>
      )}
      {anhaenge.length === 0 ? (
        <p className="ara-anh__leer">{leerText}</p>
      ) : (
        <ul className="ara-anh__raster">
          {anhaenge.map(a => (
            <li key={a.id}>
              <button
                type="button"
                className="ara-anh__eintrag"
                onClick={() => beiOeffnen?.(a)}
                data-testid={kennzeichen ? `${kennzeichen}-${a.id}` : undefined}
              >
                {a.vorschau ? (
                  <img className="ara-anh__bild" src={a.vorschau} alt="" loading="lazy" />
                ) : (
                  <span className="ara-anh__bild ara-anh__art" aria-hidden="true">
                    {a.art === 'pdf' ? 'PDF' : a.art === 'bild' ? 'Bild' : 'Datei'}
                  </span>
                )}
                <span className="ara-anh__name">{a.name}</span>
                {a.unterzeile && <span className="ara-anh__unter">{a.unterzeile}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export interface Notiz {
  id: string;
  wer: string;
  wann: string;
  text: string;
}

export interface NotizenProps {
  notizen: Notiz[];
  /** Wen man mit @ erwaehnen kann. */
  personen: string[];
  beiSenden: (text: string) => void | Promise<void>;
  platzhalter?: string;
  sendenText?: string;
  leerText?: string;
  beschriftung?: string;
  kennzeichen?: string;
}

/** Das Wort ab dem letzten @ vor der Schreibmarke, wenn es eins ist. */
function erwaehnungAm(text: string, marke: number): { ab: number; wort: string } | null {
  const vorne = text.slice(0, marke);
  const at = vorne.lastIndexOf('@');
  if (at < 0) return null;
  if (at > 0 && !/\s/.test(vorne[at - 1] ?? '')) return null;
  const wort = vorne.slice(at + 1);
  if (/[\n@]/.test(wort) || wort.length > 24) return null;
  return { ab: at, wort };
}

/** Eine Notiz mit hervorgehobenen Erwaehnungen; nur Namen der Liste zaehlen. */
function mitErwaehnungen(text: string, personen: string[]): ReactNode[] {
  if (personen.length === 0) return [text];
  const namen = [...personen].sort((a, b) => b.length - a.length);
  const teile: ReactNode[] = [];
  let rest = text;
  let schluessel = 0;
  while (rest.length) {
    const at = rest.indexOf('@');
    if (at < 0) break;
    const name = namen.find(n => rest.startsWith(n, at + 1));
    if (!name) {
      teile.push(rest.slice(0, at + 1));
      rest = rest.slice(at + 1);
      continue;
    }
    if (at) teile.push(rest.slice(0, at));
    teile.push(
      <span key={schluessel++} className="ara-notizen__erw">
        @{name}
      </span>
    );
    rest = rest.slice(at + 1 + name.length);
  }
  if (rest) teile.push(rest);
  return teile;
}

/**
 * Notizen zu einem Datensatz, die juengste unten, darunter ein Feld. Ein @
 * oeffnet die Liste der Personen; Pfeil, Enter oder ein Tipp setzt den Namen
 * ein. Erwaehnte Namen stehen in Blau. Kein Verlauf: die Notizen sind, was
 * Menschen einander sagen, nicht was die Maschine protokolliert.
 */
export function Notizen({
  notizen,
  personen,
  beiSenden,
  platzhalter = 'Notiz schreiben, @ erwähnt',
  sendenText = 'Senden',
  leerText = 'Noch keine Notiz.',
  beschriftung = 'Notiz',
  kennzeichen,
}: NotizenProps) {
  const kennung = useId();
  const feld = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [marke, setMarke] = useState(0);
  const [wahl, setWahl] = useState(0);
  const [zu, setZu] = useState(false);
  const [sendet, setSendet] = useState(false);

  const erw = zu ? null : erwaehnungAm(text, marke);
  const treffer = useMemo(() => {
    if (!erw) return [];
    const w = erw.wort.toLocaleLowerCase('de');
    return personen
      .filter(p =>
        p
          .toLocaleLowerCase('de')
          .split(/\s+/)
          .some(teil => teil.startsWith(w))
      )
      .slice(0, 6);
  }, [erw, personen]);
  const offen = treffer.length > 0;

  const einsetzen = (name: string) => {
    if (!erw) return;
    const neu = `${text.slice(0, erw.ab)}@${name} ${text.slice(marke)}`;
    const stelle = erw.ab + name.length + 2;
    setText(neu);
    setMarke(stelle);
    setWahl(0);
    requestAnimationFrame(() => {
      feld.current?.focus();
      feld.current?.setSelectionRange(stelle, stelle);
    });
  };

  const senden = async () => {
    const t = text.trim();
    if (!t || sendet) return;
    setSendet(true);
    try {
      await beiSenden(t);
      setText('');
      setMarke(0);
    } finally {
      setSendet(false);
    }
  };

  const taste = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!offen) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const n = treffer.length;
      setWahl(w => (w + (e.key === 'ArrowDown' ? 1 : n - 1)) % n);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      einsetzen(treffer[Math.min(wahl, treffer.length - 1)] as string);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setZu(true);
    }
  };

  return (
    <div className="ara-notizen" data-testid={kennzeichen}>
      {notizen.length === 0 ? (
        <p className="ara-notizen__leer">{leerText}</p>
      ) : (
        <ul className="ara-notizen__liste">
          {notizen.map(n => (
            <li key={n.id} className="ara-notizen__eintrag">
              <span className="ara-notizen__kopf">
                {n.wer} · {n.wann}
              </span>
              <p className="ara-notizen__text">{mitErwaehnungen(n.text, personen)}</p>
            </li>
          ))}
        </ul>
      )}
      <form
        className="ara-notizen__form"
        onSubmit={e => {
          e.preventDefault();
          void senden();
        }}
      >
        <span className="ara-notizen__feld">
          <input
            ref={feld}
            className="ara-notizen__eingabe"
            value={text}
            placeholder={platzhalter}
            aria-label={beschriftung}
            role="combobox"
            aria-expanded={offen}
            aria-controls={`${kennung}-liste`}
            aria-autocomplete="list"
            aria-activedescendant={offen ? `${kennung}-${wahl}` : undefined}
            autoComplete="off"
            enterKeyHint="send"
            onChange={e => {
              setText(e.target.value);
              setMarke(e.target.selectionStart ?? e.target.value.length);
              setZu(false);
              setWahl(0);
            }}
            onSelect={e => setMarke(e.currentTarget.selectionStart ?? 0)}
            onKeyDown={taste}
            onBlur={() => setTimeout(() => setZu(true), 120)}
            onFocus={() => setZu(false)}
            data-testid={kennzeichen ? `${kennzeichen}-feld` : undefined}
          />
          {offen && (
            <ul className="ara-notizen__personen" role="listbox" id={`${kennung}-liste`}>
              {treffer.map((p, i) => (
                <li
                  key={p}
                  id={`${kennung}-${i}`}
                  role="option"
                  aria-selected={i === wahl}
                  className="ara-notizen__person"
                  onPointerDown={e => {
                    e.preventDefault();
                    einsetzen(p);
                  }}
                >
                  {p}
                </li>
              ))}
            </ul>
          )}
        </span>
        <button
          type="submit"
          className="ara-iknopf"
          data-art="glas"
          data-hinweis={sendenText}
          aria-label={sendenText}
          disabled={!text.trim() || sendet}
          data-testid={kennzeichen ? `${kennzeichen}-senden` : undefined}
        >
          <Linie name="senden" groesse={20} />
        </button>
      </form>
    </div>
  );
}
