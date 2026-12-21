import { entierAleatoire } from './hasard';
import type { Alea, DonneesPaires, IdentifiantPaire, PaireTiree } from './types';

interface PaireCandidate {
  readonly identifiant: IdentifiantPaire;
  readonly idCategorie: string;
  readonly mots: readonly [string, string];
}

/**
 * Tire une paire jamais jouée des catégories choisies tant qu'il en reste. Quand elles l'ont toutes
 * été, tire parmi toutes, sauf la dernière jouée s'il en existe une autre : la table ne retombe pas
 * sur le mot qu'elle vient de deviner.
 */
export function tirerPaire(
  donnees: DonneesPaires,
  idsCategories: readonly string[],
  dejaJouees: readonly IdentifiantPaire[],
  alea: Alea,
): PaireTiree {
  const candidates = pairesDesCategories(donnees, idsCategories);
  const restantes = candidates.filter((paire) => !dejaJouees.includes(paire.identifiant));
  const tirables = restantes.length > 0 ? restantes : sansLaDerniere(candidates, dejaJouees);
  const { identifiant, idCategorie, mots } = tirables[entierAleatoire(tirables.length, alea)];
  const indexMotCivil = entierAleatoire(2, alea);
  return {
    identifiant,
    idCategorie,
    motCivil: mots[indexMotCivil],
    motIntrus: mots[1 - indexMotCivil],
  };
}

/**
 * L'historique à garder après avoir tiré `identifiant`, paire tirée à la fin. Quand les paires des
 * catégories choisies ont toutes été jouées, leur historique repart de zéro : seuls restent les
 * identifiants hors de ces catégories (autres catégories, paires retirées), pour qu'ils ne
 * reviennent pas trop tôt.
 */
export function historiqueApresTirage(
  donnees: DonneesPaires,
  idsCategories: readonly string[],
  dejaJouees: readonly IdentifiantPaire[],
  identifiant: IdentifiantPaire,
): IdentifiantPaire[] {
  const ids = pairesDesCategories(donnees, idsCategories).map((paire) => paire.identifiant);
  const epuisees = ids.every((id) => dejaJouees.includes(id));
  const gardees = epuisees ? dejaJouees.filter((id) => !ids.includes(id)) : dejaJouees;
  return [...gardees.filter((id) => id !== identifiant), identifiant];
}

function sansLaDerniere(candidates: readonly PaireCandidate[], dejaJouees: readonly IdentifiantPaire[]): readonly PaireCandidate[] {
  const ids = candidates.map((paire) => paire.identifiant);
  const derniere = dejaJouees.filter((id) => ids.includes(id)).at(-1);
  const autres = candidates.filter((paire) => paire.identifiant !== derniere);
  return autres.length > 0 ? autres : candidates;
}

function pairesDesCategories(donnees: DonneesPaires, idsCategories: readonly string[]): PaireCandidate[] {
  return donnees.categories
    .filter((categorie) => idsCategories.includes(categorie.id))
    .flatMap((categorie) =>
      categorie.paires.map(([premier, second]) => ({
        identifiant: `${categorie.id}:${premier}/${second}`,
        idCategorie: categorie.id,
        mots: [premier, second] as const,
      })),
    );
}
