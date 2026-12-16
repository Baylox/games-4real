import type { Stockage } from '../stockage/stockage';

export const MOMENTS_DE_VIBRATION = [
  'mot',
  'revelation',
  'explosion',
  'erreur',
  'stop',
  'chute',
] as const;

/**
 * Les moments forts où le téléphone vibre : le mot qui apparaît, un rôle révélé, la bombe qui
 * explose, une papillote fausse dans La guirlande, le « Stop » du Chrono à l’aveugle, la chute
 * du temps dans La pendule d’échecs.
 */
export type MomentDeVibration = (typeof MOMENTS_DE_VIBRATION)[number];

/** Durées en millisecondes, vibrations et pauses alternées, comme l'attend `navigator.vibrate`. */
export type MotifDeVibration = readonly number[];

export const CLE_VIBRATIONS = 'preferences:vibrations';

const MOTIFS: Readonly<Record<MomentDeVibration, MotifDeVibration>> = {
  mot: [30],
  revelation: [80, 60, 160],
  explosion: [300, 120, 300, 120, 600],
  erreur: [120, 80, 120],
  stop: [60],
  chute: [100, 60, 100, 60, 160],
};

const estBooleen = (valeur: unknown): valeur is boolean => typeof valeur === 'boolean';

export function lireVibrations(stockage: Stockage): boolean {
  return stockage.lire<boolean>(CLE_VIBRATIONS, true, estBooleen);
}

export function enregistrerVibrations(stockage: Stockage, actives: boolean): void {
  stockage.ecrire(CLE_VIBRATIONS, actives);
}

/**
 * Le motif à jouer à ce moment, ou `null` si les vibrations sont coupées. Il ne dépend que du
 * moment, jamais du joueur ni de son rôle : une vibration ne doit trahir personne.
 */
export function motifDeVibration(
  moment: MomentDeVibration,
  actives: boolean,
): MotifDeVibration | null {
  return actives ? MOTIFS[moment] : null;
}
