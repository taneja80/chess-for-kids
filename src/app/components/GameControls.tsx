'use client';

import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../../lib/gameStore';
import { BOSS_LIST, BOSSES } from '../../lib/bosses';
import styles from './GameControls.module.css';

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
    showCoords, toggleCoords,
    timeSpellsRemaining, mode,
    badges,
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
      showCoords: s.showCoords,
      toggleCoords: s.toggleCoords,
      timeSpellsRemaining: s.timeSpellsRemaining,
      mode: s.mode,
      badges: s.badges,
    }))
  );

  const earnedBadgeIds = new Set(badges.filter(b => b.earned).map(b => b.id));
  const nextBoss = BOSS_LIST.find(b => !earnedBadgeIds.has(b.badgeId)) ?? null;
  const activeBoss = BOSSES[difficulty];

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

      {/* Named Boss Ladder (hidden in multiplayer) */}
      {!isMultiplayer && (
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>⚔️ Boss Ladder</h3>
          <div className={styles.difficultyGrid}>
            {BOSS_LIST.map((b) => {
              const defeated = earnedBadgeIds.has(b.badgeId);
              const isNext = nextBoss?.id === b.id;
              const isActive = difficulty === b.id;
              return (
                <button
                  key={b.id}
                  id={`difficulty-${b.id}`}
                  className={[
                    styles.diffBtn,
                    isActive ? styles.diffBtnActive : '',
                    defeated ? styles.diffBtnDefeated : '',
                    isNext && !isActive ? styles.diffBtnNext : '',
                  ].filter(Boolean).join(' ')}
                  onClick={() => setDifficulty(b.id)}
                  title={`${b.name} (${b.rank}) — ${b.tagline}`}
                  aria-pressed={isActive}
                >
                  {defeated && (
                    <span className={styles.bossCrown} title={`${b.name} defeated!`} aria-label="Defeated">
                      👑
                    </span>
                  )}
                  {!defeated && isNext && (
                    <span className={styles.bossNextPill}>NEXT</span>
                  )}
                  <span className={styles.diffIcon}>{b.emoji}</span>
                  <span className={styles.diffLabel}>{b.name}</span>
                  <span className={styles.diffRank}>{b.rank}</span>
                </button>
              );
            })}
          </div>
          {activeBoss && (
            <p className={styles.bossQuote} style={{ borderLeftColor: activeBoss.color }}>
              &ldquo;{activeBoss.quote}&rdquo;
            </p>
          )}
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
          <button
            id="btn-toggle-coords"
            type="button"
            className={[styles.visionBtn, showCoords ? styles.visionCoordsActive : ''].join(' ')}
            onClick={toggleCoords}
            title="Show square coordinates like E4 on every square"
            aria-pressed={showCoords}
          >
            🏷️ Coords
          </button>
        </div>
        <p className={styles.visionLegend}>
          🎯 Hanging · 🛡️ Safe · 🗺️ Control · 🏷️ E4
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
