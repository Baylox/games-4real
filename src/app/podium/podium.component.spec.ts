import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { routes } from '../app.routes';
import { ALEA } from '../core/alea.token';
import { CLE_HISTORIQUE, type PartieJouee } from '../core/historique/historique';
import { HORLOGE } from '../core/horloge.token';
import { CLE_JOUEURS } from '../core/joueurs/joueurs';
import { CLE_PALMARES } from '../core/palmares/palmares';
import { creerStockageEnMemoire, type Stockage } from '../core/stockage/stockage';
import { StockageService } from '../core/stockage/stockage.service';
import donnees from './data/gages.json';

const GAGES: readonly string[] = donnees.gages;

type ScoresStockes = readonly { prenom: string; points: number }[];

const CINQ_JOUEURS: ScoresStockes = [
  { prenom: 'Alice', points: 4 },
  { prenom: 'Bruno', points: 12 },
  { prenom: 'Chloé', points: 2 },
  { prenom: 'David', points: 7 },
  { prenom: 'Emma', points: 1 },
];

/** Bruno, intrus, gagne : Alice, civile, sort au premier vote. */
const BRUNO_GAGNE: PartieJouee = {
  jeu: 'intrus',
  vainqueur: 'intrus',
  joueurs: [
    { prenom: 'Alice', role: 'civil', tourElimination: 1 },
    { prenom: 'Bruno', role: 'intrus', tourElimination: null },
    { prenom: 'Chloé', role: 'civil', tourElimination: null },
  ],
};

const FIN_DE_SOIREE = new Date(2026, 11, 24, 23, 30).getTime();

const estQuelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

