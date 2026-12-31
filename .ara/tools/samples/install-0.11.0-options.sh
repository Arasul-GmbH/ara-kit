while [ $# -gt 0 ]; do
  case "$1" in
    --passwort) PASSWORT="$2"; shift 2 ;;
    --name)     NETZNAME="$2"; shift 2 ;;
    --nur-vorbereiten) NUR_VORBEREITEN=true; shift ;;
    --uebernehmen) UEBERNEHMEN="$2"; shift 2 ;;
    --ssh-behalten|--keep-ssh)
      export ENABLE_SSH_HARDENING=false ENABLE_FIREWALL=false; shift ;;
    --ohne-lokale-ki) LOKALE_KI=nein; shift ;;
    --mit-lokaler-ki) LOKALE_KI=ja; shift ;;
    --zugang) ZUGANG_WUNSCH="${2:-}"; shift 2 ;;
    --private-adresse) PRIVATE_ADRESSE="${2:-}"; shift 2 ;;
    --benutzer-anlegen) BENUTZER_ANLEGEN=true; shift ;;
    --haerten) export ARASUL_HAERTEN=ja; shift ;;
    --wiederherstellungscode) export ARASUL_WIEDERHERSTELLUNGSCODE="$2"; shift 2 ;;
    --hilfe|-h)
      sed -n '2,/^set -euo/p' "${BASH_SOURCE[0]}" | grep '^#' | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *) fehler "Unbekannte Option: $1"; exit 2 ;;
  esac
done
