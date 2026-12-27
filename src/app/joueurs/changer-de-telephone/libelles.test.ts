import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { IssueDuPartage } from '../../core/partage/partage';
import type { CodeErreurTransfert, Reglages } from '../../core/transfert/transfert';
import { fautesDeLectureFacile } from '../../shared/ui/regles/aides-test';
import {
  apercuDesReglages,
  bilanDeLaReprise,
  messageDeCopie,
  messageErreurTransfert,
  texteDeConfirmation,
} from './libelles';

const PREFERENCES: Reglages['preferences'] = {
  affichageMot: 'maintenir',
  sons: true,
  vibrations: true,
  grandTexte: false,
  fortContraste: null,
};

function reglages(joueurs: number, paires: number, themes?: number, alibis?: number): Reglages {
  return {
    joueurs: Array.from({ length: joueurs }, (_, i) => `Joueur ${i}`),
    enPause: [],
    motsFamille: Array.from({ length: paires }, (_, i) => [`Mot ${i}`, `Autre ${i}`] as const),
    ...(themes === undefined
      ? {}
      : { themesFamille: Array.from({ length: themes }, (_, i) => `Thème ${i}`) }),
    ...(alibis === undefined
      ? {}
      : { alibisFamille: Array.from({ length: alibis }, (_, i) => `Alibi ${i}`) }),
    preferences: PREFERENCES,
  };
}

const SANS_THEMES = null;
const SANS_ALIBIS = null;
const AUCUN_EN_TROP = { ajoutes: 0, deja: 0, enTrop: 0, maximum: 50 };
const MOTS = { ajoutees: 2, deja: 0, enTrop: 0, maximum: 100 };

describe('apercuDesReglages', () => {
  it('compte les joueurs et les paires de mots à reprendre', () => {
    assert.equal(apercuDesReglages(reglages(6, 12)), '6 joueurs, 12 paires de mots');
  });

  it('accorde au singulier et dit quand il n’y a rien', () => {
    assert.equal(apercuDesReglages(reglages(1, 1)), '1 joueur, 1 paire de mots');
    assert.equal(apercuDesReglages(reglages(0, 0)), 'aucun joueur, aucune paire de mots');
  });

  it('compte aussi les thèmes de la famille quand le texte en apporte', () => {
    assert.equal(apercuDesReglages(reglages(6, 12, 8)), '6 joueurs, 12 paires de mots, 8 thèmes');
    assert.equal(apercuDesReglages(reglages(6, 12, 1)), '6 joueurs, 12 paires de mots, 1 thème');
    assert.equal(
      apercuDesReglages(reglages(6, 12, 0)),
      '6 joueurs, 12 paires de mots, aucun thème',
    );
  });

  it('ne parle pas des thèmes quand le texte date d’avant eux', () => {
    assert.doesNotMatch(apercuDesReglages(reglages(6, 12)), /thème/);
  });

  it('compte aussi les alibis de la famille quand le texte en apporte', () => {
    assert.equal(
      apercuDesReglages(reglages(6, 12, 8, 3)),
      '6 joueurs, 12 paires de mots, 8 thèmes, 3 alibis',
    );
    assert.equal(
      apercuDesReglages(reglages(6, 12, 8, 1)),
      '6 joueurs, 12 paires de mots, 8 thèmes, 1 alibi',
    );
    assert.equal(
      apercuDesReglages(reglages(6, 12, 8, 0)),
      '6 joueurs, 12 paires de mots, 8 thèmes, aucun alibi',
    );
    assert.equal(
      apercuDesReglages(reglages(6, 12, undefined, 2)),
      '6 joueurs, 12 paires de mots, 2 alibis',
    );
  });

  it('ne parle pas des alibis quand le texte date d’avant eux', () => {
    assert.doesNotMatch(apercuDesReglages(reglages(6, 12, 8)), /alibi/);
  });
});

