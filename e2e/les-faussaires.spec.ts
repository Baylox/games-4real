import { expect, test, type Page, type TestInfo } from '@playwright/test';

import { lignesDuClassement } from './classement';
import { AFFICHAGES, choisirLAffichage } from './confort';

const PRENOMS = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid'];

/** Les plus longs prénoms d'une tablée, pour éprouver un téléphone étroit. */
const PRENOMS_LONGS = [
  'Marie-Christine',
  'Maximilien',
  'Jean-Baptiste',
  'Anne-Charlotte',
  'Bernadette',
  'Christophe',
];

/** Les nuits d'une partie à 5 joueurs et plus ; à 4, il n'y en a que deux. */
const TROIS_NUITS = 3;

/** Plus que le délai anti double toucher : le toucher suivant est pris en compte. */
const UN_INSTANT = 600;

type Camp = 'honnête' | 'faussaire';

interface Lecture {
  readonly camp: Camp;
  readonly sujet: string;
  readonly dit: Camp;
  /** Sous le télégramme : ce que change le choix, et qui est déjà truqué. */
  readonly aide: string;
}

type Nuit = ReadonlyMap<string, Lecture>;

/** Ce qu'on vérifie à l'arrivée de chaque écran, dans les scénarios à 360 px. */
type Verification = (nom: string) => Promise<void>;
const rienAVerifier: Verification = async () => undefined;

const titre = (page: Page) => page.getByRole('heading', { level: 1 });

async function inscrireLesJoueurs(page: Page, prenoms: readonly string[]): Promise<void> {
  await page.goto('./');
  await page.getByRole('link', { name: 'Ajouter des joueurs' }).click();
  const champ = page.getByLabel('Prénom', { exact: true });
  for (const prenom of prenoms) {
    await champ.fill(prenom);
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  }
  await expect(page.getByTestId('joueur')).toHaveCount(prenoms.length);
}

async function ouvrirLesFaussaires(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Choisir un jeu' }).click();
  await page.getByRole('link', { name: /^Les faussaires/ }).click();
  await expect(titre(page)).toHaveText('Les faussaires');
}

async function lancer(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie des Faussaires – La Veillée');
}

async function commencerUnePartie(page: Page, prenoms: readonly string[]): Promise<void> {
  await page.clock.install();
  await inscrireLesJoueurs(page, prenoms);
  await ouvrirLesFaussaires(page);
  await lancer(page);
}

/** Touche un bouton, une fois passé le délai anti double toucher. */
async function toucher(page: Page, libelle: string): Promise<void> {
  const bouton = page.getByRole('button', { name: libelle, exact: true });
  // Le délai part de l'arrivée de l'écran : l'attendre avant d'avancer l'horloge.
  await expect(bouton).toBeVisible();
  await page.clock.fastForward(UN_INSTANT);
  await bouton.click();
}

/** Touche un prénom, puis valide. */
async function choisir(page: Page, prenom: string, libelle: string): Promise<void> {
  await page.getByTestId('choix').filter({ hasText: prenom }).click();
  await toucher(page, libelle);
}

/** Le joueur maintient le bouton : son camp et son télégramme ne sont à l'écran que le temps de l'appui. */
async function lireSonTelegramme(
  page: Page,
  pendantLAppui: () => Promise<void> = async () => undefined,
): Promise<Lecture> {
  const carte = page.getByTestId('telegramme');
  const bouton = page.getByTestId('bouton-mot');
  await expect(carte).toHaveCount(0);
  await bouton.hover();
  const avant = await bouton.boundingBox();
  // Une fois passé le délai anti double toucher, comme un joueur qui vient de prendre le téléphone.
  await page.clock.fastForward(UN_INSTANT);
  await page.mouse.down();
  const camp = (await page.getByTestId('camp').textContent()) ?? '';
  const texte = ((await page.getByTestId('texte-telegramme').textContent()) ?? '').trim();
  const aide = ((await page.getByTestId('aide-telegramme').textContent()) ?? '').trim();
  // La carte qui s'ouvre ne fait pas bouger le bouton sous le doigt.
  expect(await bouton.boundingBox()).toEqual(avant);
  await pendantLAppui();
  await page.mouse.up();
  await expect(carte).toHaveCount(0);
  const lu = /^(.+) est (honnête|faussaire)$/.exec(texte);
  expect(lu, texte).not.toBeNull();
  return {
    camp: camp.includes('Tu es faussaire') ? 'faussaire' : 'honnête',
    sujet: lu?.[1] ?? '',
    dit: (lu?.[2] ?? 'honnête') as Camp,
    aide,
  };
}

