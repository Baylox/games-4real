import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Paire } from '../../games/intrus/domaine/types';
import { MAXIMUM_PAIRES_FAMILLE } from '../../games/intrus/session/mots-famille';
import { MAXIMUM_JOUEURS } from '../joueurs/joueurs';
import {
  decoderReglages,
  encoderReglages,
  fusionnerMotsFamille,
  PREFIXE_TRANSFERT,
  VERSION_TRANSFERT,
  type Reglages,
} from './transfert';

const REGLAGES: Reglages = {
  joueurs: ['Alice', 'Bruno', 'Chloé', 'Marie-Christine'],
  enPause: ['Bruno'],
  motsFamille: [
    ['Mamie Jeanne', 'Tata Odile'],
    ['La Baule', 'Arcachon'],
  ],
  preferences: {
    affichageMot: 'toucher',
    sons: false,
    vibrations: true,
    grandTexte: true,
    fortContraste: null,
  },
};

/** Fabrique un texte bien formé autour d'un contenu quelconque, pour tester la validation. */
function texteAutour(contenu: unknown, version = VERSION_TRANSFERT): string {
  const donnees = Buffer.from(JSON.stringify(contenu) ?? '', 'utf8').toString('base64url');
  return `${PREFIXE_TRANSFERT}:${version}:${donnees}:${sommeDeControle(donnees)}`;
}

/** FNV-1a 32 bits, comme le module : un test qui la recalcule voit si le format change. */
function sommeDeControle(texte: string): string {
  let somme = 0x811c9dc5;
  for (let i = 0; i < texte.length; i++) {
    somme ^= texte.charCodeAt(i);
    somme = Math.imul(somme, 0x01000193) >>> 0;
  }
  return somme.toString(16).padStart(8, '0');
}

const CONTENU_VALIDE = {
  j: ['Alice', 'Bruno'],
  p: ['Bruno'],
  m: [['Mamie Jeanne', 'Tata Odile']],
  r: { a: 'maintenir', s: true, v: false, g: false, c: true },
};

function refuse(texte: string): string {
  const resultat = decoderReglages(texte);
  assert.equal(resultat.ok, false, 'le texte aurait dû être refusé');
  return resultat.ok ? '' : resultat.erreur;
}

describe('encoderReglages et decoderReglages', () => {
  it('retrouve exactement les réglages encodés', () => {
    const resultat = decoderReglages(encoderReglages(REGLAGES));

    assert.deepEqual(resultat, { ok: true, reglages: REGLAGES });
  });

  it('commence par un préfixe reconnaissable et le numéro de version', () => {
    assert.equal(PREFIXE_TRANSFERT, 'PAPILLOTES');
    assert.equal(VERSION_TRANSFERT, 1);
    assert.match(encoderReglages(REGLAGES), /^PAPILLOTES:1:[A-Za-z0-9_-]+:[0-9a-f]{8}$/);
  });

  it('reste court : un texte d’une seule ligne, sans espace, que tout le monde peut coller', () => {
    const plein: Reglages = {
      ...REGLAGES,
      joueurs: Array.from({ length: MAXIMUM_JOUEURS }, (_, i) => `Marie-Christine ${i}`),
      enPause: [],
    };
    const texte = encoderReglages(plein);

    assert.doesNotMatch(texte, /\s/);
    assert.ok(texte.length < 1000, `texte de ${texte.length} caractères`);
  });

  it('garde les accents, les apostrophes et les traits d’union', () => {
    const reglages: Reglages = {
      ...REGLAGES,
      joueurs: ['Éléonore', 'Zoé L’Hôte', 'Jean-Noël'],
      enPause: [],
      motsFamille: [['Bûche de Noël', 'Pain d’épices']],
    };

    assert.deepEqual(decoderReglages(encoderReglages(reglages)), { ok: true, reglages });
  });

  it('accepte un texte collé avec des espaces, des retours à la ligne ou du texte autour', () => {
    const texte = encoderReglages(REGLAGES);
    const coupe = `${texte.slice(0, 20)}\n${texte.slice(20, 50)} ${texte.slice(50)}`;

    assert.deepEqual(decoderReglages(`  ${coupe}\n`), { ok: true, reglages: REGLAGES });
    assert.deepEqual(decoderReglages(`Voilà nos réglages : ${texte}`), {
      ok: true,
      reglages: REGLAGES,
    });
  });

  it('remet en forme les prénoms et les mots avec des espaces en trop', () => {
    const resultat = decoderReglages(
      texteAutour({
        ...CONTENU_VALIDE,
        j: [' Alice ', 'Bruno  B.'],
        p: ['bruno b.'],
        m: [['  Mamie   Jeanne', 'Tata Odile ']],
      }),
    );

    assert.ok(resultat.ok);
    assert.deepEqual(resultat.reglages.joueurs, ['Alice', 'Bruno B.']);
    assert.deepEqual(resultat.reglages.enPause, ['Bruno B.']);
    assert.deepEqual(resultat.reglages.motsFamille, [['Mamie Jeanne', 'Tata Odile']]);
  });

  it('accepte des réglages sans joueur ni mot', () => {
    const vides: Reglages = { ...REGLAGES, joueurs: [], enPause: [], motsFamille: [] };

    assert.deepEqual(decoderReglages(encoderReglages(vides)), { ok: true, reglages: vides });
  });
});

