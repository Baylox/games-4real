import type { Note, Son } from '../../../core/son/sons';

/**
 * Le dé roule quelques centaines de millisecondes avant de montrer la pièce. Pas plus que le délai
 * d'un double toucher : « Coup joué » ou « Relancer » touché pendant qu'il roule est ignoré.
 */
export const DUREE_DU_ROULEMENT_EN_MS = 450;

const REQUETE_MOUVEMENT_REDUIT = '(prefers-reduced-motion: reduce)';

/**
 * Vrai si le joueur a demandé au navigateur moins d'animations, `null` si le navigateur ne le dit
 * pas.
 */
export function mouvementReduit(
  fenetre: { readonly matchMedia?: (requete: string) => MediaQueryList } | null,
): boolean | null {
  if (fenetre === null || typeof fenetre.matchMedia !== 'function') {
    return null;
  }
  return fenetre.matchMedia(REQUETE_MOUVEMENT_REDUIT).matches;
}

/** Le dé ne roule que si l'on sait que le joueur ne demande pas moins d'animations. */
export function dureeDuRoulement(reduit: boolean | null): number {
  return reduit === false ? DUREE_DU_ROULEMENT_EN_MS : 0;
}

/** Un petit choc sec, le dé qui heurte la table. */
function choc(debutEnMs: number, frequence: number, volume: number): Note {
  return { forme: 'bruit', frequence, debutEnMs, dureeEnMs: 40, volume };
}

/** Des chocs de plus en plus espacés, comme un dé qui ralentit, puis il se pose. */
const SON_DU_LANCER: Son = [
  choc(0, 3_000, 0.35),
  choc(70, 2_600, 0.35),
  choc(150, 2_800, 0.3),
  choc(250, 2_400, 0.3),
  { forme: 'triangle', frequence: 220, debutEnMs: 370, dureeEnMs: 70, volume: 0.35 },
];

/** Des petits coups comme les chocs du dé, puis un plus long quand il se pose. */
const MOTIF_DU_LANCER: readonly number[] = [15, 55, 15, 65, 15, 85, 40];

/**
 * Le son du dé qui roule, joué à chaque lancer et à chaque relance, ou `null` si les sons sont
 * coupés. Il ne dépend pas de la pièce tirée.
 */
export function sonDuLancer(actifs: boolean): Son | null {
  return actifs ? SON_DU_LANCER : null;
}

/** La vibration du lancer, ou `null` si les vibrations sont coupées. */
export function motifDuLancer(actives: boolean): readonly number[] | null {
  return actives ? MOTIF_DU_LANCER : null;
}
