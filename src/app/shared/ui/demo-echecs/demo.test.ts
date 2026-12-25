import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { destinations, enEchec, estMat, fautesDeLaDemo } from './aides-test';
import { POSITION_DE_DEPART, deplacer, lirePosition, type Case } from './echiquier';
import {
  decrireLeCoup,
  decrireLaPosition,
  decrireLesTemps,
  ecrireDemo,
  positionsDeLaDemo,
} from './demo';

const net = (texte: string): string => texte.replace(/\u00a0/g, ' ');

const DEMO = ecrireDemo({
  camps: { blancs: ['Léa'], noirs: ['Bruno'] },
  position: POSITION_DE_DEPART,
  marquees: ['g1'],
  etapes: [
    { joueur: null, texte: 'Prêts ?' },
    { joueur: 'Léa', coup: ['e2', 'e4'], texte: 'Un pion avance.' },
    { joueur: 'Bruno', coup: ['d7', 'd5'], texte: 'Un autre.' },
    { joueur: 'Léa', coup: ['e4', 'd5'], texte: 'Prise.', telephone: 'Il dit : rien.' },
  ],
});

describe('lirePosition', () => {
  it('lit la position de départ', () => {
    const position = lirePosition(POSITION_DE_DEPART);
    assert.equal(Object.keys(position).length, 32);
    assert.deepEqual(position.e1, { type: 'roi', camp: 'blancs' });
    assert.deepEqual(position.d8, { type: 'dame', camp: 'noirs' });
    assert.equal(position.e4, undefined);
  });

  it('refuse une position mal écrite', () => {
    for (const fautive of ['8/8', 'x7/8/8/8/8/8/8/8', '9/8/8/8/8/8/8/8', '7/8/8/8/8/8/8/8']) {
      assert.throws(() => lirePosition(fautive), fautive);
    }
  });
});

describe('deplacer', () => {
  it('vide le départ, occupe l’arrivée et garde la position d’avant intacte', () => {
    const avant = lirePosition(POSITION_DE_DEPART);
    const apres = deplacer(avant, 'e2', 'e4');
    assert.equal(apres.e2, undefined);
    assert.equal(apres.e4?.type, 'pion');
    assert.equal(avant.e2?.type, 'pion');
  });

  it('refuse une case vide', () => {
    assert.throws(() => deplacer(lirePosition(POSITION_DE_DEPART), 'e4', 'e5'));
  });
});

describe('une démo', () => {
  it('donne la position après chaque étape, la même quand rien ne bouge', () => {
    const positions = positionsDeLaDemo(DEMO);
    assert.equal(positions.length, 4);
    assert.equal(positions[0].e2?.type, 'pion');
    assert.equal(positions[3].d5?.camp, 'blancs');
    assert.equal(Object.keys(positions[3]).length, 31);
  });

  it('garde la marque d’une pièce qui bouge', () => {
    const positions = positionsDeLaDemo({
      ...DEMO,
      etapes: [{ joueur: 'Léa', coup: ['g1', 'f3'], texte: '' }],
    });
    assert.equal(positions[0].f3?.marquee, true);
  });

  it('refuse une marque sur une case vide', () => {
    assert.throws(() => positionsDeLaDemo({ ...DEMO, marquees: ['e5'] }));
  });

  it('pose les espaces insécables', () => {
    assert.equal(DEMO.etapes[0].texte, 'Prêts\u00a0?');
    assert.equal(DEMO.etapes[3].telephone, 'Il dit\u00a0: rien.');
  });

  it('décrit chaque coup en toutes lettres', () => {
    assert.equal(net(decrireLeCoup(DEMO, 0)), 'Échiquier. Aucune pièce ne bouge.');
    assert.equal(net(decrireLeCoup(DEMO, 1)), 'Échiquier. Le pion blanc va de e2 à e4.');
    assert.equal(
      net(decrireLeCoup(DEMO, 3)),
      'Échiquier. Le pion blanc va de e4 à d5 et prend le pion noir.',
    );
  });

  it('accorde la dame et la tour', () => {
    const demo = {
      ...DEMO,
      position: 'r3k3/8/8/8/8/8/8/Q3K3',
      marquees: [],
      etapes: [{ joueur: 'Léa', coup: ['a1', 'a8'], texte: '' }],
    } as const;
    assert.equal(
      decrireLeCoup(demo, 0),
      'Échiquier. La dame blanche va de a1 à a8 et prend la tour noire.',
    );
  });

  it('décrit la position, camp par camp', () => {
    assert.equal(
      net(decrireLaPosition(lirePosition('r3k3/8/8/8/8/8/4P3/Q3K3'))),
      'Blancs : roi e1, dame a1, pion e2. Noirs : roi e8, tour a8.',
    );
  });
});

