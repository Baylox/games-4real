import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { SessionGrainStore } from './session-grain.store';

export const partieEnCoursGuard: CanActivateFn = () =>
  inject(SessionGrainStore).enCours() || inject(Router).createUrlTree(['/le-grain-de-sable']);
