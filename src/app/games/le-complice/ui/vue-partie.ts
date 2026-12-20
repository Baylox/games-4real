import type { Teinte, TeinteDuPrenom } from '../../../shared/ui/teintes';
import {
  corrigeDeLaManche,
  quizDuJoueurEnCours,
  resultatDeLaPartie,
  revelationDeLaManche,
  roleDuJoueurEnCours,
  scoresDeLaManche,
  voteEnCours,
  type CorrigeVisible,
  type JoueurDevoile,
  type JoueurVisible,
  type ResultatJoueur,
  type RoleVisible,
  type ScoreVisible,
} from '../session/lecture';
import type { SessionComplice } from '../session/types';

export type AvecTeinte<T> = T & { readonly teinte: Teinte };

export type JoueurAffiche = AvecTeinte<JoueurVisible>;
export type ScoreAffiche = AvecTeinte<ScoreVisible>;

export interface QuestionAffichee {
  /** À partir de 0. */
  readonly rang: number;
  readonly total: number;
  readonly enonce: string;
  readonly choix: readonly string[];
  /** Place de la bonne réponse, pour le complice seulement ; `null` pour tous les autres. */
  readonly bonne: number | null;
}

/**
 * Tout ce que les écrans reçoivent de la session. Avant la révélation, jamais le rôle ni les
 * réponses d'un autre que celui qui tient le téléphone, ni les bonnes réponses sauf pour le complice.
 */
export type VuePartie =
  | {
      readonly phase: 'roles';
      readonly manche: number;
      readonly manches: number;
      readonly joueur: AvecTeinte<RoleVisible>;
    }
  | {
      readonly phase: 'quiz';
      readonly manche: number;
      readonly manches: number;
      /** Le nombre de questions de la manche, annoncé dès le passage du téléphone. */
      readonly total: number;
      readonly joueur: JoueurAffiche;
      /** `null` tant que le téléphone passe de main en main. */
      readonly question: QuestionAffichee | null;
    }
  | {
      readonly phase: 'scores';
      readonly manche: number;
      readonly manches: number;
      readonly total: number;
      readonly joueurs: readonly ScoreAffiche[];
      readonly corrige: readonly CorrigeVisible[];
    }
  | {
      readonly phase: 'vote';
      readonly manche: number;
      readonly manches: number;
      readonly total: number;
      readonly votant: JoueurAffiche;
      readonly suspects: readonly ScoreAffiche[];
    }
  | {
      readonly phase: 'revelation';
      readonly manche: number;
      readonly manches: number;
      readonly total: number;
      readonly complice: JoueurAffiche;
      readonly voix: number;
      readonly autres: number;
      readonly demasque: boolean;
      readonly joueurs: readonly AvecTeinte<JoueurDevoile>[];
      readonly derniere: boolean;
    }
  | {
      readonly phase: 'fin';
      readonly manches: number;
      /** Du plus de points au moins de points, puis dans l'ordre de la tablée. */
      readonly joueurs: readonly AvecTeinte<ResultatJoueur>[];
      /** Prénoms de ceux qui ont le plus de points, dans l'ordre de la tablée. */
      readonly gagnants: readonly string[];
    };

/**
 * Ce que montre l'écran de la partie. `teinteDe` donne la teinte d'un joueur d'après son prénom :
 * la vue la reçoit sans savoir où les couleurs des joueurs sont gardées.
 */
export function vueDeLaPartie(session: SessionComplice, teinteDe: TeinteDuPrenom): VuePartie {
  const avecTeinte = habiller(teinteDe);
  const { manche } = session;
  const { manches } = session.configuration;
  const total = session.questions.length;
  switch (session.etape.phase) {
    case 'roles':
      return { phase: 'roles', manche, manches, joueur: avecTeinte(roleDuJoueurEnCours(session)) };
    case 'quiz': {
      const quiz = quizDuJoueurEnCours(session);
      return {
        phase: 'quiz',
        manche,
        manches,
        total,
        joueur: avecTeinte(quiz.joueur),
        question: quiz.passage
          ? null
          : {
              rang: quiz.rang,
              total: quiz.total,
              enonce: quiz.question,
              choix: quiz.choix,
              bonne: quiz.bonne,
            },
      };
    }
    case 'scores':
      return {
        phase: 'scores',
        manche,
        manches,
        total,
        joueurs: scoresDeLaManche(session).map(avecTeinte),
        corrige: corrigeDeLaManche(session),
      };
    case 'vote': {
      const vote = voteEnCours(session);
      return {
        phase: 'vote',
        manche,
        manches,
        total,
        votant: avecTeinte(vote.votant),
        suspects: vote.suspects.map(avecTeinte),
      };
    }
    case 'revelation': {
      const revelation = revelationDeLaManche(session);
      return {
        phase: 'revelation',
        manche,
        manches,
        total,
        complice: avecTeinte(revelation.complice),
        voix: revelation.voix,
        autres: revelation.autres,
        demasque: revelation.demasque,
        joueurs: revelation.joueurs.map(avecTeinte),
        derniere: revelation.derniere,
      };
    }
    case 'fin': {
      const joueurs = resultatDeLaPartie(session).joueurs.map(avecTeinte);
      return {
        phase: 'fin',
        manches,
        joueurs: [...joueurs].sort((a, b) => b.points - a.points || a.id - b.id),
        gagnants: joueurs.filter((joueur) => joueur.gagnant).map((joueur) => joueur.prenom),
      };
    }
  }
}

/** Habille un joueur de la teinte de son prénom, celle qu'il a sur tous les écrans. */
function habiller(teinteDe: TeinteDuPrenom) {
  return <T extends JoueurVisible>(joueur: T): AvecTeinte<T> => ({
    ...joueur,
    teinte: teinteDe(joueur.prenom),
  });
}
