import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHEMIN = fileURLToPath(new URL('./questions.json', import.meta.url));

/** Une famille cochée seule suffit à la plus longue partie (5 manches de 5 questions) sans redite. */
const MINIMUM_PAR_FAMILLE = 25;
const MINIMUM_EN_TOUT = 120;

/** Les familles proposées à cocher, dans l'ordre de l'écran de configuration. */
const FAMILLES_CONNUES: readonly (readonly [string, string])[] = [
  ['nature-et-sciences', 'Nature et sciences'],
  ['geographie', 'Géographie'],
  ['histoire-et-culture', 'Histoire et culture'],
  ['chiffres-et-jeux', 'Chiffres et jeux'],
];

/** Des questions de cahier d'école : calcul mental, figures, animaux de livre d'images. */
const QUESTIONS_D_ECOLE =
  /\d\s×\s\d|combien font|douzaines?|zéros|côtés|sommets|pyramide|triangle|pattes|combien d’ailes|bosses|femelle|barrit|aimant|combien de dents|dents de lait|enfants?|(?<!\p{L})conte |bougies|que vaut [LCDM]\s/iu;

interface FamilleBrute {
  readonly id: unknown;
  readonly nom: unknown;
  readonly questions: unknown;
}
/** Au-delà, la question ne tient plus sur l'écran d'un téléphone de 360 px en grand texte. */
const LONGUEUR_MAXIMALE_D_UNE_QUESTION = 90;
/** Un choix tient sur une ou deux lignes de son bouton, à 360 px en grand texte. */
const LONGUEUR_MAXIMALE_D_UN_CHOIX = 28;
/** Un mot plus long serait coupé lettre par lettre sur un écran de 360 px en grand texte. */
const LONGUEUR_MAXIMALE_D_UN_MOT = 14;

interface QuestionBrute {
  readonly question: unknown;
  readonly choix: unknown;
  readonly reponse: unknown;
}

interface Question {
  readonly question: string;
  readonly choix: string[];
  readonly reponse: string;
}

function charger(): { familles: unknown } {
  return JSON.parse(readFileSync(CHEMIN, 'utf8'));
}

function familles(): FamilleBrute[] {
  return charger().familles as FamilleBrute[];
}

function questions(): Question[] {
  return familles().flatMap((famille) => famille.questions as Question[]);
}

function nombreDans(id: string): number {
  const famille = familles().find((candidate) => candidate.id === id);
  return (famille?.questions as unknown[] | undefined)?.length ?? 0;
}

/** Sans casse, sans accents, sans ponctuation : deux écritures du même texte se confondent. */
const normaliser = (texte: string): string =>
  texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const textes = (question: Question): string[] => [question.question, ...question.choix];

