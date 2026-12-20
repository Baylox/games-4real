import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from '../domaine/aides-test';
import { demarrer, jouer, jusquALErreurDAlice, jusquAuBilan } from '../session/aides-test';
import { continuer, mancheSuivante, toucher } from '../session/session';
import type { SessionGuirlande } from '../session/types';
import { cleDeLEcran } from './ecran';
import { vueDeLaPartie } from './vue-partie';

const cle = (session: SessionGuirlande): string => cleDeLEcran(vueDeLaPartie(session, () => 'or'));

describe('cleDeLEcran', () => {
  it('change à chaque passage du téléphone, à chaque tour, erreur, bilan et manche', () => {
    const etapes: SessionGuirlande[] = [];
    let session = demarrer();
    etapes.push(session);
    session = jouer(session);
    etapes.push(session);
    session = figer(toucher(session, 'rouge'));
    etapes.push(session);
    session = jouer(session);
    etapes.push(session);
    session = figer(toucher(session, 'rouge'));
    session = figer(toucher(session, 'vert'));
    etapes.push(session);
    const erreur = jusquALErreurDAlice();
    etapes.push(erreur);
    etapes.push(figer(continuer(erreur)));
    const bilan = jusquAuBilan();
    etapes.push(bilan);
    etapes.push(figer(mancheSuivante(bilan)));

    const cles = etapes.map(cle);
    for (let rang = 1; rang < cles.length; rang++) {
      assert.notEqual(cles[rang], cles[rang - 1], `${cles[rang - 1]} → ${cles[rang]}`);
    }
  });

  it('ne change pas quand le joueur touche les papillotes de la guirlande', () => {
    let session = jouer(demarrer(), 'rouge');
    session = jouer(session, 'rouge', 'vert');
    session = jouer(session);
    const avant = cle(session);
    session = figer(toucher(session, 'rouge'));
    assert.equal(cle(session), avant);
    session = figer(toucher(session, 'vert'));
    assert.equal(cle(session), avant);
  });

  it('ne change pas entre les deux papillotes accrochées de « Deux papillotes à la fois »', () => {
    let session = jouer(demarrer({ deuxPapillotes: true }), 'rouge', 'vert');
    session = jouer(session, 'rouge', 'vert');
    const avantAjout = cle(session);
    session = figer(toucher(session, 'or'));
    assert.equal(cle(session), avantAjout);
    assert.notEqual(cle(figer(toucher(session, 'bleu'))), avantAjout);
  });
});
