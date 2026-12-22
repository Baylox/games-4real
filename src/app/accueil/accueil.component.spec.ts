import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLE_DERNIER_JEU } from '../core/dernier-jeu/dernier-jeu';
import { CLE_HISTORIQUE, type PartieJouee } from '../core/historique/historique';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../core/joueurs/joueurs';
import { CLE_PALMARES } from '../core/palmares/palmares';
import { creerStockageEnMemoire, type Stockage } from '../core/stockage/stockage';
import { StockageService } from '../core/stockage/stockage.service';
import { AccueilComponent } from './accueil.component';

const TEXTE_ATTENDU = [
  'Le classement de la soirée',
  '1. Alice\u00a0: 6 points',
  '2. Bruno\u00a0: 2 points',
  '2. Chloé\u00a0: 2 points',
].join('\n');

type Capacite = 'share' | 'clipboard';

describe('AccueilComponent, partage du classement', () => {
  let fixture: ComponentFixture<AccueilComponent>;
  let racine: HTMLElement;

  function equiperLeNavigateur(capacite: Capacite, valeur: unknown): void {
    Object.defineProperty(navigator, capacite, { configurable: true, value: valeur });
  }

  afterEach(() => {
    for (const capacite of ['share', 'clipboard'] as const) {
      Reflect.deleteProperty(navigator, capacite);
    }
  });

  async function afficherAccueil(scores: readonly { prenom: string; points: number }[]) {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire('scores', scores);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: StockageService, useValue: stockage }],
    });
    fixture = TestBed.createComponent(AccueilComponent);
    fixture.autoDetectChanges();
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  const afficherAccueilAvecScores = (): Promise<void> =>
    afficherAccueil([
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
    await afficherAccueil([]);

    expect(boutonPartager()).toBeUndefined();
  });

  it('ouvre la feuille de partage avec le texte du classement, sans message de copie', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const writeText = vi.fn().mockResolvedValue(undefined);
    equiperLeNavigateur('share', share);
    equiperLeNavigateur('clipboard', { writeText });
    await afficherAccueilAvecScores();

    await partager();

    expect(share).toHaveBeenCalledExactlyOnceWith({ text: TEXTE_ATTENDU });
    expect(writeText).not.toHaveBeenCalled();
    expect(messagePartage()?.textContent?.trim()).toBe('');
  });

  it('copie le classement et le confirme aux lecteurs d’écran quand l’appareil ne sait pas partager', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    equiperLeNavigateur('clipboard', { writeText });
    await afficherAccueilAvecScores();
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
    await afficherAccueilAvecScores();

    await partager();

    expect(writeText).not.toHaveBeenCalled();
    expect(messagePartage()?.textContent?.trim()).toBe('');
    expect(racine.textContent).not.toContain('Erreur');
  });

  it('efface « Classement copié » quand un nouveau partage passe par la feuille de partage', async () => {
    equiperLeNavigateur('clipboard', { writeText: vi.fn().mockResolvedValue(undefined) });
    await afficherAccueilAvecScores();
    await partager();
    expect(messagePartage()?.textContent?.trim()).toBe('Classement copié');

    equiperLeNavigateur('share', vi.fn().mockResolvedValue(undefined));
    await partager();

    expect(messagePartage()?.textContent?.trim()).toBe('');
  });

  it('présente La Veillée sobrement : trois cartes en éventail et une phrase, sans bonbon', async () => {
    await afficherAccueil([]);

    expect(racine.querySelector('h1')?.textContent?.trim()).toBe('La Veillée');
    expect(racine.querySelector('.chapeau')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Des jeux pour la tablée, un seul téléphone qu’on se passe.',
    );
    expect(racine.querySelectorAll('header app-carte')).toHaveLength(3);
  });

  it('ne casse rien quand ni le partage ni le presse-papiers ne sont disponibles', async () => {
    await afficherAccueilAvecScores();

    await partager();

    expect(messagePartage()?.textContent?.trim()).toBe('');
    expect(racine.querySelectorAll('[data-testid="ligne-classement"]')).toHaveLength(3);
  });
});

