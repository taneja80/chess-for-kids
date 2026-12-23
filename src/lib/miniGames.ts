/**
 * Starter mini-games for young chess beginners:
 * 1. Star Collector — capture glowing stars with a single piece (teaches movement patterns & obstacles).
 * 2. Pawn Wars — 8v8 pawn race (first pawn to the back rank, capture all, or blockade wins!).
 */

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

function toCoords(sq: string): [number, number] {
  return [FILES.indexOf(sq[0] as (typeof FILES)[number]), parseInt(sq[1], 10) - 1];
}

function toSquare(f: number, r: number): string | null {
  if (f < 0 || f > 7 || r < 0 || r > 7) return null;
  return `${FILES[f]}${r + 1}`;
}

// ──────────────────────────────────────────────
// PART A — STAR COLLECTOR
// ──────────────────────────────────────────────

export type StarPiece = 'r' | 'b' | 'q' | 'n' | 'k';

export interface StarStage {
  id: string;
  title: string;
  piece: StarPiece;
  pieceName: string;
  description: string;
  start: string;
  stars: string[];
  blockers: string[];
  parMoves: number;
  reward: number;
}

export const STAR_STAGES: StarStage[] = [
  {
    id: 'rook-express',
    title: 'Rook Express',
    piece: 'r',
    pieceName: 'Rook',
    description: 'Zoom in straight lines along files and ranks to collect all 4 stars!',
    start: 'a1',
    stars: ['a7', 'e7', 'e2', 'h2'],
    blockers: [],
    parMoves: 4,
    reward: 30,
  },
  {
    id: 'bishop-sweep',
    title: 'Bishop Sweep',
    piece: 'b',
    pieceName: 'Bishop',
    description: 'Glide smoothly along the diagonals without ever leaving your square color!',
    start: 'c1',
    stars: ['f4', 'c7', 'a5', 'd2'],
    blockers: [],
    parMoves: 4,
    reward: 30,
  },
  {
    id: 'queen-quest',
    title: 'Queen Quest',
    piece: 'q',
    pieceName: 'Queen',
    description: 'Combine straight AND diagonal slides to sweep 5 stars in record time!',
    start: 'd1',
    stars: ['d6', 'g6', 'g2', 'b7', 'b2'],
    blockers: [],
    parMoves: 5,
    reward: 35,
  },
  {
    id: 'knight-hop',
    title: 'Knight Hop',
    piece: 'n',
    pieceName: 'Knight',
    description: 'Chain L-shaped Knight leaps across the board to grab every star!',
    start: 'b1',
    stars: ['c3', 'd5', 'f6', 'h5'],
    blockers: [],
    parMoves: 4,
    reward: 35,
  },
  {
    id: 'knight-vault',
    title: 'Knight Vault',
    piece: 'n',
    pieceName: 'Knight',
    description: 'Stone walls block normal pieces — leap RIGHT OVER them like a true Knight!',
    start: 'a1',
    stars: ['b3', 'd4', 'f5', 'h4'],
    blockers: ['a2', 'b2', 'c2', 'c3', 'c4', 'e3', 'e4', 'e5'],
    parMoves: 4,
    reward: 40,
  },
  {
    id: 'royal-maze',
    title: 'Royal Maze',
    piece: 'k',
    pieceName: 'King',
    description: 'Guide your King one step at a time around the stone walls to claim every star!',
    start: 'd4',
    stars: ['e5', 'f5', 'f3', 'd2'],
    blockers: ['e4', 'e3'],
    parMoves: 7,
    reward: 40,
  },
];

const ROOK_DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const BISHOP_DIRS: [number, number][] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const QUEEN_DIRS: [number, number][] = [...ROOK_DIRS, ...BISHOP_DIRS];
const KNIGHT_JUMPS: [number, number][] = [
  [1, 2], [2, 1], [2, -1], [1, -2],
  [-1, -2], [-2, -1], [-2, 1], [-1, 2],
];

