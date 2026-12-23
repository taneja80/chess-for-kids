'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import styles from './AcademyHub.module.css';

const MiniGamesHub = dynamic(() => import('./MiniGamesHub'), { ssr: false });
const QuestMap = dynamic(() => import('./QuestMap'), { ssr: false });
const EndgameTrainer = dynamic(() => import('./EndgameTrainer'), { ssr: false });
const OpeningTrainer = dynamic(() => import('./OpeningTrainer'), { ssr: false });

type AcademyStep = 'learn' | 'minigames' | 'quests' | 'endgame' | 'openings';

interface AcademyHubProps {
  onEnterArena: () => void;
}

const TOTAL_TUTORIAL_LESSONS = 13;

export default function AcademyHub({ onEnterArena }: AcademyHubProps) {
  const [step, setStep] = useState<AcademyStep>('quests');
  const [tutorialDone, setTutorialDone] = useState(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('chess_kids_tutorial_done');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const count = parsed.filter((n) => typeof n === 'number').length;
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setTutorialDone(count);
          if (count === 0) {
            setStep('learn');
          }
          return;
        }
      }
      setStep('learn');
    } catch {
      /* ignore corrupt storage */
    }
  }, []);

  const steps: { id: AcademyStep; num: string; icon: string; label: string; sub: string }[] = [
    { id: 'learn', num: '1', icon: '🎓', label: 'Learn Pieces', sub: `${tutorialDone}/${TOTAL_TUTORIAL_LESSONS} done` },
    { id: 'minigames', num: '2', icon: '🎮', label: 'Mini-Games', sub: '2 fun modes' },
    { id: 'quests', num: '3', icon: '🗺️', label: 'Tactical Quests', sub: 'Daily 2× gold' },
    { id: 'endgame', num: '4', icon: '🛡️', label: 'Checkmate Drills', sub: '4 patterns' },
    { id: 'openings', num: '5', icon: '📚', label: 'Opening Plays', sub: '10 White & Black' },
  ];

  return (
    <div className={styles.hub}>
      {/* Step progression bar */}
      <div className={styles.stepBar} role="tablist" aria-label="Academy steps">
        {steps.map((s) => (
          <button
            key={s.id}
            id={`academy-step-${s.id}`}
            type="button"
            role="tab"
            aria-selected={step === s.id}
            className={`${styles.stepCard} ${step === s.id ? styles.stepCardActive : ''}`}
            onClick={() => setStep(s.id)}
          >
            <span className={styles.stepNum}>{s.num}</span>
            <span className={styles.stepIcon}>{s.icon}</span>
            <span className={styles.stepText}>
              <span className={styles.stepLabel}>{s.label}</span>
              <span className={styles.stepSub}>{s.sub}</span>
            </span>
          </button>
        ))}
      </div>

      {/* Step content */}
      <div className={styles.content}>
        {step === 'learn' && (
          <div className={styles.learnCard}>
            <div className={styles.learnIcon}>🎓</div>
            <h2 className={styles.learnTitle}>Step 1: Master Every Piece</h2>
            <p className={styles.learnDesc}>
              Brand new to chess? Start here! Learn how the board works, how every piece moves,
              castling, forks, pins, and checkmate across{' '}
              <strong>{TOTAL_TUTORIAL_LESSONS} board-first lessons</strong> — 2 quick challenges per piece!
            </p>
            <div className={styles.progressWrap}>
              <div className={styles.progressTrack}>
                <div
                  className={styles.progressFill}
                  style={{ width: `${Math.min(100, (tutorialDone / TOTAL_TUTORIAL_LESSONS) * 100)}%` }}
                />
              </div>
              <span className={styles.progressLabel}>
                {tutorialDone} / {TOTAL_TUTORIAL_LESSONS} lessons completed
              </span>
            </div>
            <div className={styles.learnActions}>
              <Link href="/tutorial" id="btn-academy-open-tutorial" className="btn btn-gold">
                {tutorialDone > 0 && tutorialDone < TOTAL_TUTORIAL_LESSONS
                  ? '🎓 Continue Tutorial'
                  : tutorialDone >= TOTAL_TUTORIAL_LESSONS
                    ? '🎓 Replay Tutorial'
                    : '🎓 Start Tutorial'}
              </Link>
              <button
                type="button"
                id="btn-academy-open-minigames"
                className="btn btn-primary"
                onClick={() => setStep('minigames')}
              >
                🎮 Play Mini-Games
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setStep('quests')}
              >
                Skip to Quests →
              </button>
            </div>
          </div>
        )}

        {step === 'minigames' && <MiniGamesHub />}
        {step === 'quests' && <QuestMap onAttemptQuest={onEnterArena} />}
        {step === 'endgame' && <EndgameTrainer onEnterDrill={onEnterArena} />}
        {step === 'openings' && <OpeningTrainer onEnterOpening={onEnterArena} />}
      </div>
    </div>
  );
}
