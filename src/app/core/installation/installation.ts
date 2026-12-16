import type { Stockage } from '../stockage/stockage';

/** Heure (en millisecondes) du dernier « Plus tard » touché sur la carte d'installation. */
export const CLE_PLUS_TARD = 'installation:plus-tard';

/** Après « Plus tard », la carte se tait pendant 30 jours. */
export const DUREE_PLUS_TARD_EN_MS = 30 * 24 * 60 * 60 * 1000;

/** Requête média vraie quand l'appli est ouverte depuis l'écran d'accueil. */
export const REQUETE_AFFICHAGE_AUTONOME = '(display-mode: standalone)';

/**
 * `invite` : le navigateur sait installer l'appli lui-même (Android, Chrome, Edge…).
 * `partager` : Safari sur iPhone ou iPad, où l'on passe par le bouton Partager.
 */
export type CarteInstallation = 'invite' | 'partager' | null;

export interface ContexteInstallation {
  readonly dejaInstallee: boolean;
  readonly inviteDisponible: boolean;
  readonly safariDIPhoneOuDIPad: boolean;
  readonly plusTardLe: number | null;
  readonly maintenant: number;
}

function reporteeAPlusTard(plusTardLe: number | null, maintenant: number): boolean {
  if (plusTardLe === null) {
    return false;
  }
  const ecoule = maintenant - plusTardLe;
  // Un « Plus tard » daté dans le futur (horloge changée) ne fait pas taire la carte à jamais.
  return ecoule >= 0 && ecoule < DUREE_PLUS_TARD_EN_MS;
}

export function carteAMontrer(contexte: ContexteInstallation): CarteInstallation {
  if (contexte.dejaInstallee || reporteeAPlusTard(contexte.plusTardLe, contexte.maintenant)) {
    return null;
  }
  if (contexte.inviteDisponible) {
    return 'invite';
  }
  return contexte.safariDIPhoneOuDIPad ? 'partager' : null;
}

const estHeure = (valeur: unknown): valeur is number =>
  typeof valeur === 'number' && Number.isSafeInteger(valeur) && valeur >= 0;

export function lirePlusTard(stockage: Stockage): number | null {
  return stockage.lire<number | null>(CLE_PLUS_TARD, null, estHeure);
}

export function enregistrerPlusTard(stockage: Stockage, maintenant: number): void {
  stockage.ecrire(CLE_PLUS_TARD, maintenant);
}

// Chrome, Firefox, Edge, Opera et l'appli Google sur iPhone ont leur propre menu.
const AUTRES_NAVIGATEURS_IOS = /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|YaBrowser/;

/**
 * Safari sur iPhone ou iPad, le seul à qui l'on peut dire « Touche le bouton Partager ».
 * Depuis iPadOS 13, Safari sur iPad se présente comme un Mac : seul l'écran tactile le trahit.
 */
export function estSafariDIPhoneOuDIPad(userAgent: string, pointsDeContact: number): boolean {
  const appareilApple =
    /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && pointsDeContact > 1);
  return (
    appareilApple &&
    /Safari\//.test(userAgent) &&
    /AppleWebKit\//.test(userAgent) &&
    !AUTRES_NAVIGATEURS_IOS.test(userAgent)
  );
}
