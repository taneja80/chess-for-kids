'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  STAR_STAGES,
  getStarCollectorMoves,
  getStarCollectorHint,
  createInitialPawnWars,
  getPawnWarsMoves,
  applyPawnWarsMove,
  pickPawnWarsAiMove,
  pickPawnWarsHint,
  type PawnWarsState,
  type PawnMove,
} from '../../lib/miniGames';
import { useGameStore } from '../../lib/gameStore';
import { playMove, playCapture, playSelect, playCheckmate, playLoss, playCoins } from '../../lib/sounds';
import ChessPieceSvg from './ChessPieceSvg';
import styles from './MiniGamesHub.module.css';

const STORAGE_KEY = 'chess_kids_minigames';
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

interface SavedMiniGames {
  starBest: Record<string, number>;
  pawnWins: { easy?: boolean; smart?: boolean };
}

interface DragState {
  from: string;
  pieceKey: string;
  startX: number;
  startY: number;
  x: number;
  y: number;
  active: boolean;
  isTouch: boolean;
  hoverSquare: string | null;
}

function loadMiniGameProgress(): SavedMiniGames {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        starBest: parsed?.starBest && typeof parsed.starBest === 'object' ? parsed.starBest : {},
        pawnWins: parsed?.pawnWins && typeof parsed.pawnWins === 'object' ? parsed.pawnWins : {},
      };
    }
  } catch {
    /* ignore corrupt storage */
  }
  return { starBest: {}, pawnWins: {} };
}

function saveMiniGameProgress(data: SavedMiniGames) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* ignore quota errors */
  }
}

function computeArrowCoords(arrow: { from: string; to: string } | null) {
  if (!arrow) return null;
  const f1 = FILES.indexOf(arrow.from[0]);
  const r1 = RANKS.indexOf(arrow.from[1]);
  const f2 = FILES.indexOf(arrow.to[0]);
  const r2 = RANKS.indexOf(arrow.to[1]);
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
}

