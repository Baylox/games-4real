/** Le joueur qui ouvre la manche : le premier de la tablée, puis son voisin à la manche suivante… */
export function joueurQuiOuvre(manche: number, nombreJoueurs: number): number {
  return (manche - 1) % nombreJoueurs;
}

/**
 * Le prochain joueur encore en lice après `joueur`, dans l'ordre de la tablée. `joueur` lui-même
 * peut venir d'être éliminé. Suppose au moins un autre joueur en lice.
 */
export function joueurSuivantEnLice(joueur: number, enLice: readonly boolean[]): number {
  for (let ecart = 1; ecart <= enLice.length; ecart++) {
    const candidat = (joueur + ecart) % enLice.length;
    if (enLice[candidat]) {
      return candidat;
    }
  }
  return joueur;
}

export function nombreEnLice(enLice: readonly boolean[]): number {
  return enLice.filter(Boolean).length;
}
