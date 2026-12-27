import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MAXIMUM_JOUEURS } from '../joueurs/joueurs';
import {
  decoderReglages as decoderReglagesAvec,
  encoderReglages,
  PREFIXE_TRANSFERT,
  VERSION_TRANSFERT,
  type PaireDeMots,
  type Reglages,
} from './transfert';

/**
 * Le jeu qui gère les mots de la famille, simulé : core ne connaît les règles d'aucun jeu. Il
 * remet les espaces en ordre et écarte ce qui n'est pas un couple de mots, ou un mot vide.
 */
const motsLus: unknown[] = [];
function lireMots(valeur: unknown): PaireDeMots[] {
  motsLus.push(valeur);
  if (!Array.isArray(valeur)) {
    return [];
  }
  const nettoyer = (mot: string): string => mot.trim().replace(/\s+/g, ' ');
  return valeur
    .filter(
      (entree): entree is [string, string] =>
        Array.isArray(entree) &&
        entree.length === 2 &&
        entree.every((mot) => typeof mot === 'string' && mot.trim() !== ''),
    )
    .map(([premier, second]): PaireDeMots => [nettoyer(premier), nettoyer(second)]);
}

/**
 * Le jeu qui gère les thèmes de la famille, simulé lui aussi : il remet les espaces en ordre et
 * écarte ce qui n'est pas un texte, ou un texte vide.
 */
const themesLus: unknown[] = [];
function lireThemes(valeur: unknown): string[] {
  themesLus.push(valeur);
  if (!Array.isArray(valeur)) {
    return [];
  }
  return valeur
    .filter((theme): theme is string => typeof theme === 'string' && theme.trim() !== '')
    .map((theme) => theme.trim().replace(/\s+/g, ' '));
}

/**
 * Le jeu qui gère les alibis de la famille, simulé de même : il remet les espaces en ordre et
 * écarte ce qui n'est pas un texte, ou un texte vide.
 */
const alibisLus: unknown[] = [];
function lireAlibis(valeur: unknown): string[] {
  alibisLus.push(valeur);
  if (!Array.isArray(valeur)) {
    return [];
  }
  return valeur
    .filter((alibi): alibi is string => typeof alibi === 'string' && alibi.trim() !== '')
    .map((alibi) => alibi.trim().replace(/\s+/g, ' '));
}

function decoderReglages(texte: string): ReturnType<typeof decoderReglagesAvec> {
  return decoderReglagesAvec(texte, { mots: lireMots, themes: lireThemes, alibis: lireAlibis });
}

/** Des réglages comme ceux d'une version d'avant les thèmes (et donc les alibis) de la famille. */
function sansLesThemes({ joueurs, enPause, motsFamille, preferences }: Reglages): Reglages {
  return { joueurs, enPause, motsFamille, preferences };
}

/** Des réglages comme ceux d'une version qui emportait les thèmes, pas encore les alibis. */
function sansLesAlibis(reglages: Reglages): Reglages {
  const { joueurs, enPause, motsFamille, themesFamille, preferences } = reglages;
  return { joueurs, enPause, motsFamille, ...(themesFamille && { themesFamille }), preferences };
}

