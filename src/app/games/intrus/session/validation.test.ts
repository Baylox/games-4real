import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cleStockee, creerStockage, creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { horlogeFigee, mulberry32, prenoms } from '../domaine/aides-test';
import { CLE_SESSION_INTRUS } from './cles';
import {
  arriverSurLEcran,
  continuerApresRevelation,
  eliminer,
  direLaReponse,
  voirMot,
} from './session';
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

  it('accepte une devinette dont la réponse est dite, et refuse toute autre valeur', () => {
    const alea = mulberry32(23);
    const devinette = continuerApresRevelation(eliminerRole(enVote({}, alea), 'intrus'), alea);
    const dite = direLaReponse(devinette);
    assert.equal(estSessionIntrus(JSON.parse(JSON.stringify(dite))), true);

    for (const reponseDite of [42, null, false, 'oui']) {
      assert.equal(
        estSessionIntrus(alterer(dite, ['etape', 'reponseDite'], reponseDite)),
        false,
        JSON.stringify(reponseDite),
      );
    }
  });

  it('accepte la réponse écrite d’une ancienne version, et refuse une réponse qui n’est pas un mot', () => {
    const alea = mulberry32(23);
    const devinette = continuerApresRevelation(eliminerRole(enVote({}, alea), 'intrus'), alea);
    assert.equal(estSessionIntrus(alterer(devinette, ['etape', 'reponse'], 'Cornichon')), true);

    for (const reponse of [42, null, true, ['Cornichon'], '', '   ']) {
      assert.equal(
        estSessionIntrus(alterer(devinette, ['etape', 'reponse'], reponse)),
        false,
        JSON.stringify(reponse),
      );
    }
  });
});

describe('persistance de la contrainte du tour', () => {
  const indices = (): SessionIntrus =>
    distribuerTout(demarrer({ contrainteDuTour: true }, mulberry32(22)), mulberry32(23));

  it('se restaure avec la contrainte tirée', () => {
    const session = indices();
    const relue: unknown = JSON.parse(JSON.stringify(session));

    assert.equal(estSessionIntrus(relue), true);
    assert.deepEqual(relue, session);
  });

  it('accepte une session enregistrée avant l’arrivée de la variante', () => {
    const ancienne = distribuerTout(demarrer());

    assert.equal('contrainteDuTour' in ancienne.configuration, false);
    assert.equal('contraintes' in ancienne, false);
    assert.equal(estSessionIntrus(JSON.parse(JSON.stringify(ancienne))), true);
  });

  it('refuse un réglage de variante qui n’est pas un booléen', () => {
    assert.equal(
      estSessionIntrus(alterer(indices(), ['configuration', 'contrainteDuTour'], 'oui')),
      false,
    );
  });

  it('refuse une contrainte inconnue', () => {
    assert.equal(estSessionIntrus(alterer(indices(), ['contraintes'], ['inconnue'])), false);
    assert.equal(estSessionIntrus(alterer(indices(), ['contraintes'], 'verbe')), false);
  });

  it('refuse des indices sans contrainte quand la variante est choisie', () => {
    assert.equal(estSessionIntrus(alterer(indices(), ['contraintes'], [])), false);
  });
});

describe('persistance de « L’intrus le sait »', () => {
  it('se restaure avec l’option cochée', () => {
    const session = distribuerTout(demarrer({ intrusLeSait: true }, mulberry32(22)));
    const relue: unknown = JSON.parse(JSON.stringify(session));

    assert.equal(estSessionIntrus(relue), true);
    assert.deepEqual(relue, session);
  });

  it('accepte une session enregistrée avant l’arrivée de l’option', () => {
    const ancienne = demarrer();

    assert.equal('intrusLeSait' in ancienne.configuration, false);
    assert.equal(estSessionIntrus(JSON.parse(JSON.stringify(ancienne))), true);
  });

  it('refuse un réglage qui n’est pas un booléen', () => {
    assert.equal(
      estSessionIntrus(alterer(demarrer(), ['configuration', 'intrusLeSait'], 'oui')),
      false,
    );
  });
});

