import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALEA } from '../../../../core/alea.token';
import { CLE_HISTORIQUE, estHistorique } from '../../../../core/historique/historique';
import { HORLOGE } from '../../../../core/horloge.token';
import { CLE_JOUEURS, CLE_JOUEURS_EN_PAUSE } from '../../../../core/joueurs/joueurs';
import { CLE_SONS } from '../../../../core/preferences/sons';
import { CLE_VIBRATIONS, motifDeVibration } from '../../../../core/preferences/vibrations';
import { ScoresService } from '../../../../core/scores/scores.service';
import { SonService } from '../../../../core/son/son.service';
import { PERIODE_DU_TIC_TAC_EN_MS, sonDuMoment, type Son } from '../../../../core/son/sons';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VeilleService } from '../../../../core/veille/veille.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { DELAI_ENTRE_DEUX_TOUCHERS } from '../../domaine/passage';
import type { Alea, Configuration, Horloge } from '../../domaine/types';
import {
  CLE_SESSION_BOMBE,
  CLE_THEMES_FAMILLE_BOMBE,
  CLE_THEMES_JOUES_BOMBE,
} from '../../session/cles';
import { FAMILLES_BOMBE, THEMES_BOMBE } from '../../session/donnees';
import { ID_FAMILLE_THEMES } from '../../session/themes-famille';
import {
  actualiser,
  allumerLaMeche,
  demarrerSession,
  mancheSuivante,
  montrerLeTheme,
  passerLeTelephone,
} from '../../session/session';
import type { SessionBombe } from '../../session/types';
import { estSessionBombe } from '../../session/validation';
import { SessionBombeStore } from '../session-bombe.store';
import { PartieBombeComponent } from './partie-bombe.component';

function alea(graine: number): Alea {
  let etat = graine;
  return () => {
    etat = (etat * 16807) % 2147483647;
    return (etat - 1) / 2147483646;
  };
}

const DEBUT = 1_700_000_000_000;
/** Bien après le délai anti double toucher. */
const PLUS_TARD = 5_000;

const CONFIGURATION: Configuration = { prenoms: ['Alice', 'Bruno', 'Chloé', 'Emma'], manches: 3 };

const a =
  (instant: number): Horloge =>
  () =>
    instant;

function auPassage(configuration = CONFIGURATION): SessionBombe {
  return demarrerSession(configuration, THEMES_BOMBE, [], alea(1), a(DEBUT));
}

/** Thème lu, mèche allumée à `ALLUMAGE`, qui explose à l'heure donnée. */
function mecheAllumee(explosionDans = 30_000, session = auPassage()): SessionBombe {
  const lecture =
    session.etape.phase === 'theme'
      ? session
      : montrerLeTheme(session, a(session.dernierGeste + PLUS_TARD));
  const allumee = allumerLaMeche(lecture, alea(2), a(session.dernierGeste + 2 * PLUS_TARD));
  return {
    ...allumee,
    etape: { phase: 'meche', heureExplosion: allumee.dernierGeste + explosionDans },
  };
}

/** Le thème est à l'écran, la mèche attend. */
function aLaLecture(session = auPassage()): SessionBombe {
  return montrerLeTheme(session, a(session.dernierGeste + PLUS_TARD));
}

const ALLUMAGE = DEBUT + 2 * PLUS_TARD;

function heureExplosion(session: SessionBombe): number {
  if (session.etape.phase !== 'meche') {
    throw new Error('La mèche n’est pas allumée');
  }
  return session.etape.heureExplosion;
}

/** La bombe explose dans les mains du joueur en cours. */
function explosee(session = mecheAllumee()): SessionBombe {
  return actualiser(session, a(heureExplosion(session)));
}

function apresExplosion(session: SessionBombe): SessionBombe {
  return mancheSuivante(session, THEMES_BOMBE, alea(3), a(session.dernierGeste + PLUS_TARD));
}

/** Le perdant de la manche précédente allume la mèche et passe le téléphone à son voisin. */
function passeAuVoisin(session: SessionBombe): SessionBombe {
  const meche = mecheAllumee(30_000, session);
  return passerLeTelephone(meche, alea(5), a(meche.dernierGeste + PLUS_TARD));
}

/**
 * Dernière manche, bombe explosée : Alice, Bruno puis Chloé ont perdu une manche chacun, Emma
 * finit seule en tête, sans départage.
 */
function derniereExplosion(configuration = CONFIGURATION): SessionBombe {
  let session = apresExplosion(explosee(mecheAllumee(30_000, auPassage(configuration))));
  session = apresExplosion(explosee(passeAuVoisin(session)));
  return explosee(passeAuVoisin(session));
}

interface Montage {
  readonly fixture: ComponentFixture<PartieBombeComponent>;
  readonly racine: HTMLElement;
  readonly store: SessionBombeStore;
  /** Les motifs envoyés au téléphone, dans l'ordre. */
  readonly vibrations: readonly (readonly number[])[];
  /** Les sons joués, dans l'ordre. */
  readonly sons: readonly Son[];
  readonly stockage: Stockage;
  /** Les appels au verrou de veille, dans l'ordre. */
  readonly veille: readonly string[];
}

interface Appareil {
  readonly horloge?: Horloge;
  /** Le hasard de l'appareil : mèche, thèmes et demi-tours. */
  readonly hasard?: Alea;
  readonly vibrationsActives?: boolean;
  readonly sonsActifs?: boolean;
  readonly stockage?: Stockage;
}

/** `session` à `null` : on repart du stockage tel qu'il est, comme après un rechargement. */
async function monter(
  session: SessionBombe | null,
  {
    horloge = a(DEBUT),
    hasard = alea(7),
    vibrationsActives,
    sonsActifs,
    stockage = creerStockageEnMemoire(),
  }: Appareil = {},
): Promise<Montage> {
  if (session !== null) {
    stockage.ecrire(CLE_SESSION_BOMBE, session);
  }
  if (vibrationsActives !== undefined) {
    stockage.ecrire(CLE_VIBRATIONS, vibrationsActives);
  }
  if (sonsActifs !== undefined) {
    stockage.ecrire(CLE_SONS, sonsActifs);
  }
  const sons: Son[] = [];
  const doublureSon: Pick<SonService, 'disponible' | 'jouer'> = {
    disponible: true,
    jouer: (son) => {
      sons.push(son);
    },
  };
  const vibrations: (readonly number[])[] = [];
  const doublureVibration: Pick<VibrationService, 'disponible' | 'vibrer'> = {
    disponible: true,
    vibrer: (motif) => {
      vibrations.push(motif);
    },
  };
  const veille: string[] = [];
  const doublureVeille: Pick<VeilleService, 'activer' | 'desactiver'> = {
    activer: () => void veille.push('activer'),
    desactiver: () => void veille.push('desactiver'),
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: StockageService, useValue: stockage },
      { provide: ALEA, useValue: hasard },
      { provide: HORLOGE, useValue: horloge },
      { provide: VibrationService, useValue: doublureVibration },
      { provide: SonService, useValue: doublureSon },
      { provide: VeilleService, useValue: doublureVeille },
      SessionBombeStore,
    ],
  });
  const fixture = TestBed.createComponent(PartieBombeComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return {
    fixture,
    racine: fixture.nativeElement as HTMLElement,
    store: TestBed.inject(SessionBombeStore),
    vibrations,
    sons,
    stockage,
    veille,
  };
}

