import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { destinations, estMat, fautesDeLaDemo } from '../../../shared/ui/demo-echecs/aides-test';
import { positionsDeLaDemo, type EtapeDeDemo } from '../../../shared/ui/demo-echecs/demo';
import { POSITION_DE_DEPART } from '../../../shared/ui/demo-echecs/echiquier';
import { textesDesRegles } from '../../../shared/ui/regles/regles';
import { configuration } from '../domaine/aides-test';
import { enAlerte, formaterPendule, secondeDuBip, SEUIL_ALERTE_EN_MS } from '../domaine/temps';
import { apres, MINUTE } from '../session/aides-test';
import {
  commencer,
  constaterChute,
  declarerFin,
  demarrerSession,
  restantsA,
  toucher,
} from '../session/session';
import { demoDuJeu } from './demo';
import { exempleDePartie, reglesDuJeu, titreFin } from './libelles';

const demo = demoDuJeu();
const positions = positionsDeLaDemo(demo);
const net = (texte: string | undefined): string => (texte ?? '').replace(/\u00a0/g, ' ');
const recits = demo.etapes.map(({ texte, telephone }) => `${net(texte)} ${net(telephone)}`);

/** Le rang de la première étape dont le récit contient `mots`. */
function etapeQuiDit(mots: string): number {
  const rang = recits.findIndex((recit) => recit.includes(mots));
  assert.notEqual(rang, -1, `aucune étape ne dit « ${mots} »`);
  return rang;
}

/** « 14:52 » ou « 9,0 », en millisecondes. */
function enMillisecondes(affichage: string): number {
  const [grand, petit] = affichage.split(/[:,]/).map(Number);
  return affichage.includes(':') ? (grand * 60 + petit) * 1_000 : grand * 1_000 + petit * 100;
}

const tempsDe = ({ temps }: EtapeDeDemo) => {
  assert.ok(temps, 'chaque étape montre les deux temps');
  return temps;
};

/** Le camp dont le temps s'écoule à cette étape, ou `null`. */
const enMarche = (etape: EtapeDeDemo): 'blancs' | 'noirs' | null => {
  const { blancs, noirs } = tempsDe(etape);
  assert.ok(!(blancs.enMarche && noirs.enMarche), 'un seul temps s’écoule à la fois');
  return blancs.enMarche ? 'blancs' : noirs.enMarche ? 'noirs' : null;
};