/**
 * Après le choix, chacun lit en secret ce qu'il change : qui lira un faux, pour un faussaire. S'il a
 * touché son complice, la confirmation nomme l'honnête tiré au sort à sa place.
 */
async function lireLaConfirmation(
  page: Page,
  pendantLAppui: () => Promise<void> = async () => undefined,
): Promise<string> {
  await expect(titre(page)).toHaveText('Ton choix est noté');
  const carte = page.getByTestId('confirmation');
  await expect(carte).toHaveCount(0);
  await page.getByTestId('bouton-mot').hover();
  await page.clock.fastForward(UN_INSTANT);
  await page.mouse.down();
  const texte = ((await page.getByTestId('effet').textContent()) ?? '').trim();
  await expect(page.getByTestId('conseil')).toHaveText(/^Conseil\s:/);
  await pendantLAppui();
  await page.mouse.up();
  await expect(carte).toHaveCount(0);
  return texte;
}

/**
 * Une nuit entière. `seFier` : le prénom que touche chacun ; jamais appelé la dernière nuit. `victimes`
 * reçoit les prénoms de ceux qui liront un faux la nuit suivante, tels que les faussaires les ont lus.
 */
async function passerLaNuit(
  page: Page,
  numero: number,
  lecteurs: readonly string[],
  seFier: (prenom: string, lectures: Nuit) => string,
  verifier: Verification = rienAVerifier,
  nuits = TROIS_NUITS,
  victimes = new Set<string>(),
): Promise<Nuit> {
  const lectures = new Map<string, Lecture>();
  /** L'honnête que le premier faussaire de la nuit vient de truquer. */
  let dejaTruque: string | null = null;
  for (const [rang, prenom] of lecteurs.entries()) {
    const dernier = rang === lecteurs.length - 1;
    await expect(titre(page)).toHaveText(`Passe le téléphone à ${prenom}`);
    await expect(page.getByTestId('moment')).toHaveText(`Nuit ${numero}`);
    await verifier(`nuit${numero}-lecture-${rang + 1}`);
    lectures.set(
      prenom,
      await lireSonTelegramme(page, () => verifier(`nuit${numero}-carte-${rang + 1}`)),
    );
    if (numero < nuits) {
      await toucher(page, 'C’est lu');
      await expect(titre(page)).toHaveText('À qui fais-tu le plus confiance\u00a0?');
      await expect(page.getByTestId('choix').filter({ hasText: prenom })).toHaveCount(0);
      if (rang === 0) {
        await verifier(`nuit${numero}-confiance`);
      }
      const choisi = seFier(prenom, lectures);
      await choisir(page, choisi, 'Valider');
      await expect(titre(page)).toHaveText('Ton choix est noté');
      if (rang === 0) {
        await verifier(`nuit${numero}-confirmation-1`);
      }
      const faussaire = lectures.get(prenom)?.camp === 'faussaire';
      // Le second faussaire, et lui seul, sait qui son complice a déjà truqué.
      expect(lectures.get(prenom)?.aide).toBe(
        !faussaire
          ? 'Peut-être faux. Ton choix ne change rien.'
          : dejaTruque === null
            ? 'Toujours vrai. Choisis qui lira un faux.'
            : `Toujours vrai. ${dejaTruque} lira déjà du faux.`,
      );
      const effet = await lireLaConfirmation(page, async () => {
        if (faussaire || rang === 0) {
          await verifier(`nuit${numero}-carte-effet-${rang + 1}`);
        }
      });
      if (faussaire) {
        const lu = /^(?:(.+) est avec toi\. )?La nuit prochaine, (.+) lira un faux\.$/.exec(effet);
        expect(lu, effet).not.toBeNull();
        expect(lu?.[1] ?? lu?.[2]).toBe(choisi);
        victimes.add(lu?.[2] ?? '');
        dejaTruque = lu?.[2] ?? null;
      } else {
        expect(effet).toMatch(
          /^Ton choix ne change rien\. Il cache (le faussaire|les faussaires)\.$/,
        );
      }
      await toucher(page, dernier ? 'Commencer le débat' : 'Joueur suivant');
    } else {
      await toucher(page, dernier ? 'Commencer le débat' : 'Joueur suivant');
    }
  }
  await expect(titre(page)).toHaveText(
    /^Cette nuit, (un honnête a|un ou deux honnêtes ont) lu un faux télégramme\.$/,
  );
  await expect(page.getByTestId('moment')).toHaveText(`Jour ${numero}`);
  await verifier(`jour${numero}-debat`);
  return lectures;
}