describe('messageErreurTransfert', () => {
  const CODES: readonly CodeErreurTransfert[] = [
    'TEXTE_VIDE',
    'TEXTE_INCONNU',
    'VERSION_INCONNUE',
    'TEXTE_ABIME',
  ];

  it('donne un message différent pour chaque refus', () => {
    const messages = CODES.map(messageErreurTransfert);
    assert.equal(new Set(messages).size, CODES.length);
  });

  it('rassure : un texte refusé ne change rien sur le téléphone', () => {
    for (const code of ['TEXTE_INCONNU', 'VERSION_INCONNUE', 'TEXTE_ABIME'] as const) {
      assert.match(messageErreurTransfert(code), /Rien n’a changé/, code);
    }
  });

  it('dit quoi faire', () => {
    assert.match(messageErreurTransfert('TEXTE_VIDE'), /Colle/);
    assert.match(messageErreurTransfert('TEXTE_ABIME'), /en entier/);
    assert.match(messageErreurTransfert('VERSION_INCONNUE'), /à jour/);
    assert.match(messageErreurTransfert('TEXTE_INCONNU'), /Copier mes réglages/);
  });

  it('respecte la typographie française', () => {
    for (const code of CODES) {
      assert.doesNotMatch(messageErreurTransfert(code), /'| [:?!]/, code);
    }
  });
});

describe('messageDeCopie', () => {
  it('confirme la copie et dit où coller', () => {
    assert.match(messageDeCopie('copie') ?? '', /^Réglages copiés\./);
    assert.match(messageDeCopie('copie') ?? '', /autre téléphone/);
  });

  it('confirme le partage', () => {
    assert.match(messageDeCopie('partage') ?? '', /^Réglages envoyés\./);
  });

  it('ne dit rien quand on referme la feuille de partage', () => {
    assert.equal(messageDeCopie('annule'), null);
  });

  it('propose de copier à la main quand le téléphone ne sait pas copier', () => {
    assert.match(messageDeCopie('indisponible') ?? '', /à la main/);
  });

  it('a un message pour chaque issue', () => {
    const issues: readonly IssueDuPartage[] = ['partage', 'copie', 'annule', 'indisponible'];
    assert.equal(new Set(issues.map(messageDeCopie)).size, issues.length);
  });
});

describe('texteDeConfirmation', () => {
  const sans = (...joueurs: string[]) => ({ joueurs });
  const avec = (...joueurs: string[]) => ({ joueurs, themesFamille: [] as string[] });

  it('annonce le remplacement des joueurs et l’ajout des mots', () => {
    const texte = texteDeConfirmation(['Alice', 'Bruno'], sans('Alice', 'Bruno'));
    assert.equal(
      texte,
      'Les joueurs collés remplacent ceux de ce téléphone. Les mots de la famille s’ajoutent à ceux déjà là.',
    );
  });

  it('annonce aussi l’ajout des thèmes quand le texte en apporte', () => {
    assert.equal(
      texteDeConfirmation(['Alice'], avec('Alice')),
      'Les joueurs collés remplacent ceux de ce téléphone. Les mots et les thèmes de la famille s’ajoutent à ceux déjà là.',
    );
  });

  it('annonce aussi l’ajout des alibis quand le texte en apporte', () => {
    const alibisFamille = [] as string[];
    assert.equal(
      texteDeConfirmation(['Alice'], { joueurs: ['Alice'], themesFamille: [], alibisFamille }),
      'Les joueurs collés remplacent ceux de ce téléphone. Les mots, les thèmes et les alibis de la famille s’ajoutent à ceux déjà là.',
    );
    assert.match(
      texteDeConfirmation(['Alice'], { joueurs: ['Alice'], alibisFamille }),
      /Les mots et les alibis de la famille s’ajoutent/,
    );
  });

  it('nomme ceux qui ne sont plus dans la liste et quittent le classement', () => {
    const texte = texteDeConfirmation(['Alice', 'Bruno', 'Chloé', 'Dédé'], sans('alice', 'Zoé'));
    assert.match(texte, /Bruno, Chloé et Dédé quittent aussi le classement\./);
  });

  it('accorde au singulier', () => {
    const texte = texteDeConfirmation(['Alice', 'Bruno'], avec('Alice'));
    assert.match(texte, /Bruno quitte aussi le classement\./);
  });
});

describe('bilanDeLaReprise', () => {
  it('dit ce qui a été repris', () => {
    assert.equal(
      bilanDeLaReprise(6, {
        mots: { ajoutees: 12, deja: 0, enTrop: 0, maximum: 100 },
        themes: SANS_THEMES,
        alibis: SANS_ALIBIS,
      }),
      'C’est repris : 6 joueurs, 12 nouvelles paires de mots.',
    );
    assert.equal(
      bilanDeLaReprise(1, {
        mots: { ajoutees: 1, deja: 0, enTrop: 0, maximum: 100 },
        themes: SANS_THEMES,
        alibis: SANS_ALIBIS,
      }),
      'C’est repris : 1 joueur, 1 nouvelle paire de mots.',
    );
  });

  it('signale les paires déjà là et celles qui n’ont pas trouvé de place', () => {
    assert.equal(
      bilanDeLaReprise(3, {
        mots: { ajoutees: 0, deja: 2, enTrop: 0, maximum: 100 },
        themes: SANS_THEMES,
        alibis: SANS_ALIBIS,
      }),
      'C’est repris : 3 joueurs, aucune nouvelle paire de mots (2 déjà là).',
    );
    assert.ok(
      bilanDeLaReprise(3, {
        mots: { ajoutees: 1, deja: 0, enTrop: 4, maximum: 100 },
        themes: SANS_THEMES,
        alibis: SANS_ALIBIS,
      }).endsWith('4 paires n’ont pas trouvé de place : 100 paires au plus.'),
    );
  });

  it('donne la limite que le jeu a fixée, sans la connaître lui-même', () => {
    assert.ok(
      bilanDeLaReprise(3, {
        mots: { ajoutees: 0, deja: 0, enTrop: 1, maximum: 50 },
        themes: SANS_THEMES,
        alibis: SANS_ALIBIS,
      }).endsWith('1 paire n’a pas trouvé de place : 50 paires au plus.'),
    );
  });

  it('cite les thèmes repris, avec ceux déjà là', () => {
    assert.equal(
      bilanDeLaReprise(6, {
        mots: { ajoutees: 2, deja: 1, enTrop: 0, maximum: 100 },
        themes: { ajoutes: 3, deja: 2, enTrop: 0, maximum: 50 },
        alibis: SANS_ALIBIS,
      }),
      'C’est repris : 6 joueurs, 2 nouvelles paires de mots (1 déjà là), 3 nouveaux thèmes (2 déjà là).',
    );
  });

  it('accorde les thèmes au singulier et dit quand il n’y en a aucun de nouveau', () => {
    assert.equal(
      bilanDeLaReprise(1, {
        mots: MOTS,
        themes: { ...AUCUN_EN_TROP, ajoutes: 1 },
        alibis: SANS_ALIBIS,
      }),
      'C’est repris : 1 joueur, 2 nouvelles paires de mots, 1 nouveau thème.',
    );
    assert.equal(
      bilanDeLaReprise(1, { mots: MOTS, themes: AUCUN_EN_TROP, alibis: SANS_ALIBIS }),
      'C’est repris : 1 joueur, 2 nouvelles paires de mots, aucun nouveau thème.',
    );
    assert.equal(
      bilanDeLaReprise(1, {
        mots: MOTS,
        themes: { ...AUCUN_EN_TROP, deja: 4 },
        alibis: SANS_ALIBIS,
      }),
      'C’est repris : 1 joueur, 2 nouvelles paires de mots, aucun nouveau thème (4 déjà là).',
    );
  });

  it('signale les thèmes qui n’ont pas trouvé de place, après les paires en trop', () => {
    assert.equal(
      bilanDeLaReprise(2, {
        mots: { ...MOTS, enTrop: 4 },
        themes: { ...AUCUN_EN_TROP, ajoutes: 1, enTrop: 2 },
        alibis: SANS_ALIBIS,
      }),
      'C’est repris : 2 joueurs, 2 nouvelles paires de mots, 1 nouveau thème. 4 paires n’ont pas trouvé de place : 100 paires au plus. 2 thèmes n’ont pas trouvé de place : 50 thèmes au plus.',
    );
    assert.ok(
      bilanDeLaReprise(2, {
        mots: MOTS,
        themes: { ...AUCUN_EN_TROP, enTrop: 1, maximum: 30 },
        alibis: SANS_ALIBIS,
      }).endsWith('1 thème n’a pas trouvé de place : 30 thèmes au plus.'),
    );
  });

  it('cite les alibis repris dans une phrase à part, avec ceux déjà là', () => {
    assert.equal(
      bilanDeLaReprise(6, {
        mots: { ajoutees: 2, deja: 1, enTrop: 0, maximum: 100 },
        themes: { ajoutes: 3, deja: 2, enTrop: 0, maximum: 50 },
        alibis: { ajoutes: 3, deja: 1, enTrop: 0, maximum: 50 },
      }),
      'C’est repris : 6 joueurs, 2 nouvelles paires de mots (1 déjà là), 3 nouveaux thèmes (2 déjà là). Alibis de la famille : 3 nouveaux (1 déjà là).',
    );
  });

  it('accorde les alibis au singulier, et ne dit rien quand le texte n’en apportait aucun', () => {
    const bilan = (alibis: typeof AUCUN_EN_TROP): string =>
      bilanDeLaReprise(1, { mots: MOTS, themes: SANS_THEMES, alibis });

    assert.equal(
      bilan({ ...AUCUN_EN_TROP, ajoutes: 1 }),
      'C’est repris : 1 joueur, 2 nouvelles paires de mots. Alibis de la famille : 1 nouveau.',
    );
    assert.equal(
      bilan(AUCUN_EN_TROP),
      'C’est repris : 1 joueur, 2 nouvelles paires de mots.',
      'un texte sans alibi n’ajoute pas de phrase',
    );
    assert.ok(
      bilan({ ...AUCUN_EN_TROP, deja: 4 }).endsWith(
        'Alibis de la famille : aucun nouveau (4 déjà là).',
      ),
    );
  });

  it('accorde « nouveaux » dès deux alibis repris', () => {
    assert.ok(
      bilanDeLaReprise(1, {
        mots: MOTS,
        themes: SANS_THEMES,
        alibis: { ...AUCUN_EN_TROP, ajoutes: 2 },
      }).endsWith('Alibis de la famille : 2 nouveaux.'),
    );
  });

  it('dit « aucun nouveau » quand tous les alibis sont refusés faute de place', () => {
    assert.equal(
      bilanDeLaReprise(1, {
        mots: MOTS,
        themes: SANS_THEMES,
        alibis: { ...AUCUN_EN_TROP, enTrop: 3 },
      }),
      'C’est repris : 1 joueur, 2 nouvelles paires de mots. Alibis de la famille : aucun nouveau. 3 alibis n’ont pas trouvé de place : 50 alibis au plus.',
    );
  });

  it('signale les alibis qui n’ont pas trouvé de place, en dernier', () => {
    assert.equal(
      bilanDeLaReprise(2, {
        mots: { ...MOTS, enTrop: 4 },
        themes: { ...AUCUN_EN_TROP, enTrop: 1 },
        alibis: { ...AUCUN_EN_TROP, ajoutes: 5, enTrop: 2 },
      }),
      'C’est repris : 2 joueurs, 2 nouvelles paires de mots, aucun nouveau thème. Alibis de la famille : 5 nouveaux. 4 paires n’ont pas trouvé de place : 100 paires au plus. 1 thème n’a pas trouvé de place : 50 thèmes au plus. 2 alibis n’ont pas trouvé de place : 50 alibis au plus.',
    );
    assert.ok(
      bilanDeLaReprise(2, {
        mots: MOTS,
        themes: SANS_THEMES,
        alibis: { ...AUCUN_EN_TROP, enTrop: 1, maximum: 30 },
      }).endsWith('1 alibi n’a pas trouvé de place : 30 alibis au plus.'),
    );
  });

  it('se lit facilement et respecte la typographie, même quand tout voyage', () => {
    const plein = bilanDeLaReprise(12, {
      mots: { ajoutees: 12, deja: 3, enTrop: 4, maximum: 100 },
      themes: { ajoutes: 30, deja: 12, enTrop: 2, maximum: 50 },
      alibis: { ajoutes: 20, deja: 10, enTrop: 3, maximum: 50 },
    });

    assert.deepEqual(
      fautesDeLectureFacile({
        but: 'Changer de téléphone.',
        etapes: [],
        // Une ligne par phrase : celles qui commencent par un chiffre comptent à part, elles aussi.
        details: [{ titre: '', lignes: plein.split(/(?<=\.) /) }],
      }),
      [],
    );
    assert.doesNotMatch(plein, /'| [:?!]/);
    assert.doesNotMatch(apercuDesReglages(reglages(6, 12, 8, 3)), /'| [:?!]/);
  });
});
