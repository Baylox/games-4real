import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { describe, expect, it } from 'vitest';
import { routes } from '../app.routes';
import { AccueilComponent } from './accueil.component';

describe('Route de l’accueil', () => {
  const routeAccueil = routes.find((route) => route.path === '');

  it('affiche l’accueil sans attendre un morceau chargé à la demande', () => {
    expect(routeAccueil?.component).toBe(AccueilComponent);
    expect(routeAccueil?.loadComponent).toBeUndefined();
  });

  it('mène l’ancienne adresse du Complice, sur n’importe quel écran, au jeu qui le remplace', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const harnais = await RouterTestingHarness.create();
    for (const adresse of ['/le-complice', '/le-complice/partie', '/le-complice/rejouer']) {
      await harnais.navigateByUrl('/');
      await harnais.navigateByUrl(adresse);
      expect(TestBed.inject(Router).url, adresse).toBe('/les-complices');
    }
  });

  it('garde les autres écrans chargés à la demande', () => {
    for (const chemin of ['joueurs', 'soiree', 'podium', 'palmares']) {
      const route = routes.find((r) => r.path === chemin);
      expect(route?.loadComponent, chemin).toBeTypeOf('function');
      expect(route?.component, chemin).toBeUndefined();
    }
  });
});
