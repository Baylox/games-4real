import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ALEA } from '../../../../core/alea.token';
import { CLE_HISTORIQUE, estHistorique } from '../../../../core/historique/historique';
import { HORLOGE } from '../../../../core/horloge.token';
import { ScoresService } from '../../../../core/scores/scores.service';
import { creerStockageEnMemoire, type Stockage } from '../../../../core/stockage/stockage';
import { StockageService } from '../../../../core/stockage/stockage.service';
import { VeilleService } from '../../../../core/veille/veille.service';
import {
  accuserTous,
  avecLesContrats,
  demarrer,
  distribuer,
  jouerLesPlis,
  MAINTENANT,
  mancheRacontee,
  partieFinie,
} from '../../session/aides-test';
import { CLE_SESSION_FILOUS } from '../../session/cles';
import {
  commencerLaManche,
  commencerLesPlis,
  confirmerLeCompte,
  mancheEnCours,
  ouvrirLesAccusations,
  verdictSuivant,
} from '../../session/session';
import type { SessionFilous } from '../../session/types';
import { SessionFilousStore } from '../session-filous.store';
import { PartieFilousComponent } from './partie-filous.component';

interface Montage {
  readonly fixture: ComponentFixture<PartieFilousComponent>;
  readonly racine: HTMLElement;
  readonly stockage: Stockage;
  /** Avance l'horloge simulée, d'une seconde par défaut. */
  readonly attendre: (millisecondes?: number) => void;
}

async function monter(session: SessionFilous): Promise<Montage> {
  const stockage = creerStockageEnMemoire();
  stockage.ecrire(CLE_SESSION_FILOUS, session);
  let maintenant = MAINTENANT;
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: StockageService, useValue: stockage },
      { provide: ALEA, useValue: () => 0.4 },
      { provide: HORLOGE, useValue: () => maintenant },
      {
        provide: VeilleService,
        useValue: { activer: () => undefined, desactiver: () => undefined },
      },
      SessionFilousStore,
    ],
  });
  const fixture = TestBed.createComponent(PartieFilousComponent);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return {
    fixture,
    racine: fixture.nativeElement as HTMLElement,
    stockage,
    attendre: (millisecondes = 1_000) => {
      maintenant += millisecondes;
    },
  };
}

const propre = (texte: string | null | undefined): string =>
  texte?.replace(/\s+/g, ' ').trim() ?? '';

const titre = (racine: HTMLElement): string => propre(racine.querySelector('h1')?.textContent);

