'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { TUTORIAL_LESSONS } from '../../lib/tutorialLessons';
import { useGameStore } from '../../lib/gameStore';
import TutorialBoard from '../components/TutorialBoard';
import styles from './page.module.css';

const TUTORIAL_STORAGE_KEY = 'chess_kids_tutorial_done';
const LESSON_GOLD_REWARD = 20;

export default function TutorialPage() {
  const [currentLesson, setCurrentLesson] = useState(0);
  const [completedLessons, setCompletedLessons] = useState<Set<number>>(new Set());
  const [deepDiveOpen, setDeepDiveOpen] = useState(false);
  const [rewardToast, setRewardToast] = useState<string | null>(null);

  const loadSavedData = useGameStore((s) => s.loadSavedData);
  const addCoins = useGameStore((s) => s.addCoins);

  useEffect(() => {
    loadSavedData();
    try {
      const raw = localStorage.getItem(TUTORIAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setCompletedLessons(new Set(parsed.filter((n): n is number => typeof n === 'number')));
        }
      }
    } catch {
      /* ignore corrupt storage */
    }
  }, [loadSavedData]);

  useEffect(() => {
    if (!rewardToast) return;
    const t = setTimeout(() => setRewardToast(null), 3500);
    return () => clearTimeout(t);
  }, [rewardToast]);

  const lesson = TUTORIAL_LESSONS[currentLesson];

  const selectLesson = useCallback((idx: number) => {
    setCurrentLesson(idx);
    setDeepDiveOpen(false);
  }, []);

  const handleLessonComplete = useCallback(() => {
    setCompletedLessons((prev) => {
      if (prev.has(currentLesson)) return prev;
      const next = new Set(prev);
      next.add(currentLesson);
      try {
        localStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch {
        /* ignore quota errors */
      }
      addCoins(LESSON_GOLD_REWARD);
      setRewardToast(`🪙 +${LESSON_GOLD_REWARD} Gold for mastering ${TUTORIAL_LESSONS[currentLesson].title}!`);
      return next;
    });
  }, [currentLesson, addCoins]);

  const goNext = useCallback(() => {
    if (currentLesson < TUTORIAL_LESSONS.length - 1) {
      selectLesson(currentLesson + 1);
    }
  }, [currentLesson, selectLesson]);

  const goPrev = useCallback(() => {
    if (currentLesson > 0) {
      selectLesson(currentLesson - 1);
    }
  }, [currentLesson, selectLesson]);

  const allDone = completedLessons.size === TUTORIAL_LESSONS.length;

  const renderInline = (text: string): React.ReactNode[] => {
    const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return tokens.map((tok, i) => {
      if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
        return <strong key={i} className={styles.boldGold}>{tok.slice(2, -2)}</strong>;
      }
      if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
        return <em key={i}>{tok.slice(1, -1)}</em>;
      }
      return <React.Fragment key={i}>{tok}</React.Fragment>;
    });
  };

  const renderBlock = (block: string, blockIdx: number) => {
    const lines = block.split('\n').map((l) => l.trimEnd());
    const tableLines = lines.filter((l) => l.trim().startsWith('|'));

    if (tableLines.length >= 2) {
      const parseCells = (row: string) =>
        row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      const nonTablePrefix = lines.filter((l) => !l.trim().startsWith('|') && l.trim() !== '');
      const header = parseCells(tableLines[0]);
      const dataRows = tableLines.slice(1).filter((r) => !/^\|[\s\-:|]+\|$/.test(r.trim())).map(parseCells);
      return (
        <div key={blockIdx} className={styles.lessonBlock}>
          {nonTablePrefix.map((line, i) => (
            <p key={i} className={styles.lessonPara}>{renderInline(line)}</p>
          ))}
          <table className={styles.lessonTable}>
            <thead>
              <tr>
                {header.map((cell, ci) => (
                  <th key={ci}>{renderInline(cell)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dataRows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci}>{renderInline(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    const bulletIndices = lines
      .map((l, idx) => (l.trim().startsWith('- ') ? idx : -1))
      .filter((idx) => idx !== -1);

    if (bulletIndices.length > 0) {
      const prefix = lines.slice(0, bulletIndices[0]).filter((l) => l.trim() !== '');
      const items = lines.filter((l) => l.trim().startsWith('- ')).map((l) => l.trim().slice(2));
      const suffix = lines
        .slice(bulletIndices[bulletIndices.length - 1] + 1)
        .filter((l) => l.trim() !== '' && !l.trim().startsWith('- '));

      return (
        <div key={blockIdx} className={styles.lessonBlock}>
          {prefix.map((line, i) => (
            <p key={`p-${i}`} className={styles.lessonPara}>{renderInline(line)}</p>
          ))}
          <ul className={styles.lessonListItems}>
            {items.map((item, i) => (
              <li key={i}>{renderInline(item)}</li>
            ))}
          </ul>
          {suffix.map((line, i) => (
            <p key={`s-${i}`} className={styles.lessonPara}>{renderInline(line)}</p>
          ))}
        </div>
      );
    }

    return (
      <p key={blockIdx} className={styles.lessonPara}>
        {lines.map((line, li) => (
          <React.Fragment key={li}>
            {li > 0 && <br />}
            {renderInline(line)}
          </React.Fragment>
        ))}
      </p>
    );
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={`btn btn-ghost ${styles.backBtn}`}>
          ← Home
        </Link>
        <h1 className={styles.title}>🎓 Chess Academy</h1>
        <div className={styles.headerRight}>
          <div className={styles.progressText}>
            {completedLessons.size}/{TUTORIAL_LESSONS.length} done
          </div>
          <Link href="/game" id="btn-header-play" className={`btn btn-gold ${styles.playBtn}`}>
            ⚔️ Play
          </Link>
        </div>
      </header>

      <main className={styles.main}>
        {/* Left lesson rail (desktop/iPad landscape) / scrollable pill strip (tablet portrait/mobile) */}
        <aside className={styles.sidebar} aria-label="Tutorial lessons">
          <h2 className={styles.sidebarTitle}>📚 Lessons</h2>
          <div className={styles.lessonList}>
            {TUTORIAL_LESSONS.map((l, i) => (
              <button
                key={l.id}
                id={`lesson-${l.id}`}
                type="button"
                className={[
                  styles.lessonBtn,
                  i === currentLesson ? styles.lessonBtnActive : '',
                  completedLessons.has(i) ? styles.lessonBtnDone : '',
                ].filter(Boolean).join(' ')}
                onClick={() => selectLesson(i)}
              >
                <span className={styles.lessonBtnIcon}>{l.icon}</span>
                <span className={styles.lessonBtnLabel}>{l.title}</span>
                {completedLessons.has(i) && <span className={styles.doneCheck}>✓</span>}
              </button>
            ))}
          </div>
        </aside>

        {/* Center — Board-First Interactive Playground */}
        <section className={styles.boardStage}>
          <TutorialBoard
            key={lesson.id}
            lessonId={lesson.id}
            challenges={lesson.challenges}
            onLessonComplete={handleLessonComplete}
            onNextLesson={goNext}
            hasNextLesson={currentLesson < TUTORIAL_LESSONS.length - 1}
          />
        </section>

        {/* Right — Bite-sized Merlin Tip, Quick Facts, Collapsible Deep Dive & Lesson Nav */}
        <aside
          className={styles.infoPanel}
          style={{ '--lesson-color': lesson.color } as React.CSSProperties}
        >
          <div className={styles.lessonHeader}>
            <span className={styles.lessonIcon}>{lesson.icon}</span>
            <div>
              <h2 className={styles.lessonTitle}>{lesson.title}</h2>
              <p className={styles.lessonSubtitle}>{lesson.subtitle}</p>
            </div>
          </div>

          <div className={styles.merlinTipCard}>
            <span className={styles.merlinTipEyebrow}>🧙‍♂️ Merlin&apos;s Rule</span>
            <p className={styles.merlinTipText}>{lesson.merlinTip}</p>
          </div>

          <ul className={styles.quickFacts}>
            {lesson.quickFacts.map((fact, idx) => (
              <li key={idx} className={styles.quickFactItem}>{fact}</li>
            ))}
          </ul>

          {/* Collapsible Deep Dive & Fun Fact */}
          <div className={styles.accordion}>
            <button
              id="btn-toggle-deep-dive"
              type="button"
              className={styles.accordionBtn}
              aria-expanded={deepDiveOpen}
              onClick={() => setDeepDiveOpen((o) => !o)}
            >
              <span>📖 Deep Dive &amp; Fun Fact</span>
              <span>{deepDiveOpen ? '▲' : '▼'}</span>
            </button>
            {deepDiveOpen && (
              <div className={styles.accordionBody}>
                {lesson.deepDive.split('\n\n').map((para, i) => renderBlock(para, i))}
              </div>
            )}
          </div>

          <div className={styles.navigation}>
            <button
              id="lesson-prev"
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={goPrev}
              disabled={currentLesson === 0}
            >
              ← Prev
            </button>
            <span className={styles.navProgress}>
              {currentLesson + 1} / {TUTORIAL_LESSONS.length}
            </span>
            {currentLesson < TUTORIAL_LESSONS.length - 1 ? (
              <button
                id="lesson-next"
                type="button"
                className="btn btn-primary btn-sm"
                onClick={goNext}
              >
                Next →
              </button>
            ) : (
              <Link href="/game" id="btn-start-game" className="btn btn-gold btn-sm">
                ⚔️ Play!
              </Link>
            )}
          </div>

          {allDone && (
            <div className={styles.allDoneBanner}>
              <span className={styles.allDoneEmoji}>🏆</span>
              <div className={styles.allDoneText}>
                <h3 className={styles.allDoneTitle}>All 13 Lessons Done!</h3>
                <p className={styles.allDoneDesc}>Challenge the bosses in Battle Arena.</p>
              </div>
              <Link href="/game" id="btn-done-play" className="btn btn-gold btn-sm">
                ⚔️ Play!
              </Link>
            </div>
          )}
        </aside>
      </main>

      {rewardToast && (
        <button
          type="button"
          className={styles.rewardToast}
          onClick={() => setRewardToast(null)}
          aria-live="polite"
        >
          {rewardToast}
        </button>
      )}
    </div>
  );
}
