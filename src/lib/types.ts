export type Color = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type Result = '1-0' | '0-1' | '1/2-1/2' | '*';

/** An evaluation, always from White's point of view. */
export interface Score { cp?: number; mate?: number }

export interface EngineLine { rank: number; depth: number; score: Score; pv: string[] }

export type Label =
  | 'brilliant' | 'great' | 'best' | 'excellent' | 'good'
  | 'book' | 'inaccuracy' | 'mistake' | 'miss' | 'blunder';

export interface GameNode {
  id: string;
  parent: string | null;
  children: string[];
  ply: number;
  fen: string;
  san: string;
  uci: string;
  comment?: string;
}

export interface GameTree { root: string; nodes: Record<string, GameNode>; seq: number }

/** Everything the review knows about one position on the main line. */
export interface PositionEval { score: Score; best?: string; pv: string[]; second?: Score }

export interface MoveReview {
  ply: number;
  color: Color;
  san: string;
  uci: string;
  label: Label;
  /** Win chance of the side that moved, before and after, 0 to 100. */
  winBefore: number;
  winAfter: number;
  accuracy: number;
  bestUci?: string;
  bestSan?: string;
  theme?: MistakeTheme;
}

export type MistakeTheme =
  | 'Hung a piece' | 'Missed a tactic' | 'Missed a checkmate'
  | 'Allowed a checkmate' | 'Endgame slip' | 'Drifted positionally';

export interface GameReview {
  evals: PositionEval[];
  moves: MoveReview[];
  accuracy: { w: number; b: number };
  phases: { w: PhaseAccuracy; b: PhaseAccuracy };
  opening?: { eco: string; name: string; ply: number };
}
export interface PhaseAccuracy { opening: number | null; middlegame: number | null; endgame: number | null }

export interface GameRecord {
  id: string;
  date: number;
  white: string;
  black: string;
  /** Which side the person using the app played, if any. */
  you?: Color;
  botLevel?: number;
  /** The strength played at, for bots whose strength can be chosen. */
  botRating?: number;
  /** Hints and take-backs used. A game with any is not rated. */
  help?: number;
  timeControl: string;
  result: Result;
  reason: string;
  /** Moves in UCI form. */
  moves: string[];
  clocks?: number[];
  startFen?: string;
  evals?: PositionEval[];
  /** Labels and accuracies worked out from `evals`, stored because replaying a whole game is slow. */
  review?: Omit<GameReview, 'evals'>;
  source?: 'played' | 'imported' | 'classic';
  /** Ratings written in an imported game, by side. */
  elo?: { w?: number; b?: number };
}

export interface Puzzle {
  id: string;
  fen: string;
  /** The opponent move that leads into the puzzle. */
  setup: string;
  /** Alternating solver and reply moves, solver first. */
  solution: string[];
  rating: number;
  /** The main idea, in words. */
  theme: string;
  tags: string[];
}