const elements = (racine: HTMLElement, testId: string): HTMLElement[] =>
  Array.from(racine.querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`));

function bouton(racine: HTMLElement, libelle: string): HTMLButtonElement {
  const trouve = Array.from(racine.querySelectorAll('button')).find((element) =>
    propre(element.textContent).startsWith(libelle),
  );
  if (trouve === undefined) {
    throw new Error(`Pas de bouton « ${libelle} »`);
  }
  return trouve;
}

async function toucher({ fixture, racine, attendre }: Montage, libelle: string): Promise<void> {
  attendre();
  bouton(racine, libelle).click();
  await fixture.whenStable();
}

const enregistree = (montage: Montage): SessionFilous =>
  montage.stockage.lire(
    CLE_SESSION_FILOUS,
    null as unknown as SessionFilous,
    (valeur): valeur is SessionFilous => typeof valeur === 'object',
  );

const auChoix = (): SessionFilous => commencerLaManche(avecLesContrats(demarrer()));
const aLAccusation = (): SessionFilous => ouvrirLesAccusations(confirmerLeCompte(jouerLesPlis()));

describe('PartieFilousComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('ne montre les deux contrats qu’à la demande, et n’en garde un qu’après un choix', async () => {
    const montage = await monter(auChoix());
    const { racine } = montage;
    expect(titre(racine)).toBe('Passe le téléphone à Alice');
    expect(racine.textContent).not.toContain('Le doublé');

    await toucher(montage, 'C’est moi');
    expect(titre(racine)).toBe('Choisis ton contrat');
    expect(elements(racine, 'offre').map((offre) => propre(offre.textContent))).toEqual([
      'Le doublé Ramasse deux plis de suite.',
      'Le jumeau Ramasse au moins un pli, et autant qu’un autre joueur.',
    ]);
    expect(bouton(racine, 'Garder ce contrat').disabled).toBe(true);

    await toucher(montage, 'Le doublé');
    await toucher(montage, 'Garder ce contrat');
    expect(titre(racine)).toBe('Passe le téléphone à Bruno');
    expect(racine.textContent).not.toContain('Le doublé');
    expect(mancheEnCours(enregistree(montage)).contrats[0]).toBe('double');
  });

  it('nomme le voisin dans un contrat secret', async () => {
    const montage = await monter(
      commencerLaManche(avecLesContrats(demarrer(), ['suiveur', 'genereux', 'discret', 'dernier'])),
    );
    await toucher(montage, 'C’est moi');
    expect(montage.racine.textContent).toContain('Ramasse moins de plis que Bruno.');
  });

  it('ignore un second toucher qui suit de trop près', async () => {
    const montage = await monter(commencerLesPlis(distribuer()));
    montage.attendre();
    bouton(montage.racine, 'Alice').click();
    await montage.fixture.whenStable();
    bouton(montage.racine, 'Alice').click();
    await montage.fixture.whenStable();
    expect(mancheEnCours(enregistree(montage)).plis).toEqual([0]);
  });

  it('ne dévoile pas les contrats du suivant sur un double toucher de « Garder ce contrat »', async () => {
    const montage = await monter(auChoix());
    const { fixture, racine } = montage;
    await toucher(montage, 'C’est moi');
    await toucher(montage, 'Le doublé');
    await toucher(montage, 'Garder ce contrat');
    bouton(racine, 'C’est moi').click();
    await fixture.whenStable();
    expect(titre(racine)).toBe('Passe le téléphone à Bruno');
    expect(elements(racine, 'offre')).toEqual([]);

    await toucher(montage, 'C’est moi');
    expect(titre(racine)).toBe('Choisis ton contrat');
  });

  it('n’ouvre pas l’accusation du suivant sur un double toucher de « Accuser »', async () => {
    const montage = await monter(aLAccusation());
    const { fixture, racine } = montage;
    await toucher(montage, 'C’est moi');
    await toucher(montage, 'David');
    await toucher(montage, 'Le dernier');
    await toucher(montage, 'Accuser');
    bouton(racine, 'C’est moi').click();
    await fixture.whenStable();
    expect(titre(racine)).toBe('Passe le téléphone à Bruno');
    expect(elements(racine, 'cible')).toEqual([]);

    await toucher(montage, 'C’est moi');
    expect(titre(racine)).toBe('Qui accuses-tu ?');
  });

  it('note les plis d’un toucher, et annule le dernier', async () => {
    const montage = await monter(commencerLesPlis(distribuer()));
    const { racine } = montage;
    expect(titre(racine)).toBe('Pli 1 sur 6');
    expect(bouton(racine, 'Annuler le dernier pli').disabled).toBe(true);

    await toucher(montage, 'Chloé');
    expect(titre(racine)).toBe('Pli 2 sur 6');
    expect(propre(elements(racine, 'dernier-pli')[0].textContent)).toBe('Pli 1 : Chloé.');
    await toucher(montage, 'Annuler le dernier pli');
    expect(titre(racine)).toBe('Pli 1 sur 6');
  });

  it('corrige un pli depuis le compte', async () => {
    const montage = await monter(jouerLesPlis());
    const { racine } = montage;
    expect(titre(racine)).toBe('Vérifiez les plis');
    expect(elements(racine, 'compte').map((ligne) => propre(ligne.textContent))).toEqual([
      'Alice 2 plis',
      'Bruno 1 pli',
      'Chloé 1 pli',
      'David 2 plis',
    ]);
    await toucher(montage, 'Pli 3');
    expect(propre(elements(racine, 'question-correction')[0].textContent)).toBe(
      'Qui a ramassé le pli 3 ?',
    );
    elements(racine, 'corriger')[1].click();
    await montage.fixture.whenStable();
    expect(mancheEnCours(enregistree(montage)).plis).toEqual([0, 0, 1, 2, 1, 3]);
    expect(propre(elements(racine, 'compte')[1].textContent)).toBe('Bruno 2 plis');
  });

  it('laisse relire son contrat, et le referme', async () => {
    const montage = await monter(distribuer());
    const { racine } = montage;
    await toucher(montage, 'Relire mon contrat');
    expect(racine.textContent).not.toContain('Ramasse le dernier pli.');
    await toucher(montage, 'David');
    expect(elements(racine, 'contrat-relu')).toHaveLength(0);
    await toucher(montage, 'Voir mon contrat');
    expect(propre(elements(racine, 'contrat-relu')[0].textContent)).toContain(
      'Le dernier Ramasse le dernier pli.',
    );
    await toucher(montage, 'Cacher mon contrat');
    expect(elements(racine, 'contrat-relu')).toHaveLength(0);
  });

  it('ne dévoile pas le contrat sur un double toucher du prénom', async () => {
    const montage = await monter(distribuer());
    const { fixture, racine, attendre } = montage;
    await toucher(montage, 'Relire mon contrat');
    await toucher(montage, 'David');
    attendre(100);
    bouton(racine, 'Voir mon contrat').click();
    await fixture.whenStable();
    expect(elements(racine, 'contrat-relu')).toHaveLength(0);

    attendre(500);
    bouton(racine, 'Voir mon contrat').click();
    await fixture.whenStable();
    expect(elements(racine, 'contrat-relu')).toHaveLength(1);
  });

  it('au clavier, le focus suit chaque étape de la relecture', async () => {
    const montage = await monter(distribuer());
    const { racine } = montage;
    await toucher(montage, 'Relire mon contrat');
    bouton(racine, 'David').focus();
    await toucher(montage, 'David');
    expect(document.activeElement).toBe(bouton(racine, 'Voir mon contrat'));

    await toucher(montage, 'Voir mon contrat');
    expect(document.activeElement).toBe(elements(racine, 'contrat-relu')[0]);
  });

  it('accuse un seul joueur, d’un contrat que les plis permettent', async () => {
    const montage = await monter(aLAccusation());
    const { racine } = montage;
    expect(titre(racine)).toBe('Passe le téléphone à Alice');
    await toucher(montage, 'C’est moi');
    expect(titre(racine)).toBe('Qui accuses-tu ?');
    expect(elements(racine, 'cible').map((cible) => propre(cible.textContent))).toEqual([
      'Bruno 1 pli Aucune manche réussie',
      'Chloé 1 pli Aucune manche réussie',
      'David 2 plis Aucune manche réussie',
    ]);
    await toucher(montage, 'Chloé');
    expect(titre(racine)).toBe('Quel est le contrat de Chloé ?');
    expect(elements(racine, 'accusation').map((choix) => propre(choix.textContent))).toEqual([
      'Le discret 0 ou 1 pli',
      'Le suiveur Moins de plis que David',
      'Le généreux David a au moins 2 plis',
      'Le jumeau Au moins un pli, autant qu’un autre',
    ]);

    await toucher(montage, 'Changer de joueur');
    await toucher(montage, 'David');
    expect(bouton(racine, 'Accuser').disabled).toBe(true);
    await toucher(montage, 'Le dernier');
    await toucher(montage, 'Accuser');
    expect(titre(racine)).toBe('Passe le téléphone à Bruno');
    expect(mancheEnCours(enregistree(montage)).accusations[0]).toEqual({
      cible: 3,
      contrat: 'dernier',
    });
  });

  it('dévoile les contrats un par un, puis le bilan', async () => {
    const montage = await monter(accuserTous());
    const { racine } = montage;
    expect(titre(racine)).toBe('Alice avait Le doublé');
    expect(propre(elements(racine, 'verdict')[0].textContent)).toBe('Contrat réussi');
    expect(racine.textContent).not.toContain('Le dernier');
    await toucher(montage, 'Contrat suivant');
    expect(propre(elements(racine, 'verdict')[0].textContent)).toBe('Contrat raté');
    await toucher(montage, 'Contrat suivant');
    await toucher(montage, 'Contrat suivant');
    expect(propre(elements(racine, 'verdict')[0].textContent)).toBe('Contrat découvert');
    expect(propre(elements(racine, 'raison')[0].textContent)).toBe(
      'Il est rempli, mais Alice l’a deviné.',
    );
    await toucher(montage, 'Voir le bilan');
    expect(titre(racine)).toBe('Bilan de la manche 1');
    expect(elements(racine, 'reussies').map((ligne) => propre(ligne.textContent))).toEqual([
      'Alice 1 manche réussie',
      'Chloé 1 manche réussie',
      'Bruno Aucune manche réussie',
      'David Aucune manche réussie',
    ]);
    await toucher(montage, 'Manche suivante');
    expect(titre(racine)).toBe('Manche 2');
  });

  it('dit qui gagne, raconte la partie, et n’ajoute rien au classement', async () => {
    const ajouter = vi.spyOn(ScoresService.prototype, 'ajouter');
    const montage = await monter(partieFinie());
    const { racine, stockage } = montage;
    expect(titre(racine)).toBe('Alice gagne la partie');
    expect(elements(racine, 'manche')).toHaveLength(2);
    expect(propre(racine.textContent)).toContain('A accusé David : Le dernier. C’était juste.');
    expect(ajouter).not.toHaveBeenCalled();
    expect(stockage.lire(CLE_HISTORIQUE, [], estHistorique)).toEqual([]);

    await toucher(montage, 'Rejouer');
    expect(titre(racine)).toBe('Manche 1');
    ajouter.mockRestore();
  });

  it('garde la liste des contrats sous la main à chaque étape, jamais marquée', async () => {
    for (const session of [
      demarrer(),
      auChoix(),
      distribuer(),
      jouerLesPlis(),
      aLAccusation(),
      verdictSuivant(accuserTous()),
      mancheRacontee(),
    ]) {
      const montage = await monter(session);
      await toucher(montage, 'Les 8 contrats');
      const contrats = elements(montage.racine, 'contrat').map((element) =>
        propre(element.textContent),
      );
      expect(contrats, session.etape.phase).toHaveLength(8);
      expect(contrats[5]).toBe('Le suiveur Ramasse moins de plis que ton voisin.');
      TestBed.resetTestingModule();
    }
  });
});
