import { entierAleatoire } from './hasard';
import type { Alea, DonneesPaires, IdentifiantPaire, PaireTiree } from './types';

interface PaireCandidate {
  readonly identifiant: IdentifiantPaire;
  readonly idCategorie: string;
  readonly mots: readonly [string, string];
}

export function tirerPaire(
  donnees: DonneesPaires,
  idsCategories: readonly string[],
  dejaJouees: readonly IdentifiantPaire[],
  alea: Alea,
): PaireTiree {
  const candidates = pairesDesCategories(donnees, idsCategories);
  const restantes = candidates.filter((paire) => !dejaJouees.includes(paire.identifiant));
  const tirables = restantes.length > 0 ? restantes : candidates;
  const { identifiant, idCategorie, mots } = tirables[entierAleatoire(tirables.length, alea)];
  const indexMotCivil = entierAleatoire(2, alea);
  return {
    identifiant,
    idCategorie,
    motCivil: mots[indexMotCivil],
    motIntrus: mots[1 - indexMotCivil],
  };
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
