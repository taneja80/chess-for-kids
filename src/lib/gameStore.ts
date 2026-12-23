'use client';

import { create } from 'zustand';
import { Chess, Move, Square } from 'chess.js';
import { Difficulty, getHintMove, resetStockfishGame } from './stockfish';
import { getMultiplayerFirebase, MultiplayerFirebase } from './firebase';
import { PUZZLES } from './gameData';
import { ENDGAME_DRILLS, EndgameDrill } from './endgameDrills';
import { OPENINGS } from './openings';
import { pickWizardLine } from './wizardVoice';
import { calculateTerritory } from './territory';
import { classifyMove, MoveQuality } from './moveQuality';
import { detectMotif, Motif } from './motifs';
import { getDailyPuzzleId, getTodayDateStr, nextStreak } from './daily';
import { playMove, playCapture, playCheck, playCheckmate, playLoss, playBadge, playCoins, playSelect } from './sounds';

// ──────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  earned: boolean;
  earnedAt?: number;
}

export interface PlayerProfile {
  name: string;
  avatar: string; // emoji or avatar id
  createdAt: number;
}

export interface SavedGame {
  id: string;
  name: string;
  pgn: string;
  fen: string;
  mode: GameMode;
  difficulty: Difficulty;
  playerColor: PlayerColor;
  moveCount: number;
  savedAt: number;
  result?: 'in-progress' | 'win' | 'loss' | 'draw';
}

export type GamePhase = 'home' | 'tutorial' | 'playing' | 'gameover';
export type GameMode  = 'vs-ai' | 'vs-friend' | 'puzzle' | 'endgame' | 'opening';
export type PlayerColor = 'w' | 'b';

export interface CapturedPieces {
  w: string[];  // pieces captured BY white (i.e. black pieces that white took)
  b: string[];  // pieces captured BY black
}

export interface GameState {
  // Core chess
  chess: Chess;
  fen: string;
  history: string[];   // array of FENs for takeback
  moveHistory: Move[]; // SAN moves list

  // Selection
  selectedSquare: Square | null;
  validMoves: Square[];
  lastMove: { from: Square; to: Square } | null;

  // Game config
  phase: GamePhase;
  mode: GameMode;
  difficulty: Difficulty;
  playerColor: PlayerColor;
  
  // Multiplayer
  isMultiplayer: boolean;
  roomId: string | null;

  // AI state
  aiThinking: boolean;

  // Captured
  capturedPieces: CapturedPieces;

  // Coins & badges
  goldCoins: number;
  badges: Badge[];

  // Cosmetics & shop
  unlockedThemes: string[];
  currentTheme: string;
  unlockedSkins: string[];
  currentSkin: string;
  unlockedAvatars: string[];
  currentAvatar: string;

  // Puzzle progress
  puzzleProgress: Record<string, boolean>;
  activePuzzleId: string | null;
  puzzleSolved: boolean;
  puzzleHintsUsed: number;

  // Wizard coach
  wizardMessage: string | null;
  wizardEmotion: 'happy' | 'warning' | 'sad' | 'excited' | 'idle';

  // Promotion
  pendingPromotion: { from: Square; to: Square } | null;

  // Heatmap, Vision toggles & Time Spells
  showHeatmap: boolean;
  showShields: boolean;
  showDangerAlerts: boolean;
  showCoords: boolean;
  hintArrow: { from: Square; to: Square } | null;
  hintLoading: boolean;
  recentBadgeToast: Badge | null;
  timeSpellsRemaining: number;
  pendingTimeSpell: {
    playerMove: { from: Square; to: Square; promotion?: string };
    opponentMove: Move;
  } | null;

  // Move-quality feedback (transient — set on player move, cleared on next move/new game)
  lastMoveQuality: MoveQuality | null;
  lastMoveQualityAt: number; // ms timestamp so re-renders can re-trigger the badge animation

  // Tactical motif detected on the last player move (informs wizard commentary)
  lastMoveMotif: Motif | null;

  // Endgame Drill mode
  activeEndgameId: string | null;
  endgameMoveCount: number; // tracks moves played in current drill

  // Opening Trainer mode
  activeOpeningId: string | null;
  openingStep: number;

  // Daily Quest tracking
  dailyStreak: number;
  dailyBestStreak: number;
  lastDailyDate: string | null;

  // Adaptive Difficulty — track last 5 results per AI level and a current suggestion.
  aiRecord: Record<Difficulty, ('w' | 'l' | 'd')[]>;
  lifetimeAiStats: Record<Difficulty, { w: number; l: number; d: number }>;
  suggestedDifficulty: Difficulty | null;

  // Monotonic counter incremented on every game reset/mode switch to cancel stale timers/AI replies.
  gameVersion: number;

  // Track completed openings & last puzzle reward (prevents infinite gold farming + fixes reward badge).
  completedOpenings: Record<string, boolean>;
  lastPuzzleReward: number;

  // Player Profile & Saved Games
  playerProfile: PlayerProfile | null;
  savedGames: SavedGame[];

  // Actions
  selectSquare:       (square: Square) => void;
  makeMove:           (from: Square, to: Square, promotion?: string) => boolean;
  setDifficulty:      (d: Difficulty) => void;
  setMode:            (m: GameMode) => void;
  setPlayerColor:     (c: PlayerColor) => void;
  takeback:           () => void;
  newGame:            () => void;
  setPhase:           (p: GamePhase) => void;
  setAiThinking:      (v: boolean) => void;
  setWizardMessage:   (msg: string | null, emotion?: GameState['wizardEmotion']) => void;
  earnBadge:          (id: string) => void;
  addCoins:           (n: number) => void;
  setPendingPromotion:(p: { from: Square; to: Square } | null) => void;
  resetWizard:        () => void;

  // Cosmetics & Puzzle actions
  buyTheme:           (themeId: string, cost: number) => boolean;
  equipTheme:         (themeId: string) => void;
  buySkin:            (skinId: string, cost: number) => boolean;
  equipSkin:          (skinId: string) => void;
  buyAvatar:          (avatarId: string, cost: number) => boolean;
  equipAvatar:        (avatarId: string) => void;
  startPuzzle:        (puzzleId: string) => void;
  resetActivePuzzle:  () => void;
  exitPuzzleMode:     () => void;
  usePuzzleHint:      () => void;
  startEndgame:       (endgameId: string) => void;
  exitEndgameMode:    () => void;
  startOpening:       (openingId: string) => void;
  exitOpeningMode:    () => void;
  recordAiResult:     (result: 'w' | 'l' | 'd') => void;
  acceptSuggestedDifficulty: () => void;
  dismissSuggestion:  () => void;
  toggleHeatmap:      () => void;
  toggleShields:      () => void;
  toggleDangerAlerts: () => void;
  toggleCoords:       () => void;
  showCastlingHint:   () => void;
  requestHint:        () => Promise<void>;
  clearHintArrow:     () => void;
  clearRecentBadgeToast: () => void;
  castTimeSpell:      () => void;
  declineTimeSpell:   () => void;
  resetTimeSpells:    () => void;
  loadSavedData:      () => void;

  // Profile & Saved Game Actions
  setProfile:         (profile: { name: string; avatar: string }) => void;
  clearProfile:       () => void;
  saveCurrentGame:    (name?: string) => string;
  loadSavedGame:      (id: string) => boolean;
  deleteSavedGame:    (id: string) => void;

  // Multiplayer Actions
  createMultiplayerRoom: () => Promise<string | null>;
  joinMultiplayerRoom: (roomId: string) => Promise<boolean>;
  leaveMultiplayerRoom: () => void;
}

// ──────────────────────────────────────────────
// Initial badges catalog
// ──────────────────────────────────────────────
const INITIAL_BADGES: Badge[] = [
  { id: 'first_move',      name: 'First Step',     description: 'Made your first move!',                icon: '👣', earned: false },
  { id: 'first_capture',   name: 'Brave Knight',   description: 'Captured your first piece!',           icon: '⚔️', earned: false },
  { id: 'queen_capture',   name: 'Dragon Slayer',  description: 'Captured the enemy Queen!',            icon: '🐉', earned: false },
  { id: 'first_castle',    name: 'Castle Builder', description: 'Performed your first castling!',       icon: '🏰', earned: false },
  { id: 'first_check',     name: 'Royal Threat',   description: 'Put the opponent King in check!',      icon: '👑', earned: false },
  { id: 'first_checkmate', name: 'Grand Master',   description: 'Checkmated the opponent!',             icon: '🏆', earned: false },
  { id: 'scholar_mate',    name: 'Scholar\'s Sword', description: 'Won in 4 moves or fewer!',           icon: '📚', earned: false },
  { id: 'pawn_promote',    name: 'Royal Ascension', description: 'Promoted a pawn to a new piece!',    icon: '✨', earned: false },
  { id: 'survive_10',      name: 'Steadfast Shield', description: 'Made 10 moves in a single game!',   icon: '🛡️', earned: false },
  { id: 'beat_ai_squire',  name: 'Squire Slayer',  description: 'Defeated the Squire AI!',             icon: '🗡️', earned: false },
  { id: 'beat_ai_knight',  name: 'Knight Vanquisher', description: 'Defeated the Knight AI!',          icon: '🦄', earned: false },
  { id: 'beat_ai_bishop',  name: 'Bishop Bane',    description: 'Defeated the Bishop AI!',             icon: '⛪', earned: false },
  { id: 'beat_ai_king',    name: 'King\'s Conqueror', description: 'Defeated the King AI — the ultimate triumph!', icon: '👑', earned: false },
];

