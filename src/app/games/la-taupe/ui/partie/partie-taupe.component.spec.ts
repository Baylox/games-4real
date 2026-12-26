import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HistoriqueService } from '../../../../core/historique/historique.service';
import { HORLOGE } from '../../../../core/horloge.token';
import { HORLOGE_MONOTONE } from '../../../../core/horloge-monotone.token';
import { ScoresService } from '../../../../core/scores/scores.service';
import { SonService } from '../../../../core/son/son.service';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { DELAI_ENTRE_DEUX_TOUCHERS } from '../../../../core/toucher/toucher';
import { VeilleService } from '../../../../core/veille/veille.service';
import { VibrationService } from '../../../../core/vibration/vibration.service';
import { CLE_SESSION_TAUPE } from '../../session/cles';
import { demarrerSession } from '../../session/session';
import type { SessionTaupe } from '../../session/types';
import { estSessionTaupe } from '../../session/validation';
import { SessionTaupeStore } from '../session-taupe.store';
import { PartieTaupeComponent } from './partie-taupe.component';

const MURALE = 1_700_000_000_000;
const QUATRE = ['Léa', 'Bruno', 'Tom', 'Chloé'];

let ecoule = 0;
/** Les appels au service qui garde l'écran allumé, dans l'ordre. */
let veille: string[] = [];

/** Tom est la taupe, en troisième place. */
const nouvelle = (prenoms: readonly string[] = QUATRE): SessionTaupe =>
  demarrerSession({ prenoms, minutes: 5 }, () => 0.5, MURALE);

interface Montage {
  readonly fixture: ComponentFixture<PartieTaupeComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
}

async function monter(session: SessionTaupe): Promise<Montage> {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_SESSION_TAUPE, session);
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: StockageService, useValue: stockage },
      { provide: HORLOGE, useValue: () => MURALE + ecoule },
      { provide: HORLOGE_MONOTONE, useValue: () => 1_000 + ecoule },
      { provide: SonService, useValue: { disponible: true, jouer: () => undefined } },
      { provide: VibrationService, useValue: { disponible: true, vibrer: () => undefined } },
      {
        provide: VeilleService,
        useValue: {
          activer: () => void veille.push('activer'),
          desactiver: () => void veille.push('desactiver'),
        },
      },
      SessionTaupeStore,
    ],
  });
  const fixture = TestBed.createComponent(PartieTaupeComponent);
  await fixture.whenStable();
  return { fixture, racine: fixture.nativeElement as HTMLElement, stockage };
}

async function attendre({ fixture }: Montage, millisecondes: number): Promise<void> {
  ecoule += millisecondes;
  await vi.advanceTimersByTimeAsync(millisecondes);
  await fixture.whenStable();
}

/** La page se recharge d'un coup : la session reste telle qu'au dernier geste. */
async function recharger({ stockage }: Montage): Promise<Montage> {
  return monter(stockage.lire(CLE_SESSION_TAUPE, nouvelle(), estSessionTaupe));
}

const sessionEnregistree = ({ stockage }: Montage): SessionTaupe =>
  stockage.lire(CLE_SESSION_TAUPE, nouvelle(), estSessionTaupe);

const parId = ({ racine }: Montage, id: string): HTMLElement | null =>
  racine.querySelector(`[data-testid="${id}"]`);
const titre = ({ racine }: Montage): string => racine.querySelector('h1')?.textContent.trim() ?? '';

/** Touche le bouton visible qui porte ce libellé, une seconde après le geste d'avant. */
async function toucher(montage: Montage, libelle: string): Promise<void> {
  await attendre(montage, 1_000);
  const bouton = [...montage.racine.querySelectorAll('button')].find(
    (candidat) => candidat.textContent.replace(/\s+/g, ' ').trim() === libelle,
  );
  if (bouton === undefined) {
    throw new Error(`Pas de bouton « ${libelle} » : ${montage.racine.textContent}`);
  }
  bouton.click();
  await montage.fixture.whenStable();
}

async function toucherLaMoitie(montage: Montage, camp: 'blancs' | 'noirs'): Promise<void> {
  await attendre(montage, 1_000);
  parId(montage, `moitie-${camp}`)!.click();
  await montage.fixture.whenStable();
}

