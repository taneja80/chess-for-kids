# Approach B — UX Redesign & Beginner RPG Campaign (Design Spec)

**Date:** 2026-12-22  
**Target Audience:** 10–11-year-old brand-new chess beginners, playing **solo first** (with multiplayer tucked cleanly behind a header button until friends join).

## Intent & Goals
1. Make `/game` calm, uncluttered, and **zero-scroll on desktop (`1280×800`)**, with the chessboard and Merlin front-and-center.
2. Replace chess jargon and competing navigation tabs with a clear 4-tab structure and a numbered beginner **Academy** ladder.
3. Upgrade board feel to modern standards: crisp high-contrast **SVG Staunton pieces**, **pointer-based drag-and-drop + click-to-move**, and an on-demand **Merlin Hint Arrow**.
4. Smooth the Stockfish AI progression so Day 1 is fun and winnable while deeper levels reward growing skill.

## Non-Goals / Anti-Goals
- No babyish or patronizing tone — retain the medieval fantasy RPG aesthetic (`Chess Kingdom — Medieval Chess Academy`).
- No multiplayer CTA dominating the solo screen.
- No unexplained visual noise on Move 0 (e.g., 13 pulsing yellow shield rings).
- No walls of text blocking kids from touching the board (addressed further in Phase 2).

## Design Calls Made
- **Branding:** `Chess Kingdom` (with `Medieval Chess Academy` subtitle) across `/` and `/game`.
- **Merlin's Vision Defaults:** `Danger Alerts` (red crosshair on hanging pieces) **ON** by default; `Territory Map` and `Defended Shields` **OFF** by default, paired with a compact 1-line legend.
- **Merlin Hints:** Unlimited 1-click hints in solo play (`vs-ai` / `endgame`) using Stockfish at depth 6 (`skillLevel: 20, moveTime: 400ms`) with a smart heuristic fallback.
- **Boss Ladder (Phase 2):** Soft-guided progression (recommended next boss highlighted + Defeated crown, all levels selectable).

## Smoothed Stockfish Difficulty Curve
| Level | Setting | Approx. Feel |
|---|---|---|
| Squire | Random legal moves | ~300–400 Elo — winnable on Day 1 |
| Knight | `depth: 2, skillLevel: 1, moveTime: 300ms` | ~750 Elo — purposeful play, still misses tactics |
| Bishop | `depth: 5, skillLevel: 6, moveTime: 700ms` | ~1250 Elo — solid intermediate tactician |
| King | `depth: 12, skillLevel: 18, moveTime: 1600ms` | ~2100+ Elo — fierce final boss |

*Hint Engine:* `depth: 6, skillLevel: 20, moveTime: 400ms` — strong, fast, safe recommendations that explain *why* in plain English.

## Phases
- **Phase 1 (this pass):** Decluttered 4-tab layout (`Play`, `Academy`, `Shop`, `Trophy Room`), Multiplayer & Saved Games header modals, zero-scroll Battle Arena, crisp SVG pieces, drag-and-drop, Merlin Hint Arrow + persistent coach message, Vision toggles + legend, floating badge unlock toast, unified 4-step `AcademyHub`, consistent `Chess Kingdom` branding, and smoothed Stockfish scaling.
- **Phase 2 (next pass):** Board-first bite-sized Tutorial lessons (short Merlin tips + 2–3 mini-challenges per piece), starter mini-games (*Pawn Wars*, *Star Collector*), and Named Boss Battles (*Goblin Scout → Sir Clanks → Lady Frost → Shadow King*).