async function monterTablee(
  prenoms: readonly string[],
  enPause: readonly string[],
): Promise<string> {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_JOUEURS, prenoms);
  stockage.ecrire(CLE_JOUEURS_EN_PAUSE, enPause);
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: StockageService, useValue: stockage }],
  });
  const fixture = TestBed.createComponent(AccueilComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const tablee = (fixture.nativeElement as HTMLElement).querySelector('app-tablee');
  return tablee?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

describe('AccueilComponent, joueurs en pause', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('montre toute la tablée, joueurs en pause compris et signalés', async () => {
    const tablee = await monterTablee(['Alice', 'Bruno', 'Chloé', 'David'], ['Chloé']);

    expect(tablee).toBe('3 joueurs : Alice, Bruno, Chloé (en pause) et David');
  });

  it('garde la tablée affichée quand tout le monde est en pause', async () => {
    const tablee = await monterTablee(['Alice'], ['Alice']);

    expect(tablee).toBe('0 joueur : Alice (en pause)');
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

describe('AccueilComponent, titres de la soirée', () => {
  let fixture: ComponentFixture<AccueilComponent>;
  let racine: HTMLElement;

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  async function afficherAccueil(historique: unknown): Promise<Stockage> {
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
    fixture = TestBed.createComponent(AccueilComponent);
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
    await afficherAccueil([BRUNO_GAGNE, CHLOE_DEMASQUEE]);

    expect(sectionTitres()).toBeNull();
    expect(racine.querySelectorAll('[data-testid="ligne-classement"]')).toHaveLength(3);
  });

  it('décerne les titres sous le classement à partir de trois parties, avec lauréats et précision', async () => {
    await afficherAccueil([BRUNO_GAGNE, BRUNO_GAGNE, CHLOE_DEMASQUEE]);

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
    await afficherAccueil([sansIntrusGagnant, sansIntrusGagnant, sansIntrusGagnant]);

    expect(titres()).toEqual([['Increvable', 'Alice et Chloé', '3 parties sans élimination']]);
  });

  it('tient un historique illisible pour vide, sans rien casser', async () => {
    await afficherAccueil({ parties: 'illisible' });

    expect(sectionTitres()).toBeNull();
    expect(racine.querySelectorAll('[data-testid="ligne-classement"]')).toHaveLength(3);
  });

  it('efface aussi l’historique en remettant les scores à zéro, et le dit avant', async () => {
    const stockage = await afficherAccueil([BRUNO_GAGNE, BRUNO_GAGNE, CHLOE_DEMASQUEE]);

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

    it('place le focus sur le titre « Les jeux » après une remise à zéro confirmée', async () => {
      await afficherAccueil([BRUNO_GAGNE]);
      await appuyer(bouton('Remettre les scores à zéro'));

      await appuyer(boutonDeConfirmation('Remettre les scores à zéro'));

      expect(racine.querySelectorAll('[data-testid="ligne-classement"]')).toHaveLength(0);
      const titreJeux = racine.querySelector<HTMLElement>('#titre-jeux');
      expect(texte(titreJeux)).toBe('Les jeux');
      expect(titreJeux?.getAttribute('tabindex')).toBe('-1');
      expect(document.activeElement).toBe(titreJeux);
    });

    it('rend le focus à « Remettre les scores à zéro » quand on annule', async () => {
      await afficherAccueil([BRUNO_GAGNE]);
      const remettre = bouton('Remettre les scores à zéro');
      await appuyer(remettre);

      await appuyer(boutonDeConfirmation('Annuler'));

      expect(racine.querySelectorAll('[data-testid="ligne-classement"]')).toHaveLength(3);
      expect(document.activeElement).toBe(remettre);
    });
  });
});

describe('AccueilComponent, reprise de partie', () => {
  async function afficherAvecSessions(
    sessions: Readonly<Record<string, unknown>>,
    dernierJeu?: string,
  ): Promise<HTMLElement> {
    const stockage = creerStockageEnMemoire();
    for (const [cle, session] of Object.entries(sessions)) {
      stockage.ecrire(cle, session);
    }
    if (dernierJeu !== undefined) {
      stockage.ecrire(CLE_DERNIER_JEU, dernierJeu);
    }
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: StockageService, useValue: stockage }],
    });
    const fixture = TestBed.createComponent(AccueilComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const afficherAvecSession = (session: unknown, cle = 'intrus:session'): Promise<HTMLElement> =>
    afficherAvecSessions({ [cle]: session });

  const lienReprendre = (racine: HTMLElement): HTMLAnchorElement | undefined =>
    Array.from(racine.querySelectorAll('a')).find(
      (lien) => lien.textContent?.trim() === 'Reprendre la partie',
    );

  it('propose de reprendre une partie arrêtée en chemin', async () => {
    const racine = await afficherAvecSession({ etape: { phase: 'vote' } });

    expect(lienReprendre(racine)).toBeDefined();
    expect(racine.textContent).toContain('Une partie de L’intrus est en cours.');
  });

  it('nomme le jeu de la partie en cours à la française : « du Complice »', async () => {
    const racine = await afficherAvecSession({ etape: { phase: 'quiz' } }, 'le-complice:session');

    expect(lienReprendre(racine)?.getAttribute('href')).toBe('/le-complice/partie');
    expect(racine.textContent).toContain('Une partie du Complice est en cours.');
  });

  it('propose la partie du dernier jeu lancé quand deux parties sont en cours', async () => {
    const racine = await afficherAvecSessions(
      {
        'intrus:session': { etape: { phase: 'vote' } },
        'le-chrono:session': { etape: { phase: 'manche' } },
      },
      'le-chrono',
    );

    expect(lienReprendre(racine)?.getAttribute('href')).toBe('/le-chrono/partie');
    expect(racine.textContent).toContain('Une partie du Chrono à l’aveugle est en cours.');
    expect(racine.textContent).not.toContain('L’intrus est en cours');
  });

  it('garde la seule partie en cours, même si un autre jeu a été lancé depuis', async () => {
    const racine = await afficherAvecSessions(
      { 'intrus:session': { etape: { phase: 'vote' } } },
      'le-chrono',
    );

    expect(lienReprendre(racine)?.getAttribute('href')).toBe('/intrus/partie');
    expect(racine.textContent).toContain('Une partie de L’intrus est en cours.');
  });

  it('ne parle plus de partie en cours une fois la partie terminée', async () => {
    const racine = await afficherAvecSession({ etape: { phase: 'fin' } });

    expect(lienReprendre(racine)).toBeUndefined();
    expect(racine.textContent).not.toContain('est en cours');
  });
});

describe('AccueilComponent, fin de soirée', () => {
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
    const fixture = TestBed.createComponent(AccueilComponent);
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

describe('AccueilComponent, lien vers le palmarès', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  async function afficherAvecPalmares(palmares: unknown): Promise<HTMLElement> {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_PALMARES, palmares);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: StockageService, useValue: stockage }],
    });
    const fixture = TestBed.createComponent(AccueilComponent);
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

