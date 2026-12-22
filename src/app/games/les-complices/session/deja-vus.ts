import type { Stockage } from '../../../core/stockage/stockage';
import { CLE_DEJA_VUS_COMPLICES } from './cles';
import type { Listes } from './types';

const estListeDeTextes = (valeur: unknown): valeur is readonly string[] =>
  Array.isArray(valeur) && valeur.every((element) => typeof element === 'string');

function sontDesListes(valeur: unknown): valeur is Listes {
  if (typeof valeur !== 'object' || valeur === null) {
    return false;
  }
  const { alibis, questions } = valeur as Record<string, unknown>;
  return estListeDeTextes(alibis) && estListeDeTextes(questions);
}

export function lireDejaVus(stockage: Stockage): Listes {
  return stockage.lire<Listes>(
    CLE_DEJA_VUS_COMPLICES,
    { alibis: [], questions: [] },
    sontDesListes,
  );
}

/** Ajoute ce que montre une partie neuve à ce que l'appareil a déjà montré. */
export function retenir(stockage: Stockage, listes: Listes, partie: Listes): void {
  const anciens = lireDejaVus(stockage);
  stockage.ecrire(CLE_DEJA_VUS_COMPLICES, {
    alibis: ajouter(listes.alibis, anciens.alibis, partie.alibis),
    questions: ajouter(listes.questions, anciens.questions, partie.questions),
  });
}

/** Une fois toute la liste passée, seul ce que montre la dernière partie reste écarté. */
function ajouter(
  liste: readonly string[],
  anciens: readonly string[],
  nouveaux: readonly string[],
): string[] {
  const vus = new Set([...anciens, ...nouveaux]);
  return liste.every((texte) => vus.has(texte)) ? [...new Set(nouveaux)] : [...vus];
}
