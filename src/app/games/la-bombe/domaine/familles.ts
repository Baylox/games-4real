export interface FamilleDeThemes {
  readonly id: string;
  readonly nom: string;
  readonly themes: readonly string[];
}

/**
 * Les thèmes à tirer : ceux des familles cochées, dans l'ordre des familles. Sans familles dans la
 * configuration (session enregistrée avant leur arrivée), toutes comptent. Si aucune des familles
 * retenues n'existe plus, tous les thèmes reviennent plutôt qu'une partie bloquée.
 */
export function themesDesFamilles(
  familles: readonly FamilleDeThemes[],
  cochees: readonly string[] | undefined,
): string[] {
  const tous = familles.flatMap((famille) => famille.themes);
  if (cochees === undefined) {
    return tous;
  }
  if (cochees.length === 0) {
    return [];
  }
  const retenus = familles
    .filter((famille) => cochees.includes(famille.id))
    .flatMap((famille) => famille.themes);
  return retenus.length > 0 ? retenus : tous;
}

/** On mémorise les familles décochées : une famille ajoutée plus tard arrive cochée. */
export function famillesCochees(toutes: readonly string[], ecartees: readonly string[]): string[] {
  return toutes.filter((id) => !ecartees.includes(id));
}

export function famillesEcartees(toutes: readonly string[], cochees: readonly string[]): string[] {
  return toutes.filter((id) => !cochees.includes(id));
}