/** Du débat au décompte (ou à l'égalité) : chacun désigne en secret son suspect. */
async function voter(
  page: Page,
  votants: readonly string[],
  designer: (votant: string) => string,
  verifier: Verification = rienAVerifier,
): Promise<void> {
  await toucher(page, 'Passer au vote');
  for (const [rang, votant] of votants.entries()) {
    await expect(titre(page)).toHaveText(`Passe le téléphone à ${votant}`);
    await expect(page.getByTestId('choix').filter({ hasText: votant })).toHaveCount(0);
    if (rang === 0) {
      await verifier('vote');
    }
    await choisir(
      page,
      designer(votant),
      rang === votants.length - 1 ? 'Compter les voix' : 'Joueur suivant',
    );
  }
}

/** « de Paul », « d’Emma » */
const de = (prenom: string): string => (/^[AEÉIOUY]/.test(prenom) ? `d’${prenom}` : `de ${prenom}`);

/** Tout le monde désigne `designe`, qui désigne `autre`, puis son camp est révélé. */
async function designer(
  page: Page,
  votants: readonly string[],
  designe: string,
  autre: string,
  camp: Camp,
  verifier: Verification = rienAVerifier,
): Promise<void> {
  await voter(page, votants, (votant) => (votant === designe ? autre : designe), verifier);
  await expect(titre(page)).toHaveText(`La table désigne ${designe}`);
  await verifier('depouillement');
  await toucher(page, `Révéler le camp ${de(designe)}`);
  await expect(titre(page)).toHaveText(`${designe} est ${camp}`);
  await verifier(`revelation-${camp}`);
}

/** À une petite table : tout le monde montre du doigt, et l'on touche une fois le plus montré. */
async function accuser(
  page: Page,
  suspects: readonly string[],
  designe: string,
  camp: Camp,
  verifier: Verification = rienAVerifier,
): Promise<void> {
  await toucher(page, 'Passer au vote');
  await expect(titre(page)).toHaveText('Qui est faussaire\u00a0?');
  await expect(page.getByTestId('chapeau-choix')).toHaveText(
    'Comptez jusqu’à trois, puis montrez tous un autre joueur du doigt. Touchez le plus montré.',
  );
  await expect(page.getByTestId('aide-choix')).toHaveText(
    /^En cas d’égalité, (\S+) tranche\. Si \1 est à égalité, \S+ tranche\.$/,
  );
  await expect(page.getByTestId('choix')).toHaveText([...suspects]);
  await verifier('accusation');
  await choisir(page, designe, `Révéler le camp ${de(designe)}`);
  await expect(titre(page)).toHaveText(`${designe} est ${camp}`);
  await verifier(`revelation-${camp}`);
}

const auCamp = (nuit: Nuit, camp: Camp): string[] =>
  [...nuit].filter(([, lecture]) => lecture.camp === camp).map(([prenom]) => prenom);

/** Ceux dont le télégramme disait le contraire de la vérité. */
const lecteursDeFaux = (nuit: Nuit, faussaires: readonly string[]): string[] =>
  [...nuit]
    .filter(([, { sujet, dit }]) => (dit === 'faussaire') !== faussaires.includes(sujet))
    .map(([prenom]) => prenom);

