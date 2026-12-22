import { Chess } from 'chess.js';

export type Difficulty = 'squire' | 'knight' | 'bishop' | 'king';

// Smoothed progression curve calibrated for 10–11 year old beginners climbing to advanced play.
const DIFFICULTY_SETTINGS: Record<Difficulty, { depth: number; skillLevel: number; moveTime: number }> = {
  squire: { depth: 1,  skillLevel: 0,  moveTime: 100 },  // ~300–400 Elo (random legal moves)
  knight: { depth: 2,  skillLevel: 1,  moveTime: 300 },  // ~750 Elo (friendly tactical mistakes)
  bishop: { depth: 5,  skillLevel: 6,  moveTime: 700 },  // ~1250 Elo (solid intermediate)
  king:   { depth: 12, skillLevel: 18, moveTime: 1600 }, // ~2100+ Elo (fierce final boss)
};

// Merlin's Hint engine runs stronger than beginner AI so hints never recommend blunders.
const HINT_SETTINGS = { depth: 6, skillLevel: 20, moveTime: 400 };

let stockfishWorker: Worker | null = null;
let initPromise: Promise<Worker> | null = null;
let workerTerminated = false;
let activeHandler: ((e: MessageEvent) => void) | null = null;
let activeTimeout: ReturnType<typeof setTimeout> | null = null;

function spawnStockfishWorker(scriptPath: string, timeoutMs: number): Promise<Worker> {
  return new Promise((resolve, reject) => {
    let settled = false;
    let worker: Worker;
    try {
      worker = new Worker(scriptPath);
    } catch (err) {
      reject(err);
      return;
    }

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        worker.terminate();
        reject(new Error(`Stockfish worker timed out: ${scriptPath}`));
      }
    }, timeoutMs);

    worker.onmessage = (e) => {
      if (e.data === 'uciok' && !settled) {
        settled = true;
        clearTimeout(timer);
        if (workerTerminated) {
          worker.terminate();
          reject(new Error('Stockfish terminated before ready'));
          return;
        }
        resolve(worker);
      }
    };

    worker.onerror = (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        worker.terminate();
        reject(err);
      }
    };

    worker.postMessage('uci');
  });
}

/**
 * Lazily initialize Stockfish, preferring the smaller/faster WASM build
 * (`/stockfish.wasm.js`) and falling back to `/stockfish.js` if unavailable.
 */
export function initStockfish(): Promise<Worker> {
  if (stockfishWorker) return Promise.resolve(stockfishWorker);
  if (initPromise) return initPromise;

  workerTerminated = false;

  const load = async (): Promise<Worker> => {
    const canUseWasm = typeof WebAssembly !== 'undefined';
    if (canUseWasm) {
      try {
        const w = await spawnStockfishWorker('/stockfish.wasm.js', 5000);
        stockfishWorker = w;
        return w;
      } catch {
        if (workerTerminated) {
          throw new Error('Stockfish terminated before ready');
        }
      }
    }
    const w = await spawnStockfishWorker('/stockfish.js', 10000);
    stockfishWorker = w;
    return w;
  };

  initPromise = load().finally(() => {
    initPromise = null;
  });

  return initPromise;
}

/** Reset the engine's transposition table on a new game (not on every move). */
export function resetStockfishGame(): void {
  if (stockfishWorker) {
    stockfishWorker.postMessage('ucinewgame');
  }
}

function randomLegalMove(fen: string): string {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) {
    throw new Error('No moves available');
  }
  const m = moves[Math.floor(Math.random() * moves.length)];
  const promotion = m.promotion ? m.promotion : '';
  return `${m.from}${m.to}${promotion}`;
}

const PIECE_VALUES: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const CENTER_SQUARES = new Set(['d4', 'd5', 'e4', 'e5']);

