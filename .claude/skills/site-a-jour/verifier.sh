#!/usr/bin/env bash
# Vérifie que le site publié sur GitHub Pages correspond au dernier commit de main.
# Codes de sortie : 0 = à jour, 1 = pas à jour, 2 = déploiement en cours, 3 = vérification impossible.
set -uo pipefail

JOB_DEPLOIEMENT="Déploiement sur GitHub Pages"

echec() { echo "✗ $1"; exit "${2:-1}"; }

command -v gh >/dev/null || echec "La commande gh est introuvable." 3
command -v curl >/dev/null || echec "La commande curl est introuvable." 3

depot=$(gh repo view --json nameWithOwner -q .nameWithOwner) || echec "Dépôt GitHub introuvable." 3
git fetch --quiet origin main gh-pages || echec "Impossible de récupérer main et gh-pages." 3
tete=$(git rev-parse origin/main)
echo "Dernier commit de main : ${tete:0:7} — $(git log -1 --format=%s origin/main)"

# 1. La CI du dernier commit de main a-t-elle déployé ?
execution=$(gh run list --repo "$depot" --branch main --commit "$tete" --workflow CI --limit 1 \
  --json databaseId,status,conclusion -q '.[0] | "\(.databaseId) \(.status) \(.conclusion)"')
[ -n "$execution" ] && [ "$execution" != "null null null" ] ||
  echec "Aucune exécution de la CI pour ce commit : il n'est peut-être pas encore poussé." 1
read -r id statut conclusion <<<"$execution"
deploiement=$(gh run view "$id" --repo "$depot" --json jobs \
  -q ".jobs[] | select(.name==\"$JOB_DEPLOIEMENT\") | \"\(.status) \(.conclusion)\"")
case "$deploiement" in
  "completed success") echo "✓ Déploiement réussi dans la CI (exécution $id)." ;;
  "completed "*) echec "Le déploiement a échoué ou a été ignoré dans la CI (exécution $id : ${deploiement#completed })." 1 ;;
  *)
    if [ "$statut" = "completed" ]; then
      echec "La CI s'est terminée sans déployer (exécution $id : $conclusion)." 1
    fi
    echo "… Déploiement en cours dans la CI (exécution $id). Relance la vérification dans une minute."
    exit 2
    ;;
esac

# 2. GitHub Pages a-t-il fini de publier la branche gh-pages ?
publie=$(git rev-parse origin/gh-pages)
construction=$(gh api "repos/$depot/pages/builds/latest" -q '"\(.status) \(.commit)"') ||
  echec "Impossible de lire l'état de GitHub Pages." 3
read -r etat commit_publie <<<"$construction"
if [ "$etat" != "built" ] || [ "$commit_publie" != "$publie" ]; then
  echo "… GitHub Pages publie encore la branche gh-pages (état : $etat). Relance dans une minute."
  exit 2
fi
echo "✓ GitHub Pages a publié gh-pages (${publie:0:7} — $(git log -1 --format=%s origin/gh-pages | cut -c1-23))."

# 3. La page servie est-elle bien celle de gh-pages ?
url=$(gh api "repos/$depot/pages" -q .html_url)
en_ligne=$(curl -fsS "${url}?v=$(date +%s)" | sha256sum | cut -d' ' -f1) ||
  echec "Le site $url ne répond pas." 1
attendu=$(git show origin/gh-pages:index.html | sha256sum | cut -d' ' -f1)
if [ "$en_ligne" != "$attendu" ]; then
  echec "$url sert encore une ancienne page (cache possible : réessaie dans quelques minutes)." 1
fi
echo "✓ $url sert la page de gh-pages."
echo "Le site en ligne est à jour."