describe('les temps d’une démo', () => {
  const arrete = (affichage: string) => ({ affichage, enMarche: false, alerte: false });
  const AVEC_TEMPS = ecrireDemo({
    ...DEMO,
    etapes: [
      { joueur: null, texte: 'Prêts ?', temps: { blancs: arrete('15:00'), noirs: arrete('5:00') } },
      {
        joueur: 'Léa',
        texte: 'Le temps de Léa part.',
        temps: {
          blancs: { affichage: '14:52', enMarche: true, alerte: false },
          noirs: arrete('5:00'),
        },
      },
      {
        joueur: 'Bruno',
        texte: 'Bruno traîne.',
        temps: {
          blancs: arrete('14:50'),
          noirs: { affichage: '9,0', enMarche: true, alerte: true },
        },
      },
    ],
  });

  it('restent tels que la démo les donne', () => {
    assert.deepEqual(AVEC_TEMPS.etapes[1].temps?.blancs, {
      affichage: '14:52',
      enMarche: true,
      alerte: false,
    });
  });

  it('se disent en toutes lettres : lequel s’écoule, lequel est en alerte', () => {
    const dits = AVEC_TEMPS.etapes.map((etape) => decrireLesTemps(etape));
    assert.deepEqual(
      dits.map((dit) => net(dit ?? '')),
      [
        'Temps des blancs : 15:00, arrêté. Temps des noirs : 5:00, arrêté.',
        'Temps des blancs : 14:52, il s’écoule. Temps des noirs : 5:00, arrêté.',
        'Temps des blancs : 14:50, arrêté. Temps des noirs : 9,0, il s’écoule, en alerte.',
      ],
    );
    assert.match(dits[0]!, /blancs\u00a0: /);
  });

  it('ne se disent pas quand la démo n’en montre pas', () => {
    assert.deepEqual(
      DEMO.etapes.map((etape) => decrireLesTemps(etape)),
      [null, null, null, null],
    );
  });
});

describe('l’arbitre des démos', () => {
  const depart = lirePosition(POSITION_DE_DEPART);
  const vers = (nom: Case, position = depart): Case[] => destinations(position, nom).sort();

  it('connaît la marche des pièces', () => {
    assert.deepEqual(vers('g1'), ['f3', 'h3']);
    assert.deepEqual(vers('e2'), ['e3', 'e4']);
    for (const coincee of ['a1', 'c1', 'd1', 'e1'] as const) {
      assert.deepEqual(vers(coincee), []);
    }
    const ouverte = lirePosition('4k3/8/8/1p6/8/3B4/8/4K2R');
    assert.deepEqual(
      vers('d3', ouverte),
      ['b1', 'b5', 'c2', 'c4', 'e2', 'e4', 'f1', 'f5', 'g6', 'h7'].sort(),
    );
    assert.deepEqual(vers('b5', ouverte), ['b4']);
    assert.equal(vers('h1', ouverte).length, 9);
  });

  it('voit l’échec et le mat', () => {
    const echec = lirePosition('4k3/8/8/8/8/8/8/K3R3');
    assert.ok(enEchec(echec, 'noirs'));
    assert.ok(!enEchec(echec, 'blancs'));
    assert.ok(!estMat(echec, 'noirs'));
    assert.ok(estMat(lirePosition('4k2R/R7/8/8/8/8/8/K7'), 'noirs'));
  });

  it('laisse passer une démo juste et relève chaque faute', () => {
    assert.deepEqual(fautesDeLaDemo(DEMO), []);
    const fautes = (etapes: typeof DEMO.etapes): string =>
      fautesDeLaDemo({ ...DEMO, etapes }).join();
    assert.match(fautes([{ joueur: 'Bruno', texte: '' }]), /hors de son tour/);
    assert.match(fautes([{ joueur: 'Léa', coup: ['e7', 'e5'], texte: '' }]), /n’est pas une pièce/);
    assert.match(fautes([{ joueur: 'Léa', coup: ['a1', 'a3'], texte: '' }]), /ne va pas en a3/);
    assert.match(
      fautesDeLaDemo({
        ...DEMO,
        position: '4r2k/8/8/8/8/8/4R3/4K3',
        marquees: [],
        etapes: [{ joueur: 'Léa', coup: ['e2', 'd2'], texte: '' }],
      }).join(),
      /le roi reste en prise/,
    );
  });
});
