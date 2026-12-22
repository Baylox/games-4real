import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALEA } from '../../../../core/alea.token';
import { CLE_HISTORIQUE, estHistorique } from '../../../../core/historique/historique';
import { HORLOGE } from '../../../../core/horloge.token';
import {
  CLE_MODE_AFFICHAGE_MOT,
  DELAI_MASQUAGE_MS,
} from '../../../../core/preferences/affichage-mot';
import { CLE_SONS } from '../../../../core/preferences/sons';
import { motifDeVibration } from '../../../../core/preferences/vibrations';
import { ScoresService } from '../../../../core/scores/scores.service';
import { SonService } from '../../../../core/son/son.service';
import { sonDuMoment, type Son } from '../../../../core/son/sons';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VeilleService } from '../../../../core/veille/veille.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import type { Alea, Configuration } from '../../domaine/types';
import { CLE_SESSION_COMPLICE } from '../../session/cles';
import { FAMILLES_COMPLICE, QUESTIONS_COMPLICE } from '../../session/donnees';
import {
  commencerLeQuiz,
  demarrerSession,
  joueurSuivant,
  mancheSuivante,
  passerAuVote,
  repondre,
  voirRole,
  voter,
} from '../../session/session';
import type { SessionComplice } from '../../session/types';
import { estSessionComplice } from '../../session/validation';
import { SessionCompliceStore } from '../session-complice.store';
import { PartieCompliceComponent } from './partie-complice.component';

function alea(graine: number): Alea {
  let etat = graine;
  return () => {
    etat = (etat * 16807) % 2147483647;
    return (etat - 1) / 2147483646;
  };
}

const DEBUT = 1_700_000_000_000;
const CONFIGURATION: Configuration = { prenoms: ['Alice', 'Bruno', 'Chloé', 'David'], manches: 3 };
const ALICE = 0;
const CHLOE = 2;

/** Début de partie, avec le complice voulu. */
function auxRoles(complice = CHLOE): SessionComplice {
  return { ...demarrerSession(CONFIGURATION, QUESTIONS_COMPLICE, [], alea(1)), complice };
}

function auQuiz(complice = CHLOE): SessionComplice {
  let session = auxRoles(complice);
  while (session.etape.phase === 'roles') {
    session = joueurSuivant(voirRole(session));
  }
  return session;
}

/** Tout le monde répond juste, sauf Bruno qui se trompe deux fois. */
function auxScores(session = auQuiz()): SessionComplice {
  let courante = session;
  while (courante.etape.phase === 'quiz') {
    const { joueur, question } = courante.etape;
    if (question === null) {
      courante = commencerLeQuiz(courante);
      continue;
    }
    const bonne = courante.questions[question].bonne;
    courante = repondre(courante, joueur === 1 && question < 2 ? (bonne + 1) % 3 : bonne);
  }
  return courante;
}

/** Alice et David désignent Chloé, Bruno désigne David, Chloé désigne Alice. */
function aLaRevelation(session = auxScores()): SessionComplice {
  let courante = passerAuVote(session);
  for (const suspect of [2, 3, 0, 2]) {
    courante = voter(courante, suspect);
  }
  return courante;
}

/** Alice, Bruno et Chloé ont voté : il ne manque que le vote de David. */
function auDernierVote(session = auxScores()): SessionComplice {
  let courante = passerAuVote(session);
  for (const suspect of [2, 3, 0]) {
    courante = voter(courante, suspect);
  }
  return courante;
}

function aLaDerniereRevelation(): SessionComplice {
  let session = aLaRevelation();
  session = aLaRevelation(auxScores(auQuiz2(mancheSuivante(session, QUESTIONS_COMPLICE, alea(2)))));
  return aLaRevelation(auxScores(auQuiz2(mancheSuivante(session, QUESTIONS_COMPLICE, alea(3)))));
}

/** Le tour des rôles d'une manche déjà commencée, Chloé complice. */
function auQuiz2(session: SessionComplice): SessionComplice {
  let courante: SessionComplice = { ...session, complice: CHLOE };
  while (courante.etape.phase === 'roles') {
    courante = joueurSuivant(voirRole(courante));
  }
  return courante;
}

