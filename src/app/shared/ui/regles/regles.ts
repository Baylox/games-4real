/** Un point de règle ; avec `nom`, il décrit un rôle ou une option, nommé en tête. */
export type LigneDeRegle = string | { readonly nom: string; readonly texte: string };

export interface SectionDeRegles {
  readonly titre: string;
  readonly lignes: readonly LigneDeRegle[];
  /** Repère de la section dans la page : `data-testid="regles-<repere>"`. */
  readonly repere?: string;
}

/**
 * Les règles d'un jeu, écrites pour se lire facilement : le but en une phrase, peu d'étapes, une
 * idée par phrase. Les cas rares vont dans `details`, repliés sous les étapes.
 */
export interface ReglesDuJeu {
  readonly but: string;
  readonly etapes: readonly string[];
  readonly details: readonly SectionDeRegles[];
}

/** Une partie racontée pas à pas, sous les règles. */
export interface ExempleDePartie {
  readonly intro: string;
  readonly etapes: readonly string[];
}

/** L'espace insécable avant « : », « ; », « ? », « ! » et à l'intérieur des guillemets. */
export function avecInsecables(texte: string): string {
  return texte.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
}

/** Les règles écrites avec des espaces simples, rendues avec la typographie française. */
export function ecrireRegles({ but, etapes, details }: ReglesDuJeu): ReglesDuJeu {
  return {
    but: avecInsecables(but),
    etapes: etapes.map(avecInsecables),
    details: details.map((section) => ({
      ...section,
      titre: avecInsecables(section.titre),
      lignes: section.lignes.map((ligne) =>
        typeof ligne === 'string'
          ? avecInsecables(ligne)
          : { nom: avecInsecables(ligne.nom), texte: avecInsecables(ligne.texte) },
      ),
    })),
  };
}

/** Tout ce que disent les règles, dans l'ordre de lecture. */
export function textesDesRegles({ but, etapes, details }: ReglesDuJeu): string[] {
  return [
    but,
    ...etapes,
    ...details.flatMap(({ titre, lignes }) => [
      titre,
      ...lignes.map((ligne) =>
        typeof ligne === 'string' ? ligne : `${ligne.nom}\u00a0: ${ligne.texte}`,
      ),
    ]),
  ];
}
