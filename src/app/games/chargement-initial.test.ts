import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as bornesEchecsAuDe from './echecs-au-de/domaine/joueurs';
import * as bornesPaire from './echec-et-paire/domaine/joueurs';
import * as bornesGuirlande from './la-guirlande/domaine/joueurs';
import * as bornesPendule from './la-pendule/domaine/joueurs';
import * as bornesChrono from './le-chrono/domaine/joueurs';

/**
 * Le registre et le service des mots de la famille sont dans le chargement initial du site : ce
 * qu'ils importent des jeux entre dans le `main`, pour tous, avant même d'ouvrir un jeu. Ils n'en
 * tirent que des modules légers (clés de stockage, reprise, bornes de joueurs, mots de la
 * famille) : le reste (validation, moteur, écrans) arrive avec la route du jeu.
 */

const DOSSIER_JEUX = dirname(fileURLToPath(import.meta.url));

/** Les modules importés ou réexportés statiquement (`import type` disparaît à la compilation). */
const importsStatiques = (code: string): string[] =>
  [...code.matchAll(/^(?:import|export)\s+(?!type\b)[^;]*?from\s+'([^']+)';/gms)].map(
    ([, chemin]) => chemin,
  );

function resoudre(depuis: string, chemin: string): string | null {
  if (!chemin.startsWith('.')) {
    return null;
  }
  const base = join(dirname(depuis), chemin);
  const candidats = [`${base}.ts`, join(base, 'index.ts')];
  const trouve = candidats.find((candidat) => existsSync(candidat));
  assert.ok(trouve, `import introuvable depuis ${depuis} : ${chemin}`);
  return trouve;
}

/** Tous les fichiers des jeux atteints depuis ce module, chemins relatifs au dossier des jeux. */
function modulesAtteints(depart: string): string[] {
  const vus = new Set<string>();
  const aVisiter = [join(DOSSIER_JEUX, depart)];
  while (aVisiter.length > 0) {
    const fichier = aVisiter.pop()!;
    if (vus.has(fichier)) {
      continue;
    }
    vus.add(fichier);
    for (const chemin of importsStatiques(readFileSync(fichier, 'utf8'))) {
      const cible = resoudre(fichier, chemin);
      if (cible !== null) {
        aVisiter.push(cible);
      }
    }
  }
  return [...vus]
    .map((fichier) => relative(DOSSIER_JEUX, fichier).split('\\').join('/'))
    .filter((chemin) => !chemin.startsWith('..'))
    .sort();
}

/** Ce qui n'a rien à faire au démarrage : le moteur d'un jeu, sa validation, ses erreurs. */
const estLourd = (chemin: string): boolean =>
  /\/session\/session\.ts$/.test(chemin) ||
  /\/domaine\/(configuration|erreurs)\.ts$/.test(chemin) ||
  (/^intrus\/domaine\//.test(chemin) && chemin !== 'intrus/domaine/types.ts');

const MODULES_LEGERS_DU_REGISTRE = ['domaine/joueurs', 'session/cles', 'session/reprise'];

describe('Les jeux dans le chargement initial', () => {
  it('le registre n’importe de chaque jeu que ses bornes, ses clés et sa reprise', () => {
    const code = readFileSync(join(DOSSIER_JEUX, 'registre.ts'), 'utf8');
    const horsListe = importsStatiques(code)
      .filter((chemin) => chemin.startsWith('./'))
      .filter((chemin) => !MODULES_LEGERS_DU_REGISTRE.some((leger) => chemin.endsWith(leger)));

    assert.deepEqual(horsListe, []);
  });

  for (const depart of ['registre.ts', 'intrus/ui/mots-famille.service.ts']) {
    it(`${depart} ne tire ni moteur ni validation d’un jeu`, () => {
      assert.deepEqual(modulesAtteints(depart).filter(estLourd), []);
    });
  }

  it('les mots de la famille ne tirent pas la session de L’intrus', () => {
    assert.ok(
      !modulesAtteints('intrus/session/mots-famille.ts').includes('intrus/session/session.ts'),
    );
  });

  it('les bornes de joueurs ne tirent que d’autres bornes de joueurs', () => {
    for (const jeu of [
      'les-faussaires',
      'la-guirlande',
      'le-chrono',
      'la-pendule',
      'echec-et-paire',
      'echecs-au-de',
      'la-taupe',
    ]) {
      const atteints = modulesAtteints(`${jeu}/domaine/joueurs.ts`);
      assert.deepEqual(
        atteints.filter((chemin) => !chemin.endsWith('/domaine/joueurs.ts')),
        [],
        jeu,
      );
    }
  });

  it('chaque jeu se lance avec 2 à 12 joueurs présents, bornes lues par l’accueil', () => {
    for (const bornes of [
      bornesGuirlande,
      bornesChrono,
      bornesPendule,
      bornesPaire,
      bornesEchecsAuDe,
    ]) {
      assert.equal(bornes.JOUEURS_MINIMUM, 2);
      assert.equal(bornes.JOUEURS_MAXIMUM, 12);
    }
  });
});
