import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLE_HISTORIQUE, type PartieJouee } from '../core/historique/historique';
import { CLE_JOUEURS } from '../core/joueurs/joueurs';
import { CLE_PALMARES } from '../core/palmares/palmares';
import { creerStockageEnMemoire, type Stockage } from '../core/stockage/stockage';
import { StockageService } from '../core/stockage/stockage.service';
import { SoireeComponent } from './soiree.component';

const TEXTE_ATTENDU = [
  'Le classement de la soirée',
  '1. Alice\u00a0: 6 points',
  '2. Bruno\u00a0: 2 points',
  '2. Chloé\u00a0: 2 points',
].join('\n');

type Capacite = 'share' | 'clipboard';

describe('SoireeComponent, partage du classement', () => {
  let fixture: ComponentFixture<SoireeComponent>;
  let racine: HTMLElement;

  function equiperLeNavigateur(capacite: Capacite, valeur: unknown): void {
    Object.defineProperty(navigator, capacite, { configurable: true, value: valeur });
  }

  afterEach(() => {
    for (const capacite of ['share', 'clipboard'] as const) {
      Reflect.deleteProperty(navigator, capacite);
    }
  });

  async function afficherLaSoiree(scores: readonly { prenom: string; points: number }[]) {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire('scores', scores);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: StockageService, useValue: stockage }],
    });
    fixture = TestBed.createComponent(SoireeComponent);
    fixture.autoDetectChanges();
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const afficherLaSoireeAvecScores = (): Promise<void> =>
    afficherLaSoiree([
      { prenom: 'Bruno', points: 2 },
      { prenom: 'Alice', points: 6 },
      { prenom: 'Chloé', points: 2 },
    ]);

  const boutonPartager = (): HTMLButtonElement | undefined =>
    Array.from(racine.querySelectorAll('button')).find(
      (bouton) => bouton.textContent?.trim() === 'Partager le classement',
    );

  const messagePartage = (): HTMLElement | null =>
    racine.querySelector<HTMLElement>('[data-testid="message-partage"]');

  async function partager(): Promise<void> {
    const bouton = boutonPartager();
    if (!bouton) {
      throw new Error('Bouton « Partager le classement » introuvable');
    }
    bouton.click();
    // Laisse le partage, asynchrone, aller à son terme avant de relire l'écran.
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }

  it('ne propose pas de partager tant qu’il n’y a pas de classement', async () => {
    await afficherLaSoiree([]);

    expect(boutonPartager()).toBeUndefined();
  });

  it('ouvre la feuille de partage avec le texte du classement, sans message de copie', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const writeText = vi.fn().mockResolvedValue(undefined);
    equiperLeNavigateur('share', share);
    equiperLeNavigateur('clipboard', { writeText });
    await afficherLaSoireeAvecScores();

    await partager();

    expect(share).toHaveBeenCalledExactlyOnceWith({ text: TEXTE_ATTENDU });
    expect(writeText).not.toHaveBeenCalled();
    expect(messagePartage()?.textContent?.trim()).toBe('');
  });

  it('copie le classement et le confirme aux lecteurs d’écran quand l’appareil ne sait pas partager', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    equiperLeNavigateur('clipboard', { writeText });
    await afficherLaSoireeAvecScores();
    expect(messagePartage()?.getAttribute('role')).toBe('status');
    expect(messagePartage()?.textContent?.trim()).toBe('');

    await partager();

    expect(writeText).toHaveBeenCalledExactlyOnceWith(TEXTE_ATTENDU);
    expect(messagePartage()?.textContent?.trim()).toBe('Classement copié');
  });

  it('n’affiche rien quand le joueur annule le partage', async () => {
    const annulation = Object.assign(new Error('Partage annulé'), { name: 'AbortError' });
    equiperLeNavigateur('share', vi.fn().mockRejectedValue(annulation));
    const writeText = vi.fn().mockResolvedValue(undefined);
    equiperLeNavigateur('clipboard', { writeText });
    await afficherLaSoireeAvecScores();

    await partager();

    expect(writeText).not.toHaveBeenCalled();
    expect(messagePartage()?.textContent?.trim()).toBe('');
    expect(racine.textContent).not.toContain('Erreur');
  });

  it('efface « Classement copié » quand un nouveau partage passe par la feuille de partage', async () => {
    equiperLeNavigateur('clipboard', { writeText: vi.fn().mockResolvedValue(undefined) });
    await afficherLaSoireeAvecScores();
    await partager();
    expect(messagePartage()?.textContent?.trim()).toBe('Classement copié');

    equiperLeNavigateur('share', vi.fn().mockResolvedValue(undefined));
    await partager();

    expect(messagePartage()?.textContent?.trim()).toBe('');
  });

  it('ne casse rien quand ni le partage ni le presse-papiers ne sont disponibles', async () => {
    await afficherLaSoireeAvecScores();

    await partager();

    expect(messagePartage()?.textContent?.trim()).toBe('');
    expect(racine.querySelectorAll('[data-testid="ligne-classement"]')).toHaveLength(3);
  });
});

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

