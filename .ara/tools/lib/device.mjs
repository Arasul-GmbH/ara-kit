/**
 * Gerät erkennen und beurteilen. Reine Funktionen, ohne Netz und ohne Dateien,
 * damit der Selbsttest sie mit erfundenen Befunden prüfen kann.
 *
 * **Welche Hardware das Kit kennt, steht nicht mehr hier.** Es steht als Profil
 * je Gerät unter `.ara/knowledge/devices/`, mit Stand und Quelle, und `judge()`
 * bekommt diese Profile hereingereicht. Das Urteil ist damit geräteunabhängig:
 * ein neues Gerät ist ein neues Blatt und keine neue Zeile in diesem Modul.
 *
 * Was hier bleibt, ist die Regel für alles, wozu es kein Blatt gibt. Sie beantwortet
 * **zwei Fragen getrennt**: Trägt das Gerät Arasul, und trägt es dazu Sprachmodelle am
 * Gerät (lokale KI)? Das erste hängt an System, Architektur, Speicher und Platte, das
 * zweite an der Grafik. Bis 0.111.0 entschied allein NVIDIA über beides, und jeder
 * gewöhnliche Linux-Server fiel durch. Werte für ein Gerät (Modell, Engine,
 * Speicherbudget) stehen weiter nur im Spiegel.
 */

/**
 * Das Prüfskript. Läuft als POSIX-Shell auf dem Gerät, liest nur, und gibt je
 * Befund eine Zeile `@schlüssel=wert` aus. Was ein Gerät nicht hat, fehlt einfach.
 */
import { t } from "./i18n.mjs";
import { matchProfile, vendorOf } from "./platform.mjs";

