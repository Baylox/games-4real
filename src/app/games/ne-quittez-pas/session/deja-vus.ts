import type { Stockage } from '../../../core/stockage/stockage';
import { CLE_DEJA_VUS_NUIT } from './cles';
import type { Fiche, Listes } from './types';

const RIEN: Listes = { questions: [], reactions: [], jeux: [] };

const estListeDeTextes = (valeur: unknown): valeur is readonly string[] =>
  Array.isArray(valeur) && valeur.every((element) => typeof element === 'string');

function sontDesListes(valeur: unknown): valeur is Listes {
  if (typeof valeur !== 'object' || valeur === null) {
    return false;
  }
  const { questions, reactions, jeux } = valeur as Record<string, unknown>;
  return estListeDeTextes(questions) && estListeDeTextes(reactions) && estListeDeTextes(jeux);
}

export function lireDejaVus(stockage: Stockage): Listes {
  return stockage.lire<Listes>(CLE_DEJA_VUS_NUIT, RIEN, sontDesListes);
}

/** Ajoute ce que dira l'informateur d'une partie neuve à ce que l'appareil a déjà montré. */
export function retenir(stockage: Stockage, listes: Listes, fiches: readonly Fiche[]): void {
  const anciens = lireDejaVus(stockage);
  stockage.ecrire(CLE_DEJA_VUS_NUIT, {
    questions: ajouter(
      listes.questions,
      anciens.questions,
      fiches.flatMap(({ questions: [une, deux] }) => [une, deux]),
    ),
    reactions: ajouter(
      listes.reactions,
      anciens.reactions,
      fiches.map(({ questions }) => questions[2]),
    ),
    jeux: ajouter(
      listes.jeux,
      anciens.jeux,
      fiches.map(({ jeu }) => jeu.texte),
    ),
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
