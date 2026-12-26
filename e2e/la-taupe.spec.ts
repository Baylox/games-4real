import { expect, test, type Page } from '@playwright/test';
import { lignesDuClassement } from './classement';
import { AFFICHAGES, choisirLAffichage } from './confort';

/** L'exemple des règles, dans l'ordre de jeu : blancs, noirs, blancs, noirs. */
const QUATRE = ['Léa', 'Bruno', 'Tom', 'Chloé'];
const AVEC_JURES = [...QUATRE, 'Emma', 'Farid'];

/** Les plus longs prénoms d'une tablée, pour éprouver un téléphone étroit. */
const PRENOMS_LONGS = [
  'Marie-Christine',
  'Jean-Baptiste',
  'Maximilien',
  'Anne-Charlotte',
  'Christophe',
  'Emmanuelle',
];

const LARGEUR = 360;
const HAUTEUR = 740;

/** Un geste qui suit de moins d'une demi-seconde l'arrivée d'un écran est ignoré. */
const LE_TEMPS_DE_LIRE = 600;

type Verification = (nom: string) => Promise<void>;
const rienAVerifier: Verification = async () => undefined;

const titre = (page: Page) => page.getByRole('heading', { level: 1 });
const moitie = (page: Page, camp: 'blancs' | 'noirs') => page.getByTestId(`moitie-${camp}`);

test.use({ viewport: { width: LARGEUR, height: HAUTEUR } });

async function inscrireLesJoueurs(page: Page, prenoms: readonly string[]): Promise<void> {
  await page.goto('./#/joueurs');
  const champ = page.getByLabel('Prénom', { exact: true });
  for (const prenom of prenoms) {
    await champ.fill(prenom);
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  }
  await expect(page.getByTestId('joueur')).toHaveCount(prenoms.length);
}

async function ouvrirLeJeu(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Choisir un jeu' }).click();
  await page.getByRole('link', { name: /^La taupe/ }).click();
  await expect(page.getByRole('heading', { name: 'La taupe', level: 1 })).toBeVisible();
}

async function lancerLaPartie(page: Page): Promise<void> {
  await toucher(page, 'Lancer la partie');
  await expect(page).toHaveTitle('Partie de La taupe – La Veillée');
}

/** Attend que l'écran accepte les gestes, puis touche le bouton. */
async function toucher(page: Page, libelle: string): Promise<void> {
  const bouton = page.getByRole('button', { name: libelle, exact: true });
  // Le délai part de l'arrivée de l'écran : l'attendre avant d'avancer l'horloge.
  await expect(bouton).toBeVisible();
  await page.clock.runFor(LE_TEMPS_DE_LIRE);
  await bouton.click();
  await page.clock.runFor(50);
}

/** Les quatre joueurs lisent leur rôle à l'appui : rend la place de la taupe. */
async function lireLesRoles(
  page: Page,
  prenoms: readonly string[],
  verifier: Verification = rienAVerifier,
): Promise<number> {
  const roles: string[] = [];
  for (const [place, prenom] of prenoms.slice(0, 4).entries()) {
    await expect(titre(page)).toHaveText(`Passe le téléphone à ${prenom}`);
    const role = page.getByTestId('role');
    const bouton = page.getByTestId('bouton-mot');
    await expect(role).toHaveCount(0);
    await verifier(`role-ferme-${place}`);
    // Appuyé dès l'arrivée de l'écran, le bouton ne montrerait rien : double toucher.
    await page.clock.runFor(LE_TEMPS_DE_LIRE);
    await bouton.hover();
    const avant = await bouton.boundingBox();
    await page.mouse.down();
    await page.clock.runFor(1_000);
    roles.push((await role.textContent()) ?? '');
    await verifier(`role-ouvert-${place}`);
    // La carte qui se retourne ne fait pas bouger le bouton sous le doigt.
    expect(await bouton.boundingBox()).toEqual(avant);
    await page.mouse.up();
    await page.clock.runFor(50);
    await expect(role).toHaveCount(0);
    await toucher(page, place === 3 ? 'Tout le monde a lu' : 'Joueur suivant');
  }
  await expect(page.getByRole('button', { name: 'Commencer' })).toBeVisible();
  expect([...roles].sort()).toEqual([
    'Tu es la taupe',
    'Tu joues loyal',
    'Tu joues loyal',
    'Tu joues loyal',
  ]);
  return roles.indexOf('Tu es la taupe');
}