export function getStarCollectorMoves(
  piece: StarPiece,
  from: string,
  blockers: Set<string>
): string[] {
  const [f0, r0] = toCoords(from);
  if (f0 < 0 || r0 < 0 || r0 > 7) return [];
  const moves: string[] = [];

  if (piece === 'n') {
    for (const [df, dr] of KNIGHT_JUMPS) {
      const sq = toSquare(f0 + df, r0 + dr);
      if (sq && !blockers.has(sq)) moves.push(sq);
    }
    return moves;
  }

  if (piece === 'k') {
    for (const [df, dr] of QUEEN_DIRS) {
      const sq = toSquare(f0 + df, r0 + dr);
      if (sq && !blockers.has(sq)) moves.push(sq);
    }
    return moves;
  }

  const dirs = piece === 'r' ? ROOK_DIRS : piece === 'b' ? BISHOP_DIRS : QUEEN_DIRS;
  for (const [df, dr] of dirs) {
    let f = f0 + df;
    let r = r0 + dr;
    while (true) {
      const sq = toSquare(f, r);
      if (!sq || blockers.has(sq)) break;
      moves.push(sq);
      f += df;
      r += dr;
    }
  }
  return moves;
}

/**
 * BFS shortest path to the nearest remaining star, returning the first move (`from -> to`).
 */
export function getStarCollectorHint(
  piece: StarPiece,
  current: string,
  remainingStars: string[],
  blockers: string[]
): { from: string; to: string } | null {
  if (remainingStars.length === 0) return null;
  const starSet = new Set(remainingStars);
  const blockerSet = new Set(blockers);
  const visited = new Set<string>([current]);
  const queue: { sq: string; firstStep: string | null }[] = [{ sq: current, firstStep: null }];

  while (queue.length > 0) {
    const item = queue.shift()!;
    const nextMoves = getStarCollectorMoves(piece, item.sq, blockerSet);
    for (const next of nextMoves) {
      if (visited.has(next)) continue;
      const first = item.firstStep ?? next;
      if (starSet.has(next)) {
        return { from: current, to: first };
      }
      visited.add(next);
      queue.push({ sq: next, firstStep: first });
    }
  }
  return null;
}

// ──────────────────────────────────────────────
// PART B — PAWN WARS (8v8 White vs Black Pawns)
// ──────────────────────────────────────────────

export type PawnColor = 'w' | 'b';
export type PawnBoard = Record<string, PawnColor>;

export interface PawnMove {
  from: string;
  to: string;
  capture?: string;
  enPassant?: boolean;
  doublePush?: boolean;
}

export interface PawnWarsState {
  board: PawnBoard;
  turn: PawnColor;
  enPassantTarget: string | null;
  lastMove: { from: string; to: string } | null;
  moveCount: number;
  winner: PawnColor | null;
  winReason: 'promotion' | 'captured_all' | 'blockade' | null;
}

export function createInitialPawnWars(): PawnWarsState {
  const board: PawnBoard = {};
  for (const f of FILES) {
    board[`${f}2`] = 'w';
    board[`${f}7`] = 'b';
  }
  return {
    board,
    turn: 'w',
    enPassantTarget: null,
    lastMove: null,
    moveCount: 0,
    winner: null,
    winReason: null,
  };
}

export function getPawnWarsMoves(state: PawnWarsState, onlyFrom?: string): PawnMove[] {
  if (state.winner) return [];
  const { board, turn, enPassantTarget } = state;
  const dir = turn === 'w' ? 1 : -1;
  const startRank = turn === 'w' ? 1 : 6; // 0-indexed (rank 2 / rank 7)
  const opponent: PawnColor = turn === 'w' ? 'b' : 'w';
  const moves: PawnMove[] = [];

  const squares = onlyFrom ? (board[onlyFrom] === turn ? [onlyFrom] : []) : Object.keys(board).filter(sq => board[sq] === turn);

  for (const from of squares) {
    const [f, r] = toCoords(from);

    // 1-step forward push
    const oneSq = toSquare(f, r + dir);
    if (oneSq && !board[oneSq]) {
      moves.push({ from, to: oneSq });

      // 2-step forward push from starting rank
      if (r === startRank) {
        const twoSq = toSquare(f, r + dir * 2);
        if (twoSq && !board[twoSq]) {
          moves.push({ from, to: twoSq, doublePush: true });
        }
      }
    }

    // Diagonal captures (normal & en passant)
    for (const df of [-1, 1]) {
      const capSq = toSquare(f + df, r + dir);
      if (!capSq) continue;
      if (board[capSq] === opponent) {
        moves.push({ from, to: capSq, capture: capSq });
      } else if (enPassantTarget && capSq === enPassantTarget) {
        const passedSq = toSquare(f + df, r);
        if (passedSq && board[passedSq] === opponent) {
          moves.push({ from, to: capSq, capture: passedSq, enPassant: true });
        }
      }
    }
  }

  return moves;
}

