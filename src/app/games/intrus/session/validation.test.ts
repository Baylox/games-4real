import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cleStockee, creerStockage, creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { mulberry32 } from '../domaine/aides-test';
import { CLE_SESSION_INTRUS } from './cles';
import { continuerApresRevelation, voirMot } from './session';
import { estSessionIntrus } from './validation';
import { demarrer, distribuerTout, eliminerRole, enVote } from './aides-test';
import type { SessionIntrus } from './types';

const estSessionOuRien = (valeur: unknown): valeur is SessionIntrus | null =>
  valeur === null || estSessionIntrus(valeur);

function sessionsDeChaquePhase(): SessionIntrus[] {
  const alea = mulberry32(21);
  const distribution = demarrer({ joueurSansMot: true }, alea);
  const vote = enVote({ joueurSansMot: true }, alea);
  const revelation = eliminerRole(vote, 'sans-mot');
  const devinette = continuerApresRevelation(revelation, alea);
  const fin = continuerApresRevelation(eliminerRole(enVote({}, alea), 'intrus'), alea);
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
    const fin = continuerApresRevelation(eliminerRole(enVote(), 'intrus'), mulberry32(1));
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
    ];
    for (const [session, chemin, valeur] of alterations) {
      assert.equal(
        estSessionIntrus(alterer(session, chemin, valeur)),
        false,
        `${chemin.join('.')} = ${JSON.stringify(valeur)}`,
      );
    }
  });
});
