'use client';

import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Chess, Square, Move } from 'chess.js';
import type { TutorialChallenge } from '../../lib/tutorialLessons';
import { playMove, playCapture, playSelect, playCheckmate } from '../../lib/sounds';
import ChessPieceSvg from './ChessPieceSvg';
import styles from './TutorialBoard.module.css';

interface TutorialBoardProps {
  lessonId: string;
  challenges: TutorialChallenge[];
  onLessonComplete: () => void;
  onNextLesson?: () => void;
  hasNextLesson?: boolean;
}

interface DragState {
  from: Square;
  pieceKey: string;
  startX: number;
  startY: number;
  x: number;
  y: number;
  active: boolean;
  isTouch: boolean;
  hoverSquare: Square | null;
}

const PIECE_NAMES: Record<string, string> = {
  k: 'King', q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight', p: 'Pawn',
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export default function TutorialBoard({
  lessonId,
  challenges,
  onLessonComplete,
  onNextLesson,
  hasNextLesson,
}: TutorialBoardProps) {
  const [challengeIdx, setChallengeIdx] = useState(0);
  const challenge = challenges[challengeIdx];

  const [chess, setChess] = useState(() => new Chess(challenge.fen));
  const [fen, setFen] = useState(() => chess.fen());
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [validMoves, setValidMoves] = useState<Square[]>([]);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);

  const [progressIndex, setProgressIndex] = useState(0);
  const [clickedSquares, setClickedSquares] = useState<string[]>([]);
  const [challengeDone, setChallengeDone] = useState(false);
  const [lessonDone, setLessonDone] = useState(false);
  const [wizardHint, setWizardHint] = useState<string | null>(null);
  const [hintArrow, setHintArrow] = useState<{ from: Square; to: Square } | null>(null);
  const [hintPulseSquare, setHintPulseSquare] = useState<string | null>(null);

  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completedRef = useRef(false);

  const updateDrag = (next: DragState | null) => {
    dragRef.current = next;
    setDrag(next);
  };

  const clearAdvanceTimer = () => {
    if (advanceTimerRef.current) {
      clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearAdvanceTimer();
  }, []);

  const loadChallenge = useCallback((idx: number) => {
    clearAdvanceTimer();
    const nextCh = challenges[idx];
    const nextChess = new Chess(nextCh.fen);
    setChallengeIdx(idx);
    setChess(nextChess);
    setFen(nextChess.fen());
    setSelectedSquare(null);
    setValidMoves([]);
    setLastMove(null);
    setProgressIndex(0);
    setClickedSquares([]);
    setChallengeDone(false);
    setWizardHint(null);
    setHintArrow(null);
    setHintPulseSquare(null);
  }, [challenges]);

  const handleReset = useCallback(() => {
    setLessonDone(false);
    loadChallenge(challengeIdx);
  }, [challengeIdx, loadChallenge]);

  const handleAdvanceChallenge = useCallback(() => {
    clearAdvanceTimer();
    if (challengeIdx < challenges.length - 1) {
      loadChallenge(challengeIdx + 1);
    }
  }, [challengeIdx, challenges.length, loadChallenge]);

  const finishChallenge = useCallback(() => {
    setChallengeDone(true);
    setHintArrow(null);
    setHintPulseSquare(null);
    playCheckmate();

    if (challengeIdx >= challenges.length - 1) {
      setLessonDone(true);
      if (!completedRef.current) {
        completedRef.current = true;
        onLessonComplete();
      }
    } else {
      clearAdvanceTimer();
      advanceTimerRef.current = setTimeout(() => {
        loadChallenge(challengeIdx + 1);
      }, 1300);
    }
  }, [challengeIdx, challenges.length, onLessonComplete, loadChallenge]);

  // Castling target highlight when King is selected
  const castlingSquares = useMemo(() => {
    const result = new Set<Square>();
    if (!selectedSquare) return result;
    const piece = chess.get(selectedSquare);
    if (!piece || piece.type !== 'k') return result;
    const moves = chess.moves({ square: selectedSquare, verbose: true }) as Move[];
    for (const m of moves) {
      if (m.flags.includes('k') || m.flags.includes('q')) {
        result.add(m.to as Square);
      }
    }
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chess, fen, selectedSquare]);

  // Click sequence mode (Board lesson)
  const handleClickSequence = useCallback((square: string) => {
    const expected = challenge.targets[progressIndex];
    if (square === expected) {
      const nextProgress = progressIndex + 1;
      setClickedSquares((prev) => [...prev, square]);
      setProgressIndex(nextProgress);
      setHintPulseSquare(null);
      setWizardHint(`🌟 Nice! You found ${square.toUpperCase()}!`);
      playSelect();

      if (nextProgress === challenge.targets.length) {
        finishChallenge();
      }
    } else {
      setWizardHint(`✋ That's ${square.toUpperCase()}. Look for ${expected.toUpperCase()} (column ${expected[0].toUpperCase()}, row ${expected[1]})!`);
    }
  }, [challenge.targets, progressIndex, finishChallenge]);

  const attemptMove = useCallback((from: Square, to: Square) => {
    const piece = chess.get(from);
    let promotionPiece: string | undefined;
    if (piece?.type === 'p' && (to[1] === '8' || to[1] === '1')) {
      promotionPiece = 'q';
    }

    let move: Move | null = null;
    try {
      move = chess.move({ from, to, promotion: promotionPiece }) as Move;
    } catch {
      return false;
    }
    if (!move) return false;

    setFen(chess.fen());
    setLastMove({ from, to });
    setSelectedSquare(null);
    setValidMoves([]);
    setHintArrow(null);

    if (move.captured) playCapture();
    else playMove();

    const expectedTarget = challenge.targets[progressIndex];

    if (challenge.mode === 'checkmate') {
      if (chess.isCheckmate()) {
        setProgressIndex(challenge.targets.length);
        setWizardHint('🏆 CHECKMATE! Incredible finish, Squire!');
        finishChallenge();
      } else {
        chess.undo();
        setFen(chess.fen());
        setLastMove(null);
        setWizardHint('⚠️ Good try, but the enemy King can still escape! Tap 💡 Hint if you want a nudge.');
      }
      return true;
    }

    if (to === expectedTarget) {
      const nextProgress = progressIndex + 1;
      setProgressIndex(nextProgress);
      if (move.flags.includes('k') || move.flags.includes('q')) {
        setWizardHint(`🏰 Textbook castle! King to ${to.toUpperCase()} and Rook hops over!`);
      } else if (move.promotion) {
        setWizardHint(`✨ Promoted to a Queen on ${to.toUpperCase()}!`);
      } else if (move.captured) {
        setWizardHint(`⚔️ Boom! Captured on ${to.toUpperCase()}!`);
      } else {
        setWizardHint(`🌟 Great move to ${to.toUpperCase()}!`);
      }

      if (nextProgress === challenge.targets.length) {
        finishChallenge();
      } else if (chess.inCheck()) {
        chess.undo();
        setProgressIndex(progressIndex);
        setFen(chess.fen());
        setLastMove(null);
        setWizardHint(`⚠️ Try reaching ${challenge.targets[progressIndex].toUpperCase()} without giving check first.`);
      } else {
        const parts = chess.fen().split(' ');
        parts[1] = 'w';
        parts[3] = '-';
        chess.load(parts.join(' '));
        setFen(chess.fen());
      }
    } else {
      if (chess.inCheck()) {
        chess.undo();
        setFen(chess.fen());
        setLastMove(null);
        setWizardHint(`🤔 Aim for ${expectedTarget.toUpperCase()}! Tap 💡 Hint to see the arrow.`);
      } else {
        const parts = chess.fen().split(' ');
        parts[1] = 'w';
        parts[3] = '-';
        chess.load(parts.join(' '));
        setFen(chess.fen());
        setWizardHint(`🤔 Legal move! Now aim for ${expectedTarget.toUpperCase()}.`);
      }
    }
    return true;
  }, [chess, challenge, progressIndex, finishChallenge]);

  const handleMovePiece = useCallback((square: Square) => {
    if (selectedSquare === square) {
      setSelectedSquare(null);
      setValidMoves([]);
      return;
    }

    if (selectedSquare && validMoves.includes(square)) {
      attemptMove(selectedSquare, square);
      return;
    }

    const piece = chess.get(square);
    if (piece && piece.color === 'w') {
      const moves = chess.moves({ square, verbose: true }) as Move[];
      setSelectedSquare(square);
      setValidMoves(moves.map(m => m.to as Square));
      playSelect();
    } else {
      setSelectedSquare(null);
      setValidMoves([]);
    }
  }, [selectedSquare, validMoves, chess, attemptMove]);

  const handleSquareClick = useCallback((square: Square) => {
    if (suppressClickRef.current) return;
    if (challengeDone || lessonDone) return;
    if (challenge.mode === 'click_sequence') {
      handleClickSequence(square);
    } else {
      handleMovePiece(square);
    }
  }, [challenge.mode, challengeDone, lessonDone, handleClickSequence, handleMovePiece]);

  const handlePointerDown = useCallback((e: React.PointerEvent, square: Square, pieceKey: string | null, pieceColor?: 'w' | 'b') => {
    if (challenge.mode === 'click_sequence' || challengeDone || lessonDone) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (!pieceKey || pieceColor !== 'w') return;
    updateDrag({
      from: square,
      pieceKey,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      active: false,
      isTouch: e.pointerType === 'touch',
      hoverSquare: null,
    });
  }, [challenge.mode, challengeDone, lessonDone]);

  useEffect(() => {
    if (!drag) return;

    const getSquareAtPoint = (clientX: number, clientY: number): Square | null => {
      const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
      const sqEl = el?.closest('[data-square]') as HTMLElement | null;
      return (sqEl?.dataset.square as Square) || null;
    };

    const onPointerMove = (ev: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      const dist = Math.hypot(ev.clientX - cur.startX, ev.clientY - cur.startY);
      const becameActive = !cur.active && dist > 6;
      if (becameActive) {
        const moves = chess.moves({ square: cur.from, verbose: true }) as Move[];
        setSelectedSquare(cur.from);
        setValidMoves(moves.map(m => m.to as Square));
      }
      const nextActive = cur.active || becameActive;
      const hoverSquare = nextActive ? getSquareAtPoint(ev.clientX, ev.clientY) : null;
      updateDrag({
        ...cur,
        x: ev.clientX,
        y: ev.clientY,
        active: nextActive,
        hoverSquare,
      });
    };

    const onPointerUp = (ev: PointerEvent) => {
      const cur = dragRef.current;
      if (cur?.active) {
        suppressClickRef.current = true;
        setTimeout(() => { suppressClickRef.current = false; }, 60);
        const dropSq = getSquareAtPoint(ev.clientX, ev.clientY);
        if (dropSq && dropSq !== cur.from) {
          attemptMove(cur.from, dropSq);
        }
      }
      updateDrag(null);
    };

    const onPointerCancel = () => updateDrag(null);

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
    };
  }, [drag !== null, chess, attemptMove]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleHint = useCallback(() => {
    if (challengeDone || lessonDone) return;
    const expected = challenge.targets[progressIndex];
    if (!expected) return;

    if (challenge.mode === 'click_sequence') {
      setHintPulseSquare(expected);
      setWizardHint(`💡 Find column ${expected[0].toUpperCase()} and row ${expected[1]} — tap the glowing square ${expected.toUpperCase()}!`);
      return;
    }

    const allMoves = chess.moves({ verbose: true }) as Move[];
    let match =
      progressIndex === 0 && challenge.hintFrom
        ? allMoves.find(m => m.from === challenge.hintFrom && m.to === expected)
        : undefined;
    if (!match) {
      match = allMoves.find(m => m.to === expected);
    }

    if (match) {
      const from = match.from as Square;
      const to = match.to as Square;
      setHintArrow({ from, to });
      const pieceName = PIECE_NAMES[match.piece] ?? 'piece';
      if (match.flags.includes('k') || match.flags.includes('q')) {
        setWizardHint(`💡 Castle! Move your King from ${from.toUpperCase()} to ${to.toUpperCase()} — the Rook hops over!`);
      } else {
        setWizardHint(`💡 Move your ${pieceName} from ${from.toUpperCase()} to ${to.toUpperCase()}!`);
      }
    } else {
      setHintPulseSquare(expected);
      setWizardHint(`💡 Try reaching ${expected.toUpperCase()}! Reset if you wandered off course.`);
    }
  }, [challenge, challengeDone, lessonDone, progressIndex, chess]);

  // Arrow geometry in 800×800 viewBox
  const arrowCoords = useMemo(() => {
    if (!hintArrow) return null;
    const f1 = FILES.indexOf(hintArrow.from[0]);
    const r1 = RANKS.indexOf(hintArrow.from[1]);
    const f2 = FILES.indexOf(hintArrow.to[0]);
    const r2 = RANKS.indexOf(hintArrow.to[1]);
    if (f1 < 0 || r1 < 0 || f2 < 0 || r2 < 0) return null;
    const x1 = f1 * 100 + 50;
    const y1 = r1 * 100 + 50;
    const x2 = f2 * 100 + 50;
    const y2 = r2 * 100 + 50;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const shaftEndX = x2 - ux * 24;
    const shaftEndY = y2 - uy * 24;
    const headBaseX = x2 - ux * 32;
    const headBaseY = y2 - uy * 32;
    const perpX = -uy * 20;
    const perpY = ux * 20;
    const headPoints = `${x2},${y2} ${headBaseX + perpX},${headBaseY + perpY} ${headBaseX - perpX},${headBaseY - perpY}`;
    return { x1, y1, shaftEndX, shaftEndY, headPoints };
  }, [hintArrow]);

  return (
    <div className={styles.boardWrapper} data-lesson-id={lessonId}>
      {/* Challenge Stepper */}
      <div className={styles.stepperBar}>
        <div className={styles.stepperDots}>
          {challenges.map((ch, idx) => {
            const done = idx < challengeIdx || (idx === challengeIdx && challengeDone);
            const active = idx === challengeIdx;
            return (
              <button
                key={ch.id}
                type="button"
                className={[
                  styles.stepDot,
                  active ? styles.stepDotActive : '',
                  done ? styles.stepDotDone : '',
                ].filter(Boolean).join(' ')}
                onClick={() => loadChallenge(idx)}
                aria-label={`Challenge ${idx + 1}`}
              >
                {done ? '★' : idx + 1}
              </button>
            );
          })}
          <span className={styles.stepperLabel}>
            Challenge {challengeIdx + 1} / {challenges.length}
          </span>
        </div>

        <div className={styles.boardActions}>
          <button
            id="btn-tutorial-hint"
            type="button"
            className={styles.toolBtn}
            onClick={handleHint}
            disabled={challengeDone || lessonDone}
          >
            💡 Hint
          </button>
          <button
            id="btn-tutorial-reset"
            type="button"
            className={styles.toolBtn}
            onClick={handleReset}
          >
            ↺ Reset
          </button>
        </div>
      </div>

      {/* Live instruction banner */}
      <div className={styles.questInstruction}>
        <span className={styles.wizardEmoji}>🧙‍♂️</span>
        <div className={styles.instructionBody}>
          <span className={styles.instructionText}>{wizardHint || challenge.instruction}</span>
          {challenge.targets.length > 1 && (
            <span className={styles.questProgress}>
              🎯 {progressIndex} / {challenge.targets.length} done
            </span>
          )}
        </div>
      </div>

      {/* Interactive Board */}
      <div className={styles.boardContainer}>
        <div className={styles.board}>
          {RANKS.map((rank, ri) =>
            FILES.map((file, fi) => {
              const square = `${file}${rank}` as Square;
              const isLight = (ri + fi) % 2 === 0;
              const piece = chess.get(square);

              const isSelected = selectedSquare === square;
              const isValidMove = validMoves.includes(square);
              const isLastMoveFrom = lastMove?.from === square;
              const isLastMoveTo = lastMove?.to === square;
              const isInCheck = chess.isCheck() && piece?.type === 'k' && piece?.color === 'w';
              const isDragOrigin = !!(drag?.active && drag.from === square);
              const isDropTarget = !!(drag?.active && drag.hoverSquare === square && isValidMove);

              const isNextTarget = challenge.mode === 'click_sequence' && challenge.targets[progressIndex] === square;
              const isVisited = challenge.mode === 'click_sequence' && clickedSquares.includes(square);
              const isHintPulse = hintPulseSquare === square;

              const squareClasses = [
                styles.square,
                isLight ? styles.light : styles.dark,
                isSelected ? styles.selected : '',
                isLastMoveFrom || isLastMoveTo ? styles.lastMove : '',
                isInCheck ? styles.inCheck : '',
                isNextTarget || isHintPulse ? styles.targetHighlight : '',
                isVisited ? styles.visited : '',
                isDropTarget ? styles.dropTarget : '',
              ].filter(Boolean).join(' ');

              const pieceKey = piece && challenge.mode !== 'click_sequence' ? `${piece.color}${piece.type}` : null;

              return (
                <div
                  key={square}
                  id={`tutorial-square-${square}`}
                  data-square={square}
                  className={squareClasses}
                  onClick={() => handleSquareClick(square)}
                  onPointerDown={(e) => handlePointerDown(e, square, pieceKey, piece?.color)}
                  role="button"
                  aria-label={`${square}${piece ? ` ${PIECE_NAMES[piece.type]} ${piece.color === 'w' ? 'white' : 'black'}` : ''}`}
                  tabIndex={0}
                  onKeyDown={e => e.key === 'Enter' && handleSquareClick(square)}
                >
                  {isValidMove && (
                    castlingSquares.has(square) ? (
                      <div className={styles.castleTarget} title="Castle! Move King 2 squares — Rook jumps over">
                        🏰
                      </div>
                    ) : (
                      <div className={piece ? styles.captureRing : styles.validDot} />
                    )
                  )}

                  {pieceKey && (
                    <span
                      className={[
                        styles.piece,
                        isSelected ? styles.pieceSelected : '',
                        isDragOrigin ? styles.pieceDraggingOrigin : '',
                      ].filter(Boolean).join(' ')}
                      aria-hidden="true"
                    >
                      <ChessPieceSvg piece={pieceKey} className={styles.pieceSvg} />
                    </span>
                  )}

                  {fi === 0 && <span className={styles.cornerRank}>{rank}</span>}
                  {ri === 7 && <span className={styles.cornerFile}>{file.toUpperCase()}</span>}

                  {isValidMove && (
                    <span className={styles.validCoord} aria-hidden="true">
                      {square.toUpperCase()}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Golden Hint Arrow */}
        {arrowCoords && (
          <svg className={styles.hintArrowSvg} viewBox="0 0 800 800" aria-hidden="true">
            <line
              x1={arrowCoords.x1}
              y1={arrowCoords.y1}
              x2={arrowCoords.shaftEndX}
              y2={arrowCoords.shaftEndY}
              stroke="#fbbf24"
              strokeWidth="22"
              strokeLinecap="round"
              strokeOpacity="0.9"
            />
            <polygon
              points={arrowCoords.headPoints}
              fill="#fbbf24"
              stroke="#1a0f2e"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <circle cx={arrowCoords.x1} cy={arrowCoords.y1} r="14" fill="#fde06a" stroke="#1a0f2e" strokeWidth="4" />
          </svg>
        )}

        {/* Between-challenge celebration */}
        {challengeDone && !lessonDone && (
          <div className={styles.successOverlay}>
            <span className={styles.goldStar}>⭐</span>
            <h3 className={styles.successTitle}>Challenge {challengeIdx + 1} Clear!</h3>
            <p className={styles.successDesc}>Get ready for the next challenge…</p>
            <button
              id="btn-next-challenge"
              type="button"
              className="btn btn-gold btn-sm"
              onClick={handleAdvanceChallenge}
            >
              Next Challenge →
            </button>
          </div>
        )}

        {/* Final Lesson Complete celebration */}
        {lessonDone && (
          <div className={styles.successOverlay}>
            <span className={styles.goldStar}>🏆</span>
            <h3 className={styles.successTitle}>Lesson Mastered!</h3>
            <p className={styles.successDesc}>Awesome job, Squire! Ready for the next quest?</p>
            <div className={styles.overlayBtns}>
              {hasNextLesson && onNextLesson ? (
                <button
                  id="btn-overlay-next-lesson"
                  type="button"
                  className="btn btn-gold btn-sm"
                  onClick={onNextLesson}
                >
                  Next Lesson →
                </button>
              ) : (
                <Link href="/game" id="btn-overlay-play" className="btn btn-gold btn-sm">
                  ⚔️ Play Arena!
                </Link>
              )}
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => { setLessonDone(false); loadChallenge(0); }}
              >
                ↺ Replay
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Floating drag piece + live coordinate badge */}
      {drag?.active && (
        <div
          className={styles.dragGhost}
          style={{ left: drag.x, top: drag.isTouch ? drag.y - 36 : drag.y }}
          aria-hidden="true"
        >
          {drag.hoverSquare && (
            <div className={styles.dragCoordBadge}>
              {drag.from.toUpperCase()} → {drag.hoverSquare.toUpperCase()}
            </div>
          )}
          <ChessPieceSvg piece={drag.pieceKey} />
        </div>
      )}
    </div>
  );
}
