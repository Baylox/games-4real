#!/usr/bin/env bash
# Usage : scripts/ci-etape.sh "<nom de l'étape>" <commande> [arguments…]
# Lance la commande en affichant sa sortie. En cas d'échec, publie les 80 dernières lignes
# dans une annotation d'erreur GitHub, puis sort avec le code d'erreur de la commande.
set -uo pipefail

if [ "$#" -lt 2 ]; then
  echo "Usage : $0 \"<nom de l'étape>\" <commande> [arguments…]" >&2
  exit 2
fi

nom="$1"
shift
journal="$(mktemp)"
trap 'rm -f "$journal"' EXIT

"$@" 2>&1 | tee "$journal"
code="${PIPESTATUS[0]}"

if [ "$code" -ne 0 ]; then
  # Encodage des commandes de workflow : % d'abord, puis retours à la ligne ; couleurs ANSI retirées.
  extrait="$(tail -n 80 "$journal" | sed 's/\x1b\[[0-9;]*[A-Za-z]//g')"
  extrait="${extrait//'%'/'%25'}"
  extrait="${extrait//$'\r'/'%0D'}"
  extrait="${extrait//$'\n'/'%0A'}"
  titre="${nom//'%'/'%25'}"
  titre="${titre//':'/'%3A'}"
  titre="${titre//','/'%2C'}"
  echo "::error title=${titre}::${extrait}"
fi

exit "$code"
