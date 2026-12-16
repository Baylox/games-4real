import { ErreurSession } from './erreurs';
import type { EtapeDe, Phase, SessionGuirlande } from './types';

export function exigerPhase<P extends Phase>(session: SessionGuirlande, phase: P): EtapeDe<P> {
  if (session.etape.phase !== phase) {
    throw new ErreurSession(
      'PHASE_INCORRECTE',
      `${phase} attendue, ${session.etape.phase} en cours`,
    );
  }
  return session.etape as EtapeDe<P>;
}
