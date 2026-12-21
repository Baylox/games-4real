/** Sert à dimensionner le mot sur la face de la carte : seul le plus long segment insécable compte. */
export function longueurDuPlusLongSegment(texte: string): number {
  const segments = texte.split(/\s+|(?<=-)/);
  return Math.max(1, ...segments.map((segment) => segment.length));
}
