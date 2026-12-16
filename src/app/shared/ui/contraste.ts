/** Contraste entre deux couleurs, selon la formule du WCAG : de 1 (identiques) à 21 (noir sur blanc). */
export function rapportDeContraste(couleur: string, autre: string): number {
  const [claire, sombre] = [luminance(couleur), luminance(autre)].sort((a, b) => b - a);
  return (claire + 0.05) / (sombre + 0.05);
}

function luminance(couleur: string): number {
  const [rouge, vert, bleu] = composantes(couleur).map((valeur) => {
    const part = valeur / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * rouge + 0.7152 * vert + 0.0722 * bleu;
}

function composantes(couleur: string): number[] {
  const hexa = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(couleur.trim())?.[1];
  if (hexa === undefined) {
    throw new Error(`Couleur hexadécimale attendue : « ${couleur} »`);
  }
  const chiffres =
    hexa.length === 3
      ? Array.from(hexa, (chiffre) => chiffre + chiffre)
      : [...(hexa.match(/../g) ?? [])];
  return chiffres.map((paire) => Number.parseInt(paire, 16));
}

/** Relève les variables de couleur hexadécimales déclarées dans un bloc d'une feuille de style. */
export function couleursDuBloc(feuille: string, selecteur: string): Record<string, string> {
  const debut = feuille.indexOf(`${selecteur} {`);
  if (debut === -1) {
    throw new Error(`Bloc « ${selecteur} » introuvable`);
  }
  const corps = feuille.slice(debut, feuille.indexOf('}', debut));
  const couleurs: Record<string, string> = {};
  for (const [, nom, valeur] of corps.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-f]{3,6})\s*;/gi)) {
    couleurs[nom] = valeur;
  }
  return couleurs;
}