describe('persistance du minuteur de discussion', () => {
  const DEBUT = 1_700_000_000_000;
  const vote = (): SessionIntrus =>
    enVote({ minuteurDiscussion: 2 }, mulberry32(24), horlogeFigee(DEBUT));

  it('se restaure avec l’heure de fin de la discussion', () => {
    const session = vote();
    const relue: unknown = JSON.parse(JSON.stringify(session));

    assert.equal(estSessionIntrus(relue), true);
    assert.deepEqual(relue, session);
  });

  it('accepte une session enregistrée avant l’arrivée du minuteur', () => {
    const ancienne = enVote();

    assert.equal('minuteurDiscussion' in ancienne.configuration, false);
    assert.equal('finDiscussion' in ancienne.etape, false);
    assert.equal(estSessionIntrus(JSON.parse(JSON.stringify(ancienne))), true);
  });

  it('accepte le réglage à toutes les phases de la partie', () => {
    const alea = mulberry32(25);
    const distribution = demarrer({ minuteurDiscussion: 1 }, alea);
    const indices = distribuerTout(distribution, alea);
    const revelation = eliminerRole(vote(), 'civil');

    for (const session of [distribution, indices, revelation]) {
      assert.equal(
        estSessionIntrus(JSON.parse(JSON.stringify(session))),
        true,
        session.etape.phase,
      );
    }
  });

  it('refuse une durée qui n’est pas proposée', () => {
    for (const duree of [0, 4, 1.5, '2', true]) {
      assert.equal(
        estSessionIntrus(alterer(vote(), ['configuration', 'minuteurDiscussion'], duree)),
        false,
        String(duree),
      );
    }
  });

  it('refuse une heure de fin qui n’est pas un nombre entier', () => {
    for (const fin of ['demain', 12.5, null, true]) {
      assert.equal(
        estSessionIntrus(alterer(vote(), ['etape', 'finDiscussion'], fin)),
        false,
        String(fin),
      );
    }
  });

  it('refuse un vote sans heure de fin quand le minuteur est choisi', () => {
    assert.equal(estSessionIntrus(alterer(vote(), ['etape'], { phase: 'vote' })), false);
  });

  it('refuse une heure de fin quand le minuteur n’est pas choisi', () => {
    assert.equal(estSessionIntrus(alterer(enVote(), ['etape', 'finDiscussion'], DEBUT)), false);
  });
});

