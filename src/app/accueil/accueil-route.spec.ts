import { describe, expect, it } from 'vitest';
import { routes } from '../app.routes';
import { AccueilComponent } from './accueil.component';

describe('Route de l’accueil', () => {
  const routeAccueil = routes.find((route) => route.path === '');

  it('affiche l’accueil sans attendre un morceau chargé à la demande', () => {
    expect(routeAccueil?.component).toBe(AccueilComponent);
    expect(routeAccueil?.loadComponent).toBeUndefined();
  });

  it('garde les autres écrans chargés à la demande', () => {
    for (const chemin of ['joueurs', 'soiree', 'podium', 'palmares']) {
      const route = routes.find((r) => r.path === chemin);
      expect(route?.loadComponent, chemin).toBeTypeOf('function');
      expect(route?.component, chemin).toBeUndefined();
    }
  });
});
