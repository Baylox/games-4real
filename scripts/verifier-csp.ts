/**
 * Contrôle du build : le `index.html` produit porte une politique de sécurité du contenu
 * stricte, et chaque script en ligne ajouté par Angular y est autorisé par son empreinte.
 * Lancé par `npm run verifier` après le build, et par le scénario Playwright sur le build.
 */
import { readFileSync } from 'node:fs';

import { fautesDeLaPolitique } from './csp';

const PAGE = 'dist/games-4real/browser/index.html';

const fautes = fautesDeLaPolitique(readFileSync(PAGE, 'utf8'));
if (fautes.length > 0) {
  console.error(`Politique de sécurité du contenu de ${PAGE} :\n- ${fautes.join('\n- ')}`);
  process.exit(1);
}
console.log(`Politique de sécurité du contenu de ${PAGE} : stricte.`);
