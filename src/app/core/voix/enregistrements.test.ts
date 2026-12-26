import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DOSSIER_DES_VOIX, fichierDeLaPhrase } from './enregistrements';

const JEUX = 'src/app/games';
const TABLEES = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

interface Libelles {
  reglesDuJeu(nombreJoueurs: number): { but: string; etapes: readonly string[] };
}

/** Le but et les étapes de chaque jeu, pour chaque tablée : tout ce que lit « Écouter ». */
async function phrasesDesRegles(): Promise<Set<string>> {
  const phrases = new Set<string>();
  for (const jeu of readdirSync(JEUX)) {
    if (!existsSync(join(JEUX, jeu, 'ui/libelles.ts'))) {
      continue;
    }
    const { reglesDuJeu } = (await import(`../../games/${jeu}/ui/libelles`)) as Libelles;
    for (const nombre of TABLEES) {
      const { but, etapes } = reglesDuJeu(nombre);
      [but, ...etapes].forEach((phrase) => phrases.add(phrase));
    }
  }
  return phrases;
}

describe('règles enregistrées', () => {
  it('nomme un fichier d’après la phrase, espaces insécables ou non', () => {
    assert.equal(fichierDeLaPhrase('Vote\u00a0!'), fichierDeLaPhrase('Vote !'));
    assert.notEqual(fichierDeLaPhrase('Vote.'), fichierDeLaPhrase('Votez.'));
    assert.match(fichierDeLaPhrase('Vote.'), /^voix\/[0-9a-f]{8}-5\.mp3$/);
  });

  it('a un enregistrement pour chaque phrase, et aucun en trop', async () => {
    const attendus = new Map([...(await phrasesDesRegles())].map((p) => [fichierDeLaPhrase(p), p]));
    const presents = new Set(
      readdirSync(join('public', DOSSIER_DES_VOIX)).map((nom) => `${DOSSIER_DES_VOIX}/${nom}`),
    );

    assert.deepEqual(
      [...attendus].filter(([fichier]) => !presents.has(fichier)).map(([, phrase]) => phrase),
      [],
      'phrases à enregistrer (voir docs/contenu.md, « La voix des règles »)',
    );
    assert.deepEqual(
      [...presents].filter((fichier) => !attendus.has(fichier)),
      [],
      'enregistrements à supprimer',
    );
  });
});