/** Chloé, intruse, est démasquée au premier vote. */
const CHLOE_DEMASQUEE: PartieJouee = {
  jeu: 'intrus',
  vainqueur: 'civils',
  joueurs: [
    { prenom: 'Alice', role: 'civil', tourElimination: null },
    { prenom: 'Bruno', role: 'civil', tourElimination: null },
    { prenom: 'Chloé', role: 'intrus', tourElimination: 1 },
  ],
};

describe('SoireeComponent, titres de la soirée', () => {
  let fixture: ComponentFixture<SoireeComponent>;
  let racine: HTMLElement;

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  async function afficherLaSoiree(historique: unknown): Promise<Stockage> {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_JOUEURS, ['Alice', 'Bruno', 'Chloé']);
    stockage.ecrire('scores', [
      { prenom: 'Alice', points: 4 },
      { prenom: 'Bruno', points: 12 },
      { prenom: 'Chloé', points: 2 },
    ]);
    stockage.ecrire(CLE_HISTORIQUE, historique);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: StockageService, useValue: stockage }],
    });
    fixture = TestBed.createComponent(SoireeComponent);
    fixture.autoDetectChanges();
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    return stockage;
  }

  const texte = (noeud: Element | null | undefined): string =>
    noeud?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  const sectionTitres = (): HTMLElement | null =>
    racine.querySelector<HTMLElement>('[data-testid="titres-de-la-soiree"]');

  const titres = (): string[][] =>
    Array.from(racine.querySelectorAll('[data-testid="titre-de-la-soiree"]')).map((ligne) =>
      ['nom-du-titre', 'laureats-du-titre', 'precision-du-titre'].map((testId) =>
        texte(ligne.querySelector(`[data-testid="${testId}"]`)),
      ),
    );

  function bouton(libelle: string): HTMLButtonElement {
    const trouve = Array.from(racine.querySelectorAll('button')).find(
      (candidat) => candidat.textContent?.trim() === libelle,
    );
    if (trouve === undefined) {
      throw new Error(`Bouton « ${libelle} » introuvable`);
    }
    return trouve;
  }

  it('n’affiche pas les titres avant trois parties jouées', async () => {
    await afficherLaSoiree([BRUNO_GAGNE, CHLOE_DEMASQUEE]);

    expect(sectionTitres()).toBeNull();
    expect(racine.querySelectorAll('[data-testid="ligne-classement"]')).toHaveLength(3);
  });

  it('décerne les titres sous le classement à partir de trois parties, avec lauréats et précision', async () => {
    await afficherLaSoiree([BRUNO_GAGNE, BRUNO_GAGNE, CHLOE_DEMASQUEE]);

    const section = sectionTitres();
    expect(texte(section?.querySelector('h2'))).toBe('Les titres de la soirée');
    expect(titres()).toEqual([
      ['Meilleur menteur', 'Bruno', '2 victoires en intrus'],
      ['Démasqué le plus vite', 'Chloé', '1 fois dès le premier vote'],
      ['Bouc émissaire', 'Alice', '2 éliminations en civil'],
      ['Increvable', 'Bruno', '3 parties sans élimination'],
    ]);
    const classement = racine.querySelector('[data-testid="ligne-classement"]');
    expect(
      classement !== null &&
        section !== null &&
        (classement.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
    ).toBe(true);
  });

  it('cite tous les ex æquo et passe sous silence un titre sans lauréat', async () => {
    const sansIntrusGagnant: PartieJouee = {
      jeu: 'intrus',
      vainqueur: 'civils',
      joueurs: [
        { prenom: 'Alice', role: 'civil', tourElimination: null },
        { prenom: 'Bruno', role: 'intrus', tourElimination: 2 },
        { prenom: 'Chloé', role: 'civil', tourElimination: null },
      ],
    };
    await afficherLaSoiree([sansIntrusGagnant, sansIntrusGagnant, sansIntrusGagnant]);

    expect(titres()).toEqual([['Increvable', 'Alice et Chloé', '3 parties sans élimination']]);
  });

  it('tient un historique illisible pour vide, sans rien casser', async () => {
    await afficherLaSoiree({ parties: 'illisible' });

    expect(sectionTitres()).toBeNull();
    expect(racine.querySelectorAll('[data-testid="ligne-classement"]')).toHaveLength(3);
  });

  it('efface aussi l’historique en remettant les scores à zéro, et le dit avant', async () => {
    const stockage = await afficherLaSoiree([BRUNO_GAGNE, BRUNO_GAGNE, CHLOE_DEMASQUEE]);

    bouton('Remettre les scores à zéro').click();
    await fixture.whenStable();
    expect(texte(racine.querySelector('app-confirmation'))).toContain(
      'Tous les points et les titres de la soirée seront effacés. Les joueurs restent inscrits.',
    );
    const confirmer = Array.from(
      racine.querySelectorAll<HTMLButtonElement>('app-confirmation button'),
    ).find((candidat) => candidat.textContent?.trim() === 'Remettre les scores à zéro');
    confirmer?.click();
    await fixture.whenStable();

    expect(sectionTitres()).toBeNull();
    expect(racine.querySelectorAll('[data-testid="ligne-classement"]')).toHaveLength(0);
    const estQuelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;
    expect(stockage.lire<unknown>(CLE_HISTORIQUE, null, estQuelconque)).toEqual([]);
  });

  describe('focus autour de la remise à zéro', () => {
    function boutonDeConfirmation(libelle: string): HTMLButtonElement {
      const trouve = Array.from(
        racine.querySelectorAll<HTMLButtonElement>('app-confirmation button'),
      ).find((candidat) => candidat.textContent?.trim() === libelle);
      if (trouve === undefined) {
        throw new Error(`Bouton « ${libelle} » de la confirmation introuvable`);
      }
      return trouve;
    }

    async function appuyer(element: HTMLButtonElement): Promise<void> {
      element.focus();
      element.click();
      await fixture.whenStable();
    }

    it('place le focus sur le titre de la page après une remise à zéro confirmée', async () => {
      await afficherLaSoiree([BRUNO_GAGNE]);
      await appuyer(bouton('Remettre les scores à zéro'));

      await appuyer(boutonDeConfirmation('Remettre les scores à zéro'));

      expect(racine.querySelectorAll('[data-testid="ligne-classement"]')).toHaveLength(0);
      const titre = racine.querySelector<HTMLElement>('h1');
      expect(texte(titre)).toBe('Le classement de la soirée');
      expect(titre?.getAttribute('tabindex')).toBe('-1');
      expect(document.activeElement).toBe(titre);
      expect(racine.textContent).toContain('Personne n’a encore de points.');
    });

    it('rend le focus à « Remettre les scores à zéro » quand on annule', async () => {
      await afficherLaSoiree([BRUNO_GAGNE]);
      const remettre = bouton('Remettre les scores à zéro');
      await appuyer(remettre);

      await appuyer(boutonDeConfirmation('Annuler'));

      expect(racine.querySelectorAll('[data-testid="ligne-classement"]')).toHaveLength(3);
      expect(document.activeElement).toBe(remettre);
    });
  });
});