describe('refus d’un texte', () => {
  it('accepte le contenu de référence des tests qui suivent', () => {
    assert.deepEqual(decoderReglages(texteAutour(CONTENU_VALIDE)), {
      ok: true,
      reglages: {
        joueurs: ['Alice', 'Bruno'],
        enPause: ['Bruno'],
        motsFamille: [['Mamie Jeanne', 'Tata Odile']],
        preferences: {
          affichageMot: 'maintenir',
          sons: true,
          vibrations: false,
          grandTexte: false,
          fortContraste: true,
        },
      },
    });
  });

  it('refuse un texte vide', () => {
    assert.equal(refuse(''), 'TEXTE_VIDE');
    assert.equal(refuse('   \n '), 'TEXTE_VIDE');
  });

  it('refuse un texte qui ne vient pas de Papillotes', () => {
    assert.equal(refuse('Bonjour mamie'), 'TEXTE_INCONNU');
    assert.equal(refuse('https://baylox.github.io/games-4real/'), 'TEXTE_INCONNU');
  });

  it('refuse un texte d’une autre version, plus récente ou plus ancienne', () => {
    assert.equal(refuse(texteAutour(CONTENU_VALIDE, 2)), 'VERSION_INCONNUE');
    assert.equal(refuse(texteAutour(CONTENU_VALIDE, 0)), 'VERSION_INCONNUE');
    assert.equal(refuse('PAPILLOTES:7:abc'), 'VERSION_INCONNUE');
  });

  it('refuse un texte tronqué, quelle que soit la coupure', () => {
    const texte = encoderReglages(REGLAGES);
    const debut = `${PREFIXE_TRANSFERT}:1:`.length;
    for (let longueur = debut; longueur < texte.length; longueur++) {
      assert.equal(refuse(texte.slice(0, longueur)), 'TEXTE_ABIME', `coupé à ${longueur}`);
    }
  });

  it('refuse un texte dont un seul caractère a changé', () => {
    const texte = encoderReglages(REGLAGES);
    const debut = `${PREFIXE_TRANSFERT}:1:`.length;
    for (let position = debut; position < texte.length; position++) {
      const remplacant = texte[position] === 'A' ? 'B' : 'A';
      const abime = texte.slice(0, position) + remplacant + texte.slice(position + 1);
      assert.equal(refuse(abime), 'TEXTE_ABIME', `abîmé en ${position}`);
    }
  });

  it('refuse un contenu bien emballé mais illisible', () => {
    for (const contenu of [null, 42, 'texte', [], {}, { ...CONTENU_VALIDE, r: undefined }]) {
      assert.equal(refuse(texteAutour(contenu)), 'TEXTE_ABIME', JSON.stringify(contenu));
    }
  });

  it('refuse des joueurs qui ne respectent pas les règles de l’écran des joueurs', () => {
    const tropDeJoueurs = Array.from({ length: MAXIMUM_JOUEURS + 1 }, (_, i) => `Joueur ${i}`);
    for (const j of [
      ['Alice', 'alice'],
      ['Alice', ''],
      ['Un prénom vraiment beaucoup trop long'],
      tropDeJoueurs,
      ['Alice', 3],
      'Alice',
    ]) {
      assert.equal(
        refuse(texteAutour({ ...CONTENU_VALIDE, j, p: [] })),
        'TEXTE_ABIME',
        JSON.stringify(j),
      );
    }
  });

  it('refuse un joueur en pause qui n’est pas dans la liste', () => {
    assert.equal(refuse(texteAutour({ ...CONTENU_VALIDE, p: ['Zoé'] })), 'TEXTE_ABIME');
    assert.equal(refuse(texteAutour({ ...CONTENU_VALIDE, p: [3] })), 'TEXTE_ABIME');
  });

  it('refuse des mots de la famille qui ne respectent pas les règles des paires', () => {
    const tropDePaires = Array.from({ length: MAXIMUM_PAIRES_FAMILLE + 1 }, (_, i) => [
      `Mot ${i}`,
      `Autre ${i}`,
    ]);
    for (const m of [
      [['Sapin', 'sapin']],
      [['Sapin', '']],
      [
        ['Sapin', 'Guirlande'],
        ['Guirlande', 'Sapin'],
      ],
      [['Un mot de quatre mots', 'Sapin']],
      [['Sapin']],
      [['Sapin', 'Guirlande', 'Étoile']],
      tropDePaires,
      'Sapin',
    ]) {
      assert.equal(refuse(texteAutour({ ...CONTENU_VALIDE, m })), 'TEXTE_ABIME', JSON.stringify(m));
    }
  });

  it('refuse des préférences inconnues ou incomplètes', () => {
    for (const r of [
      { ...CONTENU_VALIDE.r, a: 'secouer' },
      { ...CONTENU_VALIDE.r, s: 'oui' },
      { ...CONTENU_VALIDE.r, v: null },
      { ...CONTENU_VALIDE.r, g: 1 },
      { ...CONTENU_VALIDE.r, c: 'fort' },
      { a: 'maintenir', s: true, v: true, g: false },
      null,
    ]) {
      assert.equal(refuse(texteAutour({ ...CONTENU_VALIDE, r })), 'TEXTE_ABIME', JSON.stringify(r));
    }
  });

  it('laisse le fort contraste au système quand l’autre téléphone n’a rien choisi', () => {
    const resultat = decoderReglages(
      texteAutour({ ...CONTENU_VALIDE, r: { ...CONTENU_VALIDE.r, c: null } }),
    );

    assert.ok(resultat.ok);
    assert.equal(resultat.reglages.preferences.fortContraste, null);
  });
});

