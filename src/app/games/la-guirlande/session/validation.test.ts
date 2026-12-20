import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { demarrer, jouer, jouerJusquALaFin, jusquALErreurDAlice, jusquAuBilan } from './aides-test';
import type { SessionGuirlande } from './types';
import { estSessionGuirlande } from './validation';

/** Copie modifiable d'une session, pour l'abîmer. */
const copie = (session: SessionGuirlande): Record<string, unknown> =>
  JSON.parse(JSON.stringify(session)) as Record<string, unknown>;

const enCoursDeTour = (): SessionGuirlande => {
  let session = jouer(demarrer(), 'rouge');
  session = jouer(session, 'rouge', 'vert');
  return jouer(session, 'rouge');
};

/** « Deux papillotes à la fois » : Bruno a rejoué « rouge, vert » et accroché « or », pas encore la deuxième. */
const enCoursDAjoutDouble = (): SessionGuirlande => {
  const session = jouer(demarrer({ deuxPapillotes: true }), 'rouge', 'vert');
  return jouer(session, 'rouge', 'vert', 'or');
};

/** « À rebours » : Chloé rejoue « rouge » en premier au lieu de « vert ». */
const erreurARebours = (): SessionGuirlande => {
  let session = jouer(demarrer({ aRebours: true }), 'rouge');
  session = jouer(session, 'rouge', 'vert');
  return jouer(session, 'rouge');
};