const REGLAGES: Reglages = {
  joueurs: ['Alice', 'Bruno', 'Chloé', 'Marie-Christine'],
  enPause: ['Bruno'],
  motsFamille: [
    ['Mamie Jeanne', 'Tata Odile'],
    ['La Baule', 'Arcachon'],
  ],
  themesFamille: ['Une manie de tonton Gérard', 'Un plat de réveillon raté'],
  alibisFamille: ['Chez mamie Jeanne', 'Au karaoké de la Baule'],
  preferences: {
    affichageMot: 'toucher',
    sons: false,
    vibrations: true,
    grandTexte: true,
    fortContraste: null,
    lectureFacile: true,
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

  it('relit un texte copié sur la toute première version, du 16 décembre 2026', () => {
    // « Lecture facile » n'existait pas : le texte n'en dit rien.
    // Les thèmes de la famille non plus : le texte n'en dit rien.
    const { affichageMot, sons, vibrations, grandTexte, fortContraste } = REGLAGES.preferences;
    const preferencesDeLEpoque = { affichageMot, sons, vibrations, grandTexte, fortContraste };
    const sansThemes = sansLesThemes(REGLAGES);
    const ancien =
      'PAPILLOTES:1:eyJqIjpbIkNobG_DqSIsIkplYW4tQmFwdGlzdGUiLCJCcnVubyJdLCJwIjpbIkJydW5vIl0sIm0iOltbIk1hbWllIEplYW5uZSIsIlRhdGEgT2RpbGUiXV0sInIiOnsiYSI6InRvdWNoZXIiLCJzIjpmYWxzZSwidiI6dHJ1ZSwiZyI6dHJ1ZSwiYyI6bnVsbH19:034a81cb';

    assert.deepEqual(decoderReglages(ancien), {
      ok: true,
      reglages: {
        ...sansThemes,
        joueurs: ['Chloé', 'Jean-Baptiste', 'Bruno'],
        motsFamille: [['Mamie Jeanne', 'Tata Odile']],
        preferences: preferencesDeLEpoque,
      },
    });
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

  it('accepte un texte collé avec un message après le code', () => {
    const texte = encoderReglages(REGLAGES);
    const attendu = decoderReglages(texte);

    assert.ok(attendu.ok);
    assert.deepEqual(decoderReglages(`${texte} Merci !`), attendu);
    assert.deepEqual(decoderReglages(`${texte}\nBisous`), attendu);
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

  it('refuse un texte qui ne vient pas de La Veillée', () => {
    assert.equal(refuse('Bonjour mamie'), 'TEXTE_INCONNU');
    assert.equal(refuse('https://baylox.github.io/games-4real/'), 'TEXTE_INCONNU');
  });

  it('refuse un texte d’une autre version, plus récente ou plus ancienne', () => {
    assert.equal(refuse(texteAutour(CONTENU_VALIDE, 2)), 'VERSION_INCONNUE');
    assert.equal(refuse(texteAutour(CONTENU_VALIDE, 0)), 'VERSION_INCONNUE');
    assert.equal(refuse('PAPILLOTES:7:abc'), 'VERSION_INCONNUE');
  });

  it('refuse une version illisible sans lever d’exception', () => {
    const valide = texteAutour(CONTENU_VALIDE);
    const avecPrefixe = `${PREFIXE_TRANSFERT}:${VERSION_TRANSFERT}:`;
    assert.ok(valide.startsWith(avecPrefixe));
    const code = valide.slice(avecPrefixe.length);

    for (const debut of ['abc:', '', 'x1:']) {
      assert.equal(refuse(`${PREFIXE_TRANSFERT}:${debut}${code}`), 'TEXTE_ABIME', debut);
    }
    assert.equal(refuse(`${PREFIXE_TRANSFERT}:abc`), 'TEXTE_ABIME');
  });

  it('refuse une version précédée de caractères en trop, même si un chiffre suit plus loin', () => {
    // Des données qui finissent par un chiffre autre que 1 : « 5: » ressemble à une version.
    let code = '';
    for (let i = 0; i < 100 && !/[02-9]$/.test(code.split(':')[0] ?? ''); i++) {
      code = texteAutour({ ...CONTENU_VALIDE, z: i }).slice(`${PREFIXE_TRANSFERT}:1:`.length);
    }
    assert.match(code.split(':')[0] ?? '', /[02-9]$/);

    assert.equal(refuse(`${PREFIXE_TRANSFERT}:xx${code}`), 'TEXTE_ABIME');
    assert.equal(refuse(`${PREFIXE_TRANSFERT}:`), 'TEXTE_ABIME');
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

  it('refuse des préférences inconnues ou incomplètes', () => {
    for (const r of [
      { ...CONTENU_VALIDE.r, a: 'secouer' },
      { ...CONTENU_VALIDE.r, s: 'oui' },
      { ...CONTENU_VALIDE.r, v: null },
      { ...CONTENU_VALIDE.r, g: 1 },
      { ...CONTENU_VALIDE.r, c: 'fort' },
      { ...CONTENU_VALIDE.r, l: 'oui' },
      { ...CONTENU_VALIDE.r, l: null },
      { a: 'maintenir', s: true, v: true, g: false },
      null,
    ]) {
      assert.equal(refuse(texteAutour({ ...CONTENU_VALIDE, r })), 'TEXTE_ABIME', JSON.stringify(r));
    }
  });

  it('accepte un texte d’avant « Lecture facile », sans rien dire de ce réglage', () => {
    const resultat = decoderReglages(texteAutour(CONTENU_VALIDE));

    assert.ok(resultat.ok);
    assert.equal('lectureFacile' in resultat.reglages.preferences, false);
  });

  it('laisse le fort contraste au système quand l’autre téléphone n’a rien choisi', () => {
    const resultat = decoderReglages(
      texteAutour({ ...CONTENU_VALIDE, r: { ...CONTENU_VALIDE.r, c: null } }),
    );

    assert.ok(resultat.ok);
    assert.equal(resultat.reglages.preferences.fortContraste, null);
  });
});

describe('mots de la famille confiés au jeu qui les gère', () => {
  it('fait relire au jeu les paires apportées, telles qu’elles sont arrivées', () => {
    motsLus.length = 0;
    const m = [['  Mamie   Jeanne', 'Tata Odile ']];

    const resultat = decoderReglages(texteAutour({ ...CONTENU_VALIDE, m }));

    assert.deepEqual(motsLus, [m]);
    assert.ok(resultat.ok);
    assert.deepEqual(resultat.reglages.motsFamille, [['Mamie Jeanne', 'Tata Odile']]);
  });

  it('refuse le texte entier dès que le jeu écarte une seule paire', () => {
    for (const m of [[['Sapin', '']], [['Sapin']], [['Sapin', 'Guirlande'], 'Étoile']]) {
      assert.equal(refuse(texteAutour({ ...CONTENU_VALIDE, m })), 'TEXTE_ABIME', JSON.stringify(m));
    }
  });

  it('refuse des mots qui ne forment pas une liste, sans même les montrer au jeu', () => {
    motsLus.length = 0;

    assert.equal(refuse(texteAutour({ ...CONTENU_VALIDE, m: 'Sapin' })), 'TEXTE_ABIME');
    assert.deepEqual(motsLus, []);
  });
});

describe('thèmes de la famille confiés au jeu qui les gère', () => {
  it('emporte les thèmes sous une clé courte et facultative', () => {
    const texte = encoderReglages(REGLAGES);
    const donnees = texte.split(':')[2];
    const contenu = JSON.parse(Buffer.from(donnees, 'base64url').toString('utf8')) as object;

    assert.deepEqual(Object.keys(contenu), ['j', 'p', 'm', 't', 'a', 'r']);
  });

  it('n’écrit aucune clé de thèmes quand les réglages n’en disent rien', () => {
    const sansThemes = sansLesThemes(REGLAGES);
    const resultat = decoderReglages(encoderReglages(sansThemes));

    assert.deepEqual(resultat, { ok: true, reglages: sansThemes });
  });

  it('retrouve une liste de thèmes vide, distincte d’une liste absente', () => {
    const vides: Reglages = { ...REGLAGES, themesFamille: [] };

    assert.deepEqual(decoderReglages(encoderReglages(vides)), { ok: true, reglages: vides });
  });

  it('fait relire au jeu les thèmes apportés, tels qu’ils sont arrivés', () => {
    themesLus.length = 0;
    const t = ['  Une manie de   tonton Gérard '];

    const resultat = decoderReglages(texteAutour({ ...CONTENU_VALIDE, t }));

    assert.deepEqual(themesLus, [t]);
    assert.ok(resultat.ok);
    assert.deepEqual(resultat.reglages.themesFamille, ['Une manie de tonton Gérard']);
  });

  it('accepte un texte d’avant les thèmes, sans les montrer au jeu', () => {
    themesLus.length = 0;

    const resultat = decoderReglages(texteAutour(CONTENU_VALIDE));

    assert.ok(resultat.ok);
    assert.equal('themesFamille' in resultat.reglages, false);
    assert.deepEqual(themesLus, []);
  });

  it('refuse le texte entier dès que le jeu écarte un seul thème', () => {
    for (const t of [[''], ['Un thème', 3], ['Un thème', null]]) {
      assert.equal(refuse(texteAutour({ ...CONTENU_VALIDE, t })), 'TEXTE_ABIME', JSON.stringify(t));
    }
  });

  it('refuse des thèmes qui ne forment pas une liste, sans même les montrer au jeu', () => {
    themesLus.length = 0;

    for (const t of ['Un thème', null, 3, { 0: 'Un thème' }]) {
      assert.equal(refuse(texteAutour({ ...CONTENU_VALIDE, t })), 'TEXTE_ABIME', JSON.stringify(t));
    }
    assert.deepEqual(themesLus, []);
  });
});

describe('alibis de la famille confiés au jeu qui les gère', () => {
  it('retrouve exactement les alibis encodés, sous une clé courte', () => {
    const texte = encoderReglages(REGLAGES);
    const donnees = texte.split(':')[2];
    const contenu = JSON.parse(Buffer.from(donnees, 'base64url').toString('utf8')) as {
      a?: unknown;
    };

    assert.deepEqual(contenu.a, REGLAGES.alibisFamille);
    assert.deepEqual(decoderReglages(texte), { ok: true, reglages: REGLAGES });
  });

  it('n’écrit aucune clé d’alibis quand les réglages n’en disent rien', () => {
    const sansAlibis = sansLesAlibis(REGLAGES);
    const texte = encoderReglages(sansAlibis);
    const donnees = texte.split(':')[2];
    const contenu = JSON.parse(Buffer.from(donnees, 'base64url').toString('utf8')) as object;

    assert.deepEqual(Object.keys(contenu), ['j', 'p', 'm', 't', 'r']);
    assert.deepEqual(decoderReglages(texte), { ok: true, reglages: sansAlibis });
  });

  it('retrouve une liste d’alibis vide, distincte d’une liste absente', () => {
    const vides: Reglages = { ...REGLAGES, alibisFamille: [] };

    assert.deepEqual(decoderReglages(encoderReglages(vides)), { ok: true, reglages: vides });
  });

  it('fait relire au jeu les alibis apportés, tels qu’ils sont arrivés', () => {
    alibisLus.length = 0;
    const a = ['  Chez   mamie Jeanne '];

    const resultat = decoderReglages(texteAutour({ ...CONTENU_VALIDE, a }));

    assert.deepEqual(alibisLus, [a]);
    assert.ok(resultat.ok);
    assert.deepEqual(resultat.reglages.alibisFamille, ['Chez mamie Jeanne']);
  });

  it('accepte un texte d’avant les alibis, sans les montrer au jeu', () => {
    alibisLus.length = 0;
    const t = ['Une manie de tonton Gérard'];

    const resultat = decoderReglages(texteAutour({ ...CONTENU_VALIDE, t }));

    assert.ok(resultat.ok);
    assert.equal('alibisFamille' in resultat.reglages, false);
    assert.deepEqual(resultat.reglages.themesFamille, t);
    assert.deepEqual(alibisLus, []);
  });

  it('refuse le texte entier dès que le jeu écarte un seul alibi', () => {
    for (const a of [[''], ['Chez mamie', 3], ['Chez mamie', null]]) {
      assert.equal(refuse(texteAutour({ ...CONTENU_VALIDE, a })), 'TEXTE_ABIME', JSON.stringify(a));
    }
  });

  it('refuse des alibis qui ne forment pas une liste, sans même les montrer au jeu', () => {
    alibisLus.length = 0;

    for (const a of ['Chez mamie', null, 3, { 0: 'Chez mamie' }]) {
      assert.equal(refuse(texteAutour({ ...CONTENU_VALIDE, a })), 'TEXTE_ABIME', JSON.stringify(a));
    }
    assert.deepEqual(alibisLus, []);
  });
});
