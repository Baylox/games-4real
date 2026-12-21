import type { Alea, DonneesPaires, Paire } from '../domaine/types';
import { donneesAvecFamille } from './mots-famille';
import { rejouer } from './session';
import type { SessionIntrus } from './types';

/*
 * À part des mots de la famille : ceux-ci partent dès le chargement initial avec « Changer de
 * téléphone », alors que rejouer tire la session et tout le domaine du jeu, qui n'arrivent
 * qu'avec la route de L'intrus.
 */

/**
 * Rejoue avec les paires de la famille du moment. Une catégorie qui n'a plus de paire quitte les
 * réglages : les mots de la famille tous retirés depuis la partie précédente, ou une catégorie
 * retirée du jeu (« Pour les petits »). S'il ne restait qu'elle, on rejoue avec toutes les
 * catégories jouables plutôt que de bloquer la table.
 */
export function rejouerAvecFamille(
  session: SessionIntrus,
  donneesDuJeu: DonneesPaires,
  paires: readonly Paire[],
  alea: Alea,
): SessionIntrus {
  const donnees = donneesAvecFamille(donneesDuJeu, paires);
  const jouables = donnees.categories.filter((c) => c.paires.length > 0).map((c) => c.id);
  const encoreJouables = session.configuration.categories.filter((id) => jouables.includes(id));
  const categories = encoreJouables.length > 0 ? encoreJouables : jouables;
  return rejouer(
    { ...session, configuration: { ...session.configuration, categories } },
    donnees,
    alea,
  );
}