/** Un coup chacun, `coups` fois, dix secondes par coup. */
async function jouer(page: Page, prenoms: readonly string[], coups: number): Promise<void> {
  for (let coup = 0; coup < coups; coup += 1) {
    const camp = coup % 2 === 0 ? 'blancs' : 'noirs';
    await expect(moitie(page, camp)).toHaveAttribute('data-au-trait', 'true');
    await expect(moitie(page, camp)).toContainText(prenoms[coup % 4]);
    await page.clock.runFor(10_000);
    await moitie(page, camp).click();
    await page.clock.runFor(50);
  }
}

/** Le camp de `place` perd : le camp adverse est déclaré vainqueur. */
async function faireMat(page: Page, prenoms: readonly string[], battu: 0 | 1): Promise<void> {
  const vainqueur = battu === 0 ? [1, 3] : [0, 2];
  await toucher(page, 'Fin de partie');
  await toucher(page, vainqueur.map((place) => prenoms[place]).join(' et '));
  await expect(titre(page)).toHaveText(
    `${prenoms[battu]} et ${prenoms[battu + 2]} passent en jugement`,
  );
}

/** Chaque votant désigne la place donnée. */
async function voter(
  page: Page,
  prenoms: readonly string[],
  votants: readonly number[],
  votes: readonly number[],
): Promise<void> {
  await toucher(page, 'Passer au vote');
  for (const [rang, votant] of votants.entries()) {
    await expect(titre(page)).toHaveText(`Passe le téléphone à ${prenoms[votant]}`);
    await toucher(page, prenoms[votes[rang]]);
    await toucher(page, `Voter contre ${prenoms[votes[rang]]}`);
  }
  await expect(titre(page)).toHaveText('Tout le monde a voté');
}

const gagnants = (page: Page) =>
  page.locator('[data-testid="resultat-joueur"][data-gagne="true"] .fin__prenom');

const campDe = (place: number): 0 | 1 => (place % 2 === 0 ? 0 : 1);
const adversaires = (place: number): number[] => (campDe(place) === 0 ? [1, 3] : [0, 2]);

async function preparer(page: Page, prenoms: readonly string[]): Promise<number> {
  await page.clock.install();
  await inscrireLesJoueurs(page, prenoms);
  await ouvrirLeJeu(page);
  await lancerLaPartie(page);
  return lireLesRoles(page, prenoms);
}

test('la taupe s’échappe : à égalité de voix, elle gagne seule, sans points ; puis « Rejouer »', async ({
  page,
}) => {
  const taupe = await preparer(page, QUATRE);
  const partenaire = (taupe + 2) % 4;
  await toucher(page, 'Commencer');
  await expect(page.getByRole('button', { name: 'Un juré interroge' })).toHaveCount(0);
  await jouer(page, QUATRE, 5);
  await expect(page.getByTestId('temps-blancs')).toHaveText('9:30');

  await faireMat(page, QUATRE, campDe(taupe));
  await expect(page.getByTestId('debat')).toContainText('Débat');
  await page.clock.runFor(120_000);
  await expect(page.getByTestId('debat')).toHaveText('Le débat est clos, passez au vote');
  await voter(page, QUATRE, adversaires(taupe), [taupe, partenaire]);
  await expect(page.locator('body')).not.toContainText('La taupe était');
  await toucher(page, 'Révéler la taupe');

  await expect(page.getByTestId('titre-fin')).toHaveText(`La taupe était ${QUATRE[taupe]}`);
  await expect(page.getByTestId('bilan-fin')).toContainText('Pas démasquée, avec 1 voix sur 2');
  await expect(gagnants(page)).toHaveText([QUATRE[taupe]]);
  await expect(page.locator('body')).not.toContainText(/point|classement/i);

  await toucher(page, 'Rejouer');
  await lireLesRoles(page, QUATRE);
  await page.goto('./#/');
  await expect(page.getByText('Une partie de La taupe est en cours.')).toBeVisible();
  expect(await lignesDuClassement(page)).toEqual([]);
});

