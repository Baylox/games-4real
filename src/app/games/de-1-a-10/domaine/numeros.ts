import { ErreurJeu } from './erreurs';
import type { Alea } from './types';

export const NUMERO_MINIMUM = 1;
export const NUMERO_MAXIMUM = 10;

/** Le numéro secret de chaque joueur, dans l'ordre de la tablée : tous différents. */
export function distribuerNumeros(nombreJoueurs: number, alea: Alea): number[] {
  const numeros = Array.from(
    { length: NUMERO_MAXIMUM - NUMERO_MINIMUM + 1 },
    (_, index) => NUMERO_MINIMUM + index,
  );
  if (nombreJoueurs > numeros.length) {
    throw new ErreurJeu('TROP_DE_JOUEURS');
  }
  // Mélange de Fisher-Yates, dont on ne garde que le début.
  for (let index = numeros.length - 1; index > 0; index--) {
    const autre = Math.floor(alea() * (index + 1));
    [numeros[index], numeros[autre]] = [numeros[autre], numeros[index]];
  }
  return numeros.slice(0, nombreJoueurs);
}