export const PROBE = `
# Eine SSH-Sitzung ohne Login-Shell kennt die Pfade von Homebrew, Docker Desktop
# und snap nicht. Ohne diese Zeile fehlt Docker auf jedem Mac.
PATH="$PATH:/usr/local/bin:/opt/homebrew/bin:/usr/sbin:/sbin:/snap/bin:/usr/local/sbin"
p() { printf '@%s=%s\\n' "$1" "$2"; }
p uname "$(uname -srm 2>/dev/null)"
p hostname "$(hostname 2>/dev/null)"
[ -r /etc/os-release ] && p os_release "$(. /etc/os-release 2>/dev/null; printf '%s' "$PRETTY_NAME")"
command -v sw_vers >/dev/null 2>&1 && p macos "$(sw_vers -productVersion 2>/dev/null)"
[ -r /proc/device-tree/model ] && p dt_model "$(tr -d '\\0' < /proc/device-tree/model 2>/dev/null)"
[ -r /sys/class/dmi/id/product_name ] && p dmi_model "$(cat /sys/class/dmi/id/product_name 2>/dev/null)"
[ -r /sys/class/dmi/id/sys_vendor ] && p dmi_vendor "$(cat /sys/class/dmi/id/sys_vendor 2>/dev/null)"
command -v sysctl >/dev/null 2>&1 && p hw_model "$(sysctl -n hw.model 2>/dev/null)"
[ -r /etc/nv_tegra_release ] && p tegra "$(head -1 /etc/nv_tegra_release 2>/dev/null)"
command -v nvidia-smi >/dev/null 2>&1 && p gpu "$(nvidia-smi --query-gpu=name --format=csv,noheader 2>/dev/null | head -1)"
command -v lspci >/dev/null 2>&1 && p pci_nvidia "$(lspci 2>/dev/null | grep -i nvidia | head -1)"
[ -r /proc/meminfo ] && p mem_kb "$(awk '/MemTotal/ {print $2}' /proc/meminfo 2>/dev/null)"
command -v sysctl >/dev/null 2>&1 && p mem_bytes "$(sysctl -n hw.memsize 2>/dev/null)"
command -v nproc >/dev/null 2>&1 && p cores "$(nproc 2>/dev/null)"
if [ "$(uname -s 2>/dev/null)" = Linux ]; then
  p bits "$(getconf LONG_BIT 2>/dev/null)"
  if [ -d /run/systemd/system ]; then p systemd ja; else p systemd nein; fi
  # Ohne diese Speichergrenzen gelten die Grenzen der Container nicht. Beide Fassungen von cgroup.
  if grep -qw memory /sys/fs/cgroup/cgroup.controllers 2>/dev/null || [ -d /sys/fs/cgroup/memory ]; then p cgroup_memory ja; else p cgroup_memory nein; fi
  p uid "$(id -u 2>/dev/null)"
  # Wo der Rechner steht: seine Adressen je Karte, sein Anbieter, sein privates Netz.
  p first_user "$(getent passwd 1000 2>/dev/null | cut -d: -f1)"
  [ -r /run/cloud-init/cloud-id ] && p cloud_id "$(head -1 /run/cloud-init/cloud-id 2>/dev/null)"
  [ -r /sys/class/dmi/id/chassis_asset_tag ] && p dmi_asset "$(cat /sys/class/dmi/id/chassis_asset_tag 2>/dev/null)"
  if command -v ip >/dev/null 2>&1; then
    ip -o addr show scope global 2>/dev/null | awk '{ split($4, a, "/"); print $2, a[1] }' \
      | grep -vE '^(lo|docker[0-9]*|docker_gwbridge|br-[0-9a-f]+|veth[^ ]*|virbr[0-9]*) ' | while read -r line; do p net "$line"; done
    ip -o link show type wireguard 2>/dev/null | awk -F': ' '{ sub(/@.*/, "", $2); print $2 }' | while read -r line; do p wg "$line"; done
  fi
fi
p disk_free_kb "$(df -k / 2>/dev/null | tail -1 | awk '{print $4}')"
p ssh_socket "$(systemctl is-active ssh.socket 2>/dev/null)"
if command -v docker >/dev/null 2>&1; then
  p docker_bin "$(command -v docker)"
  p docker_server "$(docker version --format '{{.Server.Version}}' 2>/dev/null)"
  p compose "$(docker compose version --short 2>/dev/null)"
  names="$(docker ps --format '{{.Names}}' 2>/dev/null | tr '\\n' ' ')"
  # Ohne Rechte auf den Docker-Socket sagt docker ps nichts, und dann sieht das
  # Kit weder Arasul noch das Sprachmodell im Container. Einmal mit sudo, aber
  # nur ohne Passwort: eine Passwortabfrage mitten in einer Pruefung, die nur
  # liest, waere eine Falle.
  [ -z "$names" ] && sudo -n true >/dev/null 2>&1 && names="$(sudo -n docker ps --format '{{.Names}}' 2>/dev/null | tr '\\n' ' ')"
  p docker_names "$names"
fi
if command -v ollama >/dev/null 2>&1; then
  p ollama_bin "$(command -v ollama)"
  p ollama_version "$(ollama --version 2>/dev/null | head -1)"
fi
command -v systemctl >/dev/null 2>&1 && p arasul_units "$(systemctl list-units --type=service --no-pager --plain 2>/dev/null | awk '{print $1}' | grep -i arasul | tr '\\n' ' ')"
for d in /opt/arasul "$HOME/arasul" "$HOME"/arasul-*; do
  [ -d "$d" ] || continue
  p arasul_dir "$d"
  # Wer das Geraet erreicht, seit Arasul 0.11.0. Genau diese zwei Zeilen, nichts sonst aus der Datei.
  if [ -r "$d/.env" ]; then
    p access "$(sed -n 's/^ARASUL_ZUGANG=//p' "$d/.env" 2>/dev/null | tail -1)"
    p bind_address "$(sed -n 's/^ARASUL_BIND_ADRESSE=//p' "$d/.env" 2>/dev/null | tail -1)"
  fi
done
command -v sudo >/dev/null 2>&1 && sudo -n true >/dev/null 2>&1 && p sudo "ohne Passwort"
p user "$(id -un 2>/dev/null)"
p done ja
`;

/** Zerlegt die Ausgabe des Prüfskripts in ein Objekt. Mehrfache Schlüssel werden Listen. */
export function parseProbe(output) {
  const facts = {};
  for (const line of String(output || "").split(/\r?\n/)) {
    const m = line.match(/^@([a-z_]+)=(.*)$/);
    if (!m) continue;
    const [, key, raw] = m;
    const value = raw.trim();
    if (!value) continue;
    if (["arasul_dir", "net", "wg"].includes(key)) {
      facts[key] = [...(facts[key] || []), value];
    } else {
      facts[key] = value;
    }
  }
  return facts;
}