test('la taupe est démasquée : tous les autres gagnent, jurés compris', async ({ page }) => {
  const taupe = await preparer(page, AVEC_JURES);
  const partenaire = (taupe + 2) % 4;
  await toucher(page, 'Commencer');
  await jouer(page, AVEC_JURES, 2);

  // Emma interroge deux fois : la pendule est arrêtée, puis elle n'a plus de question.
  for (const reste of ['2 questions', '1 question']) {
    await toucher(page, 'Un juré interroge');
    await toucher(page, `Emma ${reste}`);
    await expect(titre(page)).toHaveText('Emma a la parole');
    await page.clock.runFor(60_000);
    await toucher(page, 'Reprendre, à Tom de jouer');
  }
  await expect(page.getByTestId('temps-blancs')).toHaveText(/^9:4\d$/);
  await toucher(page, 'Un juré interroge');
  await expect(page.getByRole('button', { name: /^Emma/ })).toBeDisabled();
  await toucher(page, 'Reprendre, à Tom de jouer');

  await faireMat(page, AVEC_JURES, campDe(taupe));
  await voter(page, AVEC_JURES, [...adversaires(taupe), 4, 5], [taupe, partenaire, taupe, taupe]);
  await toucher(page, 'Révéler la taupe');
  await expect(page.getByTestId('bilan-fin')).toHaveText(
    'Démasquée, avec 3 voix sur 4 : tous les autres gagnent.',
  );
  await expect(gagnants(page)).toHaveText(AVEC_JURES.filter((_, place) => place !== taupe));
});

test('le camp de la taupe gagne : seul son partenaire gagne, malgré le vote', async ({ page }) => {
  const taupe = await preparer(page, QUATRE);
  const [un, deux] = adversaires(taupe);
  await toucher(page, 'Commencer');
  await faireMat(page, QUATRE, campDe(un));
  await voter(page, QUATRE, adversaires(un), [un, deux]);
  await toucher(page, 'Révéler la taupe');
  await expect(page.getByTestId('bilan-fin')).toContainText('le sabotage a échoué');
  await expect(gagnants(page)).toHaveText([QUATRE[(taupe + 2) % 4]]);
});

test('une nulle ne se juge pas et ne fait gagner personne ; une erreur se rattrape', async ({
  page,
}) => {
  await preparer(page, QUATRE);
  await toucher(page, 'Commencer');
  await toucher(page, 'Fin de partie');
  await expect(page.locator('body')).toContainText('on ne peut pas convenir d’une nulle');
  await toucher(page, 'Nulle');
  await toucher(page, 'Erreur ? Reprendre la partie');
  await toucher(page, 'Reprendre');
  await toucher(page, 'Fin de partie');
  await toucher(page, 'Nulle');
  await toucher(page, 'Révéler la taupe');
  await expect(page.getByTestId('bilan-fin')).toHaveText('Partie nulle : personne ne gagne.');
  await expect(gagnants(page)).toHaveCount(0);
});

test('un rechargement à chaque étape reprend la partie sans rien révéler', async ({ page }) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, QUATRE);
  await ouvrirLeJeu(page);
  await page.getByRole('radio', { name: '5 min', exact: true }).check();
  await lancerLaPartie(page);

  // Pendant les rôles : la carte est fermée, il faut relire puis passer.
  await page.reload();
  await expect(titre(page)).toHaveText('Passe le téléphone à Léa');
  await expect(page.getByTestId('role')).toHaveCount(0);
  const taupe = await lireLesRoles(page, QUATRE);
  const secret = /es la taupe|taupe était|loyal/;

  await toucher(page, 'Commencer');
  await jouer(page, QUATRE, 1);
  await page.clock.runFor(20_000);
  await page.reload();
  await expect(page.getByTestId('consigne-pendule')).toContainText('La page a été rechargée');
  await expect(page.getByTestId('temps-noirs')).toHaveText(/^4:[34]\d$/);
  await expect(moitie(page, 'noirs')).toContainText('Bruno');
  await expect(page.locator('body')).not.toContainText(secret);

  await faireMat(page, QUATRE, campDe(taupe));
  await page.reload();
  await expect(titre(page)).toContainText('passent en jugement');
  await expect(page.locator('body')).not.toContainText(secret);

  await toucher(page, 'Passer au vote');
  const [premier, second] = adversaires(taupe);
  await expect(titre(page)).toHaveText(`Passe le téléphone à ${QUATRE[premier]}`);
  await toucher(page, QUATRE[taupe]);
  await toucher(page, `Voter contre ${QUATRE[taupe]}`);
  await page.reload();
  await expect(titre(page)).toHaveText(`Passe le téléphone à ${QUATRE[second]}`);
  await expect(page.locator('body')).not.toContainText(/voix|taupe était/);
  await toucher(page, QUATRE[taupe]);
  await toucher(page, `Voter contre ${QUATRE[taupe]}`);
  await page.reload();
  await expect(titre(page)).toHaveText('Tout le monde a voté');
  await toucher(page, 'Révéler la taupe');
  await page.reload();
  await expect(page.getByTestId('titre-fin')).toHaveText(`La taupe était ${QUATRE[taupe]}`);
});

