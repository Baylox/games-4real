import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { MecheComponent } from './meche.component';

interface Montage {
  readonly fixture: ComponentFixture<MecheComponent>;
  readonly racine: HTMLElement;
}

async function monter(demiTour: boolean): Promise<Montage> {
  TestBed.configureTestingModule({ imports: [MecheComponent] });
  const fixture = TestBed.createComponent(MecheComponent);
  fixture.componentRef.setInput('theme', 'Les rennes du père Noël');
  fixture.componentRef.setInput('prenom', 'Bruno');
  fixture.componentRef.setInput('teinte', 'sapin');
  fixture.componentRef.setInput('suivant', 'Alice');
  fixture.componentRef.setInput('manche', 1);
  fixture.componentRef.setInput('manches', 3);
  fixture.componentRef.setInput('demiTour', demiTour);
  await fixture.whenStable();
  return { fixture, racine: fixture.nativeElement as HTMLElement };
}

function element(racine: HTMLElement, testid: string): HTMLElement | null {
  return racine.querySelector<HTMLElement>(`[data-testid="${testid}"]`);
}

/** La région live (`role="status"` ou `aria-live="polite"`) qui contient l'élément, s'il y en a une. */
function regionLive(el: HTMLElement | null): HTMLElement | null {
  return el?.closest<HTMLElement>('[role="status"], [aria-live="polite"]') ?? null;
}

describe('MecheComponent', () => {
  describe('avec un demi-tour', () => {
    it('annonce le demi-tour aux lecteurs d’écran, dans une région live', async () => {
      const { racine } = await monter(true);

      const annonce = element(racine, 'annonce-demi-tour');
      expect(annonce?.textContent?.trim()).toBe('Demi-tour\u00a0!');
      expect(regionLive(annonce)).not.toBeNull();
    });

    it('annonce dans la même région live à qui rendre le téléphone', async () => {
      const { racine } = await monter(true);

      const suivant = element(racine, 'joueur-suivant');
      expect(suivant?.textContent?.trim()).toBe('Puis passe le téléphone à Alice.');
      expect(regionLive(suivant)).toBe(regionLive(element(racine, 'annonce-demi-tour')));
    });

    it('fait entrer le demi-tour dans une région live déjà présente avant le passage', async () => {
      const { fixture, racine } = await monter(false);
      const region = regionLive(element(racine, 'statut-passage'));
      expect(region).not.toBeNull();

      fixture.componentRef.setInput('demiTour', true);
      await fixture.whenStable();

      expect(regionLive(element(racine, 'annonce-demi-tour'))).toBe(region);
      expect(regionLive(element(racine, 'joueur-suivant'))).toBe(region);
    });
  });

  describe('sans demi-tour', () => {
    it('n’annonce rien de plus dans la région live du passage', async () => {
      const { racine } = await monter(false);

      const region = element(racine, 'statut-passage');
      expect(region?.textContent?.trim()).toBe('');
      expect(element(racine, 'annonce-demi-tour')).toBeNull();
    });

    it('affiche toujours le joueur suivant, hors de toute région live', async () => {
      const { racine } = await monter(false);

      const suivant = element(racine, 'joueur-suivant');
      expect(suivant?.textContent?.trim()).toBe('Puis passe le téléphone à Alice.');
      expect(regionLive(suivant)).toBeNull();
    });
  });

  it('garde l’annonce du joueur en cours dans sa région live', async () => {
    const { racine } = await monter(false);

    const enCours = element(racine, 'joueur-en-cours');
    expect(enCours?.textContent?.trim()).toBe('À toi, Bruno\u00a0!');
    expect(regionLive(enCours)).not.toBeNull();
  });
});
