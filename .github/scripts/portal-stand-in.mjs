/**
 * A stand-in for the portal, for the proof on a fresh server (fresh-server.mjs).
 *
 * It answers the two routes the kit calls the way the real ones do: GET /api/download (with
 * pruefen=1 only the answer, without it the archive) and POST /api/license/issue. The archive is the
 * real one of a published version, the codes are made up per run and worth nothing anywhere else.
 * Status codes and the field `fehler` follow the public contract of the portal; fresh-server.mjs holds
 * the refusal of an unknown code against the real portal.
 *
 * It cannot sign a licence, only the real portal can. So it answers as the real route does without
 * its key, 503 `dienst_aus`, and the device stays on community.
 *
 * === deutsch ===
 *
 * Eine Gegenstelle für das Portal, für die Probe auf einem frischen Server (fresh-server.mjs). Sie
 * antwortet auf die zwei Wege, die das Kit ruft, wie die echten. Das Archiv ist das echte einer
 * veröffentlichten Fassung, die Codes sind je Lauf erfunden. Eine Lizenz kann sie nicht
 * unterschreiben: sie antwortet darum 503 `dienst_aus`, und das Gerät bleibt auf community.
 */

import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";

const DOWNLOAD = {
  token_fehlt: [400, "Fehlt: token."],
  token_ungueltig: [403, "Ungültiger oder widerrufener Code."],
  wartung_beendet: [403, "Ihr Abo oder Ihre Gratiszeit ist beendet."],
};
const LICENCE = {
  anfrage_ungueltig: [400, "Erwartet wird JSON mit token und fingerprint."],
  token_unbekannt: [401, "Diesen Code kennen wir nicht."],
  nicht_bezahlt: [403, "Dieser Code schaltet keine Lizenz frei."],
  dienst_aus: [503, "Die Lizenzausgabe ist gerade nicht verfügbar."],
};

/** `codes` maps a code to `active`, `ended` or `revoked`; the caller may change it while it runs. */
export async function startPortal({ archive, version, codes, port = 0 }) {
  /** Every call, without the code: way, kind, answer. */
  const calls = [];
  const server = createServer((request, response) => {
    const url = new URL(request.url, "http://stand-in");
    const json = (status, body, note) => {
      calls.push(`${request.method} ${url.pathname}${note ? ` (${note})` : ""}: ${status}${body.fehler ? ` ${body.fehler}` : ""}`);
      response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      response.end(JSON.stringify(body));
    };
    const refuse = (table, error, note) => json(table[error][0], { ok: false, fehler: error, meldung: table[error][1] }, note);

    if (request.method === "GET" && url.pathname === "/api/download") {
      const code = url.searchParams.get("token")?.trim();
      const only = url.searchParams.get("pruefen") === "1";
      const note = only ? "pruefen=1" : "";
      const state = codes.get(code);
      if (!code) return refuse(DOWNLOAD, "token_fehlt", note);
      if (state === "ended") return refuse(DOWNLOAD, "wartung_beendet", note);
      if (state !== "active") return refuse(DOWNLOAD, "token_ungueltig", note);
      if (only) return json(200, { ok: true, typ: "commercial", artefakt: "bereit", fassung: version, quelle: "release" }, note);
      calls.push(`GET /api/download: 200 ${version}, ${statSync(archive).size} bytes`);
      response.writeHead(200, { "Content-Type": "application/gzip", "Content-Disposition": 'attachment; filename="arasul.tar.gz"', "Cache-Control": "no-store" });
      createReadStream(archive).pipe(response);
      return;
    }
    if (request.method === "POST" && url.pathname === "/api/license/issue") {
      let raw = "";
      request.on("data", (chunk) => (raw += chunk));
      request.on("end", () => {
        let body = null;
        try {
          body = JSON.parse(raw);
        } catch {
          // Was kein JSON ist, weist die echte Route genauso ab.
        }
        if (!body?.token || !/^[0-9a-f]{32}$/i.test(String(body.fingerprint || "").replace(/[^0-9a-f]/gi, ""))) return refuse(LICENCE, "anfrage_ungueltig");
        if (!codes.has(body.token)) return refuse(LICENCE, "token_unbekannt");
        if (codes.get(body.token) === "revoked") return refuse(LICENCE, "nicht_bezahlt");
        refuse(LICENCE, "dienst_aus");
      });
      return;
    }
    json(404, { ok: false, fehler: "unbekannter_weg" });
  });
  await new Promise((done) => server.listen(port, "127.0.0.1", done));
  return { base: `http://127.0.0.1:${server.address().port}`, calls, close: () => server.close() };
}
