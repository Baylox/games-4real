import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { accorderCouleurs } from '../../../core/joueurs/couleurs';
import { teinteDuPrenom, type TeinteDuPrenom } from '../../../shared/ui/teintes';
import { figer, horlogeFigee, mulberry32, prenoms } from '../domaine/aides-test';
import {
  allumer,
  demarrer,
  exploser,
  heureExplosion,
  jouerJusquALaFin,
  suivante,
} from '../session/aides-test';
import { passerLeTelephone } from '../session/session';
import type { SessionBombe } from '../session/types';
import { vueDeLaPartie as vueAvecLesTeintes, type VuePartie } from './vue-partie';

/** Chacun garde la couleur reçue à son inscription, dans l'ordre des prénoms de test. */
const COULEURS = accorderCouleurs(prenoms(12), []);
const teinteDe: TeinteDuPrenom = (prenom) => teinteDuPrenom(COULEURS, prenom);
const vueDeLaPartie = (session: SessionBombe): VuePartie => vueAvecLesTeintes(session, teinteDe);

function passer(session: SessionBombe): SessionBombe {
  return figer(passerLeTelephone(session, mulberry32(5), horlogeFigee(session.dernierGeste + 600)));
}

/** La même manche, avec une autre heure d'explosion et un autre dernier geste. */
function avecAutreHeure(session: SessionBombe, heure: number, dernierGeste: number): SessionBombe {
  return { ...session, dernierGeste, etape: { phase: 'meche', heureExplosion: heure } };
}

