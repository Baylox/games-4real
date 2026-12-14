import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { ALEA } from '../../../../core/alea.token';
import { creerStockageEnMemoire } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import type { Alea, Configuration } from '../../domaine/types';
import { CLE_SESSION_INTRUS } from '../../session/cles';
import { DONNEES_INTRUS } from '../../session/donnees';
import {
  continuerApresRevelation,
  demarrerSession,
  eliminer,
  passerAuJoueurSuivant,
  passerAuVote,
  voirMot,
} from '../../session/session';
import type { SessionIntrus } from '../../session/types';
import { SessionIntrusStore } from '../session-intrus.store';
import { PartieIntrusComponent } from './partie-intrus.component';

function alea(graine: number): Alea {
  let etat = graine;
  return () => {
    etat = (etat * 16807) % 2147483647;
    return (etat - 1) / 2147483646;
  };
}

const CONFIGURATION: Configuration = {
  prenoms: ['Alice', 'Bruno', 'Chloé', 'David', 'Emma'],
  nombreIntrus: 1,
  joueurSansMot: false,
  categories: DONNEES_INTRUS.categories.map((categorie) => categorie.id),
};

function nouvelleSession(graine = 1): SessionIntrus {
  return demarrerSession(CONFIGURATION, DONNEES_INTRUS, [], alea(graine));
}

function auTourDe(session: SessionIntrus, joueur: number): SessionIntrus {
  return { ...session, etape: { phase: 'distribution', joueur, motVu: false } };
}

function enVote(session: SessionIntrus): SessionIntrus {
  let courante = session;
  while (courante.etape.phase === 'distribution') {
    courante = passerAuJoueurSuivant(voirMot(courante), alea(2));
  }
  return passerAuVote(courante);
}

function idDeRole(session: SessionIntrus, role: 'civil' | 'intrus'): number {
  const joueur = session.partie.joueurs.find((j) => j.role === role && !j.elimine);
  if (joueur === undefined) {
    throw new Error(`Aucun ${role} en jeu`);
  }
  return joueur.id;
}

interface Montage {
  readonly fixture: ComponentFixture<PartieIntrusComponent>;
  readonly racine: HTMLElement;
  readonly store: SessionIntrusStore;
}

async function monter(session: SessionIntrus): Promise<Montage> {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_SESSION_INTRUS, session);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: StockageService, useValue: stockage },
      { provide: ALEA, useValue: alea(3) },
      SessionIntrusStore,
    ],
  });
  const fixture = TestBed.createComponent(PartieIntrusComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return {
    fixture,
    racine: fixture.nativeElement as HTMLElement,
    store: TestBed.inject(SessionIntrusStore),
  };
}

function element<T extends HTMLElement>(racine: HTMLElement, testId: string): T {
  const trouve = racine.querySelector<T>(`[data-testid="${testId}"]`);
  if (trouve === null) {
    throw new Error(`Élément ${testId} introuvable`);
  }
  return trouve;
}

function bouton(racine: HTMLElement, libelle: string): HTMLButtonElement {
  const trouve = Array.from(racine.querySelectorAll('button')).find(
    (candidat) => candidat.textContent?.trim() === libelle,
  );
  if (trouve === undefined) {
    throw new Error(`Bouton « ${libelle} » introuvable`);
  }
  return trouve;
}

async function declencher(montage: Montage, cible: HTMLElement, type: string): Promise<void> {
  cible.dispatchEvent(new Event(type, { bubbles: true }));
  await montage.fixture.whenStable();
}

