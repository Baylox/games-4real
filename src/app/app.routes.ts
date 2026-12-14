import type { Routes } from '@angular/router';
import { JEUX_DISPONIBLES } from './games/registre';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Jeux de Noël',
    loadComponent: () => import('./accueil/accueil.component').then((m) => m.AccueilComponent),
  },
  {
    path: 'joueurs',
    title: 'Joueurs – Jeux de Noël',
    loadComponent: () => import('./joueurs/joueurs.component').then((m) => m.JoueursComponent),
  },
  ...JEUX_DISPONIBLES.map((jeu) => ({ path: jeu.id, loadChildren: jeu.routes })),
  { path: '**', redirectTo: '' },
];
