export const MOMENTS_DE_SON = ['tic', 'tac', 'explosion', 'elimination', 'fanfare'] as const;

/**
 * Les moments où le téléphone se fait entendre : le tic-tac de la mèche et l'explosion de La
 * bombe, la révélation d'un éliminé et la fin de partie de L'intrus.
 */
export type MomentDeSon = (typeof MOMENTS_DE_SON)[number];

/** `bruit` : un souffle sans hauteur, dont `frequence` règle la couleur (plus bas, plus sourd). */
export type FormeDOnde = 'sinus' | 'carre' | 'triangle' | 'scie' | 'bruit';

export interface Note {
  readonly forme: FormeDOnde;
  /** Hauteur en hertz. */
  readonly frequence: number;
  /** Hauteur vers laquelle la note glisse jusqu'à sa fin ; elle reste fixe si absente. */
  readonly frequenceFinale?: number;
  /** Départ de la note, en millisecondes après le début du son. */
  readonly debutEnMs: number;
  readonly dureeEnMs: number;
  /** De 0 (silence) à 1 (le plus fort). */
  readonly volume: number;
}

/** Un son est fabriqué par le navigateur à partir de ses notes : aucun fichier audio. */
export type Son = readonly Note[];

/**
 * Temps entre deux battements du tic-tac. Il est fixe : le rythme ne doit jamais trahir le temps
 * qui reste avant l'explosion.
 */
export const PERIODE_DU_TIC_TAC_EN_MS = 1_000;

const VOLUME_DU_TIC_TAC = 0.2;
const VOLUME_DES_NOTES = 0.4;

function battement(frequence: number): Son {
  return [{ forme: 'triangle', frequence, debutEnMs: 0, dureeEnMs: 50, volume: VOLUME_DU_TIC_TAC }];
}

function note(frequence: number, debutEnMs: number, dureeEnMs: number): Note {
  return { forme: 'triangle', frequence, debutEnMs, dureeEnMs, volume: VOLUME_DES_NOTES };
}

const SONS: Readonly<Record<MomentDeSon, Son>> = {
  tic: battement(1_000),
  tac: battement(750),
  explosion: [
    {
      forme: 'bruit',
      frequence: 900,
      frequenceFinale: 80,
      debutEnMs: 0,
      dureeEnMs: 900,
      volume: 0.9,
    },
    {
      forme: 'sinus',
      frequence: 140,
      frequenceFinale: 35,
      debutEnMs: 0,
      dureeEnMs: 800,
      volume: 0.9,
    },
  ],
  // La, puis mi en dessous : deux notes qui tombent.
  elimination: [note(440, 0, 140), note(329.63, 150, 300)],
  // Do, mi, sol, do : un accord qui monte, la dernière note tenue.
  fanfare: [
    note(523.25, 0, 120),
    note(659.25, 130, 120),
    note(783.99, 260, 120),
    note(1046.5, 390, 450),
  ],
};

/**
 * Le son à jouer à ce moment, ou `null` si les sons sont coupés. Il ne dépend que du moment,
 * jamais du joueur, de son rôle ni du temps restant : un son ne doit trahir personne.
 */
export function sonDuMoment(moment: MomentDeSon, actifs: boolean): Son | null {
  return actifs ? SONS[moment] : null;
}

/** Le battement numéro `numero` de la mèche, compté depuis zéro : tic, tac, tic, tac… */
export function momentDuTicTac(numero: number): 'tic' | 'tac' {
  return numero % 2 === 0 ? 'tic' : 'tac';
}

/** Durée du son en millisecondes, du début à la fin de sa dernière note. */
export function dureeDuSon(son: Son): number {
  return Math.max(0, ...son.map((n) => n.debutEnMs + n.dureeEnMs));
}
