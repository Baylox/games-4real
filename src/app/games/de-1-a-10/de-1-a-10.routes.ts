import type { Routes } from '@angular/router';
import { ConfigurationDe1A10Component } from './ui/configuration/configuration-de-1-a-10.component';
import { PartieDe1A10Component } from './ui/partie/partie-de-1-a-10.component';
import { partieEnCoursGuard } from './ui/partie-en-cours.guard';
import { SessionDe1A10Store } from './ui/session-de-1-a-10.store';

export const ROUTES_DE_1_A_10: Routes = [
  {
    path: '',
    providers: [SessionDe1A10Store],
    children: [
      { path: '', title: 'De 1 à 10 – Papillotes', component: ConfigurationDe1A10Component },
      {
        path: 'partie',
        title: 'Partie de De 1 à 10 – Papillotes',
        canActivate: [partieEnCoursGuard],
        component: PartieDe1A10Component,
      },
    ],
  },
];
