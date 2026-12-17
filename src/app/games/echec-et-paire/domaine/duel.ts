import { adversaire } from '../../la-pendule/domaine/horloge';
import { ErreurJeu } from './erreurs';
import type { Alea, Joueur, Piece } from './types';

/**
 * Les règles du duel des paires, ce que le téléphone garde et tranche : chacun a en secret une
 * paire, et le premier qui prend les deux pièces de la paire adverse gagne.
 */

export const PIECES: readonly Piece[] = ['tour', 'fou', 'cavalier'];

/**
 * Une accusation chacun, pas plus : après une accusation juste, la paire adverse est connue ;
 * après une fausse, sa propre paire est fragile, et il faut une paire intacte pour accuser.
 */
export const ACCUSATIONS_PAR_JOUEUR = 1;

/** Deux tours, deux fous, deux cavaliers par camp : un pion qui arrive au bout devient une dame. */
export const PRISES_PAR_TYPE_AU_PLUS = 2;

/** Les prises qu'un joueur a déclarées, par type de pièce. */
export type Prises = Readonly<Record<Piece, number>>;

export interface Duel {
  /** La paire secrète de chacun : les blancs, puis les noirs. */
  readonly paires: readonly Piece[];
  /** Les pièces que chacun a déclaré avoir prises à l'autre. */
  readonly prises: readonly Prises[];
  /** Les accusations qui restent à chacun. */
  readonly accusations: readonly number[];
  /** Une paire fragile tombe dès la première prise. */
  readonly fragiles: readonly boolean[];
  /** Vrai pour celui qui a deviné la paire adverse par une accusation juste. */
  readonly devinees: readonly boolean[];
}

/** Ce qu'annonce le téléphone après une prise déclarée. */
export type EffetPrise = 'rate' | 'touche' | 'paire-prise';

/** Ce qu'annonce le téléphone après une accusation. */
export type EffetAccusation = 'bien-vu' | 'fausse-accusation';

const AUCUNE_PRISE: Prises = { tour: 0, fou: 0, cavalier: 0 };

/** Tire la paire de chacun, indépendamment : deux joueurs peuvent avoir la même. */
export function tirerLesPaires(alea: Alea): Piece[] {
  return [0, 1].map(() => PIECES[Math.min(PIECES.length - 1, Math.floor(alea() * PIECES.length))]);
}

export function nouveauDuel(paires: readonly Piece[]): Duel {
  return {
    paires: [...paires],
    prises: [{ ...AUCUNE_PRISE }, { ...AUCUNE_PRISE }],
    accusations: [ACCUSATIONS_PAR_JOUEUR, ACCUSATIONS_PAR_JOUEUR],
    fragiles: [false, false],
    devinees: [false, false],
  };
}

/** Vrai quand la paire de `joueur` a déjà perdu une pièce : « Touché », elle est connue de tous. */
export function paireTouchee(duel: Duel, joueur: Joueur): boolean {
  return duel.prises[adversaire(joueur)][duel.paires[joueur]] > 0;
}

/** Vrai quand `joueur` connaît la paire de l'autre : après « Touché » ou une accusation juste. */
export function paireAdverseConnue(duel: Duel, joueur: Joueur): boolean {
  return duel.devinees[joueur] || paireTouchee(duel, adversaire(joueur));
}

export function peutPrendre(duel: Duel, joueur: Joueur, piece: Piece): boolean {
  return duel.prises[joueur][piece] < PRISES_PAR_TYPE_AU_PLUS;
}

/** Vrai quand la paire de `joueur` n'est ni fragile, ni touchée : il a quelque chose à perdre. */
export function paireIntacte(duel: Duel, joueur: Joueur): boolean {
  return !duel.fragiles[joueur] && !paireTouchee(duel, joueur);
}

export function peutAccuser(duel: Duel, joueur: Joueur): boolean {
  return (
    duel.accusations[joueur] > 0 && paireIntacte(duel, joueur) && !paireAdverseConnue(duel, joueur)
  );
}

/**
 * `joueur` déclare avoir pris une pièce à l'autre. Si elle est de sa paire : à la première,
 * « Touché » ; à la deuxième, ou dès la première si la paire est fragile, la paire est prise.
 */
export function prendre(
  duel: Duel,
  joueur: Joueur,
  piece: Piece,
): { readonly duel: Duel; readonly effet: EffetPrise } {
  if (!peutPrendre(duel, joueur, piece)) {
    throw new ErreurJeu('DEUX_PRISES_AU_PLUS');
  }
  const prises = { ...duel.prises[joueur], [piece]: duel.prises[joueur][piece] + 1 };
  const suivant: Duel = {
    ...duel,
    prises: duel.prises.map((valeur, id) => (id === joueur ? prises : valeur)),
  };
  const autre = adversaire(joueur);
  if (piece !== duel.paires[autre]) {
    return { duel: suivant, effet: 'rate' };
  }
  const necessaires = duel.fragiles[autre] ? 1 : 2;
  return { duel: suivant, effet: prises[piece] >= necessaires ? 'paire-prise' : 'touche' };
}

/**
 * `joueur` accuse : la paire de l'autre serait `piece`. Juste, la paire de l'autre devient
 * fragile ; fausse, c'est la sienne. Il faut une paire intacte pour accuser : une fausse
 * accusation coûte toujours quelque chose.
 */
export function accuser(
  duel: Duel,
  joueur: Joueur,
  piece: Piece,
): { readonly duel: Duel; readonly effet: EffetAccusation } {
  if (duel.accusations[joueur] <= 0) {
    throw new ErreurJeu('PLUS_D_ACCUSATION');
  }
  if (!paireIntacte(duel, joueur)) {
    throw new ErreurJeu('PAIRE_PAS_INTACTE');
  }
  if (paireAdverseConnue(duel, joueur)) {
    throw new ErreurJeu('PAIRE_DEJA_CONNUE');
  }
  const autre = adversaire(joueur);
  const juste = piece === duel.paires[autre];
  const fragilisee = juste ? autre : joueur;
  return {
    duel: {
      ...duel,
      accusations: duel.accusations.map((reste, id) => (id === joueur ? reste - 1 : reste)),
      fragiles: duel.fragiles.map((fragile, id) => fragile || id === fragilisee),
      devinees: duel.devinees.map((devinee, id) => devinee || (juste && id === joueur)),
    },
    effet: juste ? 'bien-vu' : 'fausse-accusation',
  };
}
