/** Famille d'un jeu : elle décide du groupe où l'accueil le range. */
export type FamilleDeJeu = 'soiree' | 'echecs' | 'autres';

export interface DescriptionGroupe {
  readonly famille: FamilleDeJeu;
  readonly titre: string;
}

export interface GroupeDeJeux<J> extends DescriptionGroupe {
  readonly jeux: readonly J[];
}

/** Les groupes de l'accueil, dans l'ordre où ils s'affichent. */
export const GROUPES_DE_JEUX: readonly DescriptionGroupe[] = [
  { famille: 'soiree', titre: 'Les jeux' },
  { famille: 'echecs', titre: 'Les échecs' },
  { famille: 'autres', titre: 'Les autres jeux' },
];

/**
 * Range les jeux dans leurs groupes, dans l'ordre des groupes, en gardant l'ordre des jeux reçus.
 * Un groupe sans jeu n'apparaît pas.
 */
export function grouperLesJeux<J extends { readonly famille: FamilleDeJeu }>(
  jeux: readonly J[],
): readonly GroupeDeJeux<J>[] {
  return GROUPES_DE_JEUX.map((groupe) => ({
    ...groupe,
    jeux: jeux.filter((jeu) => jeu.famille === groupe.famille),
  })).filter((groupe) => groupe.jeux.length > 0);
}
