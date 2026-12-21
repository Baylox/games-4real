import { validerConfiguration } from './configuration';
import { entierAleatoire, melanger } from './hasard';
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
  const liens = configuration.inseparables === true ? lierInseparables(roles, alea) : new Map<number, number>();
  const enqueteur = configuration.enqueteur === true ? tirerEnqueteur(roles, liens, alea) : null;
  const joueurs: Joueur[] = configuration.prenoms.map((prenom, id) => {
    const role = roles[id];
    const inseparable = liens.get(id);
    return {
      id,
      prenom: prenom.trim(),
      role,
      mot: motDuRole(role, paire),
      elimine: false,
      // Sans lien, le champ reste absent : c'est aussi la forme des anciennes sessions.
      ...(inseparable === undefined ? {} : { inseparable }),
      ...(id === enqueteur ? { enqueteur: true as const } : {}),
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

/** Tire deux civils ordinaires et les lie l'un à l'autre : ni intrus, ni joueur sans mot, ni dindon. */
function lierInseparables(roles: readonly Role[], alea: Alea): Map<number, number> {
  const civils = roles.flatMap((role, id) => (role === 'civil' ? [id] : []));
  const [premier, second] = melanger(civils, alea);
  return new Map([
    [premier, second],
    [second, premier],
  ]);
}

/** Tire l'enquêteur parmi les civils ordinaires : ni intrus, ni joueur sans mot, ni dindon, ni inséparable. */
function tirerEnqueteur(roles: readonly Role[], liens: ReadonlyMap<number, number>, alea: Alea): number {
  const civils = roles.flatMap((role, id) => (role === 'civil' && !liens.has(id) ? [id] : []));
  return civils[entierAleatoire(civils.length, alea)];
}
