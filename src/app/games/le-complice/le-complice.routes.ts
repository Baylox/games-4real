import type { Routes } from '@angular/router';
import { rejouerGuard } from '../rejouer.guard';
import { configurationRetenue } from './session/reglages';
import { ConfigurationCompliceComponent } from './ui/configuration/configuration-complice.component';
import { PartieCompliceComponent } from './ui/partie/partie-complice.component';
import { partieEnCoursGuard } from './ui/partie-en-cours.guard';
import { SessionCompliceStore } from './ui/session-complice.store';

export const ROUTES_COMPLICE: Routes = [
  {
    path: '',
    providers: [SessionCompliceStore],
    children: [
      { path: '', title: 'Le complice – La Veillée', component: ConfigurationCompliceComponent },
      {
        path: 'rejouer',
        canActivate: [rejouerGuard('le-complice', SessionCompliceStore, configurationRetenue)],
        children: [],
      },
      {
        path: 'partie',
        title: 'Partie du Complice – La Veillée',
        canActivate: [partieEnCoursGuard],
        component: PartieCompliceComponent,
      },
    ],
  },
];
