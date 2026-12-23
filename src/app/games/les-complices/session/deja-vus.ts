import type { Stockage } from '../../../core/stockage/stockage';
import { CLE_DEJA_VUS_COMPLICES } from './cles';
import { MOTS_AVANT_LA_DISCUSSION } from './session';
import type { Listes, Tirage } from './types';

const estListeDeTextes = (valeur: unknown): valeur is readonly string[] =>
  Array.isArray(valeur) && valeur.every((element) => typeof element === 'string');

/** `relances` manque sur un appareil qui a joué avant la liste du troisième mot. */
type ListesEnregistrees = Omit<Listes, 'relances'> & Partial<Pick<Listes, 'relances'>>;

function sontDesListes(valeur: unknown): valeur is ListesEnregistrees {
  if (typeof valeur !== 'object' || valeur === null) {
    return false;
  }
  const { alibis, questions, relances = [] } = valeur as Record<string, unknown>;
  return [alibis, questions, relances].every(estListeDeTextes);
}

export function lireDejaVus(stockage: Stockage): Listes {
  const vus = stockage.lire<ListesEnregistrees>(
    CLE_DEJA_VUS_COMPLICES,
    { alibis: [], questions: [] },
    sontDesListes,
  );
  return { ...vus, relances: vus.relances ?? [] };
}

/** Ajoute ce que montre une partie neuve à ce que l'appareil a déjà montré. */
export function retenir(stockage: Stockage, listes: Listes, { alibis, questions }: Tirage): void {
  const anciens = lireDejaVus(stockage);
  const premieres = questions.slice(0, MOTS_AVANT_LA_DISCUSSION);
  const relances = questions.slice(MOTS_AVANT_LA_DISCUSSION);
  stockage.ecrire(CLE_DEJA_VUS_COMPLICES, {
    alibis: ajouter(listes.alibis, anciens.alibis, alibis),
    questions: ajouter(listes.questions, anciens.questions, premieres),
    relances: ajouter(listes.relances, anciens.relances, relances),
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
