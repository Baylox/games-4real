import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from './domaine/joueurs';

/**
 * Le registre est dans le chargement initial du site : ce qu'il importe d'Échecs au dé entre dans
 * le `main`, pour tous, avant même d'ouvrir le jeu. Il n'en tire que des modules sans dépendance :
 * le reste (validation, règles, écrans) arrive avec la route du jeu.
 */

const source = (chemin: string): string => readFileSync(new URL(chemin, import.meta.url), 'utf8');

/** Les modules importés statiquement (`import type` exclu : il disparaît à la compilation). */
const importsStatiques = (code: string): string[] =>
  [...code.matchAll(/^import\s+(?!type\b)[^;]*?from\s+'([^']+)';/gms)].map(([, chemin]) => chemin);

const MODULES_LEGERS = ['domaine/joueurs', 'session/cles', 'session/reprise'];

describe('Échecs au dé dans le chargement initial', () => {
  it('se lance avec 2 à 12 joueurs présents, bornes lues par l’accueil', () => {
    assert.equal(JOUEURS_MINIMUM, 2);
    assert.equal(JOUEURS_MAXIMUM, 12);
  });

  it('le registre n’importe du jeu que ses bornes, ses clés et sa reprise', () => {
    const importes = importsStatiques(source('../registre.ts'))
      .filter((chemin) => chemin.startsWith('./echecs-au-de/'))
      .map((chemin) => chemin.slice('./echecs-au-de/'.length));

    assert.deepEqual(importes.sort(), [...MODULES_LEGERS].sort());
  });

  it('ces modules n’importent rien à leur tour', () => {
    for (const module of MODULES_LEGERS) {
      assert.deepEqual(importsStatiques(source(`./${module}.ts`)), [], module);
    }
  });
});
