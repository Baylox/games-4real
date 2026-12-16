import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { partagerTexte, type NavigateurDePartage } from './partage';

const TEXTE = 'Le classement de la soirée\n1. Alice\u00a0: 6 points';

function erreurNommee(nom: string): Error {
  const erreur = new Error(nom);
  erreur.name = nom;
  return erreur;
}

describe('partagerTexte', () => {
  it('ouvre la feuille de partage quand l’appareil sait partager, avec le texte seul', async () => {
    const partages: unknown[] = [];
    const copies: string[] = [];
    const navigateur: NavigateurDePartage = {
      share: async (donnees) => {
        partages.push(donnees);
      },
      clipboard: {
        writeText: async (texte) => {
          copies.push(texte);
        },
      },
    };

    assert.equal(await partagerTexte(navigateur, TEXTE), 'partage');
    assert.deepEqual(partages, [{ text: TEXTE }]);
    assert.deepEqual(copies, []);
  });

  it('appelle le partage sur le navigateur lui-même, comme l’exige l’API', async () => {
    const navigateur = {
      recu: null as unknown,
      async share(this: unknown): Promise<void> {
        navigateur.recu = this;
      },
    };

    await partagerTexte(navigateur, TEXTE);
    assert.equal(navigateur.recu, navigateur);
  });

  it('copie le texte dans le presse-papiers quand l’appareil ne sait pas partager', async () => {
    const copies: string[] = [];
    const navigateur: NavigateurDePartage = {
      clipboard: {
        writeText: async (texte) => {
          copies.push(texte);
        },
      },
    };

    assert.equal(await partagerTexte(navigateur, TEXTE), 'copie');
    assert.deepEqual(copies, [TEXTE]);
  });

  it('ne copie rien et ne signale rien quand le joueur annule le partage', async () => {
    const copies: string[] = [];
    const navigateur: NavigateurDePartage = {
      share: () => Promise.reject(erreurNommee('AbortError')),
      clipboard: {
        writeText: async (texte) => {
          copies.push(texte);
        },
      },
    };

    assert.equal(await partagerTexte(navigateur, TEXTE), 'annule');
    assert.deepEqual(copies, []);
  });

  it('se rabat sur le presse-papiers quand le partage échoue pour une autre raison', async () => {
    const copies: string[] = [];
    const navigateur: NavigateurDePartage = {
      share: () => Promise.reject(erreurNommee('NotAllowedError')),
      clipboard: {
        writeText: async (texte) => {
          copies.push(texte);
        },
      },
    };

    assert.equal(await partagerTexte(navigateur, TEXTE), 'copie');
    assert.deepEqual(copies, [TEXTE]);
  });

  it('rend « indisponible » sans lever d’erreur quand la copie est refusée', async () => {
    const navigateur: NavigateurDePartage = {
      clipboard: { writeText: () => Promise.reject(erreurNommee('NotAllowedError')) },
    };

    assert.equal(await partagerTexte(navigateur, TEXTE), 'indisponible');
  });

  it('rend « indisponible » quand il n’y a ni partage ni presse-papiers, ni même de navigateur', async () => {
    assert.equal(await partagerTexte({}, TEXTE), 'indisponible');
    assert.equal(await partagerTexte(undefined, TEXTE), 'indisponible');
  });

  it('ne casse rien si le partage lève une erreur au lieu de rejeter sa promesse', async () => {
    const navigateur: NavigateurDePartage = {
      share: () => {
        throw new TypeError('Partage refusé');
      },
    };

    assert.equal(await partagerTexte(navigateur, TEXTE), 'indisponible');
  });
});
