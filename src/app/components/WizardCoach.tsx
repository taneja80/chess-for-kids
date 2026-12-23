'use client';

import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../../lib/gameStore';
import { KNIGHT_AVATARS } from './ArmouryShop';
import styles from './WizardCoach.module.css';

const SKIN_CONFIGS: Record<string, { label: string; emoji: string; color: string }> = {
  classic: { label: 'Wizard Merlin', emoji: '🧙‍♂️', color: '#a78bfa' },
  fire:    { label: 'Archmage Ignis', emoji: '🔥🧙‍♂️', color: '#ef4444' },
  void:    { label: 'Sorcerer Malakar', emoji: '🔮🧙‍♂️', color: '#8b5cf6' },
  gold:    { label: 'Emperor Aurelius', emoji: '👑🧙‍♂️', color: '#fbbf24' },
};

export default function WizardCoach() {
  const {
    wizardMessage,
    wizardEmotion,
    resetWizard,
    currentSkin,
    currentAvatar,
    playerProfile,
    mode,
    phase,
    isMultiplayer,
    aiThinking,
    chess,
    playerColor,
    hintLoading,
    requestHint,
  } = useGameStore(
    useShallow((s) => ({
      wizardMessage: s.wizardMessage,
      wizardEmotion: s.wizardEmotion,
      resetWizard: s.resetWizard,
      currentSkin: s.currentSkin,
      currentAvatar: s.currentAvatar,
      playerProfile: s.playerProfile,
      mode: s.mode,
      phase: s.phase,
      isMultiplayer: s.isMultiplayer,
      aiThinking: s.aiThinking,
      chess: s.chess,
      playerColor: s.playerColor,
      hintLoading: s.hintLoading,
      requestHint: s.requestHint,
    }))
  );

  const skin = SKIN_CONFIGS[currentSkin || 'classic'] || SKIN_CONFIGS.classic;
  const avatar = KNIGHT_AVATARS.find(a => a.id === (currentAvatar || 'squire')) || KNIGHT_AVATARS[0];

  const getEmotionConfig = () => {
    switch (wizardEmotion) {
      case 'happy':
        return { label: skin.label, color: '#4ade80' };
      case 'excited':
        return { label: skin.label, color: '#fbbf24' };
      case 'warning':
        return { label: skin.label, color: '#f87171' };
      case 'sad':
        return { label: skin.label, color: '#94a3b8' };
      default:
        return { label: skin.label, color: skin.color };
    }
  };

  const cfg = getEmotionConfig();
  const showHintBtn = !isMultiplayer && (mode === 'vs-ai' || mode === 'endgame' || mode === 'opening');
  const canRequestHint =
    showHintBtn &&
    phase === 'playing' &&
    !aiThinking &&
    !hintLoading &&
    chess.turn() === playerColor &&
    !chess.isGameOver();
  const hintLabel = hintLoading
    ? '🔮 Thinking…'
    : mode === 'opening'
      ? '💡 Show Book Move'
      : '💡 Ask Merlin (Hint)';

  return (
    <div className={styles.wizardContainer}>
      {/* Player avatar header */}
      <div className={styles.playerHeader} style={{ borderColor: avatar.color }}>
        <span className={styles.playerEmoji}>{avatar.emoji}</span>
        <div className={styles.playerInfo}>
          <span className={styles.playerLabel}>You play as</span>
          <span className={styles.playerName} style={{ color: avatar.color }}>
            {playerProfile?.name || avatar.name}
          </span>
        </div>
      </div>

      <div className={styles.coachRow}>
        {/* Wizard avatar */}
        <div className={styles.avatarWrapper}>
          <div
            className={[styles.avatar, wizardEmotion !== 'idle' ? styles.avatarActive : ''].join(' ')}
            style={{ '--wizard-color': cfg.color } as React.CSSProperties}
          >
            <span className={styles.avatarEmoji}>{skin.emoji}</span>
            {wizardEmotion !== 'idle' && (
              <span className={styles.emotionBadge}>
                {wizardEmotion === 'excited' ? '✨' :
                 wizardEmotion === 'warning' ? '⚠️' :
                 wizardEmotion === 'happy' ? '😊' :
                 wizardEmotion === 'sad' ? '😔' : ''}
              </span>
            )}
          </div>
          <span className={styles.wizardName}>{cfg.label}</span>
        </div>

        {/* Persistent speech bubble (stays visible until next tip or user clicks ✕) */}
        {wizardMessage ? (
          <div
            className={[styles.bubble, styles.bubbleIn].join(' ')}
            style={{ borderColor: cfg.color }}
          >
            <div
              className={styles.bubbleArrow}
              style={{ '--bubble-color': cfg.color } as React.CSSProperties}
            />
            <p className={styles.bubbleText}>{wizardMessage}</p>
            <button
              className={styles.dismissBtn}
              onClick={resetWizard}
              aria-label="Dismiss message"
            >
              ✕
            </button>
          </div>
        ) : (
          <div className={styles.idleHint}>
            <p>Tap or drag a piece to move — or ask Merlin for a hint!</p>
          </div>
        )}
      </div>

      {showHintBtn && (
        <button
          id="btn-ask-hint"
          type="button"
          className={styles.hintBtn}
          onClick={requestHint}
          disabled={!canRequestHint}
          title="Draw a golden arrow showing Merlin's recommended move"
        >
          {hintLabel}
        </button>
      )}
    </div>
  );
}
