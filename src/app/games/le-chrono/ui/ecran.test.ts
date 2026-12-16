import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from '../domaine/aides-test';
import { DEPART, demarrer, essayer, jouerLaManche } from '../session/aides-test';
import { cEstMoi, interrompre, mancheSuivante, partir } from '../session/session';
import type { SessionChrono } from '../session/types';
import { cleDeLEcran } from './ecran';
import { vueDeLaPartie } from './vue-partie';

const cle = (session: SessionChrono): string => cleDeLEcran(vueDeLaPartie(session, () => 'or'));

describe('cleDeLEcran', () => {
  it('change à chaque passage du téléphone, essai, chrono, révélation et manche', () => {
    const etapes: SessionChrono[] = [];
    let session = demarrer();
    etapes.push(session);
    session = figer(cEstMoi(session));
    etapes.push(session);
    session = figer(partir(session, DEPART));
    etapes.push(session);
    session = figer(interrompre(session));
    etapes.push(session);
    session = essayer(figer(mancheSuivante(jouerLaManche(demarrer(), 1, 2, 3))), 1_000);
    etapes.push(session);
    const revelation = jouerLaManche(demarrer(), 1, 2, 3);
    etapes.push(revelation);
    etapes.push(figer(mancheSuivante(revelation)));

    const cles = etapes.map(cle);
    for (let rang = 1; rang < cles.length; rang++) {
      assert.notEqual(cles[rang], cles[rang - 1], `${cles[rang - 1]} → ${cles[rang]}`);
    }
  });

  it('ne dépend jamais de l’heure du départ', () => {
    const essai = figer(cEstMoi(demarrer()));
    assert.equal(cle(figer(partir(essai, DEPART))), cle(figer(partir(essai, DEPART + 7_777))));
  });

  it('distingue le même joueur d’une manche à l’autre', () => {
    const manche1 = demarrer();
    const manche2 = figer(mancheSuivante(jouerLaManche(demarrer(), 1, 2, 3)));
    assert.notEqual(cle(manche1), cle(manche2));
  });
});
