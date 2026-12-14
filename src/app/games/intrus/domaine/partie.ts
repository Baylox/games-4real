import { validerConfiguration } from './configuration';
import { melanger } from './hasard';
import { tirerPaire } from './tirage';
import type { Alea, Configuration, DonneesPaires, IdentifiantPaire, Joueur, Partie, Role } from './types';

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
      mot: role === 'civil' ? paire.motCivil : role === 'intrus' ? paire.motIntrus : null,
      elimine: false,
    };
  });
  return { joueurs, paire, statut: 'en-cours', vainqueur: null, eliminations: [] };
}

function distribuerRoles({ prenoms, nombreIntrus, joueurSansMot }: Configuration, alea: Alea): Role[] {
  const rolesSpeciaux: Role[] = [
    ...Array.from({ length: nombreIntrus }, (): Role => 'intrus'),
    ...(joueurSansMot ? ['sans-mot' as const] : []),
  ];
  const roles: Role[] = prenoms.map((_, index) => rolesSpeciaux[index] ?? 'civil');
  return melanger(roles, alea);
}