describe('PodiumComponent', () => {
  let banc: RouterTestingHarness;
  let racine: HTMLElement;
  let stockage: Stockage;

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'clipboard');
    TestBed.resetTestingModule();
  });

  async function ouvrirLePodium(scores: ScoresStockes, historique: unknown = []): Promise<void> {
    stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_JOUEURS, ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']);
    stockage.ecrire('scores', scores);
    stockage.ecrire(CLE_HISTORIQUE, historique);
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: StockageService, useValue: stockage },
        // Le hasard choisit toujours le premier gage qui n'est pas encore sorti.
        { provide: ALEA, useValue: () => 0 },
        { provide: HORLOGE, useValue: () => FIN_DE_SOIREE },
      ],
    });
    banc = await RouterTestingHarness.create('/podium');
    racine = banc.routeNativeElement as HTMLElement;
    await banc.fixture.whenStable();
  }

  const adresse = (): string => TestBed.inject(Router).url;

  const texte = (noeud: Element | null | undefined): string =>
    noeud?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  /** Chaque marche dans l'ordre du document : son libellé, puis ses joueurs. */
  const marches = (): { rang: string | null; libelle: string; prenoms: string[] }[] =>
    Array.from(racine.querySelectorAll('[data-testid="marche"]')).map((marche) => ({
      rang: marche.getAttribute('data-rang'),
      libelle: texte(marche.querySelector('[data-testid="libelle-marche"]')),
      prenoms: Array.from(marche.querySelectorAll('[data-testid="prenom-podium"]')).map(texte),
    }));

  const suite = (): string[] =>
    Array.from(racine.querySelectorAll('[data-testid="ligne-classement"]')).map(texte);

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

  it('s’intitule « Le podium »', async () => {
    await ouvrirLePodium(CINQ_JOUEURS);

    expect(adresse()).toBe('/podium');
    expect(texte(racine.querySelector('h1'))).toBe('Le podium');
  });

  it('présente les marches dans l’ordre de lecture 1, 2, 3, avec place, points et prénoms', async () => {
    await ouvrirLePodium(CINQ_JOUEURS);

    expect(marches()).toEqual([
      { rang: '1', libelle: '1re place, 12 points', prenoms: ['Bruno'] },
      { rang: '2', libelle: '2e place, 7 points', prenoms: ['David'] },
      { rang: '3', libelle: '3e place, 4 points', prenoms: ['Alice'] },
    ]);
  });

  it('ouvre sur une phrase sobre, sans exclamation', async () => {
    await ouvrirLePodium(CINQ_JOUEURS);

    expect(racine.querySelector('.chapeau')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'La soirée se termine : voici le podium.',
    );
  });

  it('annonce la place avant les prénoms de la marche', async () => {
    await ouvrirLePodium(CINQ_JOUEURS);

    for (const marche of Array.from(racine.querySelectorAll('[data-testid="marche"]'))) {
      const libelle = marche.querySelector('[data-testid="libelle-marche"]');
      const prenom = marche.querySelector('[data-testid="prenom-podium"]');
      expect(
        libelle !== null &&
          prenom !== null &&
          (libelle.compareDocumentPosition(prenom) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
      ).toBe(true);
    }
  });

  it('donne à chaque joueur du podium sa carte', async () => {
    await ouvrirLePodium(CINQ_JOUEURS);

    const teintes = Array.from(racine.querySelectorAll('[data-testid="joueur-podium"]')).map(
      (joueur) => joueur.querySelector('app-carte')?.getAttribute('data-teinte'),
    );
    // Bruno est le 2e inscrit, David le 4e, Alice la 1re.
    expect(teintes).toEqual(['griotte', 'givre', 'or']);
  });

  it('range le reste du classement sous le podium, à partir du quatrième rang', async () => {
    await ouvrirLePodium(CINQ_JOUEURS);

    expect(suite()).toEqual(['4Chloé2 points', '5Emma1 point']);
    const derniereMarche = Array.from(racine.querySelectorAll('[data-testid="marche"]')).at(-1);
    const premiereLigne = racine.querySelector('[data-testid="ligne-classement"]');
    expect(
      derniereMarche !== undefined &&
        premiereLigne !== null &&
        (derniereMarche.compareDocumentPosition(premiereLigne) &
          Node.DOCUMENT_POSITION_FOLLOWING) !==
          0,
    ).toBe(true);
  });

  it('fait partager la première marche aux premiers ex æquo et n’affiche pas la deuxième', async () => {
    await ouvrirLePodium([
      { prenom: 'Alice', points: 7 },
      { prenom: 'Bruno', points: 7 },
      { prenom: 'Chloé', points: 3 },
    ]);

    expect(marches()).toEqual([
      { rang: '1', libelle: '1re place ex æquo, 7 points', prenoms: ['Alice', 'Bruno'] },
      { rang: '3', libelle: '3e place, 3 points', prenoms: ['Chloé'] },
    ]);
    expect(suite()).toEqual([]);
    expect(racine.querySelector('[data-testid="suite-du-classement"]')).toBeNull();
  });

  it('affiche les titres de la soirée sous le classement quand il y en a', async () => {
    await ouvrirLePodium(CINQ_JOUEURS, [BRUNO_GAGNE, BRUNO_GAGNE, BRUNO_GAGNE]);

    const section = racine.querySelector('[data-testid="titres-de-la-soiree"]');
    expect(texte(section?.querySelector('h2'))).toBe('Les titres de la soirée');
    expect(
      Array.from(racine.querySelectorAll('[data-testid="nom-du-titre"]')).map(texte),
    ).toContain('Meilleur menteur');
    const derniereLigne = Array.from(
      racine.querySelectorAll('[data-testid="ligne-classement"]'),
    ).at(-1);
    expect(
      derniereLigne !== undefined &&
        section !== null &&
        (derniereLigne.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
    ).toBe(true);
  });

  it('se passe des titres quand la soirée n’en a décerné aucun', async () => {
    await ouvrirLePodium(CINQ_JOUEURS, [BRUNO_GAGNE]);

    expect(racine.querySelector('[data-testid="titres-de-la-soiree"]')).toBeNull();
  });

  it('partage tout le classement, comme sur l’accueil', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    await ouvrirLePodium(CINQ_JOUEURS);

    bouton('Partager le classement').click();
    await new Promise((resolve) => setTimeout(resolve));
    await banc.fixture.whenStable();

    expect(writeText).toHaveBeenCalledExactlyOnceWith(
      [
        'Le classement de la soirée',
        '1. Bruno : 12 points',
        '2. David : 7 points',
        '3. Alice : 4 points',
        '4. Chloé : 2 points',
        '5. Emma : 1 point',
      ].join('\n'),
    );
    const message = racine.querySelector('[data-testid="message-partage"]');
    expect(message?.getAttribute('role')).toBe('status');
    expect(texte(message)).toBe('Classement copié');
  });

  it('« Retour » ramène au classement de la soirée sans rien effacer', async () => {
    await ouvrirLePodium(CINQ_JOUEURS, [BRUNO_GAGNE]);

    const retour = Array.from(racine.querySelectorAll('a')).find(
      (lien) => texte(lien) === 'Retour',
    );
    retour?.click();
    await banc.fixture.whenStable();

    expect(adresse()).toBe('/soiree');
    expect(stockage.lire<unknown>('scores', null, estQuelconque)).toEqual(CINQ_JOUEURS);
    expect(stockage.lire<unknown>(CLE_HISTORIQUE, null, estQuelconque)).toEqual([BRUNO_GAGNE]);
  });

  it('« Nouvelle soirée » demande confirmation et ne touche à rien si on annule', async () => {
    await ouvrirLePodium(CINQ_JOUEURS, [BRUNO_GAGNE]);

    bouton('Nouvelle soirée').click();
    await banc.fixture.whenStable();
    expect(texte(confirmation())).toContain(
      'Tous les points et les titres de la soirée seront effacés. Les joueurs restent inscrits.',
    );
    bouton('Annuler', confirmation()).click();
    await banc.fixture.whenStable();

    expect(adresse()).toBe('/podium');
    expect(marches()).toHaveLength(3);
    expect(stockage.lire<unknown>('scores', null, estQuelconque)).toEqual(CINQ_JOUEURS);
  });

  it('« Nouvelle soirée » confirmée efface scores et titres, garde les joueurs et ramène à l’accueil', async () => {
    await ouvrirLePodium(CINQ_JOUEURS, [BRUNO_GAGNE, BRUNO_GAGNE, BRUNO_GAGNE]);

    bouton('Nouvelle soirée').click();
    await banc.fixture.whenStable();
    bouton('Nouvelle soirée', confirmation()).click();
    await banc.fixture.whenStable();

    expect(adresse()).toBe('/');
    expect(stockage.lire<unknown>('scores', null, estQuelconque)).toEqual([]);
    expect(stockage.lire<unknown>(CLE_HISTORIQUE, null, estQuelconque)).toEqual([]);
    expect(stockage.lire<unknown>(CLE_JOUEURS, null, estQuelconque)).toEqual([
      'Alice',
      'Bruno',
      'Chloé',
      'David',
      'Emma',
    ]);
  });

  describe('le palmarès', () => {
    const palmares = (): unknown => stockage.lire<unknown>(CLE_PALMARES, null, estQuelconque);

    async function commencerUneNouvelleSoiree(): Promise<void> {
      bouton('Nouvelle soirée').click();
      await banc.fixture.whenStable();
      bouton('Nouvelle soirée', confirmation()).click();
      await banc.fixture.whenStable();
    }

    it('la confirmation annonce que la soirée rejoint le palmarès', async () => {
      await ouvrirLePodium(CINQ_JOUEURS);

      bouton('Nouvelle soirée').click();
      await banc.fixture.whenStable();

      expect(texte(confirmation())).toContain('Le classement rejoint le palmarès.');
    });

    it('« Nouvelle soirée » confirmée archive la soirée avant de l’effacer', async () => {
      await ouvrirLePodium(CINQ_JOUEURS, [
        BRUNO_GAGNE,
        { ...BRUNO_GAGNE, jeu: 'de-1-a-10' },
        BRUNO_GAGNE,
      ]);

      await commencerUneNouvelleSoiree();

      expect(palmares()).toEqual([
        {
          date: FIN_DE_SOIREE,
          classement: [
            { rang: 1, prenom: 'Bruno', points: 12 },
            { rang: 2, prenom: 'David', points: 7 },
            { rang: 3, prenom: 'Alice', points: 4 },
            { rang: 4, prenom: 'Chloé', points: 2 },
            { rang: 5, prenom: 'Emma', points: 1 },
          ],
          parties: [
            { jeu: 'intrus', nombre: 2 },
            { jeu: 'de-1-a-10', nombre: 1 },
          ],
        },
      ]);
    });

    it('« Nouvelle soirée » annulée n’archive rien', async () => {
      await ouvrirLePodium(CINQ_JOUEURS);

      bouton('Nouvelle soirée').click();
      await banc.fixture.whenStable();
      bouton('Annuler', confirmation()).click();
      await banc.fixture.whenStable();

      expect(palmares()).toBeNull();
    });
  });

  describe('le gage du dernier', () => {
    const section = (): HTMLElement | null => racine.querySelector('[data-testid="gage"]');
    const carte = (): HTMLElement | null => racine.querySelector('[data-testid="carte-gage"]');
    /** Le gage tel qu'il est écrit, espaces insécables compris. */
    const texteDuGage = (): string =>
      racine.querySelector('[data-testid="texte-gage"]')?.textContent?.trim() ?? '';

    async function toucher(libelle: string): Promise<void> {
      bouton(libelle).click();
      await banc.fixture.whenStable();
    }

    it('propose de tirer un gage pour le dernier, sous le classement, sans rien afficher d’avance', async () => {
      await ouvrirLePodium(CINQ_JOUEURS);

      const tirage = bouton('Tirer un gage pour Emma');
      const derniereLigne = Array.from(
        racine.querySelectorAll('[data-testid="ligne-classement"]'),
      ).at(-1);
      expect(
        derniereLigne !== undefined &&
          (derniereLigne.compareDocumentPosition(tirage) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
      ).toBe(true);
      expect(carte()).toBeNull();
    });

    it('s’adresse aux derniers ex æquo, avec leurs prénoms', async () => {
      await ouvrirLePodium([
        { prenom: 'Alice', points: 9 },
        { prenom: 'Bruno', points: 2 },
        { prenom: 'Chloé', points: 2 },
      ]);

      expect(
        Array.from(section()?.querySelectorAll('button') ?? []).map((candidat) =>
          candidat.textContent?.trim(),
        ),
      ).toEqual(['Tirer un gage pour les derniers\u00a0: Bruno et Chloé']);
    });

    it('affiche au toucher un gage dans une carte au nom du dernier', async () => {
      await ouvrirLePodium(CINQ_JOUEURS);

      await toucher('Tirer un gage pour Emma');

      expect(texte(carte()?.querySelector('[data-testid="titre-gage"]'))).toBe('Le gage d’Emma');
      expect(texteDuGage()).toBe(GAGES[0]);
      expect(carte()?.closest('[aria-live="polite"]')).not.toBeNull();
      expect(texte(section())).not.toContain('Tirer un gage');
    });

    it('« Un autre gage » en tire un différent', async () => {
      await ouvrirLePodium(CINQ_JOUEURS);

      await toucher('Tirer un gage pour Emma');
      await toucher('Un autre gage');

      expect(texteDuGage()).toBe(GAGES[1]);
      expect(racine.querySelectorAll('[data-testid="texte-gage"]')).toHaveLength(1);
    });

    it('ne ressort jamais un gage, et retire « Un autre gage » quand ils sont tous sortis', async () => {
      await ouvrirLePodium(CINQ_JOUEURS);

      await toucher('Tirer un gage pour Emma');
      const sortis = [texteDuGage()];
      for (let tirage = 1; tirage < GAGES.length; tirage++) {
        await toucher('Un autre gage');
        sortis.push(texteDuGage());
      }

      expect(sortis).toEqual(GAGES);
      expect(texteDuGage()).toBe(GAGES.at(-1));
      expect(Array.from(section()?.querySelectorAll('button') ?? [])).toEqual([]);
      expect(racine.querySelector('[data-testid="gages-epuises"]')?.textContent?.trim()).toBe(
        'Tous les gages sont sortis.',
      );
    });

    describe('focus pendant les tirages', () => {
      async function toucherAuClavier(libelle: string): Promise<void> {
        const cible = bouton(libelle);
        cible.focus();
        cible.click();
        await banc.fixture.whenStable();
      }

      it('garde le focus sur le bouton de tirage, devenu « Un autre gage », après le premier tirage', async () => {
        await ouvrirLePodium(CINQ_JOUEURS);

        await toucherAuClavier('Tirer un gage pour Emma');

        expect(document.activeElement).toBe(bouton('Un autre gage'));
      });

      it('garde le focus sur « Un autre gage » entre deux tirages', async () => {
        await ouvrirLePodium(CINQ_JOUEURS);

        await toucherAuClavier('Tirer un gage pour Emma');
        await toucherAuClavier('Un autre gage');

        expect(document.activeElement).toBe(bouton('Un autre gage'));
      });

      it('place le focus sur « Tous les gages sont sortis » après le dernier gage', async () => {
        await ouvrirLePodium(CINQ_JOUEURS);

        await toucherAuClavier('Tirer un gage pour Emma');
        for (let tirage = 1; tirage < GAGES.length; tirage++) {
          await toucherAuClavier('Un autre gage');
        }

        const fin = racine.querySelector('[data-testid="gages-epuises"]');
        expect(document.activeElement).not.toBe(document.body);
        expect(document.activeElement).toBe(fin);
        expect(section()?.contains(document.activeElement)).toBe(true);
      });
    });

    it('ne propose aucun gage quand tout le monde est à égalité', async () => {
      await ouvrirLePodium([
        { prenom: 'Alice', points: 5 },
        { prenom: 'Bruno', points: 5 },
        { prenom: 'Chloé', points: 5 },
      ]);

      expect(marches()).toHaveLength(1);
      expect(section()).toBeNull();
    });
  });

  it('ramène à l’accueil quand aucun point n’a été marqué', async () => {
    await ouvrirLePodium([]);

    expect(adresse()).toBe('/');
    expect(racine.querySelector('[data-testid="marche"]')).toBeNull();
  });

  it('ramène aussi à l’accueil quand tous les joueurs sont à zéro point', async () => {
    await ouvrirLePodium([
      { prenom: 'Alice', points: 0 },
      { prenom: 'Bruno', points: 0 },
    ]);

    expect(adresse()).toBe('/');
  });
});