function element<T extends HTMLElement>(racine: HTMLElement, testId: string): T {
  const trouve = racine.querySelector<T>(`[data-testid="${testId}"]`);
  if (trouve === null) {
    throw new Error(`Élément ${testId} introuvable`);
  }
  return trouve;
}

const absent = (racine: HTMLElement, testId: string): boolean =>
  racine.querySelector(`[data-testid="${testId}"]`) === null;

const texte = (racine: HTMLElement, testId: string): string =>
  element(racine, testId)
    .textContent?.replace(/[ \t\r\n]+/g, ' ')
    .trim() ?? '';

function bouton(racine: HTMLElement, libelle: string): HTMLButtonElement {
  const trouve = Array.from(racine.querySelectorAll('button')).find(
    (candidat) => candidat.textContent?.trim() === libelle,
  );
  if (trouve === undefined) {
    throw new Error(`Bouton « ${libelle} » introuvable`);
  }
  return trouve;
}

async function toucher(montage: Montage, cible: HTMLElement): Promise<void> {
  cible.click();
  await montage.fixture.whenStable();
}

function sessionEnregistree(stockage: Stockage): SessionBombe {
  const session = stockage.lire<SessionBombe | null>(
    CLE_SESSION_BOMBE,
    null,
    (valeur): valeur is SessionBombe | null => valeur === null || estSessionBombe(valeur),
  );
  if (session === null) {
    throw new Error('Aucune session enregistrée');
  }
  return session;
}

