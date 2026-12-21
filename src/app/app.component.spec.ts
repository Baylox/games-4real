import { ApplicationRef, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { AppComponent } from './app.component';
import { VeilleService } from './core/veille/veille.service';

@Component({ template: '' })
class EcranVideComponent {}

@Component({ template: '<h1>Les joueurs</h1>' })
class EcranJoueursComponent {}

describe('AppComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.innerHTML = '';
  });

  it('met le focus sur le titre du nouvel écran après un changement d’adresse', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', pathMatch: 'full', component: EcranVideComponent },
          { path: 'joueurs', component: EcranJoueursComponent },
        ]),
      ],
    });
    TestBed.createComponent(AppComponent);
    const routeur = TestBed.inject(Router);

    await routeur.navigateByUrl('/');
    await routeur.navigateByUrl('/joueurs');
    await TestBed.inject(ApplicationRef).whenStable();

    expect(document.activeElement).toBe(document.querySelector('h1'));
  });

  it('garde l’écran allumé pendant une partie, sans que le jeu ait à le demander', async () => {
    const veille: string[] = [];
    const doublureVeille: Pick<VeilleService, 'activer' | 'desactiver'> = {
      activer: () => void veille.push('activer'),
      desactiver: () => void veille.push('desactiver'),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', pathMatch: 'full', component: EcranVideComponent },
          { path: 'la-bombe/partie', component: EcranVideComponent },
        ]),
        { provide: VeilleService, useValue: doublureVeille },
      ],
    });
    TestBed.createComponent(AppComponent);
    const routeur = TestBed.inject(Router);

    await routeur.navigateByUrl('/la-bombe/partie');
    expect(veille).toEqual(['activer']);

    await routeur.navigateByUrl('/');
    expect(veille).toEqual(['activer', 'desactiver']);
  });
});