/** Fast heuristic hint fallback if Stockfish WASM cannot load or times out. */
function heuristicHintMove(fen: string): string {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) throw new Error('No moves available');

  const format = (m: (typeof moves)[number]) => `${m.from}${m.to}${m.promotion || ''}`;

  // 1. Immediate checkmate
  const mate = moves.find((m) => m.san.endsWith('#'));
  if (mate) return format(mate);

  // 2. Highest-value capture
  const captures = moves
    .filter((m) => m.captured)
    .sort((a, b) => (PIECE_VALUES[b.captured ?? ''] ?? 0) - (PIECE_VALUES[a.captured ?? ''] ?? 0));
  if (captures.length > 0) return format(captures[0]);

  // 3. Castling
  const castle = moves.find((m) => m.flags.includes('k') || m.flags.includes('q'));
  if (castle) return format(castle);

  // 4. Center pawn or minor piece development
  const centerOrDev = moves.find(
    (m) =>
      CENTER_SQUARES.has(m.to) ||
      ((m.piece === 'n' || m.piece === 'b') && (m.from[1] === '1' || m.from[1] === '8'))
  );
  if (centerOrDev) return format(centerOrDev);

  // 5. Fallback random legal move
  return format(moves[Math.floor(Math.random() * moves.length)]);
}

function runWorkerSearch(
  worker: Worker,
  fen: string,
  settings: { depth: number; skillLevel: number; moveTime: number },
  fallback: () => string
): Promise<string> {
  return new Promise((resolve, reject) => {
    // Cancel any previous in-flight search so listeners never overlap.
    if (activeHandler) {
      worker.removeEventListener('message', activeHandler);
      activeHandler = null;
    }
    if (activeTimeout) {
      clearTimeout(activeTimeout);
      activeTimeout = null;
    }
    worker.postMessage('stop');

    let resolved = false;
    const handler = (e: MessageEvent) => {
      const line: string = e.data;
      if (typeof line === 'string' && line.startsWith('bestmove')) {
        if (!resolved) {
          resolved = true;
          worker.removeEventListener('message', handler);
          if (activeHandler === handler) activeHandler = null;
          if (activeTimeout) {
            clearTimeout(activeTimeout);
            activeTimeout = null;
          }
          const parts = line.split(' ');
          resolve(parts[1]);
        }
      }
    };

    activeHandler = handler;
    worker.addEventListener('message', handler);
    worker.postMessage(`setoption name Skill Level value ${settings.skillLevel}`);
    worker.postMessage(`position fen ${fen}`);
    worker.postMessage(`go depth ${settings.depth} movetime ${settings.moveTime}`);

    activeTimeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        worker.removeEventListener('message', handler);
        if (activeHandler === handler) activeHandler = null;
        activeTimeout = null;
        try {
          resolve(fallback());
        } catch (err) {
          reject(err);
        }
      }
    }, settings.moveTime + 2000);
  });
}

export async function getStockfishMove(
  fen: string,
  difficulty: Difficulty
): Promise<string> {
  // Squire plays casual random moves so beginners never face an intimidating engine.
  if (difficulty === 'squire') {
    await new Promise((r) => setTimeout(r, 450));
    return randomLegalMove(fen);
  }

  let worker = stockfishWorker;
  if (!worker) {
    try {
      worker = await initStockfish();
    } catch {
      await new Promise((r) => setTimeout(r, 450));
      return randomLegalMove(fen);
    }
  }

  return runWorkerSearch(worker, fen, DIFFICULTY_SETTINGS[difficulty], () => randomLegalMove(fen));
}

/** Ask Merlin for a strong, kid-safe suggested move using Stockfish depth 6 (or smart heuristic fallback). */
export async function getHintMove(fen: string): Promise<string> {
  let worker = stockfishWorker;
  if (!worker) {
    try {
      worker = await initStockfish();
    } catch {
      return heuristicHintMove(fen);
    }
  }

  try {
    return await runWorkerSearch(worker, fen, HINT_SETTINGS, () => heuristicHintMove(fen));
  } catch {
    return heuristicHintMove(fen);
  }
}

export function terminateStockfish() {
  workerTerminated = true;
  initPromise = null;
  if (activeTimeout) {
    clearTimeout(activeTimeout);
    activeTimeout = null;
  }
  if (stockfishWorker) {
    if (activeHandler) {
      stockfishWorker.removeEventListener('message', activeHandler);
      activeHandler = null;
    }
    stockfishWorker.terminate();
    stockfishWorker = null;
  }
}
