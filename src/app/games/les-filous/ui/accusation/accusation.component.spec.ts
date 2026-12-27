import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { CONTRATS } from '../../domaine/contrats';
import { SessionFilousStore } from '../session-filous.store';
import type { Cible, JoueurAffiche } from '../vue-partie';
import { AccusationComponent } from './accusation.component';

const CIBLES: readonly Cible[] = [
  { id: 1, prenom: 'Bruno', teinte: 'or', plis: 2, points: 3, annonce: null, voisin: 'Chloé' },
  { id: 2, prenom: 'Chloé', teinte: 'sapin', plis: 1, points: 0, annonce: null, voisin: 'Léa' },
];

@Component({
  imports: [AccusationComponent],
  template: `<app-accusation cle="manche-1" [numero]="1" [joueur]="joueur" [cibles]="cibles" />`,
})
class HoteComponent {
  readonly joueur: JoueurAffiche = { id: 0, prenom: 'Léa', teinte: 'griotte' };
  readonly cibles = CIBLES;
}

describe('AccusationComponent', () => {
  let fixture: ComponentFixture<HoteComponent>;
  let racine: HTMLElement;

  afterEach(() => {
    fixture?.destroy();
    TestBed.resetTestingModule();
  });

  /** Monte l'écran, touche « C’est moi » puis Bruno : les contrats possibles s'affichent. */
  async function monterJusquAuxContrats(): Promise<void> {
    TestBed.configureTestingModule({
      providers: [{ provide: SessionFilousStore, useValue: { toucherAccepte: () => true } }],
    });
    fixture = TestBed.createComponent(HoteComponent);
    racine = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    Array.from(racine.querySelectorAll<HTMLButtonElement>('button'))
      .find((bouton) => bouton.textContent?.trim() === 'C’est moi')
      ?.click();
    await fixture.whenStable();
    racine.querySelector<HTMLButtonElement>('[data-testid="cible"]')?.click();
    await fixture.whenStable();
  }

  const contrats = (): HTMLButtonElement[] =>
    Array.from(racine.querySelectorAll<HTMLButtonElement>('[data-testid="accusation"]'));

  it('montre une coche cachée aux lecteurs d’écran dans chaque contrat', async () => {
    await monterJusquAuxContrats();

    expect(contrats()).toHaveLength(CONTRATS.length);
    for (const bouton of contrats()) {
      const coche = bouton.querySelector('[data-testid="coche"]');
      expect(coche).not.toBeNull();
      expect(coche?.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('ne marque comme choisi que le contrat touché', async () => {
    await monterJusquAuxContrats();

    contrats()[2].click();
    await fixture.whenStable();

    expect(contrats().map((bouton) => bouton.getAttribute('aria-pressed'))).toEqual(
      CONTRATS.map((_, rang) => String(rang === 2)),
    );
  });
});
