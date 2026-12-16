// @ts-check
const eslint = require('@eslint/js');
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

// Code TypeScript pur : il ne doit jamais dépendre d'Angular (règle de dépendance de l'architecture).
const CODE_PUR = [
  'src/app/**/domaine/**/*.ts',
  'src/app/**/session/**/*.ts',
  'src/app/core/**/*.ts',
];
// Les enveloppes Angular de core, et leurs tests.
const ENVELOPPES_ANGULAR = [
  'src/app/core/**/*.service.ts',
  'src/app/core/**/*.service.spec.ts',
  'src/app/core/**/*.token.ts',
];

const INTERDIT_ANGULAR = {
  group: ['@angular/*'],
  message:
    'Le domaine, la session et les modules purs de core restent en TypeScript pur : passe par une enveloppe *.service.ts.',
};
// Le cœur de l'application ne connaît aucun jeu : un jeu lui fournit ce dont il a besoin
// par une abstraction (interface, jeton) que core définit.
const INTERDIT_JEUX = {
  group: ['**/games/**'],
  message:
    'core ne connaît aucun jeu : définis une abstraction dans core (interface, jeton) et fais-la fournir par le jeu.',
};

// L'écran des joueurs sert à tous les jeux : il ne dépend d'aucun en particulier.
const INTERDIT_JEUX_AUX_JOUEURS = {
  group: ['**/games/**'],
  message:
    'L’écran des joueurs ne connaît aucun jeu : passe par une abstraction de core (interface, jeton) que le jeu fournit.',
};

module.exports = defineConfig([
  {
    ignores: ['dist/', 'out-tsc/', '.angular/', 'coverage/', 'playwright-report/', 'test-results/'],
  },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      // Les espaces fines insécables de la typographie française sont voulues dans les textes.
      'no-irregular-whitespace': ['error', { skipStrings: true, skipTemplates: true }],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' },
      ],
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],
    },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
  },
  // Pour une même règle, le dernier bloc qui s'applique à un fichier l'emporte : les modules purs
  // de core reprennent donc les deux interdictions.
  {
    files: CODE_PUR,
    ignores: ENVELOPPES_ANGULAR,
    rules: {
      'no-restricted-imports': ['error', { patterns: [INTERDIT_ANGULAR] }],
    },
  },
  {
    files: ['src/app/core/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [INTERDIT_JEUX] }],
    },
  },
  {
    files: ['src/app/joueurs/**/*.ts'],
    // Les tests de composants branchent le vrai jeu, comme la configuration de l'application.
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [INTERDIT_JEUX_AUX_JOUEURS] }],
    },
  },
  {
    files: ['src/app/core/**/*.ts'],
    ignores: ENVELOPPES_ANGULAR,
    rules: {
      'no-restricted-imports': ['error', { patterns: [INTERDIT_ANGULAR, INTERDIT_JEUX] }],
    },
  },
]);