describe('PartieBombeComponent', () => {
  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  describe('passage du téléphone', () => {
    it('invite à passer le téléphone au joueur qui commence, sans montrer le thème', async () => {
      const session = auPassage();
      const { racine } = await monter(session);

      expect(texte(racine, 'titre-passage')).toBe('Passe le téléphone à Alice');
      expect(texte(racine, 'manche')).toBe('Manche 1 sur 3');
      expect(absent(racine, 'theme')).toBe(true);
      expect(racine.textContent).not.toContain(session.theme);
    });

    it('donne le thème à lire à toute la table avant d’allumer la mèche', async () => {
      let maintenant = DEBUT + 60_000;
      const montage = await monter(auPassage(), { horloge: () => maintenant });

      await toucher(montage, bouton(montage.racine, 'Voir le thème'));

      const session = sessionEnregistree(montage.stockage);
      expect(session.etape).toEqual({ phase: 'theme' });
      expect(texte(montage.racine, 'theme')).toBe(session.theme);
      expect(texte(montage.racine, 'titre-theme')).toBe('Lis le thème à toute la table');
      expect(absent(montage.racine, 'bouton-passe')).toBe(true);

      // On lit aussi lentement qu'on veut : rien ne brûle.
      maintenant += 600_000;
      await montage.fixture.whenStable();
      expect(sessionEnregistree(montage.stockage).etape.phase).toBe('theme');
    });

    it('n’allume la mèche qu’au toucher de « Allumer la mèche », et garde l’heure de l’explosion', async () => {
      const lecture = aLaLecture();
      const maintenant = lecture.dernierGeste + 60_000;
      const montage = await monter(lecture, { horloge: () => maintenant });
      expect(montage.store.session()?.etape.phase).toBe('theme');

      await toucher(montage, bouton(montage.racine, 'Allumer la mèche'));

      const session = sessionEnregistree(montage.stockage);
      const duree = heureExplosion(session) - maintenant;
      expect(duree).toBeGreaterThanOrEqual(20_000);
      expect(duree).toBeLessThanOrEqual(60_000);
      expect(texte(montage.racine, 'theme')).toBe(session.theme);
      expect(texte(montage.racine, 'joueur-en-cours')).toBe('À toi, Alice');
    });

    it('ignore un toucher sur « Allumer la mèche » trop rapproché de « Voir le thème »', async () => {
      let maintenant = DEBUT + 200;
      const montage = await monter(auPassage(), { horloge: () => maintenant });

      await toucher(montage, bouton(montage.racine, 'Voir le thème'));
      expect(absent(montage.racine, 'theme')).toBe(true);

      maintenant = DEBUT + 500;
      await toucher(montage, bouton(montage.racine, 'Voir le thème'));
      expect(absent(montage.racine, 'theme')).toBe(false);

      await toucher(montage, bouton(montage.racine, 'Allumer la mèche'));
      expect(montage.store.session()?.etape.phase).toBe('theme');
      maintenant += 500;
      await toucher(montage, bouton(montage.racine, 'Allumer la mèche'));
      expect(montage.store.session()?.etape.phase).toBe('meche');
    });
  });

  describe('dernière manche explosive', () => {
    const EXPLOSIVE: Configuration = { ...CONFIGURATION, derniereMancheExplosive: true };

    /** Les deux premières manches jouées : Alice perd la première, Bruno la deuxième. */
    function avantLaDerniere(configuration: Configuration): SessionBombe {
      const session = apresExplosion(explosee(mecheAllumee(30_000, auPassage(configuration))));
      return apresExplosion(explosee(passeAuVoisin(session)));
    }

    it('annonce au passage de la dernière manche qu’elle rapporte 2 points', async () => {
      const { racine } = await monter(avantLaDerniere(EXPLOSIVE));

      expect(texte(racine, 'manche')).toBe('Manche 3 sur 3');
      expect(texte(racine, 'annonce-explosive')).toBe(
        'Dernière manche\u00a0: 2 points pour chaque épargné',
      );
    });

    it('n’annonce rien aux manches précédentes, ni sans l’option', async () => {
      const { racine } = await monter(auPassage(EXPLOSIVE));
      expect(absent(racine, 'annonce-explosive')).toBe(true);
      TestBed.resetTestingModule();

      const sansOption = await monter(avantLaDerniere(CONFIGURATION));
      expect(texte(sansOption.racine, 'manche')).toBe('Manche 3 sur 3');
      expect(absent(sansOption.racine, 'annonce-explosive')).toBe(true);
    });

    it('donne 2 points à chaque épargné de la dernière manche, et 0 au perdant', async () => {
      // Chloé perd la dernière manche : Emma finit seule en tête.
      const explosion = explosee(passeAuVoisin(avantLaDerniere(EXPLOSIVE)));
      const montage = await monter(explosion, {
        horloge: a(explosion.dernierGeste + PLUS_TARD),
      });

      expect(texte(montage.racine, 'points-manche')).toBe('2 points pour Alice, Bruno et Emma.');
      await toucher(montage, bouton(montage.racine, 'Voir les résultats'));
      expect(TestBed.inject(ScoresService).scores()).toEqual([
        { prenom: 'Alice', points: 3 },
        { prenom: 'Bruno', points: 3 },
        { prenom: 'Chloé', points: 2 },
        { prenom: 'Emma', points: 4 },
      ]);
    });

    it('garde l’option pour « Rejouer »', async () => {
      const explosion = explosee(passeAuVoisin(avantLaDerniere(EXPLOSIVE)));
      let maintenant = explosion.dernierGeste + PLUS_TARD;
      const montage = await monter(explosion, { horloge: () => maintenant });
      await toucher(montage, bouton(montage.racine, 'Voir les résultats'));

      maintenant += PLUS_TARD;
      await toucher(montage, bouton(montage.racine, 'Rejouer'));

      expect(sessionEnregistree(montage.stockage).configuration).toEqual(EXPLOSIVE);
    });
  });

  describe('mèche allumée', () => {
    it('donne au joueur la couleur qu’il a à l’écran des joueurs, même quand un autre est en pause', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_JOUEURS, ['Alice', 'Bruno', 'Chloé', 'Emma']);
      stockage.ecrire(CLE_JOUEURS_EN_PAUSE, ['Bruno']);
      const session = mecheAllumee(
        30_000,
        auPassage({ prenoms: ['Chloé', 'Emma', 'Alice'], manches: 3 }),
      );

      const { racine } = await monter(session, { stockage, horloge: a(ALLUMAGE + 1_000) });

      expect(texte(racine, 'joueur-en-cours')).toBe('À toi, Chloé');
      expect(racine.querySelector('app-carte')?.getAttribute('data-teinte')).toBe('sapin');
    });

    it('affiche le thème, le joueur en cours et celui qui suit', async () => {
      const session = mecheAllumee();
      const { racine } = await monter(session, { horloge: a(ALLUMAGE + 1_000) });

      expect(texte(racine, 'theme')).toBe(session.theme);
      expect(texte(racine, 'joueur-en-cours')).toBe('À toi, Alice');
      expect(texte(racine, 'joueur-suivant')).toBe('Puis passe le téléphone à Bruno.');
      expect(texte(racine, 'manche')).toBe('Manche 1 sur 3');
    });

    it('passe au joueur suivant de la tablée à chaque « Passé ! », puis revient au premier', async () => {
      let maintenant = ALLUMAGE + 1_000;
      const montage = await monter(mecheAllumee(), { horloge: () => maintenant });
      const { racine } = montage;

      const tenants = [texte(racine, 'joueur-en-cours')];
      for (let passage = 0; passage < 4; passage++) {
        maintenant += 1_000;
        await toucher(montage, element(racine, 'bouton-passe'));
        tenants.push(texte(racine, 'joueur-en-cours'));
      }

      expect(tenants).toEqual([
        'À toi, Alice',
        'À toi, Bruno',
        'À toi, Chloé',
        'À toi, Emma',
        'À toi, Alice',
      ]);
      expect(texte(racine, 'joueur-suivant')).toBe('Puis passe le téléphone à Bruno.');
      expect(sessionEnregistree(montage.stockage).joueur).toBe(0);
      expect(element(racine, 'bouton-passe').textContent?.trim()).toBe('Passé\u00a0!');
    });

    it('ne saute pas un joueur sur un double toucher dans la même demi-seconde', async () => {
      let maintenant = ALLUMAGE + 2_000;
      const montage = await monter(mecheAllumee(), { horloge: () => maintenant });
      const { racine } = montage;

      await toucher(montage, element(racine, 'bouton-passe'));
      await toucher(montage, element(racine, 'bouton-passe'));
      expect(texte(racine, 'joueur-en-cours')).toBe('À toi, Bruno');

      maintenant += 499;
      await toucher(montage, element(racine, 'bouton-passe'));
      expect(texte(racine, 'joueur-en-cours')).toBe('À toi, Bruno');

      maintenant += 1;
      await toucher(montage, element(racine, 'bouton-passe'));
      expect(texte(racine, 'joueur-en-cours')).toBe('À toi, Chloé');
    });

    it('ne passe pas le téléphone sur un toucher trop rapproché de « Allumer la mèche »', async () => {
      let maintenant = ALLUMAGE + 300;
      const montage = await monter(mecheAllumee(), { horloge: () => maintenant });

      await toucher(montage, element(montage.racine, 'bouton-passe'));
      expect(texte(montage.racine, 'joueur-en-cours')).toBe('À toi, Alice');

      maintenant = ALLUMAGE + 500;
      await toucher(montage, element(montage.racine, 'bouton-passe'));
      expect(texte(montage.racine, 'joueur-en-cours')).toBe('À toi, Bruno');
    });
  });

  describe('demi-tour', () => {
    const DEMI_TOUR: Configuration = { ...CONFIGURATION, demiTour: true };

    it('annonce « Demi-tour » et dit à qui rendre le téléphone', async () => {
      let maintenant = ALLUMAGE + 1_000;
      const montage = await monter(mecheAllumee(30_000, auPassage(DEMI_TOUR)), {
        horloge: () => maintenant,
        hasard: () => 0,
      });
      const { racine } = montage;
      expect(absent(racine, 'annonce-demi-tour')).toBe(true);

      maintenant += 1_000;
      await toucher(montage, element(racine, 'bouton-passe'));

      expect(texte(racine, 'joueur-en-cours')).toBe('À toi, Bruno');
      expect(texte(racine, 'annonce-demi-tour')).toBe('Demi-tour');
      expect(texte(racine, 'joueur-suivant')).toBe('Puis passe le téléphone à Alice.');
      expect(sessionEnregistree(montage.stockage).sens).toBe('inverse');
    });

    it('n’annonce rien quand le tirage ne fait pas demi-tour', async () => {
      let maintenant = ALLUMAGE + 1_000;
      const montage = await monter(mecheAllumee(30_000, auPassage(DEMI_TOUR)), {
        horloge: () => maintenant,
        hasard: () => 0.9,
      });

      maintenant += 1_000;
      await toucher(montage, element(montage.racine, 'bouton-passe'));

      expect(absent(montage.racine, 'annonce-demi-tour')).toBe(true);
      expect(texte(montage.racine, 'joueur-suivant')).toBe('Puis passe le téléphone à Chloé.');
    });

    it('ne fait jamais demi-tour sans l’option', async () => {
      let maintenant = ALLUMAGE + 1_000;
      const montage = await monter(mecheAllumee(), {
        horloge: () => maintenant,
        hasard: () => 0,
      });

      maintenant += 1_000;
      await toucher(montage, element(montage.racine, 'bouton-passe'));

      expect(absent(montage.racine, 'annonce-demi-tour')).toBe(true);
      expect(texte(montage.racine, 'joueur-suivant')).toBe('Puis passe le téléphone à Chloé.');
    });

    it('garde l’option pour « Rejouer »', async () => {
      const explosion = derniereExplosion(DEMI_TOUR);
      let maintenant = explosion.dernierGeste + PLUS_TARD;
      const montage = await monter(explosion, { horloge: () => maintenant });
      await toucher(montage, bouton(montage.racine, 'Voir les résultats'));

      maintenant += PLUS_TARD;
      await toucher(montage, bouton(montage.racine, 'Rejouer'));

      expect(sessionEnregistree(montage.stockage).configuration).toEqual(DEMI_TOUR);
    });
  });

  describe('temps restant caché', () => {
    const ecranDeLaMeche = (racine: HTMLElement): string =>
      element(racine, 'ecran-meche').outerHTML;

    it('affiche le même écran à 1 seconde et à 50 secondes de l’explosion', async () => {
      const proche = await monter(mecheAllumee(31_000), { horloge: a(ALLUMAGE + 30_000) });
      const presqueExplosee = ecranDeLaMeche(proche.racine);
      TestBed.resetTestingModule();

      const loin = await monter(mecheAllumee(55_000), { horloge: a(ALLUMAGE + 5_000) });

      expect(ecranDeLaMeche(loin.racine)).toBe(presqueExplosee);
    });

    it('ne change rien à l’écran pendant que la mèche brûle', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      let maintenant = ALLUMAGE + 1_000;
      const montage = await monter(mecheAllumee(55_000), { horloge: () => maintenant });
      const auDebut = ecranDeLaMeche(montage.racine);

      for (let seconde = 0; seconde < 53; seconde++) {
        maintenant += 1_000;
        vi.advanceTimersByTime(1_000);
        await montage.fixture.whenStable();
        expect(ecranDeLaMeche(montage.racine)).toBe(auDebut);
      }
    });

    it('n’affiche ni compte à rebours, ni jauge, ni style calculé à partir du temps', async () => {
      const { racine } = await monter(mecheAllumee(), { horloge: a(ALLUMAGE + 1_000) });
      const ecran = element(racine, 'ecran-meche');

      expect(
        ecran.querySelector('[role="timer"], [role="progressbar"], progress, meter'),
      ).toBeNull();
      expect(ecran.querySelectorAll('[style]')).toHaveLength(0);
      // Les seuls chiffres de l'écran sont ceux de « Manche 1 sur 3 ».
      const sansLaManche = (ecran.textContent ?? '').replace('Manche 1 sur 3', '');
      expect(sansLaManche).not.toMatch(/\d/);
    });
  });

  describe('explosion', () => {
    it('explose à l’heure gardée, dans les mains du joueur en cours, pendant que l’écran est affiché', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      let maintenant = ALLUMAGE + 1_000;
      const montage = await monter(mecheAllumee(30_000), { horloge: () => maintenant });
      const { racine } = montage;
      maintenant += 1_000;
      await toucher(montage, element(racine, 'bouton-passe'));

      maintenant = ALLUMAGE + 29_999;
      vi.advanceTimersByTime(1_000);
      await montage.fixture.whenStable();
      expect(absent(racine, 'titre-explosion')).toBe(true);

      maintenant = ALLUMAGE + 30_000;
      vi.advanceTimersByTime(1_000);
      await montage.fixture.whenStable();

      expect(texte(racine, 'titre-explosion')).toBe('La bombe a explosé');
      expect(texte(racine, 'texte-explosion')).toBe('Elle était dans les mains de Bruno.');
      expect(absent(racine, 'theme')).toBe(true);
      expect(sessionEnregistree(montage.stockage).etape).toEqual({ phase: 'explosion' });
      expect(sessionEnregistree(montage.stockage).explosions).toEqual([1]);
    });

    it('donne 1 point à tous les joueurs sauf à celui qui tenait le téléphone', async () => {
      const { racine } = await monter(explosee(), { horloge: a(ALLUMAGE + 40_000) });

      expect(texte(racine, 'texte-explosion')).toBe('Elle était dans les mains d’Alice.');
      expect(texte(racine, 'points-manche')).toBe('1 point pour Bruno, Chloé et Emma.');
      expect(texte(racine, 'suite-explosion')).toBe('Alice commence la manche suivante.');
    });

    it('fait vibrer le téléphone une fois, d’une vibration marquée', async () => {
      const { vibrations } = await monter(mecheAllumee(30_000), {
        horloge: a(ALLUMAGE + 40_000),
      });

      expect(vibrations).toEqual([motifDeVibration('explosion', true)]);
    });

    it('ne fait pas vibrer le téléphone quand le réglage « Vibrations » est coupé', async () => {
      const { vibrations } = await monter(mecheAllumee(30_000), {
        horloge: a(ALLUMAGE + 40_000),
        vibrationsActives: false,
      });

      expect(vibrations).toEqual([]);
    });

    it('fait exploser la bombe dans les mains du joueur en cours quand « Passé ! » arrive trop tard', async () => {
      let maintenant = ALLUMAGE + 1_000;
      const montage = await monter(mecheAllumee(30_000), { horloge: () => maintenant });

      maintenant = ALLUMAGE + 30_000;
      await toucher(montage, element(montage.racine, 'bouton-passe'));

      expect(texte(montage.racine, 'texte-explosion')).toBe('Elle était dans les mains d’Alice.');
    });

    it('passe à la manche suivante, que le perdant commence', async () => {
      const explosion = explosee(mecheAllumee(30_000));
      const montage = await monter(explosion, { horloge: a(explosion.dernierGeste + PLUS_TARD) });

      await toucher(montage, bouton(montage.racine, 'Manche suivante'));

      expect(texte(montage.racine, 'titre-passage')).toBe('Passe le téléphone à Alice');
      expect(texte(montage.racine, 'manche')).toBe('Manche 2 sur 3');
      expect(sessionEnregistree(montage.stockage).theme).not.toBe(explosion.theme);
    });

    it('ignore un toucher sur « Manche suivante » dans la demi-seconde qui suit l’explosion', async () => {
      const explosion = explosee(mecheAllumee(30_000));
      let maintenant = explosion.dernierGeste + 499;
      const montage = await monter(explosion, { horloge: () => maintenant });

      await toucher(montage, bouton(montage.racine, 'Manche suivante'));
      expect(absent(montage.racine, 'titre-explosion')).toBe(false);

      maintenant += 1;
      await toucher(montage, bouton(montage.racine, 'Manche suivante'));
      expect(absent(montage.racine, 'titre-explosion')).toBe(true);
    });
  });

  describe('sons', () => {
    const TIC = sonDuMoment('tic', true);
    const TAC = sonDuMoment('tac', true);
    const BOUM = sonDuMoment('explosion', true);

    /** Laisse passer le temps, seconde par seconde pour l'horloge comme pour les minuteries. */
    async function attendre(montage: Montage, millisecondes: number): Promise<void> {
      vi.advanceTimersByTime(millisecondes);
      await montage.fixture.whenStable();
    }

    it('ne fait aucun bruit tant que la mèche n’est pas allumée, même le thème à l’écran', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      const montage = await monter(aLaLecture());

      await attendre(montage, 5 * PERIODE_DU_TIC_TAC_EN_MS);

      expect(montage.sons).toEqual([]);
    });

    it('bat un tic-tac régulier dès que la mèche est allumée', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      const montage = await monter(aLaLecture(), { horloge: a(DEBUT + 2 * PLUS_TARD) });

      await toucher(montage, bouton(montage.racine, 'Allumer la mèche'));
      expect(montage.sons).toEqual([TIC]);

      await attendre(montage, PERIODE_DU_TIC_TAC_EN_MS - 1);
      expect(montage.sons).toEqual([TIC]);
      await attendre(montage, 1);
      expect(montage.sons).toEqual([TIC, TAC]);
      await attendre(montage, 3 * PERIODE_DU_TIC_TAC_EN_MS);
      expect(montage.sons).toEqual([TIC, TAC, TIC, TAC, TIC]);
    });

    it('bat au même rythme à 5 secondes et à 50 secondes de l’explosion', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      const proche = await monter(mecheAllumee(31_000), { horloge: a(ALLUMAGE + 26_000) });
      await attendre(proche, 4 * PERIODE_DU_TIC_TAC_EN_MS);
      const presDeLExplosion = [...proche.sons];
      TestBed.resetTestingModule();

      const loin = await monter(mecheAllumee(55_000), { horloge: a(ALLUMAGE + 5_000) });
      await attendre(loin, 4 * PERIODE_DU_TIC_TAC_EN_MS);

      expect(presDeLExplosion).toEqual([TIC, TAC, TIC, TAC, TIC]);
      expect(loin.sons).toEqual(presDeLExplosion);
    });

    it('ne change pas de rythme quand le téléphone passe de main en main', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      let maintenant = ALLUMAGE + 1_000;
      const montage = await monter(mecheAllumee(55_000), { horloge: () => maintenant });

      await attendre(montage, PERIODE_DU_TIC_TAC_EN_MS / 2);
      maintenant += 1_000;
      await toucher(montage, element(montage.racine, 'bouton-passe'));
      expect(texte(montage.racine, 'joueur-en-cours')).toBe('À toi, Bruno');
      expect(montage.sons).toEqual([TIC]);

      await attendre(montage, PERIODE_DU_TIC_TAC_EN_MS / 2);
      expect(montage.sons).toEqual([TIC, TAC]);
    });

    it('se tait à l’explosion, avec un seul son d’explosion', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      let maintenant = ALLUMAGE + 1_000;
      const montage = await monter(mecheAllumee(30_000), { horloge: () => maintenant });
      expect(montage.sons).toEqual([TIC]);

      maintenant = ALLUMAGE + 30_000;
      await attendre(montage, 200);
      expect(texte(montage.racine, 'titre-explosion')).toBe('La bombe a explosé');
      expect(montage.sons).toEqual([TIC, BOUM]);

      await attendre(montage, 5 * PERIODE_DU_TIC_TAC_EN_MS);
      expect(montage.sons).toEqual([TIC, BOUM]);
    });

    it('ne joue aucun son quand le réglage « Sons » est coupé', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      let maintenant = ALLUMAGE + 1_000;
      const montage = await monter(mecheAllumee(30_000), {
        horloge: () => maintenant,
        sonsActifs: false,
      });

      await attendre(montage, 3 * PERIODE_DU_TIC_TAC_EN_MS);
      maintenant = ALLUMAGE + 30_000;
      await attendre(montage, 200);

      expect(texte(montage.racine, 'titre-explosion')).toBe('La bombe a explosé');
      expect(montage.sons).toEqual([]);
    });

    it('fait vibrer le téléphone à l’explosion même quand les sons sont coupés', async () => {
      const { sons, vibrations } = await monter(mecheAllumee(30_000), {
        horloge: a(ALLUMAGE + 40_000),
        sonsActifs: false,
      });

      expect(sons).toEqual([]);
      expect(vibrations).toEqual([motifDeVibration('explosion', true)]);
    });

    it('ne rejoue ni son d’explosion ni vibration en réaffichant une explosion déjà annoncée', async () => {
      const { racine, sons, vibrations } = await monter(explosee(), {
        horloge: a(ALLUMAGE + 40_000),
      });

      expect(texte(racine, 'titre-explosion')).toBe('La bombe a explosé');
      expect(sons).toEqual([]);
      expect(vibrations).toEqual([]);
    });

    it('sonne et vibre une seule fois quand la bombe explose pendant la mèche', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      let maintenant = ALLUMAGE + 1_000;
      const montage = await monter(mecheAllumee(30_000), { horloge: () => maintenant });

      maintenant = ALLUMAGE + 30_000;
      await attendre(montage, 1_000);

      expect(montage.sons).toEqual([TIC, BOUM]);
      expect(montage.vibrations).toEqual([motifDeVibration('explosion', true)]);
    });

    it('sonne et vibre une seule fois quand le rechargement trouve la mèche périmée', async () => {
      const montage = await monter(mecheAllumee(30_000), { horloge: a(ALLUMAGE + 40_000) });
      await montage.fixture.whenStable();

      expect(texte(montage.racine, 'titre-explosion')).toBe('La bombe a explosé');
      expect(montage.sons).toEqual([BOUM]);
      expect(montage.vibrations).toEqual([motifDeVibration('explosion', true)]);
    });

    it('reste silencieux quand on revient sur l’explosion par « Reprendre la partie »', async () => {
      const montage = await monter(mecheAllumee(30_000), { horloge: a(ALLUMAGE + 40_000) });
      montage.fixture.destroy();

      const retour = TestBed.createComponent(PartieBombeComponent);
      retour.autoDetectChanges();
      await retour.whenStable();

      expect(texte(retour.nativeElement as HTMLElement, 'titre-explosion')).toBe(
        'La bombe a explosé',
      );
      expect(montage.sons).toEqual([BOUM]);
      expect(montage.vibrations).toEqual([motifDeVibration('explosion', true)]);
    });

    it('arrête le tic-tac quand on quitte la partie', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      const montage = await monter(mecheAllumee(55_000), { horloge: a(ALLUMAGE + 1_000) });

      montage.fixture.destroy();
      vi.advanceTimersByTime(5 * PERIODE_DU_TIC_TAC_EN_MS);

      expect(montage.sons).toEqual([TIC]);
    });
  });

  describe('rechargement de la page', () => {
    it('reprend la manche où elle en était si l’heure de l’explosion n’est pas passée', async () => {
      const stockage = creerStockageEnMemoire();
      let maintenant = ALLUMAGE + 1_000;
      const avant = await monter(mecheAllumee(30_000), { horloge: () => maintenant, stockage });
      maintenant += 1_000;
      await toucher(avant, element(avant.racine, 'bouton-passe'));
      const theme = texte(avant.racine, 'theme');
      TestBed.resetTestingModule();

      const apres = await monter(null, { horloge: a(ALLUMAGE + 29_000), stockage });

      expect(texte(apres.racine, 'theme')).toBe(theme);
      expect(texte(apres.racine, 'joueur-en-cours')).toBe('À toi, Bruno');
      expect(apres.vibrations).toEqual([]);
    });

    it('trouve la bombe explosée si l’heure est passée sans que l’écran ait pu mettre la mèche en pause', async () => {
      // Page fermée d'un coup, sans « page cachée » : la session est restée sans pause.
      const stockage = creerStockageEnMemoire();
      const meche = mecheAllumee(30_000);
      stockage.ecrire(
        CLE_SESSION_BOMBE,
        passerLeTelephone(meche, alea(5), a(meche.dernierGeste + PLUS_TARD)),
      );

      const apres = await monter(null, { horloge: a(ALLUMAGE + 3_600_000), stockage });

      expect(texte(apres.racine, 'titre-explosion')).toBe('La bombe a explosé');
      expect(texte(apres.racine, 'texte-explosion')).toBe('Elle était dans les mains de Bruno.');
      expect(sessionEnregistree(stockage).etape).toEqual({ phase: 'explosion' });
    });
  });

  describe('écran quitté pendant la mèche', () => {
    const BOUM = sonDuMoment('explosion', true);

    function changerDeVisibilite(visibilite: DocumentVisibilityState): void {
      Object.defineProperty(document, 'visibilityState', { value: visibilite, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }

    afterEach(() => {
      Reflect.deleteProperty(document, 'visibilityState');
    });

    async function attendre(montage: Montage, millisecondes: number): Promise<void> {
      vi.advanceTimersByTime(millisecondes);
      await montage.fixture.whenStable();
    }

    function tempsRestant(stockage: Stockage): number | undefined {
      const { etape } = sessionEnregistree(stockage);
      return etape.phase === 'meche' ? etape.tempsRestant : undefined;
    }

    it('met la mèche en pause quand la page est cachée, et la reprend avec le temps qui restait', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      let maintenant = ALLUMAGE + 10_000;
      const montage = await monter(mecheAllumee(30_000), { horloge: () => maintenant });

      changerDeVisibilite('hidden');
      await montage.fixture.whenStable();
      expect(tempsRestant(montage.stockage)).toBe(20_000);
      const sonsAvantLaPause = montage.sons.length;

      // Une heure loin de l'écran : ni explosion, ni tic-tac.
      maintenant += 3_600_000;
      await attendre(montage, 10_000);
      expect(montage.sons).toHaveLength(sonsAvantLaPause);
      expect(absent(montage.racine, 'titre-explosion')).toBe(true);

      changerDeVisibilite('visible');
      await montage.fixture.whenStable();
      expect(tempsRestant(montage.stockage)).toBeUndefined();
      expect(texte(montage.racine, 'joueur-en-cours')).toBe('À toi, Alice');

      maintenant += 19_999;
      await attendre(montage, 200);
      expect(absent(montage.racine, 'titre-explosion')).toBe(true);
      maintenant += 1;
      await attendre(montage, 200);
      expect(texte(montage.racine, 'texte-explosion')).toBe('Elle était dans les mains d’Alice.');
      expect(montage.sons.at(-1)).toEqual(BOUM);
    });

    it('met la mèche en pause quand la page est quittée', async () => {
      const montage = await monter(mecheAllumee(30_000), { horloge: a(ALLUMAGE + 4_000) });

      window.dispatchEvent(new Event('pagehide'));
      await montage.fixture.whenStable();

      expect(tempsRestant(montage.stockage)).toBe(26_000);
    });

    it('met la mèche en pause quand l’écran de la partie est quitté, et la reprend au retour', async () => {
      const stockage = creerStockageEnMemoire();
      const avant = await monter(mecheAllumee(30_000), {
        horloge: a(ALLUMAGE + 5_000),
        stockage,
      });
      avant.fixture.destroy();
      expect(tempsRestant(stockage)).toBe(25_000);
      TestBed.resetTestingModule();

      const retour = ALLUMAGE + 3_600_000;
      const apres = await monter(null, { horloge: a(retour), stockage });

      expect(texte(apres.racine, 'joueur-en-cours')).toBe('À toi, Alice');
      expect(sessionEnregistree(stockage).etape).toEqual({
        phase: 'meche',
        heureExplosion: retour + 25_000,
      });
      expect(apres.vibrations).toEqual([]);
    });

    it('ne reprend pas la mèche si l’écran s’ouvre sur une page encore cachée', async () => {
      const stockage = creerStockageEnMemoire();
      const meche = mecheAllumee(30_000);
      stockage.ecrire(CLE_SESSION_BOMBE, {
        ...meche,
        etape: { ...meche.etape, tempsRestant: 12_000 },
      });
      Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });

      await monter(null, { horloge: a(ALLUMAGE + 3_600_000), stockage });

      expect(tempsRestant(stockage)).toBe(12_000);
    });

    describe('confirmation « Abandonner la partie »', () => {
      function dialogue(racine: HTMLElement): HTMLDialogElement {
        const trouve = racine.querySelector('dialog');
        if (trouve === null) {
          throw new Error('Confirmation introuvable');
        }
        return trouve;
      }

      it('met la mèche en pause derrière la confirmation, et « Continuer la partie » la reprend avec le temps qui restait', async () => {
        vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
        let maintenant = ALLUMAGE + 10_000;
        const montage = await monter(mecheAllumee(30_000), { horloge: () => maintenant });

        await toucher(montage, bouton(montage.racine, 'Abandonner la partie'));
        expect(tempsRestant(montage.stockage)).toBe(20_000);
        const sonsAvantLaPause = montage.sons.length;

        // On hésite longtemps : l'heure de l'explosion passe derrière la confirmation.
        maintenant += 60_000;
        await attendre(montage, 10_000);
        expect(sessionEnregistree(montage.stockage).etape.phase).toBe('meche');
        expect(montage.sons).toHaveLength(sonsAvantLaPause);

        await toucher(montage, bouton(montage.racine, 'Continuer la partie'));
        expect(sessionEnregistree(montage.stockage).etape).toEqual({
          phase: 'meche',
          heureExplosion: maintenant + 20_000,
        });
        expect(montage.sons).not.toContainEqual(BOUM);
        expect(texte(montage.racine, 'joueur-en-cours')).toBe('À toi, Alice');

        maintenant += 19_999;
        await attendre(montage, 200);
        expect(absent(montage.racine, 'titre-explosion')).toBe(true);
        maintenant += 1;
        await attendre(montage, 200);
        expect(texte(montage.racine, 'texte-explosion')).toBe('Elle était dans les mains d’Alice.');
        expect(montage.sons.at(-1)).toEqual(BOUM);
      });

      it('reprend la mèche quand la confirmation se ferme par Échap', async () => {
        let maintenant = ALLUMAGE + 4_000;
        const montage = await monter(mecheAllumee(30_000), { horloge: () => maintenant });

        await toucher(montage, bouton(montage.racine, 'Abandonner la partie'));
        expect(tempsRestant(montage.stockage)).toBe(26_000);

        maintenant += 60_000;
        dialogue(montage.racine).dispatchEvent(new Event('close'));
        await montage.fixture.whenStable();

        expect(sessionEnregistree(montage.stockage).etape).toEqual({
          phase: 'meche',
          heureExplosion: maintenant + 26_000,
        });
      });

      it('garde la mèche en pause si l’on revient sur la page pendant la confirmation', async () => {
        const montage = await monter(mecheAllumee(30_000), { horloge: a(ALLUMAGE + 4_000) });

        await toucher(montage, bouton(montage.racine, 'Abandonner la partie'));
        changerDeVisibilite('hidden');
        changerDeVisibilite('visible');
        await montage.fixture.whenStable();

        expect(tempsRestant(montage.stockage)).toBe(26_000);
      });

      it('fait exploser la bombe si son heure était déjà passée à l’ouverture de la confirmation', async () => {
        vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
        let maintenant = ALLUMAGE + 2_000;
        const montage = await monter(mecheAllumee(30_000), { horloge: () => maintenant });

        // Le battement n'a pas encore vu l'heure passer quand on touche le bouton.
        maintenant = ALLUMAGE + 30_000;
        await toucher(montage, bouton(montage.racine, 'Abandonner la partie'));

        expect(sessionEnregistree(montage.stockage).etape).toEqual({ phase: 'explosion' });
        expect(montage.sons.at(-1)).toEqual(BOUM);
      });
    });
  });

  describe('départage des ex æquo', () => {
    /** Alice perd les deux premières manches, Bruno la dernière : Chloé et Emma sont ex æquo. */
    function exAequo(): SessionBombe {
      let session = apresExplosion(explosee(mecheAllumee(30_000, auPassage())));
      session = apresExplosion(explosee(mecheAllumee(30_000, session)));
      const meche = mecheAllumee(30_000, session);
      return explosee(passerLeTelephone(meche, alea(5), a(meche.dernierGeste + PLUS_TARD)));
    }

    it('annonce le départage à l’explosion de la dernière manche, puis le joue entre les ex æquo', async () => {
      const explosion = exAequo();
      const montage = await monter(explosion, {
        horloge: a(explosion.dernierGeste + PLUS_TARD),
      });

      expect(texte(montage.racine, 'suite-explosion')).toBe(
        'Chloé et Emma sont ex æquo en tête\u00a0: le départage les attend.',
      );
      await toucher(montage, bouton(montage.racine, 'Manche suivante'));

      expect(texte(montage.racine, 'manche')).toBe('Manche de départage');
      expect(texte(montage.racine, 'annonce-departage')).toBe(
        'Départage entre Chloé et Emma\u00a0: le dernier qui reste gagne la partie.',
      );
      expect(texte(montage.racine, 'titre-passage')).toBe('Passe le téléphone à Chloé');
      expect(TestBed.inject(ScoresService).scores()).toEqual([]);
    });

    it('ne passe le téléphone qu’entre les ex æquo pendant la mèche du départage', async () => {
      const departage = aLaLecture(apresExplosion(exAequo()));
      let maintenant = departage.dernierGeste + PLUS_TARD;
      const montage = await monter(departage, { horloge: () => maintenant });
      await toucher(montage, bouton(montage.racine, 'Allumer la mèche'));

      expect(texte(montage.racine, 'manche')).toBe('Manche de départage');
      expect(texte(montage.racine, 'joueur-suivant')).toBe('Puis passe le téléphone à Emma.');
      maintenant += PLUS_TARD;
      await toucher(montage, element(montage.racine, 'bouton-passe'));
      expect(texte(montage.racine, 'joueur-en-cours')).toBe('À toi, Emma');
      expect(texte(montage.racine, 'joueur-suivant')).toBe('Puis passe le téléphone à Chloé.');
    });

    it('sort du départage celui qui a la bombe, et donne la partie au dernier, sans changer les points', async () => {
      const departage = apresExplosion(exAequo());
      const explosion = explosee(mecheAllumee(30_000, departage));
      let maintenant = explosion.dernierGeste + PLUS_TARD;
      const montage = await monter(explosion, { horloge: () => maintenant });

      expect(texte(montage.racine, 'texte-explosion')).toBe('Elle était dans les mains de Chloé.');
      expect(texte(montage.racine, 'manche')).toBe('Manche de départage');
      expect(texte(montage.racine, 'points-manche')).toBe('Chloé sort du départage.');
      expect(texte(montage.racine, 'suite-explosion')).toBe('Emma gagne le départage.');

      maintenant += PLUS_TARD;
      await toucher(montage, bouton(montage.racine, 'Voir les résultats'));

      expect(texte(montage.racine, 'titre-fin')).toBe('Emma gagne la partie');
      expect(montage.racine.textContent).toContain(
        '3 manches jouées, autant d’explosions, et 1 manche de départage.',
      );
      expect(TestBed.inject(ScoresService).scores()).toEqual([
        { prenom: 'Alice', points: 1 },
        { prenom: 'Bruno', points: 2 },
        { prenom: 'Chloé', points: 3 },
        { prenom: 'Emma', points: 3 },
      ]);
      expect(montage.vibrations).toEqual([]);
    });
  });

  describe('fin de partie', () => {
    async function jusquALaFin(stockage = creerStockageEnMemoire()): Promise<Montage> {
      const explosion = derniereExplosion();
      const montage = await monter(explosion, {
        horloge: a(explosion.dernierGeste + PLUS_TARD),
        stockage,
      });
      expect(texte(montage.racine, 'suite-explosion')).toBe('C’était la dernière manche.');
      await toucher(montage, bouton(montage.racine, 'Voir les résultats'));
      return montage;
    }

    /** Prénom, explosions et points de chaque ligne de résultat, dans l'ordre affiché. */
    const resultats = (racine: HTMLElement): string[][] =>
      Array.from(racine.querySelectorAll<HTMLElement>('[data-testid="resultat-joueur"]')).map(
        (ligne) =>
          ['resultat-prenom', 'resultat-explosions', 'resultat-points'].map((testId) =>
            texte(ligne, testId),
          ),
      );

    it('annonce les gagnants, les explosions de chacun et les points gagnés', async () => {
      const { racine } = await jusquALaFin();

      expect(texte(racine, 'titre-fin')).toBe('Emma gagne la partie');
      expect(resultats(racine)).toEqual([
        ['Emma', 'aucune explosion', '+3 points'],
        ['Alice', '1 explosion', '+2 points'],
        ['Bruno', '1 explosion', '+2 points'],
        ['Chloé', '1 explosion', '+2 points'],
      ]);
    });

    it('garde les points pour la soirée, sans en montrer le classement', async () => {
      const { racine } = await jusquALaFin();

      expect(TestBed.inject(ScoresService).scores()).toEqual([
        { prenom: 'Alice', points: 2 },
        { prenom: 'Bruno', points: 2 },
        { prenom: 'Chloé', points: 2 },
        { prenom: 'Emma', points: 3 },
      ]);
      expect(racine.textContent).not.toContain('classement');
    });

    it('ne compte les points qu’une fois, même après un rechargement sur l’écran de fin', async () => {
      const stockage = creerStockageEnMemoire();
      await jusquALaFin(stockage);
      const attendus = [...TestBed.inject(ScoresService).scores()];

      for (let rechargement = 0; rechargement < 3; rechargement++) {
        TestBed.resetTestingModule();
        const { racine } = await monter(null, { horloge: a(DEBUT + 3_600_000), stockage });

        expect(texte(racine, 'titre-fin')).toBe('Emma gagne la partie');
        expect(TestBed.inject(ScoresService).scores()).toEqual(attendus);
      }
      const historique = stockage.lire(CLE_HISTORIQUE, [], estHistorique);
      expect(historique).toHaveLength(1);
    });

    it('ajoute la partie à l’historique de la soirée', async () => {
      const { stockage } = await jusquALaFin();

      expect(stockage.lire(CLE_HISTORIQUE, [], estHistorique)).toEqual([
        {
          jeu: 'la-bombe',
          vainqueur: 'gagnant',
          joueurs: [
            { prenom: 'Alice', role: 'joueur', tourElimination: 1 },
            { prenom: 'Bruno', role: 'joueur', tourElimination: 2 },
            { prenom: 'Chloé', role: 'joueur', tourElimination: 3 },
            { prenom: 'Emma', role: 'gagnant', tourElimination: null },
          ],
        },
      ]);
    });

    it('rejoue avec les mêmes réglages, sans recompter les points', async () => {
      const stockage = creerStockageEnMemoire();
      const explosion = derniereExplosion();
      let maintenant = explosion.dernierGeste + PLUS_TARD;
      const montage = await monter(explosion, { horloge: () => maintenant, stockage });
      await toucher(montage, bouton(montage.racine, 'Voir les résultats'));
      const scores = [...TestBed.inject(ScoresService).scores()];

      maintenant += PLUS_TARD;
      await toucher(montage, bouton(montage.racine, 'Rejouer'));

      const session = sessionEnregistree(stockage);
      expect(session.configuration).toEqual(CONFIGURATION);
      expect(session.manche).toBe(1);
      expect(texte(montage.racine, 'titre-passage')).toBe('Passe le téléphone à Alice');
      expect(TestBed.inject(ScoresService).scores()).toEqual(scores);
    });

    it('revient à l’accueil en oubliant la partie finie', async () => {
      const explosion = derniereExplosion();
      let maintenant = explosion.dernierGeste + PLUS_TARD;
      const montage = await monter(explosion, { horloge: () => maintenant });
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      await toucher(montage, bouton(montage.racine, 'Voir les résultats'));

      maintenant += PLUS_TARD;
      await toucher(montage, bouton(montage.racine, 'Retour à l’accueil'));

      expect(naviguer).toHaveBeenCalledWith(['/']);
      expect(montage.store.session()).toBeNull();
    });

    it('ignore « Retour à l’accueil » touché aussitôt après « Voir les résultats »', async () => {
      const explosion = derniereExplosion();
      let maintenant = explosion.dernierGeste + PLUS_TARD;
      const montage = await monter(explosion, { horloge: () => maintenant });
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      await toucher(montage, bouton(montage.racine, 'Voir les résultats'));

      // Le second toucher d'un double toucher tombe sur le bouton du dessous, au même instant.
      await toucher(montage, bouton(montage.racine, 'Retour à l’accueil'));

      expect(texte(montage.racine, 'titre-fin')).toBe('Emma gagne la partie');
      expect(naviguer).not.toHaveBeenCalled();
      expect(sessionEnregistree(montage.stockage).etape.phase).toBe('fin');

      maintenant += DELAI_ENTRE_DEUX_TOUCHERS;
      await toucher(montage, bouton(montage.racine, 'Retour à l’accueil'));

      expect(naviguer).toHaveBeenCalledWith(['/']);
      expect(montage.store.session()).toBeNull();
    });

    it('ne propose plus d’abandonner une partie finie', async () => {
      const { racine } = await jusquALaFin();

      // Le bouton de la modale de confirmation reste dans la page : seul compte celui de l'écran.
      const boutonsDeLEcran = Array.from(racine.querySelectorAll('button'))
        .filter((candidat) => candidat.closest('dialog') === null)
        .map((candidat) => candidat.textContent?.trim());
      expect(boutonsDeLEcran).toEqual(['Rejouer', 'Retour à l’accueil']);
    });
  });

  describe('thèmes', () => {
    it('garde sur l’appareil les thèmes joués, pour ne pas les rejouer', async () => {
      const explosion = explosee(mecheAllumee(30_000));
      const montage = await monter(explosion, { horloge: a(explosion.dernierGeste + PLUS_TARD) });

      await toucher(montage, bouton(montage.racine, 'Manche suivante'));

      const session = sessionEnregistree(montage.stockage);
      expect(session.themesJoues).toEqual([explosion.theme, session.theme]);
      expect(
        montage.stockage.lire<string[]>(CLE_THEMES_JOUES_BOMBE, [], (v): v is string[] =>
          Array.isArray(v),
        ),
      ).toEqual(session.themesJoues);
    });
  });

  describe('familles de thèmes', () => {
    const GERARD = 'Une manie de tonton Gérard';
    const SOUVENIRS = FAMILLES_BOMBE.find((famille) => famille.id === 'souvenirs')?.themes ?? [];

    it('ne tire la manche suivante que dans les familles cochées de la partie', async () => {
      const [dernier, ...autres] = SOUVENIRS;
      const debut = auPassage({ ...CONFIGURATION, familles: ['souvenirs'] });
      const explosion = explosee(
        mecheAllumee(30_000, { ...debut, themesJoues: [...autres, debut.theme] }),
      );
      const montage = await monter(explosion, { horloge: a(explosion.dernierGeste + PLUS_TARD) });

      await toucher(montage, bouton(montage.racine, 'Manche suivante'));

      expect(sessionEnregistree(montage.stockage).theme).toBe(dernier);
    });

    it('termine une partie enregistrée avec « Pour les petits », retirée, en tirant dans tous les thèmes', async () => {
      const debut = auPassage({ ...CONFIGURATION, familles: ['pour-les-petits'] });
      const explosion = explosee(mecheAllumee(30_000, { ...debut, theme: 'Un jouet' }));
      const montage = await monter(explosion, { horloge: a(explosion.dernierGeste + PLUS_TARD) });

      await toucher(montage, bouton(montage.racine, 'Manche suivante'));

      expect(THEMES_BOMBE).toContain(sessionEnregistree(montage.stockage).theme);
    });

    it('tire la manche suivante parmi les thèmes de la famille enregistrés, si elle est cochée', async () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_THEMES_FAMILLE_BOMBE, [GERARD]);
      const explosion = explosee(
        mecheAllumee(30_000, auPassage({ ...CONFIGURATION, familles: [ID_FAMILLE_THEMES] })),
      );
      const montage = await monter(explosion, {
        horloge: a(explosion.dernierGeste + PLUS_TARD),
        stockage,
      });

      await toucher(montage, bouton(montage.racine, 'Manche suivante'));

      expect(sessionEnregistree(montage.stockage).theme).toBe(GERARD);
    });

    it('reprend une partie dont le thème de la famille a été retiré, et tire ensuite dans les familles du jeu', async () => {
      const debut = auPassage({ ...CONFIGURATION, familles: [ID_FAMILLE_THEMES] });
      const explosion = explosee(mecheAllumee(30_000, { ...debut, theme: GERARD }));
      const montage = await monter(explosion, { horloge: a(explosion.dernierGeste + PLUS_TARD) });

      expect(montage.store.session()?.theme).toBe(GERARD);
      await toucher(montage, bouton(montage.racine, 'Manche suivante'));

      expect(THEMES_BOMBE).toContain(sessionEnregistree(montage.stockage).theme);
    });

    it('tire dans tous les thèmes pour une partie enregistrée avant les familles', async () => {
      const explosion = explosee(mecheAllumee(30_000));
      const montage = await monter(explosion, { horloge: a(explosion.dernierGeste + PLUS_TARD) });

      await toucher(montage, bouton(montage.racine, 'Manche suivante'));

      expect(THEMES_BOMBE).toContain(sessionEnregistree(montage.stockage).theme);
    });
  });

  describe('abandon et veille', () => {
    it('abandonne la partie après confirmation, sans donner de points', async () => {
      const montage = await monter(mecheAllumee(), { horloge: a(ALLUMAGE + 1_000) });
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      await toucher(montage, bouton(montage.racine, 'Abandonner la partie'));
      expect(montage.store.session()).not.toBeNull();
      const confirmer = Array.from(montage.racine.querySelectorAll('dialog button')).find(
        (candidat) => candidat.textContent?.trim() === 'Abandonner la partie',
      ) as HTMLButtonElement;
      await toucher(montage, confirmer);

      expect(montage.store.session()).toBeNull();
      expect(naviguer).toHaveBeenCalledWith(['/']);
      expect(TestBed.inject(ScoresService).scores()).toEqual([]);
    });

    it('garde l’écran allumé pendant la partie, et rend la main en la quittant', async () => {
      const montage = await monter(mecheAllumee(), { horloge: a(ALLUMAGE + 1_000) });
      expect(montage.veille).toEqual(['activer']);

      montage.fixture.destroy();

      expect(montage.veille).toEqual(['activer', 'desactiver']);
    });
  });
});
