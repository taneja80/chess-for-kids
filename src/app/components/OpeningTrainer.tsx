'use client';

import React, { useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../../lib/gameStore';
import { OPENINGS } from '../../lib/openings';
import styles from './OpeningTrainer.module.css';

interface OpeningTrainerProps {
  onEnterOpening: () => void;
}

type SideFilter = 'all' | 'w' | 'b';

const DIFFICULTY_COLORS: Record<string, string> = {
  beginner: '#4ade80',
  intermediate: '#38bdf8',
  advanced: '#fbbf24',
};

export default function OpeningTrainer({ onEnterOpening }: OpeningTrainerProps) {
  const { startOpening, completedOpenings } = useGameStore(
    useShallow((s) => ({
      startOpening: s.startOpening,
      completedOpenings: s.completedOpenings,
    }))
  );
  const [filter, setFilter] = useState<SideFilter>('all');

  const whiteCount = useMemo(() => OPENINGS.filter(o => o.side === 'w').length, []);
  const blackCount = useMemo(() => OPENINGS.filter(o => o.side === 'b').length, []);
  const filtered = useMemo(
    () => (filter === 'all' ? OPENINGS : OPENINGS.filter(o => o.side === filter)),
    [filter]
  );

  const handleStart = (id: string) => {
    startOpening(id);
    onEnterOpening();
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h2 className={styles.title}>📚 Opening Trainer</h2>
        <p className={styles.subtitle}>
          Learn {OPENINGS.length} beginner-friendly openings for both <strong>White</strong> and{' '}
          <strong>Black</strong> — one move at a time. When playing as Black, the board flips
          automatically and Merlin plays White&apos;s first move for you.
        </p>

        <div className={styles.filterBar} role="tablist" aria-label="Filter openings by color">
          <button
            id="opening-filter-all"
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            className={`${styles.filterBtn} ${filter === 'all' ? styles.filterBtnActive : ''}`}
            onClick={() => setFilter('all')}
          >
            All ({OPENINGS.length})
          </button>
          <button
            id="opening-filter-white"
            type="button"
            role="tab"
            aria-selected={filter === 'w'}
            className={`${styles.filterBtn} ${filter === 'w' ? styles.filterBtnActive : ''}`}
            onClick={() => setFilter('w')}
          >
            ♔ Play as White ({whiteCount})
          </button>
          <button
            id="opening-filter-black"
            type="button"
            role="tab"
            aria-selected={filter === 'b'}
            className={`${styles.filterBtn} ${filter === 'b' ? styles.filterBtnActive : ''}`}
            onClick={() => setFilter('b')}
          >
            ♚ Play as Black ({blackCount})
          </button>
        </div>
      </header>

      <div className={styles.grid}>
        {filtered.map((op) => {
          const mastered = !!completedOpenings?.[op.id];
          return (
            <article key={op.id} className={`${styles.card} ${mastered ? styles.cardMastered : ''}`}>
              <div className={styles.cardTop}>
                <span className={`${styles.sideTag} ${op.side === 'w' ? styles.sideWhite : styles.sideBlack}`}>
                  {op.side === 'w' ? '♔ White' : '♚ Black'}
                </span>
                <div className={styles.topRight}>
                  {mastered && (
                    <span className={styles.masteredTag}>✅ Mastered</span>
                  )}
                  <span
                    className={styles.diffTag}
                    style={{ color: DIFFICULTY_COLORS[op.difficulty] }}
                  >
                    {op.difficulty.toUpperCase()}
                  </span>
                </div>
              </div>

              <h3 className={styles.cardTitle}>{op.name}</h3>
              <span className={styles.eraLine}>{op.era}</span>
              <p className={styles.cardDesc}>{op.description}</p>

              <div className={styles.movesPreview}>
                {op.steps.slice(0, 4).map((s, i) => (
                  <span key={i} className={styles.moveChip}>{s.san}</span>
                ))}
                <span className={styles.moveDots}>…</span>
              </div>

              <div className={styles.cardMeta}>
                <span className={styles.metaItem}>📖 {op.steps.length} moves</span>
                <span className={styles.metaItem}>🪙 {op.reward} gold</span>
              </div>

              <button
                type="button"
                id={`btn-start-opening-${op.id}`}
                className={`btn btn-gold ${styles.startBtn}`}
                onClick={() => handleStart(op.id)}
              >
                {mastered ? '🔁 Replay Opening' : `📖 Learn as ${op.side === 'w' ? 'White' : 'Black'}`}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
}
