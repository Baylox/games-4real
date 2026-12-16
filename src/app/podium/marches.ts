import type { LigneClassement } from '../core/scores/scores';
import { formaterPoints } from '../shared/ui/format';

export const RANGS_DU_PODIUM = [1, 2, 3] as const;

export type RangDuPodium = (typeof RANGS_DU_PODIUM)[number];

/** Une marche occupée : tous les joueurs d'un même rang, donc d'un même nombre de points. */
export interface Marche<Ligne extends LigneClassement = LigneClassement> {
  readonly rang: RangDuPodium;
  readonly points: number;
  readonly joueurs: readonly Ligne[];
}

export interface Podium<Ligne extends LigneClassement = LigneClassement> {
  /** Les marches occupées, de la première à la troisième. */
  readonly marches: readonly Marche<Ligne>[];
  /** Le reste du classement, à partir du quatrième rang. */
  readonly suite: readonly Ligne[];
}

/**
 * Répartit un classement sur le podium. Chaque joueur monte sur la marche de son rang : les
 * ex æquo partagent la même marche, et une marche sans joueur n'existe pas (deux premiers
 * ex æquo, puis un troisième : pas de deuxième marche).
 */
export function repartirSurLePodium<Ligne extends LigneClassement>(
  classement: readonly Ligne[],
): Podium<Ligne> {
  const marches = RANGS_DU_PODIUM.flatMap((rang): Marche<Ligne>[] => {
    const joueurs = classement.filter((ligne) => ligne.rang === rang);
    return joueurs.length === 0 ? [] : [{ rang, points: joueurs[0].points, joueurs }];
  });
  const dernierRang = RANGS_DU_PODIUM[RANGS_DU_PODIUM.length - 1];
  return { marches, suite: classement.filter((ligne) => ligne.rang > dernierRang) };
}

const PLACES: Readonly<Record<RangDuPodium, string>> = {
  1: '1re place',
  2: '2e place',
  3: '3e place',
};

/** Ce qu'un lecteur d'écran entend avant les prénoms : « 1re place ex æquo, 7 points ». */
export function libelleDeLaMarche(rang: RangDuPodium, joueurs: number, points: number): string {
  return `${PLACES[rang]}${joueurs >= 2 ? ' ex æquo' : ''}, ${formaterPoints(points)}`;
}
