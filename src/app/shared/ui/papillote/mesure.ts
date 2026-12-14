/** Sert à dimensionner le mot sur le petit papier : seul le plus long segment insécable compte. */
export function longueurDuPlusLongSegment(texte: string): number {
  const segments = texte.split(/\s+|(?<=-)/);
  return Math.max(1, ...segments.map((segment) => segment.length));
}
