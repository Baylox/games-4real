/** Ce que l'on attend du navigateur pour partager : tout est facultatif, selon l'appareil. */
export interface NavigateurDePartage {
  share?(donnees: { text: string }): Promise<void>;
  readonly clipboard?: { writeText(texte: string): Promise<void> };
}

/**
 * - `partage` : la feuille de partage de l'appareil a pris le texte ;
 * - `copie` : le texte est dans le presse-papiers ;
 * - `annule` : le joueur a refermé la feuille de partage ;
 * - `indisponible` : l'appareil ne sait ni partager ni copier.
 */
export type IssueDuPartage = 'partage' | 'copie' | 'annule' | 'indisponible';

const estUneAnnulation = (erreur: unknown): boolean =>
  typeof erreur === 'object' && erreur !== null && (erreur as Error).name === 'AbortError';

async function copier(
  navigateur: NavigateurDePartage,
  texte: string,
): Promise<'copie' | 'indisponible'> {
  try {
    if (typeof navigateur.clipboard?.writeText !== 'function') {
      return 'indisponible';
    }
    await navigateur.clipboard.writeText(texte);
    return 'copie';
  } catch {
    return 'indisponible';
  }
}

/** Partage un texte seul, sans lien : feuille de partage si l'appareil en a une, presse-papiers sinon. */
export async function partagerTexte(
  navigateur: NavigateurDePartage | undefined,
  texte: string,
): Promise<IssueDuPartage> {
  if (navigateur === undefined) {
    return 'indisponible';
  }
  if (typeof navigateur.share === 'function') {
    try {
      await navigateur.share({ text: texte });
      return 'partage';
    } catch (erreur) {
      if (estUneAnnulation(erreur)) {
        return 'annule';
      }
    }
  }
  return copier(navigateur, texte);
}
