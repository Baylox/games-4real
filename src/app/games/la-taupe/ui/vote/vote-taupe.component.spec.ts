import { Component, computed, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import type { JoueurAffiche } from '../vue-partie';
import { VoteTaupeComponent } from './vote-taupe.component';

const VOTANTS: readonly JoueurAffiche[] = [
  { id: 0, prenom: 'Léa', teinte: 'griotte' },
  { id: 3, prenom: 'Chloé', teinte: 'sapin' },
];
const BATTUS: readonly JoueurAffiche[] = [
  { id: 1, prenom: 'Bruno', teinte: 'or' },
  { id: 2, prenom: 'Tom', teinte: 'givre' },
];

/** Comme la partie : chaque vote confirmé passe le téléphone au votant suivant. */
@Component({
  imports: [VoteTaupeComponent],
  template: `<app-vote-taupe
    [votant]="votant()"
    [suspects]="battus"
    (vote)="rang.set(rang() + 1)"
  />`,
})
class HoteComponent {
  readonly rang = signal(0);
  readonly votant = computed(() => VOTANTS[this.rang()]);
  readonly battus = BATTUS;
}

describe('VoteTaupeComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let racine: HTMLElement;

  afterEach(() => {
    fixture?.destroy();
    TestBed.resetTestingModule();
  });

  const propre = (texte: string | null | undefined): string =>
    (texte ?? '').replace(/\s+/g, ' ').trim();

  function bouton(libelle: string): HTMLButtonElement {
    const trouve = Array.from(racine.querySelectorAll<HTMLButtonElement>('button')).find(
      (candidat) => propre(candidat.textContent) === libelle,
    );
    if (trouve === undefined) {
      throw new Error(`Bouton « ${libelle} » introuvable`);
    }
    return trouve;
  }

  async function monter(): Promise<void> {
    fixture = TestBed.createComponent(HoteComponent);
    racine = fixture.nativeElement as HTMLElement;
    document.body.appendChild(racine);
    await fixture.whenStable();
  }

  /** Touche le battu au doigt : il prend le focus, puis la confirmation s'ouvre. */
  async function toucherBattu(prenom: string): Promise<HTMLButtonElement> {
    const battu = bouton(prenom);
    battu.focus();
    battu.click();
    await fixture.whenStable();
    return battu;
  }

  async function toucher(libelle: string): Promise<void> {
    bouton(libelle).click();
    await fixture.whenStable();
  }

  it('met le focus sur le titre du votant suivant une fois le vote confirmé', async () => {
    await monter();
    await toucherBattu('Tom');
    await toucher('Voter contre Tom');

    const titre = racine.querySelector('h1');
    expect(propre(titre?.textContent)).toBe('Passe le téléphone à Chloé');
    expect(document.activeElement).toBe(titre);
  });

  it('laisse le focus sur le battu touché quand le votant change d’avis', async () => {
    await monter();
    const battu = await toucherBattu('Tom');
    await toucher('Changer d’avis');

    expect(propre(racine.querySelector('h1')?.textContent)).toBe('Passe le téléphone à Léa');
    expect(document.activeElement).toBe(battu);
  });
});
