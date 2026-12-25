import { expect, test, type Page } from '@playwright/test';

import { fichierDeLaPhrase } from '../src/app/core/voix/enregistrements';
import { reglesDuJeu } from '../src/app/games/les-complices/ui/libelles';

const PRENOMS = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma'];

interface ManifesteDuCache {
  readonly assetGroups: readonly { readonly urls: readonly string[] }[];
}

/**
 * Attend que le service worker contrôle la page et qu'il ait mis tout le site en cache.
 *
 * Ailleurs que sur `localhost`, le service worker ne remplit son cache qu'après cinq secondes
 * sans requête : la liste des fichiers est donc lue une seule fois, puis seul le cache est
 * interrogé, ce qui ne passe pas par lui.
 */
async function attendreLeSiteEnCache(page: Page): Promise<void> {
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, {
    timeout: 60_000,
  });
  const adresses = await page.evaluate(async () => {
    const reponse = await fetch('ngsw.json');
    const manifeste = (await reponse.json()) as ManifesteDuCache;
    return manifeste.assetGroups.flatMap((groupe) => groupe.urls);
  });
  expect(adresses, 'fichiers déclarés au service worker').not.toEqual([]);
  await expect
    .poll(
      () =>
        page.evaluate(async (aTrouver) => {
          const absentes: string[] = [];
          for (const adresse of aTrouver) {
            if ((await caches.match(adresse)) === undefined) {
              absentes.push(adresse);
            }
          }
          return absentes;
        }, adresses),
      { message: 'fichiers du site absents du cache', timeout: 45_000 },
    )
    .toEqual([]);
}

async function inscrireLesJoueurs(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Ajouter des joueurs' }).click();
  const champ = page.getByLabel('Prénom', { exact: true });
  for (const prenom of PRENOMS) {
    await champ.fill(prenom);
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  }
  await expect(page.getByTestId('joueur')).toHaveCount(PRENOMS.length);
}

test('après une visite en ligne, le site se recharge et se joue sans réseau', async ({
  page,
  context,
}) => {
  await page.goto('./');
  await expect(page).toHaveTitle(/La Veillée/);
  await attendreLeSiteEnCache(page);
  await inscrireLesJoueurs(page);

  const requetesEchouees: string[] = [];
  page.on('requestfailed', (requete) => requetesEchouees.push(requete.url()));
  await context.setOffline(true);

  // L'écran des joueurs se recharge sans réseau, et le localStorage n'a pas bougé.
  await page.reload();
  await expect(page.getByTestId('joueur')).toHaveCount(PRENOMS.length);
  await expect(page.getByTestId('prenom')).toHaveText(PRENOMS);

  // L'accueil aussi, avec ses polices.
  await page.goto('./');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'La Veillée', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Modifier les joueurs' })).toBeVisible();
  const polices = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts]
      .filter((police) => police.status === 'loaded')
      .map((police) => police.family.replaceAll('"', ''));
  });
  expect(polices).toEqual(expect.arrayContaining(['Young Serif', 'Figtree Variable']));

  // Une partie se lance : les écrans du jeu, chargés à la demande, viennent du cache.
  await page.getByRole('link', { name: /^L’intrus/ }).click();
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie de L’intrus – La Veillée');
  await expect(page.getByTestId('bouton-mot')).toBeVisible();

  // La partie en cours survit à un rechargement sans réseau.
  await page.reload();
  await expect(page).toHaveTitle('Partie de L’intrus – La Veillée');
  await expect(page.getByTestId('bouton-mot')).toBeVisible();

  expect(requetesEchouees, 'requêtes parties sur le réseau').toEqual([]);
});

test('le site s’installe sous /games-4real/, icônes comprises, même sans réseau', async ({
  page,
  context,
}) => {
  await page.goto('./');
  await attendreLeSiteEnCache(page);
  await context.setOffline(true);
  await page.reload();

  const installation = await page.evaluate(async () => {
    const lien = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    const adresseDuManifeste = lien?.href ?? '';
    const manifeste = (await (await fetch(adresseDuManifeste)).json()) as {
      start_url: string;
      scope: string;
      icons: { src: string }[];
    };
    const chemin = (relatif: string): string => new URL(relatif, adresseDuManifeste).pathname;
    const icones = [
      ...manifeste.icons.map((icone) => chemin(icone.src)),
      ...[
        ...document.querySelectorAll<HTMLLinkElement>(
          'link[rel~="icon"], link[rel="apple-touch-icon"]',
        ),
      ].map((icone) => new URL(icone.href).pathname),
    ];
    const etats: Record<string, number> = {};
    for (const icone of icones) {
      etats[icone] = (await fetch(icone)).status;
    }
    return { depart: chemin(manifeste.start_url), portee: chemin(manifeste.scope), etats };
  });

  expect(installation.depart).toBe('/games-4real/');
  expect(installation.portee).toBe('/games-4real/');
  expect(installation.etats).toEqual({
    '/games-4real/favicon.svg': 200,
    '/games-4real/icone-192.png': 200,
    '/games-4real/icone-512.png': 200,
    '/games-4real/apple-touch-icon.png': 200,
  });
});

test('les objets illustrés des jeux s’affichent aussi sans réseau', async ({ page, context }) => {
  await page.goto('./');
  await attendreLeSiteEnCache(page);
  await context.setOffline(true);
  await page.reload();

  const largeurs = await page.evaluate(() =>
    Promise.all(
      ['bombe', 'telephone-corps', 'telephone-combine'].map(async (nom) => {
        const image = new Image();
        image.src = `objets/${nom}.webp`;
        await image.decode();
        return image.naturalWidth;
      }),
    ),
  );
  expect(largeurs).toEqual([480, 640, 640]);
});

test('les règles enregistrées se chargent aussi sans réseau', async ({ page, context }) => {
  await page.goto('./');
  await attendreLeSiteEnCache(page);
  await context.setOffline(true);
  await page.reload();

  const taille = await page.evaluate(async (fichier) => {
    const reponse = await fetch(fichier);
    return reponse.ok ? (await reponse.blob()).size : 0;
  }, fichierDeLaPhrase(reglesDuJeu().but));
  expect(taille).toBeGreaterThan(5_000);
});
