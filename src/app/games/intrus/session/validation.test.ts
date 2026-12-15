import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cleStockee, creerStockage, creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { mulberry32, prenoms } from '../domaine/aides-test';
import { CLE_SESSION_INTRUS } from './cles';
import { continuerApresRevelation, voirMot } from './session';
import { estSessionIntrus } from './validation';
import { demarrer, distribuerTout, eliminerRole, enVote, raterLaDevinette } from './aides-test';
import type { SessionIntrus } from './types';

const estSessionOuRien = (valeur: unknown): valeur is SessionIntrus | null =>
  valeur === null || estSessionIntrus(valeur);

function sessionsDeChaquePhase(): SessionIntrus[] {
  const alea = mulberry32(21);
  const distribution = demarrer({ joueurSansMot: true }, alea);
  const vote = enVote({ joueurSansMot: true }, alea);
  const revelation = eliminerRole(vote, 'sans-mot');
  const devinette = continuerApresRevelation(revelation, alea);
  const fin = raterLaDevinette(eliminerRole(enVote({}, alea), 'intrus'), alea);
  return [
    distribution,
    voirMot(distribution),
    distribuerTout(distribution, alea),
    vote,
    revelation,
    devinette,
    fin,
  ];
}

type Chemin = readonly (string | number)[];

function alterer(session: SessionIntrus, chemin: Chemin, valeur: unknown): unknown {
  const brut: unknown = JSON.parse(JSON.stringify(session));
  let noeud = brut as Record<string | number, unknown>;
  for (const cle of chemin.slice(0, -1)) {
    noeud = noeud[cle] as Record<string | number, unknown>;
  }
  noeud[chemin[chemin.length - 1]] = valeur;
  return JSON.parse(JSON.stringify(brut));
}

