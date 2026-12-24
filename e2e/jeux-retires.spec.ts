import { expect, test, type Page } from '@playwright/test';

/**
 * La guirlande, Le chrono à l'aveugle et Le grain de sable ont été retirés. Un téléphone qui y a joué garde leurs
 * parties, leurs réglages et leurs soirées : rien de tout cela ne doit gêner, ni se perdre.
 */
test.use({ timezoneId: 'Europe/Paris' });

const PREFIXE = 'games-4real:v1:';
const PRENOMS = ['Alice', 'Bruno', 'Chloé'];

const SESSION_GUIRLANDE = {
  version: 1,
  configuration: { prenoms: PRENOMS, tours: 1, deuxPapillotes: false, aRebours: false },
  manche: 1,
  guirlande: ['rouge', 'vert'],
  enLice: [true, true, true],
  joueur: 2,
  rejouees: 1,
  ajoutees: 0,
  justes: [0, 1, 1],
  manchesJouees: [],
  etape: { phase: 'jeu' },
};

const SESSION_CHRONO = {
  version: 1,
  configuration: { prenoms: PRENOMS, manches: 3, sansDepasser: false, sansRepere: false },
  manche: 1,
  joueur: 1,
  temps: [962, null, null],
  manchesJouees: [],
  etape: { phase: 'chrono', depart: 1_234.5 },
};

const PRENOMS_GRAIN = [...PRENOMS, 'David'];

const SESSION_GRAIN = {
  version: 1,
  configuration: { prenoms: PRENOMS_GRAIN },
  saboteur: 2,
  questions: Array.from({ length: 12 }, (_, rang) => `Qui de nous, question ${rang} ?`),
  manchesJouees: [],
  votes: [],
  manche: 1,
  joueur: 0,
  ecarts: [null, null, null, null],
  annonces: [null, null, null, null],
  etape: { phase: 'passage' },
};

const partie = (jeu: string) => ({
  jeu,
  vainqueur: 'gagnant',
  joueurs: PRENOMS.map((prenom, rang) => ({
    prenom,
    role: rang === 0 ? 'gagnant' : 'joueur',
    tourElimination: rang === 0 ? null : rang,
  })),
});

/** Tout ce que l'ancienne version laisse sur l'appareil, dernier jeu lancé compris. */
const APPAREIL = {
  joueurs: PRENOMS,
  scores: [
    { prenom: 'Alice', points: 9 },
    { prenom: 'Bruno', points: 5 },
  ],
  historique: [partie('la-guirlande'), partie('le-chrono'), partie('le-chrono')],
  palmares: [
    {
      date: new Date('2026-12-20T23:00:00+01:00').getTime(),
      classement: [{ rang: 1, prenom: 'Chloé', points: 12 }],
      parties: [
        { jeu: 'la-guirlande', nombre: 2 },
        { jeu: 'intrus', nombre: 1 },
      ],
    },
  ],
  'la-guirlande:session': SESSION_GUIRLANDE,
  'la-guirlande:reglages': { tours: 2, deuxPapillotes: true, aRebours: false },
  'le-chrono:session': SESSION_CHRONO,
  'le-chrono:reglages': { manches: 5, sansDepasser: true, sansRepere: false },
  'le-grain-de-sable:session': SESSION_GRAIN,
  'le-grain-de-sable:questions-posees': SESSION_GRAIN.questions,
};

async function installer(page: Page, contenu: Readonly<Record<string, unknown>>): Promise<void> {
  await page.goto('./');
  await page.evaluate(
    ({ prefixe, contenu }) => {
      for (const [cle, valeur] of Object.entries(contenu)) {
        localStorage.setItem(prefixe + cle, JSON.stringify(valeur));
      }
    },
    { prefixe: PREFIXE, contenu },
  );
  await page.reload();
  await expect(page.getByRole('heading', { name: 'La Veillée', level: 1 })).toBeVisible();
}

function noterLesErreurs(page: Page): string[] {
  const erreurs: string[] = [];
  page.on('pageerror', (erreur) => erreurs.push(erreur.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      erreurs.push(message.text());
    }
  });
  return erreurs;
}

