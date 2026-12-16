export const COULEURS = ['rouge', 'vert', 'or', 'bleu', 'violet', 'orange'] as const;

/** Une des six papillotes qu'on peut accrocher à la guirlande. */
export type Couleur = (typeof COULEURS)[number];

/** Dessin porté par chaque papillote : on la reconnaît sans voir sa couleur. */
export type Symbole = 'coeur' | 'sapin' | 'etoile' | 'flocon' | 'lune' | 'cloche';

/** Teinte de papier, parmi celles des papillotes des joueurs (`shared/ui/teintes.ts`). */
export type TeinteDePapillote = 'griotte' | 'sapin' | 'or' | 'givre' | 'prune' | 'cuivre';

export interface Papillote {
  readonly couleur: Couleur;
  /** Le nom lu par les lecteurs d'écran, et affiché sous le symbole. */
  readonly nom: string;
  /** Le nom de la couleur seule, accordé : « rouge », « verte »… */
  readonly libelle: string;
  readonly symbole: Symbole;
  readonly teinte: TeinteDePapillote;
}

export const PAPILLOTES: readonly Papillote[] = [
  {
    couleur: 'rouge',
    nom: 'Papillote rouge',
    libelle: 'rouge',
    symbole: 'coeur',
    teinte: 'griotte',
  },
  { couleur: 'vert', nom: 'Papillote verte', libelle: 'verte', symbole: 'sapin', teinte: 'sapin' },
  { couleur: 'or', nom: 'Papillote or', libelle: 'or', symbole: 'etoile', teinte: 'or' },
  { couleur: 'bleu', nom: 'Papillote bleue', libelle: 'bleue', symbole: 'flocon', teinte: 'givre' },
  {
    couleur: 'violet',
    nom: 'Papillote violette',
    libelle: 'violette',
    symbole: 'lune',
    teinte: 'prune',
  },
  {
    couleur: 'orange',
    nom: 'Papillote orange',
    libelle: 'orange',
    symbole: 'cloche',
    teinte: 'cuivre',
  },
];

export function estCouleur(valeur: unknown): valeur is Couleur {
  return COULEURS.includes(valeur as Couleur);
}

export function papilloteDe(couleur: Couleur): Papillote {
  return PAPILLOTES[COULEURS.indexOf(couleur)];
}