describe('persistance de la session', () => {
  it('se sérialise en JSON et se restaure à l’identique, quelle que soit la phase', () => {
    const phases = new Set<string>();
    for (const session of sessionsDeChaquePhase()) {
      phases.add(session.etape.phase);
      const relue: unknown = JSON.parse(JSON.stringify(session));
      assert.equal(estSessionIntrus(relue), true, session.etape.phase);
      assert.deepEqual(relue, session);
    }
    assert.deepEqual([...phases].sort(), [
      'devinette',
      'distribution',
      'fin',
      'indices',
      'revelation',
      'vote',
    ]);
  });

  it('se reprend depuis le stockage après un rechargement', () => {
    const stockage = creerStockageEnMemoire();
    const session = enVote();
    stockage.ecrire(CLE_SESSION_INTRUS, session);
    assert.deepEqual(stockage.lire(CLE_SESSION_INTRUS, null, estSessionOuRien), session);
  });

  it('est ignorée si le JSON stocké est invalide', () => {
    const contenu = new Map([[cleStockee(CLE_SESSION_INTRUS), '{"version":1,"partie":']]);
    const stockage = creerStockage({
      getItem: (cle) => contenu.get(cle) ?? null,
      setItem: () => undefined,
      removeItem: () => undefined,
    });
    assert.equal(stockage.lire(CLE_SESSION_INTRUS, null, estSessionOuRien), null);
  });

  it('rejette ce qui n’a pas la forme d’une session', () => {
    for (const valeur of [null, undefined, 42, 'session', [], {}, { version: 1 }]) {
      assert.equal(estSessionIntrus(valeur), false, JSON.stringify(valeur));
    }
  });

  it('rejette une session altérée ou incohérente', () => {
    const distribution = demarrer();
    const vote = enVote();
    const fin = raterLaDevinette(eliminerRole(enVote(), 'intrus'), mulberry32(1));
    const alterations: [SessionIntrus, Chemin, unknown][] = [
      [distribution, ['version'], 2],
      [distribution, ['configuration'], undefined],
      [distribution, ['configuration', 'prenoms'], 'Alice'],
      [distribution, ['configuration', 'prenoms'], ['Alice']],
      [distribution, ['partie', 'joueurs'], {}],
      [distribution, ['partie', 'joueurs', 0, 'role'], 'roi'],
      [distribution, ['partie', 'joueurs', 0, 'elimine'], 'non'],
      [distribution, ['partie', 'joueurs', 1, 'id'], 7],
      [distribution, ['partie', 'paire', 'motCivil'], 3],
      [distribution, ['partie', 'statut'], 'pause'],
      [distribution, ['partie', 'vainqueur'], 'civils'],
      [distribution, ['pairesJouees'], [1, 2]],
      [distribution, ['tour'], 0],
      [distribution, ['etape', 'phase'], 'entracte'],
      [distribution, ['etape', 'joueur'], 5],
      [distribution, ['etape', 'motVu'], undefined],
      [vote, ['etape'], { phase: 'indices', ordre: [0, 0, 9] }],
      [vote, ['etape'], { phase: 'revelation', joueur: 0 }],
      [vote, ['etape'], { phase: 'devinette', joueur: 0 }],
      [vote, ['etape'], { phase: 'fin' }],
      [fin, ['etape'], { phase: 'vote' }],
      [distribution, ['configuration', 'dindon'], 'oui'],
      [distribution, ['configuration', 'dindon'], null],
      [distribution, ['configuration', 'dindon'], 1],
    ];
    for (const [session, chemin, valeur] of alterations) {
      assert.equal(
        estSessionIntrus(alterer(session, chemin, valeur)),
        false,
        `${chemin.join('.')} = ${JSON.stringify(valeur)}`,
      );
    }
  });

  describe('avec un dindon', () => {
    function sessionsAvecDindon(): SessionIntrus[] {
      const alea = mulberry32(22);
      const surcharge = { prenoms: prenoms(6), joueurSansMot: true, dindon: true };
      const distribution = demarrer(surcharge, alea);
      const vote = enVote(surcharge, alea);
      const revelation = eliminerRole(vote, 'dindon');
      const tour2 = continuerApresRevelation(revelation, alea);
      const fin = raterLaDevinette(
        eliminerRole(enVote({ prenoms: prenoms(5), dindon: true }, alea), 'intrus'),
        alea,
      );
      return [distribution, voirMot(distribution), vote, revelation, tour2, fin];
    }

    it('se sérialise en JSON et se restaure à l’identique, dindon éliminé ou non', () => {
      for (const session of sessionsAvecDindon()) {
        const relue: unknown = JSON.parse(JSON.stringify(session));
        assert.equal(estSessionIntrus(relue), true, session.etape.phase);
        assert.deepEqual(relue, session);
      }
    });

    it('accepte le rôle dindon chez les joueurs et dans les éliminations', () => {
      const revelation = sessionsAvecDindon()[3];
      assert.equal(revelation.partie.eliminations.at(-1)?.role, 'dindon');
      assert.equal(estSessionIntrus(JSON.parse(JSON.stringify(revelation))), true);
    });

    it('rejette une élimination au rôle inconnu', () => {
      const revelation = sessionsAvecDindon()[3];
      assert.equal(
        estSessionIntrus(alterer(revelation, ['partie', 'eliminations', 0, 'role'], 'dinde')),
        false,
      );
    });
  });

  it('relit une session enregistrée avant l’arrivée du dindon, sans le champ dans sa configuration', () => {
    const stockage = creerStockageEnMemoire();
    const ancienne = JSON.parse(JSON.stringify(enVote({ joueurSansMot: true }))) as Record<
      string,
      Record<string, unknown>
    >;
    delete ancienne['configuration']['dindon'];
    assert.ok(!('dindon' in ancienne['configuration']));
    stockage.ecrire(CLE_SESSION_INTRUS, ancienne);
    const relue = stockage.lire(CLE_SESSION_INTRUS, null, estSessionOuRien);
    assert.notEqual(relue, null);
    assert.equal(relue?.configuration.dindon, undefined);
  });

  it('accepte la devinette d’un intrus éliminé, et la refuse pour un civil', () => {
    const alea = mulberry32(23);
    const devinette = continuerApresRevelation(eliminerRole(enVote({}, alea), 'intrus'), alea);
    assert.equal(devinette.etape.phase, 'devinette');
    assert.equal(estSessionIntrus(JSON.parse(JSON.stringify(devinette))), true);

    const civil = eliminerRole(enVote({}, alea), 'civil');
    const fausse = {
      ...civil,
      etape: { phase: 'devinette', joueur: civil.partie.eliminations[0].joueur },
    };
    assert.equal(estSessionIntrus(JSON.parse(JSON.stringify(fausse))), false);
  });
});