/** Le joueur maintient le bouton sous la carte, un peu après l'arrivée de l'écran. */
async function lireLeRole(montage: Montage): Promise<string> {
  ecoule += 1_000;
  const bouton = parId(montage, 'bouton-mot')!;
  bouton.dispatchEvent(new Event('pointerdown'));
  await montage.fixture.whenStable();
  const role = parId(montage, 'role')?.textContent.trim() ?? '';
  bouton.dispatchEvent(new Event('pointerup'));
  await montage.fixture.whenStable();
  return role;
}

async function lireLesRoles(montage: Montage): Promise<string[]> {
  const roles: string[] = [];
  for (const suite of [
    'Joueur suivant',
    'Joueur suivant',
    'Joueur suivant',
    'Tout le monde a lu',
  ]) {
    roles.push(await lireLeRole(montage));
    await toucher(montage, suite);
  }
  return roles;
}

/** « Fin de partie » : mat des noirs, Bruno et Chloé. */
async function matDesNoirs(montage: Montage): Promise<void> {
  await toucher(montage, 'Fin de partie');
  await toucher(montage, 'Bruno et Chloé');
}

async function voterContre(montage: Montage, prenom: string): Promise<void> {
  await toucher(montage, prenom);
  await toucher(montage, `Voter contre ${prenom}`);
}

