/** Ce que marque chaque joueur épargné par une explosion. */
export const POINTS_PAR_EXPLOSION_EVITEE = 1;

/** Points de la manche, joueur par joueur : tous marquent, sauf celui qui tenait le téléphone. */
export function pointsDeLaManche(nombreJoueurs: number, perdant: number): number[] {
  return Array.from({ length: nombreJoueurs }, (_, joueur) =>
    joueur === perdant ? 0 : POINTS_PAR_EXPLOSION_EVITEE,
  );
}

/** Nombre de manches perdues par chaque joueur. `explosions` : le perdant de chaque manche. */
export function explosionsParJoueur(
  nombreJoueurs: number,
  explosions: readonly number[],
): number[] {
  return Array.from(
    { length: nombreJoueurs },
    (_, joueur) => explosions.filter((perdant) => perdant === joueur).length,
  );
}

/** Points de toute la partie, joueur par joueur. */
export function pointsDeLaPartie(nombreJoueurs: number, explosions: readonly number[]): number[] {
  return explosionsParJoueur(nombreJoueurs, explosions).map(
    (perdues) => (explosions.length - perdues) * POINTS_PAR_EXPLOSION_EVITEE,
  );
}