/**
 * Die Urteile, mit dem Satz, der dem Menschen gesagt wird.
 *
 * `soon` fällt nur noch in den Blättern (`support: soon`) und in Akten, die vor 0.112.0
 * entstanden sind. Ein Gerät mit so einem Blatt bekommt heute `adapt`: angekündigt oder
 * nicht, der Weg ist derselbe, und er ist offen statt versperrt.
 */
export const VERDICTS = t(
  {
    supported: "supported",
    fits: "fits, not yet tried on a device like this",
    adapt: "not tried yet, possible with guided adaptation",
    soon: "announced, not tried yet",
    workstation: "a workplace, not a server",
    unsupported: "does not carry Arasul, we note it down",
  },
  {
    supported: "unterstützt",
    fits: "passt, an so einem Gerät noch nicht erprobt",
    adapt: "noch nicht erprobt, mit geführter Anpassung möglich",
    soon: "angekündigt, noch nicht erprobt",
    workstation: "ein Arbeitsplatz, kein Server",
    unsupported: "trägt Arasul nicht, wir merken es vor",
  }
);

/** Auf welche Urteile hin eine Installation überhaupt in Frage kommt. */
export const INSTALLABLE_VERDICTS = Object.freeze(["supported", "fits", "adapt", "soon"]);

/** Diese brauchen den ausdrücklichen Schalter --untried: hier geht jemand als Erster. */
export const UNTRIED_VERDICTS = Object.freeze(["adapt", "soon"]);

/** Trägt das Gerät Sprachmodelle am Gerät? Die zweite Frage, getrennt von der ersten. */
export const LOCAL_AI = t(
  { yes: "yes", untried: "possible, not tried on this hardware", no: "no, AI steps run through a provider of your choice" },
  { yes: "ja", untried: "möglich, an dieser Hardware nicht erprobt", no: "nein, KI-Schritte laufen über einen Anbieter eurer Wahl" }
);

/**
 * Was ein Server ohne lokale KI mitbringen muss. **Vorläufig**: gemessen wurde ein Rechner,
 * nicht viele, und der Installer prüft am Gerät selbst. Sagt er etwas anderes, gilt er.
 */
export const SERVER_NEEDS = Object.freeze({ cores: 2, memoryGb: 4, memoryGoodGb: 8, diskFreeGb: 40, asOf: "2026-12-29" });

/** Ab wieviel gemeinsamem Speicher ein Jetson neben dem System noch ein Modell trägt. */
const SHARED_MEMORY_FOR_AI_GB = 40;

/**
 * Was vor einer Installation zu klären ist, je Punkt mit dem Weg heraus.
 *
 * Nur Gemessenes: fehlt ein Befund, fehlt der Punkt. Ein Gerät, das nichts über seine
 * Platte sagt, hat keine zu kleine.
 */
