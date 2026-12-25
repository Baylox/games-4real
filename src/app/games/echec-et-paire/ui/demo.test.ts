import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fautesDeLaDemo } from '../../../shared/ui/demo-echecs/aides-test';
import { positionsDeLaDemo } from '../../../shared/ui/demo-echecs/demo';
import { avecInsecables } from '../../../shared/ui/regles/regles';
import {
  accuser,
  nouveauDuel,
  paireAdverseDeduite,
  peutAccuser,
  prendre,
  type Duel,
} from '../domaine/duel';
import type { Joueur, Piece } from '../domaine/types';
import { consigneDuTour, texteAnnonce, titreFin } from './libelles';
import { demoDuJeu } from './demo';

const PRENOMS = ['Léa', 'Bruno'];
const demo = demoDuJeu();
const net = (texte: string): string => texte.replace(/\u00a0/g, ' ');

describe('la démo d’Échec et paire', () => {
  it('ne montre que des coups légaux, en phrases courtes', () => {
    assert.deepEqual(fautesDeLaDemo(demo), []);
  });

  it('annonce ce que le jeu annoncerait, prise après prise', () => {
    const positions = positionsDeLaDemo(demo);
    let duel: Duel = nouveauDuel(['tour', 'fou']);
    const effets: string[] = [];
    demo.etapes.forEach(({ joueur, coup, telephone = '', texte }, rang) => {
      const id = PRENOMS.indexOf(joueur ?? '') as Joueur;
      const prise = coup && rang > 0 ? positions[rang - 1][coup[1]]?.type : undefined;
      if (prise !== undefined && prise !== 'pion') {
        const suite = prendre(duel, id, prise as Piece);
        duel = suite.duel;
        effets.push(suite.effet);
        const annonce =
          suite.effet === 'paire-prise'
            ? titreFin('paire', PRENOMS[id])
            : texteAnnonce({ joueur: id, effet: suite.effet }, PRENOMS);
        assert.ok(telephone.includes(annonce), `étape ${rang + 1} : ${annonce}`);
      } else if (texte.includes('J’accuse')) {
        assert.ok(peutAccuser(duel, id));
        const suite = accuser(duel, id, 'tour');
        duel = suite.duel;
        effets.push(suite.effet);
        assert.ok(
          telephone.includes(texteAnnonce({ joueur: id, effet: suite.effet }, PRENOMS)),
          `étape ${rang + 1}`,
        );
      } else if (telephone.includes('J’accuse')) {
        assert.ok(paireAdverseDeduite(duel, id));
        assert.ok(!peutAccuser(duel, id));
        assert.ok(telephone.includes(avecInsecables(consigneDuTour(true))));
        effets.push('deduite');
      }
    });
    assert.deepEqual(effets, [
      'rate',
      'rate',
      'rate',
      'deduite',
      'bien-vu',
      'touche',
      'paire-prise',
    ]);
  });

  it('montre les deux paires, marquées sur l’échiquier', () => {
    const marquees = Object.values(positionsDeLaDemo(demo)[0]).filter((piece) => piece.marquee);
    assert.deepEqual(marquees.map(({ camp, type }) => `${type} ${camp}`).sort(), [
      'fou noirs',
      'fou noirs',
      'tour blancs',
      'tour blancs',
    ]);
    const secrets = demo.etapes.map(({ secrets }) => [secrets?.blancs, secrets?.noirs]);
    assert.match(net(secrets[0][0]!), /les tours/);
    assert.match(net(secrets[0][1]!), /les fous/);
    assert.match(secrets.at(-1)![0]!, /fragile/);
  });

  it('dit pourquoi l’un peut accuser et l’autre plus', () => {
    const textes = demo.etapes.map(({ texte }) => texte).join(' ');
    assert.match(textes, /doute est permis/);
    assert.match(textes, /plus le droit d’accuser/);
    assert.match(textes, /les deux fous/);
  });
});
