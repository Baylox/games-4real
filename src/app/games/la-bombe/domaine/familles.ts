export interface FamilleDeThemes {
  readonly id: string;
  readonly nom: string;
  readonly themes: readonly string[];
}

/**
 * Les thèmes à tirer : ceux des familles cochées, dans l'ordre des familles. Sans familles dans la
 * configuration (session enregistrée avant leur arrivée), ceux de `parDefaut` comptent. Si aucune
 * des familles retenues n'a plus de thème, ceux de `parDefaut` reviennent aussi, plutôt qu'une
 * partie bloquée. `parDefaut` vaut toutes les familles reçues, sauf mention contraire.
 */
export function themesDesFamilles(
  familles: readonly FamilleDeThemes[],
  cochees: readonly string[] | undefined,
  parDefaut: readonly FamilleDeThemes[] = familles,
): string[] {
  const tous = parDefaut.flatMap((famille) => famille.themes);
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