for (const jeu of ['la-guirlande', 'le-chrono', 'le-grain-de-sable']) {
  test(`un téléphone avec une partie en cours et « ${jeu} » en dernier jeu : ni reprise, ni « Rejouer », ses adresses ramènent à l’accueil`, async ({
    page,
  }) => {
    const erreurs = noterLesErreurs(page);
    await installer(page, { ...APPAREIL, 'dernier-jeu': jeu });

    await expect(page.getByRole('link', { name: /^L’intrus/ })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Reprendre la partie' })).toHaveCount(0);
    await expect(page.getByTestId('rejouer')).toHaveCount(0);
    await expect(page.getByText(/guirlande|chrono à l’aveugle|grain de sable/i)).toHaveCount(0);

    // Un favori ou un onglet resté ouvert sur n'importe quel écran du jeu.
    for (const adresse of [jeu, `${jeu}/partie`, `${jeu}/rejouer`]) {
      await page.goto('./#/joueurs');
      await expect(page.getByRole('heading', { name: 'Les joueurs', level: 1 })).toBeVisible();
      await page.goto(`./#/${adresse}`);
      await expect(page).toHaveURL(/#\/$/);
      await expect(page.getByRole('heading', { name: 'La Veillée', level: 1 })).toBeVisible();
    }
    expect(erreurs).toEqual([]);
  });
}

test('la partie en cours d’un jeu gardé reste proposée à côté de celles des jeux retirés', async ({
  page,
}) => {
  await installer(page, { joueurs: PRENOMS });
  await page.goto('./#/la-bombe');
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie de La bombe – La Veillée');

  await installer(page, { ...APPAREIL, 'dernier-jeu': 'le-chrono' });

  await expect(page.getByText('Une partie de La bombe est en cours.')).toBeVisible();
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await expect(page).toHaveTitle('Partie de La bombe – La Veillée');
});

test('la soirée commencée avec ces jeux se termine, et le palmarès les nomme encore', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-24T23:30:00+01:00'));
  await installer(page, { ...APPAREIL, 'dernier-jeu': 'la-guirlande' });

  await page.getByRole('link', { name: 'Le classement de la soirée' }).click();
  await page.getByRole('link', { name: 'Terminer la soirée' }).click();
  await page.getByRole('button', { name: 'Nouvelle soirée' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Nouvelle soirée' }).click();
  await page.getByRole('link', { name: 'Le classement de la soirée' }).click();
  await page.getByRole('link', { name: 'Le palmarès des soirées' }).click();

  await expect(page.getByTestId('parties-soiree')).toHaveText([
    '3 parties : 1 à La guirlande et 2 au Chrono à l’aveugle',
    '3 parties : 2 à La guirlande et 1 à L’intrus',
  ]);
});

/** Copié d'une version d'avant même ces deux jeux (16 décembre 2026) : le format n'a pas bougé. */
const TEXTE_ANCIEN =
  'PAPILLOTES:1:eyJqIjpbIkNobG_DqSIsIkplYW4tQmFwdGlzdGUiLCJCcnVubyJdLCJwIjpbIkJydW5vIl0sIm0iOltbIk1hbWllIEplYW5uZSIsIlRhdGEgT2RpbGUiXV0sInIiOnsiYSI6InRvdWNoZXIiLCJzIjpmYWxzZSwidiI6dHJ1ZSwiZyI6dHJ1ZSwiYyI6bnVsbH19:034a81cb';

test('un texte de transfert d’une ancienne version se reprend sur un téléphone qui a joué à ces jeux', async ({
  page,
}) => {
  await installer(page, { ...APPAREIL, 'dernier-jeu': 'le-chrono' });
  await page.goto('./#/joueurs');
  await page.getByRole('heading', { name: 'Changer de téléphone' }).click();
  await page.getByLabel('Colle ici le texte copié').fill(TEXTE_ANCIEN);
  await expect(page.getByTestId('apercu-reprise')).toHaveText(
    'À reprendre : 3 joueurs, 1 paire de mots.',
  );
  await page.getByRole('button', { name: 'Reprendre ces réglages' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remplacer les joueurs' }).click();
  await expect(page.getByTestId('message-reprise')).toContainText('C’est repris');
  await expect(page.getByTestId('prenom')).toHaveText(['Chloé', 'Jean-Baptiste', 'Bruno']);

  await page.goto('./');
  await expect(page.getByTestId('rejouer')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Reprendre la partie' })).toHaveCount(0);
});