// Module-level handle for the active multiplayer subscription so we can clean it up on leave.
let multiplayerUnsubscribe: (() => void) | null = null;

const detachMultiplayerListener = () => {
  if (multiplayerUnsubscribe) {
    multiplayerUnsubscribe();
    multiplayerUnsubscribe = null;
  }
};

// Derive captured pieces from a move list so takeback, Time Spell, and loaded PGNs stay exact.
const deriveCapturedPieces = (moves: Move[]): CapturedPieces => {
  const captured: CapturedPieces = { w: [], b: [] };
  for (const m of moves) {
    if (m.captured) {
      captured[m.color].push(m.captured);
    }
  }
  return captured;
};

// Cryptographically random 6-character room code without ambiguous 0/O/1/I/L characters.
const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const generateRoomCode = (): string => {
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => ROOM_CODE_ALPHABET[b % ROOM_CODE_ALPHABET.length]).join('');
};

// Best-effort anonymous Firebase sign-in before RTDB operations.
// Non-fatal if anonymous auth is disabled on the Firebase project.
const ensureMultiplayerAuth = async (fb: MultiplayerFirebase): Promise<void> => {
  try {
    if (fb.auth && !fb.auth.currentUser) {
      await fb.signInAnonymously(fb.auth);
    }
  } catch (err) {
    console.warn('Anonymous Firebase auth unavailable; proceeding without auth:', err);
  }
};

// Shape of a snapshot written to Firebase RTDB by `makeMove`.
interface RemoteGameSnapshot {
  fen?: string;
  lastMove?: { from: string; to: string; promotion?: string };
  lastSan?: string;
  lastCaptured?: string | null;
  turn?: 'w' | 'b';
  timestamp?: number;
  status?: string;
}

// Apply an incoming RTDB snapshot to local state. Replays the opponent's
// move on the existing Chess instance via SAN/coords so moveHistory,
// history, and capturedPieces all stay in sync. Falls back to a hard FEN
// reset (dropping derived history) only if the move can't be replayed
// cleanly (e.g. fresh join into a mid-game room).
const applyRemoteSnapshot = (
  data: RemoteGameSnapshot | null,
  getState: () => GameState,
  setState: (partial: Partial<GameState>) => void,
) => {
  if (!data || !data.fen) return;
  const state = getState();
  if (data.fen === state.fen) return; // echo of our own write

  const chess = state.chess;
  let appliedMove: Move | null = null;
  try {
    if (data.lastSan) {
      appliedMove = chess.move(data.lastSan);
    } else if (data.lastMove?.from && data.lastMove?.to) {
      appliedMove = chess.move({
        from: data.lastMove.from,
        to: data.lastMove.to,
        promotion: data.lastMove.promotion || 'q',
      });
    }
  } catch {
    appliedMove = null;
  }

  if (appliedMove && chess.fen() === data.fen) {
    const captured = {
      w: [...state.capturedPieces.w],
      b: [...state.capturedPieces.b],
    };
    if (appliedMove.captured) {
      captured[appliedMove.color].push(appliedMove.captured);
    }

    const updatePayload: Partial<GameState> = {
      fen: data.fen,
      chess,
      lastMove: {
        from: appliedMove.from as Square,
        to: appliedMove.to as Square,
      },
      history: [...state.history, data.fen],
      moveHistory: [...state.moveHistory, appliedMove],
      capturedPieces: captured,
      selectedSquare: null,
      validMoves: [],
    };

    if (chess.isCheckmate()) {
      const playerWon = appliedMove.color === state.playerColor;
      if (playerWon) playCheckmate(); else playLoss();
      updatePayload.phase = 'gameover';
      updatePayload.wizardMessage = playerWon
        ? (pickWizardLine('first_checkmate') || '🏆 CHECKMATE! You win!')
        : (pickWizardLine('game_lose') || '😔 Checkmate! Your friend wins this time!');
      updatePayload.wizardEmotion = playerWon ? 'excited' : 'sad';
    } else if (chess.isDraw()) {
      updatePayload.phase = 'gameover';
      updatePayload.wizardMessage = pickWizardLine('draw') || '🤝 A valiant draw! Both armies fought with honour.';
      updatePayload.wizardEmotion = 'happy';
    } else if (chess.isCheck()) {
      playCheck();
      if (chess.turn() === state.playerColor) {
        updatePayload.wizardMessage = pickWizardLine('check_warning') || '⚠️ Watch out! Your King is in check!';
        updatePayload.wizardEmotion = 'warning';
      }
    } else if (appliedMove.captured) {
      playCapture();
    } else {
      playMove();
    }

    setState(updatePayload);
  } else {
    // Hard resync — rebuild from FEN. Guard against malformed remote FENs.
    let fresh: Chess;
    try {
      fresh = new Chess(data.fen);
    } catch {
      console.error('Ignored invalid remote FEN:', data.fen);
      return;
    }
    const resyncPayload: Partial<GameState> = {
      fen: data.fen,
      chess: fresh,
      lastMove: data.lastMove
        ? { from: data.lastMove.from as Square, to: data.lastMove.to as Square }
        : null,
      history: [data.fen],
      moveHistory: [],
      selectedSquare: null,
      validMoves: [],
    };
    if (fresh.isCheckmate() || fresh.isDraw()) {
      resyncPayload.phase = 'gameover';
    }
    setState(resyncPayload);
  }
};

// ──────────────────────────────────────────────
// Store
// ──────────────────────────────────────────────
interface LocalStoragePayload {
  goldCoins: number;
  unlockedThemes: string[];
  currentTheme: string;
  unlockedSkins: string[];
  currentSkin: string;
  unlockedAvatars: string[];
  currentAvatar: string;
  puzzleProgress: Record<string, boolean>;
  badges: Badge[];
  dailyStreak?: number;
  dailyBestStreak?: number;
  lastDailyDate?: string | null;
  aiRecord?: Record<string, ('w' | 'l' | 'd')[]>;
  lifetimeAiStats?: Record<string, { w: number; l: number; d: number }>;
  completedOpenings?: Record<string, boolean>;
  playerProfile?: PlayerProfile | null;
  savedGames?: SavedGame[];
}

const saveToLocalStorage = (state: LocalStoragePayload) => {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('chess_kids_saved_data', JSON.stringify({
        goldCoins: state.goldCoins,
        unlockedThemes: state.unlockedThemes,
        currentTheme: state.currentTheme,
        unlockedSkins: state.unlockedSkins,
        currentSkin: state.currentSkin,
        unlockedAvatars: state.unlockedAvatars,
        currentAvatar: state.currentAvatar,
        puzzleProgress: state.puzzleProgress,
        badges: state.badges.map((b: Badge) => ({ id: b.id, earned: b.earned, earnedAt: b.earnedAt })),
        dailyStreak: state.dailyStreak ?? 0,
        dailyBestStreak: state.dailyBestStreak ?? 0,
        lastDailyDate: state.lastDailyDate ?? null,
        aiRecord: state.aiRecord ?? {},
        lifetimeAiStats: state.lifetimeAiStats ?? {},
        completedOpenings: state.completedOpenings ?? {},
        playerProfile: state.playerProfile ?? null,
        savedGames: state.savedGames ?? [],
      }));
    } catch (e) {
      console.error('Failed to save to localStorage:', e);
    }
  }
};