export function serverPoints(facts, { memoryGb = null, diskFreeGb = null } = {}) {
  const points = [];
  const cores = Number(facts.cores) || null;
  if (cores && cores < SERVER_NEEDS.cores) {
    points.push({
      id: "cores",
      text: t(`${cores} processor core, ${SERVER_NEEDS.cores} are needed`, `${cores} Prozessorkern, gebraucht werden ${SERVER_NEEDS.cores}`),
      remedy: t("Give the virtual machine more cores, or take a larger server.", "Der virtuellen Maschine mehr Kerne geben, oder einen größeren Server nehmen."),
    });
  }
  if (memoryGb !== null && memoryGb < SERVER_NEEDS.memoryGb) {
    points.push({
      id: "memory",
      text: t(
        `${memoryGb} GB memory, at least ${SERVER_NEEDS.memoryGb} are needed, ${SERVER_NEEDS.memoryGoodGb} are better`,
        `${memoryGb} GB Arbeitsspeicher, gebraucht werden mindestens ${SERVER_NEEDS.memoryGb}, besser ${SERVER_NEEDS.memoryGoodGb}`
      ),
      remedy: t("Add memory, or take a larger server.", "Arbeitsspeicher nachrüsten, oder einen größeren Server nehmen."),
    });
  }
  if (diskFreeGb !== null && diskFreeGb < SERVER_NEEDS.diskFreeGb) {
    points.push({
      id: "disk",
      text: t(`${diskFreeGb} GB free on the disk, ${SERVER_NEEDS.diskFreeGb} are needed`, `${diskFreeGb} GB auf der Platte frei, gebraucht werden ${SERVER_NEEDS.diskFreeGb}`),
      remedy: t(
        "Look first at what fills the disk, then clear up or enlarge it. A memory card does not last as the disk of a database, take an SSD.",
        "Erst nachsehen, was die Platte füllt, dann aufräumen oder vergrößern. Eine Speicherkarte hält als Platte einer Datenbank nicht durch, nimm eine SSD."
      ),
    });
  }
  if (facts.systemd === "nein") {
    points.push({
      id: "systemd",
      text: t("the system does not start its services with systemd", "das System startet seine Dienste nicht mit systemd"),
      remedy: t("Take a common server system such as Ubuntu Server or Debian. In a container Arasul does not run, only in a machine of its own.", "Ein übliches Serversystem nehmen, etwa Ubuntu Server oder Debian. In einem Container läuft Arasul nicht, nur in einer eigenen Maschine."),
    });
  }
  if (facts.cgroup_memory === "nein") {
    points.push({
      id: "cgroup_memory",
      text: t("the kernel does not limit the memory of containers (cgroup without memory)", "der Kern begrenzt den Speicher von Containern nicht (cgroup ohne memory)"),
      remedy: t(
        "Switch the limits on in the boot options of the system and restart. Which line that is, the documentation of the system says; on Raspberry Pi OS it stands in the cmdline.txt of the boot partition.",
        "Die Grenzen in den Startoptionen des Systems einschalten und neu starten. Welche Zeile das ist, sagt die Dokumentation des Systems; bei Raspberry Pi OS steht sie in der cmdline.txt der Startpartition."
      ),
    });
  }
  return points;
}

/** Trägt es lokale KI? Nur nach dem, was das Gerät über seine Grafik sagt. */
function localAiOf({ facts, profile, nvidia, memoryGb }) {
  if (!nvidia) return "no";
  if (profile?.support === "supported") {
    const min = profile.platform_min_memory_gb;
    return !min || (memoryGb !== null && memoryGb >= min) ? "yes" : "untried";
  }
  // Ein Jetson teilt seinen Speicher zwischen System und Grafik. Ein Orin Nano trägt
  // Arasul oder ein Modell, nicht beides.
  const shared = Boolean(facts.tegra || /jetson/i.test(facts.dt_model || ""));
  if (shared && memoryGb !== null && memoryGb < SHARED_MEMORY_FOR_AI_GB) return "no";
  return "untried";
}

/**
 * Hardware und Betriebssystem aus den Befunden, dazu das Urteil.
 *
 * Die Erkennung läuft ohne Vorwissen: sie liest, was das Gerät über sich sagt,
 * und hält es gegen die Profile, die hereingereicht werden. Sagt ein Blatt
 * `supported`, gilt das. Sonst entscheidet, was das Gerät ist: ein Mac oder Windows ist
 * ein Arbeitsplatz, ein 64-Bit-Linux auf x86 passt, jedes andere 64-Bit-Linux bekommt
 * den geführten Anpassungsweg, und nur der Rest trägt Arasul nicht. Offene Punkte
 * (Speicher, Platte, systemd) machen aus „passt" ebenfalls den Anpassungsweg.
 *
 * `verdict` beantwortet, ob es Arasul trägt, `localAi`, ob es dazu Modelle trägt.
 */
