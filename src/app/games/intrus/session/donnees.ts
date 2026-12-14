import paires from '../data/paires.json';
import type { DonneesPaires } from '../domaine/types';

export const DONNEES_INTRUS: DonneesPaires = {
  categories: paires.categories.map((categorie) => ({
    id: categorie.id,
    nom: categorie.nom,
    paires: categorie.paires.map(([premier, second]) => [premier, second] as const),
  })),
};