describe('données questions.json', () => {
  it('est un JSON valide de la forme { familles: [{ id, nom, questions: [{ question, choix, reponse }] }] }', () => {
    const donnees = charger();
    assert.ok(donnees !== null && typeof donnees === 'object' && !Array.isArray(donnees));
    assert.deepEqual(Object.keys(donnees), ['familles']);
    assert.ok(Array.isArray(donnees.familles));
    for (const famille of familles()) {
      assert.deepEqual(Object.keys(famille), ['id', 'nom', 'questions']);
      assert.ok(Array.isArray(famille.questions), String(famille.id));
    }
    for (const brute of questions() as unknown as QuestionBrute[]) {
      assert.deepEqual(Object.keys(brute).sort(), ['choix', 'question', 'reponse']);
      assert.equal(typeof brute.question, 'string');
      assert.equal(typeof brute.reponse, 'string');
      assert.ok(Array.isArray(brute.choix), String(brute.question));
      for (const choix of brute.choix as unknown[]) {
        assert.equal(typeof choix, 'string', String(brute.question));
      }
    }
  });

  it('range chaque question dans une famille connue, dans l’ordre de l’écran', () => {
    assert.deepEqual(
      familles().map((famille) => [famille.id, famille.nom]),
      FAMILLES_CONNUES,
    );
  });

  it(`a au moins ${MINIMUM_PAR_FAMILLE} questions dans chaque famille`, () => {
    for (const [id] of FAMILLES_CONNUES) {
      const nombre = nombreDans(id);
      assert.ok(nombre >= MINIMUM_PAR_FAMILLE, `${nombre} questions dans ${id}`);
    }
  });

  it(`a au moins ${MINIMUM_EN_TOUT} questions en tout`, () => {
    assert.ok(questions().length >= MINIMUM_EN_TOUT, `${questions().length} questions`);
  });

  it('ne pose plus les questions trop faciles pour une tablée d’adultes', () => {
    const tropFaciles = new Set(
      [
        'Quel animal miaule ?',
        'Combien de doigts a-t-on sur une main ?',
        'Combien de nains vivent avec Blanche-Neige ?',
        'Quel est le contraire de grand ?',
        'Combien de jours compte une semaine ?',
      ].map(normaliser),
    );
    for (const { question } of questions()) {
      assert.ok(!tropFaciles.has(normaliser(question)), question);
    }
  });

  it('ne pose aucune question de cahier d’école', () => {
    for (const { question } of questions()) {
      assert.doesNotMatch(question, QUESTIONS_D_ECOLE, question);
    }
  });

  it('ne pose jamais deux fois la même question, même écrite autrement ou dans une autre famille', () => {
    const vues = new Map<string, string>();
    for (const { question } of questions()) {
      const cle = normaliser(question);
      assert.ok(!vues.has(cle), `« ${question} » fait doublon avec « ${vues.get(cle)} »`);
      vues.set(cle, question);
    }
  });

  it('propose trois choix différents à chaque question', () => {
    for (const { question, choix } of questions()) {
      assert.equal(choix.length, 3, question);
      // Les signes comptent ici : « −10 °C » et « 10 °C » sont deux choix bien différents.
      const cles = choix.map((un) =>
        un
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase(),
      );
      assert.equal(new Set(cles).size, 3, `choix en double : ${question}`);
    }
  });

  it('a sa bonne réponse parmi les choix, une seule fois', () => {
    for (const { question, choix, reponse } of questions()) {
      assert.equal(choix.filter((un) => un === reponse).length, 1, question);
    }
  });

  it('n’a que des textes non vides, sans espaces superflus', () => {
    for (const question of questions()) {
      for (const texte of textes(question)) {
        assert.ok(texte.length > 0, question.question);
        assert.equal(texte, texte.trim(), texte);
        assert.doesNotMatch(texte, /\s{2,}/, texte);
      }
    }
  });

  it(`a des questions de ${LONGUEUR_MAXIMALE_D_UNE_QUESTION} caractères au plus et des choix de ${LONGUEUR_MAXIMALE_D_UN_CHOIX}`, () => {
    for (const { question, choix } of questions()) {
      assert.ok(
        question.length <= LONGUEUR_MAXIMALE_D_UNE_QUESTION,
        `${question.length} caractères : ${question}`,
      );
      for (const un of choix) {
        assert.ok(un.length <= LONGUEUR_MAXIMALE_D_UN_CHOIX, `${un.length} caractères : ${un}`);
      }
    }
  });

  it('n’a aucun mot trop long pour un petit écran', () => {
    for (const question of questions()) {
      for (const texte of textes(question)) {
        for (const mot of texte.split(/[\s-]+/)) {
          assert.ok(mot.length <= LONGUEUR_MAXIMALE_D_UN_MOT, `« ${mot} » dans « ${texte} »`);
        }
      }
    }
  });

  it('écrit chaque question avec une majuscule et un point d’interrogation précédé d’une espace insécable', () => {
    for (const { question } of questions()) {
      assert.match(question, /^\p{Lu}/u, question);
      assert.match(question, /[^\s]\u00a0\?$/, question);
      assert.equal(question.match(/\?/g)?.length, 1, question);
    }
  });

  it('écrit chaque choix comme une étiquette : majuscule ou chiffre au début, pas de point à la fin', () => {
    for (const { choix } of questions()) {
      for (const un of choix) {
        assert.match(un, /^[\p{Lu}\d−]/u, un);
        assert.doesNotMatch(un, /[.!?…:;,]$/, un);
      }
    }
  });

  it('respecte la typographie française : apostrophe courbe, guillemets français, espaces insécables', () => {
    for (const question of questions()) {
      for (const texte of textes(question)) {
        assert.doesNotMatch(texte, /['"]/, texte);
        assert.doesNotMatch(texte, /« | »| [?!:;]/, texte);
        assert.doesNotMatch(texte, /\d \d/, texte);
      }
    }
  });

  it('reprend la question de l’exemple des règles du jeu', () => {
    assert.ok(
      questions().some(
        ({ question, choix, reponse }) =>
          question === 'Combien de cœurs a une pieuvre\u00a0?' &&
          [...choix].sort().join() === '1,2,3' &&
          reponse === '3',
      ),
    );
  });
});
