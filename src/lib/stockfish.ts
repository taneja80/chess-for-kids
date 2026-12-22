import { Chess } from 'chess.js';

export type Difficulty = 'squire' | 'knight' | 'bishop' | 'king';

const DIFFICULTY_SETTINGS: Record<Difficulty, { depth: number; skillLevel: number; moveTime: number }> = {
  squire: { depth: 1, skillLevel: 0, moveTime: 100 },
  knight: { depth: 3, skillLevel: 5, moveTime: 500 },
  bishop: { depth: 6, skillLevel: 10, moveTime: 1000 },
  king:   { depth: 12, skillLevel: 20, moveTime: 2000 },
};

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

export async function getStockfishMove(
  fen: string,
  difficulty: Difficulty
): Promise<string> {
  // Squire plays casual random moves so beginners never face an intimidating engine.
  if (difficulty === 'squire') {
    await new Promise((r) => setTimeout(r, 500));
    return randomLegalMove(fen);
  }

  // Lazy-init the engine only when a Knight+ AI move is actually requested.
  let worker = stockfishWorker;
  if (!worker) {
    try {
      worker = await initStockfish();
    } catch {
      await new Promise((r) => setTimeout(r, 500));
      return randomLegalMove(fen);
    }
  }

  const settings = DIFFICULTY_SETTINGS[difficulty];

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

    // Timeout safety
    activeTimeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        worker.removeEventListener('message', handler);
        if (activeHandler === handler) activeHandler = null;
        activeTimeout = null;
        try {
          resolve(randomLegalMove(fen));
        } catch (err) {
          reject(err);
        }
      }
    }, settings.moveTime + 2000);
  });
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
