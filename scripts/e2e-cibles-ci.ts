// Usage : git diff --name-only <base>...<tête> | npx tsx scripts/e2e-cibles-ci.ts >> "$GITHUB_OUTPUT"
// Lit les fichiers modifiés sur l'entrée standard et écrit le choix des scénarios (`mode`, `specs`).
import { readdirSync, readFileSync } from 'node:fs';

import { choisirScenarios, lireSortieGitHub } from './e2e-cibles';

const fichiersModifies = readFileSync(0, 'utf8')
  .split('\n')
  .map((ligne) => ligne.trim())
  .filter((ligne) => ligne !== '');
const specsExistantes = readdirSync('e2e')
  .filter((nom) => nom.endsWith('.spec.ts'))
  .map((nom) => `e2e/${nom}`);

const choix = choisirScenarios(fichiersModifies, specsExistantes);
process.stderr.write(
  `Scénarios e2e : ${choix.mode}${choix.specs.length > 0 ? ` (${choix.specs.join(', ')})` : ''}\n`,
);
process.stdout.write(lireSortieGitHub(choix));
