import { ID_CATEGORIE_FAMILLE, NOM_CATEGORIE_FAMILLE } from '../session/mots-famille';

/** Univers qui demandent de connaître l'œuvre : rangés à part des catégories pour tout le monde. */
const CATEGORIES_POUR_LES_FANS: ReadonlySet<string> = new Set([
  'star-wars',
  'comics-et-super-heros',
  'heroic-fantasy',
]);

/** Mots simples, connus dès 6 ans : rangés à part pour les retrouver quand on joue avec les enfants. */
const CATEGORIES_POUR_LES_PETITS: ReadonlySet<string> = new Set(['pour-les-petits']);

export interface FamilleDeCategories<C> {
  readonly titre: string;
  readonly categories: readonly C[];
}

/** Range les catégories par famille, dans l'ordre reçu, sans afficher de famille vide. */
export function rangerParFamilles<C extends { readonly id: string }>(
  categories: readonly C[],
): FamilleDeCategories<C>[] {
  const deLaFamille = (categorie: C): boolean => categorie.id === ID_CATEGORIE_FAMILLE;
  const pourLesPetits = (categorie: C): boolean => CATEGORIES_POUR_LES_PETITS.has(categorie.id);
  const pourLesFans = (categorie: C): boolean => CATEGORIES_POUR_LES_FANS.has(categorie.id);
  const pourToutLeMonde = (categorie: C): boolean =>
    !deLaFamille(categorie) && !pourLesPetits(categorie) && !pourLesFans(categorie);
  return [
    { titre: NOM_CATEGORIE_FAMILLE, categories: categories.filter(deLaFamille) },
    { titre: 'Pour tout le monde', categories: categories.filter(pourToutLeMonde) },
    { titre: 'Pour les petits', categories: categories.filter(pourLesPetits) },
    { titre: 'Pour les fans', categories: categories.filter(pourLesFans) },
  ].filter((famille) => famille.categories.length > 0);
}