describe('AccueilComponent, rejouer au dernier jeu lancé', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  interface Appareil {
    readonly dernierJeu?: string;
    readonly joueurs?: readonly string[];
    readonly session?: { readonly cle: string; readonly valeur: unknown };
  }

  async function afficher({
    dernierJeu,
    joueurs = ['Alice', 'Bruno', 'Chloé', 'David'],
    session,
  }: Appareil): Promise<HTMLElement> {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_JOUEURS, joueurs);
    if (dernierJeu !== undefined) {
      stockage.ecrire(CLE_DERNIER_JEU, dernierJeu);
    }
    if (session !== undefined) {
      stockage.ecrire(session.cle, session.valeur);
    }
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: StockageService, useValue: stockage }],
    });
    const fixture = TestBed.createComponent(AccueilComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const lienRejouer = (racine: HTMLElement): HTMLAnchorElement | null =>
    racine.querySelector<HTMLAnchorElement>('[data-testid="rejouer"]');

  it('propose « Rejouer à La bombe » en tête de l’accueil, vers une partie lancée d’emblée', async () => {
    const racine = await afficher({ dernierJeu: 'la-bombe' });

    const lien = lienRejouer(racine);
    expect(lien?.textContent?.trim()).toBe('Rejouer à La bombe');
    expect(lien?.getAttribute('href')).toBe('/la-bombe/rejouer');
    const listeDesJeux = racine.querySelector('#titre-jeux');
    expect(
      lien !== null &&
        listeDesJeux !== null &&
        (lien.compareDocumentPosition(listeDesJeux) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
    ).toBe(true);
  });

  it('nomme le jeu à la française : « Rejouer au Complice »', async () => {
    const racine = await afficher({ dernierJeu: 'le-complice' });

    expect(lienRejouer(racine)?.textContent?.trim()).toBe('Rejouer au Complice');
    expect(lienRejouer(racine)?.getAttribute('href')).toBe('/le-complice/rejouer');
  });

  it('ne propose rien tant qu’aucun jeu n’a été lancé sur l’appareil', async () => {
    expect(lienRejouer(await afficher({}))).toBeNull();
  });

  it('laisse la place à « Reprendre la partie » quand une partie est en cours', async () => {
    const racine = await afficher({
      dernierJeu: 'la-bombe',
      session: { cle: 'la-bombe:session', valeur: { etape: { phase: 'meche' } } },
    });

    expect(lienRejouer(racine)).toBeNull();
    expect(racine.textContent).toContain('Reprendre la partie');
  });

  it('ne propose pas un jeu que les joueurs présents ne permettent pas', async () => {
    const racine = await afficher({
      dernierJeu: 'le-complice',
      joueurs: ['Alice', 'Bruno', 'Chloé'],
    });

    expect(lienRejouer(racine)).toBeNull();
  });

  it('propose « Rejouer à L’intrus » dès trois joueurs présents', async () => {
    const racine = await afficher({ dernierJeu: 'intrus', joueurs: ['Alice', 'Bruno', 'Chloé'] });

    expect(lienRejouer(racine)?.textContent?.trim()).toBe('Rejouer à L’intrus');
    expect(lienRejouer(racine)?.getAttribute('href')).toBe('/intrus/rejouer');
  });

  it('ne propose pas L’intrus à deux joueurs présents', async () => {
    const racine = await afficher({ dernierJeu: 'intrus', joueurs: ['Alice', 'Bruno'] });

    expect(lienRejouer(racine)).toBeNull();
  });
});