describe('SoireeComponent, fin de soirée', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  async function afficherAvecScores(
    scores: readonly { prenom: string; points: number }[],
  ): Promise<HTMLElement> {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire('scores', scores);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: StockageService, useValue: stockage }],
    });
    const fixture = TestBed.createComponent(SoireeComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const lienTerminer = (racine: HTMLElement): HTMLAnchorElement | undefined =>
    Array.from(racine.querySelectorAll('a')).find(
      (lien) => lien.textContent?.trim() === 'Terminer la soirée',
    );

  it('propose « Terminer la soirée » sous le classement, vers le podium', async () => {
    const racine = await afficherAvecScores([
      { prenom: 'Alice', points: 6 },
      { prenom: 'Bruno', points: 2 },
    ]);

    const lien = lienTerminer(racine);
    expect(lien?.getAttribute('href')).toBe('/podium');
    const derniereLigne = Array.from(
      racine.querySelectorAll('[data-testid="ligne-classement"]'),
    ).at(-1);
    expect(
      lien !== undefined &&
        derniereLigne !== undefined &&
        (derniereLigne.compareDocumentPosition(lien) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
    ).toBe(true);
  });

  it('ne le propose pas sans classement', async () => {
    const racine = await afficherAvecScores([]);

    expect(lienTerminer(racine)).toBeUndefined();
  });

  it('ne le propose pas tant que personne n’a marqué de point', async () => {
    const racine = await afficherAvecScores([
      { prenom: 'Alice', points: 0 },
      { prenom: 'Bruno', points: 0 },
    ]);

    expect(racine.querySelectorAll('[data-testid="ligne-classement"]')).toHaveLength(2);
    expect(lienTerminer(racine)).toBeUndefined();
  });
});

