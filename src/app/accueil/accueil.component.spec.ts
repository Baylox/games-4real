import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { CLE_DERNIER_JEU } from '../core/dernier-jeu/dernier-jeu';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../core/joueurs/joueurs';
import { CLE_PALMARES } from '../core/palmares/palmares';
import { creerStockageEnMemoire } from '../core/stockage/stockage';
import { StockageService } from '../core/stockage/stockage.service';
import { AccueilComponent } from './accueil.component';

/** Ouvre l'accueil d'un appareil qui garde ces données, clé par clé. */
async function ouvrirAvec(donnees: Readonly<Record<string, unknown>>): Promise<HTMLElement> {
  const stockage = creerStockageEnMemoire();
  for (const [cle, valeur] of Object.entries(donnees)) {
    stockage.ecrire(cle, valeur);
  }
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: StockageService, useValue: stockage }],
  });
  const fixture = TestBed.createComponent(AccueilComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('AccueilComponent, présentation', () => {
  it('présente La Veillée sobrement : trois cartes en éventail et une phrase, sans bonbon', async () => {
    const racine = await ouvrirAvec({});

    expect(racine.querySelector('h1')?.textContent?.trim()).toBe('La Veillée');
    expect(racine.querySelector('.chapeau')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Des jeux pour la tablée, un seul téléphone qu’on se passe.',
    );
    expect(racine.querySelectorAll('header app-carte')).toHaveLength(3);
  });
});

describe('AccueilComponent, classement de la soirée en retrait', () => {
  const SCORES = [
    { prenom: 'Alice', points: 6 },
    { prenom: 'Bruno', points: 2 },
  ];
  const SOIREE = {
    date: new Date(2026, 11, 24, 23, 30).getTime(),
    classement: [{ rang: 1, prenom: 'Bruno', points: 12 }],
    parties: [{ jeu: 'intrus', nombre: 3 }],
  };

  const lienClassement = (racine: HTMLElement): HTMLAnchorElement | undefined =>
    Array.from(racine.querySelectorAll('a')).find(
      (lien) => lien.textContent?.trim() === 'Le classement de la soirée',
    );

  it('ne garde qu’un lien vers le classement, après les jeux et les réglages', async () => {
    const racine = await ouvrirAvec({ [CLE_JOUEURS]: ['Alice', 'Bruno'], scores: SCORES });

    const lien = lienClassement(racine);
    expect(lien?.getAttribute('href')).toBe('/soiree');
    const confort = racine.querySelector('[data-testid="volet-confort"]');
    expect(
      lien !== undefined &&
        confort !== null &&
        (confort.compareDocumentPosition(lien) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
    ).toBe(true);
    expect(racine.querySelectorAll('[data-testid="ligne-classement"]')).toHaveLength(0);
    expect(racine.textContent).not.toMatch(/points|Terminer la soirée|Remettre les scores/);
  });

  it('garde le lien quand seules des soirées passées sont archivées', async () => {
    const racine = await ouvrirAvec({ [CLE_PALMARES]: [SOIREE] });

    expect(lienClassement(racine)?.getAttribute('href')).toBe('/soiree');
  });

  it('n’affiche pas le lien tant qu’il n’y a rien à montrer', async () => {
    const racine = await ouvrirAvec({ [CLE_PALMARES]: 'illisible' });

    expect(lienClassement(racine)).toBeUndefined();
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

  it('nomme le jeu de la partie en cours à la française : « des Complices »', async () => {
    const racine = await afficherAvecSession({ etape: { phase: 'vote' } }, 'les-complices:session');

    expect(lienReprendre(racine)?.getAttribute('href')).toBe('/les-complices/partie');
    expect(racine.textContent).toContain('Une partie des Complices est en cours.');
  });

  it('propose la partie du dernier jeu lancé quand deux parties sont en cours', async () => {
    const racine = await afficherAvecSessions(
      {
        'intrus:session': { etape: { phase: 'vote' } },
        'la-bombe:session': { etape: { phase: 'meche' } },
      },
      'la-bombe',
    );

    expect(lienReprendre(racine)?.getAttribute('href')).toBe('/la-bombe/partie');
    expect(racine.textContent).toContain('Une partie de La bombe est en cours.');
    expect(racine.textContent).not.toContain('L’intrus est en cours');
  });

  it('garde la seule partie en cours, même si un autre jeu a été lancé depuis', async () => {
    const racine = await afficherAvecSessions(
      { 'intrus:session': { etape: { phase: 'vote' } } },
      'la-bombe',
    );

    expect(lienReprendre(racine)?.getAttribute('href')).toBe('/intrus/partie');
    expect(racine.textContent).toContain('Une partie de L’intrus est en cours.');
  });

  it.each(['la-guirlande', 'le-chrono', 'le-complice'])(
    'ne propose pas la partie en cours d’un jeu retiré : %s',
    async (jeu) => {
      const racine = await afficherAvecSessions(
        { [`${jeu}:session`]: { etape: { phase: 'passage' } } },
        jeu,
      );

      expect(lienReprendre(racine)).toBeUndefined();
      expect(racine.textContent).not.toContain('est en cours');
    },
  );

  it('ne parle plus de partie en cours une fois la partie terminée', async () => {
    const racine = await afficherAvecSession({ etape: { phase: 'fin' } });

    expect(lienReprendre(racine)).toBeUndefined();
    expect(racine.textContent).not.toContain('est en cours');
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

  it('nomme le jeu à la française : « Rejouer aux Complices »', async () => {
    const racine = await afficher({ dernierJeu: 'les-complices' });

    expect(lienRejouer(racine)?.textContent?.trim()).toBe('Rejouer aux Complices');
    expect(lienRejouer(racine)?.getAttribute('href')).toBe('/les-complices/rejouer');
  });

  it('ne propose rien tant qu’aucun jeu n’a été lancé sur l’appareil', async () => {
    expect(lienRejouer(await afficher({}))).toBeNull();
  });

  it.each(['la-guirlande', 'le-chrono', 'le-complice'])(
    'ne propose pas de rejouer à un jeu retiré : %s',
    async (jeu) => {
      expect(lienRejouer(await afficher({ dernierJeu: jeu }))).toBeNull();
    },
  );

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
      dernierJeu: 'les-complices',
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

  async function afficherLesJeux(prenoms: readonly string[] = []): Promise<HTMLElement> {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_JOUEURS, prenoms);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: StockageService, useValue: stockage }],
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

  it('range les jeux par envie et par matériel, chaque groupe nommé par son titre', async () => {
    const racine = await afficherLesJeux();

    expect(
      groupes(racine).map((groupe) => [nomDuGroupe(racine, groupe), titresDesJeux(groupe)]),
    ).toEqual([
      ['Qui ment\u00a0?', ['L’intrus', 'Les faussaires', 'Les complices', 'Ne quittez pas']],
      ['Avec un jeu de cartes', ['Les filous']],
      ['Vite joués', ['La bombe', 'Le grain de sable']],
      ['Avec un échiquier', ['La taupe', 'Échec et paire', 'Échecs au dé', 'La pendule d’échecs']],
    ]);
  });

  it('garde « Les jeux » comme titre de section, et chaque groupe en sous-titre avec sa phrase', async () => {
    const racine = await afficherLesJeux();
    const section = racine.querySelector('section[aria-labelledby="titre-jeux"]');

    expect(section?.querySelector('h2')?.textContent?.trim()).toBe('Les jeux');
    expect(section?.querySelectorAll('h3').length).toBe(4);
    expect(section?.querySelectorAll('[data-testid="resume-du-groupe"]').length).toBe(4);
  });

  it('dessine chaque jeu, sans rien ajouter à son nom pour un lecteur d’écran', async () => {
    const racine = await afficherLesJeux();
    const dessins = groupes(racine).flatMap((groupe) =>
      Array.from(groupe.querySelectorAll('a')).map((lien) => lien.querySelector('app-icone-jeu')),
    );

    expect(dessins.length).toBe(11);
    const traces = dessins.map((dessin) => dessin?.querySelector('svg')?.innerHTML ?? '');
    expect(new Set(traces).size).toBe(11);
    for (const dessin of dessins) {
      expect(dessin?.querySelector('svg')?.childElementCount).toBeGreaterThan(0);
      expect(dessin?.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('signale les jeux où la tablée n’a pas le bon nombre', async () => {
    const racine = await afficherLesJeux(['Alice', 'Bruno', 'Chloé']);
    const effectifs = Object.fromEntries(
      groupes(racine).flatMap((groupe) =>
        Array.from(groupe.querySelectorAll('a')).map((lien) => [
          lien.getAttribute('href'),
          lien.querySelector('[data-testid="effectif"]')?.textContent?.trim(),
        ]),
      ),
    );

    expect(effectifs['/les-filous']).toBe('De 3 à 5 joueurs');
    expect(effectifs['/les-complices']).toBe('De 4 à 10 joueurs\u00a0: il en manque 1');
    expect(effectifs['/la-pendule']).toBe('À deux, l’un contre l’autre');
  });

  it('mène chaque carte à son jeu', async () => {
    const racine = await afficherLesJeux();
    const liens = groupes(racine).flatMap((groupe) =>
      Array.from(groupe.querySelectorAll('a')).map((lien) => lien.getAttribute('href')),
    );

    expect(liens).toEqual([
      '/intrus',
      '/les-faussaires',
      '/les-complices',
      '/ne-quittez-pas',
      '/les-filous',
      '/la-bombe',
      '/le-grain-de-sable',
      '/la-taupe',
      '/echec-et-paire',
      '/echecs-au-de',
      '/la-pendule',
    ]);
  });
});