describe('fusionnerMotsFamille', () => {
  const SAPIN: Paire = ['Sapin', 'Guirlande'];
  const MAMIE: Paire = ['Mamie Jeanne', 'Tata Odile'];
  const PLAGE: Paire = ['La Baule', 'Arcachon'];

  it('ajoute les paires apportées après celles du téléphone', () => {
    assert.deepEqual(fusionnerMotsFamille([SAPIN], [MAMIE, PLAGE]), {
      paires: [SAPIN, MAMIE, PLAGE],
      ajoutees: 2,
      deja: 0,
      enTrop: 0,
    });
  });

  it('ne crée aucun doublon, même inversé, accentué autrement ou d’une autre casse', () => {
    const resultat = fusionnerMotsFamille(
      [SAPIN, MAMIE],
      [['guirlande', 'SAPIN'], ['Mamie Jeanne', 'Tata Odile'], PLAGE],
    );

    assert.deepEqual(resultat, { paires: [SAPIN, MAMIE, PLAGE], ajoutees: 1, deja: 2, enTrop: 0 });
  });

  it('s’arrête au maximum de paires et compte celles qui ne tiennent plus', () => {
    const existantes: Paire[] = Array.from({ length: MAXIMUM_PAIRES_FAMILLE - 1 }, (_, i) => [
      `Mot ${i}`,
      `Autre ${i}`,
    ]);

    const resultat = fusionnerMotsFamille(existantes, [MAMIE, PLAGE, SAPIN]);

    assert.equal(resultat.paires.length, MAXIMUM_PAIRES_FAMILLE);
    assert.deepEqual(resultat.paires.at(-1), MAMIE);
    assert.equal(resultat.ajoutees, 1);
    assert.equal(resultat.enTrop, 2);
  });

  it('ne modifie pas les listes reçues', () => {
    const existantes: Paire[] = [SAPIN];
    const apportees: Paire[] = [MAMIE];

    fusionnerMotsFamille(existantes, apportees);

    assert.deepEqual(existantes, [SAPIN]);
    assert.deepEqual(apportees, [MAMIE]);
  });
});
