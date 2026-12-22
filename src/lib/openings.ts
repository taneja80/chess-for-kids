/**
 * Famous chess opening "stories" — 10 guided lessons for both White (6) and Black (4).
 * When `side === 'w'`, the player moves first. When `side === 'b'`, the board flips
 * to Black's view and the wizard auto-plays White's first book move.
 */

export interface OpeningStep {
  /** The expected move in Standard Algebraic Notation (SAN). */
  san: string;
  /** Whose move this step represents. */
  color: 'w' | 'b';
  /** Kid-friendly explanation shown by the wizard AFTER the move is played. */
  commentary: string;
  /** Optional emoji to lead the commentary. */
  icon?: string;
}

export interface Opening {
  id: string;
  name: string;
  /** Which color the student plays in this lesson. */
  side: 'w' | 'b';
  description: string;
  reward: number;
  era: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  steps: OpeningStep[];
}

export const OPENINGS: Opening[] = [
  // ── WHITE OPENINGS (6) ──────────────────────────────────────────────

  // 1. ITALIAN GAME
  {
    id: 'italian',
    name: 'Italian Game (Giuoco Piano)',
    side: 'w',
    description: 'Every beginner\'s classic weapon! Bring out your Knight and Bishop fast and aim straight at Black\'s weak F7 square.',
    reward: 80,
    era: 'Renaissance Italy',
    difficulty: 'beginner',
    steps: [
      { san: 'e4',  color: 'w', icon: '👑', commentary: 'Push the King\'s pawn to E4! Claim the center and open lanes for your Bishop and Queen.' },
      { san: 'e5',  color: 'b', icon: '🛡️', commentary: 'Black mirrors with E5 — also claiming the center. The battle begins!' },
      { san: 'Nf3', color: 'w', icon: '🐴', commentary: 'Knight to F3! Knights before bishops — it attacks Black\'s pawn on E5.' },
      { san: 'Nc6', color: 'b', icon: '🐴', commentary: 'Black defends E5 with their own Knight. Classic development.' },
      { san: 'Bc4', color: 'w', icon: '⛪', commentary: 'The Italian Bishop lands on C4! It targets F7 — defended only by Black\'s King.' },
      { san: 'Bc5', color: 'b', icon: '⛪', commentary: 'Black copies the plan with Bc5. Both armies eye the center!' },
      { san: 'c3',  color: 'w', icon: '🧱', commentary: 'Pawn to C3 prepares a strong D4 center push while giving your Bishop a cozy retreat.' },
      { san: 'Nf6', color: 'b', icon: '🐴', commentary: 'Black brings out the second Knight, attacking E4. Ready to castle next!' },
    ],
  },

  // 2. LONDON SYSTEM
  {
    id: 'london',
    name: 'The London System',
    side: 'w',
    description: 'Super friendly and rock-solid! You build the same cozy pyramid almost every game — no tricky traps to memorize.',
    reward: 80,
    era: 'London, 1922',
    difficulty: 'beginner',
    steps: [
      { san: 'd4',  color: 'w', icon: '👸', commentary: 'Queen\'s pawn to D4! Safe, strong, and claims the center right away.' },
      { san: 'd5',  color: 'b', icon: '🛡️', commentary: 'Black meets you in the middle with D5.' },
      { san: 'Bf4', color: 'w', icon: '⛪', commentary: 'The London signature! Put your dark-squared Bishop on F4 BEFORE closing the door with E3.' },
      { san: 'Nf6', color: 'b', icon: '🐴', commentary: 'Black develops a Knight toward the center.' },
      { san: 'e3',  color: 'w', icon: '🏰', commentary: 'Pawn to E3 builds your strong stone pyramid and opens the path for your other Bishop.' },
      { san: 'e6',  color: 'b', icon: '🛡️', commentary: 'Black mirrors with a sturdy E6 pawn.' },
      { san: 'Nf3', color: 'w', icon: '🐴', commentary: 'Knight to F3 backs up D4 and keeps your King ready to castle safely.' },
      { san: 'c5',  color: 'b', icon: '⚔️', commentary: 'Black tries to chip at your center with C5 — stay calm and finish your pyramid with C3!' },
    ],
  },

  // 3. QUEEN'S GAMBIT
  {
    id: 'queens-gambit',
    name: 'The Queen\'s Gambit',
    side: 'w',
    description: 'The royal classic from "The Queen\'s Gambit"! Offer a side pawn to win massive control of the center.',
    reward: 100,
    era: 'Classical Chess',
    difficulty: 'beginner',
    steps: [
      { san: 'd4',  color: 'w', icon: '👸', commentary: 'Start strong with D4 — claiming central space safely.' },
      { san: 'd5',  color: 'b', icon: '🛡️', commentary: 'Black plants a pawn right opposite yours on D5.' },
      { san: 'c4',  color: 'w', icon: '🎁', commentary: 'THE GAMBIT! Offer your C4 pawn to distract Black\'s center pawn away from D5.' },
      { san: 'e6',  color: 'b', icon: '🛡️', commentary: 'Queen\'s Gambit Declined — Black politely says "No thanks" and guards D5.' },
      { san: 'Nc3', color: 'w', icon: '🐴', commentary: 'Knight to C3 piles extra pressure onto D5 while developing a piece.' },
      { san: 'Nf6', color: 'b', icon: '🐴', commentary: 'Black develops too — defending D5 and preparing to castle.' },
    ],
  },

  // 4. DANISH GAMBIT
  {
    id: 'danish-gambit',
    name: 'The Danish Gambit',
    side: 'w',
    description: 'Bold pirate chess! Sacrifice two pawns to unleash BOTH Bishops aiming straight at Black\'s King like twin lasers.',
    reward: 110,
    era: 'Denmark, 1860',
    difficulty: 'intermediate',
    steps: [
      { san: 'e4',   color: 'w', icon: '👑', commentary: 'Launch the attack with E4!' },
      { san: 'e5',   color: 'b', icon: '🛡️', commentary: 'Black meets you in the center with E5.' },
      { san: 'd4',   color: 'w', icon: '⚡', commentary: 'Strike D4 right away to blast open the center lines!' },
      { san: 'exd4', color: 'b', icon: '🍴', commentary: 'Black grabs the pawn on D4.' },
      { san: 'c3',   color: 'w', icon: '🎁', commentary: 'Offer a second pawn on C3! Speed and open diagonals are your treasure.' },
      { san: 'dxc3', color: 'b', icon: '🍴', commentary: 'Black takes the bait and captures on C3.' },
      { san: 'Bc4',  color: 'w', icon: '⛪', commentary: 'Bishop to C4! Aiming straight at F7 — ignoring the B2 pawn.' },
      { san: 'cxb2', color: 'b', icon: '🍴', commentary: 'Black gets greedy and takes on B2 too!' },
      { san: 'Bxb2', color: 'w', icon: '💥', commentary: 'BOOM! Recapture with the Bishop — BOTH Bishops now slice straight toward Black\'s King!' },
    ],
  },

  // 5. SMITH-MORRA GAMBIT
  {
    id: 'smith-morra',
    name: 'The Smith-Morra Gambit',
    side: 'w',
    description: 'A fearless trap-breaker against the Sicilian Defense! Trade one pawn for blazing-fast piece development.',
    reward: 110,
    era: 'USA, 1950s',
    difficulty: 'intermediate',
    steps: [
      { san: 'e4',   color: 'w', icon: '👑', commentary: 'Open with E4 and grab the center!' },
      { san: 'c5',   color: 'b', icon: '🌋', commentary: 'Black replies with the Sicilian C5 — fighting from the side.' },
      { san: 'd4',   color: 'w', icon: '⚡', commentary: 'Push D4 immediately to challenge Black\'s pawn.' },
      { san: 'cxd4', color: 'b', icon: '🍴', commentary: 'Black captures on D4.' },
      { san: 'c3',   color: 'w', icon: '🎁', commentary: 'The Smith-Morra Gambit! Offer the C3 pawn to bring your Knight out with speed.' },
      { san: 'dxc3', color: 'b', icon: '🍴', commentary: 'Black takes the pawn on C3.' },
      { san: 'Nxc3', color: 'w', icon: '🐴', commentary: 'Recapture with your Knight! You\'re behind one pawn, but way ahead in attacking pieces.' },
      { san: 'Nc6',  color: 'b', icon: '🐴', commentary: 'Black develops a Knight — now aim your Bishops and watch the open center!' },
    ],
  },

  // 6. RUY LOPEZ
  {
    id: 'ruy-lopez',
    name: 'The Ruy Lopez',
    side: 'w',
    description: 'The legendary "Spanish Game" invented 500 years ago. Put clever pressure on Black\'s Knight defending E5.',
    reward: 100,
    era: 'Spanish Court, 1561',
    difficulty: 'intermediate',
    steps: [
      { san: 'e4',  color: 'w', icon: '👑', commentary: 'Claim the center with E4.' },
      { san: 'e5',  color: 'b', icon: '🛡️', commentary: 'Black answers with E5.' },
      { san: 'Nf3', color: 'w', icon: '🐴', commentary: 'Knight to F3 attacks Black\'s E5 pawn.' },
      { san: 'Nc6', color: 'b', icon: '🐴', commentary: 'Black defends E5 with Nc6.' },
      { san: 'Bb5', color: 'w', icon: '⛪', commentary: 'The Spanish Bishop! Putting pressure on the Knight that guards E5.' },
      { san: 'a6',  color: 'b', icon: '♟️', commentary: 'Black asks "Where are you going, Bishop?" with A6.' },
      { san: 'Ba4', color: 'w', icon: '🏹', commentary: 'Tuck the Bishop safely back to A4 — keeping the pressure alive!' },
      { san: 'Nf6', color: 'b', icon: '🐴', commentary: 'Black develops the other Knight and attacks your E4 pawn.' },
    ],
  },

  // ── BLACK OPENINGS (4) ──────────────────────────────────────────────

  // 7. SCANDINAVIAN DEFENSE
  {
    id: 'scandinavian',
    name: 'Scandinavian Defense',
    side: 'b',
    description: 'Play as Black with Viking boldness! Attack White\'s E4 pawn on move 1 and get a super clear game plan.',
    reward: 90,
    era: 'Viking Age',
    difficulty: 'beginner',
    steps: [
      { san: 'e4',   color: 'w', icon: '👑', commentary: 'White opens with E4. Your turn to counter-punch as Black!' },
      { san: 'd5',   color: 'b', icon: '⚔️', commentary: 'Viking strike! Challenge E4 immediately on move 1.' },
      { san: 'exd5', color: 'w', icon: '🍴', commentary: 'White captures your pawn on D5.' },
      { san: 'Qxd5', color: 'b', icon: '👸', commentary: 'Bring your Queen out to grab the pawn back — bold and active!' },
      { san: 'Nc3',  color: 'w', icon: '🐴', commentary: 'White attacks your Queen with the Knight — stay cool!' },
      { san: 'Qa5',  color: 'b', icon: '🛡️', commentary: 'Tuck the Queen safely onto A5! She stays active and eyes the White King\'s side.' },
    ],
  },

  // 8. FRENCH DEFENSE
  {
    id: 'french',
    name: 'The French Defense',
    side: 'b',
    description: 'Play as Black and build a mighty fortress! Answer E4 with E6, then strike the center with D5.',
    reward: 90,
    era: 'Paris, 1834',
    difficulty: 'beginner',
    steps: [
      { san: 'e4',  color: 'w', icon: '👑', commentary: 'White claims the center with E4.' },
      { san: 'e6',  color: 'b', icon: '🛡️', commentary: 'Pawn to E6! You guard F7 and prepare a rock-solid D5 push.' },
      { san: 'd4',  color: 'w', icon: '⚡', commentary: 'White takes a second central square with D4.' },
      { san: 'd5',  color: 'b', icon: '⚔️', commentary: 'Strike back on D5! Your E6 pawn backs it up like a shield.' },
      { san: 'Nc3', color: 'w', icon: '🐴', commentary: 'White develops Nc3 to defend E4 and eye D5.' },
      { san: 'Nf6', color: 'b', icon: '🐴', commentary: 'Knight to F6 attacks E4! Solid fortress, active pieces.' },
    ],
  },

  // 9. CARO-KANN DEFENSE
  {
    id: 'caro-kann',
    name: 'The Caro-Kann Defense',
    side: 'b',
    description: 'Super reliable for Black! Like the French, but your light-squared Bishop gets to step outside the wall.',
    reward: 100,
    era: 'Vienna, 1886',
    difficulty: 'intermediate',
    steps: [
      { san: 'e4',   color: 'w', icon: '👑', commentary: 'White plays E4.' },
      { san: 'c6',   color: 'b', icon: '🧱', commentary: 'Pawn to C6! Keeps the path open for your light-squared Bishop.' },
      { san: 'd4',   color: 'w', icon: '⚡', commentary: 'White expands with D4.' },
      { san: 'd5',   color: 'b', icon: '⚔️', commentary: 'Challenge the center with D5 — supported by your C6 pawn!' },
      { san: 'Nc3',  color: 'w', icon: '🐴', commentary: 'White develops Nc3 to guard E4.' },
      { san: 'dxe4', color: 'b', icon: '🍴', commentary: 'Capture on E4 to open up the center.' },
      { san: 'Nxe4', color: 'w', icon: '🐴', commentary: 'White recaptures with the Knight.' },
      { san: 'Bf5',  color: 'b', icon: '⛪', commentary: 'Sweet! Bring your Bishop OUTSIDE to F5, attacking the Knight!' },
    ],
  },

  // 10. SICILIAN DEFENSE
  {
    id: 'sicilian',
    name: 'The Sicilian Defense',
    side: 'b',
    description: 'World champions\' sharpest answer as Black! Fight the center from the flank and launch big counterattacks.',
    reward: 120,
    era: 'Sicily, 1594',
    difficulty: 'advanced',
    steps: [
      { san: 'e4',   color: 'w', icon: '👑', commentary: 'White opens with E4.' },
      { san: 'c5',   color: 'b', icon: '🌋', commentary: 'The Sicilian! Attack White\'s D4 square from the side with C5.' },
      { san: 'Nf3',  color: 'w', icon: '🐴', commentary: 'White develops Nf3, gearing up to break open the center.' },
      { san: 'd6',   color: 'b', icon: '🛡️', commentary: 'Pawn to D6 guards E5 and prepares to bring out your pieces.' },
      { san: 'd4',   color: 'w', icon: '⚡', commentary: 'White plays the Open Sicilian — challenging C5 directly.' },
      { san: 'cxd4', color: 'b', icon: '🍴', commentary: 'Trade your side pawn for White\'s center pawn — great deal!' },
      { san: 'Nxd4', color: 'w', icon: '🐴', commentary: 'White recaptures with the Knight.' },
      { san: 'Nf6',  color: 'b', icon: '🐴', commentary: 'Knight to F6 attacks E4 with tempo! Fighting chess at its best.' },
    ],
  },
];

export function getOpening(id: string): Opening | undefined {
  return OPENINGS.find(o => o.id === id);
}
