/** Ce qui change avec le nombre de joueurs. Tout le reste du jeu est commun à toutes les tables. */
export interface Format {
  readonly nombreDeFaussaires: 1 | 2;
  /** Le nombre de nuits au plus. */
  readonly nuits: 2 | 3;
  /** Combien d'honnêtes accusés font gagner les faussaires. */
  readonly erreursPourPerdre: 1 | 2;
  /** `fin` : une seule accusation, après la dernière nuit. */
  readonly accusation: 'chaque-jour' | 'fin';
  /** `doigt` : toute la table montre un joueur en même temps, sans faire tourner le téléphone. */
  readonly vote: 'doigt' | 'telephone';
}

const A_QUATRE: Format = {
  nombreDeFaussaires: 1,
  nuits: 2,
  erreursPourPerdre: 1,
  accusation: 'fin',
  vote: 'doigt',
};

/** Au plus trois nuits : la troisième, un faussaire démasqué et une erreur, le vote décide de tout. */
const A_SIX_ET_PLUS: Format = {
  nombreDeFaussaires: 2,
  nuits: 3,
  erreursPourPerdre: 2,
  accusation: 'chaque-jour',
  vote: 'telephone',
};

const A_CINQ: Format = { ...A_SIX_ET_PLUS, vote: 'doigt' };

/** Réglés par simulation, comme les faux de la première nuit : voir docs/architecture.md. */
export function formatDe(nombreJoueurs: number): Format {
  if (nombreJoueurs <= 4) {
    return A_QUATRE;
  }
  return nombreJoueurs === 5 ? A_CINQ : A_SIX_ET_PLUS;
}