export function applyPawnWarsMove(state: PawnWarsState, move: PawnMove): PawnWarsState {
  const nextBoard: PawnBoard = { ...state.board };
  const mover = nextBoard[move.from];
  delete nextBoard[move.from];
  if (move.capture) {
    delete nextBoard[move.capture];
  }
  nextBoard[move.to] = mover;

  const [fTo, rTo] = toCoords(move.to);
  const [, rFrom] = toCoords(move.from);
  const nextEnPassant = move.doublePush
    ? toSquare(fTo, (rFrom + rTo) / 2)
    : null;

  const nextTurn: PawnColor = mover === 'w' ? 'b' : 'w';
  const promoRank = mover === 'w' ? 7 : 0; // rank 8 / rank 1

  let winner: PawnColor | null = null;
  let winReason: PawnWarsState['winReason'] = null;

  // 1. Promotion win
  if (rTo === promoRank) {
    winner = mover;
    winReason = 'promotion';
  } else {
    // 2. Captured all enemy pawns
    const opponentHasPawns = Object.values(nextBoard).some(c => c === nextTurn);
    if (!opponentHasPawns) {
      winner = mover;
      winReason = 'captured_all';
    }
  }

  const nextState: PawnWarsState = {
    board: nextBoard,
    turn: nextTurn,
    enPassantTarget: nextEnPassant,
    lastMove: { from: move.from, to: move.to },
    moveCount: state.moveCount + 1,
    winner,
    winReason,
  };

  // 3. Blockade win (opponent has zero legal moves)
  if (!nextState.winner && getPawnWarsMoves(nextState).length === 0) {
    nextState.winner = mover;
    nextState.winReason = 'blockade';
  }

  return nextState;
}

function isPassedPawn(board: PawnBoard, sq: string, color: PawnColor): boolean {
  const [f, r] = toCoords(sq);
  const opponent: PawnColor = color === 'w' ? 'b' : 'w';
  for (const [otherSq, otherColor] of Object.entries(board)) {
    if (otherColor !== opponent) continue;
    const [of, or] = toCoords(otherSq);
    if (Math.abs(of - f) <= 1) {
      if (color === 'w' && or > r) return false;
      if (color === 'b' && or < r) return false;
    }
  }
  return true;
}

function scorePawnMove(state: PawnWarsState, move: PawnMove): number {
  const color = state.turn;
  const after = applyPawnWarsMove(state, move);
  if (after.winner === color) return 10000;

  let score = 0;
  if (move.capture) score += 28;

  const [, rTo] = toCoords(move.to);
  const advance = color === 'w' ? rTo : 7 - rTo;
  score += advance * 6;

  // Bonus for creating/pushing a passed pawn
  if (isPassedPawn(after.board, move.to, color)) {
    score += 45 + advance * 8;
  }

  // Penalize moving a pawn where the opponent can immediately capture it (or promote next turn)
  const oppMoves = getPawnWarsMoves(after);
  const canOppWin = oppMoves.some(om => applyPawnWarsMove(after, om).winner === after.turn);
  if (canOppWin) score -= 5000;

  const isCapturedBack = oppMoves.some(om => om.capture === move.to);
  if (isCapturedBack) {
    score -= move.capture ? 12 : 34;
  }

  return score + Math.random() * 4;
}

export function pickPawnWarsAiMove(
  state: PawnWarsState,
  level: 'easy' | 'smart'
): PawnMove | null {
  const moves = getPawnWarsMoves(state);
  if (moves.length === 0) return null;

  // Always take an immediate winning move even on easy.
  const immediateWin = moves.find(m => applyPawnWarsMove(state, m).winner === state.turn);
  if (immediateWin) return immediateWin;

  if (level === 'easy') {
    const captures = moves.filter(m => m.capture);
    if (captures.length > 0 && Math.random() < 0.35) {
      return captures[Math.floor(Math.random() * captures.length)];
    }
    return moves[Math.floor(Math.random() * moves.length)];
  }

  let bestMove = moves[0];
  let bestScore = -Infinity;
  for (const m of moves) {
    const s = scorePawnMove(state, m);
    if (s > bestScore) {
      bestScore = s;
      bestMove = m;
    }
  }
  return bestMove;
}

export function pickPawnWarsHint(state: PawnWarsState): PawnMove | null {
  if (state.winner || state.turn !== 'w') return null;
  return pickPawnWarsAiMove(state, 'smart');
}