describe('la démo de La pendule d’échecs', () => {
  it('raconte une vraie petite partie, aux coups légaux, en phrases courtes', () => {
    assert.deepEqual(fautesDeLaDemo(demo), []);
    assert.equal(demo.position, POSITION_DE_DEPART);
    assert.ok(demo.etapes.length >= 6 && demo.etapes.length <= 8, `${demo.etapes.length} étapes`);
    assert.ok(demo.etapes.filter(({ coup }) => coup !== undefined).length >= 3);
  });

  it('reprend les joueurs et les temps inégaux de l’exemple des règles', () => {
    assert.deepEqual(demo.camps, { blancs: ['Léa'], noirs: ['Bruno'] });
    const { prenoms, minutes } = configuration();
    assert.deepEqual([...demo.camps.blancs, ...demo.camps.noirs], prenoms);
    const { blancs, noirs } = tempsDe(demo.etapes[0]);
    assert.deepEqual(
      [blancs.affichage, noirs.affichage],
      minutes.map((duree) => formaterPendule(duree * MINUTE)),
    );
    assert.match(recits[0], /Léa débute : elle a 15 minutes\. Bruno n’en a que 5\./);
    assert.match(net(exempleDePartie().intro), /Léa, qui débute.*5 minutes et Léa 15 minutes/);
    assert.match(recits[0], /à côté de l’échiquier, une moitié de l’écran face à chaque joueur/);
  });

  it('montre les deux temps à chaque étape, un seul qui s’écoule, jamais avant « Commencer »', () => {
    assert.equal(enMarche(demo.etapes[0]), null);
    const depart = etapeQuiDit('On touche « Commencer »');
    assert.equal(depart, 1);
    assert.equal(demo.etapes[depart].coup, undefined);
    assert.equal(enMarche(demo.etapes[depart]), 'blancs');
    assert.match(recits[depart], /les blancs commencent, et leur temps s’écoule/);
    assert.deepEqual(demo.etapes.map(enMarche), [
      null,
      'blancs',
      'noirs',
      'noirs',
      'noirs',
      'noirs',
      null,
      null,
    ]);
  });

  it('ne décompte que le temps qui s’écoule : l’autre ne bouge pas', () => {
    // La dernière étape raconte une autre fin : elle ne suit pas la précédente.
    for (let rang = 1; rang < demo.etapes.length - 1; rang += 1) {
      const etape = demo.etapes[rang];
      const [avant, ensuite] = [tempsDe(demo.etapes[rang - 1]), tempsDe(etape)];
      for (const camp of ['blancs', 'noirs'] as const) {
        const ecart =
          enMillisecondes(avant[camp].affichage) - enMillisecondes(ensuite[camp].affichage);
        assert.ok(ecart >= 0, `étape ${rang + 1} : le temps des ${camp} remonte`);
        // Un temps arrêté avant et après n'a pu s'écouler que si son joueur vient de jouer.
        const vientDeJouer =
          etape.coup !== undefined && demo.camps[camp].includes(etape.joueur ?? '');
        if (!avant[camp].enMarche && !ensuite[camp].enMarche && !vientDeJouer) {
          assert.equal(ecart, 0, `étape ${rang + 1} : le temps des ${camp}, arrêté, a bougé`);
        }
      }
    }
  });

  it('affiche les temps que la vraie pendule afficherait, geste après geste', () => {
    // La même partie, rejouée par la session du jeu : secondes écoulées depuis « Commencer ».
    const a = (secondes: number) => apres(secondes * 1_000);
    const vus: string[][] = [];
    const voir = (session: ReturnType<typeof demarrerSession>, secondes: number): void => {
      vus.push(restantsA(session, a(secondes)).map(formaterPendule));
    };
    let session = demarrerSession(configuration());
    voir(session, 0);
    session = commencer(session, a(0));
    voir(session, 3);
    session = toucher(session, 0, a(12));
    voir(session, 13);
    // L'oubli : Bruno a joué, personne n'a touché sa moitié.
    voir(session, 37);
    // Toucher la moitié de l'autre, celle de Léa, ne fait rien.
    assert.equal(toucher(session, 0, a(37)), session);
    session = toucher(session, 1, a(52));
    session = toucher(session, 0, a(64));
    voir(session, 64);
    voir(session, 64 + 4 * 60 + 11);
    const alerte = session;
    session = constaterChute(session, a(64 + 4 * 60 + 20));
    assert.deepEqual(session.etape, { phase: 'fin', issue: { comment: 'temps', gagnant: 0 } });
    voir(session, 400);
    // L'autre fin : Bruno joue le mat à temps, et le déclare.
    const mat = declarerFin(alerte, a(64 + 4 * 60 + 16), { comment: 'mat', gagnant: 1 });
    voir(mat, 400);

    assert.deepEqual(
      demo.etapes.map((etape) => [tempsDe(etape).blancs.affichage, tempsDe(etape).noirs.affichage]),
      vus,
    );
    assert.deepEqual(vus, [
      ['15:00', '5:00'],
      ['14:57', '5:00'],
      ['14:48', '4:59'],
      ['14:48', '4:35'],
      ['14:36', '4:20'],
      ['14:36', '9,0'],
      ['14:36', '0,0'],
      ['14:36', '4,0'],
    ]);
  });

  it('fait toucher à chacun sa moitié, avec les mots des règles', () => {
    const regles = textesDesRegles(reglesDuJeu()).map(net);
    const rang = etapeQuiDit('puis touche sa moitié de l’écran');
    assert.match(recits[rang], /Son temps s’arrête, celui de Bruno part\./);
    assert.ok(regles.some((regle) => regle.includes('Ton temps s’arrête, celui de l’autre part.')));
    assert.equal(demo.etapes[rang].joueur, 'Léa');
    assert.notEqual(demo.etapes[rang].coup, undefined);
    assert.equal(enMarche(demo.etapes[rang]), 'noirs');
  });

  it('montre l’oubli classique : le coup est joué, le temps continue de s’écouler', () => {
    const rang = etapeQuiDit('continue de s’écouler');
    const etape = demo.etapes[rang];
    assert.equal(etape.joueur, 'Bruno');
    assert.notEqual(etape.coup, undefined);
    assert.equal(enMarche(etape), 'noirs');
    assert.equal(enMarche(demo.etapes[rang - 1]), 'noirs');
    assert.match(recits[rang], /ne touche pas sa moitié/);
    // « Toucher la moitié de l’autre ne fait rien » : ici, l'autre moitié est celle de Léa.
    assert.ok(
      textesDesRegles(reglesDuJeu())
        .map(net)
        .includes('Toucher la moitié de l’autre ne fait rien.'),
    );
    assert.match(recits[rang], /Toucher celle de Léa ne fait rien\./);
  });

  it('passe en alerte sous le seuil du jeu, et seulement là', () => {
    const secondes = SEUIL_ALERTE_EN_MS / 1_000;
    const rang = etapeQuiDit(`Sous ${secondes} secondes`);
    assert.match(recits[rang], /son temps passe en rouge/);
    assert.match(recits[rang], /Si les sons sont activés, le téléphone bipe à chaque seconde\./);
    demo.etapes.forEach((etape, autre) => {
      const { blancs, noirs } = tempsDe(etape);
      assert.equal(blancs.alerte, false);
      assert.equal(noirs.alerte, autre === rang, `étape ${autre + 1}`);
    });
    const restant = enMillisecondes(tempsDe(demo.etapes[rang]).noirs.affichage);
    assert.ok(enAlerte(restant));
    assert.notEqual(secondeDuBip(restant), null);
    assert.equal(enMarche(demo.etapes[rang]), 'noirs');
  });

  it('fait perdre au temps celui qui allait faire mat', () => {
    const rang = etapeQuiDit('tombe à zéro');
    assert.match(recits[rang], /Bruno a perdu, même s’il allait gagner\./);
    assert.ok(recits[rang].includes(`« ${titreFin('temps', 'Léa')} »`));
    assert.equal(tempsDe(demo.etapes[rang]).noirs.affichage, formaterPendule(0));
    assert.equal(demo.etapes[rang].coup, undefined);
    // Le mat était là, à portée de dame, avant la chute.
    const [dame, arrivee] = demo.etapes.at(-1)!.coup!;
    assert.ok(destinations(positions[rang - 1], dame).includes(arrivee));
    assert.deepEqual(demo.etapes[rang - 1].cases, [dame, arrivee]);
  });

  it('finit par l’autre fin : le mat, « Fin de partie », puis le prénom du vainqueur', () => {
    const derniere = demo.etapes.at(-1)!;
    const recit = recits.at(-1)!;
    assert.ok(estMat(positions.at(-1)!, 'blancs'));
    assert.equal(derniere.joueur, 'Bruno');
    assert.match(recit, /^Autre fin : /);
    assert.match(
      recit,
      /Mat ou abandon : on touche « Fin de partie », puis le prénom du vainqueur\./,
    );
    assert.match(recit, /On touche « Bruno »\. Le téléphone affiche : « Bruno gagne »\./);
    assert.ok(recit.includes(`« ${titreFin('mat', 'Bruno')} »`));
    assert.ok(
      textesDesRegles(reglesDuJeu())
        .map(net)
        .includes('Mat ou abandon : touchez « Fin de partie », puis le prénom du vainqueur.'),
    );
  });
});