describe('persistance des inséparables', () => {
  const CONFIGURATION = { prenoms: prenoms(6), inseparables: true } as const;

  const lies = (session: SessionIntrus): number[] =>
    session.partie.joueurs
      .filter((joueur) => joueur.inseparable !== undefined)
      .map((joueur) => joueur.id);

  const seuls = (session: SessionIntrus): number[] =>
    session.partie.joueurs
      .filter((joueur) => joueur.role === 'civil' && joueur.inseparable === undefined)
      .map((joueur) => joueur.id);

  function sessions(): SessionIntrus[] {
    const alea = mulberry32(26);
    const distribution = demarrer(CONFIGURATION, alea);
    const indices = distribuerTout(distribution, alea);
    const vote = enVote(CONFIGURATION, alea);
    const revelation = eliminer(vote, lies(vote)[0]);
    const tour2 = continuerApresRevelation(revelation, alea);
    const fin = raterLaDevinette(eliminerRole(enVote(CONFIGURATION, alea), 'intrus'), alea);
    return [distribution, indices, vote, revelation, tour2, fin];
  }

  it('se sérialise en JSON et se restaure à l’identique, à chaque phase', () => {
    for (const session of sessions()) {
      const relue: unknown = JSON.parse(JSON.stringify(session));
      assert.equal(estSessionIntrus(relue), true, session.etape.phase);
      assert.deepEqual(relue, session);
    }
  });

  it('accepte une session enregistrée avant l’arrivée des inséparables', () => {
    const alea = mulberry32(27);
    const vote = enVote({ prenoms: prenoms(6) }, alea);
    const anciennes = [vote, eliminerRole(vote, 'civil')];

    for (const ancienne of anciennes) {
      assert.equal('inseparables' in ancienne.configuration, false);
      assert.equal(
        ancienne.partie.joueurs.some((joueur) => 'inseparable' in joueur),
        false,
      );
      assert.equal(
        ancienne.partie.eliminations.some((elimination) => 'emporte' in elimination),
        false,
      );
      assert.equal(estSessionIntrus(JSON.parse(JSON.stringify(ancienne))), true);
    }
  });

  it('refuse un réglage qui n’est pas un booléen', () => {
    const [session] = sessions();
    assert.equal(
      estSessionIntrus(alterer(session, ['configuration', 'inseparables'], 'oui')),
      false,
    );
  });

  it('refuse un lien qui n’est pas réciproque', () => {
    const [session] = sessions();
    const [premier] = lies(session);
    const [tiers] = seuls(session);
    assert.equal(
      estSessionIntrus(alterer(session, ['partie', 'joueurs', premier, 'inseparable'], tiers)),
      false,
    );
    assert.equal(
      estSessionIntrus(alterer(session, ['partie', 'joueurs', premier, 'inseparable'], undefined)),
      false,
    );
  });

  it('refuse un lien vers un joueur absent, vers soi-même ou qui n’est pas un numéro de joueur', () => {
    const [session] = sessions();
    const [premier] = lies(session);
    for (const valeur of [6, -1, 1.5, '1', null, premier]) {
      assert.equal(
        estSessionIntrus(alterer(session, ['partie', 'joueurs', premier, 'inseparable'], valeur)),
        false,
        String(valeur),
      );
    }
  });

  it('refuse un lien avec un joueur qui n’est pas un civil', () => {
    const [session] = sessions();
    const [premier, second] = lies(session);
    for (const role of ['intrus', 'dindon', 'sans-mot']) {
      assert.equal(
        estSessionIntrus(alterer(session, ['partie', 'joueurs', second, 'role'], role)),
        false,
        role,
      );
    }
    const intrus = session.partie.joueurs.findIndex((joueur) => joueur.role === 'intrus');
    const versIntrus = alterer(session, ['partie', 'joueurs', premier, 'inseparable'], intrus);
    assert.equal(
      estSessionIntrus(
        alterer(versIntrus as SessionIntrus, ['partie', 'joueurs', intrus, 'inseparable'], premier),
      ),
      false,
    );
  });

  it('refuse plus d’une paire, et un lien quand l’option n’est pas choisie', () => {
    const [session] = sessions();
    const [tiers, quart] = seuls(session);
    const deuxPaires = alterer(
      alterer(session, ['partie', 'joueurs', tiers, 'inseparable'], quart) as SessionIntrus,
      ['partie', 'joueurs', quart, 'inseparable'],
      tiers,
    );
    assert.equal(estSessionIntrus(deuxPaires), false);
    assert.equal(
      estSessionIntrus(alterer(session, ['configuration', 'inseparables'], false)),
      false,
    );
    assert.equal(
      estSessionIntrus(alterer(session, ['configuration', 'inseparables'], undefined)),
      false,
    );
  });

  it('refuse l’option choisie sans aucune paire', () => {
    const ancienne = demarrer({ prenoms: prenoms(6) });
    assert.equal(
      estSessionIntrus(alterer(ancienne, ['configuration', 'inseparables'], true)),
      false,
    );
  });

  it('refuse des inséparables dont un seul est hors jeu', () => {
    const revelation = sessions()[3];
    const [premier] = lies(revelation);
    assert.equal(
      estSessionIntrus(alterer(revelation, ['partie', 'joueurs', premier, 'elimine'], false)),
      false,
    );
  });

  it('refuse une élimination qui n’emporte pas l’inséparable du joueur éliminé', () => {
    const revelation = sessions()[3];
    const [tiers] = seuls(revelation);
    assert.equal(
      estSessionIntrus(alterer(revelation, ['partie', 'eliminations', 0, 'emporte'], tiers)),
      false,
    );
    assert.equal(
      estSessionIntrus(alterer(revelation, ['partie', 'eliminations', 0, 'emporte'], undefined)),
      false,
    );
    const vote = enVote(CONFIGURATION, mulberry32(28));
    const sansLien = eliminer(vote, seuls(vote)[0]);
    assert.equal(estSessionIntrus(JSON.parse(JSON.stringify(sansLien))), true);
    assert.equal(
      estSessionIntrus(alterer(sansLien, ['partie', 'eliminations', 0, 'emporte'], lies(vote)[0])),
      false,
    );
  });
});