describe('AccueilComponent, groupes de jeux', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  async function afficherLesJeux(): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: StockageService, useValue: creerStockageEnMemoire() },
      ],
    });
    const fixture = TestBed.createComponent(AccueilComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const groupes = (racine: HTMLElement): HTMLUListElement[] =>
    Array.from(racine.querySelectorAll<HTMLUListElement>('[data-testid="groupe-de-jeux"]'));

  const nomDuGroupe = (racine: HTMLElement, groupe: HTMLElement): string => {
    const titre = racine.querySelector(`#${groupe.getAttribute('aria-labelledby') ?? ''}`);
    return titre?.textContent?.trim() ?? '';
  };

  const titresDesJeux = (groupe: HTMLElement): string[] =>
    Array.from(groupe.querySelectorAll('a')).map(
      (lien) => lien.querySelector('span')?.textContent?.trim() ?? '',
    );

  it('affiche les jeux, puis les échecs, puis les autres jeux, chacun nommé par son titre', async () => {
    const racine = await afficherLesJeux();

    expect(
      groupes(racine).map((groupe) => [nomDuGroupe(racine, groupe), titresDesJeux(groupe)]),
    ).toEqual([
      ['Les jeux', ['L’intrus', 'La bombe', 'Les faussaires', 'Le grain de sable']],
      ['Les échecs', ['La pendule d’échecs', 'Échec et paire', 'Échecs au dé', 'La taupe']],
      ['Les autres jeux', ['La guirlande', 'Le chrono à l’aveugle', 'Le complice']],
    ]);
  });

  it('garde « Les jeux » comme titre de section et range les deux autres groupes en sous-titres', async () => {
    const racine = await afficherLesJeux();
    const section = racine.querySelector('section[aria-labelledby="titre-jeux"]');

    expect(section?.querySelector('h2')?.textContent?.trim()).toBe('Les jeux');
    expect(
      Array.from(section?.querySelectorAll('h3') ?? []).map((titre) => titre.textContent?.trim()),
    ).toEqual(['Les échecs', 'Les autres jeux']);
  });

  it('mène chaque carte à son jeu', async () => {
    const racine = await afficherLesJeux();
    const liens = groupes(racine).flatMap((groupe) =>
      Array.from(groupe.querySelectorAll('a')).map((lien) => lien.getAttribute('href')),
    );

    expect(liens).toEqual([
      '/intrus',
      '/la-bombe',
      '/les-faussaires',
      '/le-grain-de-sable',
      '/la-pendule',
      '/echec-et-paire',
      '/echecs-au-de',
      '/la-taupe',
      '/la-guirlande',
      '/le-chrono',
      '/le-complice',
    ]);
  });
});
