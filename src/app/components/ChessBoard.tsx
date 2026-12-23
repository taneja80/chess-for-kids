'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Move, Square } from 'chess.js';
import { motion } from 'framer-motion';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../../lib/gameStore';
import { calculateTerritory } from '../../lib/territory';
import ChessPieceSvg from './ChessPieceSvg';
import styles from './ChessBoard.module.css';

const PIECE_NAMES: Record<string, string> = {
  k: 'King', q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight', p: 'Pawn',
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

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

export default function ChessBoard() {
  const {
    chess,
    fen,
    selectedSquare,
    validMoves,
    lastMove,
    playerColor,
    aiThinking,
    selectSquare,
    makeMove,
    currentTheme,
    showHeatmap,
    showShields,
    showDangerAlerts,
    showCoords,
    hintArrow,
    lastMoveQuality,
    lastMoveQualityAt,
  } = useGameStore(
    useShallow((s) => ({
      chess: s.chess,
      fen: s.fen,
      selectedSquare: s.selectedSquare,
      validMoves: s.validMoves,
      lastMove: s.lastMove,
      playerColor: s.playerColor,
      aiThinking: s.aiThinking,
      selectSquare: s.selectSquare,
      makeMove: s.makeMove,
      currentTheme: s.currentTheme,
      showHeatmap: s.showHeatmap,
      showShields: s.showShields,
      showDangerAlerts: s.showDangerAlerts,
      showCoords: s.showCoords,
      hintArrow: s.hintArrow,
      lastMoveQuality: s.lastMoveQuality,
      lastMoveQualityAt: s.lastMoveQualityAt,
    }))
  );

  // Flip board if playing as black
  const displayRanks = useMemo(
    () => (playerColor === 'b' ? [...RANKS].reverse() : RANKS),
    [playerColor]
  );
  const displayFiles = useMemo(
    () => (playerColor === 'b' ? [...FILES].reverse() : FILES),
    [playerColor]
  );

  // Pointer-based drag-and-drop state (coexists cleanly with click-to-move)
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);

  const updateDrag = (next: DragState | null) => {
    dragRef.current = next;
    setDrag(next);
  };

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
        // Select the origin square so legal destinations light up while dragging.
        const st = useGameStore.getState();
        if (st.selectedSquare !== cur.from) {
          st.selectSquare(cur.from);
        }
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
        setTimeout(() => {
          suppressClickRef.current = false;
        }, 60);
        const dropSq = getSquareAtPoint(ev.clientX, ev.clientY);
        const st = useGameStore.getState();
        if (dropSq && dropSq !== cur.from && st.validMoves.includes(dropSq)) {
          makeMove(cur.from, dropSq);
        }
      }
      updateDrag(null);
    };

    const onPointerCancel = () => {
      updateDrag(null);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
    };
  }, [drag !== null, makeMove]); // eslint-disable-line react-hooks/exhaustive-deps

  // Compute the slide offset (in board-cell percentages) for the piece on `lastMove.to`.
  const slideOffset = useMemo(() => {
    if (!lastMove) return null;
    const fromFileIdx = displayFiles.indexOf(lastMove.from[0]);
    const fromRankIdx = displayRanks.indexOf(lastMove.from[1]);
    const toFileIdx = displayFiles.indexOf(lastMove.to[0]);
    const toRankIdx = displayRanks.indexOf(lastMove.to[1]);
    if (fromFileIdx < 0 || toFileIdx < 0 || fromRankIdx < 0 || toRankIdx < 0) return null;
    return {
      x: `${(fromFileIdx - toFileIdx) * 100}%`,
      y: `${(fromRankIdx - toRankIdx) * 100}%`,
    };
  }, [lastMove, displayFiles, displayRanks]);

  // Compute coordinates for Merlin's golden hint arrow (800x800 viewBox).
  const arrowCoords = useMemo(() => {
    if (!hintArrow) return null;
    const f1 = displayFiles.indexOf(hintArrow.from[0]);
    const r1 = displayRanks.indexOf(hintArrow.from[1]);
    const f2 = displayFiles.indexOf(hintArrow.to[0]);
    const r2 = displayRanks.indexOf(hintArrow.to[1]);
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
  }, [hintArrow, displayFiles, displayRanks]);

  // Calculate territory control whenever FEN changes (chess.js mutates in place).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const territory = useMemo(() => calculateTerritory(chess), [fen]);

  // Identify castling destination squares when the player's King is selected.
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

  const handleSquareClick = useCallback(
    (square: Square) => {
      if (suppressClickRef.current) return;
      if (aiThinking) return;
      if (chess.turn() !== playerColor) return;
      selectSquare(square);
    },
    [aiThinking, chess, playerColor, selectSquare]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent, square: Square, pieceKey: string | null, pieceColor: 'w' | 'b' | undefined) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (!pieceKey || pieceColor !== playerColor) return;
      if (aiThinking || chess.turn() !== playerColor) return;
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
    },
    [aiThinking, chess, playerColor]
  );

  return (
    <div className={styles.boardWrapper} aria-label="Chess board" data-board-theme={currentTheme}>
      <div className={styles.boardContainer}>
        <div className={styles.board}>
          {displayRanks.map((rank, ri) =>
            displayFiles.map((file, fi) => {
              const square = `${file}${rank}` as Square;
              const isLight = (ri + fi) % 2 === 0;
              const piece = chess.get(square);
              const isSelected = selectedSquare === square;
              const isValidMove = validMoves.includes(square);
              const isLastMoveFrom = lastMove?.from === square;
              const isLastMoveTo = lastMove?.to === square;
              const isInCheck = chess.isCheck() && piece?.type === 'k' && piece?.color === chess.turn();
              const isDragOrigin = !!(drag?.active && drag.from === square);
              const isDropTarget = !!(drag?.active && drag.hoverSquare === square && isValidMove);

              const squareClasses = [
                styles.square,
                isLight ? styles.light : styles.dark,
                isSelected ? styles.selected : '',
                isLastMoveFrom || isLastMoveTo ? styles.lastMove : '',
                isInCheck ? styles.inCheck : '',
                isDropTarget ? styles.dropTarget : '',
              ].filter(Boolean).join(' ');

              const pieceKey = piece ? `${piece.color}${piece.type}` : null;

              // Compute control for heatmap
              let controlClass = '';
              const sqControl = territory[square];
              if (sqControl) {
                const friendlyControls = playerColor === 'w' ? sqControl.whiteControls : sqControl.blackControls;
                const opponentControls = playerColor === 'w' ? sqControl.blackControls : sqControl.whiteControls;

                if (friendlyControls > opponentControls) {
                  controlClass = styles.controlFriendly;
                } else if (opponentControls > friendlyControls) {
                  controlClass = styles.controlOpponent;
                } else if (friendlyControls > 0 && friendlyControls === opponentControls) {
                  controlClass = styles.controlContested;
                }
              }

              // Piece protection/threat overlays (Shields opt-in; Danger crosshairs on hanging pieces ON by default)
              let hasShield = false;
              let hasCrosshair = false;
              if (piece && piece.color === playerColor && sqControl) {
                const friendlyControls = playerColor === 'w' ? sqControl.whiteControls : sqControl.blackControls;
                const opponentControls = playerColor === 'w' ? sqControl.blackControls : sqControl.whiteControls;

                if (showShields && friendlyControls > 0) {
                  hasShield = true;
                }
                if (showDangerAlerts && opponentControls > 0 && friendlyControls === 0) {
                  hasCrosshair = true;
                }
              }

              return (
                <div
                  key={square}
                  id={`square-${square}`}
                  data-square={square}
                  className={squareClasses}
                  onClick={() => handleSquareClick(square)}
                  onPointerDown={(e) => handlePointerDown(e, square, pieceKey, piece?.color)}
                  role="button"
                  aria-label={`${square}${piece ? ` ${PIECE_NAMES[piece.type]} ${piece.color === 'w' ? 'white' : 'black'}` : ''}`}
                  tabIndex={0}
                  onKeyDown={e => e.key === 'Enter' && handleSquareClick(square)}
                >
                  {/* Heatmap overlay */}
                  {showHeatmap && controlClass && (
                    <div className={`${styles.heatmapOverlay} ${controlClass}`} aria-hidden="true" />
                  )}

                  {/* Valid move indicator (golden castle icon for legal castling destinations) */}
                  {isValidMove && (
                    castlingSquares.has(square) ? (
                      <div
                        className={styles.castleTarget}
                        title="Castle! Move King 2 squares — Rook jumps over"
                      >
                        🏰
                      </div>
                    ) : (
                      <div className={piece ? styles.captureRing : styles.validDot} />
                    )
                  )}

                  {/* Chess piece (crisp Staunton SVG) */}
                  {pieceKey && (
                    <motion.span
                      key={isLastMoveTo ? `${square}-${pieceKey}-${lastMoveQualityAt}` : `${square}-${pieceKey}`}
                      className={[
                        styles.piece,
                        isSelected ? styles.pieceSelected : '',
                        isDragOrigin ? styles.pieceDraggingOrigin : '',
                        aiThinking && piece?.color !== playerColor ? styles.pieceAi : '',
                      ].filter(Boolean).join(' ')}
                      aria-hidden="true"
                      initial={isLastMoveTo && slideOffset ? slideOffset : false}
                      animate={{ x: 0, y: 0 }}
                      transition={{ type: 'spring', stiffness: 380, damping: 30, mass: 0.6 }}
                    >
                      {hasShield && <div className={styles.pieceShield} title="Protected by a friendly piece" />}
                      {hasCrosshair && <div className={styles.pieceCrosshair} title="Hanging piece — undefended and under attack!" />}
                      <ChessPieceSvg piece={pieceKey} className={styles.pieceSvg} />
                    </motion.span>
                  )}

                  {/* Move-quality badge — floats above the destination square */}
                  {isLastMoveTo && lastMoveQuality && (
                    <motion.div
                      key={`mq-${lastMoveQualityAt}`}
                      className={styles.qualityBadge}
                      style={{ backgroundColor: lastMoveQuality.color, color: '#1a0f2e' }}
                      initial={{ opacity: 0, y: 8, scale: 0.7 }}
                      animate={{ opacity: 1, y: -34, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3, ease: 'easeOut' }}
                    >
                      <span className={styles.qualityIcon}>{lastMoveQuality.icon}</span>
                      <span className={styles.qualityLabel}>{lastMoveQuality.label}</span>
                    </motion.div>
                  )}

                  {/* Corner labels inside edge squares */}
                  {fi === 0 && (
                    <span className={styles.cornerRank}>{rank}</span>
                  )}
                  {ri === 7 && (
                    <span className={styles.cornerFile}>{file.toUpperCase()}</span>
                  )}

                  {/* Beginner coordinate pointer on legal target squares */}
                  {isValidMove && (
                    <span className={styles.validCoord} aria-hidden="true">
                      {square.toUpperCase()}
                    </span>
                  )}

                  {/* All-64 coordinate overlay when Coords toggle is active */}
                  {showCoords && !isValidMove && (
                    <span className={styles.allCoord} aria-hidden="true">
                      {square.toUpperCase()}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Merlin's Hint Arrow overlay */}
        {arrowCoords && (
          <svg
            className={styles.hintArrowSvg}
            viewBox="0 0 800 800"
            aria-hidden="true"
          >
            <line
              x1={arrowCoords.x1}
              y1={arrowCoords.y1}
              x2={arrowCoords.shaftEndX}
              y2={arrowCoords.shaftEndY}
              stroke="#fbbf24"
              strokeWidth="22"
              strokeLinecap="round"
              strokeOpacity="0.88"
            />
            <polygon
              points={arrowCoords.headPoints}
              fill="#fbbf24"
              fillOpacity="0.95"
              stroke="#1a0f2e"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <circle cx={arrowCoords.x1} cy={arrowCoords.y1} r="14" fill="#fde06a" stroke="#1a0f2e" strokeWidth="4" />
          </svg>
        )}

        {/* AI Thinking overlay */}
        {aiThinking && (
          <div className={styles.aiOverlay}>
            <div className={styles.aiThinkingBubble}>
              <span className={styles.aiSpinner}>🧙‍♂️</span>
              <span>Wizard is thinking…</span>
            </div>
          </div>
        )}
      </div>

      {/* Floating piece while dragging (+ live coordinate badge) */}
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
