export const MOMENTS_DE_SON = [
  'tic',
  'tac',
  'explosion',
  'elimination',
  'fin',
  'note-1',
  'note-2',
  'note-3',
  'note-4',
  'note-5',
  'note-6',
  'erreur',
  'stop',
  'bip',
] as const;

/**
 * Les moments où le téléphone se fait entendre : le tic-tac de la mèche et l'explosion de La
 * bombe, la révélation d'un éliminé et la fin de partie de L'intrus, les six notes des ampoules
 * de La guirlande et son ampoule fausse, le « Stop » du Chrono à l’aveugle, le bip des 10 dernières
 * secondes de La pendule d’échecs.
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
const VOLUME_DES_NOTES_DOUCES = 0.3;

function battement(frequence: number): Son {
  return [{ forme: 'triangle', frequence, debutEnMs: 0, dureeEnMs: 50, volume: VOLUME_DU_TIC_TAC }];
}

function note(frequence: number, debutEnMs: number, dureeEnMs: number): Note {
  return { forme: 'triangle', frequence, debutEnMs, dureeEnMs, volume: VOLUME_DES_NOTES };
}

function noteDouce(frequence: number, debutEnMs: number, dureeEnMs: number): Note {
  return { forme: 'sinus', frequence, debutEnMs, dureeEnMs, volume: VOLUME_DES_NOTES_DOUCES };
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
  // La, puis mi en dessous : deux notes douces, l'une après l'autre.
  elimination: [noteDouce(440, 0, 160), noteDouce(329.63, 150, 320)],
  // Sol, puis do au-dessus : la partie est finie, sans tambour ni trompette.
  fin: [noteDouce(392, 0, 180), noteDouce(523.25, 160, 440)],
  // Gamme pentatonique (do, ré, mi, sol, la, do) : toute guirlande sonne juste.
  'note-1': [note(523.25, 0, 260)],
  'note-2': [note(587.33, 0, 260)],
  'note-3': [note(659.25, 0, 260)],
  'note-4': [note(783.99, 0, 260)],
  'note-5': [note(880, 0, 260)],
  'note-6': [note(1046.5, 0, 260)],
  // Une note grave et sourde qui descend : rien à voir avec une note d’ampoule.
  erreur: [
    {
      forme: 'triangle',
      frequence: 196,
      frequenceFinale: 147,
      debutEnMs: 0,
      dureeEnMs: 350,
      volume: 0.45,
    },
  ],
  // Un claquement sec et aigu : le chrono est arrêté.
  stop: [{ forme: 'carre', frequence: 1_318.5, debutEnMs: 0, dureeEnMs: 70, volume: 0.25 }],
  // Un bip net de pendule, une fois par seconde quand le temps presse.
  bip: [{ forme: 'sinus', frequence: 1_760, debutEnMs: 0, dureeEnMs: 90, volume: 0.3 }],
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
