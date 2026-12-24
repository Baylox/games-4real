import { memePrenom } from '../../core/joueurs/joueurs';

/**
 * Le pari de la table : pendant un duel d'échecs, ceux qui regardent parient en secret avant le
 * premier coup. Un pari se vérifie par ce que le téléphone sait (qui gagne, comment ça finit) ou
 * par une seule question posée à la table à la fin (qui a perdu sa dame en premier).
 */

/** 0 pour le joueur qui a les blancs, 1 pour celui qui a les noirs. */
export type Duelliste = 0 | 1;

/** Qui perd sa dame en premier : l'un des deux joueurs, ou personne. */
export const DAMES_A_PARIER = [0, 1, 'personne'] as const;
export type DameAParier = (typeof DAMES_A_PARIER)[number];

/** Ce que la table répond à la fin ; `inconnue` quand elle ne sait plus. */
export type PremiereDame = DameAParier | 'inconnue';

/** Les fins que le téléphone connaît : chaque jeu propose les siennes. */
export const FINS_A_PARIER = ['paire', 'mat', 'temps', 'nulle'] as const;
export type FinAParier = (typeof FINS_A_PARIER)[number];

export interface Pari {
  readonly vainqueur: Duelliste;
  readonly dame: DameAParier;
  /** `null` dans un jeu qui ne fait pas parier sur la fin. */
  readonly fin: FinAParier | null;
}

export const VERSION_PARIS = 1;

export interface ParisDeLaTable {
  readonly version: typeof VERSION_PARIS;
  /** Les blancs, puis les noirs. */
  readonly duellistes: readonly string[];
  readonly parieurs: readonly string[];
  /** Les fins proposées ; vide si le jeu ne fait pas parier dessus. */
  readonly fins: readonly FinAParier[];
  /** Les paris déjà pris, dans l'ordre de `parieurs` : au suivant tant qu'il en manque. */
  readonly paris: readonly Pari[];
  /** `null` tant que la table n'a pas répondu. */
  readonly premiereDame: PremiereDame | null;
}

export type Question = 'vainqueur' | 'dame' | 'fin';

export interface PariJuge {
  readonly question: Question;
  /** Le prénom parié, `personne` ou la fin. */
  readonly choix: string;
  /** `annule` : le pari ne compte pour personne. */
  readonly verdict: 'juste' | 'rate' | 'annule';
}

export interface BilanDuParieur {
  readonly prenom: string;
  readonly justes: number;
  readonly verdicts: readonly PariJuge[];
}

export interface BilanDesParis {
  /** Ceux qui ont vu le plus juste ; vide si personne n'a rien trouvé. */
  readonly meilleurs: readonly string[];
  /** Du plus grand nombre de paris justes au plus petit. */
  readonly parieurs: readonly BilanDuParieur[];
}

/** Les paris d'une partie qui commence ; `null` si personne ne regarde. */
export function ouvrirLesParis(
  presents: readonly string[],
  duellistes: readonly string[],
  fins: readonly FinAParier[],
): ParisDeLaTable | null {
  const parieurs = presents.filter(
    (present) => !duellistes.some((duelliste) => memePrenom(duelliste, present)),
  );
  return parieurs.length === 0
    ? null
    : {
        version: VERSION_PARIS,
        duellistes: [...duellistes],
        parieurs,
        fins: [...fins],
        paris: [],
        premiereDame: null,
      };
}

/** Celui qui doit parier ; `null` quand les paris sont pris. */
export function parieurSuivant({ parieurs, paris }: ParisDeLaTable): string | null {
  return parieurs[paris.length] ?? null;
}

export function placerUnPari(table: ParisDeLaTable, pari: Pari): ParisDeLaTable {
  return parieurSuivant(table) === null ? table : { ...table, paris: [...table.paris, pari] };
}

/** On joue sans attendre la suite : ceux qui n'ont pas parié ne sont plus dans le pari. */
export function clore(table: ParisDeLaTable): ParisDeLaTable {
  return { ...table, parieurs: table.parieurs.slice(0, table.paris.length) };
}

/** La réponse de la table ; `null` pour la corriger. */
export function repondreSurLaDame(
  table: ParisDeLaTable,
  premiereDame: PremiereDame | null,
): ParisDeLaTable {
  return { ...table, premiereDame };
}

/**
 * Ce que valent les paris. `gagnant` : `null` pour une nulle sans vainqueur. `null` tant que la
 * table n'a pas répondu, ou si personne n'a parié.
 */
export function bilanDesParis(
  table: ParisDeLaTable,
  gagnant: string | null,
  fin: string,
): BilanDesParis | null {
  const { duellistes, premiereDame, paris, parieurs } = table;
  if (premiereDame === null || paris.length === 0) {
    return null;
  }
  const juger = (question: Question, choix: string, juste: boolean): PariJuge => ({
    question,
    choix,
    verdict: juste ? 'juste' : 'rate',
  });
  const bilans = paris.map((pari, rang): BilanDuParieur => {
    const vainqueur = duellistes[pari.vainqueur];
    const dame = pari.dame === 'personne' ? pari.dame : duellistes[pari.dame];
    const verdicts: PariJuge[] = [
      juger('vainqueur', vainqueur, vainqueur === gagnant),
      premiereDame === 'inconnue'
        ? { question: 'dame', choix: dame, verdict: 'annule' }
        : juger('dame', dame, pari.dame === premiereDame),
      ...(pari.fin === null ? [] : [juger('fin', pari.fin, pari.fin === fin)]),
    ];
    const justes = verdicts.filter(({ verdict }) => verdict === 'juste').length;
    return { prenom: parieurs[rang], justes, verdicts };
  });
  const record = Math.max(...bilans.map(({ justes }) => justes));
  return {
    meilleurs:
      record === 0
        ? []
        : bilans.filter(({ justes }) => justes === record).map(({ prenom }) => prenom),
    parieurs: bilans.sort((a, b) => b.justes - a.justes),
  };
}

/** Contrôle complet des paris relus du stockage : abîmés, ils sont oubliés, la partie continue. */
export function estParisDeLaTable(valeur: unknown): valeur is ParisDeLaTable {
  if (!estObjet(valeur)) {
    return false;
  }
  const { version, duellistes, parieurs, fins, paris, premiereDame } = valeur;
  return (
    version === VERSION_PARIS &&
    sontPrenoms(duellistes) &&
    duellistes.length === 2 &&
    sontPrenoms(parieurs) &&
    Array.isArray(fins) &&
    fins.every((fin) => FINS_A_PARIER.includes(fin as FinAParier)) &&
    Array.isArray(paris) &&
    paris.length <= parieurs.length &&
    paris.every((pari) => estPari(pari, fins)) &&
    (premiereDame === null || premiereDame === 'inconnue' || estDameAParier(premiereDame))
  );
}

function estPari(valeur: unknown, fins: readonly unknown[]): boolean {
  if (!estObjet(valeur)) {
    return false;
  }
  const { vainqueur, dame, fin } = valeur;
  return (
    (vainqueur === 0 || vainqueur === 1) &&
    estDameAParier(dame) &&
    (fins.length === 0 ? fin === null : fins.includes(fin))
  );
}

const estDameAParier = (valeur: unknown): boolean => DAMES_A_PARIER.includes(valeur as DameAParier);

const sontPrenoms = (valeur: unknown): valeur is readonly string[] =>
  Array.isArray(valeur) && valeur.every((prenom) => typeof prenom === 'string');

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
