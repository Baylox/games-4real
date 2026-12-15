/** Univers qui demandent de connaître l'œuvre : rangés à part des catégories pour tout le monde. */
const CATEGORIES_POUR_LES_FANS: ReadonlySet<string> = new Set([
  'star-wars',
  'comics-et-super-heros',
  'heroic-fantasy',
]);

export interface FamilleDeCategories<C> {
  readonly titre: string;
  readonly categories: readonly C[];
}

/** Range les catégories par famille, dans l'ordre reçu, sans afficher de famille vide. */
export function rangerParFamilles<C extends { readonly id: string }>(
  categories: readonly C[],
): FamilleDeCategories<C>[] {
  const pourLesFans = (categorie: C): boolean => CATEGORIES_POUR_LES_FANS.has(categorie.id);
  return [
    { titre: 'Pour tout le monde', categories: categories.filter((c) => !pourLesFans(c)) },
    { titre: 'Pour les fans', categories: categories.filter(pourLesFans) },
  ].filter((famille) => famille.categories.length > 0);
}
