import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { SessionIntrusStore } from './session-intrus.store';

export const partieEnCoursGuard: CanActivateFn = () =>
  inject(SessionIntrusStore).enCours() || inject(Router).createUrlTree(['/intrus']);
