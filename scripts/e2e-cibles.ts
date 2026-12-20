// Choisit les scénarios Playwright à lancer sur une pull request, d'après les fichiers modifiés.
// Un jeu touché : ses seuls scénarios. Un fichier commun ou inconnu : toute la suite. De la
// documentation seule : rien. Sur main, la CI lance toujours toute la suite.

export type Choix =
  | { mode: 'aucun'; specs: [] }
  | { mode: 'cibles'; specs: string[] }
  | { mode: 'complet'; specs: [] };

const SANS_EFFET_SUR_LE_SITE = [
  /\.md$/,
  /^\.claude\//,
  /^\.github\/(?!workflows\/)/,
  /^\.gitignore$/,
  /^\.prettierignore$/,
];
const FICHIER_D_UN_JEU = /^src\/app\/games\/([^/]+)\//;
const FICHIER_DE_SCENARIOS = /^e2e\/[^/]+\.spec\.ts$/;

/** Fichier de scénarios à lancer pour ce fichier modifié, `null` s'il demande toute la suite. */
function scenariosDe(fichier: string, specsExistantes: readonly string[]): string | null {
  const jeu = FICHIER_D_UN_JEU.exec(fichier)?.[1];
  const spec = jeu === undefined ? fichier : `e2e/${jeu}.spec.ts`;
  const cible = jeu !== undefined || FICHIER_DE_SCENARIOS.test(fichier);
  return cible && specsExistantes.includes(spec) ? spec : null;
}

export function choisirScenarios(
  fichiersModifies: readonly string[],
  specsExistantes: readonly string[],
): Choix {
  const aVerifier = fichiersModifies.filter((f) => !SANS_EFFET_SUR_LE_SITE.some((r) => r.test(f)));
  if (aVerifier.length === 0) return { mode: 'aucun', specs: [] };

  const specs = new Set<string>();
  for (const fichier of aVerifier) {
    const spec = scenariosDe(fichier, specsExistantes);
    if (spec === null) return { mode: 'complet', specs: [] };
    specs.add(spec);
  }
  return { mode: 'cibles', specs: [...specs].sort() };
}

/** Lignes à ajouter à `$GITHUB_OUTPUT`. */
export function lireSortieGitHub(choix: Choix): string {
  return `mode=${choix.mode}\nspecs=${choix.specs.join(' ')}\n`;
}
