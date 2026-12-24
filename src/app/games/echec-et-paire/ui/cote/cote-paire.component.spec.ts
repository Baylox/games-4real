import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import type { ActionsAffichees, CoteAffiche } from '../vue-partie';
import { CotePaireComponent } from './cote-paire.component';

/** Le tour de Léa, aux blancs : une prise à déclarer et deux accusations en réserve. */
const ACTIONS: ActionsAffichees = {
  prises: [
    { piece: 'tour', possible: true },
    { piece: 'fou', possible: true },
    { piece: 'cavalier', possible: true },
  ],
  prendrePossible: true,
  accusations: 2,
  accuserPossible: true,
  paireDeduite: false,
};

const coteAvec = (actions: ActionsAffichees | null): CoteAffiche => ({
  id: 0,
  etat: 'Paire secrète',
  actions,
});

interface Montage {
  readonly fixture: ComponentFixture<CotePaireComponent>;
  readonly racine: HTMLElement;
  /** Ce que la partie montre après une prise ou une accusation, comme le ferait l'écran parent. */
  readonly apres: { prise: ActionsAffichees | null; accusation: ActionsAffichees | null };
}

async function monter(actions: ActionsAffichees = ACTIONS): Promise<Montage> {
  const fixture = TestBed.createComponent(CotePaireComponent);
  fixture.componentRef.setInput('camp', 'blancs');
  fixture.componentRef.setInput('cote', coteAvec(actions));
  fixture.componentRef.setInput('annonce', null);
  const apres: Montage['apres'] = { prise: actions, accusation: actions };
  const repondre = (suite: ActionsAffichees | null): void => {
    fixture.componentRef.setInput('cote', coteAvec(suite));
  };
  fixture.componentInstance.prise.subscribe(() => repondre(apres.prise));
  fixture.componentInstance.accusation.subscribe(() => repondre(apres.accusation));
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return { fixture, racine: fixture.nativeElement as HTMLElement, apres };
}

const bouton = (racine: HTMLElement, libelle: string): HTMLButtonElement => {
  const trouve = Array.from(racine.querySelectorAll('button')).find(
    (candidat) => candidat.textContent?.trim() === libelle,
  );
  if (trouve === undefined) {
    throw new Error(`Aucun bouton « ${libelle} »`);
  }
  return trouve;
};

/** Touche le bouton comme au doigt : il prend le focus, puis reçoit le clic. */
async function toucher(fixture: ComponentFixture<CotePaireComponent>, cible: HTMLButtonElement) {
  cible.focus();
  cible.click();
  await fixture.whenStable();
}

describe('CotePaireComponent : focus des choix « J’ai pris… » et « J’accuse »', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('place le focus sur la première pièce encore possible à l’ouverture de « J’ai pris… »', async () => {
    const { fixture, racine } = await monter({
      ...ACTIONS,
      prises: [
        { piece: 'tour', possible: false },
        { piece: 'fou', possible: true },
        { piece: 'cavalier', possible: true },
      ],
    });

    await toucher(fixture, bouton(racine, 'J’ai pris…'));

    expect(document.activeElement).toBe(bouton(racine, 'Fou'));
  });

  it('place le focus sur la première paire à l’ouverture de « J’accuse »', async () => {
    const { fixture, racine } = await monter();

    await toucher(fixture, bouton(racine, 'J’accuse (2)'));

    expect(document.activeElement).toBe(bouton(racine, 'Les tours'));
  });

  it('rend le focus à « J’ai pris… » après « Annuler »', async () => {
    const { fixture, racine } = await monter();
    await toucher(fixture, bouton(racine, 'J’ai pris…'));

    await toucher(fixture, bouton(racine, 'Annuler'));

    expect(document.activeElement).toBe(bouton(racine, 'J’ai pris…'));
  });

  it('rend le focus à « J’accuse » après « Annuler »', async () => {
    const { fixture, racine } = await monter();
    await toucher(fixture, bouton(racine, 'J’accuse (2)'));

    await toucher(fixture, bouton(racine, 'Annuler'));

    expect(document.activeElement).toBe(bouton(racine, 'J’accuse (2)'));
  });

  it('passe le focus à « J’accuse » après une prise, « J’ai pris… » étant grisé', async () => {
    const { fixture, racine, apres } = await monter();
    apres.prise = { ...ACTIONS, prendrePossible: false };
    await toucher(fixture, bouton(racine, 'J’ai pris…'));

    await toucher(fixture, bouton(racine, 'Fou'));

    expect(bouton(racine, 'J’ai pris…').disabled).toBe(true);
    expect(document.activeElement).toBe(bouton(racine, 'J’accuse (2)'));
  });

  it('rend le focus à « J’accuse » après une accusation, s’il en reste', async () => {
    const { fixture, racine, apres } = await monter();
    apres.accusation = { ...ACTIONS, accusations: 1 };
    await toucher(fixture, bouton(racine, 'J’accuse (2)'));

    await toucher(fixture, bouton(racine, 'Les fous'));

    expect(document.activeElement).toBe(bouton(racine, 'J’accuse (1)'));
  });

  it('passe le focus à « J’ai pris… » après une accusation, « J’accuse » étant grisé', async () => {
    const { fixture, racine, apres } = await monter();
    apres.accusation = { ...ACTIONS, accusations: 1, accuserPossible: false };
    await toucher(fixture, bouton(racine, 'J’accuse (2)'));

    await toucher(fixture, bouton(racine, 'Les fous'));

    expect(document.activeElement).toBe(bouton(racine, 'J’ai pris…'));
  });

  it('pose le focus sur l’état de la paire quand plus aucune action n’est possible', async () => {
    const { fixture, racine, apres } = await monter();
    apres.prise = { ...ACTIONS, prendrePossible: false, accuserPossible: false };
    await toucher(fixture, bouton(racine, 'J’ai pris…'));

    await toucher(fixture, bouton(racine, 'Cavalier'));

    expect(document.activeElement).toBe(racine.querySelector('[data-testid="etat-paire-blancs"]'));
  });

  it('pose le focus sur l’état de la paire quand l’accusation fait passer le tour', async () => {
    const { fixture, racine, apres } = await monter();
    apres.accusation = null;
    await toucher(fixture, bouton(racine, 'J’accuse (2)'));

    await toucher(fixture, bouton(racine, 'Les cavaliers'));

    expect(racine.querySelector('button')).toBeNull();
    expect(document.activeElement).toBe(racine.querySelector('[data-testid="etat-paire-blancs"]'));
  });
});
