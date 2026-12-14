import type { CodeErreur, Role } from '../domaine/types';
import type { ResultatPartie } from '../session/lecture';
import type { SuiteRevelation } from '../session/session';

export function titreVictoire({
  vainqueur,
  nombreIntrus,
  joueurs,
}: Pick<ResultatPartie, 'vainqueur' | 'nombreIntrus' | 'joueurs'>): string {
  switch (vainqueur) {
    case 'civils':
      return 'Les civils gagnent';
    case 'intrus':
      return nombreIntrus > 1 ? 'Les intrus gagnent' : 'L’intrus gagne';
    case 'sans-mot': {
      const gagnant = joueurs.find((joueur) => joueur.role === 'sans-mot');
      return `${gagnant?.prenom ?? 'Le joueur sans mot'} gagne la partie`;
    }
  }
}

export function libelleRole(role: Role): string {
  switch (role) {
    case 'civil':
      return 'Civil';
    case 'intrus':
      return 'Intrus';
    case 'sans-mot':
      return 'Sans mot';
  }
}

export function libelleMotIntrus(nombreIntrus: number): string {
  return nombreIntrus > 1 ? 'Mot des intrus' : 'Mot de l’intrus';
}

export function titreRevelation(prenom: string, role: Role): string {
  switch (role) {
    case 'civil':
      return `${prenom} avait le mot des civils`;
    case 'intrus':
      return `${prenom} avait le mot de l’intrus`;
    case 'sans-mot':
      return `${prenom} n’avait pas de mot`;
  }
}

export function texteRevelation(prenom: string, role: Role, suite: SuiteRevelation): string {
  if (suite === 'devinette') {
    return `Dernière chance pour ${prenom} : deviner le mot des civils.`;
  }
  if (role === 'intrus') {
    return suite === 'fin'
      ? 'Bien vu, c’était le dernier intrus.'
      : 'Bien vu. Mais quelqu’un d’autre bluffe encore : la partie continue.';
  }
  return suite === 'fin'
    ? 'Il ne reste plus assez de civils : la partie est finie.'
    : 'Mauvaise pioche. La partie continue.';
}

export function libelleSuite(suite: SuiteRevelation): string {
  switch (suite) {
    case 'devinette':
      return 'Passer à la devinette';
    case 'fin':
      return 'Voir les résultats';
    case 'tour-suivant':
      return 'Commencer le tour suivant';
  }
}

export function libelleNombreIntrus(nombre: number): string {
  switch (nombre) {
    case 1:
      return 'un intrus';
    case 2:
      return 'deux intrus';
    default:
      return `${nombre} intrus`;
  }
}

export function explicationIndisponible(
  joueursRequis: number | null,
  nombreIntrus?: number,
): string {
  const avec = nombreIntrus === undefined ? '' : ` avec ${libelleNombreIntrus(nombreIntrus)}`;
  return joueursRequis === null
    ? `Impossible${avec}.`
    : `Possible à partir de ${joueursRequis} joueurs${avec}.`;
}

export function messageConfiguration(code: CodeErreur): string {
  switch (code) {
    case 'AUCUNE_CATEGORIE':
      return 'Coche au moins une catégorie.';
    case 'NOMBRE_JOUEURS_INVALIDE':
    case 'PRENOM_VIDE':
    case 'PRENOM_EN_DOUBLE':
      return 'Vérifie la liste des joueurs avant de lancer la partie.';
    default:
      return 'Ce réglage n’est pas possible avec ce nombre de joueurs. Change le nombre d’intrus.';
  }
}
