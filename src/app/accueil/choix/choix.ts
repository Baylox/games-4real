import type { Stockage } from '../../core/stockage/stockage';
import type { FamilleDeJeu } from '../../games/groupes';
import { effectif } from '../effectif';

/** Ce qu'un jeu demande en plus du téléphone. */
export type Materiel = 'cartes' | 'echiquier';

interface DescriptionMateriel {
  readonly id: Materiel;
  /** Sur la pastille à cocher. */
  readonly nom: string;
  /** Dans une phrase. */
  readonly avecArticle: string;
}

export const MATERIELS: readonly DescriptionMateriel[] = [
  { id: 'cartes', nom: 'Cartes', avecArticle: 'un jeu de cartes' },
  { id: 'echiquier', nom: 'Échiquier', avecArticle: 'un échiquier' },
];

/** Le matériel de chaque groupe de jeux, `null` quand le téléphone suffit. */
const MATERIEL_DU_GROUPE: Readonly<Record<FamilleDeJeu, Materiel | null>> = {
  menteurs: null,
  cartes: 'cartes',
  vite: null,
  echiquier: 'echiquier',
};

/** Ce qu'il faut savoir d'un jeu pour dire s'il convient à la tablée. */
export interface JeuAProposer {
  readonly famille: FamilleDeJeu;
  readonly joueursMin: number;
  readonly joueursMax: number;
  readonly enDuel?: boolean;
}

/** Un duel ne se propose qu'à deux : à plus, le reste de la table regarderait. */
const convientAuNombre = (jeu: JeuAProposer, presents: number): boolean =>
  jeu.enDuel ? presents === 2 : presents > 0 && effectif(jeu, presents).convient;

/** Les jeux qui vont au nombre de joueurs présents et au matériel que la table a sous la main. */
export function jeuxPossibles<J extends JeuAProposer>(
  jeux: readonly J[],
  presents: number,
  materiel: readonly Materiel[],
): readonly J[] {
  return jeux.filter((jeu) => {
    const requis = MATERIEL_DU_GROUPE[jeu.famille];
    return convientAuNombre(jeu, presents) && (requis === null || materiel.includes(requis));
  });
}

/**
 * Tire un jeu parmi ceux qui sont possibles. Le dernier jeu joué et les jeux déjà écartés
 * attendent que tous les autres soient passés ; ensuite, seul celui qu'on vient d'écarter
 * (le dernier de la liste) ne revient pas aussitôt, sauf s'il est le seul.
 */
export function tirerUnJeu<J extends { readonly id: string }>(
  possibles: readonly J[],
  dernierJoue: string | null,
  ecartes: readonly string[],
  alea: () => number,
): J | null {
  const nouveaux = possibles.filter((jeu) => !ecartes.includes(jeu.id));
  const autres = possibles.filter((jeu) => jeu.id !== ecartes.at(-1));
  const sansLeDernier = (jeux: readonly J[]): readonly J[] =>
    jeux.filter((jeu) => jeu.id !== dernierJoue);
  const choix =
    [sansLeDernier(nouveaux), nouveaux, sansLeDernier(autres), autres].find(
      (jeux) => jeux.length > 0,
    ) ?? possibles;
  return choix[Math.floor(alea() * choix.length)] ?? null;
}

/** Ce qui empêche de proposer un jeu, en une phrase. */
export function pourquoiAucunJeu(jeux: readonly JeuAProposer[], presents: number): string {
  if (presents === 0) {
    return 'Tout le monde est en pause.';
  }
  if (presents === 1) {
    return 'Aucun jeu ne se joue seul.';
  }
  const manquants = MATERIELS.filter(({ id }) =>
    jeux.some((jeu) => MATERIEL_DU_GROUPE[jeu.famille] === id && convientAuNombre(jeu, presents)),
  ).map(({ avecArticle }) => avecArticle);
  return manquants.length === 0
    ? `Aucun jeu ne se joue à ${presents}.`
    : `À ${presents} joueurs, il faut ${manquants.join(' ou ')}.`;
}

export const CLE_MATERIEL = 'accueil:materiel';

const estMateriel = (valeur: unknown): valeur is readonly Materiel[] =>
  Array.isArray(valeur) && valeur.every((element) => MATERIELS.some(({ id }) => id === element));

/** Le matériel coché la fois d'avant sur cet appareil ; rien du tout par défaut. */
export function lireMateriel(stockage: Stockage): readonly Materiel[] {
  return stockage.lire<readonly Materiel[]>(CLE_MATERIEL, [], estMateriel);
}

export function enregistrerMateriel(stockage: Stockage, materiel: readonly Materiel[]): void {
  stockage.ecrire(CLE_MATERIEL, materiel);
}
