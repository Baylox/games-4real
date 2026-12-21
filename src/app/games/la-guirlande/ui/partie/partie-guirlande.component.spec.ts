import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLE_HISTORIQUE, estHistorique } from '../../../../core/historique/historique';
import { HORLOGE } from '../../../../core/horloge.token';
import { CLE_SONS } from '../../../../core/preferences/sons';
import { CLE_VIBRATIONS, motifDeVibration } from '../../../../core/preferences/vibrations';
import { ScoresService } from '../../../../core/scores/scores.service';
import { SonService } from '../../../../core/son/son.service';
import { sonDuMoment, type Son } from '../../../../core/son/sons';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VeilleService } from '../../../../core/veille/veille.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import type { Couleur } from '../../domaine/couleurs';
import { CLE_SESSION_GUIRLANDE } from '../../session/cles';
import {
  cEstMoi,
  continuer,
  demarrerSession,
  mancheSuivante,
  toucher as toucherDansLaSession,
} from '../../session/session';
import type { SessionGuirlande } from '../../session/types';
import { estSessionGuirlande } from '../../session/validation';
import { SessionGuirlandeStore } from '../session-guirlande.store';
import { PartieGuirlandeComponent } from './partie-guirlande.component';

const DEBUT = 1_700_000_000_000;
const PRENOMS = ['Alice', 'Bruno', 'Chloé'];

function jouerDansLaSession(session: SessionGuirlande, ...couleurs: Couleur[]): SessionGuirlande {
  let courante = cEstMoi(session);
  for (const couleur of couleurs) {
    courante = toucherDansLaSession(courante, couleur);
  }
  return courante;
}

const auDebut = (): SessionGuirlande => demarrerSession({ prenoms: PRENOMS, tours: 1 });

/** Alice a accroché « rouge », Bruno « vert » : le téléphone passe à Chloé. */
function auTourDeChloe(): SessionGuirlande {
  return jouerDansLaSession(jouerDansLaSession(auDebut(), 'rouge'), 'rouge', 'vert');
}

/** Bilan de la dernière manche : chacun se trompe d'emblée, sauf celui qui ouvre. */
function auDernierBilan(): SessionGuirlande {
  let session = auDebut();
  for (;;) {
    session = jouerDansLaSession(session, 'rouge');
    while (session.etape.phase !== 'bilan') {
      session =
        session.etape.phase === 'erreur' ? continuer(session) : jouerDansLaSession(session, 'or');
    }
    if (session.manche === 3) {
      return session;
    }
    session = mancheSuivante(session);
  }
}

interface Montage {
  readonly fixture: ComponentFixture<PartieGuirlandeComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
  readonly sons: readonly Son[];
  readonly vibrations: readonly (readonly number[])[];
  /** Avance l'horloge, bien au-delà du délai anti double toucher. */
  readonly attendre: (millisecondes?: number) => void;
}

interface Appareil {
  readonly sonsActifs?: boolean;
  readonly vibrationsActives?: boolean;
}

async function monter(
  session: SessionGuirlande,
  { sonsActifs = true, vibrationsActives = true }: Appareil = {},
): Promise<Montage> {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_SESSION_GUIRLANDE, session);
  stockage.ecrire(CLE_SONS, sonsActifs);
  stockage.ecrire(CLE_VIBRATIONS, vibrationsActives);
  let maintenant = DEBUT;
  const sons: Son[] = [];
  const vibrations: (readonly number[])[] = [];
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: StockageService, useValue: stockage },
      { provide: HORLOGE, useValue: () => maintenant },
      {
        provide: SonService,
        useValue: { disponible: true, jouer: (son: Son) => void sons.push(son) },
      },
      {
        provide: VibrationService,
        useValue: { disponible: true, vibrer: (motif: number[]) => void vibrations.push(motif) },
      },
      {
        provide: VeilleService,
        useValue: { activer: () => undefined, desactiver: () => undefined },
      },
      SessionGuirlandeStore,
    ],
  });
  const fixture = TestBed.createComponent(PartieGuirlandeComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return {
    fixture,
    racine: fixture.nativeElement as HTMLElement,
    stockage,
    sons,
    vibrations,
    attendre: (millisecondes = 1_000) => {
      maintenant += millisecondes;
    },
  };
}

function element<T extends HTMLElement>(racine: HTMLElement, testId: string): T {
  const trouve = racine.querySelector<T>(`[data-testid="${testId}"]`);
  if (trouve === null) {
    throw new Error(`Élément ${testId} introuvable`);
  }
  return trouve;
}

