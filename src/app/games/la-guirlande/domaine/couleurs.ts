export const COULEURS = ['rouge', 'vert', 'or', 'bleu', 'violet', 'orange'] as const;

/** Une des six ampoules qu'on peut accrocher à la guirlande. */
export type Couleur = (typeof COULEURS)[number];

/** Forme géométrique portée par chaque ampoule : on la reconnaît sans voir sa couleur. */
export type Symbole = 'rond' | 'triangle' | 'etoile' | 'losange' | 'croix' | 'carre';

/** Teinte de l'ampoule, parmi celles des joueurs (`shared/ui/teintes.ts`). */
export type TeinteDAmpoule = 'griotte' | 'sapin' | 'or' | 'givre' | 'prune' | 'cuivre';

export interface Ampoule {
  readonly couleur: Couleur;
  /** Le nom lu par les lecteurs d'écran, et affiché sous le symbole. */
  readonly nom: string;
  /** Le nom de la couleur seule, accordé : « rouge », « verte »… */
  readonly libelle: string;
  readonly symbole: Symbole;
  readonly teinte: TeinteDAmpoule;
}

export const AMPOULES: readonly Ampoule[] = [
  {
    couleur: 'rouge',
    nom: 'Ampoule rouge',
    libelle: 'rouge',
    symbole: 'rond',
    teinte: 'griotte',
  },
  { couleur: 'vert', nom: 'Ampoule verte', libelle: 'verte', symbole: 'triangle', teinte: 'sapin' },
  { couleur: 'or', nom: 'Ampoule or', libelle: 'or', symbole: 'etoile', teinte: 'or' },
  { couleur: 'bleu', nom: 'Ampoule bleue', libelle: 'bleue', symbole: 'losange', teinte: 'givre' },
  {
    couleur: 'violet',
    nom: 'Ampoule violette',
    libelle: 'violette',
    symbole: 'croix',
    teinte: 'prune',
  },
  {
    couleur: 'orange',
    nom: 'Ampoule orange',
    libelle: 'orange',
    symbole: 'carre',
    teinte: 'cuivre',
  },
];

export function estCouleur(valeur: unknown): valeur is Couleur {
  return COULEURS.includes(valeur as Couleur);
}

export function ampouleDe(couleur: Couleur): Ampoule {
  return AMPOULES[COULEURS.indexOf(couleur)];
}
