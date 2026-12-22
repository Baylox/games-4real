import type { Stockage } from '../stockage/stockage';

export const MODES_AFFICHAGE_MOT = ['maintenir', 'toucher'] as const;

export type ModeAffichageMot = (typeof MODES_AFFICHAGE_MOT)[number];

export type EvenementAffichage =
  | 'appui'
  | 'relachement'
  | 'touche-enfoncee'
  | 'touche-relachee'
  | 'toucher'
  | 'perte-de-focus'
  | 'arriere-plan'
  | 'delai'
  | 'suivant';

export const CLE_MODE_AFFICHAGE_MOT = 'preferences:affichage-mot';

/** En mode toucher, le mot se cache de lui-même au bout de ce délai, assez long pour lire à son rythme. */
export const DELAI_MASQUAGE_MS = 30_000;

export function estModeAffichageMot(valeur: unknown): valeur is ModeAffichageMot {
  return MODES_AFFICHAGE_MOT.some((mode) => mode === valeur);
}

export function lireModeAffichageMot(stockage: Stockage): ModeAffichageMot {
  return stockage.lire<ModeAffichageMot>(CLE_MODE_AFFICHAGE_MOT, 'maintenir', estModeAffichageMot);
}

export function enregistrerModeAffichageMot(stockage: Stockage, mode: ModeAffichageMot): void {
  stockage.ecrire(CLE_MODE_AFFICHAGE_MOT, mode);
}

/** Le mot visible après un évènement : il ne s'affiche que sur un geste explicite du joueur. */
export function affichageApres(
  mode: ModeAffichageMot,
  visible: boolean,
  evenement: EvenementAffichage,
): boolean {
  switch (evenement) {
    case 'perte-de-focus':
    case 'arriere-plan':
    case 'delai':
    case 'suivant':
      return false;
    case 'toucher':
      return mode === 'toucher' ? !visible : visible;
    case 'appui':
    case 'touche-enfoncee':
      return mode === 'maintenir' ? true : visible;
    case 'relachement':
    case 'touche-relachee':
      return mode === 'maintenir' ? false : visible;
  }
}
