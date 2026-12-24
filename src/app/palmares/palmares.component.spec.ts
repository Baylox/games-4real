import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { routes } from '../app.routes';
import { CLE_PALMARES, type SoireeArchivee } from '../core/palmares/palmares';
import { creerStockageEnMemoire, type Stockage } from '../core/stockage/stockage';
import { StockageService } from '../core/stockage/stockage.service';

const NOEL: SoireeArchivee = {
  date: new Date(2026, 11, 24, 23, 30).getTime(),
  classement: [
    { rang: 1, prenom: 'Bruno', points: 12 },
    { rang: 2, prenom: 'Alice', points: 7 },
    { rang: 3, prenom: 'Chloé', points: 4 },
    { rang: 4, prenom: 'David', points: 1 },
  ],
  parties: [
    { jeu: 'intrus', nombre: 3 },
    { jeu: 'la-bombe', nombre: 2 },
  ],
};

const NOUVEL_AN: SoireeArchivee = {
  date: new Date(2027, 0, 1, 1, 0).getTime(),
  classement: [
    { rang: 1, prenom: 'Alice', points: 5 },
    { rang: 1, prenom: 'Chloé', points: 5 },
    { rang: 3, prenom: 'Bruno', points: 2 },
  ],
  parties: [{ jeu: 'de-1-a-10', nombre: 1 }],
};

const estQuelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