describe('SoireeComponent, lien vers le palmarès', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  async function afficherAvecPalmares(palmares: unknown): Promise<HTMLElement> {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_PALMARES, palmares);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: StockageService, useValue: stockage }],
    });
    const fixture = TestBed.createComponent(SoireeComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const lienPalmares = (racine: HTMLElement): HTMLAnchorElement | undefined =>
    Array.from(racine.querySelectorAll('a')).find(
      (lien) => lien.textContent?.trim() === 'Le palmarès des soirées',
    );

  it('mène au palmarès dès qu’une soirée y est archivée', async () => {
    const racine = await afficherAvecPalmares([
      {
        date: new Date(2026, 11, 24, 23, 30).getTime(),
        classement: [{ rang: 1, prenom: 'Bruno', points: 12 }],
        parties: [{ jeu: 'intrus', nombre: 3 }],
      },
    ]);

    expect(lienPalmares(racine)?.getAttribute('href')).toBe('/palmares');
  });

  it('ne s’affiche pas sans soirée archivée, ni avec un palmarès illisible', async () => {
    expect(lienPalmares(await afficherAvecPalmares([]))).toBeUndefined();
    TestBed.resetTestingModule();
    expect(lienPalmares(await afficherAvecPalmares('illisible'))).toBeUndefined();
  });
});

describe('SoireeComponent, sans partie comptée', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('le dit, garde le retour à l’accueil et ne propose ni partage, ni podium, ni remise à zéro', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: StockageService, useValue: creerStockageEnMemoire() },
      ],
    });
    const fixture = TestBed.createComponent(SoireeComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const racine = fixture.nativeElement as HTMLElement;

    expect(racine.querySelector('h1')?.textContent?.trim()).toBe('Le classement de la soirée');
    expect(racine.textContent).toContain('Personne n’a encore de points.');
    expect(
      Array.from(racine.querySelectorAll('a')).map((lien) => [
        lien.textContent?.trim(),
        lien.getAttribute('href'),
      ]),
    ).toEqual([['Retour', '/']]);
    expect(racine.querySelectorAll('[data-testid="ligne-classement"]')).toHaveLength(0);
    expect(racine.querySelectorAll('button:not(app-confirmation button)')).toHaveLength(0);
  });
});
