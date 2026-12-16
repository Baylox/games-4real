import type { Routes } from '@angular/router';
import { JEUX_DISPONIBLES } from './games/registre';
import { podiumOuvert } from './podium/podium.garde';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Papillotes',
    loadComponent: () => import('./accueil/accueil.component').then((m) => m.AccueilComponent),
  },
  {
    path: 'joueurs',
    title: 'Joueurs – Papillotes',
    loadComponent: () => import('./joueurs/joueurs.component').then((m) => m.JoueursComponent),
  },
  {
    path: 'podium',
    title: 'Le podium – Papillotes',
    canActivate: [podiumOuvert],
    loadComponent: () => import('./podium/podium.component').then((m) => m.PodiumComponent),
  },
  ...JEUX_DISPONIBLES.map((jeu) => ({ path: jeu.id, loadChildren: jeu.routes })),
  { path: '**', redirectTo: '' },
];
