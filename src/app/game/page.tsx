'use client';

import React, { useEffect, useCallback, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../../lib/gameStore';
import { OPENINGS } from '../../lib/openings';
import { Square } from 'chess.js';
import { getStockfishMove, terminateStockfish } from '../../lib/stockfish';
import { initSound, isMuted, setMuted, unlock } from '../../lib/sounds';
import { generateShareCard, downloadShareCard, copyShareCardToClipboard } from '../../lib/shareCard';
import ChessBoard from '../components/ChessBoard';
import WizardCoach from '../components/WizardCoach';
import GameControls from '../components/GameControls';
import BadgesPanel from '../components/BadgesPanel';
import CapturedPieces from '../components/CapturedPieces';
import PuzzleControls from '../components/PuzzleControls';
import styles from './page.module.css';

// Code-split secondary tabs and modals so initial `/game` load stays lean.
const QuestMap = dynamic(() => import('../components/QuestMap'), { ssr: false });
const EndgameTrainer = dynamic(() => import('../components/EndgameTrainer'), { ssr: false });
const OpeningTrainer = dynamic(() => import('../components/OpeningTrainer'), { ssr: false });
const ArmouryShop = dynamic(() => import('../components/ArmouryShop'), { ssr: false });
const HallOfFame = dynamic(() => import('../components/HallOfFame'), { ssr: false });
const SavedGamesPanel = dynamic(() => import('../components/SavedGamesPanel'), { ssr: false });
const CoachReplay = dynamic(() => import('../components/CoachReplay'), { ssr: false });
const PiecePromotion = dynamic(() => import('../components/PiecePromotion'), { ssr: false });
const TimeSpellModal = dynamic(() => import('../components/TimeSpellModal'), { ssr: false });

export default function GamePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'arena' | 'quests' | 'endgame' | 'openings' | 'armoury' | 'halloffame' | 'saved'>('arena');
  const [soundOn, setSoundOn] = useState(true);
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const [replayOpen, setReplayOpen] = useState(false);

  const {
    chess, fen, phase, mode, playerColor,
    aiThinking, difficulty,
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
  } = useGameStore(
    useShallow((s) => ({
      chess: s.chess,
      fen: s.fen,
      phase: s.phase,
      mode: s.mode,
      playerColor: s.playerColor,
      aiThinking: s.aiThinking,
      difficulty: s.difficulty,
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
    }))
  );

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
  // Prevents the Firebase RTDB listener (and the Chess instance bound to
  // the previous room) from outliving navigation away from /game.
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
    if (chess.turn() === playerColor) return; // it's the player's turn

    const startVersion = useGameStore.getState().gameVersion;
    setAiThinking(true);

    try {
      const move = await getStockfishMove(chess.fen(), difficulty);
      const latest = useGameStore.getState();
      if (latest.gameVersion !== startVersion || latest.phase !== 'playing') {
        return; // game was reset or switched while Stockfish was thinking
      }
      // Parse 'e2e4' or 'e7e8q' format
      const from = move.slice(0, 2);
      const to   = move.slice(2, 4);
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

  // Watch for turn changes to trigger AI (vs-ai and endgame drills both use AI).
  // Opening mode plays scripted book moves directly inside `makeMove` so no AI here.
  useEffect(() => {
    if (phase !== 'playing') return;
    if (mode !== 'vs-ai' && mode !== 'endgame') return;
    if (pendingTimeSpell) return; // Pause AI when Time Spell warning is active
    if (chess.turn() !== playerColor && !aiThinking) {
      // Small delay for natural feel
      const timer = setTimeout(triggerAiMove, 400);
      return () => clearTimeout(timer);
    }
  }, [fen, phase, mode, chess, playerColor, aiThinking, triggerAiMove, pendingTimeSpell]);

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
          <h1 className={styles.headerText}>Chess for Kids</h1>
          <span className={styles.headerCrown}>♟</span>
        </div>
        <div className={styles.headerRight}>
          <Link
            href="/tutorial"
            className={`btn btn-ghost ${styles.backBtn} ${styles.tutorialLink}`}
            id="btn-header-tutorial"
            title="Tutorial"
            aria-label="Tutorial"
          >
            <span>🎓</span>
            <span className={styles.tutorialLabel}>Tutorial</span>
          </Link>
          <button
            id="btn-sound-toggle"
            type="button"
            className={styles.soundBtn}
            onClick={handleToggleSound}
            aria-pressed={soundOn}
            title={soundOn ? 'Mute sounds' : 'Enable sounds'}
          >
            {soundOn ? '🔊' : '🔇'}
          </button>
          <div className={styles.moveCount}>
            <span className={styles.moveLabel}>Moves</span>
            <span className={styles.moveNum}>{moveHistory.length}</span>
          </div>
        </div>
      </header>

      {/* Tab Navbar */}
      <nav className={styles.tabNavbar}>
        <button
          className={activeTab === 'arena' ? styles.tabNavActive : styles.tabNavBtn}
          onClick={() => setActiveTab('arena')}
        >
          ⚔️ Battle Arena
        </button>
        <button
          className={activeTab === 'quests' ? styles.tabNavActive : styles.tabNavBtn}
          onClick={() => setActiveTab('quests')}
        >
          🗺️ Quest Map
        </button>
        <button
          className={activeTab === 'endgame' ? styles.tabNavActive : styles.tabNavBtn}
          onClick={() => setActiveTab('endgame')}
        >
          🛡️ Endgame Trainer
        </button>
        <button
          className={activeTab === 'openings' ? styles.tabNavActive : styles.tabNavBtn}
          onClick={() => setActiveTab('openings')}
        >
          📚 Openings
        </button>
        <button
          className={activeTab === 'armoury' ? styles.tabNavActive : styles.tabNavBtn}
          onClick={() => setActiveTab('armoury')}
        >
          🪙 The Armoury
        </button>
        <button
          className={activeTab === 'halloffame' ? styles.tabNavActive : styles.tabNavBtn}
          onClick={() => setActiveTab('halloffame')}
        >
          🏆 Hall of Fame
        </button>
        <button
          className={activeTab === 'saved' ? styles.tabNavActive : styles.tabNavBtn}
          onClick={() => setActiveTab('saved')}
        >
          💾 Saved Games
        </button>
      </nav>

      {/* Main layout */}
      <main className={styles.main}>
        {activeTab === 'quests' && (
          <QuestMap onAttemptQuest={() => setActiveTab('arena')} />
        )}
        {activeTab === 'endgame' && (
          <EndgameTrainer onEnterDrill={() => setActiveTab('arena')} />
        )}
        {activeTab === 'openings' && (
          <OpeningTrainer onEnterOpening={() => setActiveTab('arena')} />
        )}
        {activeTab === 'armoury' && (
          <ArmouryShop />
        )}
        {activeTab === 'halloffame' && (
          <HallOfFame />
        )}
        {activeTab === 'saved' && (
          <SavedGamesPanel onResume={() => setActiveTab('arena')} />
        )}
        {activeTab === 'arena' && (
          <>
            {/* Left panel */}
            <aside className={styles.leftPanel}>
              <WizardCoach />
              <CapturedPieces />
              <BadgesPanel />
            </aside>

            {/* Board area */}
            <div className={styles.boardArea}>
              {mode === 'puzzle' && (
                <div className={styles.puzzleIndicator}>
                  🎯 Active Quest: Solve the Puzzle to Win!
                </div>
              )}
              {mode === 'endgame' && activeEndgameId && (
                <div className={styles.endgameIndicator}>
                  🛡️ Endgame Drill — Force checkmate to complete!
                  <button
                    type="button"
                    className={styles.exitDrillBtn}
                    onClick={() => { exitEndgameMode(); setActiveTab('endgame'); }}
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
                      : `📚 Opening Lesson — Step ${openingStep + 1}${totalSteps ? `/${totalSteps}` : ''}: Play the suggested move!`}
                    <button
                      type="button"
                      className={styles.exitDrillBtn}
                      onClick={() => { exitOpeningMode(); setActiveTab('openings'); }}
                    >
                      Exit Lesson
                    </button>
                  </div>
                );
              })()}
              <ChessBoard />
            </div>

            {/* Right panel */}
            <aside className={styles.rightPanel}>
              {mode === 'puzzle' ? (
                <PuzzleControls onBackToMap={() => setActiveTab('quests')} />
              ) : (
                <GameControls />
              )}
            </aside>
          </>
        )}
      </main>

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
              const labels = {
                squire: 'Squire', knight: 'Knight', bishop: 'Bishop', king: 'King',
              };
              return (
                <div className={styles.suggestion} data-direction={isStepUp ? 'up' : 'down'}>
                  <div className={styles.suggestionHead}>
                    {isStepUp ? '⭐ Merlin senses your growing power!' : '🛡️ Merlin offers a kind word…'}
                  </div>
                  <p className={styles.suggestionText}>
                    {isStepUp
                      ? `You've crushed the ${labels[difficulty]} 3 times in a row. Ready to face the ${labels[suggestedDifficulty]}?`
                      : `The ${labels[difficulty]} is tough today. Practice at ${labels[suggestedDifficulty]} level — you'll be back stronger!`}
                  </p>
                  <div className={styles.suggestionBtns}>
                    <button
                      id="btn-accept-suggestion"
                      type="button"
                      className={`btn btn-gold ${styles.suggestionAccept}`}
                      onClick={acceptSuggestedDifficulty}
                    >
                      {isStepUp ? `⚔️ Face the ${labels[suggestedDifficulty]}` : `🛡️ Try ${labels[suggestedDifficulty]}`}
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

      {/* Coach Replay modal — accessible whenever moves have been played */}
      <CoachReplay open={replayOpen} onClose={() => setReplayOpen(false)} />
    </div>
  );
}