export function judge(facts, profiles = []) {
  const model = facts.dt_model || facts.dmi_model || facts.hw_model || "";
  const gpu = facts.gpu || facts.pci_nvidia || "";
  const nvidia = Boolean(facts.tegra || gpu || /nvidia/i.test(model));
  const uname = facts.uname || "";
  const arch = uname.split(/\s+/).pop() || "";
  const kernel = uname.split(/\s+/).slice(0, 2).join(" ");

  let os = facts.os_release || "";
  if (facts.macos) os = `macOS ${facts.macos}`;
  if (!os && uname) os = uname;

  const memoryGb = facts.mem_kb
    ? Math.round(Number(facts.mem_kb) / 1024 / 1024)
    : facts.mem_bytes
      ? Math.round(Number(facts.mem_bytes) / 1024 ** 3)
      : null;
  const diskFreeGb = facts.disk_free_kb ? Math.round(Number(facts.disk_free_kb) / 1024 / 1024) : null;

  const profile = matchProfile(facts, profiles);
  const vendor = vendorOf(facts, profile);
  const localAi = localAiOf({ facts, profile, nvidia, memoryGb });

  const linux = /^linux\b/i.test(uname);
  // Das Linux in Windows (WSL) ist ein Windows-Rechner, auch wenn uname Linux sagt.
  const windows = /microsoft|wsl/i.test(uname) || /^(mingw|msys|cygwin|windows)/i.test(uname);
  const x86 = /^(x86_64|amd64)$/i.test(arch) && facts.bits !== "32";
  const arm = /^(aarch64|arm64)$/i.test(arch) && facts.bits !== "32";
  const points = linux && !windows ? serverPoints(facts, { memoryGb, diskFreeGb }) : [];

  let verdict = "unsupported";
  let reason;
  if (facts.macos || /^darwin\b/i.test(uname) || windows) {
    const what = windows ? "Windows" : t("a Mac", "ein Mac");
    verdict = "workstation";
    reason = t(
      `${what} is the place to build from, Arasul runs on a Linux server beside it`,
      `${what} ist der Platz zum Bauen, Arasul läuft auf einem Linux-Server daneben`
    );
  } else if (profile?.support === "supported") {
    verdict = "supported";
    reason = t(
      `${profile.vendor} ${profile.family} recognised, according to ${profile.sheet}`,
      `${profile.vendor} ${profile.family} erkannt, nach ${profile.sheet}`
    );
  } else if (linux && (x86 || arm)) {
    const kind = profile
      ? t(`${profile.vendor} ${profile.family} recognised, according to ${profile.sheet} announced`, `${profile.vendor} ${profile.family} erkannt, nach ${profile.sheet} angekündigt`)
      : x86
        ? t("a 64-bit Linux server with x86 processor", "ein 64-Bit-Linux-Server mit x86-Prozessor")
        : t("a 64-bit Linux server with ARM processor", "ein 64-Bit-Linux-Server mit ARM-Prozessor");
    verdict = x86 && !profile && !points.length ? "fits" : "adapt";
    reason = points.length
      ? t(`${kind}, to be cleared first: ${points.map((p) => p.text).join("; ")}`, `${kind}, vorher zu klären: ${points.map((p) => p.text).join("; ")}`)
      : verdict === "fits"
        ? t(`${kind}, the check found nothing in the way`, `${kind}, die Prüfung fand nichts, was im Weg steht`)
        : t(`${kind}, nobody has tried Arasul on it yet`, `${kind}, darauf hat Arasul noch niemand erprobt`);
  } else {
    reason = linux
      ? t(`the processor (${arch || "unknown"}) has no 64-bit version Arasul is built for`, `für diesen Prozessor (${arch || "unbekannt"}) gibt es keine 64-Bit-Fassung von Arasul`)
      : t("no 64-bit Linux recognised", "kein 64-Bit-Linux erkannt");
  }

  return {
    hardware: model || (nvidia ? gpu : "") || t("unknown", "unbekannt"),
    vendor: vendor.name,
    vendorSource: vendor.source,
    os: os || t("unknown", "unbekannt"),
    kernel,
    arch,
    gpu: gpu || (facts.tegra ? "Tegra" : ""),
    memoryGb,
    diskFreeGb,
    profile,
    verdict,
    verdictText: VERDICTS[verdict],
    reason,
    points,
    localAi,
    localAiText: LOCAL_AI[localAi],
  };
}