describe('PalmaresComponent', () => {
  let banc: RouterTestingHarness;
  let racine: HTMLElement;
  let stockage: Stockage;

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  async function ouvrirLePalmares(palmares: unknown): Promise<void> {
    stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_PALMARES, palmares);
    stockage.ecrire('scores', [{ prenom: 'Alice', points: 3 }]);
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: StockageService, useValue: stockage }],
    });
    banc = await RouterTestingHarness.create('/palmares');
    racine = banc.routeNativeElement as HTMLElement;
    await banc.fixture.whenStable();
  }

  const adresse = (): string => TestBed.inject(Router).url;

  const texte = (noeud: Element | null | undefined): string =>
    noeud?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  const textes = (selecteur: string, dans: ParentNode = racine): string[] =>
    Array.from(dans.querySelectorAll(selecteur)).map(texte);

  /** Chaque ligne case par case : rang, prénom, puis le nombre qui l'accompagne. */
  /** Le texte de chaque case d'une ligne, une case par élément sans enfant, séparées d'une espace. */
  const lignes = (selecteur: string, dans: ParentNode = racine): string[] =>
    Array.from(dans.querySelectorAll(selecteur)).map((ligne) =>
      Array.from(ligne.querySelectorAll('*'))
        .filter((element) => element.children.length === 0)
        .map(texte)
        .join(' '),
    );

  function bouton(libelle: string, dans: ParentNode = racine): HTMLButtonElement {
    const trouve = Array.from(dans.querySelectorAll('button')).find(
      (candidat) => candidat.textContent?.trim() === libelle,
    );
    if (trouve === undefined) {
      throw new Error(`Bouton « ${libelle} » introuvable`);
    }
    return trouve;
  }

  const confirmation = (): HTMLElement => {
    const element = racine.querySelector<HTMLElement>('app-confirmation');
    if (element === null) {
      throw new Error('Confirmation introuvable');
    }
    return element;
  };

  it('s’intitule « Le palmarès »', async () => {
    await ouvrirLePalmares([NOUVEL_AN, NOEL]);

    expect(adresse()).toBe('/palmares');
    expect(texte(racine.querySelector('h1'))).toBe('Le palmarès');
  });

  it('montre les soirées de la plus récente à la plus ancienne, datées en toutes lettres', async () => {
    await ouvrirLePalmares([NOEL, NOUVEL_AN]);

    expect(textes('[data-testid="date-soiree"]')).toEqual([
      'vendredi 1er janvier 2027',
      'jeudi 24 décembre 2026',
    ]);
  });

  it('donne le podium de chaque soirée et ses parties, jeu retiré compris', async () => {
    await ouvrirLePalmares([NOUVEL_AN, NOEL]);

    const [nouvelAn, noel] = Array.from(racine.querySelectorAll('[data-testid="soiree-archivee"]'));
    expect(lignes('[data-testid="ligne-podium-soiree"]', noel)).toEqual([
      '1 Bruno 12 points',
      '2 Alice 7 points',
      '3 Chloé 4 points',
    ]);
    // Le texte tel qu'il est écrit : l'espace avant le deux-points est insécable.
    expect(noel.querySelector('[data-testid="parties-soiree"]')?.textContent?.trim()).toBe(
      '5 parties : 3 à L’intrus et 2 à La bombe',
    );
    expect(lignes('[data-testid="ligne-podium-soiree"]', nouvelAn)).toEqual([
      '1 Alice 5 points',
      '1 Chloé 5 points',
      '3 Bruno 2 points',
    ]);
    expect(texte(nouvelAn.querySelector('[data-testid="parties-soiree"]'))).toBe(
      '1 partie à un ancien jeu',
    );
  });

  it('nomme encore La guirlande, Le chrono à l’aveugle et Le grain de sable, retirés, dans une soirée passée', async () => {
    await ouvrirLePalmares([
      {
        ...NOEL,
        parties: [
          { jeu: 'la-guirlande', nombre: 2 },
          { jeu: 'le-chrono', nombre: 1 },
          { jeu: 'le-grain-de-sable', nombre: 1 },
        ],
      },
    ]);

    expect(textes('[data-testid="parties-soiree"]')).toEqual([
      '4 parties : 2 à La guirlande, 1 au Chrono à l’aveugle et 1 au Grain de sable',
    ]);
  });

  it('compte les soirées gagnées par prénom, ex æquo compris', async () => {
    await ouvrirLePalmares([NOUVEL_AN, NOEL]);

    expect(texte(racine.querySelector('[data-testid="victoires"] h2'))).toBe('Les victoires');
    expect(lignes('[data-testid="ligne-victoires"]')).toEqual([
      '1 Alice 1 soirée gagnée',
      '1 Bruno 1 soirée gagnée',
      '1 Chloé 1 soirée gagnée',
    ]);
  });

  it('ignore une soirée illisible sans rien casser', async () => {
    await ouvrirLePalmares([{ date: 'hier' }, NOEL]);

    expect(textes('[data-testid="date-soiree"]')).toEqual(['jeudi 24 décembre 2026']);
  });

  it('ramène à l’accueil quand le palmarès est vide', async () => {
    await ouvrirLePalmares([]);

    expect(adresse()).toBe('/');
  });

  it('« Retour » ramène au classement de la soirée', async () => {
    await ouvrirLePalmares([NOEL]);

    Array.from(racine.querySelectorAll('a'))
      .find((lien) => texte(lien) === 'Retour')
      ?.click();
    await banc.fixture.whenStable();

    expect(adresse()).toBe('/soiree');
  });

  it('« Effacer le palmarès » demande confirmation et ne touche à rien si on annule', async () => {
    await ouvrirLePalmares([NOEL]);

    bouton('Effacer le palmarès').click();
    await banc.fixture.whenStable();
    expect(texte(confirmation())).toContain('Toutes les soirées passées seront oubliées.');
    bouton('Annuler', confirmation()).click();
    await banc.fixture.whenStable();

    expect(adresse()).toBe('/palmares');
    expect(stockage.lire<unknown>(CLE_PALMARES, null, estQuelconque)).toEqual([NOEL]);
  });

  it('« Effacer le palmarès » confirmé l’efface, garde la soirée en cours et ramène à l’accueil', async () => {
    await ouvrirLePalmares([NOEL]);

    bouton('Effacer le palmarès').click();
    await banc.fixture.whenStable();
    bouton('Effacer le palmarès', confirmation()).click();
    await banc.fixture.whenStable();

    expect(adresse()).toBe('/');
    expect(stockage.lire<unknown>(CLE_PALMARES, null, estQuelconque)).toEqual([]);
    expect(stockage.lire<unknown>('scores', null, estQuelconque)).toEqual([
      { prenom: 'Alice', points: 3 },
    ]);
  });
});
