interface BornesDuJeu {
  readonly joueursMin: number;
  readonly joueursMax: number;
  readonly enDuel?: boolean;
}

export interface Effectif {
  readonly texte: string;
  /** Faux quand la tablée est trop petite ou trop grande pour ce jeu. */
  readonly convient: boolean;
}

/** À combien se joue ce jeu, et ce qui cloche avec les joueurs présents. */
export function effectif(jeu: BornesDuJeu, presents: number): Effectif {
  const bornes = jeu.enDuel
    ? 'À deux, l’un contre l’autre'
    : `De ${jeu.joueursMin} à ${jeu.joueursMax} joueurs`;
  if (presents > 0 && presents < jeu.joueursMin) {
    return {
      texte: `${bornes}\u00a0: il en manque ${jeu.joueursMin - presents}`,
      convient: false,
    };
  }
  if (presents > jeu.joueursMax) {
    return { texte: `${bornes}\u00a0: vous êtes ${presents}`, convient: false };
  }
  return { texte: bornes, convient: true };
}
