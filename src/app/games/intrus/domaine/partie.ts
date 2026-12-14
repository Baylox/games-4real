import { validerConfiguration } from './configuration';
import { melanger } from './hasard';
import { tirerPaire } from './tirage';
import type { Alea, Configuration, DonneesPaires, IdentifiantPaire, Joueur, PaireTiree, Partie, Role } from './types';

export function creerPartie(
  configuration: Configuration,
  donnees: DonneesPaires,
  dejaJouees: readonly IdentifiantPaire[],
  alea: Alea,
): Partie {
  validerConfiguration(configuration, donnees);
  const paire = tirerPaire(donnees, configuration.categories, dejaJouees, alea);
  const roles = distribuerRoles(configuration, alea);
  const joueurs: Joueur[] = configuration.prenoms.map((prenom, id) => {
    const role = roles[id];
    return {
      id,
      prenom: prenom.trim(),
      role,
      mot: motDuRole(role, paire),
      elimine: false,
    };
  });
  return { joueurs, paire, statut: 'en-cours', vainqueur: null, eliminations: [] };
}

function motDuRole(role: Role, paire: PaireTiree): string | null {
  switch (role) {
    case 'civil':
    case 'dindon':
      return paire.motCivil;
    case 'intrus':
      return paire.motIntrus;
    case 'sans-mot':
      return null;
  }
}

function distribuerRoles({ prenoms, nombreIntrus, joueurSansMot, dindon = false }: Configuration, alea: Alea): Role[] {
  const rolesSpeciaux: Role[] = [
    ...Array.from({ length: nombreIntrus }, (): Role => 'intrus'),
    ...(joueurSansMot ? ['sans-mot' as const] : []),
    ...(dindon ? ['dindon' as const] : []),
  ];
  const roles: Role[] = prenoms.map((_, index) => rolesSpeciaux[index] ?? 'civil');
  return melanger(roles, alea);
}