test.describe('sur un téléphone de 360 × 740, avec de longs prénoms', () => {
  /** Les mots coupés en deux lignes ou hors de l'écran. */
  function defautsDeMiseEnPage(page: Page): Promise<string[]> {
    return page.evaluate((largeur) => {
      const defauts: string[] = [];
      const parcours = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let noeud = parcours.nextNode(); noeud !== null; noeud = parcours.nextNode()) {
        const parent = noeud.parentElement;
        const texte = noeud.textContent ?? '';
        if (
          parent === null ||
          !parent.checkVisibility() ||
          parent.closest('.visuellement-cache, dialog:not([open]), option, script, style') !== null
        ) {
          continue;
        }
        for (const mot of texte.matchAll(/[^ \t\r\n-]+-?/g)) {
          const etendue = document.createRange();
          etendue.setStart(noeud, mot.index);
          etendue.setEnd(noeud, mot.index + mot[0].length);
          const rectangles = Array.from(etendue.getClientRects()).filter((r) => r.width > 0);
          const lignes = new Set(rectangles.map((rectangle) => Math.round(rectangle.top)));
          if (lignes.size > 1 || rectangles.some((r) => r.left < -0.5 || r.right > largeur + 0.5)) {
            defauts.push(mot[0]);
          }
        }
      }
      return defauts;
    }, LARGEUR);
  }

  for (const mode of AFFICHAGES) {
    test(`chaque écran tient, en affichage ${mode}`, async ({ page }, info) => {
      test.slow();
      const verifier: Verification = async (nom) => {
        expect.soft(await page.evaluate(() => window.scrollY), `haut de page : ${nom}`).toBe(0);
        expect
          .soft(
            await page.evaluate(
              () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
            ),
            `largeur : ${nom}`,
          )
          .toBeLessThanOrEqual(0);
        expect.soft(await defautsDeMiseEnPage(page), nom).toEqual([]);
        await page.screenshot({ path: info.outputPath(`${nom}.png`) });
      };
      const dansLEcran = async (nom: string, libelle: string): Promise<void> => {
        const cadre = await page.getByRole('button', { name: libelle, exact: true }).boundingBox();
        expect.soft(cadre!.y + cadre!.height, `${libelle} : ${nom}`).toBeLessThanOrEqual(HAUTEUR);
      };

      await page.clock.install();
      await choisirLAffichage(page, mode);
      await inscrireLesJoueurs(page, PRENOMS_LONGS);
      await ouvrirLeJeu(page);
      await verifier('configuration');
      await page.getByText('Les règles du jeu').click();
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      // Tout déplié : les détails et l'exemple compris.
      await page.locator('app-regles details').evaluateAll((volets) => {
        volets.forEach((volet) => ((volet as HTMLDetailsElement).open = true));
      });
      await verifier('regles');
      await lancerLaPartie(page);
      const taupe = await lireLesRoles(page, PRENOMS_LONGS, verifier);
      await verifier('pret');
      await toucher(page, 'Commencer');
      await verifier('pendule');
      await dansLEcran('pendule', 'Un juré interroge');
      const centre = () => page.getByRole('button', { name: 'Fin de partie' }).boundingBox();
      const avant = await centre();
      await jouer(page, PRENOMS_LONGS, 2);
      expect(await centre()).toEqual(avant);
      await toucher(page, 'Un juré interroge');
      await verifier('question');
      await toucher(page, 'Emmanuelle 2 questions');
      await verifier('parole');
      await toucher(page, 'Reprendre, à Maximilien de jouer');
      await toucher(page, 'Fin de partie');
      await verifier('declaration');
      await toucher(page, 'Annuler');
      await toucher(page, 'Reprendre');
      await faireMat(page, PRENOMS_LONGS, campDe(taupe));
      await verifier('jugement');
      await dansLEcran('jugement', 'Passer au vote');
      await toucher(page, 'Passer au vote');
      await verifier('vote');
      for (const place of [...adversaires(taupe), 4, 5]) {
        await toucher(page, PRENOMS_LONGS[taupe]);
        if (place === 4) {
          await verifier('confirmation');
        }
        await toucher(page, `Voter contre ${PRENOMS_LONGS[taupe]}`);
      }
      await verifier('depouillement');
      await toucher(page, 'Révéler la taupe');
      await verifier('fin');
    });
  }
});
