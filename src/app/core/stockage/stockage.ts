export type GardeDeType<T> = (valeur: unknown) => valeur is T;

export interface Stockage {
  lire<T>(cle: string, valeurParDefaut: T, estValide: GardeDeType<T>): T;
  /** Renvoie `false` si le navigateur a refusé l'écriture (quota, navigation privée). */
  ecrire(cle: string, valeur: unknown): boolean;
  supprimer(cle: string): void;
}

/** Sous-ensemble de l'API Web Storage réellement utilisé. */
export interface ZoneStockage {
  getItem(cle: string): string | null;
  setItem(cle: string, valeur: string): void;
  removeItem(cle: string): void;
}

const PREFIXE = 'games-4real';
const VERSION = 1;

export function cleStockee(cle: string): string {
  return `${PREFIXE}:v${VERSION}:${cle}`;
}

export function creerStockage(zone: ZoneStockage): Stockage {
  return {
    lire<T>(cle: string, valeurParDefaut: T, estValide: GardeDeType<T>): T {
      try {
        const brut = zone.getItem(cleStockee(cle));
        if (brut === null) {
          return valeurParDefaut;
        }
        const valeur: unknown = JSON.parse(brut);
        return estValide(valeur) ? valeur : valeurParDefaut;
      } catch {
        return valeurParDefaut;
      }
    },
    ecrire(cle: string, valeur: unknown): boolean {
      try {
        zone.setItem(cleStockee(cle), JSON.stringify(valeur));
        return true;
      } catch {
        return false;
      }
    },
    supprimer(cle: string): void {
      try {
        zone.removeItem(cleStockee(cle));
      } catch {
        // Sans gravité : au pire, l'ancienne valeur reste en place.
      }
    },
  };
}

export function creerStockageEnMemoire(): Stockage {
  const contenu = new Map<string, string>();
  return creerStockage({
    getItem: (cle) => contenu.get(cle) ?? null,
    setItem: (cle, valeur) => void contenu.set(cle, valeur),
    removeItem: (cle) => void contenu.delete(cle),
  });
}

export function creerStockageNavigateur(
  obtenirZone: () => ZoneStockage | undefined = () => globalThis.localStorage,
): Stockage {
  try {
    const zone = obtenirZone();
    return zone === undefined ? creerStockageEnMemoire() : creerStockage(zone);
  } catch {
    return creerStockageEnMemoire();
  }
}
