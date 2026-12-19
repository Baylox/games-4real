// Diagnostic temporaire de l'issue #134, retiré avant la fusion.
import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 360, height: 740 } });

const PRENOMS_LONGS = ['Marie-Christine', 'Jean-Baptiste', 'Maximilien'];

async function releve(page: Page, nom: string): Promise<string> {
  const mesures = await page.evaluate(() => {
    const r = (sel: string, i = 0) => {
      const el = document.querySelectorAll(sel)[i];
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return `${b.y.toFixed(4)}+${b.height.toFixed(4)}`;
    };
    const annonce = document.querySelector('[data-testid="annonce-blancs"]');
    const fin = Array.from(document.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Fin de partie'),
    );
    return {
      sy: window.scrollY,
      ih: window.innerHeight,
      sh: document.scrollingElement?.scrollHeight,
      hote: r('app-pendule'),
      c0: r('.pendule__cote', 0),
      c1: r('.pendule__cote', 1),
      centre: r('.pendule__centre'),
      cons: r('.pendule__consigne'),
      mn: r('[data-testid="moitie-noirs"]'),
      mb: r('[data-testid="moitie-blancs"]'),
      cn: r('[data-testid="cote-noirs"]'),
      cb: r('[data-testid="cote-blancs"]'),
      en: r('.cote__entete', 0),
      eb: r('.cote__entete', 1),
      ab: r('[data-testid="actions-blancs"]'),
      an: annonce
        ? `${r('[data-testid="annonce-blancs"]')} ${getComputedStyle(annonce).position} «${annonce.textContent?.trim()}»`
        : null,
      fin: fin ? `${fin.getBoundingClientRect().y}` : null,
      consTxt: document.querySelector('.pendule__consigne')?.textContent?.trim(),
    };
  });
  return `${nom}: ${JSON.stringify(mesures)}`;
}

for (const variante of ['tel-quel', 'zone-display-none', 'sans-annonce']) {
  test(`diagnostic 134 ${variante}`, async ({ page }) => {
    const prenoms =
      variante === 'sans-annonce'
        ? ['Marie-Christine', 'Jean-Baptiste', 'Maximilien']
        : PRENOMS_LONGS;
    await page.goto('./');
    await page.getByRole('link', { name: 'Ajouter des joueurs' }).click();
    const champ = page.getByLabel('Prénom', { exact: true });
    for (const prenom of prenoms) {
      await champ.fill(prenom);
      await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
    }
    await page.goto('./#/echec-et-paire');
    await page.getByLabel('Joueur avec les blancs').selectOption('Marie-Christine');
    await page.getByLabel('Joueur avec les noirs').selectOption('Jean-Baptiste');
    await page.getByRole('radio', { name: 'Avec la pendule' }).check();
    await page.getByRole('button', { name: 'Lancer la partie' }).click();
    const paires: string[] = [];
    for (let i = 0; i < 2; i++) {
      await page.getByRole('button', { name: 'C’est moi', exact: true }).click();
      const bouton = page.getByTestId('bouton-mot');
      await bouton.hover();
      await page.mouse.down();
      paires.push((await page.getByTestId('paire-secrete').textContent())?.trim() ?? '');
      await page.mouse.up();
      await page.getByRole('button', { name: 'J’ai vu ma paire', exact: true }).click();
    }
    if (variante === 'zone-display-none') {
      await page.addStyleTag({
        content: '[data-testid="annonce-blancs"].visuellement-cache { display: none !important; }',
      });
    }
    const lignes: string[] = [];
    lignes.push(await releve(page, 'pret'));
    await page.getByRole('button', { name: 'Commencer', exact: true }).click();
    lignes.push(await releve(page, 'debut'));
    const pieces: Record<string, string> = {
      'Les tours': 'Tour',
      'Les fous': 'Fou',
      'Les cavaliers': 'Cavalier',
    };
    const autre = Object.keys(pieces).find((p) => p !== paires[1]) ?? 'Les tours';
    const cote = (camp: string) => page.getByTestId(`cote-${camp}`);
    await cote('blancs').getByRole('button', { name: 'J’ai pris…' }).click();
    lignes.push(await releve(page, 'choix1'));
    if (variante !== 'sans-annonce') {
      await cote('blancs').getByRole('button', { name: pieces[autre], exact: true }).click();
    } else {
      await cote('blancs').getByRole('button', { name: 'Annuler' }).click();
    }
    lignes.push(await releve(page, 'annonce'));
    await page.getByTestId('moitie-blancs').click();
    lignes.push(await releve(page, 'apres-blancs'));
    await page.getByTestId('moitie-noirs').click();
    lignes.push(await releve(page, 'avant'));
    await cote('blancs').getByRole('button', { name: 'J’ai pris…' }).click();
    lignes.push(await releve(page, 'apres'));
    await page.getByRole('button', { name: 'Annuler', exact: true }).click();
    lignes.push(await releve(page, 'annule'));
    expect(`\n${variante}\n${lignes.join('\n')}\n`).toBe('');
  });
}
