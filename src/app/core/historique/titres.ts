import { memePrenom } from '../joueurs/joueurs';
import type { Historique, JoueurDePartie, PartieJouee } from './historique';

export type IdTitre =
  | 'meilleur-menteur'
  | 'demasque-le-plus-vite'
  | 'bouc-emissaire'
  | 'increvable';

export interface Titre {
  readonly id: IdTitre;
  /** Tous les ex æquo, par ordre alphabétique. */
  readonly laureats: readonly string[];
  /** Ce que chaque lauréat a accumulé : victoires, éliminations ou parties, selon le titre. */
  readonly compte: number;
}

/** Les titres ne sont décernés qu'à partir de ce nombre de parties de L'intrus. */
export const PARTIES_POUR_LES_TITRES = 3;

// Vocabulaire de L'intrus tel qu'il est écrit dans l'historique : `core` n'importe pas le jeu.
const JEU = 'intrus';
const ROLE_INTRUS = 'intrus';
const ROLE_CIVIL = 'civil';
const CAMP_INTRUS = 'intrus';

type Merite = (joueur: JoueurDePartie, partie: PartieJouee) => boolean;

const MERITES: readonly (readonly [IdTitre, Merite])[] = [
  [
    'meilleur-menteur',
    (joueur, partie) => joueur.role === ROLE_INTRUS && partie.vainqueur === CAMP_INTRUS,
  ],
  [
    'demasque-le-plus-vite',
    (joueur) => joueur.role === ROLE_INTRUS && joueur.tourElimination === 1,
  ],
  ['bouc-emissaire', (joueur) => joueur.role === ROLE_CIVIL && joueur.tourElimination !== null],
  ['increvable', (joueur) => joueur.tourElimination === null],
];

/** Les titres à afficher, dans l'ordre : un titre sans lauréat n'y figure pas. */
export function titresDeLaSoiree(historique: Historique): Titre[] {
  const parties = historique.filter((partie) => partie.jeu === JEU);
  if (parties.length < PARTIES_POUR_LES_TITRES) {
    return [];
  }
  return MERITES.flatMap(([id, merite]) => {
    const comptes = compter(parties, merite);
    const compte = Math.max(0, ...comptes.map((ligne) => ligne.compte));
    if (compte === 0) {
      return [];
    }
    const laureats = comptes
      .filter((ligne) => ligne.compte === compte)
      .map((ligne) => ligne.prenom)
      .sort((a, b) => a.localeCompare(b, 'fr'));
    return [{ id, laureats, compte }];
  });
}

interface Compte {
  readonly prenom: string;
  compte: number;
}

function compter(parties: readonly PartieJouee[], merite: Merite): Compte[] {
  const comptes: Compte[] = [];
  for (const partie of parties) {
    for (const joueur of partie.joueurs) {
      if (!merite(joueur, partie)) {
        continue;
      }
      const existant = comptes.find((ligne) => memePrenom(ligne.prenom, joueur.prenom));
      if (existant === undefined) {
        comptes.push({ prenom: joueur.prenom, compte: 1 });
      } else {
        existant.compte += 1;
      }
    }
  }
  return comptes;
}