test('les honnêtes gagnent à la troisième nuit, malgré les télégrammes truqués', async ({
  page,
}) => {
  test.slow();
  await commencerUnePartie(page, PRENOMS);

  // Première nuit : un ou deux faux, toujours chez des honnêtes. Les choix se font en aveugle.
  const seFier = (prenom: string): string =>
    PRENOMS[(PRENOMS.indexOf(prenom) + 1) % PRENOMS.length];
  const victimes = new Set<string>();
  const premiere = await passerLaNuit(
    page,
    1,
    PRENOMS,
    seFier,
    rienAVerifier,
    TROIS_NUITS,
    victimes,
  );
  await expect(titre(page)).toContainText('un ou deux honnêtes');
  const faussaires = auCamp(premiere, 'faussaire');
  const honnetes = auCamp(premiere, 'honnête');
  expect(faussaires).toHaveLength(2);
  const faux = lecteursDeFaux(premiere, faussaires);
  expect([1, 2]).toContain(faux.length);
  expect(faux.every((prenom) => honnetes.includes(prenom))).toBe(true);
  await expect(page.getByTestId('enjeu')).toContainText('Vous avez droit à une seule erreur.');

  // Une erreur : un honnête désigné, qui reste en jeu.
  await designer(page, PRENOMS, honnetes[0], honnetes[1], 'honnête');
  await toucher(page, 'Commencer la nuit 2');

  // Seconde nuit : le faux est chez les honnêtes que la confirmation a nommés, et nulle part ailleurs.
  const deuxieme = await passerLaNuit(page, 2, PRENOMS, (prenom) =>
    prenom === honnetes[1] ? honnetes[2] : honnetes[1],
  );
  expect(lecteursDeFaux(deuxieme, faussaires).sort()).toEqual([...victimes].sort());
  expect([...deuxieme.values()].some(({ sujet }) => sujet === honnetes[0])).toBe(false);
  // Personne ne relit le même télégramme.
  for (const [prenom, { sujet }] of deuxieme) {
    expect(sujet).not.toBe(premiere.get(prenom)?.sujet);
  }
  await expect(titre(page)).toContainText('un ou deux honnêtes');

  // Un faussaire démasqué : il ne reçoit plus le téléphone.
  const [demasque, dernier] = faussaires;
  await designer(
    page,
    PRENOMS,
    demasque,
    honnetes[0] === demasque ? honnetes[1] : dernier,
    'faussaire',
  );
  await toucher(page, 'Commencer la nuit 3');
  const restants = PRENOMS.filter((prenom) => prenom !== demasque);
  const troisieme = await passerLaNuit(page, 3, restants, () => '');
  expect(lecteursDeFaux(troisieme, faussaires)).toEqual([honnetes[1]]);
  await expect(titre(page)).toContainText('un honnête a lu');
  await expect(page.getByTestId('enjeu')).toContainText('le prochain vote décide de tout');
  await expect(page.getByTestId('revele')).toHaveCount(2);

  await designer(page, restants, dernier, honnetes[1], 'faussaire');
  await toucher(page, 'Voir toute l’histoire');
  await expect(titre(page)).toHaveText('Les honnêtes gagnent');
  await expect(page.getByTestId('chapeau-fin')).toHaveText(
    `Les faussaires étaient ${demasque} et ${dernier}.`,
  );
  const journees = page.getByTestId('journee');
  await expect(journees).toHaveCount(3);
  await expect(journees.nth(0)).toContainText('truqué d’avance');
  await expect(journees.nth(2).getByTestId('faux')).toHaveText(
    new RegExp(
      `^\\s*${honnetes[1]} a lu .* C’était faux, truqué par ${dernier} pendant la nuit 2\\.\\s*$`,
    ),
  );

  // Le jeu ne rapporte aucun point : rien au classement, rien à reprendre.
  await toucher(page, 'Retour à l’accueil');
  await expect(titre(page)).toHaveText('La Veillée');
  expect(await lignesDuClassement(page)).toEqual([]);
  await expect(page.getByRole('link', { name: 'Reprendre la partie' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Rejouer aux Faussaires' })).toBeVisible();
});

test('les faussaires gagnent à la seconde erreur, après un vote à égalité tranché par la table', async ({
  page,
}) => {
  test.slow();
  await commencerUnePartie(page, PRENOMS);
  const auHasard = (prenom: string): string =>
    PRENOMS[(PRENOMS.indexOf(prenom) + 2) % PRENOMS.length];
  const nuit = await passerLaNuit(page, 1, PRENOMS, auHasard);
  const [un, deux, trois] = auCamp(nuit, 'honnête');

  // Trois voix chacun : la table montre du doigt, le téléphone nomme qui tranche.
  const camps = new Map([[un, deux]]);
  for (const votant of PRENOMS.filter((prenom) => prenom !== un)) {
    const pourDeux = [...camps.values()].filter((suspect) => suspect === deux).length;
    camps.set(votant, votant !== deux && pourDeux < 3 ? deux : un);
  }
  await voter(page, PRENOMS, (votant) => camps.get(votant) ?? '');
  await expect(titre(page)).toHaveText(`Égalité entre ${un} et ${deux}`);
  await expect(page.getByTestId('chapeau-choix')).toHaveText(
    /^3 voix chacun\. .* S’il y a encore égalité, \S+ tranche\.$/,
  );
  await expect(page.getByTestId('choix')).toHaveCount(2);

  // L'égalité se reprend telle quelle après un rechargement.
  await page.reload();
  await expect(titre(page)).toHaveText(`Égalité entre ${un} et ${deux}`);
  await choisir(page, deux, `Révéler le camp ${de(deux)}`);
  await expect(titre(page)).toHaveText(`${deux} est honnête`);
  await expect(page.getByTestId('enjeu')).toContainText('À la prochaine erreur, ils ont gagné.');

  await toucher(page, 'Commencer la nuit 2');
  await passerLaNuit(page, 2, PRENOMS, auHasard);
  await designer(page, PRENOMS, trois, un, 'honnête');
  await expect(page.getByTestId('texte-revelation')).toHaveText(
    'C’est la seconde erreur\u00a0: les faussaires ont gagné.',
  );
  await toucher(page, 'Voir toute l’histoire');
  await expect(titre(page)).toHaveText('Les faussaires gagnent');

  // La fin survit à un rechargement, et « Rejouer » repart à la première nuit.
  await page.reload();
  await expect(titre(page)).toHaveText('Les faussaires gagnent');
  await toucher(page, 'Rejouer');
  await expect(titre(page)).toHaveText('Passe le téléphone à Alice');
  await expect(page.getByTestId('moment')).toHaveText('Nuit 1');
});

test('à 5, une partie complète : le vote au doigt, sans faire tourner le téléphone', async ({
  page,
}) => {
  test.slow();
  const table = PRENOMS.slice(0, 5);
  await page.clock.install();
  await inscrireLesJoueurs(page, table);
  await ouvrirLesFaussaires(page);
  await page.getByText('Les règles du jeu').click();
  await expect(page.getByTestId('regle').nth(4)).toContainText('montre un autre joueur du doigt');
  await expect(page.getByLabel('3 min')).toBeChecked();
  await lancer(page);

  const seFier = (prenom: string): string => table[(table.indexOf(prenom) + 1) % table.length];
  const victimes = new Set<string>();
  const premiere = await passerLaNuit(page, 1, table, seFier, rienAVerifier, TROIS_NUITS, victimes);
  await expect(titre(page)).toContainText('un honnête a lu');
  await expect(page.getByTestId('chapeau-debat')).toContainText('Et toi, tu as lu quoi\u00a0?');
  const faussaires = auCamp(premiere, 'faussaire');
  const honnetes = auCamp(premiere, 'honnête');
  expect(faussaires).toHaveLength(2);
  const faux = lecteursDeFaux(premiere, faussaires);
  expect(faux).toHaveLength(1);
  expect(honnetes).toContain(faux[0]);

  // Une erreur : un honnête désigné, qu'on ne propose plus ensuite.
  await accuser(page, table, honnetes[0], 'honnête');
  await toucher(page, 'Commencer la nuit 2');
  const deuxieme = await passerLaNuit(page, 2, table, (prenom) =>
    prenom === honnetes[1] ? honnetes[2] : honnetes[1],
  );
  expect(lecteursDeFaux(deuxieme, faussaires).sort()).toEqual([...victimes].sort());
  const [demasque, dernier] = faussaires;
  await accuser(
    page,
    table.filter((prenom) => prenom !== honnetes[0]),
    demasque,
    'faussaire',
  );
  await toucher(page, 'Commencer la nuit 3');

  const restants = table.filter((prenom) => prenom !== demasque);
  await passerLaNuit(page, 3, restants, () => '');
  await expect(page.getByTestId('enjeu')).toContainText('le prochain vote décide de tout');
  await toucher(page, 'Passer au vote');
  await page.reload();
  await expect(titre(page)).toHaveText('Qui est faussaire\u00a0?');
  await choisir(page, dernier, `Révéler le camp ${de(dernier)}`);
  await toucher(page, 'Voir toute l’histoire');

  await expect(titre(page)).toHaveText('Les honnêtes gagnent');
  await expect(page.getByTestId('chapeau-fin')).toHaveText(
    `Les faussaires étaient ${demasque} et ${dernier}.`,
  );
  await expect(page.getByTestId('journee')).toHaveCount(3);
  await expect(page.getByText('a voté contre')).toHaveCount(0);
});

for (const gagnants of ['Les honnêtes gagnent', 'Le faussaire gagne'] as const) {
  test(`à 4, deux nuits et une seule accusation : ${gagnants}`, async ({ page }) => {
    const table = PRENOMS.slice(0, 4);
    await commencerUnePartie(page, table);

    const choix = new Map<string, string>();
    const premiere = await passerLaNuit(
      page,
      1,
      table,
      (prenom) => {
        const choisi = table[(table.indexOf(prenom) + 1) % table.length];
        choix.set(prenom, choisi);
        return choisi;
      },
      rienAVerifier,
      2,
    );
    const faussaires = auCamp(premiere, 'faussaire');
    const honnetes = auCamp(premiere, 'honnête');
    expect(faussaires).toHaveLength(1);
    expect(lecteursDeFaux(premiere, faussaires)).toHaveLength(1);
    await expect(page.getByTestId('enjeu')).toHaveText(
      'Un seul faussaire se cache. Vous accuserez après la seconde nuit.',
    );
    await toucher(page, 'Commencer la nuit 2');

    // Seconde nuit : le faux est chez celui que le faussaire a touché, et on ne touche plus rien.
    const seconde = await passerLaNuit(page, 2, table, () => '', rienAVerifier, 2);
    expect(lecteursDeFaux(seconde, faussaires)).toEqual([choix.get(faussaires[0])]);

    const juste = gagnants === 'Les honnêtes gagnent';
    await accuser(
      page,
      table,
      juste ? faussaires[0] : honnetes[0],
      juste ? 'faussaire' : 'honnête',
    );
    await toucher(page, 'Voir toute l’histoire');
    await expect(titre(page)).toHaveText(gagnants);
    await expect(page.getByTestId('chapeau-fin')).toHaveText(
      `Le faussaire était ${faussaires[0]}.`,
    );
    await expect(page.getByTestId('journee')).toHaveCount(2);

    await toucher(page, 'Rejouer');
    await expect(titre(page)).toHaveText(`Passe le téléphone à ${table[0]}`);
  });
}

test('un rechargement en pleine nuit reprend au même joueur, sans rien révéler', async ({
  page,
}) => {
  await commencerUnePartie(page, PRENOMS);
  await lireSonTelegramme(page);
  await toucher(page, 'C’est lu');
  await choisir(page, 'David', 'Valider');

  // La confirmation revient fermée, et il faut la relire.
  await page.reload();
  await lireLaConfirmation(page);
  await toucher(page, 'Joueur suivant');

  // Bruno a lu, mais n'a pas encore reposé sa carte : elle revient fermée.
  const lecture = await lireSonTelegramme(page);
  await page.reload();
  await expect(titre(page)).toHaveText('Passe le téléphone à Bruno');
  await expect(page.getByTestId('telegramme')).toHaveCount(0);
  await expect(page.getByText(/est (honnête|faussaire)/)).toHaveCount(0);
  expect(await lireSonTelegramme(page)).toEqual(lecture);

  // Au moment du choix : rien n'est touché d'avance, et la carte ne se rouvre pas.
  await toucher(page, 'C’est lu');
  await page.getByTestId('choix').filter({ hasText: 'Emma' }).click();
  await page.reload();
  await expect(titre(page)).toHaveText('À qui fais-tu le plus confiance\u00a0?');
  await expect(page.locator('[data-testid="choix"][aria-pressed="true"]')).toHaveCount(0);
  await expect(page.getByTestId('bouton-mot')).toHaveCount(0);

  // Depuis l'accueil aussi.
  await page.goto('./');
  await expect(page.getByText('Une partie des Faussaires est en cours.')).toBeVisible();
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await choisir(page, 'Emma', 'Valider');
  await lireLaConfirmation(page);
  await toucher(page, 'Joueur suivant');
  await expect(titre(page)).toHaveText('Passe le téléphone à Chloé');
});

test('le minuteur du débat continue pendant un rechargement, puis laisse finir de parler', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLesFaussaires(page);
  await page.getByLabel('3 min').check();
  await lancer(page);
  await passerLaNuit(page, 1, PRENOMS, (prenom) => (prenom === 'Alice' ? 'Bruno' : 'Alice'));
  await expect(page.getByTestId('temps-restant')).toHaveText(/^(3:00|2:5\d)$/);
  await page.clock.fastForward(60_000);
  await page.reload();
  await expect(page.getByTestId('temps-restant')).toHaveText(/^(2:00|1:5\d)$/);
  await page.clock.fastForward(125_000);
  await expect(page.getByTestId('fin-debat')).toHaveText('Le temps est écoulé, place au vote.');
  await toucher(page, 'Passer au vote');
  await expect(titre(page)).toHaveText('Passe le téléphone à Alice');
});

test.describe('sur un téléphone de 360 × 740, avec de longs prénoms', () => {
  const LARGEUR = 360;
  const HAUTEUR = 740;
  test.use({ viewport: { width: LARGEUR, height: HAUTEUR } });

  interface Defauts {
    readonly motsCoupes: string[];
    readonly horsEcran: string[];
    readonly horsDeLeurBoite: string[];
  }

  /** Un mot ne se coupe qu'à une espace ou après un trait d'union ; un texte reste dans sa boîte. */
  function defautsDeMiseEnPage(page: Page): Promise<Defauts> {
    return page.evaluate((largeur) => {
      const motsCoupes: string[] = [];
      const horsEcran: string[] = [];
      const horsDeLeurBoite: string[] = [];
      const parcours = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let noeud = parcours.nextNode(); noeud !== null; noeud = parcours.nextNode()) {
        const parent = noeud.parentElement;
        const texte = noeud.textContent ?? '';
        if (parent === null || texte.trim() === '' || !parent.checkVisibility()) {
          continue;
        }
        if (parent.closest('.visuellement-cache, dialog:not([open]), script, style') !== null) {
          continue;
        }
        const boite = (parent.closest('.face-carte') ?? parent).getBoundingClientRect();
        const segment = /[^ \t\r\n-]+-?/g;
        for (let mot = segment.exec(texte); mot !== null; mot = segment.exec(texte)) {
          const etendue = document.createRange();
          etendue.setStart(noeud, mot.index);
          etendue.setEnd(noeud, mot.index + mot[0].length);
          const rectangles = Array.from(etendue.getClientRects()).filter((r) => r.width > 0);
          if (new Set(rectangles.map((rectangle) => Math.round(rectangle.top))).size > 1) {
            motsCoupes.push(mot[0]);
          }
          if (rectangles.some((r) => r.left < -0.5 || r.right > largeur + 0.5)) {
            horsEcran.push(mot[0]);
          }
          if (rectangles.some((r) => r.left < boite.left - 1 || r.right > boite.right + 1)) {
            horsDeLeurBoite.push(mot[0]);
          }
        }
      }
      return { motsCoupes, horsEcran, horsDeLeurBoite };
    }, LARGEUR);
  }

  /**
   * Le prénom du truqué est tiré au sort : on essaie le plus long dans la carte ouverte. Elle ne déborde
   * pas, et l'aide prend autant de lignes que celle d'un honnête.
   */
  function avecLePlusLongPrenom(
    page: Page,
  ): Promise<{ readonly depasse: boolean; readonly lignesEnPlus: number }> {
    return page.getByTestId('aide-telegramme').evaluate((aide: HTMLElement) => {
      const contenu = aide.parentElement as HTMLElement;
      const avant = aide.textContent;
      const lignes = (texte: string): number => {
        aide.textContent = texte;
        return Math.round(aide.offsetHeight / parseFloat(getComputedStyle(aide).lineHeight));
      };
      const honnete = lignes('Peut-être faux. Ton choix ne change rien.');
      const second = lignes('Toujours vrai. Marie-Christine lira déjà du faux.');
      const depasse = contenu.scrollHeight > contenu.clientHeight;
      aide.textContent = avant;
      return { depasse, lignesEnPlus: second - honnete };
    });
  }

  function verificateur(page: Page, info: TestInfo, prefixe: string): Verification {
    return async (nom) => {
      const carteOuverte = nom.includes('-carte-');
      if (!carteOuverte) {
        // Chaque nouvel écran s'ouvre en haut de page, même quitté tout en bas.
        expect.soft(await page.evaluate(() => window.scrollY), `haut de page : ${nom}`).toBe(0);
      }
      await page.evaluate(() =>
        Promise.all(
          document.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
        ),
      );
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          ),
        )
        .toBeLessThanOrEqual(0);
      expect(await defautsDeMiseEnPage(page), nom).toEqual({
        motsCoupes: [],
        horsEcran: [],
        horsDeLeurBoite: [],
      });
      if (carteOuverte) {
        // Le contenu tient dans la face, en hauteur aussi.
        const depassement = await page
          .getByTestId(nom.includes('-effet-') ? 'confirmation' : 'telegramme')
          .evaluate((contenu) => contenu.scrollHeight - contenu.clientHeight);
        expect(depassement, nom).toBeLessThanOrEqual(0);
        if (!nom.includes('-effet-')) {
          expect(await avecLePlusLongPrenom(page), `aide la plus longue : ${nom}`).toEqual({
            depasse: false,
            lignesEnPlus: 0,
          });
        }
      }
      if (nom.includes('-lecture-') || nom.includes('-confirmation-')) {
        const bouton = await page.getByTestId('bouton-mot').boundingBox();
        expect((bouton?.y ?? 0) + (bouton?.height ?? HAUTEUR), nom).toBeLessThanOrEqual(HAUTEUR);
      }
      await page.screenshot({ path: info.outputPath(`${prefixe}-${nom}.png`) });
      if (!carteOuverte && !/-(lecture|confirmation)-/.test(nom)) {
        await page.evaluate(() =>
          window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
        );
      }
    };
  }

  /** Les règles, détails et exemple dépliés, puis le lancement. */
  async function ouvrirLesReglesEtLancer(page: Page, verifier: Verification): Promise<void> {
    await verifier('configuration');
    await page.getByText('Les règles du jeu').click();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    // Tout déplié : les détails et l'exemple compris.
    await page.locator('app-regles details').evaluateAll((volets) => {
      volets.forEach((volet) => ((volet as HTMLDetailsElement).open = true));
    });
    await verifier('regles');
    await lancer(page);
  }

  for (const mode of AFFICHAGES) {
    test(`affichage ${mode} : chaque écran s’ouvre en haut, rien ne dépasse, le bouton de lecture est sous la main`, async ({
      page,
    }, info) => {
      test.slow();
      await page.clock.install();
      await inscrireLesJoueurs(page, PRENOMS_LONGS);
      await choisirLAffichage(page, mode);
      await page.goto('./#/les-faussaires');
      await expect(titre(page)).toHaveText('Les faussaires');

      const verifier = verificateur(page, info, mode);
      await ouvrirLesReglesEtLancer(page, verifier);

      const seFier = (prenom: string): string =>
        PRENOMS_LONGS[(PRENOMS_LONGS.indexOf(prenom) + 1) % PRENOMS_LONGS.length];
      // Le second faussaire touche son complice : c'est la plus longue des confirmations.
      const nuit = await passerLaNuit(
        page,
        1,
        PRENOMS_LONGS,
        (prenom, lectures) =>
          lectures.get(prenom)?.camp === 'faussaire'
            ? (auCamp(lectures, 'faussaire').find((autre) => autre !== prenom) ?? seFier(prenom))
            : seFier(prenom),
        verifier,
      );
      const [premier, second] = auCamp(nuit, 'faussaire');
      const [un, deux] = auCamp(nuit, 'honnête');

      // Une égalité, tranchée contre un honnête.
      const camps = new Map([[un, deux]]);
      for (const votant of PRENOMS_LONGS.filter((prenom) => prenom !== un)) {
        const pourDeux = [...camps.values()].filter((suspect) => suspect === deux).length;
        camps.set(votant, votant !== deux && pourDeux < 3 ? deux : un);
      }
      await voter(page, PRENOMS_LONGS, (votant) => camps.get(votant) ?? '', verifier);
      await verifier('egalite');
      await choisir(page, un, `Révéler le camp ${de(un)}`);
      await expect(titre(page)).toHaveText(`${un} est honnête`);
      await verifier('revelation-honnete');
      await toucher(page, 'Commencer la nuit 2');

      await passerLaNuit(page, 2, PRENOMS_LONGS, seFier);
      await designer(page, PRENOMS_LONGS, premier, second, 'faussaire', verifier);
      await toucher(page, 'Commencer la nuit 3');
      const restants = PRENOMS_LONGS.filter((prenom) => prenom !== premier);
      await passerLaNuit(page, 3, restants, () => '', verifier);
      await designer(page, restants, second, deux, 'faussaire');
      await toucher(page, 'Voir toute l’histoire');
      await expect(titre(page)).toHaveText('Les honnêtes gagnent');
      await page.getByText('Tous les télégrammes et les votes').first().click();
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await verifier('fin');
      await page.screenshot({ path: info.outputPath(`${mode}-fin-entiere.png`), fullPage: true });
    });

    test(`affichage ${mode} : à 4 et à 5, rien ne dépasse non plus`, async ({ page }, info) => {
      test.slow();
      await page.clock.install();
      const cinq = PRENOMS_LONGS.slice(0, 5);
      const quatre = cinq.slice(0, 4);
      const auSuivant = (table: readonly string[]) => (prenom: string) =>
        table[(table.indexOf(prenom) + 1) % table.length];

      await inscrireLesJoueurs(page, quatre);
      await choisirLAffichage(page, mode);
      await page.goto('./#/les-faussaires');
      await expect(titre(page)).toHaveText('Les faussaires');
      const a4 = verificateur(page, info, `${mode}-a4`);
      await ouvrirLesReglesEtLancer(page, a4);
      const nuit = await passerLaNuit(page, 1, quatre, auSuivant(quatre), a4, 2);
      await toucher(page, 'Commencer la nuit 2');
      await passerLaNuit(page, 2, quatre, () => '', a4, 2);
      await accuser(page, quatre, auCamp(nuit, 'honnête')[0], 'honnête', a4);
      await toucher(page, 'Voir toute l’histoire');
      await a4('fin');
      await toucher(page, 'Retour à l’accueil');

      await page
        .getByRole('link', { name: /joueurs/i })
        .first()
        .click();
      await page.getByLabel('Prénom', { exact: true }).fill(cinq[4]);
      await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
      await expect(page.getByTestId('joueur')).toHaveCount(5);
      await page.goto('./#/les-faussaires');
      await expect(titre(page)).toHaveText('Les faussaires');
      const a5 = verificateur(page, info, `${mode}-a5`);
      await ouvrirLesReglesEtLancer(page, a5);
      const premiere = await passerLaNuit(page, 1, cinq, auSuivant(cinq), a5);
      await accuser(page, cinq, auCamp(premiere, 'faussaire')[0], 'faussaire', a5);
    });
  }
});