interface Montage {
  readonly fixture: ComponentFixture<PartieCompliceComponent>;
  readonly racine: HTMLElement;
  readonly store: SessionCompliceStore;
  readonly stockage: Stockage;
  readonly sons: readonly Son[];
  readonly vibrations: readonly (readonly number[])[];
  /** Avance l'horloge, bien au-delà du délai anti double toucher. */
  readonly attendre: (millisecondes?: number) => void;
}

interface Appareil {
  readonly sonsActifs?: boolean;
  readonly modeToucher?: boolean;
  readonly stockage?: Stockage;
}

/** `session` à `null` : on repart du stockage tel qu'il est, comme après un rechargement. */
async function monter(
  session: SessionComplice | null,
  { sonsActifs, modeToucher, stockage = creerStockageEnMemoire() }: Appareil = {},
): Promise<Montage> {
  if (session !== null) {
    stockage.ecrire(CLE_SESSION_COMPLICE, session);
  }
  if (sonsActifs !== undefined) {
    stockage.ecrire(CLE_SONS, sonsActifs);
  }
  if (modeToucher === true) {
    stockage.ecrire(CLE_MODE_AFFICHAGE_MOT, 'toucher');
  }
  let maintenant = DEBUT;
  const sons: Son[] = [];
  const vibrations: (readonly number[])[] = [];
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: StockageService, useValue: stockage },
      { provide: ALEA, useValue: alea(7) },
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
      SessionCompliceStore,
    ],
  });
  const fixture = TestBed.createComponent(PartieCompliceComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return {
    fixture,
    racine: fixture.nativeElement as HTMLElement,
    store: TestBed.inject(SessionCompliceStore),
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
  texte?.replace(/[ \t\r\n]+/g, ' ').trim() ?? '';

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

const titre = (racine: HTMLElement): string => propre(racine.querySelector('h1')?.textContent);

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

/** Ce qu'un lecteur d'écran lit après le nom de l'élément : les textes de son `aria-describedby`. */
function descriptionLue(element: HTMLElement): string {
  return (element.getAttribute('aria-describedby') ?? '')
    .split(/\s+/)
    .filter((id) => id !== '')
    .map((id) => propre(document.getElementById(id)?.textContent))
    .join(' ');
}

async function declencher(montage: Montage, cible: HTMLElement, type: string): Promise<void> {
  cible.dispatchEvent(new Event(type, { bubbles: true }));
  await montage.fixture.whenStable();
}

/** Un toucher de la zone du pouce, un peu après l'arrivée de l'écran. */
async function toucher(montage: Montage, cible: HTMLElement): Promise<void> {
  montage.attendre();
  cible.click();
  await montage.fixture.whenStable();
}

/** Le joueur en cours maintient le bouton sous la carte, puis le relâche. */
async function lireSonRole(montage: Montage): Promise<string> {
  const boutonRole = element(montage.racine, 'bouton-mot');
  await declencher(montage, boutonRole, 'pointerdown');
  const role = texte(montage.racine, 'role');
  await declencher(montage, boutonRole, 'pointerup');
  return role;
}

/** Le votant désigne son suspect, puis confirme. */
async function voterPour(montage: Montage, prenom: string): Promise<void> {
  const suspect = elements(montage.racine, 'suspect').find((candidat) =>
    lu(candidat).startsWith(prenom),
  );
  if (suspect === undefined) {
    throw new Error(`Suspect ${prenom} introuvable`);
  }
  await toucher(montage, suspect);
  await toucher(montage, bouton(montage.racine, `Désigner ${prenom}`));
}

function sessionEnregistree(stockage: Stockage): SessionComplice {
  const session = stockage.lire<SessionComplice | null>(
    CLE_SESSION_COMPLICE,
    null,
    (valeur): valeur is SessionComplice | null => valeur === null || estSessionComplice(valeur),
  );
  if (session === null) {
    throw new Error('Aucune session enregistrée');
  }
  return session;
}

describe('PartieCompliceComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  describe('tour des rôles', () => {
    it('invite à passer le téléphone, sans rien montrer du rôle avant l’appui', async () => {
      const { racine } = await monter(auxRoles(ALICE));

      expect(titre(racine)).toBe('Passe le téléphone à Alice');
      expect(texte(racine, 'manche')).toBe('Manche 1 sur 3');
      expect(absent(racine, 'role')).toBe(true);
      expect(racine.textContent).not.toContain('Tu es complice');
      expect(racine.textContent).not.toContain('Tu n’es pas complice');
      expect(texte(racine, 'bouton-mot')).toBe('Maintiens ici pour lire ton rôle');
    });

    it('montre son rôle au complice pendant l’appui sur le bouton sous la carte, puis le cache', async () => {
      const montage = await monter(auxRoles(ALICE));
      const boutonRole = element(montage.racine, 'bouton-mot');

      await declencher(montage, boutonRole, 'pointerdown');
      expect(texte(montage.racine, 'role')).toContain('Tu es complice');
      expect(texte(montage.racine, 'bouton-mot')).toBe('Relâche pour cacher ton rôle');

      await declencher(montage, boutonRole, 'pointerup');
      expect(absent(montage.racine, 'role')).toBe(true);
    });

    it('dit aux autres qu’ils ne sont pas complices', async () => {
      const montage = await monter(auxRoles(CHLOE));

      expect(await lireSonRole(montage)).toContain('Tu n’es pas complice');
    });

    it('en mode toucher, un toucher montre le rôle et le suivant le cache', async () => {
      const montage = await monter(auxRoles(ALICE), { modeToucher: true });
      const boutonRole = element(montage.racine, 'bouton-mot');

      await toucher(montage, boutonRole);
      expect(texte(montage.racine, 'role')).toContain('Tu es complice');
      await toucher(montage, boutonRole);
      expect(absent(montage.racine, 'role')).toBe(true);
    });

    it('cache le rôle quand la page passe en arrière-plan, le doigt encore posé', async () => {
      const montage = await monter(auxRoles(ALICE));
      await declencher(montage, element(montage.racine, 'bouton-mot'), 'pointerdown');
      expect(texte(montage.racine, 'role')).toContain('Tu es complice');

      document.dispatchEvent(new Event('visibilitychange'));
      await montage.fixture.whenStable();
      expect(absent(montage.racine, 'role')).toBe(true);
    });

    it('en mode toucher, cache le rôle de lui-même au bout de 10 secondes, et pas avant', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      try {
        const montage = await monter(auxRoles(ALICE), { modeToucher: true });
        await toucher(montage, element(montage.racine, 'bouton-mot'));
        expect(texte(montage.racine, 'role')).toContain('Tu es complice');

        vi.advanceTimersByTime(DELAI_MASQUAGE_MS - 1);
        await montage.fixture.whenStable();
        expect(texte(montage.racine, 'role')).toContain('Tu es complice');

        vi.advanceTimersByTime(1);
        await montage.fixture.whenStable();
        expect(absent(montage.racine, 'role')).toBe(true);
      } finally {
        vi.useRealTimers();
      }
    });

    it('ne laisse passer le téléphone qu’une fois le rôle lu, puis le referme pour le suivant', async () => {
      const montage = await monter(auxRoles(CHLOE));
      const suivant = bouton(montage.racine, 'Joueur suivant');
      expect(suivant.disabled).toBe(true);

      await lireSonRole(montage);
      expect(suivant.disabled).toBe(false);
      await toucher(montage, suivant);

      expect(titre(montage.racine)).toBe('Passe le téléphone à Bruno');
      expect(absent(montage.racine, 'role')).toBe(true);
      expect(bouton(montage.racine, 'Joueur suivant').disabled).toBe(true);
    });

    it('met le focus sur le titre du joueur suivant, et non sur « Joueur suivant » désactivé', async () => {
      const montage = await monter(auxRoles(CHLOE));
      await lireSonRole(montage);
      const suivant = bouton(montage.racine, 'Joueur suivant');
      suivant.focus();
      await toucher(montage, suivant);

      const h1 = montage.racine.querySelector('h1');
      expect(propre(h1?.textContent)).toBe('Passe le téléphone à Bruno');
      expect(document.activeElement).toBe(h1);
    });

    it('passe au quiz après le dernier joueur', async () => {
      const montage = await monter(auxRoles(CHLOE));
      for (const libelle of ['Joueur suivant', 'Joueur suivant', 'Joueur suivant']) {
        await lireSonRole(montage);
        await toucher(montage, bouton(montage.racine, libelle));
      }
      await lireSonRole(montage);
      await toucher(montage, bouton(montage.racine, 'Passer au quiz'));

      expect(montage.store.session()?.etape).toEqual({ phase: 'quiz', joueur: 0, question: null });
    });
  });

  describe('tour du quiz', () => {
    it('fait passer le téléphone sans montrer la moindre question', async () => {
      const session = auQuiz();
      const { racine } = await monter(session);

      expect(titre(racine)).toBe('Passe le téléphone à Alice');
      expect(absent(racine, 'question')).toBe(true);
      for (const question of session.questions) {
        expect(racine.textContent).not.toContain(question.question);
      }
      expect(bouton(racine, 'Je suis Alice, je commence')).toBeDefined();
    });

    it('à 7 joueurs, annonce 3 questions et les numérote sur 3', async () => {
      const grandeTable: Configuration = {
        prenoms: ['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid', 'Gaston'],
        manches: 3,
      };
      const session = auQuiz2(demarrerSession(grandeTable, QUESTIONS_COMPLICE, [], alea(1)));
      const montage = await monter(session);

      expect(montage.racine.textContent).toContain(
        'Alice, réponds seul aux 3 questions, sans montrer l’écran.',
      );
      await toucher(montage, bouton(montage.racine, 'Je suis Alice, je commence'));
      expect(texte(montage.racine, 'numero-question')).toBe('Question 1 sur 3');
    });

    it('montre la question et ses trois choix, sans bonne réponse pour qui n’est pas complice', async () => {
      const session = auQuiz(CHLOE);
      const montage = await monter(session);
      await toucher(montage, bouton(montage.racine, 'Je suis Alice, je commence'));

      expect(texte(montage.racine, 'numero-question')).toBe('Question 1 sur 5');
      expect(texte(montage.racine, 'question')).toBe(session.questions[0].question);
      expect(elements(montage.racine, 'choix').map((choix) => propre(choix.textContent))).toEqual(
        session.questions[0].choix,
      );
      expect(absent(montage.racine, 'bonne-reponse')).toBe(true);
      expect(absent(montage.racine, 'aide-complice')).toBe(true);
      expect(absent(montage.racine, 'conseil-complice')).toBe(true);
    });

    it('surligne la bonne réponse pour le complice', async () => {
      const session = auQuiz(ALICE);
      const montage = await monter(session);
      await toucher(montage, bouton(montage.racine, 'Je suis Alice, je commence'));

      const choix = elements(montage.racine, 'choix');
      const { bonne } = session.questions[0];
      expect(choix[bonne].querySelector('[data-testid="bonne-reponse"]')).not.toBeNull();
      expect(elements(montage.racine, 'bonne-reponse')).toHaveLength(1);
      expect(texte(montage.racine, 'aide-complice')).toBe(
        'Toi seul vois la bonne réponse, surlignée.',
      );
      expect(texte(montage.racine, 'conseil-complice')).toBe(
        'Rate exprès une ou deux questions pour passer inaperçu\u00a0: 3 points de plus si moins de la moitié des autres te désignent.',
      );
    });

    it('enregistre chaque réponse et passe à la question suivante, puis au joueur suivant', async () => {
      const montage = await monter(auQuiz());
      await toucher(montage, bouton(montage.racine, 'Je suis Alice, je commence'));

      for (let rang = 0; rang < 5; rang++) {
        expect(texte(montage.racine, 'numero-question')).toBe(`Question ${rang + 1} sur 5`);
        await toucher(montage, elements(montage.racine, 'choix')[rang % 3]);
      }

      expect(sessionEnregistree(montage.stockage).reponses[0]).toEqual([0, 1, 2, 0, 1]);
      expect(titre(montage.racine)).toBe('Passe le téléphone à Bruno');
      expect(absent(montage.racine, 'question')).toBe(true);
    });

    it('met le focus sur l’énoncé de la première question, lu avec son numéro', async () => {
      const montage = await monter(auQuiz());
      await toucher(montage, bouton(montage.racine, 'Je suis Alice, je commence'));

      const enonce = element(montage.racine, 'question');
      expect(document.activeElement).toBe(enonce);
      expect(descriptionLue(enonce)).toBe('Question 1 sur 5');
    });

    it('annonce la question suivante : le focus quitte le choix touché pour le nouvel énoncé', async () => {
      const session = auQuiz();
      const montage = await monter(session);
      await toucher(montage, bouton(montage.racine, 'Je suis Alice, je commence'));
      const choix = elements(montage.racine, 'choix')[0];
      choix.focus();
      await toucher(montage, choix);

      const enonce = element(montage.racine, 'question');
      expect(propre(enonce.textContent)).toBe(session.questions[1].question);
      expect(document.activeElement).toBe(enonce);
      expect(descriptionLue(enonce)).toBe('Question 2 sur 5');
    });

    it('ignore un toucher trop rapproché de l’arrivée de la question : un double toucher ne répond pas deux fois', async () => {
      const montage = await monter(auQuiz());
      await toucher(montage, bouton(montage.racine, 'Je suis Alice, je commence'));
      await toucher(montage, elements(montage.racine, 'choix')[0]);

      // Second toucher du même doigt, juste après : la question 2 vient d'arriver.
      montage.attendre(100);
      elements(montage.racine, 'choix')[1].click();
      await montage.fixture.whenStable();

      expect(texte(montage.racine, 'numero-question')).toBe('Question 2 sur 5');
      expect(sessionEnregistree(montage.stockage).reponses[0]).toEqual([0]);
    });
  });

  describe('scores de la manche', () => {
    it('montre à toute la table le score de chacun, puis mène au vote', async () => {
      const montage = await monter(auxScores());

      expect(titre(montage.racine)).toBe('Les scores de la manche');
      expect(elements(montage.racine, 'score').map(lu)).toEqual([
        'Alice 5/5',
        'Bruno 3/5',
        'Chloé 5/5',
        'David 5/5',
      ]);
      expect(elements(montage.racine, 'corrige')).toHaveLength(5);

      await toucher(montage, bouton(montage.racine, 'Passer au vote'));
      expect(titre(montage.racine)).toBe('Passe le téléphone à Alice');
    });
  });

  describe('tour du vote', () => {
    it('propose les autres joueurs et demande confirmation avant d’enregistrer le vote', async () => {
      const montage = await monter(passerAuVote(auxScores()));

      expect(texte(montage.racine, 'chapeau-vote')).toBe('Alice, désigne en secret ton suspect.');
      const suspects = elements(montage.racine, 'suspect');
      expect(suspects.map(lu)).toEqual(['Bruno 3/5', 'Chloé 5/5', 'David 5/5']);

      await toucher(montage, suspects[1]);
      const dialogue = montage.racine.querySelector('dialog');
      expect(propre(dialogue?.querySelector('h2')?.textContent)).toBe('Désigner Chloé ?');

      await toucher(montage, bouton(montage.racine, 'Changer d’avis'));
      expect(sessionEnregistree(montage.stockage).votes).toEqual([]);

      await toucher(montage, elements(montage.racine, 'suspect')[1]);
      await toucher(montage, bouton(montage.racine, 'Désigner Chloé'));

      expect(sessionEnregistree(montage.stockage).votes).toEqual([CHLOE]);
      expect(texte(montage.racine, 'chapeau-vote')).toBe('Bruno, désigne en secret ton suspect.');
    });

    it('met le focus sur le titre du votant suivant après un vote confirmé, et non sur un suspect', async () => {
      const montage = await monter(passerAuVote(auxScores()));
      const suspect = elements(montage.racine, 'suspect')[1];
      suspect.focus();
      await toucher(montage, suspect);
      await toucher(montage, bouton(montage.racine, 'Désigner Chloé'));

      const h1 = montage.racine.querySelector('h1');
      expect(propre(h1?.textContent)).toBe('Passe le téléphone à Bruno');
      expect(document.activeElement).toBe(h1);
    });
  });

  describe('révélation', () => {
    it('dévoile le complice, les votes et les points de chacun', async () => {
      const { racine } = await monter(aLaRevelation());

      expect(titre(racine)).toBe('Chloé était complice');
      expect(texte(racine, 'texte-revelation')).toBe(
        'Bien vu : 2 joueurs sur 3 ont désigné Chloé.',
      );
      expect(elements(racine, 'points-joueur').map(lu)).toEqual([
        'Alice 5/5 au quiz, a désigné Chloé : +2 +7 points',
        'Bruno 3/5 au quiz, a désigné David +3 points',
        'Chloé 5/5 au quiz, a désigné Alice +5 points',
        'David 5/5 au quiz, a désigné Chloé : +2 +7 points',
      ]);
    });

    it('avec « Complice démasqué, complice ruiné », dit que le complice démasqué ne marque rien', async () => {
      const session = aLaRevelation();
      const { racine } = await monter({
        ...session,
        configuration: { ...session.configuration, compliceDemasqueRuine: true },
      });

      expect(elements(racine, 'points-joueur').map(lu)).toEqual([
        'Alice 5/5 au quiz, a désigné Chloé : +2 +7 points',
        'Bruno 3/5 au quiz, a désigné David +3 points',
        'Chloé 5/5 au quiz, a désigné Alice, points annulés par les votes : 0 0 point',
        'David 5/5 au quiz, a désigné Chloé : +2 +7 points',
      ]);
    });

    it('sonne et vibre une seule fois, au dernier vote qui mène à la révélation', async () => {
      const montage = await monter(auDernierVote());
      expect(montage.sons).toEqual([]);
      expect(montage.vibrations).toEqual([]);

      await voterPour(montage, 'Chloé');

      expect(titre(montage.racine)).toBe('Chloé était complice');
      expect(montage.sons).toEqual([sonDuMoment('elimination', true)]);
      expect(montage.vibrations).toEqual([motifDeVibration('revelation', true)]);
    });

    it('ne rejoue ni le son ni la vibration en réaffichant une révélation déjà vue', async () => {
      const premier = await monter(auDernierVote());
      await voterPour(premier, 'Chloé');
      const revelation = sessionEnregistree(premier.stockage);
      premier.fixture.destroy();
      TestBed.resetTestingModule();

      const second = await monter(revelation);

      expect(titre(second.racine)).toBe('Chloé était complice');
      expect(second.sons).toEqual([]);
      expect(second.vibrations).toEqual([]);
    });

    it('se tait quand les sons sont coupés', async () => {
      const montage = await monter(auDernierVote(), { sonsActifs: false });
      await voterPour(montage, 'Chloé');

      expect(titre(montage.racine)).toBe('Chloé était complice');
      expect(montage.sons).toEqual([]);
      expect(montage.vibrations).toEqual([motifDeVibration('revelation', true)]);
    });

    it('mène à la manche suivante, avec un nouveau tour des rôles', async () => {
      const montage = await monter(aLaRevelation());
      await toucher(montage, bouton(montage.racine, 'Manche suivante'));

      expect(titre(montage.racine)).toBe('Passe le téléphone à Alice');
      expect(texte(montage.racine, 'manche')).toBe('Manche 2 sur 3');
    });
  });

  describe('familles de questions', () => {
    const GEOGRAPHIE =
      FAMILLES_COMPLICE.find((famille) => famille.id === 'geographie')?.questions ?? [];
    const enonces = (session: SessionComplice): string[] =>
      session.questions.map((posee) => posee.question);

    it('ne tire la manche suivante que dans les familles cochées de la partie', async () => {
      const debut = demarrerSession(
        { ...CONFIGURATION, familles: ['geographie'] },
        GEOGRAPHIE,
        [],
        alea(1),
      );
      const montage = await monter(aLaRevelation(auxScores(auQuiz2(debut))));

      await toucher(montage, bouton(montage.racine, 'Manche suivante'));

      const session = sessionEnregistree(montage.stockage);
      expect(session.manche).toBe(2);
      for (const enonce of enonces(session)) {
        expect(GEOGRAPHIE.map((question) => question.question)).toContain(enonce);
      }
      // Les questions de la première manche ne reviennent pas.
      expect(enonces(session).filter((enonce) => enonces(debut).includes(enonce))).toEqual([]);
    });

    describe('partie lancée avec l’ancienne famille « Pour les petits »', () => {
      /** Des questions de l'ancienne famille, qui ne sont plus dans les données. */
      const ANCIENNES = [
        'Quel animal fait «\u00a0meuh\u00a0»\u00a0?',
        'Combien font 2 + 2\u00a0?',
        'De quelle couleur est la neige\u00a0?',
        'Combien de roues a un vélo\u00a0?',
        'Quel jour vient juste après lundi\u00a0?',
      ].map((question) => ({ question, choix: ['Un', 'Deux', 'Trois'], reponse: 'Un' }));
      const debut = (): SessionComplice =>
        demarrerSession(
          { ...CONFIGURATION, familles: ['pour-les-petits'] },
          ANCIENNES,
          [],
          alea(1),
        );

      it('finit la manche en cours avec ses questions', async () => {
        const montage = await monter(commencerLeQuiz(auQuiz2(debut())));

        expect(
          ANCIENNES.map((question) => question.question).includes(
            texte(montage.racine, 'question'),
          ),
        ).toBe(true);
      });

      it('tire la manche suivante dans les familles d’aujourd’hui', async () => {
        const montage = await monter(aLaRevelation(auxScores(auQuiz2(debut()))));

        await toucher(montage, bouton(montage.racine, 'Manche suivante'));

        const session = sessionEnregistree(montage.stockage);
        expect(session.manche).toBe(2);
        expect(session.questions).toHaveLength(5);
        for (const enonce of enonces(session)) {
          expect(QUESTIONS_COMPLICE.map((question) => question.question)).toContain(enonce);
        }
      });
    });
  });

  describe('fin de partie', () => {
    it('donne les points de chacun, les ajoute une seule fois au classement et salue la fin', async () => {
      const montage = await monter(aLaDerniereRevelation());
      await toucher(montage, bouton(montage.racine, 'Voir les résultats'));

      expect(texte(montage.racine, 'titre-fin')).toBe('Alice et David gagnent la partie');
      expect(elements(montage.racine, 'resultat-joueur').map(lu)).toEqual([
        'Alice jamais complice +21 points',
        'David jamais complice +21 points',
        'Chloé complice 3 fois +15 points',
        'Bruno jamais complice +9 points',
      ]);
      expect(montage.racine.textContent).not.toContain('classement');
      const classement = TestBed.inject(ScoresService).classement();
      expect(classement.map(({ prenom, points }) => [prenom, points])).toEqual([
        ['Alice', 21],
        ['David', 21],
        ['Chloé', 15],
        ['Bruno', 9],
      ]);
      const historique = montage.stockage.lire(CLE_HISTORIQUE, [], estHistorique);
      expect(historique.map((partie) => partie.jeu)).toEqual(['le-complice']);
    });

    it('sonne le signal de fin une seule fois, quand la partie se termine', async () => {
      const montage = await monter(aLaDerniereRevelation());
      expect(montage.sons).toEqual([]);

      await toucher(montage, bouton(montage.racine, 'Voir les résultats'));

      expect(texte(montage.racine, 'titre-fin')).toBe('Alice et David gagnent la partie');
      expect(montage.sons).toEqual([sonDuMoment('fin', true)]);
    });

    it('ne rejoue pas le signal de fin en réaffichant une partie déjà finie', async () => {
      const premier = await monter(aLaDerniereRevelation());
      await toucher(premier, bouton(premier.racine, 'Voir les résultats'));
      const partieFinie = sessionEnregistree(premier.stockage);
      premier.fixture.destroy();
      TestBed.resetTestingModule();

      const second = await monter(partieFinie);

      expect(texte(second.racine, 'titre-fin')).toBe('Alice et David gagnent la partie');
      expect(second.sons).toEqual([]);
    });

    it('ne sonne pas le signal de fin en passant à la manche suivante', async () => {
      const montage = await monter(aLaRevelation());
      await toucher(montage, bouton(montage.racine, 'Manche suivante'));

      expect(texte(montage.racine, 'manche')).toBe('Manche 2 sur 3');
      expect(montage.sons).toEqual([]);
    });

    it('rejoue avec les mêmes joueurs, sans toucher au classement', async () => {
      const montage = await monter(aLaDerniereRevelation());
      await toucher(montage, bouton(montage.racine, 'Voir les résultats'));
      await toucher(montage, bouton(montage.racine, 'Rejouer'));

      expect(titre(montage.racine)).toBe('Passe le téléphone à Alice');
      expect(texte(montage.racine, 'manche')).toBe('Manche 1 sur 3');
      expect(TestBed.inject(ScoresService).classement()).toHaveLength(4);
    });

    it('ignore « Retour à l’accueil » touché aussitôt après « Voir les résultats »', async () => {
      const montage = await monter(aLaDerniereRevelation());
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      await toucher(montage, bouton(montage.racine, 'Voir les résultats'));

      // Le second toucher d'un double toucher tombe sur le bouton du dessous, au même instant.
      bouton(montage.racine, 'Retour à l’accueil').click();
      await montage.fixture.whenStable();

      expect(texte(montage.racine, 'titre-fin')).toBe('Alice et David gagnent la partie');
      expect(naviguer).not.toHaveBeenCalled();
      expect(sessionEnregistree(montage.stockage).etape.phase).toBe('fin');

      await toucher(montage, bouton(montage.racine, 'Retour à l’accueil'));

      expect(naviguer).toHaveBeenCalledWith(['/']);
      expect(() => sessionEnregistree(montage.stockage)).toThrow('Aucune session enregistrée');
    });
  });

  describe('reprise et abandon', () => {
    it('reprend la partie à la même question après un rechargement', async () => {
      let session = commencerLeQuiz(auQuiz());
      for (let rang = 0; rang < 5; rang++) {
        session = repondre(session, 0);
      }
      session = repondre(repondre(commencerLeQuiz(session), 1), 1);
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_SESSION_COMPLICE, session);

      const { racine } = await monter(null, { stockage });

      expect(texte(racine, 'numero-question')).toBe('Question 3 sur 5');
      expect(texte(racine, 'joueur-quiz')).toBe('Bruno');
    });

    it('abandonne la partie après confirmation et revient à l’accueil', async () => {
      const montage = await monter(auQuiz());
      const naviguer = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

      await toucher(montage, bouton(montage.racine, 'Abandonner la partie'));
      const dialogue = montage.racine.querySelector('dialog') as HTMLDialogElement;
      const confirmer = Array.from(dialogue.querySelectorAll('button')).find(
        (candidat) => propre(candidat.textContent) === 'Abandonner la partie',
      );
      await toucher(montage, confirmer as HTMLButtonElement);

      expect(montage.store.session()).toBeNull();
      expect(montage.stockage.lire(CLE_SESSION_COMPLICE, null, estSessionComplice)).toBeNull();
      expect(naviguer).toHaveBeenCalledWith(['/']);
    });
  });
});
