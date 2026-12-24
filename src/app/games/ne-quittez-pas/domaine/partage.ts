/** Ce que devient la nuit selon le nombre de joueurs : réglé par simulation, à 5 d'abord. */
export interface Partage {
  /** Les personnes dont un tuyau peut parler : les joueurs, et le dormeur à 4. */
  readonly sieges: number;
  readonly voleurs: number;
  readonly appels: number;
  /** À 4, un cinquième client dort : il a un camp, mais ne décroche pas et ne vote pas. */
  readonly dormeur: boolean;
  /** À 7 et 8, un tuyau vrai pour toute la table après le deuxième appel. */
  readonly repondeur: boolean;
}

/** À 5 et à 6, tout le monde décroche sauf un : à deux, les voleurs volent au moins une fois. */
const appelsDeLaNuit = (nombre: number): number => (nombre === 5 || nombre === 6 ? nombre - 1 : 3);

export function partageDeLaNuit(nombre: number): Partage {
  return {
    sieges: Math.max(nombre, 5),
    voleurs: nombre >= 7 ? 3 : 2,
    appels: appelsDeLaNuit(nombre),
    dormeur: nombre < 5,
    repondeur: nombre >= 7,
  };
}
