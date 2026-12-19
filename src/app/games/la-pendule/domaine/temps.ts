/** Sous ce temps restant, en millisecondes, le temps passe en rouge et le téléphone bipe. */
export const SEUIL_ALERTE_EN_MS = 10_000;

export function enAlerte(restantEnMs: number): boolean {
  return restantEnMs < SEUIL_ALERTE_EN_MS;
}

/**
 * Le temps restant tel que la pendule l'affiche : « 4:59 », arrondi à la seconde du dessus pour
 * que « 0:00 » ne s'affiche jamais avant la chute ; sous 10 secondes, « 9,9 », au dixième du
 * dessous, mais jamais moins de « 0,1 » tant qu'il reste du temps : « 0,0 », c'est la chute.
 */
export function formaterPendule(restantEnMs: number): string {
  const restant = Math.max(0, restantEnMs);
  if (enAlerte(restant)) {
    const dixiemes = restant > 0 ? Math.max(1, Math.floor(restant / 100)) : 0;
    return `${Math.floor(dixiemes / 10)},${dixiemes % 10}`;
  }
  const secondes = Math.ceil(restant / 1_000);
  return `${Math.floor(secondes / 60)}:${String(secondes % 60).padStart(2, '0')}`;
}

/**
 * La seconde en cours dans les 10 dernières, de 10 à 1 : le téléphone bipe chaque fois qu'elle
 * change. `null` au-dessus de 10 secondes, et une fois le temps tombé.
 */
export function secondeDuBip(restantEnMs: number): number | null {
  if (!enAlerte(restantEnMs) || restantEnMs <= 0) {
    return null;
  }
  return Math.ceil(restantEnMs / 1_000);
}