describe('PartieTaupeComponent', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    ecoule = 0;
    veille = [];
  });
  afterEach(() => vi.useRealTimers());

  it('ne met le rôle dans la page que pendant l’appui, et l’exige avant de passer', async () => {
    const montage = await monter(nouvelle());
    expect(titre(montage)).toBe('Passe le téléphone à Léa');
    const suivant = [...montage.racine.querySelectorAll('button')].find((bouton) =>
      bouton.textContent.includes('Joueur suivant'),
    )!;
    expect(suivant.disabled).toBe(true);
    expect(parId(montage, 'role')).toBeNull();
    expect(await lireLeRole(montage)).toBe('Tu joues loyal');
    expect(parId(montage, 'role')).toBeNull();
    expect(montage.racine.textContent).not.toContain('loyal');
    expect(suivant.disabled).toBe(false);
  });

  it('montre le même écran à la taupe et aux autres, carte fermée comme ouverte, aux mots près', async () => {
    const montage = await monter(nouvelle());
    const empreinte = async (): Promise<string> => {
      ecoule += 1_000;
      const bouton = parId(montage, 'bouton-mot')!;
      bouton.dispatchEvent(new Event('pointerdown'));
      await montage.fixture.whenStable();
      const html = montage.racine.innerHTML
        .replace(/<!--.*?-->/g, '')
        .replace(/data-teinte="\w+"|tabindex="-1"/g, '')
        .replace(/ +/g, ' ')
        .replace(/ >/g, '>')
        .replace(/Léa|Bruno|Tom|Chloé/g, 'X')
        .replace('Tu es la taupe', 'ROLE')
        .replace('Tu joues loyal', 'ROLE')
        .replace('Fais perdre ton camp sans te trahir.', 'CONSIGNE')
        .replace('Fais gagner ton camp, ouvre l’œil.', 'CONSIGNE');
      bouton.dispatchEvent(new Event('pointerup'));
      await montage.fixture.whenStable();
      return html;
    };
    const lea = await empreinte();
    await toucher(montage, 'Joueur suivant');
    const bruno = await empreinte();
    await toucher(montage, 'Joueur suivant');
    const tom = await empreinte();
    expect(bruno).toBe(lea);
    expect(tom).toBe(bruno);
  });

  it('dit à qui de jouer, quatre joueurs à tour de rôle', async () => {
    const montage = await monter(nouvelle());
    expect(await lireLesRoles(montage)).toEqual([
      'Tu joues loyal',
      'Tu joues loyal',
      'Tu es la taupe',
      'Tu joues loyal',
    ]);
    await toucher(montage, 'Commencer');
    const auTrait: string[] = [];
    for (const camp of ['blancs', 'noirs', 'blancs', 'noirs', 'blancs'] as const) {
      const moitie = parId(montage, `moitie-${camp}`)!;
      expect(moitie.dataset['auTrait']).toBe('true');
      auTrait.push(moitie.querySelector('.moitie__prenom')!.textContent.trim());
      await toucherLaMoitie(montage, camp);
    }
    expect(auTrait).toEqual(['Léa', 'Bruno', 'Tom', 'Chloé', 'Léa']);
    expect(parId(montage, 'complement-noirs')!.textContent).toContain('Ensuite\u00a0: Chloé');
  });

  it('laisse la taupe s’échapper à égalité, sans points ni ligne d’historique', async () => {
    const montage = await monter(nouvelle());
    await lireLesRoles(montage);
    await toucher(montage, 'Commencer');
    await matDesNoirs(montage);
    expect(titre(montage)).toBe('Léa et Tom passent en jugement');
    expect(parId(montage, 'debat')!.textContent).toContain('2:00');
    await toucher(montage, 'Passer au vote');
    expect(titre(montage)).toBe('Passe le téléphone à Bruno');
    await voterContre(montage, 'Léa');
    expect(titre(montage)).toBe('Passe le téléphone à Chloé');
    await voterContre(montage, 'Tom');
    expect(titre(montage)).toBe('Tout le monde a voté');
    expect(montage.racine.textContent).not.toMatch(/Tom|Léa/);
    await toucher(montage, 'Révéler la taupe');
    expect(titre(montage)).toBe('La taupe était Tom');
    expect(parId(montage, 'bilan-fin')!.textContent).toContain('Pas démasquée, avec 1 voix sur 2');
    const gagnants = [...montage.racine.querySelectorAll('[data-gagne="true"]')];
    expect(gagnants).toHaveLength(1);
    expect(gagnants[0].textContent).toContain('Tom');
    expect(TestBed.inject(ScoresService).classement()).toEqual([]);
    expect(TestBed.inject(HistoriqueService).parties()).toEqual([]);
    await toucher(montage, 'Rejouer');
    expect(titre(montage)).toBe('Passe le téléphone à Léa');
  });

  it('un double toucher sur « Rejouer » n’ouvre pas le rôle du premier joueur', async () => {
    const montage = await monter(nouvelle());
    await lireLesRoles(montage);
    await toucher(montage, 'Commencer');
    await matDesNoirs(montage);
    await toucher(montage, 'Passer au vote');
    await voterContre(montage, 'Léa');
    await voterContre(montage, 'Tom');
    await toucher(montage, 'Révéler la taupe');
    const vibrer = vi.spyOn(TestBed.inject(VibrationService), 'vibrer');
    await toucher(montage, 'Rejouer');
    expect(titre(montage)).toBe('Passe le téléphone à Léa');

    const appui = parId(montage, 'bouton-mot')!;
    const suivant = (): HTMLButtonElement =>
      [...montage.racine.querySelectorAll('button')].find((bouton) =>
        bouton.textContent.includes('Joueur suivant'),
      )!;
    appui.dispatchEvent(new Event('pointerdown'));
    await montage.fixture.whenStable();

    expect(parId(montage, 'role')).toBeNull();
    expect(vibrer).not.toHaveBeenCalled();
    appui.dispatchEvent(new Event('pointerup'));
    await montage.fixture.whenStable();
    expect(suivant().disabled).toBe(true);

    ecoule += DELAI_ENTRE_DEUX_TOUCHERS;
    appui.dispatchEvent(new Event('pointerdown'));
    await montage.fixture.whenStable();

    expect(parId(montage, 'role')).not.toBeNull();
    expect(vibrer).toHaveBeenCalledTimes(1);
    appui.dispatchEvent(new Event('pointerup'));
    await montage.fixture.whenStable();
    expect(suivant().disabled).toBe(false);
  });

  it('juge un camp à court de temps', async () => {
    const montage = await monter(nouvelle());
    await lireLesRoles(montage);
    await toucher(montage, 'Commencer');
    ecoule += 5 * 60_000;
    await attendre(montage, 200);
    expect(titre(montage)).toBe('Léa et Tom passent en jugement');
    expect(montage.racine.textContent).toContain('Les blancs n’ont plus de temps');
    expect(montage.racine.textContent).not.toContain('Reprendre la partie');
  });

  it('laisse un juré interroger, pendule arrêtée', async () => {
    const montage = await monter(nouvelle([...QUATRE, 'Emma']));
    await lireLesRoles(montage);
    await toucher(montage, 'Commencer');
    await toucher(montage, 'Un juré interroge');
    expect(titre(montage)).toBe('Quel juré interroge\u00a0?');
    await toucher(montage, 'Emma 2 questions');
    expect(titre(montage)).toBe('Emma a la parole');
    await attendre(montage, 60_000);
    await toucher(montage, 'Reprendre, à Léa de jouer');
    expect(parId(montage, 'temps-blancs')!.textContent).toBe('4:59');
  });

  it('ne propose pas d’interroger à quatre', async () => {
    const montage = await monter(nouvelle());
    await lireLesRoles(montage);
    await toucher(montage, 'Commencer');
    expect(montage.racine.textContent).not.toContain('juré');
  });

  it('ignore le second toucher d’un double toucher sur « Fin de partie »', async () => {
    const montage = await monter(nouvelle());
    await lireLesRoles(montage);
    await toucher(montage, 'Commencer');
    await toucher(montage, 'Fin de partie');
    await attendre(montage, 200);
    const bouton = [...montage.racine.querySelectorAll('button')].find(
      (candidat) => candidat.textContent.replace(/\s+/g, ' ').trim() === 'Bruno et Chloé',
    )!;
    bouton.click();
    await montage.fixture.whenStable();
    expect(titre(montage)).toBe('Fin de partie');
    await toucher(montage, 'Bruno et Chloé');
    expect(titre(montage)).toBe('Léa et Tom passent en jugement');
  });

  it('annule une fin déclarée par erreur, nulle comprise', async () => {
    const montage = await monter(nouvelle());
    await lireLesRoles(montage);
    await toucher(montage, 'Commencer');
    await matDesNoirs(montage);
    await toucher(montage, 'Erreur ? Reprendre la partie');
    await toucher(montage, 'Fin de partie');
    await toucher(montage, 'Nulle');
    expect(titre(montage)).toBe('Partie nulle');
    await toucher(montage, 'Erreur ? Reprendre la partie');
    expect(montage.racine.textContent).toContain('Pause');
  });

  it('se reprend après un rechargement, pendule en pause et vote en cours, sans rien trahir', async () => {
    const avant = await monter(nouvelle());
    await lireLesRoles(avant);
    await toucher(avant, 'Commencer');
    ecoule += 30_000;
    const pendule = await recharger(avant);
    expect(parId(pendule, 'consigne-pendule')!.textContent).toContain('rechargée');
    expect(parId(pendule, 'temps-blancs')!.textContent).toBe('4:30');
    await matDesNoirs(pendule);
    await toucher(pendule, 'Passer au vote');
    await voterContre(pendule, 'Tom');
    const vote = await recharger(pendule);
    expect(titre(vote)).toBe('Passe le téléphone à Chloé');
    expect(vote.racine.textContent).not.toMatch(/voix|taupe était/);
  });

  it('met la partie en pause quand on quitte l’écran en plein tour', async () => {
    const montage = await monter(nouvelle());
    await lireLesRoles(montage);
    await toucher(montage, 'Commencer');
    await attendre(montage, 3_000);

    montage.fixture.destroy();

    const session = sessionEnregistree(montage);
    expect(session.etape).toEqual({ phase: 'pause', coup: 0, apresRechargement: false });
    expect(session.restants).toEqual([5 * 60_000 - 3_000, 5 * 60_000]);
    expect(session.tempsPris).toEqual([3_000, 0, 0, 0]);
  });

  it('constate la chute en quittant l’écran si le temps est tombé', async () => {
    const montage = await monter(nouvelle());
    await lireLesRoles(montage);
    await toucher(montage, 'Commencer');
    ecoule += 5 * 60_000;

    montage.fixture.destroy();

    const { etape } = sessionEnregistree(montage);
    expect(etape.phase).toBe('jugement');
    expect(etape.phase === 'jugement' && etape.issue).toEqual({ comment: 'temps', battu: 0 });
  });

  it('garde l’écran allumé pendant la partie, et le rend en partant', async () => {
    const montage = await monter(nouvelle());
    expect(veille).toEqual(['activer']);

    montage.fixture.destroy();

    expect(veille).toEqual(['activer', 'desactiver']);
  });
});
