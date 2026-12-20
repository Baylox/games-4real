import type { Alea, DonneesPaires, Paire } from '../domaine/types';
import { donneesAvecFamille, ID_CATEGORIE_FAMILLE } from './mots-famille';
import { rejouer } from './session';
import type { SessionIntrus } from './types';

/*
 * À part des mots de la famille : ceux-ci partent dès le chargement initial avec « Changer de
 * téléphone », alors que rejouer tire la session et tout le domaine du jeu, qui n'arrivent
 * qu'avec la route de L'intrus.
 */

/**
 * Rejoue avec les paires de la famille du moment. Si elles ont toutes été retirées depuis la
 * partie précédente, la catégorie quitte les réglages ; s'il ne restait qu'elle, on rejoue avec
 * toutes les catégories du jeu plutôt que de bloquer la table.
 */
export function rejouerAvecFamille(
  session: SessionIntrus,
  donneesDuJeu: DonneesPaires,
  paires: readonly Paire[],
  alea: Alea,
): SessionIntrus {
  const donnees = donneesAvecFamille(donneesDuJeu, paires);
  const jouables = donnees.categories.filter((c) => c.paires.length > 0).map((c) => c.id);
  const sansFamille = session.configuration.categories.filter(
    (id) => id !== ID_CATEGORIE_FAMILLE || paires.length > 0,
  );
  const categories = sansFamille.length > 0 ? sansFamille : jouables;
  return rejouer(
    { ...session, configuration: { ...session.configuration, categories } },
    donnees,
    alea,
  );
}
