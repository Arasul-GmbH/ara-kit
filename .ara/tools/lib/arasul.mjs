/**
 * Die Schnittstelle eines Arasul-Geräts, von außen.
 *
 * Ein Gerät nimmt Apps über `/api/v1/external/` entgegen, mit einem
 * Schlüssel in der Kopfzeile statt einer Sitzung. Dieses Modul spricht sie an
 * und tut sonst nichts: **kein Pfad und kein Wert des Produkts steht hier**,
 * beides kommt aus dem Kontrakt (`lib/contract.mjs`) oder aus der Geräteakte.
 *
 * Der Schlüssel steht nur in der Kopfzeile. Er geht nie als Argument an einen
 * anderen Prozess, er wird nie ausgegeben und er landet nie in einem Protokoll.
 */

import { createReadStream, statSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { t } from "./i18n.mjs";

/** Kopfzeile für den Schlüssel, solange der Kontrakt noch nicht gelesen ist. */
const DEFAULT_KEY_HEADER = "X-API-Key";

const TLS_HINTS = new Set([
  "DEPTH_ZERO_SELF_SIGNED_CERT",
  "SELF_SIGNED_CERT_IN_CHAIN",
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
  "ERR_TLS_CERT_ALTNAME_INVALID",
  "CERT_HAS_EXPIRED",
]);

/** Die Adresse aus der Geräteakte wird eine Basis-URL. Ohne Vorsatz gilt https. */
export function baseUrl(address) {
  const text = String(address || "").trim();
  if (!text) {
    throw new Error(
      t(
        "Without an address in the device file there is no interface.",
        "Ohne Adresse in der Geräteakte gibt es keine Schnittstelle."
      )
    );
  }
  if (/^https?:\/\//i.test(text)) return text.replace(/\/+$/, "");
  return `https://${text.replace(/\/+$/, "")}`;
}

/**
 * Ein Abbruch der Leitung mitten im Aufruf, nicht eine Absage des Geräts: die Gegenseite hat die
 * Verbindung geschlossen, während das Kit noch schrieb (`EPIPE`) oder las (`ECONNRESET`). Am
 * 02.12.2026 brachen so zwei Einspielungen über WLAN ab, ein zweiter Versuch geht meist durch.
 */
export const NETZABBRUCH = new Set(["EPIPE", "ECONNRESET", "ECONNABORTED"]);

/** Der Code des ursprünglichen Fehlers bleibt am Fehler stehen, damit ein Aufrufer ihn unterscheiden kann. */
function fehler(error, url) {
  const meldung = fehlerText(error, url);
  if (error?.code) meldung.code = error.code;
  return meldung;
}

function fehlerText(error, url) {
  if (NETZABBRUCH.has(error.code)) {
    return new Error(
      t(
        `The connection to ${url} broke off (${error.code}).`,
        `Die Verbindung zu ${url} ist abgebrochen (${error.code}).`
      )
    );
  }
  if (TLS_HINTS.has(error.code)) {
    return new Error(
      t(
        `The certificate of ${url} cannot be verified (${error.code}).\n` +
          "A device in a customer network usually has a self-signed one. If you know that it is\n" +
          "this device, enter `tls: selfsigned` into its file or pass --insecure once.",
        `Das Zertifikat von ${url} ist nicht überprüfbar (${error.code}).\n` +
          "Ein Gerät im Kundennetz hat meist ein selbst ausgestelltes. Wenn du weißt, dass es\n" +
          "dieses Gerät ist, trag `tls: selfsigned` in seine Akte ein oder gib einmalig --insecure an."
      )
    );
  }
  if (error.code === "ECONNREFUSED" || error.code === "EHOSTUNREACH" || error.code === "ENOTFOUND") {
    return new Error(
      t(
        `${url} does not answer (${error.code}). Is the platform running, is the address in the file right?`,
        `${url} antwortet nicht (${error.code}). Läuft die Plattform, stimmt die Adresse in der Akte?`
      )
    );
  }
  if (error.code === "ETIMEDOUT" || error.message === "zeit") {
    return new Error(
      t(`${url} did not answer within the intended time.`, `${url} hat nicht in der vorgesehenen Zeit geantwortet.`)
    );
  }
  return new Error(`${url}: ${error.message}`);
}

/**
 * Ein Aufruf an das Gerät.
 *
 * `json` schickt einen Rumpf, `file` schickt ein Archiv als Multipart. Beides
 * zusammen gibt es nicht. Zurück kommt immer die Statusnummer, dazu `data` aus
 * dem Umschlag des Geräts oder `error` mit dessen Begründung im Klartext.
 */
export async function call({
  base,
  key,
  method = "GET",
  path,
  json = null,
  file = null,
  fileField = "paket",
  fileName = "paket.tgz",
  // Textfelder neben der Datei, nur bei `file`: Name und Wert, beides Zeichenketten.
  fields = {},
  keyHeader = DEFAULT_KEY_HEADER,
  insecure = false,
  // Leerlauf, nicht Gesamtdauer. Eine Minute reicht für jede Auskunft; ein
  // Einspielen wartet auf einen Bau am Gerät und setzt das selbst höher.
  timeout = 60_000,
  // Eine Antwort, die keine Auskunft ist, sondern eine Datei (ein Bildschirmfoto): dann kommen
  // die Bytes unverändert in `bytes`, und nur eine Absage wird als JSON gelesen.
  binary = false,
}) {
  const url = new URL(path, base.endsWith("/") ? base : `${base}/`);
  const secure = url.protocol === "https:";
  const send = secure ? httpsRequest : httpRequest;

  const headers = { Accept: "application/json" };
  if (key) headers[keyHeader] = key;

  let body = null;
  let multipart = null;
  if (json) {
    body = Buffer.from(JSON.stringify(json));
    headers["Content-Type"] = "application/json";
    headers["Content-Length"] = body.length;
  } else if (file) {
    const boundary = `----ara${randomBytes(12).toString("hex")}`;
    const textFields = Object.entries(fields)
      .map(
        ([name, value]) =>
          `--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${String(value)}\r\n`
      )
      .join("");
    const head = Buffer.from(
      textFields +
        `--${boundary}\r\n` +
        `Content-Disposition: form-data; name="${fileField}"; filename="${fileName}"\r\n` +
        "Content-Type: application/gzip\r\n\r\n"
    );
    const tail = Buffer.from(`\r\n--${boundary}--\r\n`);
    headers["Content-Type"] = `multipart/form-data; boundary=${boundary}`;
    headers["Content-Length"] = head.length + statSync(file).size + tail.length;
    multipart = { head, tail };
  }

  const options = {
    method,
    headers,
    // Nur, wenn der Mensch es für dieses Gerät entschieden hat. Der Aufruf
    // gilt genau für diese Anfrage und nicht für den ganzen Prozess.
    ...(secure && insecure ? { rejectUnauthorized: false } : {}),
  };

  return new Promise((done, failed) => {
    // Antwortet das Gerät, während das Kit noch schreibt, und schließt danach die Leitung, scheitert
    // das Schreiben mit EPIPE. Ist die Antwort schon da, zählt sie und nicht der Schreibfehler. Kommt
    // der Schreibfehler zuerst, verwirft Node die Antwort; dann bleibt es ein Abbruch der Leitung,
    // den der Aufrufer einmal wiederholt (`lib/fassung.mjs`).
    let antwortDa = false;
    const req = send(url, options, (res) => {
      antwortDa = true;
      const parts = [];
      let gelesen = false;
      res.on("data", (chunk) => parts.push(chunk));
      // Bricht die Leitung, bevor die Antwort ganz da ist: eine Absage des Geräts zählt mit dem,
      // was von ihr ankam (Status und meist der Satz), eine Zusage nicht, sie wäre unvollständig.
      const abgebrochen = (error) => {
        if (gelesen) return;
        if (res.statusCode >= 400) return fertig();
        gelesen = true;
        const abbruch = new Error("aborted");
        abbruch.code = error?.code && NETZABBRUCH.has(error.code) ? error.code : "ECONNRESET";
        failed(fehler(abbruch, url.origin));
      };
      res.on("error", abgebrochen);
      res.on("close", () => abgebrochen(null));
      res.on("end", () => fertig());
      function fertig() {
        if (gelesen) return;
        gelesen = true;
        const bytes = Buffer.concat(parts);
        if (binary && res.statusCode >= 200 && res.statusCode < 300) {
          done({ status: res.statusCode, ok: true, data: null, body: null, error: null, raw: "", bytes, type: res.headers["content-type"] || "" });
          return;
        }
        const raw = bytes.toString("utf8");
        let parsed = null;
        try {
          parsed = raw ? JSON.parse(raw) : null;
        } catch {
          /* manche Fehler antworten als Text, das ist in Ordnung */
        }
        done({
          status: res.statusCode,
          ok: res.statusCode >= 200 && res.statusCode < 300,
          data: parsed?.data ?? null,
          // Die ganze gelesene Antwort, nicht nur der Umschlag. Nicht jede
          // Route dieses Produkts packt ihre Auskunft in `data`: die Anmeldung
          // legt den Ausweis daneben, und am 28.08.2026 sagte das Kit an einem
          // Geraet mit 0.3.0 deshalb "kein Ausweis in der Antwort", waehrend er
          // dort stand. Wer den Umschlag will, nimmt `data`, wer alles will,
          // nimmt `body`.
          body: parsed,
          error: parsed?.error ?? (parsed ? null : raw.trim() ? { message: raw.trim().slice(0, 400) } : null),
          raw,
        });
      }
    });

    req.setTimeout(timeout, () => req.destroy(new Error("zeit")));
    req.on("error", (error) => {
      if (antwortDa && NETZABBRUCH.has(error.code)) return;
      failed(fehler(error, url.origin));
    });

    if (body) {
      req.end(body);
    } else if (file) {
      req.write(multipart.head);
      const stream = createReadStream(file);
      stream.on("error", (error) => req.destroy(error));
      stream.on("end", () => req.end(multipart.tail));
      stream.pipe(req, { end: false });
    } else {
      req.end();
    }
  });
}

/** Die Begründung des Geräts in einem Satz. Es begründet im Klartext, das ist wertvoller als eine Nummer. */
/**
 * Traegt dieses Geraet ein selbst ausgestelltes Zertifikat?
 *
 * **Gemessen, nicht geraten.** Zweimal derselbe Aufruf: einmal mit Pruefung,
 * einmal ohne. Scheitert der erste genau am Zertifikat und kommt der zweite
 * durch, dann liegt dort eines, das dieser Rechner nicht kennt -- und genau
 * das heisst `tls: selfsigned` in der Akte.
 *
 * Bis zum 29.08.2026 trug das Kit den Eintrag nur ein, wenn es selbst gerade
 * installiert hatte: dann hat es zugesehen, wie die Geraete-CA entstand. Ein
 * Geraet, auf dem Arasul schon lief, bekam ihn nie, und jeder Aufruf ueber die
 * Schnittstelle brach ab, bis jemand die Zeile von Hand hinschrieb.
 *
 * Zurueck kommt `"selfsigned"`, `"verifiable"` oder `null`. `null` heisst: es
 * war nicht zu messen, und dann wird auch nichts eingetragen. Ein Kit, das aus
 * "keine Antwort" ein "selbst ausgestellt" macht, schaltete die Pruefung an
 * einem Geraet ab, ueber das es nichts weiss.
 */
export async function certificateKind(base, { timeout = 8_000 } = {}) {
  const url = new URL("/", base.endsWith("/") ? base : `${base}/`);
  if (url.protocol !== "https:") return null;

  const versuch = (insecure) =>
    new Promise((done) => {
      const req = httpsRequest(
        url,
        { method: "HEAD", ...(insecure ? { rejectUnauthorized: false } : {}) },
        (res) => {
          res.resume();
          done({ ok: true });
        }
      );
      req.setTimeout(timeout, () => req.destroy(new Error("zeit")));
      req.on("error", (error) => done({ ok: false, code: error.code }));
      req.end();
    });

  const streng = await versuch(false);
  if (streng.ok) return "verifiable";
  if (!TLS_HINTS.has(streng.code)) return null;
  return (await versuch(true)).ok ? "selfsigned" : null;
}

/** Höchstens so viele Zeichen vom Ende eines Textes: der Grund eines Fehlers steht hinten. */
function ende(text, zeichen = 1200) {
  return text.length > zeichen ? `…${text.slice(-zeichen)}` : text;
}

/**
 * Der Grund, den das Gerät zu einer Ablehnung nennt, für einen Menschen.
 *
 * Zuerst der Satz, dann `details.hilfe` als eigene Zeile, dann die Ausgabe, die das Gerät
 * mitschickt: `details.ausgabe` (die letzten Zeilen eines Baus) oder die letzten Zeilen des
 * Containers aus einem Rückfall beim Live schalten. Von jeder Ausgabe bleibt das Ende, denn dort
 * steht der Fehler; bis 0.73.1 blieb der Anfang, und ein gescheiterter Bau sagte nichts.
 */
export function reason(answer) {
  const message =
    answer?.error?.message ||
    t(`The device answers with status ${answer?.status}.`, `Das Gerät antwortet mit Status ${answer?.status}.`);
  const details = answer?.error?.details;
  if (!details) return message;
  if (typeof details !== "object") return `${message}\n${ende(String(details))}`;
  const { hilfe, ausgabe, ...rest } = details;
  const zeilen = [message];
  if (typeof hilfe === "string" && hilfe.trim()) zeilen.push(hilfe.trim());
  const letzte = rest.schaltung?.technik?.letzte_zeilen;
  const strom = ausgabe ?? letzte;
  if (strom) {
    zeilen.push(
      t("What the device saw last:", "Was das Gerät zuletzt sah:"),
      ende(Array.isArray(strom) ? strom.map(String).join("\n") : String(strom))
    );
  }
  // Die Zeilen stehen schon oben; JSON.stringify lässt ein undefined weg.
  if (rest.schaltung?.technik) rest.schaltung = { ...rest.schaltung, technik: { ...rest.schaltung.technik, letzte_zeilen: undefined } };
  if (Object.keys(rest).length) zeilen.push(ende(JSON.stringify(rest), 600));
  return zeilen.join("\n");
}
