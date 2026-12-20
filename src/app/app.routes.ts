import type { Routes } from '@angular/router';
import { AccueilComponent } from './accueil/accueil.component';
import { JEUX_DISPONIBLES } from './games/registre';
import { palmaresOuvert } from './palmares/palmares.garde';
import { podiumOuvert } from './podium/podium.garde';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Papillotes',
    // Importé directement : page d’arrivée de presque toutes les visites, elle
    // s’affiche dès que main est chargé, sans attendre un autre morceau.
    component: AccueilComponent,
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
  {
    path: 'palmares',
    title: 'Le palmarès – Papillotes',
    canActivate: [palmaresOuvert],
    loadComponent: () => import('./palmares/palmares.component').then((m) => m.PalmaresComponent),
  },
  ...JEUX_DISPONIBLES.map((jeu) => ({ path: jeu.id, loadChildren: jeu.routes })),
  { path: '**', redirectTo: '' },
];