describe('PartieIntrusComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  describe('distribution', () => {
    it('n’affiche le mot que pendant l’appui, et le retire du DOM dès le relâchement', async () => {
      const session = nouvelleSession();
      const mot = session.partie.joueurs[0].mot ?? '';
      const montage = await monter(session);
      const { racine } = montage;
      const zone = element(racine, 'zone-mot');

      for (const relachement of ['pointerup', 'pointercancel', 'pointerleave']) {
        expect(racine.querySelector('[data-testid="mot"]')).toBeNull();
        expect(racine.textContent).not.toContain(mot);

        await declencher(montage, zone, 'pointerdown');
        expect(element(racine, 'mot').textContent?.trim()).toBe(mot);

        await declencher(montage, zone, relachement);
        expect(racine.querySelector('[data-testid="mot"]')).toBeNull();
        expect(racine.textContent).not.toContain(mot);
      }
    });

    it('montre aussi le mot tant qu’Espace est maintenu au clavier', async () => {
      const session = nouvelleSession();
      const montage = await monter(session);
      const zone = element(montage.racine, 'zone-mot');

      zone.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
      await montage.fixture.whenStable();
      expect(element(montage.racine, 'mot').textContent?.trim()).toBe(
        session.partie.joueurs[0].mot,
      );

      zone.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
      await montage.fixture.whenStable();
      expect(montage.racine.querySelector('[data-testid="mot"]')).toBeNull();
    });

    it('n’active « Joueur suivant » qu’après avoir vu son mot', async () => {
      const montage = await monter(nouvelleSession());
      expect(bouton(montage.racine, 'Joueur suivant').disabled).toBe(true);

      const zone = element(montage.racine, 'zone-mot');
      await declencher(montage, zone, 'pointerdown');
      await declencher(montage, zone, 'pointerup');

      expect(bouton(montage.racine, 'Joueur suivant').disabled).toBe(false);
      bouton(montage.racine, 'Joueur suivant').click();
      await montage.fixture.whenStable();
      expect(montage.racine.querySelector('h1')?.textContent).toContain('Bruno');
    });

    it('affiche exactement le même écran à un civil et à un intrus, hormis le mot', async () => {
      let session = nouvelleSession();
      for (let graine = 2; idDeRole(session, 'intrus') === 4; graine++) {
        session = nouvelleSession(graine);
      }
      const civil = session.partie.joueurs.find((j) => j.role === 'civil' && j.id < 4);
      const intrus = session.partie.joueurs[idDeRole(session, 'intrus')];
      const rendus: string[] = [];
      for (const joueur of [civil, intrus]) {
        const montage = await monter(auTourDe(session, joueur?.id ?? -1));
        await declencher(montage, element(montage.racine, 'zone-mot'), 'pointerdown');
        const ecran = montage.racine.querySelector('app-distribution')?.innerHTML ?? '';
        rendus.push(
          ecran
            .replaceAll(joueur?.prenom ?? '', 'PRENOM')
            .replaceAll(joueur?.mot ?? '', 'MOT')
            .replace(/--lettres:\s*\d+/, '--lettres: N'),
        );
        TestBed.resetTestingModule();
      }
      expect(rendus[0]).toContain('MOT');
      expect(rendus[0]).toBe(rendus[1]);
    });
  });

  describe('vote', () => {
    it('ne propose que les joueurs encore en jeu et demande une confirmation', async () => {
      const premierVote = enVote(nouvelleSession());
      const idCivil = idDeRole(premierVote, 'civil');
      const elimine = premierVote.partie.joueurs[idCivil].prenom;
      const secondVote = passerAuVote(
        continuerApresRevelation(eliminer(premierVote, idCivil), alea(4)),
      );
      const montage = await monter(secondVote);

      const choix = Array.from(montage.racine.querySelectorAll('[data-testid="choix-vote"]'));
      const proposes = choix.map((candidat) => candidat.textContent?.trim());
      expect(proposes).toHaveLength(4);
      expect(proposes).not.toContain(elimine);

      const cible = choix[0] as HTMLButtonElement;
      const prenomCible = cible.textContent?.trim() ?? '';
      cible.click();
      await montage.fixture.whenStable();
      expect(montage.store.session()?.etape.phase).toBe('vote');

      bouton(montage.racine, `Éliminer ${prenomCible}`).click();
      await montage.fixture.whenStable();
      expect(montage.store.session()?.etape.phase).toBe('revelation');
    });
  });

  describe('fin', () => {
    it('affiche le camp gagnant, les deux mots et les points de chaque joueur', async () => {
      const vote = enVote(nouvelleSession());
      const fin = continuerApresRevelation(eliminer(vote, idDeRole(vote, 'intrus')), alea(5));
      const montage = await monter(fin);
      const { racine } = montage;

      expect(element(racine, 'titre-fin').textContent?.trim()).toBe('Les civils gagnent');
      expect(element(racine, 'mot-civils').textContent).toContain(fin.partie.paire.motCivil);
      expect(element(racine, 'mot-intrus').textContent).toContain(fin.partie.paire.motIntrus);

      const lignes = Array.from(racine.querySelectorAll('[data-testid="resultat-joueur"]'));
      expect(lignes).toHaveLength(5);
      for (const joueur of fin.partie.joueurs) {
        const ligne = lignes.find((candidat) => candidat.textContent?.includes(joueur.prenom));
        expect(ligne?.textContent).toContain(joueur.role === 'civil' ? '+2 points' : '0 point');
      }
    });
  });
});
