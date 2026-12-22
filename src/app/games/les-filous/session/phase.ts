import { ErreurSession } from './erreurs';
import type { EtapeDe, Phase, SessionFilous } from './types';

export function exigerPhase<P extends Phase>(
  session: SessionFilous,
  ...phases: readonly P[]
): EtapeDe<P> {
  if (!(phases as readonly Phase[]).includes(session.etape.phase)) {
    throw new ErreurSession(
      'PHASE_INCORRECTE',
      `${phases.join(' ou ')} attendue, ${session.etape.phase} en cours`,
    );
  }
  return session.etape as EtapeDe<P>;
}