/**
 * Woran das Kit einen Container der Plattform erkennt.
 *
 * Eine Erkennungsregel des Kits, kein Produktwert: sie sagt nicht, welche
 * Container es gibt, sondern nur, was das Kit als "da läuft die Plattform"
 * durchgehen lässt. Die belastbare Auskunft ist und bleibt der Kontrakt des
 * Geräts. Zwei Muster, weil ein Container der Plattform entweder ihren Namen
 * trägt oder die Oberfläche ist, an der man sie erkennt.
 */
export const PLATFORM_CONTAINERS = [/arasul/i, /^dashboard-backend$/i];

/**
 * Woran das Kit einen Container der lokalen KI erkennt, ebenfalls eine Regel des Kits. Rechnet ein
 * Gerät über einen Anbieter oder gar nicht, stehen sie still, und das ist so gewollt: `/maintain`
 * meldet sie dann nicht, und die Selbstheilung startet sie nicht. Eine App trägt `arasul-app` im
 * Namen und zählt nie dazu.
 */
export const isLocalAi = (name) => /(?:^|-)(?:llm|ollama|embedding)(?:-|$)/i.test(String(name || "")) && !/(?:^|-)app(?:-|$)/i.test(String(name || ""));

/**
 * Docker, das Sprachmodell und Hinweise auf Arasul aus den Befunden.
 * Erkannt heißt nicht eingerichtet.
 */
export function services(facts) {
  const docker = facts.docker_bin
    ? facts.docker_server
      ? { state: "running", text: t(`runs, server ${facts.docker_server}`, `läuft, Server ${facts.docker_server}`) }
      : {
          state: "present",
          text: t(
            "installed, the service does not answer or there are no rights",
            "installiert, Dienst antwortet nicht oder keine Rechte"
          ),
        }
    : { state: "missing", text: t("missing", "fehlt") };

  // Ein Sprachmodell läuft nicht überall als Programm auf dem Gerät. Auf einem
  // Gerät mit Arasul fährt es in einem Container, und dort gibt es kein Binary
  // im Pfad: „fehlt" wäre dann schlicht falsch, und der nächste Schritt hieße,
  // etwas aufzusetzen, das längst läuft. Erkannt wird deshalb beides, und der
  // Satz nennt, was gefunden wurde, statt es zu deuten.
  const llmContainers = (facts.docker_names || "").split(/\s+/).filter((n) => /ollama|llm/i.test(n));
  const ollama = facts.ollama_bin
    ? {
        state: "present",
        text: t("installed", "installiert") + (facts.ollama_version ? `, ${facts.ollama_version}` : ""),
      }
    : llmContainers.length
      ? {
          state: "container",
          text: t(
            `runs in the container ${llmContainers.join(", ")}, not as a program on the device`,
            `läuft im Container ${llmContainers.join(", ")}, nicht als Programm auf dem Gerät`
          ),
        }
      : { state: "missing", text: t("missing", "fehlt") };

  // Hinweise auf Arasul: Container, Dienste oder Ordner mit dem Namen. Das ist
  // ein Anhaltspunkt, keine Aussage über den Produktstand. Der steht im Spiegel.
  // Ein Befehl namens arasul im Pfad zählt nicht: auf einem Entwicklungsrechner
  // liegt er auch dort, wo das Produkt nie lief.
  //
  // **Ein laufender Container und ein liegengebliebener Ordner sind nicht
  // dasselbe**, und bis zum 28.08.2026 waren sie es für das Kit. Auf einem
  // zurückgesetzten Gerät lag nach dem ersten Versuch ein Ordner, nichts lief,
  // und das Kit verweigerte jede weitere Installation: es hielt seine eigenen
  // Reste für eine Plattform. Seitdem gibt es drei Antworten, und "Reste da,
  // nichts läuft" ist eine davon.
  const containers = (facts.docker_names || "").split(/\s+/).filter((n) => PLATFORM_CONTAINERS.some((p) => p.test(n)));
  const units = (facts.arasul_units || "").split(/\s+/).filter((unit) => unit && !FOREIGN_UNITS.some((p) => p.test(unit)));
  const dirs = facts.arasul_dir || [];
  const traces = [
    ...(units.length ? [t(`service ${units.join(", ")}`, `Dienst ${units.join(", ")}`)] : []),
    ...dirs.map((dir) => t(`folder ${dir}`, `Ordner ${dir}`)),
  ];
  const arasul = containers.length
    ? {
        state: "running",
        text:
          t(`runs, containers ${containers.join(", ")}`, `läuft, Container ${containers.join(", ")}`) +
          (traces.length ? `; ${traces.join("; ")}` : ""),
      }
    : traces.length
      ? {
          state: "traces",
          text: t(`traces there, nothing runs: ${traces.join("; ")}`, `Reste da, nichts läuft: ${traces.join("; ")}`),
        }
      : { state: "none", text: t("no traces", "keine Hinweise") };

  return { docker, ollama, arasul, sudo: facts.sudo === "ohne Passwort" };
}