describe('persistance de l’arrivée sur l’écran', () => {
  it('se restaure avec l’instant d’arrivée sur l’écran, à chaque phase', () => {
    for (const session of sessionsDeChaquePhase()) {
      const marquee = arriverSurLEcran(session, horlogeFigee(1_734_567_890_123));
      const relue: unknown = JSON.parse(JSON.stringify(marquee));
      assert.equal(estSessionIntrus(relue), true, session.etape.phase);
      assert.deepEqual(relue, marquee);
    }
  });

  it('relit une session enregistrée avant la garde du double toucher, sans l’instant d’arrivée', () => {
    for (const session of sessionsDeChaquePhase()) {
      assert.equal('arriveeEcran' in session, false);
      assert.equal(estSessionIntrus(JSON.parse(JSON.stringify(session))), true);
    }
  });

  it('refuse un instant d’arrivée qui n’est pas un nombre entier', () => {
    const session = arriverSurLEcran(enVote(), horlogeFigee(1_000));
    for (const valeur of ['1000', 1.5, null, true, {}]) {
      assert.equal(
        estSessionIntrus(alterer(session, ['arriveeEcran'], valeur)),
        false,
        JSON.stringify(valeur),
      );
    }
  });
});

describe('gardes de la reprise de partie', () => {
  const autreQue = (session: SessionIntrus, id: number): number =>
    session.partie.joueurs.findIndex((joueur) => joueur.id !== id);

  it('refuse la révélation d’un autre joueur que le dernier éliminé', () => {
    const revelation = eliminerRole(enVote({}, mulberry32(29)), 'civil');
    const elimine = revelation.partie.eliminations[0].joueur;
    assert.equal(estSessionIntrus(JSON.parse(JSON.stringify(revelation))), true);

    assert.equal(
      estSessionIntrus(alterer(revelation, ['etape', 'joueur'], autreQue(revelation, elimine))),
      false,
    );
  });

  describe('devinette', () => {
    const devinette = (): SessionIntrus => {
      const alea = mulberry32(30);
      return continuerApresRevelation(eliminerRole(enVote({}, alea), 'intrus'), alea);
    };

    it('refuse la dernière chance après l’élimination d’un civil', () => {
      const session = devinette();
      assert.equal(session.etape.phase, 'devinette');
      assert.equal(session.partie.statut, 'attente-devinette');

      assert.equal(
        estSessionIntrus(alterer(session, ['partie', 'eliminations', 0, 'role'], 'civil')),
        false,
      );
    });

    it('refuse la dernière chance à un autre joueur que le dernier éliminé', () => {
      const session = devinette();
      const elimine = session.partie.eliminations[0].joueur;

      assert.equal(
        estSessionIntrus(alterer(session, ['etape', 'joueur'], autreQue(session, elimine))),
        false,
      );
    });
  });

  describe('ordre du tour', () => {
    const indices = (): SessionIntrus => distribuerTout(demarrer({}, mulberry32(31)));
    const ordre = (session: SessionIntrus): number[] =>
      session.etape.phase === 'indices' ? [...session.etape.ordre] : [];

    it('refuse un ordre qui saute un joueur en jeu', () => {
      const session = indices();
      assert.equal(estSessionIntrus(JSON.parse(JSON.stringify(session))), true);

      assert.equal(
        estSessionIntrus(alterer(session, ['etape', 'ordre'], ordre(session).slice(0, -1))),
        false,
      );
    });

    it('refuse un ordre où un joueur parle deux fois', () => {
      const session = indices();
      const [premier, ...suite] = ordre(session);
      const avecDoublon = [premier, ...suite.slice(0, -1), premier];
      assert.equal(avecDoublon.length, ordre(session).length);

      assert.equal(estSessionIntrus(alterer(session, ['etape', 'ordre'], avecDoublon)), false);
    });
  });

  it('refuse, sans planter, une élimination hors des places', () => {
    const revelation = eliminerRole(enVote({}, mulberry32(32)), 'civil');
    const nombreJoueurs = revelation.partie.joueurs.length;

    for (const joueur of [nombreJoueurs, -1, 1.5, '0']) {
      const abimee = alterer(revelation, ['partie', 'eliminations', 0, 'joueur'], joueur);
      assert.doesNotThrow(() => estSessionIntrus(abimee), String(joueur));
      assert.equal(estSessionIntrus(abimee), false, String(joueur));
    }
  });
});
