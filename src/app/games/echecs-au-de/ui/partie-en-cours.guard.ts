import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { SessionEchecsAuDeStore } from './session-echecs-au-de.store';

export const partieEnCoursGuard: CanActivateFn = () =>
  inject(SessionEchecsAuDeStore).enCours() || inject(Router).createUrlTree(['/echecs-au-de']);
