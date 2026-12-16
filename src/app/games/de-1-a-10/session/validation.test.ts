import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { auRangement, demarrer, jouerJusquALaFin, reveler, toutLeMondeALu } from './aides-test';
import type { SessionDe1A10 } from './types';
import { estSessionDe1A10 } from './validation';

const copie = (session: SessionDe1A10): Record<string, unknown> =>
  JSON.parse(JSON.stringify(session)) as Record<string, unknown>;

const refuse = (valeur: unknown, raison: string): void =>
  assert.equal(estSessionDe1A10(valeur), false, raison);

describe('estSessionDe1A10', () => {
  it('accepte une session relue du stockage, à chaque phase', () => {
    for (const session of [
      demarrer(),
      toutLeMondeALu(),
      auRangement(),
      reveler(),
      jouerJusquALaFin(),
    ]) {
      assert.equal(estSessionDe1A10(copie(session)), true, session.etape.phase);
    }
  });

  it('refuse ce qui n’est pas une session', () => {
    for (const valeur of [null, undefined, 'session', 3, [], {}]) {
      refuse(valeur, JSON.stringify(valeur));
    }
  });

  it('refuse une autre version de la session', () => {
    refuse({ ...copie(demarrer()), version: 2 }, 'version');
  });

  it('refuse une configuration invalide', () => {
    refuse({ ...copie(demarrer()), configuration: { prenoms: ['Alice'], manches: 3 } }, 'joueurs');
    refuse(
      { ...copie(demarrer()), configuration: { prenoms: ['Alice', 'Bruno', 'Chloé'], manches: 4 } },
      'manches',
    );
  });

  it('refuse une manche hors de la partie', () => {
    for (const manche of [0, 4, 1.5, '1']) {
      refuse({ ...copie(demarrer()), manche }, String(manche));
    }
  });

  it('refuse un thème incomplet', () => {
    const session = copie(demarrer());

    refuse({ ...session, theme: 'Un cadeau de Noël' }, 'texte');
    refuse({ ...session, theme: { sujet: 'Un cadeau de Noël', petit: 'le pire' } }, 'borne');
    refuse({ ...session, theme: { sujet: ' ', petit: 'le pire', grand: 'le plus beau' } }, 'vide');
  });

  it('refuse des numéros en double, hors de 1 à 10 ou en mauvais nombre', () => {
    for (const numeros of [
      [1, 2, 3],
      [1, 2, 3, 3],
      [0, 1, 2, 3],
      [1, 2, 3, 11],
      [1, 2, 3, 4.5],
      'numéros',
    ]) {
      refuse({ ...copie(demarrer()), numeros }, JSON.stringify(numeros));
    }
  });

  it('refuse un historique de thèmes qui n’est pas une liste de textes', () => {
    refuse({ ...copie(demarrer()), themesJoues: [1] }, 'nombres');
    refuse({ ...copie(demarrer()), themesJoues: 'Un animal' }, 'texte');
  });

  it('refuse un lecteur qui n’est pas à la table', () => {
    refuse({ ...copie(demarrer()), etape: { phase: 'lecture', joueur: 4, vu: false } }, 'joueur');
    refuse({ ...copie(demarrer()), etape: { phase: 'lecture', joueur: 0 } }, 'vu');
  });

  it('refuse un rangement qui oublie ou répète un joueur', () => {
    for (const ordre of [[0, 1, 2], [0, 1, 2, 2], [0, 1, 2, 4], null]) {
      refuse(
        { ...copie(auRangement()), etape: { phase: 'rangement', ordre } },
        JSON.stringify(ordre),
      );
    }
  });

  it('refuse une manche jouée dont l’ordre ou les numéros ne tiennent pas', () => {
    const revelee = copie(reveler());

    refuse({ ...revelee, manchesJouees: [{ ordre: [0, 1, 2], numeros: [1, 2, 3, 4] }] }, 'ordre');
    refuse(
      { ...revelee, manchesJouees: [{ ordre: [0, 1, 2, 3], numeros: [1, 1, 3, 4] }] },
      'numéros',
    );
    refuse({ ...revelee, manchesJouees: ['manche'] }, 'forme');
  });

  it('refuse un nombre de manches jouées qui ne correspond pas à la phase', () => {
    const jouee = { ordre: [0, 1, 2, 3], numeros: [1, 2, 3, 4] };

    refuse({ ...copie(demarrer()), manchesJouees: [jouee] }, 'lecture');
    refuse({ ...copie(toutLeMondeALu()), manchesJouees: [jouee] }, 'réponses');
    refuse({ ...copie(auRangement()), manchesJouees: [jouee] }, 'rangement');
    refuse({ ...copie(reveler()), manchesJouees: [] }, 'révélation');
    refuse({ ...copie(jouerJusquALaFin()), manchesJouees: [jouee] }, 'fin');
  });

  it('refuse une fin de partie avant la dernière manche', () => {
    refuse({ ...copie(reveler()), etape: { phase: 'fin' } }, 'fin');
  });

  it('refuse une phase inconnue', () => {
    refuse({ ...copie(demarrer()), etape: { phase: 'meche' } }, 'phase');
    refuse({ ...copie(demarrer()), etape: null }, 'étape');
  });
});
