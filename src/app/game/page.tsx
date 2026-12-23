'use client';

import React, { useEffect, useCallback, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../../lib/gameStore';
import { OPENINGS } from '../../lib/openings';
import { BOSSES } from '../../lib/bosses';
import { Move, Square } from 'chess.js';
import { getStockfishMove, terminateStockfish } from '../../lib/stockfish';
import { initSound, isMuted, setMuted, unlock } from '../../lib/sounds';
import { generateShareCard, downloadShareCard, copyShareCardToClipboard } from '../../lib/shareCard';
import ChessBoard from '../components/ChessBoard';
import WizardCoach from '../components/WizardCoach';
import GameControls from '../components/GameControls';
import CapturedPieces from '../components/CapturedPieces';
import PuzzleControls from '../components/PuzzleControls';
import styles from './page.module.css';

// Code-split secondary tabs and modals so initial `/game` load stays lean.
const AcademyHub = dynamic(() => import('../components/AcademyHub'), { ssr: false });
const ArmouryShop = dynamic(() => import('../components/ArmouryShop'), { ssr: false });
const HallOfFame = dynamic(() => import('../components/HallOfFame'), { ssr: false });
const ModalLoadingPlaceholder = () => (
  <div
    style={{
      minHeight: '220px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'rgba(226, 213, 248, 0.72)',
      fontFamily: "var(--font-display, 'Cinzel', serif)",
      fontSize: '0.9rem',
    }}
  >
    🔮 Summoning…
  </div>
);

const SavedGamesPanel = dynamic(() => import('../components/SavedGamesPanel'), {
  ssr: false,
  loading: ModalLoadingPlaceholder,
});
const MultiplayerMenu = dynamic(() => import('../components/MultiplayerMenu'), {
  ssr: false,
  loading: ModalLoadingPlaceholder,
});
const CoachReplay = dynamic(() => import('../components/CoachReplay'), { ssr: false });
const PiecePromotion = dynamic(() => import('../components/PiecePromotion'), { ssr: false });
const TimeSpellModal = dynamic(() => import('../components/TimeSpellModal'), { ssr: false });

export default function GamePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'arena' | 'academy' | 'armoury' | 'halloffame'>('arena');
  const [soundOn, setSoundOn] = useState(true);
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const [replayOpen, setReplayOpen] = useState(false);
  const [multiplayerOpen, setMultiplayerOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);

  const {
    chess, fen, phase, mode, playerColor,
    aiThinking, difficulty,
    isMultiplayer, roomId,
    setAiThinking, newGame,
    setWizardMessage,
    moveHistory,
    loadSavedData,
    pendingTimeSpell,
    activeEndgameId,
    exitEndgameMode,
    activeOpeningId,
    openingStep,
    exitOpeningMode,
    suggestedDifficulty,
    acceptSuggestedDifficulty,
    dismissSuggestion,
    recentBadgeToast,
    clearRecentBadgeToast,
    showCastlingHint,
  } = useGameStore(
    useShallow((s) => ({
      chess: s.chess,
      fen: s.fen,
      phase: s.phase,
      mode: s.mode,
      playerColor: s.playerColor,
      aiThinking: s.aiThinking,
      difficulty: s.difficulty,
      isMultiplayer: s.isMultiplayer,
      roomId: s.roomId,
      setAiThinking: s.setAiThinking,
      newGame: s.newGame,
      setWizardMessage: s.setWizardMessage,
      moveHistory: s.moveHistory,
      loadSavedData: s.loadSavedData,
      pendingTimeSpell: s.pendingTimeSpell,
      activeEndgameId: s.activeEndgameId,
      exitEndgameMode: s.exitEndgameMode,
      activeOpeningId: s.activeOpeningId,
      openingStep: s.openingStep,
      exitOpeningMode: s.exitOpeningMode,
      suggestedDifficulty: s.suggestedDifficulty,
      acceptSuggestedDifficulty: s.acceptSuggestedDifficulty,
      dismissSuggestion: s.dismissSuggestion,
      recentBadgeToast: s.recentBadgeToast,
      clearRecentBadgeToast: s.clearRecentBadgeToast,
      showCastlingHint: s.showCastlingHint,
    }))
  );

  // Auto-dismiss badge unlock toast after 4.5s
  useEffect(() => {
    if (!recentBadgeToast) return;
    const t = setTimeout(clearRecentBadgeToast, 4500);
    return () => clearTimeout(t);
  }, [recentBadgeToast, clearRecentBadgeToast]);

  // ── Init sound system on first user interaction ──
  useEffect(() => {
    initSound();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSoundOn(!isMuted());
    const handler = () => { unlock(); };
    window.addEventListener('pointerdown', handler, { once: true });
    return () => window.removeEventListener('pointerdown', handler);
  }, []);

  // ── Tear down any multiplayer subscription on unmount ──
  useEffect(() => {
    return () => {
      const s = useGameStore.getState();
      if (s.isMultiplayer) s.leaveMultiplayerRoom();
    };
  }, []);

  const handleToggleSound = useCallback(() => {
    const next = !soundOn;
    setSoundOn(next);
    setMuted(!next);
    unlock();
  }, [soundOn]);

  const handleShareVictory = useCallback(async () => {
    const result: 'win' | 'loss' | 'draw' =
      chess.isCheckmate()
        ? (chess.turn() !== playerColor ? 'win' : 'loss')
        : 'draw';
    const dataUrl = generateShareCard({
      chess,
      moves: moveHistory.length,
      difficulty,
      result,
      playerColor,
    });
    if (!dataUrl) return;
    const copied = await copyShareCardToClipboard(dataUrl);
    downloadShareCard(dataUrl);
    setShareNotice(copied ? 'Saved + copied to clipboard! 📋✨' : 'Saved to downloads! 💾');
    setTimeout(() => setShareNotice(null), 2800);
  }, [chess, moveHistory.length, difficulty, playerColor]);

  // ── Load saved progress & cosmetics on client mount ──
  useEffect(() => {
    loadSavedData();
  }, [loadSavedData]);

  // ── Terminate lazy Stockfish worker on unmount ──
  useEffect(() => {
    return () => terminateStockfish();
  }, []);

  // ── Ensure we're in playing state ─────────
  useEffect(() => {
    if (phase === 'home') {
      newGame();
    }
  }, [phase, newGame]);

  // ── AI move trigger ────────────────────────
  const triggerAiMove = useCallback(async () => {
    if (!chess || chess.isGameOver()) return;
    if (chess.turn() === playerColor) return;

    const startVersion = useGameStore.getState().gameVersion;
    setAiThinking(true);

    try {
      const move = await getStockfishMove(chess.fen(), difficulty);
      const latest = useGameStore.getState();
      if (latest.gameVersion !== startVersion || latest.phase !== 'playing') {
        return;
      }
      const from = move.slice(0, 2);
      const to = move.slice(2, 4);
      const promo = move.length === 5 ? move[4] : undefined;
      latest.makeMove(from as Square, to as Square, promo);
    } catch {
      if (useGameStore.getState().gameVersion === startVersion) {
        setWizardMessage('The Wizard had trouble thinking. It\'s your turn!', 'warning');
      }
    } finally {
      if (useGameStore.getState().gameVersion === startVersion) {
        setAiThinking(false);
      }
    }
  }, [chess, playerColor, difficulty, setAiThinking, setWizardMessage]);

  useEffect(() => {
    if (phase !== 'playing') return;
    if (mode !== 'vs-ai' && mode !== 'endgame') return;
    if (pendingTimeSpell) return;
    if (chess.turn() !== playerColor && !aiThinking) {
      const timer = setTimeout(triggerAiMove, 400);
      return () => clearTimeout(timer);
    }
  }, [fen, phase, mode, chess, playerColor, aiThinking, triggerAiMove, pendingTimeSpell]);

  const canCastleNow = useMemo(() => {
    if (phase !== 'playing' || aiThinking) return false;
    if (mode !== 'vs-ai' && mode !== 'vs-friend') return false;
    if (chess.turn() !== playerColor || chess.isGameOver()) return false;
    const moves = chess.moves({ verbose: true }) as Move[];
    return moves.some((m) => m.flags.includes('k') || m.flags.includes('q'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen, mode, phase, playerColor, aiThinking, chess]);

  const isGameOver = phase === 'gameover';

  return (
    <div className={styles.page}>
      {/* Header */}
      <header className={styles.header}>
        <button
          className={`btn btn-ghost ${styles.backBtn}`}
          onClick={() => router.push('/')}
          id="btn-back-home"
        >
          ← Home
        </button>

        <div className={styles.headerTitle}>
          <span className={styles.headerCrown}>♟</span>
          <h1 className={styles.headerText}>Chess Kingdom</h1>
          <span className={styles.headerCrown}>♟</span>
        </div>

        <div className={styles.headerRight}>
          <button
            id="btn-open-multiplayer"
            type="button"
            className={`${styles.utilBtn} ${isMultiplayer ? styles.utilBtnActive : ''}`}
            onClick={() => setMultiplayerOpen(true)}
            title="Play with a Friend online"
            aria-label="Play with a Friend"
          >
            <span>🌐</span>
            <span className={styles.utilLabel}>
              {isMultiplayer && roomId ? `Room ${roomId}` : 'Play a Friend'}
            </span>
          </button>
          <button
            id="btn-open-saved"
            type="button"
            className={styles.iconBtn}
            onClick={() => setSavedOpen(true)}
            title="Saved Games"
            aria-label="Saved Games"
          >
            💾
          </button>
          <button
            id="btn-sound-toggle"
            type="button"
            className={styles.iconBtn}
            onClick={handleToggleSound}
            aria-pressed={soundOn}
            title={soundOn ? 'Mute sounds' : 'Enable sounds'}
            aria-label={soundOn ? 'Mute sounds' : 'Enable sounds'}
          >
            {soundOn ? '🔊' : '🔇'}
          </button>
        </div>
      </header>

      {/* Clean 4-Tab Navbar */}
      <nav className={styles.tabNavbar} aria-label="Main game navigation">
        <button
          id="tab-arena"
          className={activeTab === 'arena' ? styles.tabNavActive : styles.tabNavBtn}
          onClick={() => setActiveTab('arena')}
        >
          <span className={styles.tabIcon}>⚔️</span>
          <span className={styles.tabLabel}>Play</span>
        </button>
        <button
          id="tab-academy"
          className={activeTab === 'academy' ? styles.tabNavActive : styles.tabNavBtn}
          onClick={() => setActiveTab('academy')}
        >
          <span className={styles.tabIcon}>🗺️</span>
          <span className={styles.tabLabel}>Academy</span>
        </button>
        <button
          id="tab-shop"
          className={activeTab === 'armoury' ? styles.tabNavActive : styles.tabNavBtn}
          onClick={() => setActiveTab('armoury')}
        >
          <span className={styles.tabIcon}>🪙</span>
          <span className={styles.tabLabel}>Shop</span>
        </button>
        <button
          id="tab-trophy"
          className={activeTab === 'halloffame' ? styles.tabNavActive : styles.tabNavBtn}
          onClick={() => setActiveTab('halloffame')}
        >
          <span className={styles.tabIcon}>🏆</span>
          <span className={styles.tabLabel}>
            <span className={styles.tabLabelFull}>Trophy Room</span>
            <span className={styles.tabLabelShort}>Trophies</span>
          </span>
        </button>
      </nav>

      {/* Main layout */}
      <main className={styles.main}>
        {activeTab === 'academy' && (
          <AcademyHub onEnterArena={() => setActiveTab('arena')} />
        )}
        {activeTab === 'armoury' && <ArmouryShop />}
        {activeTab === 'halloffame' && <HallOfFame />}

        {activeTab === 'arena' && (
          <>
            {/* Left panel — Merlin Coach + Captures */}
            <aside className={styles.leftPanel}>
              <WizardCoach />
              <CapturedPieces />
            </aside>

            {/* Center — Board + compact status strip */}
            <div className={styles.boardArea}>
              {mode === 'puzzle' && (
                <div className={styles.puzzleIndicator}>
                  🎯 Active Quest: Solve the Puzzle to Win!
                </div>
              )}
              {mode === 'endgame' && activeEndgameId && (
                <div className={styles.endgameIndicator}>
                  🛡️ Checkmate Drill — Force checkmate to complete!
                  <button
                    type="button"
                    className={styles.exitDrillBtn}
                    onClick={() => { exitEndgameMode(); setActiveTab('academy'); }}
                  >
                    Exit Drill
                  </button>
                </div>
              )}
              {mode === 'opening' && activeOpeningId && (() => {
                const opening = OPENINGS.find(o => o.id === activeOpeningId);
                const totalSteps = opening?.steps.length ?? 0;
                const isDone = totalSteps > 0 && openingStep >= totalSteps;
                return (
                  <div className={styles.openingIndicator}>
                    {isDone
                      ? `📚 ${opening?.name ?? 'Opening'} Complete! 🎉`
                      : `📚 ${opening?.name ?? 'Opening'} (${opening?.side === 'b' ? 'Black' : 'White'}) — Step ${openingStep + 1}${totalSteps ? `/${totalSteps}` : ''}`}
                    <button
                      type="button"
                      className={styles.exitDrillBtn}
                      onClick={() => { exitOpeningMode(); setActiveTab('academy'); }}
                    >
                      Exit Lesson
                    </button>
                  </div>
                );
              })()}

              <ChessBoard />

              {/* Compact status bar right below the board */}
              <div className={styles.statusStrip}>
                <span className={styles.statusChip}>
                  <span className={styles.turnDot} data-turn={chess.turn()} />
                  {chess.turn() === 'w' ? '♔ White' : '♚ Black'}&apos;s turn
                </span>
                <span className={styles.statusDivider}>·</span>
                <span className={styles.statusMoves}>Moves: <strong>{moveHistory.length}</strong></span>
                {canCastleNow && (
                  <>
                    <span className={styles.statusDivider}>·</span>
                    <button
                      id="btn-castling-hint"
                      type="button"
                      className={styles.castleHintChip}
                      onClick={showCastlingHint}
                      title="Show how to castle your King"
                    >
                      🏰 Castle Ready
                    </button>
                  </>
                )}
                {isMultiplayer && roomId && (
                  <>
                    <span className={styles.statusDivider}>·</span>
                    <button
                      type="button"
                      className={styles.roomChip}
                      onClick={() => setMultiplayerOpen(true)}
                    >
                      🌐 {roomId}
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Right panel — Clean above-the-fold controls */}
            <aside className={styles.rightPanel}>
              {mode === 'puzzle' ? (
                <PuzzleControls onBackToMap={() => setActiveTab('academy')} />
              ) : (
                <GameControls />
              )}
            </aside>
          </>
        )}
      </main>

      {/* Badge Unlocked Celebration Toast */}
      {recentBadgeToast && (
        <button
          type="button"
          className={styles.badgeToast}
          onClick={clearRecentBadgeToast}
          aria-live="polite"
        >
          <span className={styles.badgeToastIcon}>{recentBadgeToast.icon}</span>
          <span className={styles.badgeToastText}>
            <span className={styles.badgeToastEyebrow}>Badge Unlocked!</span>
            <span className={styles.badgeToastName}>{recentBadgeToast.name}</span>
          </span>
        </button>
      )}

      {/* Play with a Friend (Multiplayer) Modal */}
      {multiplayerOpen && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label="Play with a Friend"
          onClick={() => setMultiplayerOpen(false)}
        >
          <div className={styles.modalPanel} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={styles.modalClose}
              onClick={() => setMultiplayerOpen(false)}
              aria-label="Close multiplayer dialog"
            >
              ✕
            </button>
            <MultiplayerMenu />
          </div>
        </div>
      )}

      {/* Saved Games Modal */}
      {savedOpen && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label="Saved Games"
          onClick={() => setSavedOpen(false)}
        >
          <div className={`${styles.modalPanel} ${styles.modalPanelWide}`} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={styles.modalClose}
              onClick={() => setSavedOpen(false)}
              aria-label="Close saved games dialog"
            >
              ✕
            </button>
            <SavedGamesPanel
              onResume={() => {
                setSavedOpen(false);
                setActiveTab('arena');
              }}
            />
          </div>
        </div>
      )}

      {/* Pawn promotion modal */}
      <PiecePromotion />

      {/* Time Spell warn modal */}
      <TimeSpellModal />

      {/* Game Over overlay */}
      {isGameOver && (
        <div className={styles.gameOverlay}>
          <div className={styles.gameOverModal}>
            <div className={styles.gameOverEmoji}>
              {chess.isCheckmate()
                ? (chess.turn() !== playerColor ? '🏆' : '😔')
                : '🤝'}
            </div>
            <h2 className={styles.gameOverTitle}>
              {chess.isCheckmate()
                ? (chess.turn() !== playerColor ? 'You Win!' : 'You Lose!')
                : chess.isDraw() ? 'It\'s a Draw!' : 'Game Over'}
            </h2>
            <p className={styles.gameOverSub}>
              {chess.isCheckmate()
                ? (chess.turn() !== playerColor
                    ? 'Amazing! The kingdom is yours! 🎉'
                    : 'The Wizard wins this time. Keep practicing!')
                : 'A hard-fought battle. Well played!'}
            </p>

            {/* ── Adaptive Difficulty suggestion ─────────────── */}
            {suggestedDifficulty && mode === 'vs-ai' && (() => {
              const order = ['squire', 'knight', 'bishop', 'king'] as const;
              const isStepUp = order.indexOf(suggestedDifficulty) > order.indexOf(difficulty);
              const curBoss = BOSSES[difficulty];
              const nextBoss = BOSSES[suggestedDifficulty];
              return (
                <div className={styles.suggestion} data-direction={isStepUp ? 'up' : 'down'}>
                  <div className={styles.suggestionHead}>
                    {isStepUp ? '⭐ Merlin senses your growing power!' : '🛡️ Merlin offers a kind word…'}
                  </div>
                  <p className={styles.suggestionText}>
                    {isStepUp
                      ? `You've defeated ${curBoss.name} 3 times in a row! Ready to challenge ${nextBoss.emoji} ${nextBoss.name}?`
                      : `${curBoss.name} is tough today. Practice against ${nextBoss.emoji} ${nextBoss.name} — you'll be back stronger!`}
                  </p>
                  <div className={styles.suggestionBtns}>
                    <button
                      id="btn-accept-suggestion"
                      type="button"
                      className={`btn btn-gold ${styles.suggestionAccept}`}
                      onClick={acceptSuggestedDifficulty}
                    >
                      {isStepUp ? `⚔️ Face ${nextBoss.name}` : `🛡️ Play ${nextBoss.name}`}
                    </button>
                    <button
                      type="button"
                      className={`btn btn-ghost ${styles.suggestionDismiss}`}
                      onClick={dismissSuggestion}
                    >
                      No thanks
                    </button>
                  </div>
                </div>
              );
            })()}
            <div className={styles.gameOverBtns}>
              {chess.isCheckmate() && chess.turn() !== playerColor && (
                <button
                  id="btn-share-victory"
                  className="btn btn-primary"
                  onClick={handleShareVictory}
                >
                  📸 Share Victory
                </button>
              )}
              {moveHistory.length > 0 && (
                <button
                  id="btn-review-game"
                  className="btn btn-primary"
                  onClick={() => setReplayOpen(true)}
                >
                  📜 Review Game
                </button>
              )}
              <button
                id="btn-play-again"
                className="btn btn-gold"
                onClick={newGame}
              >
                ⚔️ Play Again
              </button>
              <button
                id="btn-go-home"
                className="btn btn-ghost"
                onClick={() => { router.push('/'); }}
              >
                🏰 Home
              </button>
            </div>
            {shareNotice && (
              <div className={styles.shareNotice}>{shareNotice}</div>
            )}
          </div>
        </div>
      )}

      {/* Coach Replay modal */}
      <CoachReplay open={replayOpen} onClose={() => setReplayOpen(false)} />
    </div>
  );
}
