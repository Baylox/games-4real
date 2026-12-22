import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { demarrer, essayer, jouerLesEssais, lireLesRoles } from '../session/aides-test';
import { annoncer, arreter, cEstMoi, partir, voirEcart, voirRole } from '../session/session';
import type { SessionGrain } from '../session/types';
import { cleDeLEcran, cleDuToucher } from './ecran';
import { vueDeLaPartie } from './vue-partie';

const ecran = (session: SessionGrain): string => cleDeLEcran(vueDeLaPartie(session, () => 'or'));
const toucher = (session: SessionGrain): string => cleDuToucher(vueDeLaPartie(session, () => 'or'));

describe('l’écran affiché', () => {
  it('change à chaque étape de l’essai et à chaque joueur', () => {
    const passage = lireLesRoles();
    const essai = cEstMoi(passage);
    const chrono = partir(essai, 0);
    const cles = [demarrer(), passage, essai, chrono, essayer(passage, 1)].map(ecran);

    assert.equal(new Set(cles).size, cles.length);
  });

  it('ne change pas quand on agit dans l’écran', () => {
    const chrono = partir(cEstMoi(lireLesRoles()), 0);
    const ecart = essayer(lireLesRoles(), 1);

    assert.equal(ecran(voirRole(demarrer())), ecran(demarrer()));
    assert.equal(ecran(arreter(chrono, 8_000)), ecran(chrono));
    assert.equal(ecran(voirEcart(ecart)), ecran(ecart));
  });

  it('reste le même d’une annonce à l’autre, mais un double toucher n’annonce pas deux fois', () => {
    const liste = jouerLesEssais(lireLesRoles(), [1, 1, 6, 2, 2]);

    assert.equal(ecran(annoncer(liste, 1)), ecran(liste));
    assert.notEqual(toucher(annoncer(liste, 1)), toucher(liste));
  });
});
