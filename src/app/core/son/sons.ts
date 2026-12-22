export const MOMENTS_DE_SON = [
  'tic',
  'tac',
  'explosion',
  'elimination',
  'fin',
  'erreur',
  'bip',
  'sonnerie',
] as const;

/**
 * Les moments où le téléphone se fait entendre : le tic-tac de la mèche et l'explosion de La
 * bombe, la révélation d'un éliminé et la fin de partie de L'intrus, la fausse accusation d'Échec
 * et paire, le bip des 10 dernières secondes de La pendule d’échecs, la sonnerie de chaque appel de
 * Ne quittez pas.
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
const VOLUME_DES_NOTES_DOUCES = 0.3;

function battement(frequence: number): Son {
  return [{ forme: 'triangle', frequence, debutEnMs: 0, dureeEnMs: 50, volume: VOLUME_DU_TIC_TAC }];
}

function noteDouce(frequence: number, debutEnMs: number, dureeEnMs: number): Note {
  return { forme: 'sinus', frequence, debutEnMs, dureeEnMs, volume: VOLUME_DES_NOTES_DOUCES };
}

/** Un coup de sonnerie : deux notes qui alternent, comme le petit marteau d'un vieux téléphone. */
function coupDeSonnerie(debutEnMs: number): Note[] {
  return Array.from({ length: 8 }, (_, rang) => ({
    forme: 'triangle',
    frequence: rang % 2 === 0 ? 880 : 1_047,
    debutEnMs: debutEnMs + rang * 70,
    dureeEnMs: 70,
    volume: 0.25,
  }));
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
  // Une note grave et sourde qui descend : l’accusation est fausse.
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
  // Un bip net de pendule, une fois par seconde quand le temps presse.
  bip: [{ forme: 'sinus', frequence: 1_760, debutEnMs: 0, dureeEnMs: 90, volume: 0.3 }],
  // Le téléphone sonne deux coups, puis attend qu'on décroche.
  sonnerie: [...coupDeSonnerie(0), ...coupDeSonnerie(900)],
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