export const useGameStore = create<GameState>((set, get) => ({
  chess: new Chess(),
  fen: new Chess().fen(),
  history: [new Chess().fen()],
  moveHistory: [],

  selectedSquare: null,
  validMoves: [],
  lastMove: null,

  phase: 'home',
  mode: 'vs-ai',
  difficulty: 'squire',
  playerColor: 'w',

  isMultiplayer: false,
  roomId: null,

  aiThinking: false,

  capturedPieces: { w: [], b: [] },

  goldCoins: 0,
  badges: INITIAL_BADGES,

  // Cosmetics & shop
  unlockedThemes: ['classic'],
  currentTheme: 'classic',
  unlockedSkins: ['classic'],
  currentSkin: 'classic',
  unlockedAvatars: ['squire'],
  currentAvatar: 'squire',

  // Player profile & saved games
  playerProfile: null,
  savedGames: [],

  // Puzzle progress
  puzzleProgress: {},
  activePuzzleId: null,
  puzzleSolved: false,
  puzzleHintsUsed: 0,

  wizardMessage: null,
  wizardEmotion: 'idle',

  pendingPromotion: null,

  showHeatmap: false,
  showShields: false,
  showDangerAlerts: true,
  showCoords: false,
  hintArrow: null,
  hintLoading: false,
  recentBadgeToast: null,
  timeSpellsRemaining: 3,
  pendingTimeSpell: null,

  lastMoveQuality: null,
  lastMoveQualityAt: 0,

  lastMoveMotif: null,

  activeEndgameId: null,
  endgameMoveCount: 0,

  activeOpeningId: null,
  openingStep: 0,

  dailyStreak: 0,
  dailyBestStreak: 0,
  lastDailyDate: null,

  aiRecord: { squire: [], knight: [], bishop: [], king: [] },
  lifetimeAiStats: {
    squire: { w: 0, l: 0, d: 0 },
    knight: { w: 0, l: 0, d: 0 },
    bishop: { w: 0, l: 0, d: 0 },
    king:   { w: 0, l: 0, d: 0 },
  },
  suggestedDifficulty: null,

  gameVersion: 0,
  completedOpenings: {},
  lastPuzzleReward: 0,

  // ── Select / click square ──────────────────
  selectSquare: (square) => {
    const { chess, selectedSquare, validMoves, aiThinking, playerColor, isMultiplayer } = get();
    if (aiThinking) return;

    if (isMultiplayer && chess.turn() !== playerColor) {
      get().setWizardMessage("It's not your turn!", 'warning');
      return;
    }

    // Deselect if clicking the already selected square
    if (selectedSquare === square) {
      set({ selectedSquare: null, validMoves: [] });
      return;
    }

    // If a square was already selected and this is a valid destination — make the move
    if (selectedSquare && validMoves.includes(square)) {
      get().makeMove(selectedSquare, square);
      return;
    }

    // Otherwise, try to select the clicked square if it has our piece
    const piece = chess.get(square);
    if (!piece || piece.color !== playerColor) {
      set({ selectedSquare: null, validMoves: [] });
      return;
    }

    const moves = chess.moves({ square, verbose: true }) as Move[];
    const destinations = moves.map(m => m.to as Square);
    set({ selectedSquare: square, validMoves: destinations });
    playSelect();

    // Teach beginners about castling right when they tap their King while castling is legal.
    const currentMode = get().mode;
    if (
      piece.type === 'k' &&
      (currentMode === 'vs-ai' || currentMode === 'vs-friend') &&
      !get().wizardMessage
    ) {
      const castlingMoves = moves.filter(m => m.flags.includes('k') || m.flags.includes('q'));
      if (castlingMoves.length > 0) {
        const kMove = castlingMoves.find(m => m.flags.includes('k'));
        const qMove = castlingMoves.find(m => m.flags.includes('q'));
        const tip = kMove && qMove
          ? `🏰 Castling is ready! Tap ${kMove.to.toUpperCase()} (kingside) or ${qMove.to.toUpperCase()} (queenside) — your Rook hops over automatically!`
          : `🏰 Castling is ready! Tap the golden 🏰 square ${(kMove || qMove)!.to.toUpperCase()} — your King slides 2 squares and your Rook hops over!`;
        get().setWizardMessage(tip, 'happy');
      }
    }
  },

  // ── Make a move ────────────────────────────
  makeMove: (from, to, promotion) => {
    const { chess, history, moveHistory, playerColor, difficulty } = get();

    // ─── Opening Trainer interception ──────────────────────────────
    // Validate the player's intended move against the canonical book move BEFORE applying.
    if (get().mode === 'opening' && get().activeOpeningId) {
      const opening = OPENINGS.find(o => o.id === get().activeOpeningId);
      if (opening) {
        const step = opening.steps[get().openingStep];
        // Only validate when it's the player's turn in the script.
        if (step && step.color === chess.turn() && step.color === playerColor) {
          let expectedMove: Move | null = null;
          try {
            const tempChess = new Chess(chess.fen());
            expectedMove = tempChess.move(step.san);
          } catch {
            expectedMove = null;
          }
          if (expectedMove && (expectedMove.from !== from || expectedMove.to !== to)) {
            // Wrong move — highlight the book move with Merlin's golden arrow and coach the player.
            set({
              hintArrow: { from: expectedMove.from as Square, to: expectedMove.to as Square },
              wizardMessage: `✋ Not quite! In ${opening.name}, try ${expectedMove.from.toUpperCase()} → ${expectedMove.to.toUpperCase()} (${step.san}). Follow the golden arrow!`,
              wizardEmotion: 'warning',
            });
            return false;
          }
        }
      }
    }

    // Snapshot the position BEFORE the move so we can detect tactical motifs.
    const fenBefore = chess.fen();

    // Check if promotion needed
    const piece = chess.get(from);
    if (piece?.type === 'p') {
      const targetRank = playerColor === 'w' ? '8' : '1';
      if (to[1] === targetRank && !promotion) {
        set({ pendingPromotion: { from, to } });
        return false;
      }
    }

    let move: Move | null = null;
    try {
      move = chess.move({ from, to, promotion: promotion || 'q' });
    } catch {
      return false;
    }

    if (!move) return false;

    // Update captured pieces
    const captured = { ...get().capturedPieces };
    if (move.captured) {
      const capturingColor = move.color; // 'w' or 'b'
      captured[capturingColor] = [...captured[capturingColor], move.captured];
    }

    const newFen = chess.fen();
    const newHistory = [...history, newFen];
    const newMoveHistory = [...moveHistory, move];

    // Classify the move for instant coaching feedback (player moves only).
    const isPlayerMoveForQuality = move.color === playerColor;
    const newQuality = isPlayerMoveForQuality ? classifyMove(chess, move, playerColor) : null;

    // Detect tactical motif (fork/pin/skewer/discovered) for player moves only.
    let newMotif: Motif | null = null;
    if (isPlayerMoveForQuality) {
      try {
        const chessBefore = new Chess(fenBefore);
        newMotif = detectMotif(chessBefore, chess, move, playerColor);
      } catch {
        newMotif = null;
      }
    }

    set({
      fen: newFen,
      history: newHistory,
      moveHistory: newMoveHistory,
      selectedSquare: null,
      validMoves: [],
      lastMove: { from, to },
      capturedPieces: captured,
      pendingPromotion: null,
      hintArrow: null,
      hintLoading: false,
      lastMoveQuality: newQuality,
      lastMoveQualityAt: Date.now(),
      lastMoveMotif: newMotif,
    });

    // If we detected a tactical motif, surface it through the wizard so the kid
    // learns the name of the pattern they just executed.
    if (newMotif && !chess.isGameOver()) {
      get().setWizardMessage(`${newMotif.icon} ${newMotif.title} ${newMotif.explanation}`, 'excited');
    }

    // ── Sound effects (procedural, fire-and-forget) ─────────────────────
    if (chess.isCheckmate()) {
      // Winner is the side that just moved.
      if (move.color === playerColor) playCheckmate(); else playLoss();
    } else if (chess.isCheck()) {
      playCheck();
    } else if (move.captured) {
      playCapture();
    } else {
      playMove();
    }

    // ── Opening Trainer post-move handling ──────────────────────────────
    if (get().mode === 'opening' && get().activeOpeningId) {
      const opening = OPENINGS.find(o => o.id === get().activeOpeningId);
      if (opening) {
        const stepIdx = get().openingStep;
        const justPlayed = opening.steps[stepIdx];
        if (justPlayed && justPlayed.color === move.color) {
          // Show this move's commentary.
          get().setWizardMessage(
            `${justPlayed.icon || '📖'} ${justPlayed.commentary}`,
            move.color === playerColor ? 'happy' : 'idle'
          );
          const nextIdx = stepIdx + 1;
          set({ openingStep: nextIdx });

          const nextStep = opening.steps[nextIdx];
          if (!nextStep) {
            // Opening complete — reward the player once per opening.
            const alreadyCompleted = !!get().completedOpenings[opening.id];
            if (!alreadyCompleted) {
              set((state) => {
                const updated = { ...state.completedOpenings, [opening.id]: true };
                const nextState = { ...state, completedOpenings: updated };
                saveToLocalStorage(nextState);
                return { completedOpenings: updated };
              });
              get().addCoins(opening.reward);
            }
            const completionVersion = get().gameVersion;
            setTimeout(() => {
              if (get().gameVersion !== completionVersion) return;
              get().setWizardMessage(
                alreadyCompleted
                  ? `🎓 ${opening.name} complete! Great practice — reward was already claimed.`
                  : `🎓 ${opening.name} mastered! +${opening.reward} gold. Try another opening to grow your repertoire!`,
                'excited'
              );
            }, 1400);
          } else if (nextStep.color !== playerColor) {
            // Auto-play the opponent's book reply after a short pause.
            const replyVersion = get().gameVersion;
            setTimeout(() => {
              const cur = get();
              if (cur.gameVersion !== replyVersion) return;
              if (cur.mode !== 'opening' || cur.activeOpeningId !== opening.id) return;
              let bookMove: Move | null = null;
              try {
                const tmp = new Chess(cur.chess.fen());
                bookMove = tmp.move(nextStep.san);
              } catch {
                bookMove = null;
              }
              if (bookMove) {
                cur.makeMove(bookMove.from as Square, bookMove.to as Square, bookMove.promotion);
              }
            }, 1200);
          }
        }
      }
      return true; // skip the rest of makeMove flow (no badges/endgame/etc. while training)
    }

    // Intercept Puzzle Mode moves
    if (get().mode === 'puzzle') {
      const { activePuzzleId, puzzleSolved } = get();
      const puzzle = PUZZLES.find(p => p.id === activePuzzleId);
      if (puzzle && !puzzleSolved) {
        const playerMoveStr = from + to;
        const matchesSolution = puzzle.solution.includes(playerMoveStr);
        if (matchesSolution) {
          // Check if this is today's Daily Quest — bonus reward + streak update.
          const today = getTodayDateStr();
          const isDaily =
            puzzle.id === getDailyPuzzleId(today) &&
            get().lastDailyDate !== today;
          const alreadySolved = !!get().puzzleProgress[puzzle.id];
          const totalReward = isDaily ? puzzle.reward * 2 : (alreadySolved ? 0 : puzzle.reward);

          set((state) => {
            const updatedProgress = { ...state.puzzleProgress, [puzzle.id]: true };
            const newStreak = isDaily
              ? nextStreak(state.dailyStreak, state.lastDailyDate, today)
              : state.dailyStreak;
            const newBest = isDaily ? Math.max(state.dailyBestStreak, newStreak) : state.dailyBestStreak;
            const newState = {
              ...state,
              goldCoins: state.goldCoins + totalReward,
              puzzleProgress: updatedProgress,
              puzzleSolved: true,
              lastPuzzleReward: totalReward,
              dailyStreak: newStreak,
              dailyBestStreak: newBest,
              lastDailyDate: isDaily ? today : state.lastDailyDate,
            };
            saveToLocalStorage(newState);
            return newState;
          });
          playCheckmate();
          if (totalReward > 0) playCoins(isDaily ? 4 : 2);
          if (isDaily) {
            get().setWizardMessage(
              `🔥 Daily Quest complete! Streak: ${get().dailyStreak}. Bonus ${puzzle.reward} gold — total ${totalReward}!`,
              'excited'
            );
          } else if (alreadySolved) {
            get().setWizardMessage(`✅ Quest solved again! Nice practice — gold reward was already claimed.`, 'happy');
          } else {
            get().setWizardMessage(`🏆 Quest Complete! Excellent move! You earned ${totalReward} gold coins!`, 'excited');
          }
        } else {
          const puzzleVersion = get().gameVersion;
          get().setWizardMessage('❌ Not quite! That was not the winning move. Try again!', 'warning');
          setTimeout(() => {
            if (get().gameVersion !== puzzleVersion) return;
            if (get().mode === 'puzzle' && get().activePuzzleId === puzzle.id && !get().puzzleSolved) {
              get().resetActivePuzzle();
            }
          }, 1500);
        }
      }
      return true;
    }

    // Multiplayer sync
    const { isMultiplayer, roomId } = get();
    if (isMultiplayer && roomId) {
      getMultiplayerFirebase()
        .then((fb) =>
          fb.update(fb.ref(fb.rtdb, `games/${roomId}`), {
            fen: newFen,
            lastMove: { from, to, promotion: promotion || null },
            lastSan: move.san,
            lastCaptured: move.captured || null,
            turn: chess.turn(),
            timestamp: Date.now(),
          })
        )
        .catch(e => console.error("Firebase sync error:", e));
    }

    // ── Badge triggers (player moves only!) ────────────────
    const { earnBadge, addCoins, setWizardMessage, badges } = get();
    const isPlayerMove = move.color === playerColor;
    const playerMoves = newMoveHistory.filter(m => m.color === playerColor);

    if (isPlayerMove) {
      if (playerMoves.length === 1 && !badges.find(b => b.id === 'first_move')?.earned) {
        earnBadge('first_move');
        addCoins(5);
      }
      if (move.captured && !badges.find(b => b.id === 'first_capture')?.earned) {
        earnBadge('first_capture');
        addCoins(10);
        setWizardMessage(pickWizardLine('first_capture') || '⚔️ First blood! You captured your first piece!', 'excited');
      }
      if (move.captured === 'q' && !badges.find(b => b.id === 'queen_capture')?.earned) {
        earnBadge('queen_capture');
        addCoins(50);
        setWizardMessage(pickWizardLine('queen_capture') || '🐉 You slew the Dragon Queen! LEGENDARY move!', 'excited');
      }
      if (move.flags.includes('k') || move.flags.includes('q')) {
        if (!badges.find(b => b.id === 'first_castle')?.earned) {
          earnBadge('first_castle');
          addCoins(15);
          setWizardMessage(pickWizardLine('first_castle') || '🏰 Brilliant! Your castle walls grow stronger!', 'excited');
        }
      }
      if (chess.isCheck() && !badges.find(b => b.id === 'first_check')?.earned) {
        earnBadge('first_check');
        addCoins(20);
        setWizardMessage(pickWizardLine('first_check') || '👑 The enemy King trembles before you!', 'excited');
      }
      if (move.flags.includes('p') && !badges.find(b => b.id === 'pawn_promote')?.earned) {
        earnBadge('pawn_promote');
        addCoins(30);
        setWizardMessage(pickWizardLine('pawn_promote') || '✨ Your brave pawn ascends to royalty!', 'excited');
      }
      if (playerMoves.length >= 10 && !badges.find(b => b.id === 'survive_10')?.earned) {
        earnBadge('survive_10');
        addCoins(10);
      }
    }

    // ── Checkmate / Game Over handling (ALWAYS runs, not gated on first_checkmate!) ──
    if (chess.isCheckmate()) {
      const playerWon = isPlayerMove;
      if (playerWon) {
        if (!badges.find(b => b.id === 'first_checkmate')?.earned) {
          earnBadge('first_checkmate');
          addCoins(100);
        }
        setWizardMessage(pickWizardLine('first_checkmate') || '🏆 CHECKMATE! You are a true Grand Master!', 'excited');

        // Scholar's mate check — 4 moves or fewer for the player
        if (playerMoves.length <= 4 && !badges.find(b => b.id === 'scholar_mate')?.earned) {
          earnBadge('scholar_mate');
          addCoins(75);
        }

        // Beat AI badges
        if (get().mode === 'vs-ai') {
          const aiId =
            difficulty === 'squire' ? 'beat_ai_squire' :
            difficulty === 'knight' ? 'beat_ai_knight' :
            difficulty === 'bishop' ? 'beat_ai_bishop' :
            difficulty === 'king'   ? 'beat_ai_king'   : null;
          if (aiId && !badges.find(b => b.id === aiId)?.earned) {
            earnBadge(aiId);
            addCoins(50);
          }
        }

        // Endgame drill completion reward
        if (get().mode === 'endgame' && get().activeEndgameId) {
          const drill = ENDGAME_DRILLS.find(d => d.id === get().activeEndgameId);
          if (drill) {
            const playerMovesUsed = playerMoves.length;
            const onPar = playerMovesUsed <= drill.parMoves;
            const reward = onPar ? drill.reward * 2 : drill.reward;
            addCoins(reward);
            setWizardMessage(
              onPar
                ? `${drill.icon} Perfect! Completed in ${playerMovesUsed} moves (par ${drill.parMoves}) — bonus 2× gold: ${reward} coins!`
                : `${drill.icon} Drill complete in ${playerMovesUsed} moves — ${reward} gold earned!`,
              'excited'
            );
          }
        }
      } else {
        setWizardMessage(
          pickWizardLine('game_lose') || '😔 The Wizard wins this time. Keep practicing!',
          'sad'
        );
      }

      // Adaptive Difficulty & lifetime record — record W/L on every vs-AI game.
      if (get().mode === 'vs-ai') {
        get().recordAiResult(playerWon ? 'w' : 'l');
      }

      set({ phase: 'gameover' });
    } else if (chess.isDraw()) {
      setWizardMessage(pickWizardLine('draw') || '🤝 A valiant draw! Both armies fought with honour.', 'happy');
      if (get().mode === 'vs-ai') {
        get().recordAiResult('d');
      }
      set({ phase: 'gameover' });
    }

    // Soft wizard hints
    if (chess.isCheck() && !chess.isCheckmate()) {
      if (chess.turn() === playerColor) {
        setWizardMessage(pickWizardLine('check_warning') || '⚠️ Watch out! Your King is in check! Defend quickly!', 'warning');
      }
    }

    // ── Time Spell blunder warning trigger ──
    if (!chess.isGameOver() && get().mode === 'vs-ai' && isPlayerMove && get().timeSpellsRemaining > 0 && !get().pendingTimeSpell) {
      const nextMoves = chess.moves({ verbose: true }) as Move[];
      const territory = calculateTerritory(chess);
      const PIECE_VALUES: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };

      const heavyThreat = nextMoves.find(m => {
        // 1. Opponent can capture a piece worth >= 3 (knight or up) that is undefended.
        if (m.captured && (PIECE_VALUES[m.captured] ?? 0) >= 3) {
          const sqControl = territory[m.to];
          if (sqControl) {
            const friendlyControls = playerColor === 'w' ? sqControl.whiteControls : sqControl.blackControls;
            if (friendlyControls === 0) return true;
          }
        }

        // 2. Opponent can deliver immediate checkmate (chess.js SAN already marks mate with '#').
        if (m.san.endsWith('#')) return true;

        return false;
      });

      if (heavyThreat) {
        set({
          pendingTimeSpell: {
            playerMove: { from, to, promotion },
            opponentMove: heavyThreat
          }
        });
      }
    }

    return true;
  },

  // ── Takeback ──────────────────────────────
  takeback: () => {
    const { history, moveHistory, mode, isMultiplayer } = get();
    if (isMultiplayer || mode === 'opening' || mode === 'puzzle') return;
    if (history.length <= 1) return;
    // Pop the last 2 entries (player's move + AI's move) or just 1 if at start
    const newHistory = history.length > 2 ? history.slice(0, -2) : history.slice(0, -1);
    const newMoveHistory = history.length > 2 ? moveHistory.slice(0, -2) : moveHistory.slice(0, -1);
    const prevFen = newHistory[newHistory.length - 1];
    const chess = new Chess(prevFen);
    const prevMove = newMoveHistory[newMoveHistory.length - 1] ?? null;
    set({
      chess,
      fen: prevFen,
      history: newHistory,
      moveHistory: newMoveHistory,
      capturedPieces: deriveCapturedPieces(newMoveHistory),
      selectedSquare: null,
      validMoves: [],
      lastMove: prevMove ? { from: prevMove.from as Square, to: prevMove.to as Square } : null,
      aiThinking: false,
      lastMoveQuality: null,
      lastMoveMotif: null,
      hintArrow: null,
      hintLoading: false,
    });
  },

  // ── New game ──────────────────────────────
  newGame: () => {
    // Drop any active multiplayer subscription so it doesn't leak into the
    // new local game (e.g. when clicking "Play Again" from a multiplayer room).
    detachMultiplayerListener();
    resetStockfishGame();
    const chess = new Chess();
    set((state) => ({
      chess,
      fen: chess.fen(),
      history: [chess.fen()],
      moveHistory: [],
      selectedSquare: null,
      validMoves: [],
      lastMove: null,
      aiThinking: false,
      capturedPieces: { w: [], b: [] },
      wizardMessage: null,
      wizardEmotion: 'idle',
      pendingPromotion: null,
      phase: 'playing',
      isMultiplayer: false,
      roomId: null,
      timeSpellsRemaining: 3,
      pendingTimeSpell: null,
      lastMoveQuality: null,
      lastMoveQualityAt: 0,
      lastMoveMotif: null,
      hintArrow: null,
      hintLoading: false,
      // Reset mode to vs-ai (clears any lingering puzzle/endgame state)
      mode: 'vs-ai',
      activePuzzleId: null,
      puzzleSolved: false,
      puzzleHintsUsed: 0,
      lastPuzzleReward: 0,
      activeEndgameId: null,
      endgameMoveCount: 0,
      activeOpeningId: null,
      openingStep: 0,
      suggestedDifficulty: null,
      gameVersion: state.gameVersion + 1,
    }));
  },

  // ── Setters ───────────────────────────────
  setDifficulty:    (d) => set({ difficulty: d }),
  setMode:          (m) => set({ mode: m }),
  setPlayerColor:   (c) => set({ playerColor: c }),
  setPhase:         (p) => set({ phase: p }),
  setAiThinking:    (v) => set({ aiThinking: v }),
  setPendingPromotion: (p) => set({ pendingPromotion: p }),

  setWizardMessage: (msg, emotion = 'happy') =>
    set({ wizardMessage: msg, wizardEmotion: emotion }),

  resetWizard: () =>
    set({ wizardMessage: null, wizardEmotion: 'idle' }),

  earnBadge: (id) =>
    set((state) => {
      // Only award if not already earned
      if (state.badges.find(b => b.id === id)?.earned) return state;
      const updatedBadges = state.badges.map(b =>
        b.id === id ? { ...b, earned: true, earnedAt: Date.now() } : b
      );
      const newlyEarned = updatedBadges.find(b => b.id === id) ?? null;
      // Persist immediately — kids close the tab right after winning.
      saveToLocalStorage({ ...state, badges: updatedBadges });
      playBadge();
      return { badges: updatedBadges, recentBadgeToast: newlyEarned };
    }),

  addCoins: (n) =>
    set((state) => {
      const newCoins = state.goldCoins + n;
      saveToLocalStorage({ ...state, goldCoins: newCoins });
      if (n > 0) playCoins(Math.min(4, Math.ceil(n / 20)));
      return { goldCoins: newCoins };
    }),

  // ── Multiplayer Logic ────────────────────────
  createMultiplayerRoom: async () => {
    // Clean up any prior subscription before creating a new room
    detachMultiplayerListener();

    const roomId = generateRoomCode();
    const chess = new Chess();
    const initialFen = chess.fen();

    let fb: MultiplayerFirebase;
    try {
      fb = await getMultiplayerFirebase();
      await ensureMultiplayerAuth(fb);
      const gameRef = fb.ref(fb.rtdb, `games/${roomId}`);
      await fb.set(gameRef, {
        fen: initialFen,
        turn: 'w',
        timestamp: Date.now(),
        status: 'waiting',
        whiteUid: fb.auth?.currentUser?.uid ?? null,
      });
    } catch (err) {
      console.error('Failed to create multiplayer room:', err);
      const message =
        err instanceof Error && /PERMISSION_DENIED/i.test(err.message)
          ? '⚠️ Multiplayer server rejected the request (Firebase database rules blocked room creation).'
          : '⚠️ Could not create a multiplayer room. Please check your connection and try again.';
      get().setWizardMessage(message, 'warning');
      return null;
    }

    const gameRef = fb.ref(fb.rtdb, `games/${roomId}`);

    set((state) => ({
      isMultiplayer: true,
      roomId,
      mode: 'vs-friend',
      playerColor: 'w',
      chess,
      fen: initialFen,
      history: [initialFen],
      moveHistory: [],
      capturedPieces: { w: [], b: [] },
      lastMove: null,
      selectedSquare: null,
      validMoves: [],
      phase: 'playing',
      aiThinking: false,
      pendingTimeSpell: null,
      pendingPromotion: null,
      wizardMessage: `Room created! Invite code: ${roomId}`,
      wizardEmotion: 'happy',
      hintArrow: null,
      hintLoading: false,
      gameVersion: state.gameVersion + 1,
    }));

    // Listen for opponent moves and sync history + captured pieces locally.
    fb.onValue(gameRef, (snapshot) => {
      applyRemoteSnapshot(snapshot.val() as RemoteGameSnapshot | null, get, (partial) => set(partial));
    });
    multiplayerUnsubscribe = () => {
      fb.off(gameRef);
    };

    return roomId;
  },

  joinMultiplayerRoom: async (roomId: string) => {
    detachMultiplayerListener();

    roomId = roomId.toUpperCase();

    let fb: MultiplayerFirebase;
    let data: (RemoteGameSnapshot & { status?: string; blackUid?: string | null }) | null = null;
    try {
      fb = await getMultiplayerFirebase();
      await ensureMultiplayerAuth(fb);
      const gameRef = fb.ref(fb.rtdb, `games/${roomId}`);
      const snapshot = await fb.get(gameRef);
      if (!snapshot.exists()) {
        get().setWizardMessage(`Room ${roomId} not found!`, 'sad');
        return false;
      }
      data = snapshot.val() as RemoteGameSnapshot & { status?: string; blackUid?: string | null };
    } catch (err) {
      console.error('Failed to join multiplayer room:', err);
      const message =
        err instanceof Error && /PERMISSION_DENIED/i.test(err.message)
          ? '⚠️ Multiplayer server rejected the request (Firebase database rules blocked access).'
          : '⚠️ Could not join room. Please check your connection and try again.';
      get().setWizardMessage(message, 'warning');
      return false;
    }

    if (!data || !data.fen) {
      get().setWizardMessage(`Room ${roomId} is corrupted or empty.`, 'sad');
      return false;
    }

    if (data.status && data.status !== 'waiting') {
      get().setWizardMessage(`Room ${roomId} is already full or ended!`, 'warning');
      return false;
    }

    let newChess: Chess;
    try {
      newChess = new Chess(data.fen);
    } catch {
      get().setWizardMessage(`Room ${roomId} has an invalid board state.`, 'sad');
      return false;
    }

    const gameRef = fb.ref(fb.rtdb, `games/${roomId}`);
    try {
      // Mark as joined without clobbering room metadata.
      await fb.update(gameRef, {
        status: 'playing',
        blackUid: fb.auth?.currentUser?.uid ?? null,
      });
    } catch (err) {
      console.error('Failed to mark room as playing:', err);
      get().setWizardMessage('⚠️ Could not join room (permission denied).', 'warning');
      return false;
    }

    set((state) => ({
      isMultiplayer: true,
      roomId,
      mode: 'vs-friend',
      playerColor: 'b', // Joiner is black
      chess: newChess,
      fen: data!.fen!,
      history: [data!.fen!],
      moveHistory: [],
      capturedPieces: { w: [], b: [] },
      lastMove: data!.lastMove
        ? { from: data!.lastMove.from as Square, to: data!.lastMove.to as Square }
        : null,
      selectedSquare: null,
      validMoves: [],
      phase: 'playing',
      aiThinking: false,
      pendingTimeSpell: null,
      pendingPromotion: null,
      wizardMessage: 'Joined successfully! You are playing as Black.',
      wizardEmotion: 'excited',
      hintArrow: null,
      hintLoading: false,
      gameVersion: state.gameVersion + 1,
    }));

    // Listen for moves
    fb.onValue(gameRef, (snapshot) => {
      applyRemoteSnapshot(snapshot.val() as RemoteGameSnapshot | null, get, (partial) => set(partial));
    });
    multiplayerUnsubscribe = () => {
      fb.off(gameRef);
    };

    return true;
  },

  leaveMultiplayerRoom: () => {
    const { roomId } = get();
    detachMultiplayerListener();
    if (roomId) {
      getMultiplayerFirebase()
        .then((fb) => fb.update(fb.ref(fb.rtdb, `games/${roomId}`), { status: 'closed' }))
        .catch(() => {});
    }
    set({
      isMultiplayer: false,
      roomId: null,
      mode: 'vs-ai'
    });
    get().newGame();
  },

  buyTheme: (themeId, cost) => {
    const { goldCoins, unlockedThemes } = get();
    if (goldCoins < cost || unlockedThemes.includes(themeId)) {
      return false;
    }
    set((state) => {
      const newState = {
        ...state,
        goldCoins: state.goldCoins - cost,
        unlockedThemes: [...state.unlockedThemes, themeId],
        currentTheme: themeId,
      };
      saveToLocalStorage(newState);
      return newState;
    });
    get().setWizardMessage('🎉 Theme unlocked and equipped! Enjoy the magic!', 'excited');
    return true;
  },

  equipTheme: (themeId) => {
    const { unlockedThemes } = get();
    if (!unlockedThemes.includes(themeId)) return;
    set((state) => {
      const newState = { ...state, currentTheme: themeId };
      saveToLocalStorage(newState);
      return newState;
    });
  },

  buySkin: (skinId, cost) => {
    const { goldCoins, unlockedSkins } = get();
    if (goldCoins < cost || unlockedSkins.includes(skinId)) {
      return false;
    }
    set((state) => {
      const newState = {
        ...state,
        goldCoins: state.goldCoins - cost,
        unlockedSkins: [...state.unlockedSkins, skinId],
        currentSkin: skinId,
      };
      saveToLocalStorage(newState);
      return newState;
    });
    get().setWizardMessage('🎉 Wizard skin unlocked! Say hello to your new mentor!', 'excited');
    return true;
  },

  equipSkin: (skinId) => {
    const { unlockedSkins } = get();
    if (!unlockedSkins.includes(skinId)) return;
    set((state) => {
      const newState = { ...state, currentSkin: skinId };
      saveToLocalStorage(newState);
      return newState;
    });
  },

  buyAvatar: (avatarId, cost) => {
    const { goldCoins, unlockedAvatars } = get();
    if (goldCoins < cost || unlockedAvatars.includes(avatarId)) {
      return false;
    }
    set((state) => {
      const newState = {
        ...state,
        goldCoins: state.goldCoins - cost,
        unlockedAvatars: [...state.unlockedAvatars, avatarId],
        currentAvatar: avatarId,
      };
      saveToLocalStorage(newState);
      return newState;
    });
    get().setWizardMessage('🎉 New knight avatar unlocked! Suit up, brave warrior!', 'excited');
    return true;
  },

  equipAvatar: (avatarId) => {
    const { unlockedAvatars } = get();
    if (!unlockedAvatars.includes(avatarId)) return;
    set((state) => {
      const newState = { ...state, currentAvatar: avatarId };
      saveToLocalStorage(newState);
      return newState;
    });
  },

  startPuzzle: (puzzleId) => {
    const puzzle = PUZZLES.find(p => p.id === puzzleId);
    if (!puzzle) return;

    const chess = new Chess(puzzle.fen);
    set((state) => ({
      mode: 'puzzle',
      activePuzzleId: puzzleId,
      chess,
      fen: chess.fen(),
      history: [chess.fen()],
      moveHistory: [],
      // Make sure the player gets to move the side whose turn it is in the puzzle FEN.
      // Otherwise (e.g., a user who toggled "Play as Black") pieces become unselectable.
      playerColor: chess.turn(),
      selectedSquare: null,
      validMoves: [],
      lastMove: null,
      aiThinking: false,
      capturedPieces: { w: [], b: [] },
      pendingPromotion: null,
      pendingTimeSpell: null,
      phase: 'playing',
      puzzleSolved: false,
      puzzleHintsUsed: 0,
      lastPuzzleReward: 0,
      wizardMessage: `Quest: ${puzzle.title}. ${puzzle.description}`,
      wizardEmotion: 'happy',
      hintArrow: null,
      hintLoading: false,
      gameVersion: state.gameVersion + 1,
    }));
  },

  resetActivePuzzle: () => {
    const { activePuzzleId } = get();
    if (!activePuzzleId) return;
    get().startPuzzle(activePuzzleId);
  },

  exitPuzzleMode: () => {
    set({
      mode: 'vs-ai',
      activePuzzleId: null,
      puzzleSolved: false,
      puzzleHintsUsed: 0,
    });
    get().newGame();
  },

  // ── Endgame drill mode ────────────────────────
  startEndgame: (endgameId: string) => {
    const drill: EndgameDrill | undefined = ENDGAME_DRILLS.find(d => d.id === endgameId);
    if (!drill) return;
    const chess = new Chess(drill.fen);
    set((state) => ({
      mode: 'endgame',
      activeEndgameId: endgameId,
      activePuzzleId: null,
      puzzleSolved: false,
      chess,
      fen: chess.fen(),
      history: [chess.fen()],
      moveHistory: [],
      playerColor: chess.turn(),  // play whichever side has to move (always white in our drills)
      // Easiest AI for kids — Squire = semi-random king shuffling.
      difficulty: 'squire',
      selectedSquare: null,
      validMoves: [],
      lastMove: null,
      aiThinking: false,
      capturedPieces: { w: [], b: [] },
      pendingPromotion: null,
      pendingTimeSpell: null,
      timeSpellsRemaining: 3,
      lastMoveQuality: null,
      lastMoveQualityAt: 0,
      lastMoveMotif: null,
      hintArrow: null,
      hintLoading: false,
      endgameMoveCount: 0,
      phase: 'playing',
      wizardMessage: `${drill.icon} ${drill.title}: ${drill.description}`,
      wizardEmotion: 'happy',
      gameVersion: state.gameVersion + 1,
    }));
  },

  exitEndgameMode: () => {
    set({
      mode: 'vs-ai',
      activeEndgameId: null,
      endgameMoveCount: 0,
    });
    get().newGame();
  },

  // ── Opening Trainer mode ─────────────────────
  startOpening: (openingId: string) => {
    const opening = OPENINGS.find(o => o.id === openingId);
    if (!opening) return;
    // Openings start from the standard initial position, flipped when playing Black.
    const chess = new Chess();
    const isBlack = opening.side === 'b';
    set((state) => ({
      mode: 'opening',
      activeOpeningId: openingId,
      openingStep: 0,
      activePuzzleId: null,
      puzzleSolved: false,
      activeEndgameId: null,
      chess,
      fen: chess.fen(),
      history: [chess.fen()],
      moveHistory: [],
      playerColor: opening.side,
      selectedSquare: null,
      validMoves: [],
      lastMove: null,
      aiThinking: false,
      capturedPieces: { w: [], b: [] },
      pendingPromotion: null,
      pendingTimeSpell: null,
      lastMoveQuality: null,
      lastMoveQualityAt: 0,
      lastMoveMotif: null,
      hintArrow: null,
      hintLoading: false,
      phase: 'playing',
      wizardMessage: isBlack
        ? `📚 ${opening.name} (you play Black): ${opening.description} Watch White's first move…`
        : `📚 ${opening.name} (you play White): ${opening.description} Play the first book move — or tap Show Book Move!`,
      wizardEmotion: 'happy',
      gameVersion: state.gameVersion + 1,
    }));

    // When playing as Black, auto-play White's opening book move after a short pause.
    if (isBlack && opening.steps[0]?.color === 'w') {
      const startVersion = get().gameVersion;
      setTimeout(() => {
        const cur = get();
        if (cur.gameVersion !== startVersion) return;
        if (cur.mode !== 'opening' || cur.activeOpeningId !== opening.id) return;
        let bookMove: Move | null = null;
        try {
          const tmp = new Chess(cur.chess.fen());
          bookMove = tmp.move(opening.steps[0].san);
        } catch {
          bookMove = null;
        }
        if (bookMove) {
          cur.makeMove(bookMove.from as Square, bookMove.to as Square, bookMove.promotion);
        }
      }, 700);
    }
  },

  exitOpeningMode: () => {
    set({
      mode: 'vs-ai',
      activeOpeningId: null,
      openingStep: 0,
    });
    get().newGame();
  },

  // ── Adaptive Difficulty ──────────────────────
  recordAiResult: (result) => {
    set((state) => {
      // Only record in vs-AI mode (not endgame/puzzle/opening).
      if (state.mode !== 'vs-ai') return state;

      const cur = state.aiRecord[state.difficulty] ?? [];
      const updated = [...cur, result].slice(-5); // keep last 5

      // Look at the last 3 results to compute a suggestion.
      const last3 = updated.slice(-3);
      const wins = last3.filter(r => r === 'w').length;
      const losses = last3.filter(r => r === 'l').length;

      const order: Difficulty[] = ['squire', 'knight', 'bishop', 'king'];
      const idx = order.indexOf(state.difficulty);

      let suggested: Difficulty | null = null;
      if (last3.length === 3 && wins === 3 && idx < order.length - 1) {
        suggested = order[idx + 1];
      } else if (last3.length >= 2 && losses >= 2 && idx > 0) {
        // Gentler trigger for step-down — kids need it sooner.
        suggested = order[idx - 1];
      }

      const newAiRecord = { ...state.aiRecord, [state.difficulty]: updated };
      const prevLifetime = state.lifetimeAiStats[state.difficulty] ?? { w: 0, l: 0, d: 0 };
      const newLifetimeStats = {
        ...state.lifetimeAiStats,
        [state.difficulty]: {
          ...prevLifetime,
          [result]: prevLifetime[result] + 1,
        },
      };
      const newState = {
        ...state,
        aiRecord: newAiRecord,
        lifetimeAiStats: newLifetimeStats,
        suggestedDifficulty: suggested,
      };
      saveToLocalStorage(newState);
      return {
        aiRecord: newAiRecord,
        lifetimeAiStats: newLifetimeStats,
        suggestedDifficulty: suggested,
      };
    });
  },

  acceptSuggestedDifficulty: () => {
    const { suggestedDifficulty } = get();
    if (!suggestedDifficulty) return;
    set({ difficulty: suggestedDifficulty, suggestedDifficulty: null });
    get().newGame();
  },

  dismissSuggestion: () => set({ suggestedDifficulty: null }),

  usePuzzleHint: () => {
    const { activePuzzleId, puzzleHintsUsed } = get();
    if (!activePuzzleId) return;
    const puzzle = PUZZLES.find(p => p.id === activePuzzleId);
    if (!puzzle || !puzzle.hints) return;

    if (puzzleHintsUsed < puzzle.hints.length) {
      const nextHint = puzzle.hints[puzzleHintsUsed];
      set({ puzzleHintsUsed: puzzleHintsUsed + 1 });
      get().setWizardMessage(`💡 Hint: ${nextHint}`, 'happy');
    } else {
      get().setWizardMessage('No more hints available! You can do this! ⚔️', 'warning');
    }
  },

  toggleHeatmap: () => {
    set({ showHeatmap: !get().showHeatmap });
  },

  toggleShields: () => {
    set({ showShields: !get().showShields });
  },

  toggleDangerAlerts: () => {
    set({ showDangerAlerts: !get().showDangerAlerts });
  },

  toggleCoords: () => {
    set({ showCoords: !get().showCoords });
  },

  showCastlingHint: () => {
    const { phase, aiThinking, chess, playerColor } = get();
    if (phase !== 'playing' || aiThinking || chess.turn() !== playerColor || chess.isGameOver()) {
      return;
    }
    const castlingMoves = (chess.moves({ verbose: true }) as Move[]).filter(
      m => m.flags.includes('k') || m.flags.includes('q')
    );
    if (castlingMoves.length === 0) return;

    const kMove = castlingMoves.find(m => m.flags.includes('k'));
    const qMove = castlingMoves.find(m => m.flags.includes('q'));
    const preferred = kMove ?? qMove!;
    const kingSquare = preferred.from as Square;
    const kingMoves = chess.moves({ square: kingSquare, verbose: true }) as Move[];
    const isKingside = preferred.flags.includes('k');

    const wizardMessage = kMove && qMove
      ? `🏰 Castling is ready! Move your King 2 squares to ${kMove.to.toUpperCase()} (kingside) or ${qMove.to.toUpperCase()} (queenside) — your Rook jumps over automatically!`
      : `🏰 Castling is ready! Move your King 2 squares from ${preferred.from.toUpperCase()} to ${preferred.to.toUpperCase()} (${isKingside ? 'kingside' : 'queenside'}) — your Rook jumps over to guard him!`;

    set({
      selectedSquare: kingSquare,
      validMoves: kingMoves.map(m => m.to as Square),
      hintArrow: { from: kingSquare, to: preferred.to as Square },
      wizardMessage,
      wizardEmotion: 'happy',
    });
    playSelect();
  },

  clearHintArrow: () => {
    set({ hintArrow: null });
  },

  clearRecentBadgeToast: () => {
    set({ recentBadgeToast: null });
  },

  requestHint: async () => {
    const {
      hintLoading,
      aiThinking,
      phase,
      isMultiplayer,
      mode,
      chess,
      playerColor,
      gameVersion,
      fen,
    } = get();
    if (
      hintLoading ||
      aiThinking ||
      phase !== 'playing' ||
      isMultiplayer ||
      mode === 'puzzle' ||
      chess.turn() !== playerColor ||
      chess.isGameOver()
    ) {
      return;
    }

    const PIECE_NAMES: Record<string, string> = {
      k: 'King', q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight', p: 'Pawn',
    };

    // In Opening Trainer mode, draw the exact book move without waking Stockfish.
    if (mode === 'opening') {
      const { activeOpeningId, openingStep } = get();
      const opening = OPENINGS.find(o => o.id === activeOpeningId);
      const step = opening?.steps[openingStep];
      if (!opening || !step || step.color !== playerColor) return;
      try {
        const tmp = new Chess(fen);
        const mv = tmp.move(step.san);
        if (mv) {
          const pieceName = PIECE_NAMES[mv.piece] ?? 'piece';
          set({
            hintArrow: { from: mv.from as Square, to: mv.to as Square },
            hintLoading: false,
            wizardMessage: `💡 Book Move: Move your ${pieceName} from ${mv.from.toUpperCase()} to ${mv.to.toUpperCase()} (${step.san})!`,
            wizardEmotion: 'happy',
          });
        }
      } catch {
        set({ hintLoading: false });
      }
      return;
    }

    set({ hintLoading: true, hintArrow: null });

    let uci = '';
    try {
      uci = await getHintMove(fen);
    } catch {
      if (get().gameVersion === gameVersion && get().fen === fen) {
        set({ hintLoading: false });
        get().setWizardMessage('🤔 Merlin squinted into the crystal ball, but no hint came through. Try picking a safe move!', 'warning');
      }
      return;
    }

    // Abort cleanly if the player moved or started a new game while waiting.
    if (get().gameVersion !== gameVersion || get().fen !== fen) {
      set({ hintLoading: false });
      return;
    }

    if (!uci || uci.length < 4) {
      set({ hintLoading: false });
      return;
    }

    const from = uci.slice(0, 2) as Square;
    const to = uci.slice(2, 4) as Square;
    const promo = uci.length >= 5 ? uci[4] : undefined;

    const CENTER = new Set(['d4', 'd5', 'e4', 'e5']);

    let message = `💡 Hint: Move ${from.toUpperCase()} → ${to.toUpperCase()}!`;
    try {
      const tmp = new Chess(fen);
      const mv = tmp.move({ from, to, promotion: promo });
      if (mv) {
        const pieceName = PIECE_NAMES[mv.piece] ?? 'piece';
        let reason = 'a strong, safe square!';
        if (tmp.isCheckmate()) {
          reason = 'that delivers CHECKMATE!';
        } else if (tmp.isCheck()) {
          reason = 'puts the enemy King in check!';
        } else if (mv.flags.includes('k') || mv.flags.includes('q')) {
          message = `💡 Castle! Move your King 2 squares from ${from.toUpperCase()} to ${to.toUpperCase()} (${mv.flags.includes('k') ? 'kingside O-O' : 'queenside O-O-O'}) — your Rook hops over to keep your King safe!`;
        } else {
          if (mv.captured) {
            const capName = PIECE_NAMES[mv.captured] ?? 'piece';
            reason = `captures the enemy ${capName}!`;
          } else if (CENTER.has(mv.to)) {
            reason = 'fights for the important center of the board!';
          } else if ((mv.piece === 'n' || mv.piece === 'b') && (mv.from[1] === '1' || mv.from[1] === '8')) {
            reason = 'brings another piece into the battle!';
          }
          message = `💡 Move your ${pieceName} from ${from.toUpperCase()} to ${to.toUpperCase()} — ${reason}`;
        }
      }
    } catch {
      /* fall back to basic hint message */
    }

    set({
      hintArrow: { from, to },
      hintLoading: false,
      wizardMessage: message,
      wizardEmotion: 'happy',
    });
  },

  castTimeSpell: () => {
    const { pendingTimeSpell, timeSpellsRemaining, chess, gameVersion } = get();
    if (!pendingTimeSpell || timeSpellsRemaining <= 0) return;

    // Immediately lock further interaction: close the modal, mark AI as "thinking" so
    // the player can't double-click and the board click handler ignores input,
    // and consume the spell charge up-front.
    set({
      pendingTimeSpell: null,
      aiThinking: true,
      timeSpellsRemaining: timeSpellsRemaining - 1,
    });

    // 1. Temporarily play the AI's threatening move so the player sees the consequence.
    const tempChess = new Chess(chess.fen());
    try {
      tempChess.move(pendingTimeSpell.opponentMove.san);
      set({
        chess: tempChess,
        fen: tempChess.fen(),
        wizardMessage: `🔮 Future Revealed: The opponent will play ${pendingTimeSpell.opponentMove.san.toUpperCase()}! Rewinding timeline…`,
        wizardEmotion: 'warning'
      });
    } catch {}

    // 2. Wait 2 seconds, then undo the player's blundered move and restore the board.
    setTimeout(() => {
      if (get().gameVersion !== gameVersion) return;
      const { history, moveHistory } = get();
      if (history.length > 1) {
        const restoredHistory = history.slice(0, -1);
        const restoredMoveHistory = moveHistory.slice(0, -1);
        const restoredFen = restoredHistory[restoredHistory.length - 1];
        const restoredChess = new Chess(restoredFen);
        const prevMove = restoredMoveHistory[restoredMoveHistory.length - 1] ?? null;

        set({
          chess: restoredChess,
          fen: restoredFen,
          history: restoredHistory,
          moveHistory: restoredMoveHistory,
          capturedPieces: deriveCapturedPieces(restoredMoveHistory),
          aiThinking: false,
          wizardMessage: `⌛ Timeline Restored! Merlin saved you. Choose a different move!`,
          wizardEmotion: 'happy',
          selectedSquare: null,
          validMoves: [],
          lastMove: prevMove ? { from: prevMove.from as Square, to: prevMove.to as Square } : null,
          lastMoveQuality: null,
          lastMoveMotif: null,
        });
      } else {
        set({ aiThinking: false });
      }
    }, 2000);
  },

  declineTimeSpell: () => {
    // The player is brave (or stubborn) — force the AI to actually play the move
    // Merlin warned about, otherwise Stockfish might pick a different reply and the
    // earlier warning would feel like a lie.
    const { pendingTimeSpell, chess, gameVersion } = get();
    if (!pendingTimeSpell) {
      set({ pendingTimeSpell: null });
      return;
    }

    set({ pendingTimeSpell: null, aiThinking: true });

    // Tiny delay so the modal animates out before the AI's "punishment" lands.
    setTimeout(() => {
      if (get().gameVersion !== gameVersion) return;
      const opp = pendingTimeSpell.opponentMove;
      try {
        // Reuse makeMove so badges, captured pieces, history, and game-over all wire up.
        const ok = get().makeMove(opp.from as Square, opp.to as Square, opp.promotion);
        if (!ok) {
          // Fallback: legality changed somehow — let Stockfish take over next tick.
          const fresh = new Chess(chess.fen());
          const legal = fresh.moves({ verbose: true }) as Move[];
          if (legal.length > 0) {
            const m = legal[0];
            get().makeMove(m.from as Square, m.to as Square);
          }
        }
      } catch {}
      set({ aiThinking: false });
    }, 350);
  },

  resetTimeSpells: () => {
    set({ timeSpellsRemaining: 3, pendingTimeSpell: null });
  },

  // ── Player Profile ───────────────────────────
  setProfile: ({ name, avatar }) => {
    const trimmed = name.trim().slice(0, 24) || 'Brave Squire';
    set((state) => {
      const profile: PlayerProfile = {
        name: trimmed,
        avatar: avatar || '🛡️',
        createdAt: state.playerProfile?.createdAt ?? Date.now(),
      };
      const newState = { ...state, playerProfile: profile };
      saveToLocalStorage(newState);
      return { playerProfile: profile };
    });
  },

  clearProfile: () => {
    set((state) => {
      const newState = { ...state, playerProfile: null };
      saveToLocalStorage(newState);
      return { playerProfile: null };
    });
  },

  // ── Saved Games ──────────────────────────────
  saveCurrentGame: (name) => {
    const state = get();
    const id = `g_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const finalName =
      (name && name.trim()) ||
      `${state.playerProfile?.name ?? 'Squire'} vs ${state.mode === 'vs-ai' ? state.difficulty : state.mode} — ${new Date().toLocaleString()}`;

    const pgn = state.chess.pgn();
    const fen = state.chess.fen();
    const result: SavedGame['result'] =
      state.phase === 'gameover'
        ? state.chess.isCheckmate()
          ? state.chess.turn() !== state.playerColor
            ? 'win'
            : 'loss'
          : 'draw'
        : 'in-progress';

    const entry: SavedGame = {
      id,
      name: finalName,
      pgn,
      fen,
      mode: state.mode,
      difficulty: state.difficulty,
      playerColor: state.playerColor,
      moveCount: state.moveHistory.length,
      savedAt: Date.now(),
      result,
    };

    set((s) => {
      // Keep only the most recent 50 saved games to avoid bloating localStorage
      const nextSavedGames = [entry, ...s.savedGames].slice(0, 50);
      const newState = { ...s, savedGames: nextSavedGames };
      saveToLocalStorage(newState);
      return { savedGames: nextSavedGames };
    });

    get().setWizardMessage(`💾 Game saved: "${finalName.slice(0, 40)}"`, 'happy');
    return id;
  },

  loadSavedGame: (id) => {
    const entry = get().savedGames.find((g) => g.id === id);
    if (!entry) return false;
    try {
      const chess = new Chess();
      // Prefer PGN replay so we keep full moveHistory; fall back to FEN-only.
      let usedPgn = false;
      if (entry.pgn && entry.pgn.trim()) {
        try {
          chess.loadPgn(entry.pgn);
          usedPgn = true;
        } catch {
          usedPgn = false;
        }
      }
      if (!usedPgn) {
        chess.load(entry.fen);
      }

      const moveHistory = chess.history({ verbose: true }) as Move[];
      // Replay from starting position to rebuild full FEN history for Takeback & CoachReplay.
      const reconstructedHistory: string[] = [];
      if (usedPgn) {
        const replayer = new Chess();
        reconstructedHistory.push(replayer.fen());
        for (const mv of moveHistory) {
          try {
            replayer.move(mv.san);
            reconstructedHistory.push(replayer.fen());
          } catch {
            break;
          }
        }
      } else {
        reconstructedHistory.push(chess.fen());
      }

      const normalizedMode: GameMode =
        entry.mode === 'puzzle' || entry.mode === 'endgame' || entry.mode === 'opening' || entry.mode === 'vs-friend'
          ? 'vs-ai'
          : entry.mode;

      set((state) => ({
        chess,
        fen: chess.fen(),
        history: reconstructedHistory,
        moveHistory,
        selectedSquare: null,
        validMoves: [],
        lastMove: moveHistory.length
          ? { from: moveHistory[moveHistory.length - 1].from as Square, to: moveHistory[moveHistory.length - 1].to as Square }
          : null,
        mode: normalizedMode,
        difficulty: entry.difficulty,
        playerColor: entry.playerColor,
        phase: chess.isGameOver() ? 'gameover' : 'playing',
        capturedPieces: deriveCapturedPieces(moveHistory),
        pendingPromotion: null,
        pendingTimeSpell: null,
        aiThinking: false,
        isMultiplayer: false,
        roomId: null,
        activePuzzleId: null,
        puzzleSolved: false,
        activeEndgameId: null,
        activeOpeningId: null,
        hintArrow: null,
        hintLoading: false,
        gameVersion: state.gameVersion + 1,
      }));

      get().setWizardMessage(`📂 Loaded: "${entry.name.slice(0, 40)}"`, 'excited');
      return true;
    } catch (e) {
      console.error('Failed to load saved game:', e);
      return false;
    }
  },

  deleteSavedGame: (id) => {
    set((state) => {
      const nextSavedGames = state.savedGames.filter((g) => g.id !== id);
      const newState = { ...state, savedGames: nextSavedGames };
      saveToLocalStorage(newState);
      return { savedGames: nextSavedGames };
    });
  },

  loadSavedData: () => {
    if (typeof window === 'undefined') return;
    try {
      const saved = localStorage.getItem('chess_kids_saved_data');
      if (saved) {
        const parsed = JSON.parse(saved);
        set((state) => {
          const updatedBadges = state.badges.map(b => {
            const savedB = parsed.badges?.find((x: Badge) => x.id === b.id);
            if (savedB) {
              return { ...b, earned: savedB.earned, earnedAt: savedB.earnedAt };
            }
            return b;
          });

          return {
            goldCoins: typeof parsed.goldCoins === 'number' ? parsed.goldCoins : state.goldCoins,
            unlockedThemes: parsed.unlockedThemes || state.unlockedThemes,
            currentTheme: parsed.currentTheme || state.currentTheme,
            unlockedSkins: parsed.unlockedSkins || state.unlockedSkins,
            currentSkin: parsed.currentSkin || state.currentSkin,
            unlockedAvatars: parsed.unlockedAvatars || state.unlockedAvatars,
            currentAvatar: parsed.currentAvatar || state.currentAvatar,
            puzzleProgress: parsed.puzzleProgress || state.puzzleProgress,
            badges: updatedBadges,
            dailyStreak: typeof parsed.dailyStreak === 'number' ? parsed.dailyStreak : state.dailyStreak,
            dailyBestStreak: typeof parsed.dailyBestStreak === 'number' ? parsed.dailyBestStreak : state.dailyBestStreak,
            lastDailyDate: parsed.lastDailyDate ?? state.lastDailyDate,
            aiRecord: parsed.aiRecord
              ? { ...state.aiRecord, ...parsed.aiRecord }
              : state.aiRecord,
            lifetimeAiStats: parsed.lifetimeAiStats
              ? { ...state.lifetimeAiStats, ...parsed.lifetimeAiStats }
              : (['squire', 'knight', 'bishop', 'king'] as Difficulty[]).reduce((acc, diff) => {
                  const arr: ('w' | 'l' | 'd')[] = parsed.aiRecord?.[diff] ?? [];
                  acc[diff] = {
                    w: arr.filter(r => r === 'w').length,
                    l: arr.filter(r => r === 'l').length,
                    d: arr.filter(r => r === 'd').length,
                  };
                  return acc;
                }, { ...state.lifetimeAiStats }),
            completedOpenings: parsed.completedOpenings || state.completedOpenings,
            playerProfile: parsed.playerProfile ?? state.playerProfile,
            savedGames: Array.isArray(parsed.savedGames) ? parsed.savedGames : state.savedGames,
          };
        });
      }
    } catch (e) {
      console.error('Failed to load saved data:', e);
    }
  }
}));