describe('vueDeLaPartie', () => {
  it('au passage, nomme le joueur qui commence sans dévoiler le thème', () => {
    const session = demarrer({ prenoms: prenoms(4), manches: 5 });
    const vue = vueDeLaPartie(session);

    assert.deepEqual(vue, {
      phase: 'passage',
      manche: 1,
      manches: 5,
      joueur: { id: 0, prenom: 'Alice', teinte: 'or' },
      explosive: false,
    });
    assert.ok(!JSON.stringify(vue).includes(session.theme));
  });

  it('mèche allumée, donne le thème, le joueur en cours et le suivant', () => {
    const session = passer(allumer(demarrer({ prenoms: prenoms(4), manches: 5 })));

    assert.deepEqual(vueDeLaPartie(session), {
      phase: 'meche',
      manche: 1,
      manches: 5,
      theme: session.theme,
      joueur: { id: 1, prenom: 'Bruno', teinte: 'griotte' },
      suivant: { id: 2, prenom: 'Chloé', teinte: 'sapin' },
      demiTour: false,
    });
  });

  it('pendant la mèche, annonce le demi-tour et celui à qui rendre le téléphone', () => {
    const meche = allumer(demarrer({ prenoms: prenoms(4), manches: 5, demiTour: true }));
    const session = figer(
      passerLeTelephone(meche, () => 0, horlogeFigee(meche.dernierGeste + 600)),
    );

    const vue = vueDeLaPartie(session);
    assert.equal(vue.phase, 'meche');
    assert.equal(vue.phase === 'meche' && vue.demiTour, true);
    assert.equal(vue.phase === 'meche' && vue.joueur.prenom, 'Bruno');
    assert.equal(vue.phase === 'meche' && vue.suivant.prenom, 'Alice');
  });

  it('donne à chacun la teinte de son prénom, et non de sa place dans la partie', () => {
    const session = passer(allumer(demarrer({ prenoms: ['Alice', 'Chloé', 'David'] })));

    const vue = vueDeLaPartie(session);
    assert.equal(vue.phase, 'meche');
    assert.deepEqual(vue.phase === 'meche' && [vue.joueur.teinte, vue.suivant.teinte], [
      'sapin',
      'givre',
    ]);
  });

  it('annonce le premier joueur comme suivant du dernier de la tablée', () => {
    const session = passer(passer(passer(allumer(demarrer({ prenoms: prenoms(4) })))));
    const vue = vueDeLaPartie(session);

    assert.equal(vue.phase, 'meche');
    assert.equal(vue.phase === 'meche' && vue.joueur.prenom, 'David');
    assert.equal(vue.phase === 'meche' && vue.suivant.prenom, 'Alice');
  });

  it('ne laisse rien passer du temps restant : même vue à 1 seconde et à 50 secondes de l’explosion', () => {
    const meche = allumer(demarrer());
    const maintenant = meche.dernierGeste;
    const presque = avecAutreHeure(meche, maintenant + 1_000, maintenant - 40_000);
    const loin = avecAutreHeure(meche, maintenant + 50_000, maintenant);

    assert.deepEqual(vueDeLaPartie(presque), vueDeLaPartie(loin));
  });

  it('ne contient ni l’heure de l’explosion ni celle du dernier geste', () => {
    const meche = allumer(demarrer());
    const vue = JSON.stringify(vueDeLaPartie(meche));

    assert.ok(!vue.includes(String(heureExplosion(meche))));
    assert.ok(!vue.includes(String(meche.dernierGeste)));
    assert.doesNotMatch(vue, /\d{6,}/);
  });

  it('ne dit rien de la mèche choisie : même vue avec la mèche courte ou la normale', () => {
    for (const fabriquer of [
      (session: SessionBombe) => session,
      allumer,
      (session: SessionBombe) => exploser(allumer(session)),
    ]) {
      const courte = fabriquer(demarrer({ meche: 'courte' }));
      const normale = fabriquer(demarrer({ meche: 'normale' }));
      const vue = JSON.stringify(vueDeLaPartie(courte));

      assert.deepEqual(vueDeLaPartie(courte), vueDeLaPartie(normale));
      assert.doesNotMatch(vue, /courte|normale|"meche":|\d{6,}/);
    }
  });

  it('à l’explosion, désigne le perdant, ceux qui marquent et la suite', () => {
    const session = exploser(passer(allumer(demarrer({ prenoms: prenoms(3), manches: 3 }))));

    assert.deepEqual(vueDeLaPartie(session), {
      phase: 'explosion',
      manche: 1,
      manches: 3,
      perdant: { id: 1, prenom: 'Bruno', teinte: 'griotte' },
      gagnants: [
        { id: 0, prenom: 'Alice', teinte: 'or' },
        { id: 2, prenom: 'Chloé', teinte: 'sapin' },
      ],
      points: 1,
      derniere: false,
    });
  });

  it('signale la dernière manche à l’explosion', () => {
    // Alice, puis Bruno, puis Chloé : David finit seul en tête.
    let session = demarrer({ manches: 3 });
    session = suivante(exploser(allumer(session)));
    session = suivante(exploser(passer(allumer(session))));
    const vue = vueDeLaPartie(exploser(passer(allumer(session))));

    assert.equal(vue.phase === 'explosion' && vue.derniere, true);
  });

  it('à la fin, classe les joueurs par points, puis dans l’ordre de la tablée', () => {
    // Alice, Bruno puis Chloé gardent chacun la bombe une fois : David gagne sans départage.
    let session = demarrer({ prenoms: prenoms(4), manches: 3 });
    session = suivante(exploser(allumer(session)));
    session = suivante(exploser(passer(allumer(session))));
    const vue = vueDeLaPartie(suivante(exploser(passer(allumer(session)))));

    assert.ok(vue.phase === 'fin');
    assert.equal(vue.departages, 0);
    assert.deepEqual(
      vue.joueurs.map((joueur) => [joueur.prenom, joueur.points]),
      [
        ['David', 3],
        ['Alice', 2],
        ['Bruno', 2],
        ['Chloé', 2],
      ],
    );
  });

  it('à la fin, décrit chaque joueur et nomme le gagnant du départage en tête', () => {
    // Alice garde la bombe à chaque manche, puis Bruno au départage : Chloé gagne.
    const vue = vueDeLaPartie(jouerJusquALaFin(demarrer({ prenoms: prenoms(3), manches: 3 })));

    assert.deepEqual(vue, {
      phase: 'fin',
      manches: 3,
      departages: 1,
      joueurs: [
        { id: 2, prenom: 'Chloé', teinte: 'sapin', explosions: 0, points: 3, gagnant: true },
        { id: 1, prenom: 'Bruno', teinte: 'griotte', explosions: 0, points: 3, gagnant: false },
        { id: 0, prenom: 'Alice', teinte: 'or', explosions: 3, points: 0, gagnant: false },
      ],
      gagnants: ['Chloé'],
    });
  });

  it('à la fin, place le gagnant du départage avant les autres ex æquo', () => {
    // Chloé garde la bombe aux trois manches ; au départage, elle explose chez Alice : Bruno gagne.
    let session = demarrer({ prenoms: prenoms(3), manches: 3 });
    session = suivante(exploser(passer(passer(allumer(session)))));
    session = suivante(exploser(allumer(session)));
    session = suivante(exploser(allumer(session)));
    const vue = vueDeLaPartie(suivante(exploser(allumer(session))));

    assert.ok(vue.phase === 'fin');
    assert.equal(vue.departages, 1);
    assert.deepEqual(vue.gagnants, ['Bruno']);
    assert.deepEqual(
      vue.joueurs.map((joueur) => [joueur.prenom, joueur.points]),
      [
        ['Bruno', 3],
        ['Alice', 3],
        ['Chloé', 0],
      ],
    );
  });

  describe('départage', () => {
    /** Alice garde la bombe aux trois manches : Bruno, Chloé et David finissent ex æquo. */
    function derniereManche(): SessionBombe {
      let session = demarrer({ prenoms: prenoms(4), manches: 3 });
      for (let manche = 1; manche < 3; manche++) {
        session = suivante(exploser(allumer(session)));
      }
      return exploser(allumer(session));
    }

    it('annonce les ex æquo à l’explosion de la dernière manche', () => {
      const vue = vueDeLaPartie(derniereManche());

      assert.equal(vue.phase, 'explosion');
      assert.ok(vue.phase === 'explosion');
      assert.deepEqual(vue.exAequo, ['Bruno', 'Chloé', 'David']);
      assert.equal(vue.derniere, false);
      assert.equal(vue.departage, undefined);
    });

    it('nomme les joueurs du départage au passage et pendant la mèche', () => {
      const passage = suivante(derniereManche());
      const vuePassage = vueDeLaPartie(passage);
      const vueMeche = vueDeLaPartie(passer(allumer(passage)));

      assert.ok(vuePassage.phase === 'passage');
      assert.deepEqual(vuePassage.departage, ['Bruno', 'Chloé', 'David']);
      assert.equal(vuePassage.joueur.prenom, 'Bruno');
      assert.ok(vueMeche.phase === 'meche');
      assert.deepEqual(vueMeche.departage, ['Bruno', 'Chloé', 'David']);
      assert.equal(vueMeche.joueur.prenom, 'Chloé');
      assert.equal(vueMeche.suivant.prenom, 'David');
    });

    it('à l’explosion du départage, dit qui reste en lice, sans points', () => {
      const vue = vueDeLaPartie(exploser(passer(allumer(suivante(derniereManche())))));

      assert.ok(vue.phase === 'explosion');
      assert.equal(vue.perdant.prenom, 'Chloé');
      assert.deepEqual(vue.departage, ['Bruno', 'David']);
      assert.equal(vue.points, 0);
      assert.equal(vue.derniere, false);
      assert.equal(vue.exAequo, undefined);
    });

    it('n’ajoute rien aux écrans d’une partie sans départage', () => {
      const vue = vueDeLaPartie(demarrer({ prenoms: prenoms(4), manches: 3 }));

      assert.ok(vue.phase === 'passage');
      assert.equal('departage' in vue, false);
    });
  });

  it('au passage de la dernière manche, annonce qu’elle est explosive si l’option est cochée', () => {
    const passages = (derniereMancheExplosive: boolean): boolean[] => {
      let session = demarrer({ manches: 3, derniereMancheExplosive });
      const annonces: boolean[] = [];
      while (session.etape.phase !== 'fin' && session.departage === undefined) {
        const vue = vueDeLaPartie(session);
        annonces.push(vue.phase === 'passage' && vue.explosive);
        session = suivante(exploser(allumer(session)));
      }
      return annonces;
    };

    assert.deepEqual(passages(true), [false, false, true]);
    assert.deepEqual(passages(false), [false, false, false]);
  });

  it('à l’explosion de la dernière manche explosive, donne 2 points à chaque épargné', () => {
    let session = demarrer({ manches: 3, derniereMancheExplosive: true });
    session = suivante(exploser(allumer(session)));
    session = suivante(exploser(allumer(session)));
    const vue = vueDeLaPartie(exploser(allumer(session)));

    assert.equal(vue.phase === 'explosion' && vue.points, 2);
  });
});
