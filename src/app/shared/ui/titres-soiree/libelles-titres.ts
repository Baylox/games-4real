import type { IdTitre } from '../../../core/historique/titres';

const NOMS: Readonly<Record<IdTitre, string>> = {
  'meilleur-menteur': 'Meilleur menteur',
  'demasque-le-plus-vite': 'Démasqué le plus vite',
  'bouc-emissaire': 'Bouc émissaire',
  increvable: 'Increvable',
};

export function nomDuTitre(id: IdTitre): string {
  return NOMS[id];
}

/** Ce qui a valu le titre, en chiffres : « 3 victoires en intrus ». */
export function precisionDuTitre(id: IdTitre, compte: number): string {
  const pluriel = compte >= 2 ? 's' : '';
  switch (id) {
    case 'meilleur-menteur':
      return `${compte} victoire${pluriel} en intrus`;
    case 'demasque-le-plus-vite':
      return `${compte} fois dès le premier vote`;
    case 'bouc-emissaire':
      return `${compte} élimination${pluriel} en civil`;
    case 'increvable':
      return `${compte} partie${pluriel} sans élimination`;
  }
}