export default function MiniGamesHub() {
  const [game, setGame] = useState<'stars' | 'pawns'>('stars');
  const [progress, setProgress] = useState<SavedMiniGames>({ starBest: {}, pawnWins: {} });
  const [toast, setToast] = useState<string | null>(null);

  // Star Collector state
  const [stageIdx, setStageIdx] = useState(0);
  const stage = STAR_STAGES[stageIdx];
  const [starPos, setStarPos] = useState(stage.start);
  const [remainingStars, setRemainingStars] = useState<string[]>(stage.stars);
  const [starMoves, setStarMoves] = useState(0);
  const [starSelected, setStarSelected] = useState(false);
  const [starHint, setStarHint] = useState<{ from: string; to: string } | null>(null);
  const [starMsg, setStarMsg] = useState<string | null>(null);
  const [starEarned, setStarEarned] = useState<number | null>(null);

  // Pawn Wars state
  const [pawnLevel, setPawnLevel] = useState<'easy' | 'smart'>('easy');
  const [pawnState, setPawnState] = useState<PawnWarsState>(() => createInitialPawnWars());
  const [pawnHistory, setPawnHistory] = useState<PawnWarsState[]>([]);
  const [pawnSelected, setPawnSelected] = useState<string | null>(null);
  const [pawnHint, setPawnHint] = useState<{ from: string; to: string } | null>(null);
  const [pawnMsg, setPawnMsg] = useState<string | null>(null);
  const [pawnAiThinking, setPawnAiThinking] = useState(false);
  const pawnRewardedRef = useRef(false);

  // Shared drag state
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);

  const addCoins = useGameStore((s) => s.addCoins);

  const updateDrag = (next: DragState | null) => {
    dragRef.current = next;
    setDrag(next);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProgress(loadMiniGameProgress());
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // ── Star Collector helpers ──────────────────────
  const blockerSet = useMemo(() => new Set(stage.blockers), [stage.blockers]);
  const starSet = useMemo(() => new Set(remainingStars), [remainingStars]);
  const starValidMoves = useMemo(
    () => (starSelected && starEarned === null ? getStarCollectorMoves(stage.piece, starPos, blockerSet) : []),
    [starSelected, starEarned, stage.piece, starPos, blockerSet]
  );

  const loadStarStage = useCallback((idx: number) => {
    const next = STAR_STAGES[idx];
    setStageIdx(idx);
    setStarPos(next.start);
    setRemainingStars(next.stars);
    setStarMoves(0);
    setStarSelected(false);
    setStarHint(null);
    setStarMsg(null);
    setStarEarned(null);
  }, []);

  const performStarMove = useCallback((to: string) => {
    if (starEarned !== null) return;
    const legal = getStarCollectorMoves(stage.piece, starPos, blockerSet);
    if (!legal.includes(to)) return;

    const nextMoves = starMoves + 1;
    const grabbed = remainingStars.includes(to);
    const nextRemaining = grabbed ? remainingStars.filter(s => s !== to) : remainingStars;

    setStarPos(to);
    setStarMoves(nextMoves);
    setRemainingStars(nextRemaining);
    setStarSelected(false);
    setStarHint(null);

    if (grabbed) {
      playCapture();
      setStarMsg(nextRemaining.length === 0 ? '🎉 All stars collected!' : `⭐ Caught ${to.toUpperCase()}! ${nextRemaining.length} left.`);
    } else {
      playMove();
      setStarMsg(`Moved to ${to.toUpperCase()}. Aim for the glowing stars!`);
    }

    if (nextRemaining.length === 0) {
      const rating = nextMoves <= stage.parMoves ? 3 : nextMoves <= stage.parMoves + 2 ? 2 : 1;
      setStarEarned(rating);
      playCheckmate();

      const prevBest = progress.starBest[stage.id] ?? 0;
      const updated: SavedMiniGames = {
        ...progress,
        starBest: { ...progress.starBest, [stage.id]: Math.max(prevBest, rating) },
      };
      setProgress(updated);
      saveMiniGameProgress(updated);

      if (prevBest === 0) {
        addCoins(stage.reward);
        playCoins(2);
        setToast(`🪙 +${stage.reward} Gold for clearing ${stage.title}!`);
      }
    }
  }, [starEarned, stage, starPos, blockerSet, starMoves, remainingStars, progress, addCoins]);

  const handleStarSquareClick = useCallback((sq: string) => {
    if (suppressClickRef.current || starEarned !== null) return;
    if (sq === starPos) {
      setStarSelected(s => !s);
      playSelect();
      return;
    }
    if (starSelected && starValidMoves.includes(sq)) {
      performStarMove(sq);
    } else {
      // Allow 1-tap play even without clicking piece first!
      const legal = getStarCollectorMoves(stage.piece, starPos, blockerSet);
      if (legal.includes(sq)) {
        performStarMove(sq);
      } else {
        setStarSelected(false);
      }
    }
  }, [starEarned, starPos, starSelected, starValidMoves, performStarMove, stage.piece, blockerSet]);

  const handleStarHint = useCallback(() => {
    if (starEarned !== null) return;
    const hint = getStarCollectorHint(stage.piece, starPos, remainingStars, stage.blockers);
    if (hint) {
      setStarHint(hint);
      setStarSelected(true);
      setStarMsg(`💡 Try moving your ${stage.pieceName} from ${hint.from.toUpperCase()} to ${hint.to.toUpperCase()}!`);
    }
  }, [starEarned, stage, starPos, remainingStars]);

  // ── Pawn Wars helpers ──────────────────────
  const pawnValidMoves = useMemo(
    () => (pawnSelected && pawnState.turn === 'w' && !pawnState.winner ? getPawnWarsMoves(pawnState, pawnSelected) : []),
    [pawnSelected, pawnState]
  );

  const whiteCount = useMemo(() => Object.values(pawnState.board).filter(c => c === 'w').length, [pawnState.board]);
  const blackCount = useMemo(() => Object.values(pawnState.board).filter(c => c === 'b').length, [pawnState.board]);

  const resetPawnWars = useCallback((lvl?: 'easy' | 'smart') => {
    if (lvl) setPawnLevel(lvl);
    setPawnState(createInitialPawnWars());
    setPawnHistory([]);
    setPawnSelected(null);
    setPawnHint(null);
    setPawnMsg(null);
    setPawnAiThinking(false);
    pawnRewardedRef.current = false;
  }, []);

  const performPawnMove = useCallback((move: PawnMove) => {
    setPawnHistory(prev => [...prev, pawnState]);
    const next = applyPawnWarsMove(pawnState, move);
    setPawnState(next);
    setPawnSelected(null);
    setPawnHint(null);

    if (next.winner === 'w') {
      playCheckmate();
      const reasonText =
        next.winReason === 'promotion' ? 'Your pawn reached rank 8!' :
        next.winReason === 'captured_all' ? 'You captured all enemy pawns!' :
        'Total blockade — Black has no legal moves!';
      setPawnMsg(`🏆 Victory! ${reasonText}`);
      if (!pawnRewardedRef.current) {
        pawnRewardedRef.current = true;
        if (!progress.pawnWins[pawnLevel]) {
          const reward = pawnLevel === 'smart' ? 60 : 40;
          const updated: SavedMiniGames = {
            ...progress,
            pawnWins: { ...progress.pawnWins, [pawnLevel]: true },
          };
          setProgress(updated);
          saveMiniGameProgress(updated);
          addCoins(reward);
          playCoins(2);
          setToast(`🪙 +${reward} Gold for winning Pawn Wars!`);
        }
      }
    } else if (next.winner === 'b') {
      playLoss();
      setPawnMsg('😔 Black won this race! Try again or tap 💡 Hint next match.');
    } else {
      if (move.capture) playCapture(); else playMove();
      setPawnMsg(move.enPassant ? '⚡ En Passant capture!' : next.turn === 'b' ? 'Black is thinking…' : 'Your turn! Push toward rank 8.');
    }
  }, [pawnState, progress, pawnLevel, addCoins]);

  // AI auto-reply for Pawn Wars
  useEffect(() => {
    if (game !== 'pawns') return;
    if (pawnState.winner || pawnState.turn !== 'b') return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPawnAiThinking(true);
    const t = setTimeout(() => {
      const aiMove = pickPawnWarsAiMove(pawnState, pawnLevel);
      setPawnAiThinking(false);
      if (aiMove) {
        performPawnMove(aiMove);
      }
    }, 520);
    return () => {
      clearTimeout(t);
      setPawnAiThinking(false);
    };
  }, [game, pawnState, pawnLevel, performPawnMove]);

  const handlePawnSquareClick = useCallback((sq: string) => {
    if (suppressClickRef.current || pawnState.winner || pawnAiThinking || pawnState.turn !== 'w') return;
    if (pawnSelected === sq) {
      setPawnSelected(null);
      return;
    }
    const matching = pawnValidMoves.find(m => m.to === sq);
    if (matching) {
      performPawnMove(matching);
      return;
    }
    if (pawnState.board[sq] === 'w') {
      setPawnSelected(sq);
      playSelect();
    } else {
      setPawnSelected(null);
    }
  }, [pawnState, pawnAiThinking, pawnSelected, pawnValidMoves, performPawnMove]);

  const handlePawnHint = useCallback(() => {
    if (pawnState.winner || pawnAiThinking || pawnState.turn !== 'w') return;
    const hint = pickPawnWarsHint(pawnState);
    if (hint) {
      setPawnHint({ from: hint.from, to: hint.to });
      setPawnSelected(hint.from);
      setPawnMsg(`💡 Try pushing ${hint.from.toUpperCase()} → ${hint.to.toUpperCase()}!`);
    }
  }, [pawnState, pawnAiThinking]);

  const handlePawnUndo = useCallback(() => {
    if (pawnHistory.length === 0 || pawnAiThinking) return;
    // Undo 2 plies (AI + player) when possible so it lands back on White's turn.
    const dropCount = pawnHistory.length >= 2 && pawnState.turn === 'w' ? 2 : 1;
    const targetIdx = pawnHistory.length - dropCount;
    setPawnState(pawnHistory[targetIdx]);
    setPawnHistory(pawnHistory.slice(0, targetIdx));
    setPawnSelected(null);
    setPawnHint(null);
    setPawnMsg('↩️ Rewound! Pick another pawn move.');
  }, [pawnHistory, pawnAiThinking, pawnState.turn]);

  // ── Shared pointer drag handlers ──────────────────────
  const startDrag = useCallback((
    e: React.PointerEvent,
    from: string,
    pieceKey: string,
    canDrag: boolean
  ) => {
    if (!canDrag) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    updateDrag({
      from,
      pieceKey,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      active: false,
      isTouch: e.pointerType === 'touch',
      hoverSquare: null,
    });
  }, []);

  useEffect(() => {
    if (!drag) return;

    const getSquareAtPoint = (cx: number, cy: number): string | null => {
      const el = document.elementFromPoint(cx, cy) as HTMLElement | null;
      const sqEl = el?.closest('[data-mg-square]') as HTMLElement | null;
      return sqEl?.dataset.mgSquare || null;
    };

    const onMove = (ev: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      const dist = Math.hypot(ev.clientX - cur.startX, ev.clientY - cur.startY);
      const becameActive = !cur.active && dist > 6;
      if (becameActive) {
        if (game === 'stars') setStarSelected(true);
        else setPawnSelected(cur.from);
      }
      const active = cur.active || becameActive;
      updateDrag({
        ...cur,
        x: ev.clientX,
        y: ev.clientY,
        active,
        hoverSquare: active ? getSquareAtPoint(ev.clientX, ev.clientY) : null,
      });
    };

    const onUp = (ev: PointerEvent) => {
      const cur = dragRef.current;
      if (cur?.active) {
        suppressClickRef.current = true;
        setTimeout(() => { suppressClickRef.current = false; }, 60);
        const dropSq = getSquareAtPoint(ev.clientX, ev.clientY);
        if (dropSq && dropSq !== cur.from) {
          if (game === 'stars') {
            performStarMove(dropSq);
          } else {
            const mv = getPawnWarsMoves(pawnState, cur.from).find(m => m.to === dropSq);
            if (mv) performPawnMove(mv);
          }
        }
      }
      updateDrag(null);
    };

    const onCancel = () => updateDrag(null);

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, [drag !== null, game, performStarMove, performPawnMove, pawnState]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeArrow = game === 'stars' ? computeArrowCoords(starHint) : computeArrowCoords(pawnHint);

  return (
    <div className={styles.hub}>
      {/* Mode selector */}
      <div className={styles.modeBar} role="tablist" aria-label="Mini-game modes">
        <button
          id="btn-minigame-stars"
          type="button"
          role="tab"
          aria-selected={game === 'stars'}
          className={`${styles.modeCard} ${game === 'stars' ? styles.modeCardActive : ''}`}
          onClick={() => setGame('stars')}
        >
          <span className={styles.modeIcon}>⭐</span>
          <span className={styles.modeMeta}>
            <span className={styles.modeTitle}>Star Collector</span>
            <span className={styles.modeSub}>6 piece-movement puzzles</span>
          </span>
        </button>

        <button
          id="btn-minigame-pawns"
          type="button"
          role="tab"
          aria-selected={game === 'pawns'}
          className={`${styles.modeCard} ${game === 'pawns' ? styles.modeCardActive : ''}`}
          onClick={() => setGame('pawns')}
        >
          <span className={styles.modeIcon}>♟️</span>
          <span className={styles.modeMeta}>
            <span className={styles.modeTitle}>Pawn Wars</span>
            <span className={styles.modeSub}>8v8 race to rank 8</span>
          </span>
        </button>
      </div>

      {/* ── STAR COLLECTOR ─────────────────────────── */}
      {game === 'stars' && (
        <div className={styles.arena}>
          <div className={styles.boardCol}>
            <div className={styles.stageRow}>
              {STAR_STAGES.map((st, idx) => {
                const earned = progress.starBest[st.id] ?? 0;
                return (
                  <button
                    key={st.id}
                    id={`btn-star-stage-${idx + 1}`}
                    type="button"
                    className={`${styles.stagePill} ${idx === stageIdx ? styles.stagePillActive : ''} ${earned > 0 ? styles.stagePillDone : ''}`}
                    onClick={() => loadStarStage(idx)}
                  >
                    <span>{idx + 1}</span>
                    {earned > 0 && <span className={styles.stageStars}>{'★'.repeat(earned)}</span>}
                  </button>
                );
              })}
            </div>

            <div className={styles.boardContainer}>
              <div className={styles.board} role="grid" aria-label="Star Collector board">
                {RANKS.map((rank, ri) =>
                  FILES.map((file, fi) => {
                    const sq = `${file}${rank}`;
                    const isLight = (ri + fi) % 2 === 0;
                    const isPieceHere = starPos === sq;
                    const isBlocker = blockerSet.has(sq);
                    const hasStar = starSet.has(sq);
                    const isValid = starValidMoves.includes(sq);
                    const isDragOrigin = !!(drag?.active && drag.from === sq);
                    const isDropTarget = !!(drag?.active && drag.hoverSquare === sq && isValid);

                    return (
                      <div
                        key={sq}
                        id={`mg-star-${sq}`}
                        data-mg-square={sq}
                        className={[
                          styles.square,
                          isLight ? styles.light : styles.dark,
                          isPieceHere && starSelected ? styles.selected : '',
                          isDropTarget ? styles.dropTarget : '',
                        ].filter(Boolean).join(' ')}
                        onClick={() => handleStarSquareClick(sq)}
                        onPointerDown={(e) => startDrag(e, sq, `w${stage.piece}`, isPieceHere && starEarned === null)}
                        role="button"
                        aria-label={`${sq}${isPieceHere ? ` White ${stage.pieceName}` : hasStar ? ' Star' : isBlocker ? ' Wall' : ''}`}
                        tabIndex={0}
                        onKeyDown={(e) => e.key === 'Enter' && handleStarSquareClick(sq)}
                      >
                        {isValid && !hasStar && <div className={styles.validDot} />}
                        {isValid && hasStar && <div className={styles.captureRing} />}
                        {isBlocker && <span className={styles.blockerIcon} aria-hidden="true">🪨</span>}
                        {hasStar && !isPieceHere && <span className={styles.starIcon} aria-hidden="true">⭐</span>}
                        {isPieceHere && (
                          <span className={`${styles.piece} ${isDragOrigin ? styles.pieceDraggingOrigin : ''}`} aria-hidden="true">
                            <ChessPieceSvg piece={`w${stage.piece}`} className={styles.pieceSvg} />
                          </span>
                        )}
                        {fi === 0 && <span className={styles.cornerRank}>{rank}</span>}
                        {ri === 7 && <span className={styles.cornerFile}>{file.toUpperCase()}</span>}
                        {isValid && <span className={styles.validCoord}>{sq.toUpperCase()}</span>}
                      </div>
                    );
                  })
                )}
              </div>

              {activeArrow && (
                <svg className={styles.hintArrowSvg} viewBox="0 0 800 800" aria-hidden="true">
                  <line x1={activeArrow.x1} y1={activeArrow.y1} x2={activeArrow.shaftEndX} y2={activeArrow.shaftEndY} stroke="#fbbf24" strokeWidth="22" strokeLinecap="round" />
                  <polygon points={activeArrow.headPoints} fill="#fbbf24" stroke="#1a0f2e" strokeWidth="4" strokeLinejoin="round" />
                  <circle cx={activeArrow.x1} cy={activeArrow.y1} r="14" fill="#fde06a" stroke="#1a0f2e" strokeWidth="4" />
                </svg>
              )}

              {starEarned !== null && (
                <div className={styles.overlay}>
                  <div className={styles.overlayStars}>{'⭐'.repeat(starEarned)}</div>
                  <h3 className={styles.overlayTitle}>{stage.title} Clear!</h3>
                  <p className={styles.overlaySub}>Finished in {starMoves} moves (par {stage.parMoves}).</p>
                  <div className={styles.overlayBtns}>
                    {stageIdx < STAR_STAGES.length - 1 && (
                      <button
                        id="btn-star-next-stage"
                        type="button"
                        className="btn btn-gold btn-sm"
                        onClick={() => loadStarStage(stageIdx + 1)}
                      >
                        Next Stage →
                      </button>
                    )}
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => loadStarStage(stageIdx)}>
                      ↺ Replay
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <aside className={styles.sideCard}>
            <h3 className={styles.sideTitle}>Stage {stageIdx + 1}: {stage.title}</h3>
            <p className={styles.sideDesc}>{stage.description}</p>

            <div className={styles.statsRow}>
              <div className={styles.statBox}>
                <span className={styles.statVal}>{starMoves}</span>
                <span className={styles.statLbl}>Moves (Par {stage.parMoves})</span>
              </div>
              <div className={styles.statBox}>
                <span className={styles.statVal}>{remainingStars.length}</span>
                <span className={styles.statLbl}>Stars Left</span>
              </div>
            </div>

            <div className={styles.merlinBox}>
              🧙‍♂️ {starMsg || `Tap a glowing square — or drag your ${stage.pieceName} to grab every star!`}
            </div>

            <div className={styles.actionRow}>
              <button
                id="btn-star-hint"
                type="button"
                className={styles.actionBtn}
                onClick={handleStarHint}
                disabled={starEarned !== null}
              >
                💡 Hint
              </button>
              <button
                id="btn-star-reset"
                type="button"
                className={styles.actionBtn}
                onClick={() => loadStarStage(stageIdx)}
              >
                ↺ Reset
              </button>
            </div>
            <p className={styles.rewardNote}>🪙 First clear reward: {stage.reward} gold</p>
          </aside>
        </div>
      )}

      {/* ── PAWN WARS ──────────────────────────────── */}
      {game === 'pawns' && (
        <div className={styles.arena}>
          <div className={styles.boardCol}>
            <div className={styles.goalBanner}>🏁 Reach Rank 8 first, capture all pawns, or block Black!</div>

            <div className={styles.boardContainer}>
              <div className={styles.board} role="grid" aria-label="Pawn Wars board">
                {RANKS.map((rank, ri) =>
                  FILES.map((file, fi) => {
                    const sq = `${file}${rank}`;
                    const isLight = (ri + fi) % 2 === 0;
                    const color = pawnState.board[sq];
                    const matchingMove = pawnValidMoves.find(m => m.to === sq);
                    const isGoalRow = rank === '8';
                    const isLastMove = pawnState.lastMove?.from === sq || pawnState.lastMove?.to === sq;
                    const isDragOrigin = !!(drag?.active && drag.from === sq);
                    const isDropTarget = !!(drag?.active && drag.hoverSquare === sq && matchingMove);

                    return (
                      <div
                        key={sq}
                        id={`mg-pawn-${sq}`}
                        data-mg-square={sq}
                        className={[
                          styles.square,
                          isLight ? styles.light : styles.dark,
                          isGoalRow ? styles.goalSquare : '',
                          isLastMove ? styles.lastMove : '',
                          pawnSelected === sq ? styles.selected : '',
                          isDropTarget ? styles.dropTarget : '',
                        ].filter(Boolean).join(' ')}
                        onClick={() => handlePawnSquareClick(sq)}
                        onPointerDown={(e) => startDrag(e, sq, `${color}p`, color === 'w' && pawnState.turn === 'w' && !pawnState.winner && !pawnAiThinking)}
                        role="button"
                        aria-label={`${sq}${color ? ` ${color === 'w' ? 'White' : 'Black'} Pawn` : ''}`}
                        tabIndex={0}
                        onKeyDown={(e) => e.key === 'Enter' && handlePawnSquareClick(sq)}
                      >
                        {matchingMove && (
                          <div className={matchingMove.capture ? styles.captureRing : styles.validDot} />
                        )}
                        {color && (
                          <span className={`${styles.piece} ${isDragOrigin ? styles.pieceDraggingOrigin : ''}`} aria-hidden="true">
                            <ChessPieceSvg piece={`${color}p`} className={styles.pieceSvg} />
                          </span>
                        )}
                        {fi === 0 && <span className={styles.cornerRank}>{rank}</span>}
                        {ri === 7 && <span className={styles.cornerFile}>{file.toUpperCase()}</span>}
                        {matchingMove && <span className={styles.validCoord}>{sq.toUpperCase()}</span>}
                      </div>
                    );
                  })
                )}
              </div>

              {activeArrow && (
                <svg className={styles.hintArrowSvg} viewBox="0 0 800 800" aria-hidden="true">
                  <line x1={activeArrow.x1} y1={activeArrow.y1} x2={activeArrow.shaftEndX} y2={activeArrow.shaftEndY} stroke="#fbbf24" strokeWidth="22" strokeLinecap="round" />
                  <polygon points={activeArrow.headPoints} fill="#fbbf24" stroke="#1a0f2e" strokeWidth="4" strokeLinejoin="round" />
                  <circle cx={activeArrow.x1} cy={activeArrow.y1} r="14" fill="#fde06a" stroke="#1a0f2e" strokeWidth="4" />
                </svg>
              )}

              {pawnState.winner && (
                <div className={styles.overlay}>
                  <div className={styles.overlayStars}>{pawnState.winner === 'w' ? '🏆' : '😔'}</div>
                  <h3 className={styles.overlayTitle}>{pawnState.winner === 'w' ? 'You Won!' : 'Black Wins!'}</h3>
                  <p className={styles.overlaySub}>
                    {pawnState.winReason === 'promotion'
                      ? 'A brave pawn crossed the finish line!'
                      : pawnState.winReason === 'captured_all'
                        ? 'Every enemy pawn was captured!'
                        : 'Total blockade — zero legal moves left!'}
                  </p>
                  <button
                    type="button"
                    className="btn btn-gold btn-sm"
                    onClick={() => resetPawnWars()}
                  >
                    ⚔️ Play Again
                  </button>
                </div>
              )}
            </div>
          </div>

          <aside className={styles.sideCard}>
            <h3 className={styles.sideTitle}>♟️ Pawn Wars (8v8)</h3>
            <div className={styles.levelRow}>
              <button
                id="btn-pawnwars-easy"
                type="button"
                className={`${styles.levelBtn} ${pawnLevel === 'easy' ? styles.levelBtnActive : ''}`}
                onClick={() => resetPawnWars('easy')}
              >
                👺 Goblin Pawns
              </button>
              <button
                id="btn-pawnwars-smart"
                type="button"
                className={`${styles.levelBtn} ${pawnLevel === 'smart' ? styles.levelBtnActive : ''}`}
                onClick={() => resetPawnWars('smart')}
              >
                🤖 Tactical Pawns
              </button>
            </div>

            <div className={styles.statsRow}>
              <div className={styles.statBox}>
                <span className={styles.statVal}>♔ {whiteCount}</span>
                <span className={styles.statLbl}>Your Pawns</span>
              </div>
              <div className={styles.statBox}>
                <span className={styles.statVal}>♚ {blackCount}</span>
                <span className={styles.statLbl}>Enemy Pawns</span>
              </div>
            </div>

            <div className={styles.merlinBox}>
              🧙‍♂️ {pawnMsg || 'Pawns move straight (2 steps on first move!) and capture diagonally. Race to rank 8!'}
            </div>

            <div className={styles.actionRow}>
              <button
                id="btn-pawnwars-hint"
                type="button"
                className={styles.actionBtn}
                onClick={handlePawnHint}
                disabled={!!pawnState.winner || pawnAiThinking || pawnState.turn !== 'w'}
              >
                💡 Hint
              </button>
              <button
                id="btn-pawnwars-undo"
                type="button"
                className={styles.actionBtn}
                onClick={handlePawnUndo}
                disabled={pawnHistory.length === 0 || pawnAiThinking}
              >
                ↩️ Undo
              </button>
              <button
                id="btn-pawnwars-new"
                type="button"
                className={styles.actionBtn}
                onClick={() => resetPawnWars()}
              >
                ⚔️ New
              </button>
            </div>
            <p className={styles.rewardNote}>
              🪙 First win reward: {pawnLevel === 'smart' ? 60 : 40} gold
            </p>
          </aside>
        </div>
      )}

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

      {toast && (
        <button type="button" className={styles.toast} onClick={() => setToast(null)}>
          {toast}
        </button>
      )}
    </div>
  );
}