/**
 * Dienste, die das Wort arasul im Namen tragen und trotzdem nicht zur Plattform
 * gehören.
 *
 * Der Actions-Runner von GitHub heißt nach dem Repo, für das er baut,
 * `actions.runner.<besitzer>-<repo>.<gerät>.service`. Er ist kein Rest der
 * Plattform: --despite-traces ist für echte Reste gedacht, nicht für einen
 * Dienst, der mit dem Gerät als Produkt nichts zu tun hat.
 */
export const FOREIGN_UNITS = [/^actions\.runner\./i];

/**
 * Läuft die Plattform auf diesem Gerät?
 *
 * Beantwortet auch Akten, die noch `found` tragen: das war bis zum 28.08.2026
 * der eine Zustand für alles, was nach Arasul aussah. Eine alte Akte umzudeuten
 * wäre falsch, sie stehenzulassen und zu ignorieren auch.
 */
export function arasulRunning(state) {
  return state === "running" || state === "found";
}

/**
 * Wie der Kit-Schluessel am Geraet heisst.
 *
 * Der Name steht in der Schluesselliste des Geraets, und dort liest ihn spaeter
 * ein Mensch. `business/company.md` legt `/init` nur im Partner-Zweig an; im
 * Unternehmens-Zweig darf der Name darum nicht an diesem Ausdruck haengen,
 * sonst hiesse der Schluessel dort "Ara-Kit Partner". Das Profil gibt es in beiden Zweigen und traegt `company`.
 *
 * Kein Rueckfall auf ein Wort, das nach einem Namen aussieht: steht nirgends
 * einer, heisst der Schluessel "Ara-Kit" und behauptet nichts.
 */
export function deployKeyName(company = {}, profile = {}) {
  const owner = company.name || company.company || profile.company || profile.name;
  return owner ? `Ara-Kit ${owner}` : "Ara-Kit";
}

/**
 * Der Namensteil, unter dem die Geheimnisse eines Geraets in der Ablage liegen.
 *
 * Eine Stelle fuer die Regel, weil zwei Werkzeuge sie brauchen: `device.mjs`
 * legt die Eintraege an, und `app.mjs` muss beim Einspielen sagen koennen, wo
 * das Startpasswort dieses Geraets laege. Zwei Nachbauten waeren zwei Namen,
 * und der zweite zeigte auf nichts.
 */
export function secretSlug(customer, device) {
  return (customer ? `${customer}_${device}` : device).toUpperCase().replace(/[^A-Z0-9]/g, "_");
}

/** Unter welchem Namen das Startpasswort eines Geraets laege. */
export function startRefName(customer, device) {
  return `ARASUL_START_${secretSlug(customer, device)}`;
}

/**
 * Welchen Namen die Akte fuer das Startpasswort bekommt.
 *
 * `installed` ist der Name aus einer Installation, die dieser Lauf gemacht hat.
 * Gab es keine, zaehlt trotzdem, ob in der Ablage ein Eintrag unter dem
 * erwarteten Namen liegt: ein Geraet, auf dem Arasul schon lief, bekam das Feld
 * sonst nie, obwohl `--admin-login` sich damit anmeldete. Was schon in der Akte steht, bleibt stehen.
 *
 * `null` heisst: nichts zu schreiben.
 */
export function startPasswordRef({ noted = "", installed = null, ref = "", stored = false }) {
  if (installed) return installed;
  if (noted) return null;
  return stored && ref ? ref : null;
}
