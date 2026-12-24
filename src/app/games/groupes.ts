/** Famille d'un jeu : elle décide du groupe où l'accueil le range. */
export type FamilleDeJeu = 'menteurs' | 'cartes' | 'vite' | 'echiquier';

export interface DescriptionGroupe {
  readonly famille: FamilleDeJeu;
  readonly titre: string;
  /** Ce que le groupe a de particulier, en une phrase courte. */
  readonly resume: string;
}

export interface GroupeDeJeux<J> extends DescriptionGroupe {
  readonly jeux: readonly J[];
}

/** Les groupes de l'accueil, dans l'ordre où ils s'affichent. */
export const GROUPES_DE_JEUX: readonly DescriptionGroupe[] = [
  {
    famille: 'menteurs',
    titre: 'Qui ment\u00a0?',
    resume: 'Des rôles cachés, des débats, des accusations.',
  },
  {
    famille: 'cartes',
    titre: 'Avec un jeu de cartes',
    resume: 'Sortez 32 ou 52 cartes.',
  },
  { famille: 'vite', titre: 'Vite joués', resume: 'Pour s’échauffer, ou entre deux parties.' },
  {
    famille: 'echiquier',
    titre: 'Avec un échiquier',
    resume: 'Le téléphone accompagne une vraie partie.',
  },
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