describe('estSessionGuirlande', () => {
  it('accepte une session à chaque étape de la partie, relue telle qu’enregistrée', () => {
    for (const session of [
      demarrer(),
      jouer(demarrer()),
      enCoursDeTour(),
      jusquALErreurDAlice(),
      jusquAuBilan(),
      jouerJusquALaFin(demarrer()),
      jouerJusquALaFin(demarrer({ manches: 5 })),
      demarrer({ deuxPapillotes: true }),
      enCoursDAjoutDouble(),
      jouerJusquALaFin(demarrer({ deuxPapillotes: true })),
      demarrer({ aRebours: true }),
      erreurARebours(),
      jouerJusquALaFin(demarrer({ aRebours: true, deuxPapillotes: true })),
    ]) {
      assert.equal(estSessionGuirlande(copie(session)), true, session.etape.phase);
    }
  });

  it('refuse ce qui n’est pas une session', () => {
    for (const valeur of [null, undefined, 42, 'session', [], {}]) {
      assert.equal(estSessionGuirlande(valeur), false, String(valeur));
    }
  });

  it('refuse une autre version ou une configuration invalide', () => {
    const autreVersion = { ...copie(demarrer()), version: 2 };
    assert.equal(estSessionGuirlande(autreVersion), false);
    const seul = copie(demarrer());
    seul['configuration'] = { prenoms: ['Alice'], manches: 3 };
    assert.equal(estSessionGuirlande(seul), false);
  });

  it('refuse une guirlande qui contient une couleur inconnue', () => {
    const session = copie(enCoursDeTour());
    session['guirlande'] = ['rouge', 'jaune'];
    assert.equal(estSessionGuirlande(session), false);
  });

  it('refuse une progression plus longue que la guirlande', () => {
    const session = copie(enCoursDeTour());
    session['rejouees'] = 3;
    assert.equal(estSessionGuirlande(session), false);
  });

  it('refuse un joueur éliminé qui tiendrait le téléphone pour jouer', () => {
    const session = copie(enCoursDeTour());
    session['enLice'] = [true, true, false];
    assert.equal(estSessionGuirlande(session), false);
  });

  it('refuse une erreur dont la papillote attendue n’est pas la bonne', () => {
    const session = copie(jusquALErreurDAlice());
    session['etape'] = { phase: 'erreur', touchee: 'or', attendue: 'bleu' };
    assert.equal(estSessionGuirlande(session), false);
  });

  it('refuse un bilan sans la manche jouée, ou une fin avant la dernière manche', () => {
    const bilan = copie(jusquAuBilan());
    bilan['manchesJouees'] = [];
    assert.equal(estSessionGuirlande(bilan), false);
    const fin = copie(jusquAuBilan());
    fin['etape'] = { phase: 'fin' };
    assert.equal(estSessionGuirlande(fin), false);
  });

  it('refuse un bilan dont le dernier en lice n’est pas le joueur resté en lice', () => {
    const bilan = copie(jusquAuBilan());
    const enLice = bilan['enLice'] as boolean[];
    const manchesJouees = bilan['manchesJouees'] as { dernier: number }[];
    const resteEnLice = enLice.indexOf(true);
    assert.equal(manchesJouees[manchesJouees.length - 1].dernier, resteEnLice);
    assert.equal(estSessionGuirlande(bilan), true);
    manchesJouees[manchesJouees.length - 1].dernier = (resteEnLice + 1) % enLice.length;
    assert.equal(estSessionGuirlande(bilan), false);
  });

  it('refuse des comptes de papillotes qui ne vont pas avec la tablée', () => {
    const session = copie(enCoursDeTour());
    session['justes'] = [0, 1];
    assert.equal(estSessionGuirlande(session), false);
    session['justes'] = [0, -1, 2];
    assert.equal(estSessionGuirlande(session), false);
  });

  it('relit une partie enregistrée avant « Deux papillotes à la fois », sans l’option ni le compte des ajouts', () => {
    const session = copie(enCoursDeTour());
    delete session['ajoutees'];
    (session['configuration'] as Record<string, unknown>)['deuxPapillotes'] = undefined;
    assert.equal(estSessionGuirlande(JSON.parse(JSON.stringify(session))), true);
  });

  it('refuse une option « Deux papillotes à la fois » qui n’est ni vraie ni fausse', () => {
    const session = copie(demarrer());
    session['configuration'] = { prenoms: ['Alice', 'Bruno'], manches: 3, deuxPapillotes: 'oui' };
    assert.equal(estSessionGuirlande(session), false);
  });

  it('relit une partie enregistrée avant « À rebours » comme sans l’option', () => {
    const session = copie(jusquALErreurDAlice());
    assert.equal('aRebours' in (session['configuration'] as Record<string, unknown>), false);
    assert.equal(estSessionGuirlande(session), true);
  });

  it('refuse une option « À rebours » qui n’est ni vraie ni fausse', () => {
    for (const aRebours of ['oui', 1, null]) {
      const session = copie(demarrer());
      session['configuration'] = { prenoms: ['Alice', 'Bruno'], manches: 3, aRebours };
      assert.equal(estSessionGuirlande(session), false, JSON.stringify(aRebours));
    }
  });

  it('refuse une erreur dont la papillote attendue n’est pas celle de l’ordre à rebours', () => {
    const session = copie(erreurARebours());
    session['etape'] = { phase: 'erreur', touchee: 'vert', attendue: 'rouge' };
    assert.equal(estSessionGuirlande(session), false);
  });

  it('refuse un compte de papillotes accrochées impossible', () => {
    for (const ajoutees of [-1, 1.5, '1', 2]) {
      const session = copie(enCoursDAjoutDouble());
      session['ajoutees'] = ajoutees;
      assert.equal(estSessionGuirlande(session), false, JSON.stringify(ajoutees));
    }
    const uneSeule = copie(enCoursDeTour());
    uneSeule['ajoutees'] = 1;
    assert.equal(
      estSessionGuirlande(uneSeule),
      false,
      'sans l’option, on n’accroche qu’une papillote',
    );
  });

  it('refuse un ajout en cours qui ne suit pas une guirlande rejouée en entier, ou hors du tour', () => {
    const avant = copie(enCoursDAjoutDouble());
    avant['rejouees'] = 1;
    assert.equal(estSessionGuirlande(avant), false);
    const passage = copie(enCoursDAjoutDouble());
    passage['etape'] = { phase: 'passage' };
    passage['rejouees'] = 0;
    assert.equal(estSessionGuirlande(passage), false);
  });
});
