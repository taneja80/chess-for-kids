'use client';

import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../../lib/gameStore';
import { Difficulty } from '../../lib/stockfish';
import styles from './GameControls.module.css';

const DIFFICULTIES: { id: Difficulty; label: string; icon: string; description: string }[] = [
  { id: 'squire',  label: 'Squire',  icon: '🗡️', description: 'Easy — friendly starter moves' },
  { id: 'knight',  label: 'Knight',  icon: '🦄', description: 'Medium — thinks 2 moves ahead' },
  { id: 'bishop',  label: 'Bishop',  icon: '⛪', description: 'Hard — sharp tactical play' },
  { id: 'king',    label: 'King',    icon: '👑', description: 'Expert — fierce final boss' },
];

export default function GameControls() {
  const {
    difficulty, setDifficulty,
    playerColor, setPlayerColor,
    moveHistory, takeback,
    newGame, aiThinking, phase,
    goldCoins, isMultiplayer,
    showHeatmap, toggleHeatmap,
    showShields, toggleShields,
    showDangerAlerts, toggleDangerAlerts,
    timeSpellsRemaining, mode,
  } = useGameStore(
    useShallow((s) => ({
      difficulty: s.difficulty,
      setDifficulty: s.setDifficulty,
      playerColor: s.playerColor,
      setPlayerColor: s.setPlayerColor,
      moveHistory: s.moveHistory,
      takeback: s.takeback,
      newGame: s.newGame,
      aiThinking: s.aiThinking,
      phase: s.phase,
      goldCoins: s.goldCoins,
      isMultiplayer: s.isMultiplayer,
      showHeatmap: s.showHeatmap,
      toggleHeatmap: s.toggleHeatmap,
      showShields: s.showShields,
      toggleShields: s.toggleShields,
      showDangerAlerts: s.showDangerAlerts,
      toggleDangerAlerts: s.toggleDangerAlerts,
      timeSpellsRemaining: s.timeSpellsRemaining,
      mode: s.mode,
    }))
  );

  const handleSelectColor = (c: 'w' | 'b') => {
    if (playerColor === c) return;
    setPlayerColor(c);
    if (moveHistory.length > 0) {
      newGame();
    }
  };

  const canTakeback =
    moveHistory.length >= 2 &&
    !aiThinking &&
    phase === 'playing' &&
    !isMultiplayer &&
    mode !== 'opening' &&
    mode !== 'puzzle';
  const showColorPicker =
    !isMultiplayer && mode !== 'puzzle' && mode !== 'endgame' && mode !== 'opening';

  return (
    <div className={styles.controls}>
      {/* Gold coins display */}
      <div className={styles.coinsDisplay}>
        <span className={styles.coinIcon}>🪙</span>
        <span className={styles.coinCount}>{goldCoins}</span>
        <span className={styles.coinLabel}>Gold Coins</span>
      </div>

      {/* Difficulty selector (hidden in multiplayer) */}
      {!isMultiplayer && (
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>⚔️ Opponent</h3>
          <div className={styles.difficultyGrid}>
            {DIFFICULTIES.map(d => (
              <button
                key={d.id}
                id={`difficulty-${d.id}`}
                className={[
                  styles.diffBtn,
                  difficulty === d.id ? styles.diffBtnActive : '',
                ].join(' ')}
                onClick={() => setDifficulty(d.id)}
                title={d.description}
                aria-pressed={difficulty === d.id}
              >
                <span className={styles.diffIcon}>{d.icon}</span>
                <span className={styles.diffLabel}>{d.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Color picker (hidden in multiplayer and fixed-color training modes) */}
      {showColorPicker && (
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>🎨 Play As</h3>
          <div className={styles.colorPicker}>
            <button
              id="play-as-white"
              className={[styles.colorBtn, playerColor === 'w' ? styles.colorBtnActive : ''].join(' ')}
              onClick={() => handleSelectColor('w')}
              aria-pressed={playerColor === 'w'}
            >
              ♔ White
            </button>
            <button
              id="play-as-black"
              className={[styles.colorBtn, playerColor === 'b' ? styles.colorBtnActive : ''].join(' ')}
              onClick={() => handleSelectColor('b')}
              aria-pressed={playerColor === 'b'}
            >
              ♚ Black
            </button>
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>🏰 Actions</h3>
        <div className={styles.actionBtns}>
          <button
            id="btn-new-game"
            className={`btn btn-gold ${styles.actionBtn}`}
            onClick={newGame}
            title="Start a new game"
          >
            ⚔️ New Game
          </button>
          <button
            id="btn-takeback"
            className={`btn btn-ghost ${styles.actionBtn}`}
            onClick={takeback}
            disabled={!canTakeback}
            title="Take back your last move"
          >
            ↩️ Undo
          </button>
        </div>
      </div>

      {/* Merlin's Vision toggles + 1-line legend */}
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>🔮 Merlin&apos;s Vision</h3>
        <div className={styles.visionRow}>
          <button
            id="btn-toggle-danger"
            type="button"
            className={[styles.visionBtn, showDangerAlerts ? styles.visionDangerActive : ''].join(' ')}
            onClick={toggleDangerAlerts}
            title="Show red crosshair on hanging (undefended & attacked) pieces"
            aria-pressed={showDangerAlerts}
          >
            🎯 Danger
          </button>
          <button
            id="btn-toggle-heatmap"
            type="button"
            className={[styles.visionBtn, showHeatmap ? styles.magicBtnActive : ''].join(' ')}
            onClick={toggleHeatmap}
            title="Shade squares green/red/yellow by board control"
            aria-pressed={showHeatmap}
          >
            🗺️ Map
          </button>
          <button
            id="btn-toggle-shields"
            type="button"
            className={[styles.visionBtn, showShields ? styles.visionShieldActive : ''].join(' ')}
            onClick={toggleShields}
            title="Show gold rings around defended friendly pieces"
            aria-pressed={showShields}
          >
            🛡️ Shields
          </button>
        </div>
        <p className={styles.visionLegend}>
          🎯 Hanging · 🛡️ Protected · 🟢/🔴 Control
        </p>
      </div>

      {/* Time Spells remaining indicator */}
      {mode === 'vs-ai' && (
        <div className={styles.spellStatus} title="Time Spells warn you of blunders and let you rewind time!">
          <div className={styles.spellHeader}>
            <span className={styles.spellLabel}>⏳ Time Spells</span>
            <span className={styles.spellCount}>{timeSpellsRemaining}/3</span>
          </div>
          <div className={styles.crystalContainer}>
            {[1, 2, 3].map((slot) => {
              const isActive = slot <= timeSpellsRemaining;
              return (
                <span
                  key={slot}
                  className={[
                    styles.crystal,
                    isActive ? styles.crystalActive : styles.crystalSpent,
                  ].join(' ')}
                >
                  {isActive ? '⚡' : '⚫'}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
