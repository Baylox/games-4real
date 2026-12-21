import { afterNextRender, ApplicationRef, Component, ElementRef, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { FocusApresNavigationService } from './focus-apres-navigation.service';

@Component({ template: '<h1>Accueil</h1><a href="/joueurs">Modifier les joueurs</a>' })
class AccueilComponent {}

@Component({ template: '<h1>Les joueurs</h1><input aria-label="Prénom" />' })
class JoueursComponent {}

/** Un écran qui place lui-même le focus en arrivant, comme la pendule. */
@Component({ template: '<h1>La pendule</h1><button>Commencer</button>' })
class PenduleComponent {
  constructor() {
    const hote = inject(ElementRef).nativeElement as HTMLElement;
    afterNextRender({ write: () => hote.querySelector('button')!.focus() });
  }
}

@Component({ imports: [RouterOutlet], template: '<router-outlet />' })
class HoteComponent {}

async function monter(): Promise<Router> {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: '', pathMatch: 'full', component: AccueilComponent },
        { path: 'joueurs', component: JoueursComponent },
        { path: 'la-pendule', component: PenduleComponent },
      ]),
    ],
  });
  TestBed.inject(FocusApresNavigationService);
  TestBed.createComponent(HoteComponent);
  return TestBed.inject(Router);
}

async function naviguer(routeur: Router, adresse: string): Promise<void> {
  await routeur.navigateByUrl(adresse);
  await TestBed.inject(ApplicationRef).whenStable();
}

function titre(): HTMLElement {
  return document.querySelector<HTMLElement>('h1')!;
}

describe('FocusApresNavigationService', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.innerHTML = '';
  });

  it('ne déplace pas le focus au premier chargement de l’application', async () => {
    const routeur = await monter();

    await naviguer(routeur, '/');

    expect(titre().textContent).toBe('Accueil');
    expect(document.activeElement).toBe(document.body);
    expect(titre().hasAttribute('tabindex')).toBe(false);
  });

  it('met le focus perdu sur le titre du nouvel écran, focalisable par programme', async () => {
    const routeur = await monter();
    await naviguer(routeur, '/');
    document.querySelector<HTMLElement>('a')!.focus();

    await naviguer(routeur, '/joueurs');

    expect(titre().textContent).toBe('Les joueurs');
    expect(document.activeElement).toBe(titre());
    expect(titre().getAttribute('tabindex')).toBe('-1');
  });

  it('rattrape aussi le focus au retour vers l’accueil', async () => {
    const routeur = await monter();
    await naviguer(routeur, '/joueurs');
    await naviguer(routeur, '/');

    expect(titre().textContent).toBe('Accueil');
    expect(document.activeElement).toBe(titre());
  });

  it('laisse le focus qu’un écran a posé lui-même', async () => {
    const routeur = await monter();
    await naviguer(routeur, '/');

    await naviguer(routeur, '/la-pendule');

    expect(document.activeElement).toBe(document.querySelector('button'));
  });

  it('laisse un focus déjà posé sur un élément actif de la page', async () => {
    const routeur = await monter();
    await naviguer(routeur, '/');
    const ailleurs = document.createElement('button');
    document.body.append(ailleurs);
    ailleurs.focus();

    await naviguer(routeur, '/joueurs');

    expect(document.activeElement).toBe(ailleurs);
  });
});
