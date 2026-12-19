import type { Alea, Horloge, Meche } from './types';

export const MECHES_POSSIBLES = ['normale', 'courte'] as const satisfies readonly Meche[];
export const MECHE_PAR_DEFAUT: Meche = 'normale';

/** Chaque mèche brûle un temps secret, entre ces deux durées, en millisecondes. */
export const DUREES_DE_MECHE: Readonly<
  Record<Meche, { readonly minimum: number; readonly maximum: number }>
> = {
  normale: { minimum: 20_000, maximum: 60_000 },
  courte: { minimum: 10_000, maximum: 30_000 },
};

export function estMeche(valeur: unknown): valeur is Meche {
  return MECHES_POSSIBLES.includes(valeur as Meche);
}

/** Durée entière en millisecondes, bornes de la mèche comprises. */
export function tirerDureeDeMeche(alea: Alea, meche: Meche = MECHE_PAR_DEFAUT): number {
  const { minimum, maximum } = DUREES_DE_MECHE[meche];
  return minimum + Math.floor(alea() * (maximum - minimum + 1));
}

/** Heure de l'explosion d'une mèche allumée maintenant, en millisecondes comme l'horloge. */
export function heureDExplosion(
  alea: Alea,
  horloge: Horloge,
  meche: Meche = MECHE_PAR_DEFAUT,
): number {
  return horloge() + tirerDureeDeMeche(alea, meche);
}

/** Seule question qu'on pose à l'heure de l'explosion : jamais « dans combien de temps ? ». */
export function aExplose(heureExplosion: number, horloge: Horloge): boolean {
  return horloge() >= heureExplosion;
}