const elements = (racine: HTMLElement, testId: string): HTMLElement[] =>
  Array.from(racine.querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`));

const absent = (racine: HTMLElement, testId: string): boolean =>
  racine.querySelector(`[data-testid="${testId}"]`) === null;

const propre = (texte: string | null | undefined): string =>
  texte?.replace(/[ \t\r\n\u00a0]+/g, ' ').trim() ?? '';

const texte = (racine: HTMLElement, testId: string): string =>
  propre(element(racine, testId).textContent);

function bouton(racine: HTMLElement, libelle: string): HTMLButtonElement {
  const trouve = Array.from(racine.querySelectorAll('button')).find(
    (candidat) => propre(candidat.textContent) === libelle,
  );
  if (trouve === undefined) {
    throw new Error(`Bouton « ${libelle} » introuvable`);
  }
  return trouve;
}

function ampoule(racine: HTMLElement, nom: string): HTMLButtonElement {
  const trouve = racine.querySelector<HTMLButtonElement>(`button[aria-label="${nom}"]`);
  if (trouve === null) {
    throw new Error(`Ampoule « ${nom} » introuvable`);
  }
  return trouve;
}

/** Les textes d'un élément, morceau par morceau, séparés d'une espace comme à l'écran. */
function lu(element: HTMLElement): string {
  const morceaux: string[] = [];
  const parcours = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  for (let noeud = parcours.nextNode(); noeud !== null; noeud = parcours.nextNode()) {
    const morceau = propre(noeud.textContent);
    if (morceau !== '') {
      morceaux.push(morceau);
    }
  }
  return morceaux.join(' ');
}

const titre = (racine: HTMLElement): string => propre(racine.querySelector('h1')?.textContent);

/** Un toucher, un peu après l'arrivée de l'écran. */
async function toucher(montage: Montage, cible: HTMLElement): Promise<void> {
  montage.attendre();
  cible.click();
  await montage.fixture.whenStable();
}

function sessionEnregistree(stockage: Stockage): SessionGuirlande {
  const session = stockage.lire<SessionGuirlande | null>(
    CLE_SESSION_GUIRLANDE,
    null,
    (valeur): valeur is SessionGuirlande | null => valeur === null || estSessionGuirlande(valeur),
  );
  if (session === null) {
    throw new Error('Aucune session enregistrée');
  }
  return session;
}

/** Les deux ampoules montrées après une erreur : celle qu'il fallait toucher et celle touchée. */
function couleursEnCause(racine: HTMLElement): { attendue: string | null; touchee: string | null } {
  const couleur = (id: string) =>
    racine.querySelector(`[data-testid="${id}"]`)?.getAttribute('data-couleur') ?? null;
  return { attendue: couleur('ampoule-attendue'), touchee: couleur('ampoule-touchee') };
}

describe('PartieGuirlandeComponent', () => {
  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  describe('passage du téléphone', () => {
    it('invite à passer le téléphone, sans aucune ampoule à toucher avant « C’est moi »', async () => {
      const montage = await monter(auTourDeChloe());
      const { racine } = montage;

      expect(titre(racine)).toBe('Passe le téléphone à Chloé');
      expect(texte(racine, 'manche')).toBe('Manche 1 sur 3');
      expect(elements(racine, 'ampoule-a-toucher')).toHaveLength(0);

      await toucher(montage, bouton(racine, 'C’est moi'));
      expect(titre(racine)).toBe('À toi, Chloé !');
      expect(elements(racine, 'ampoule-a-toucher')).toHaveLength(6);
    });

    it('ignore un toucher dans la demi-seconde qui suit l’arrivée de l’écran', async () => {
      const montage = await monter(auTourDeChloe());
      bouton(montage.racine, 'C’est moi').click();
      await montage.fixture.whenStable();

      expect(titre(montage.racine)).toBe('Passe le téléphone à Chloé');
    });
  });

  describe('tour d’un joueur', () => {
    it('présente six ampoules nommées, chacune avec son symbole et son nom écrit', async () => {
      const { racine } = await monter(cEstMoi(auTourDeChloe()));
      const ampoules = elements(racine, 'ampoule-a-toucher');

      expect(ampoules.map((p) => p.getAttribute('aria-label'))).toEqual([
        'Ampoule rouge',
        'Ampoule verte',
        'Ampoule or',
        'Ampoule bleue',
        'Ampoule violette',
        'Ampoule orange',
      ]);
      expect(ampoules.map((p) => propre(p.textContent))).toEqual([
        'rouge',
        'verte',
        'or',
        'bleue',
        'violette',
        'orange',
      ]);
      expect(new Set(ampoules.map((p) => p.querySelector('svg')?.dataset['symbole'])).size).toBe(6);
    });

    it('ne montre jamais la guirlande à rejouer, seulement la progression du joueur', async () => {
      const { racine } = await monter(cEstMoi(auTourDeChloe()));

      expect(texte(racine, 'consigne-jeu')).toBe(
        'Rejoue la guirlande de mémoire, ampoule 1 sur 2.',
      );
      expect(absent(racine, 'guirlande')).toBe(true);
      expect(absent(racine, 'eclat')).toBe(true);
    });

    it('allume en grand chaque ampoule touchée, avec sa note', async () => {
      const montage = await monter(cEstMoi(auTourDeChloe()));
      const { racine } = montage;

      await toucher(montage, ampoule(racine, 'Ampoule rouge'));
      expect(texte(racine, 'eclat')).toBe('rouge');
      expect(element(racine, 'eclat').getAttribute('data-couleur')).toBe('rouge');
      // Une ampoule allumée, son symbole au milieu : plus de papillote dans l'éclat.
      const allumee = element(racine, 'ampoule-allumee');
      expect(allumee.querySelector('svg')?.dataset['symbole']).toBe('coeur');
      expect(element(racine, 'eclat').querySelector('app-papillote')).toBeNull();
      expect(montage.sons).toEqual([sonDuMoment('note-1', true)]);
      expect(texte(racine, 'consigne-jeu')).toBe(
        'Rejoue la guirlande de mémoire, ampoule 2 sur 2.',
      );

      // Deux ampoules d'affilée, sans attendre : on rejoue vite une guirlande qu'on connaît.
      ampoule(racine, 'Ampoule verte').click();
      await montage.fixture.whenStable();
      expect(texte(racine, 'eclat')).toBe('verte');
      expect(montage.sons).toEqual([sonDuMoment('note-1', true), sonDuMoment('note-2', true)]);
      expect(sessionEnregistree(montage.stockage).rejouees).toBe(2);
    });

    it('reste silencieux quand les sons sont coupés', async () => {
      const montage = await monter(cEstMoi(auTourDeChloe()), { sonsActifs: false });
      await toucher(montage, ampoule(montage.racine, 'Ampoule rouge'));

      expect(montage.sons).toEqual([]);
    });

    it('montre l’ampoule ajoutée, puis fait passer le téléphone au joueur suivant', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      const montage = await monter(cEstMoi(auTourDeChloe()));
      const { racine } = montage;
      await toucher(montage, ampoule(racine, 'Ampoule rouge'));
      await toucher(montage, ampoule(racine, 'Ampoule verte'));
      expect(texte(racine, 'consigne-jeu')).toBe(
        'Bravo ! Ajoute une ampoule au bout de la guirlande.',
      );

      await toucher(montage, ampoule(racine, 'Ampoule orange'));
      expect(texte(racine, 'eclat')).toBe('orange');
      expect(sessionEnregistree(montage.stockage).guirlande).toEqual(['rouge', 'vert', 'orange']);

      vi.advanceTimersByTime(1_500);
      await montage.fixture.whenStable();
      expect(titre(racine)).toBe('Passe le téléphone à Alice');
      expect(absent(racine, 'eclat')).toBe(true);
    });

    it('reprend à la même ampoule après un rechargement', async () => {
      const session = toucherDansLaSession(cEstMoi(auTourDeChloe()), 'rouge');
      const { racine } = await monter(session);

      expect(titre(racine)).toBe('À toi, Chloé !');
      expect(texte(racine, 'consigne-jeu')).toBe(
        'Rejoue la guirlande de mémoire, ampoule 2 sur 2.',
      );
    });
  });

  describe('« Deux ampoules à la fois »', () => {
    const avecDeux = (): SessionGuirlande =>
      demarrerSession({ prenoms: PRENOMS, tours: 1, deuxPapillotes: true });

    it('annonce deux ampoules à accrocher, et ne passe le téléphone qu’après la deuxième', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      const montage = await monter(avecDeux());
      const { racine } = montage;
      expect(propre(racine.querySelector('.chapeau')?.textContent)).toBe(
        'Alice, tu ouvres la manche : touche « C’est moi », puis accroche les deux premières ampoules.',
      );

      await toucher(montage, bouton(racine, 'C’est moi'));
      expect(texte(racine, 'consigne-jeu')).toBe(
        'Touche deux ampoules pour commencer la guirlande.',
      );
      await toucher(montage, ampoule(racine, 'Ampoule rouge'));
      vi.advanceTimersByTime(1_500);
      await montage.fixture.whenStable();
      expect(titre(racine)).toBe('À toi, Alice !');
      expect(texte(racine, 'consigne-jeu')).toBe('Ajoute encore une ampoule.');

      await toucher(montage, ampoule(racine, 'Ampoule verte'));
      expect(texte(racine, 'eclat')).toBe('verte');
      vi.advanceTimersByTime(1_500);
      await montage.fixture.whenStable();
      expect(titre(racine)).toBe('Passe le téléphone à Bruno');
      expect(sessionEnregistree(montage.stockage).guirlande).toEqual(['rouge', 'vert']);
    });

    it('reprend après un rechargement à la deuxième ampoule à accrocher', async () => {
      const session = jouerDansLaSession(
        jouerDansLaSession(avecDeux(), 'rouge', 'vert'),
        'rouge',
        'vert',
        'or',
      );
      const { racine } = await monter(session);

      expect(titre(racine)).toBe('À toi, Bruno !');
      expect(texte(racine, 'consigne-jeu')).toBe('Ajoute encore une ampoule.');
    });
  });

  describe('« À rebours »', () => {
    const aRebours = (): SessionGuirlande =>
      demarrerSession({ prenoms: PRENOMS, tours: 1, aRebours: true });

    it('le rappelle pendant le tour, et ne montre après une erreur que les deux ampoules en cause', async () => {
      const session = jouerDansLaSession(jouerDansLaSession(aRebours(), 'rouge'), 'rouge', 'vert');
      const montage = await monter(session);
      const { racine } = montage;
      expect(propre(racine.querySelector('.chapeau')?.textContent)).toBe(
        'Chloé, touche « C’est moi » quand tu tiens le téléphone : rejoue les 2 ampoules de la guirlande à rebours, de la dernière à la première, puis ajoutes-en une.',
      );

      await toucher(montage, bouton(racine, 'C’est moi'));
      expect(texte(racine, 'consigne-jeu')).toBe(
        'Rejoue la guirlande à rebours, de la dernière à la première, ampoule 1 sur 2.',
      );
      await toucher(montage, ampoule(racine, 'Ampoule rouge'));

      expect(titre(racine)).toBe('Raté, Chloé !');
      expect(texte(racine, 'texte-erreur')).toBe(
        'En partant de la fin, la 1re ampoule était verte, pas rouge. Chloé quitte la manche.',
      );
      expect(couleursEnCause(racine)).toEqual({ attendue: 'vert', touchee: 'rouge' });
      expect(elements(racine, 'ampoule-guirlande')).toEqual([]);
    });
  });

  describe('ampoule fausse', () => {
    it('le dit tout de suite, sonne autrement, vibre, et ne montre que l’ampoule manquée et l’ampoule touchée', async () => {
      const montage = await monter(cEstMoi(auTourDeChloe()));
      const { racine } = montage;
      await toucher(montage, ampoule(racine, 'Ampoule rouge'));
      await toucher(montage, ampoule(racine, 'Ampoule or'));

      expect(titre(racine)).toBe('Raté, Chloé !');
      expect(texte(racine, 'texte-erreur')).toBe(
        'La 2e ampoule était verte, pas or. Chloé quitte la manche.',
      );
      expect(couleursEnCause(racine)).toEqual({ attendue: 'vert', touchee: 'or' });
      expect(elements(racine, 'ampoule-guirlande')).toEqual([]);
      expect(racine.textContent).not.toContain('rouge');
      expect(texte(racine, 'ampoule-attendue')).toContain('Il fallait toucher');
      expect(texte(racine, 'ampoule-touchee')).toContain('Touchée par erreur');
      expect(montage.sons).toEqual([sonDuMoment('note-1', true), sonDuMoment('erreur', true)]);
      expect(montage.vibrations).toEqual([motifDeVibration('erreur', true)]);
      expect(texte(racine, 'suite-erreur')).toBe('Alice reprend la même guirlande.');

      await toucher(montage, bouton(racine, 'Joueur suivant'));
      expect(titre(racine)).toBe('Passe le téléphone à Alice');
    });

    it('ne vibre pas quand les vibrations sont coupées', async () => {
      const montage = await monter(cEstMoi(auTourDeChloe()), { vibrationsActives: false });
      await toucher(montage, ampoule(montage.racine, 'Ampoule bleue'));

      expect(titre(montage.racine)).toBe('Raté, Chloé !');
      expect(montage.vibrations).toEqual([]);
    });
  });

  describe('bilan et fin', () => {
    it('donne le dernier en lice et les points de la manche', async () => {
      let session = jouerDansLaSession(auDebut(), 'rouge');
      session = jouerDansLaSession(session, 'bleu');
      session = continuer(session);
      session = jouerDansLaSession(session, 'bleu');
      session = continuer(session);
      const { racine } = await monter(session);

      expect(titre(racine)).toBe('Alice remporte la manche');
      expect(elements(racine, 'points-joueur').map(lu)).toEqual([
        'Alice aucune ampoule juste, +3 pour la manche remportée +3 points',
        'Bruno aucune ampoule juste 0 point',
        'Chloé aucune ampoule juste 0 point',
      ]);
      expect(texte(racine, 'suite-bilan')).toBe('Bruno ouvre la manche suivante.');
    });

    it('donne les points au classement une seule fois, et la partie à l’historique', async () => {
      const montage = await monter(auDernierBilan());
      await toucher(montage, bouton(montage.racine, 'Voir les résultats'));

      expect(texte(montage.racine, 'titre-fin')).toBe('Égalité parfaite');
      const classement = TestBed.inject(ScoresService).classement();
      expect(classement.map(({ prenom }) => prenom).sort()).toEqual(PRENOMS);
      expect(classement.every(({ points }) => points === 3)).toBe(true);
      const historique = montage.stockage.lire(CLE_HISTORIQUE, [], estHistorique);
      expect(historique).toHaveLength(1);
      expect(historique[0].jeu).toBe('la-guirlande');
      expect(elements(montage.racine, 'resultat-joueur')).toHaveLength(3);
    });

    it('sonne la fanfare une seule fois, quand la partie se termine', async () => {
      const montage = await monter(auDernierBilan());
      expect(montage.sons).toEqual([]);

      await toucher(montage, bouton(montage.racine, 'Voir les résultats'));
      expect(texte(montage.racine, 'titre-fin')).toBe('Égalité parfaite');
      expect(montage.sons).toEqual([sonDuMoment('fanfare', true)]);
    });

    it('ne rejoue pas la fanfare en réaffichant une partie déjà finie', async () => {
      const premier = await monter(auDernierBilan());
      await toucher(premier, bouton(premier.racine, 'Voir les résultats'));
      const partieFinie = sessionEnregistree(premier.stockage);
      premier.fixture.destroy();
      TestBed.resetTestingModule();

      const second = await monter(partieFinie);
      expect(texte(second.racine, 'titre-fin')).toBe('Égalité parfaite');
      expect(second.sons).toEqual([]);
    });

    it('reste silencieux à la fin quand les sons sont coupés', async () => {
      const montage = await monter(auDernierBilan(), { sonsActifs: false });
      await toucher(montage, bouton(montage.racine, 'Voir les résultats'));

      expect(texte(montage.racine, 'titre-fin')).toBe('Égalité parfaite');
      expect(montage.sons).toEqual([]);
    });

    it('ignore « Retour à l’accueil » touché aussitôt après « Voir les résultats »', async () => {
      const montage = await monter(auDernierBilan());
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      await toucher(montage, bouton(montage.racine, 'Voir les résultats'));

      // Le second toucher d'un double toucher tombe sur le bouton du dessous, au même instant.
      bouton(montage.racine, 'Retour à l’accueil').click();
      await montage.fixture.whenStable();

      expect(texte(montage.racine, 'titre-fin')).toBe('Égalité parfaite');
      expect(naviguer).not.toHaveBeenCalled();
      expect(sessionEnregistree(montage.stockage).etape.phase).toBe('fin');

      await toucher(montage, bouton(montage.racine, 'Retour à l’accueil'));

      expect(naviguer).toHaveBeenCalledWith(['/']);
      expect(() => sessionEnregistree(montage.stockage)).toThrow('Aucune session enregistrée');
    });
  });
});
