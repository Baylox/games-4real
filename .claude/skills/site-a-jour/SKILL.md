---
name: site-a-jour
description: Vérifie que le site en ligne (GitHub Pages) correspond au dernier commit de main. À utiliser quand on demande si le site est à jour, si la mise en ligne est passée, ou après la fusion d'une PR dans main.
---

# Le site en ligne est-il à jour ?

Lance le script depuis la racine du dépôt :

```bash
bash .claude/skills/site-a-jour/verifier.sh
```

Il contrôle trois choses, dans l'ordre de la chaîne de publication :

1. le job « Déploiement sur GitHub Pages » de la CI a réussi pour le dernier commit de `main` ;
2. GitHub Pages a fini de publier la branche `gh-pages` ;
3. la page servie en ligne est identique à celle de `gh-pages`.

## Lire le résultat

| Code de sortie | Sens                    | Quoi faire                                                                                                             |
| -------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 0              | Le site est à jour      | Le dire, avec le commit de `main` affiché par le script.                                                               |
| 2              | Déploiement en cours    | Attendre environ une minute et relancer, trois fois au plus, puis dire que c'est encore en cours.                      |
| 1              | Pas à jour              | Donner la ligne marquée ✗. Si c'est le déploiement qui a échoué, lire le journal avec `gh run view <id> --log-failed`. |
| 3              | Vérification impossible | `gh` ou `curl` manque, ou GitHub ne répond pas : le signaler tel quel.                                                 |

## À savoir

- Le dernier commit de `gh-pages` peut porter l'identifiant d'un commit de `main` plus ancien : quand un commit ne change pas le site construit (tests, dépendances de développement), le déploiement réussit sans rien publier de nouveau. Le script en tient compte, puisqu'il se fie au job de déploiement et non à ce message.
- Le script compare la page d'accueil servie, pas chaque fichier. Pour vérifier qu'un texte précis est en ligne, chercher ce texte dans les fichiers `.js` listés par `git ls-tree --name-only origin/gh-pages`, téléchargés depuis l'adresse du site.
- Si le site est à jour mais qu'un téléphone affiche l'ancienne version, c'est le cache du navigateur : un rechargement suffit.
