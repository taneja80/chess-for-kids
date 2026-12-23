/**
 * Board-first, bite-sized tutorial lessons for Chess Kingdom (13 lessons × 2 challenges = 26).
 * Preserves the exact 13-lesson order so existing `chess_kids_tutorial_done` localStorage indices stay valid.
 */

export interface TutorialChallenge {
  id: string;
  mode: 'click_sequence' | 'move_piece' | 'checkmate';
  fen: string;
  instruction: string;
  /** Ordered target squares to click (click_sequence) or land on / capture (move_piece / checkmate). */
  targets: string[];
  /** Optional origin square for the first golden hint arrow. */
  hintFrom?: string;
}

export interface TutorialLesson {
  id: string;
  icon: string;
  title: string;
  subtitle: string;
  color: string;
  /** Crisp 1–2 sentence core rule shown immediately beside the board. */
  merlinTip: string;
  /** 3 concise scannable facts shown above the fold. */
  quickFacts: string[];
  /** Optional collapsible lore, detailed rules, tables & fun facts. */
  deepDive: string;
  challenges: TutorialChallenge[];
}

export const TUTORIAL_LESSONS: TutorialLesson[] = [
  {
    id: 'board',
    icon: '🏰',
    title: 'The Kingdom (Board)',
    subtitle: 'Learn the battlefield',
    color: '#fbbf24',
    merlinTip: 'Every square has a secret address: its column letter (A–H) plus its row number (1–8) — just like E4!',
    quickFacts: [
      '64 squares: 8 ranks (rows) × 8 files (columns)',
      'Light on right! Bottom-right corner is always light',
      'White starts on ranks 1–2 · Black on ranks 7–8',
    ],
    deepDive: `👑 **The Layout**
- **Ranks** are rows numbered **1 to 8** from White's side to Black's side
- **Files** are columns labeled **A to H** from left to right

📍 **Square Names (Chess Notation)**
Every square is named File + Rank — like **E4**, **A1**, or **H8**. Think of it like a treasure map grid: "E" tells you the column, "4" tells you the row.

🧠 **Did you know?** There are more possible chess games than atoms in the observable universe. Every game you play is a brand-new adventure!`,
    challenges: [
      {
        id: 'board-1',
        mode: 'click_sequence',
        fen: 'k7/8/8/8/8/8/8/7K w - - 0 1',
        instruction: 'Find the magic coordinates! Tap E4, then D5, then F3.',
        targets: ['e4', 'd5', 'f3'],
      },
      {
        id: 'board-2',
        mode: 'click_sequence',
        fen: 'k7/8/8/8/8/8/8/7K w - - 0 1',
        instruction: 'Mark the Royal Center! Tap D4, E4, D5, and E5.',
        targets: ['d4', 'e4', 'd5', 'e5'],
      },
    ],
  },
  {
    id: 'king',
    icon: '♔',
    title: 'The King',
    subtitle: 'Protect the royal family!',
    color: '#fbbf24',
    merlinTip: 'The King moves 1 square in any direction — and can never step onto a square attacked by the enemy!',
    quickFacts: [
      'Value: ∞ (priceless — losing him ends the game)',
      'Moves: 1 square straight or diagonal',
      'Cannot walk into check or stay in check',
    ],
    deepDive: `⚠️ **Check & Forbidden Squares**
When an enemy piece attacks your King, that's **check**. You must escape immediately — move the King, block the attack, or capture the attacker.

🏰 **Secret Trick: Castling**
Once per game, the King can team up with a Rook to leap 2 squares into safety. You'll practice that in Lesson 9!

🧠 **Did you know?** Centuries ago, the King was allowed to jump two squares in one go — that's where modern castling came from!`,
    challenges: [
      {
        id: 'king-1',
        mode: 'move_piece',
        fen: 'k7/8/8/8/8/8/r7/4K3 w - - 0 1',
        instruction: 'The Rook guards rank 2! Step your King safely to F1.',
        targets: ['f1'],
        hintFrom: 'e1',
      },
      {
        id: 'king-2',
        mode: 'move_piece',
        fen: 'k7/8/8/4p3/4K3/8/8/8 w - - 0 1',
        instruction: 'Capture the undefended pawn on E5 with your King!',
        targets: ['e5'],
        hintFrom: 'e4',
      },
    ],
  },
  {
    id: 'queen',
    icon: '♕',
    title: 'The Queen',
    subtitle: 'The most powerful piece!',
    color: '#a78bfa',
    merlinTip: 'Her Majesty combines a Rook and a Bishop — sliding straight OR diagonally as far as the path is clear!',
    quickFacts: [
      'Value: 9 points (strongest attacker)',
      'Moves: Any straight or diagonal line',
      'Develop Knights & Bishops before rushing her out',
    ],
    deepDive: `💜 **Power of Two-in-One**
From the center of an empty board, the Queen controls up to **27 squares** at once!

🛡️ **Don't Rush Her!**
Beginners often bring the Queen out on move 2, only to watch enemy Knights and Bishops chase her around. Protect her value (9 points) and unleash her when your army is ready.

🐉 **Bonus Badge:** Capturing the enemy Queen in a real battle earns **Dragon Slayer** 🐉!

🧠 **Did you know?** Before ~1475, the Queen could only move ONE square diagonally. When her modern powers were added, people called it "Queen's Chess"!`,
    challenges: [
      {
        id: 'queen-1',
        mode: 'move_piece',
        fen: '7k/3p4/8/8/3Q2p1/8/8/K7 w - - 0 1',
        instruction: 'Capture the pawn on D7 straight ahead, then glide diagonally to G4!',
        targets: ['d7', 'g4'],
        hintFrom: 'd4',
      },
      {
        id: 'queen-2',
        mode: 'move_piece',
        fen: '7k/8/p4p2/8/8/8/8/Q6K w - - 0 1',
        instruction: 'Storm up to capture A6, then sweep across the rank to F6!',
        targets: ['a6', 'f6'],
        hintFrom: 'a1',
      },
    ],
  },
  {
    id: 'rook',
    icon: '♖',
    title: 'The Rook',
    subtitle: 'The castle on wheels!',
    color: '#2dd4bf',
    merlinTip: 'Rooks zoom in straight lines — up, down, left, or right — like trains on a railroad. No diagonals!',
    quickFacts: [
      'Value: 5 points (major piece)',
      'Moves: Horizontal & vertical lines only',
      'Put Rooks on open files (no pawns in the way)',
    ],
    deepDive: `👯 **The Rook Buddy System**
Two Rooks defending each other on the same rank or file are called **"connected Rooks"** — together they're worth 10 points (stronger than a Queen!).

🏰 **Castling Partner**
Your Rook also teams up with the King to build a castle fortress early in the game.

🧠 **Did you know?** "Rook" comes from the Persian word *rukh*, meaning war chariot — not a stone tower!`,
    challenges: [
      {
        id: 'rook-1',
        mode: 'move_piece',
        fen: '4k3/p6p/8/8/8/8/8/R6K w - - 0 1',
        instruction: 'Slide straight up to capture A7, then sweep right to capture H7!',
        targets: ['a7', 'h7'],
        hintFrom: 'a1',
      },
      {
        id: 'rook-2',
        mode: 'move_piece',
        fen: '7k/8/8/8/4p3/8/P7/R6K w - - 0 1',
        instruction: 'Your own pawn blocks the A-file! Slide right to E1, then blast up to E4!',
        targets: ['e1', 'e4'],
        hintFrom: 'a1',
      },
    ],
  },
  {
    id: 'bishop',
    icon: '♗',
    title: 'The Bishop',
    subtitle: 'The diagonal master!',
    color: '#f87171',
    merlinTip: 'Bishops glide smoothly on diagonals — and stay loyal to their starting square color for the entire game!',
    quickFacts: [
      'Value: 3 points (minor piece)',
      'Moves: Diagonals only, any clear distance',
      'Light-square & dark-square Bishops make a great pair',
    ],
    deepDive: `🎨 **One Color Forever**
Your light-squared Bishop can **never** touch a dark square, and vice versa. Keep both Bishops alive in open games so you control all 64 squares!

🧠 **Did you know?** In French chess the Bishop is called *fou* ("the jester"), and in Russian it's *слон* ("the elephant")!`,
    challenges: [
      {
        id: 'bishop-1',
        mode: 'move_piece',
        fen: 'k7/2p5/8/8/5p2/8/8/2B4K w - - 0 1',
        instruction: 'Swoosh along the dark diagonals! Capture F4 first, then C7!',
        targets: ['f4', 'c7'],
        hintFrom: 'c1',
      },
      {
        id: 'bishop-2',
        mode: 'move_piece',
        fen: 'k7/3p4/8/1p6/8/8/8/5B1K w - - 0 1',
        instruction: 'Your light-squared Bishop strikes! Capture B5, then D7!',
        targets: ['b5', 'd7'],
        hintFrom: 'f1',
      },
    ],
  },
  {
    id: 'knight',
    icon: '♘',
    title: 'The Knight',
    subtitle: 'The tricky jumper!',
    color: '#4ade80',
    merlinTip: 'Knights move in an L-shape (2 squares + 1 square sideways) and are the ONLY piece that can jump over others!',
    quickFacts: [
      'Value: 3 points (minor piece)',
      'Moves: L-shape; jumps over friend & foe',
      'Switches square color every single jump',
    ],
    deepDive: `📐 **A Knight on the Rim is Dim!**
On the edge of the board, a Knight reaches only 4 squares. In the center, it controls up to **8 squares** — twice as strong!

🏔️ **Crowded-Board Champion**
Because Knights hop straight over pawn walls, bring them into battle early before your Bishops.

🧠 **Did you know?** The Knight's L-shape jump hasn't changed in over 1,500 years — ancient Indian *chaturanga* used the exact same move!`,
    challenges: [
      {
        id: 'knight-1',
        mode: 'move_piece',
        fen: 'k7/8/8/8/8/8/8/6NK w - - 0 1',
        instruction: 'Hop your Knight to F3, then leap to the center square E5!',
        targets: ['f3', 'e5'],
        hintFrom: 'g1',
      },
      {
        id: 'knight-2',
        mode: 'move_piece',
        fen: 'k7/8/8/3p4/8/2p5/PPP5/1N5K w - - 0 1',
        instruction: 'Leap RIGHT OVER your pawn wall! Capture C3, then jump to D5!',
        targets: ['c3', 'd5'],
        hintFrom: 'b1',
      },
    ],
  },
  {
    id: 'pawn',
    icon: '♙',
    title: 'The Pawn',
    subtitle: 'Little heroes with big dreams!',
    color: '#94a3b8',
    merlinTip: 'Pawns march straight forward (1 square — or 2 on their first move), capture diagonally, and promote when they reach rank 8!',
    quickFacts: [
      'Value: 1 point (can promote into a Queen!)',
      'Move = straight ahead · Capture = diagonally ahead',
      'Never moves backward — every step matters',
    ],
    deepDive: `✨ **The Promotion Miracle**
Reach the enemy's back rank (rank 8 for White, rank 1 for Black) and your pawn transforms into a **Queen** (or Rook, Bishop, or Knight)! You can even have **multiple Queens** at once.

⚡ **En Passant ("In Passing")**
If an enemy pawn zooms 2 squares right past your pawn, you may capture it diagonally on the very next move as if it moved 1 square. Our game handles this automatically!

🧠 **Did you know?** French master Philidor wrote 250+ years ago: *"Pawns are the soul of chess!"*`,
    challenges: [
      {
        id: 'pawn-1',
        mode: 'move_piece',
        fen: 'k7/8/8/8/8/8/4P3/7K w - - 0 1',
        instruction: 'First move superpower! Leap your pawn 2 squares forward to E4.',
        targets: ['e4'],
        hintFrom: 'e2',
      },
      {
        id: 'pawn-2',
        mode: 'move_piece',
        fen: 'k7/2p5/3P4/8/8/8/8/7K w - - 0 1',
        instruction: 'Capture diagonally on C7, then march to C8 to promote into a Queen!',
        targets: ['c7', 'c8'],
        hintFrom: 'd6',
      },
    ],
  },
  {
    id: 'values',
    icon: '💰',
    title: 'Piece Values & Trading',
    subtitle: 'Know what each piece is worth!',
    color: '#fbbf24',
    merlinTip: 'Count points before trading! Win free ("hanging") pieces and avoid trading your Queen (9) for a smaller piece.',
    quickFacts: [
      'Pawn 1 · Knight 3 · Bishop 3',
      'Rook 5 · Queen 9 · King ∞',
      'Red crosshair 🎯 flags your hanging pieces',
    ],
    deepDive: `💰 **The Point Chart**
| Piece | Symbol | Value |
|---|---|---|
| Pawn | ♙ | 1 |
| Knight | ♘ | 3 |
| Bishop | ♗ | 3 |
| Rook | ♖ | 5 |
| Queen | ♕ | 9 |
| King | ♔ | ∞ (priceless!) |

🔄 **Smart Trades**
- ✅ Win material: give 3, capture 5
- 🤝 Fair trade: give 3, capture 3
- ❌ Lose material: give 9, capture 3

🧠 **Did you know?** Two minor pieces (Knight + Bishop = 6) easily beat a lone Rook (5) in most games!`,
    challenges: [
      {
        id: 'values-1',
        mode: 'move_piece',
        fen: '7k/8/8/3p4/8/8/3R4/7K w - - 0 1',
        instruction: 'Free lunch! Capture the undefended pawn on D5 with your Rook.',
        targets: ['d5'],
        hintFrom: 'd2',
      },
      {
        id: 'values-2',
        mode: 'move_piece',
        fen: '7k/4r3/8/8/p3Q3/8/8/7K w - - 0 1',
        instruction: 'Pick the BIGGER prize! Grab the Rook (5 pts) on E7 instead of the Pawn (1 pt).',
        targets: ['e7'],
        hintFrom: 'e4',
      },
    ],
  },
  {
    id: 'castling',
    icon: '🏰',
    title: "Castling — King's Escape",
    subtitle: 'Hide the King in a fortress!',
    color: '#2dd4bf',
    merlinTip: 'The only move with TWO pieces at once! Slide your King 2 squares toward a Rook — and the Rook hops over to guard him.',
    quickFacts: [
      'Kingside (short): King E1 → G1, Rook H1 → F1',
      'Queenside (long): King E1 → C1, Rook A1 → D1',
      'Requires unmoved King/Rook, clear path & no check',
    ],
    deepDive: `✅ **5 Rules for Castling**
1. King has **never moved**
2. Chosen Rook has **never moved**
3. **No pieces** between them
4. King is **not in check**
5. King does not **cross or land on** an attacked square

⏰ **When?** Usually within your first **6–10 moves**! In Battle Arena, Merlin lights up a **🏰 Castle Ready** chip whenever you can castle.

🧠 **Did you know?** Castling was invented around 1500 to speed up chess games and protect Kings from the newly super-powered Queen!`,
    challenges: [
      {
        id: 'castling-1',
        mode: 'move_piece',
        fen: '4k3/8/8/8/8/8/8/4K2R w K - 0 1',
        instruction: 'Kingside Castle! Tap your King on E1 and land on the golden 🏰 square G1.',
        targets: ['g1'],
        hintFrom: 'e1',
      },
      {
        id: 'castling-2',
        mode: 'move_piece',
        fen: '4k3/8/8/8/8/8/8/R3K3 w Q - 0 1',
        instruction: 'Queenside Castle! Slide your King 2 squares left to C1 — the Rook jumps to D1!',
        targets: ['c1'],
        hintFrom: 'e1',
      },
    ],
  },
  {
    id: 'fork',
    icon: '🍴',
    title: 'The Fork — Two for One!',
    subtitle: 'Attack two pieces at once!',
    color: '#f87171',
    merlinTip: 'A fork attacks TWO enemy pieces with a single move! Your opponent can only save one — leaving you a free prize.',
    quickFacts: [
      'Knights are fork masters (up to 8 targets)',
      'King + Queen fork = "Royal Fork"!',
      'Even tiny Pawns can fork two big pieces',
    ],
    deepDive: `🎯 **How to Spot a Fork**
1. Look for undefended enemy pieces (or the King!)
2. Find a safe square that hits TWO of them at the same time
3. Double-check nothing can capture your forking piece!

🧠 **Did you know?** In a real game, our Merlin coach shouts **🍴 Fork!** whenever you pull off a double attack!`,
    challenges: [
      {
        id: 'fork-1',
        mode: 'move_piece',
        fen: '2r1k3/8/8/8/4N3/8/8/4K3 w - - 0 1',
        instruction: 'Knight Fork! Jump E4 to D6 to attack the King (E8) AND Rook (C8) at once!',
        targets: ['d6'],
        hintFrom: 'e4',
      },
      {
        id: 'fork-2',
        mode: 'move_piece',
        fen: '7k/8/2n1b3/8/3P4/8/8/7K w - - 0 1',
        instruction: 'Tiny Pawn, HUGE fork! Push D4 to D5 to attack BOTH the Knight and Bishop!',
        targets: ['d5'],
        hintFrom: 'd4',
      },
    ],
  },
  {
    id: 'pin',
    icon: '📌',
    title: 'The Pin — Freeze!',
    subtitle: 'Lock an enemy piece in place!',
    color: '#a78bfa',
    merlinTip: 'Line up a Bishop, Rook, or Queen against an enemy piece hiding a more valuable piece behind it — now it cannot safely move!',
    quickFacts: [
      'Only sliding pieces pin: Bishop, Rook, Queen',
      'Absolute Pin: King is behind (illegal to move!)',
      'Relative Pin: Queen/Rook is behind (huge loss!)',
    ],
    deepDive: `🔥 **Freeze & Pile Up**
Once a piece is pinned against the King, it's stuck like a statue. Bring a second attacker to capture it safely!

🧠 **Did you know?** The reverse of a pin is a **skewer** — when the BIG piece is in front and forced to step aside, exposing the piece behind it!`,
    challenges: [
      {
        id: 'pin-1',
        mode: 'move_piece',
        fen: '4k3/3n4/8/8/8/8/8/4KB2 w - - 0 1',
        instruction: 'Slide your Bishop from F1 to B5 to pin the Knight straight against the King!',
        targets: ['b5'],
        hintFrom: 'f1',
      },
      {
        id: 'pin-2',
        mode: 'move_piece',
        fen: '4k3/8/4q3/8/8/8/8/R6K w - - 0 1',
        instruction: 'Absolute Pin! Slide your Rook from A1 to E1 — the Queen is frozen to her King!',
        targets: ['e1'],
        hintFrom: 'a1',
      },
    ],
  },
  {
    id: 'opening',
    icon: '📍',
    title: 'Opening Principles',
    subtitle: 'Start every game like a pro!',
    color: '#4ade80',
    merlinTip: 'Claim the center (E4/D4), bring out Knights & Bishops, and castle early — don’t wander around with your Queen on move 2!',
    quickFacts: [
      '1. Control the center: D4, D5, E4, E5',
      '2. Develop Knights & Bishops before the Queen',
      '3. Castle within moves 6–10 for safety',
    ],
    deepDive: `✅ **Easy Beginner Plan**
1. **e4** — claim the center
2. **Nf3** — bring out the Knight
3. **Bc4** — aim the Bishop
4. **Castle** — King into the fortress!

Want to practice 10 real openings for White AND Black? Visit **Academy → Opening Plays**!

🧠 **Did you know?** Even World Champion Magnus Carlsen falls back on these 3 opening principles whenever he faces a surprise move!`,
    challenges: [
      {
        id: 'opening-1',
        mode: 'move_piece',
        fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        instruction: 'Rule #1: Claim the center! Push your King’s pawn from E2 to E4.',
        targets: ['e4'],
        hintFrom: 'e2',
      },
      {
        id: 'opening-2',
        mode: 'move_piece',
        fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1',
        instruction: 'Rule #2: Knights out! Develop your Knight from G1 to F3 attacking E5.',
        targets: ['f3'],
        hintFrom: 'g1',
      },
    ],
  },
  {
    id: 'check',
    icon: '⚠️',
    title: 'Check & Checkmate',
    subtitle: 'How to WIN the battle!',
    color: '#f87171',
    merlinTip: 'Check attacks the King (escape by Running, Blocking, or Capturing). When NONE of those 3 work — CHECKMATE, you win!',
    quickFacts: [
      'Escape check: Run · Block · Capture',
      'Checkmate = in check with zero escapes',
      'Stalemate = NOT in check + zero moves (Draw!)',
    ],
    deepDive: `🤝 **Watch Out for Stalemate!**
If the enemy King is **NOT in check**, but they have zero legal moves left, the game ends in a **draw** — even if you're way ahead in pieces!

✨ **Classic Finishes**
- **Back-rank mate**: trap the King behind his own pawns
- **Queen + King mate**: team up close to the enemy King!

🧠 **Did you know?** "Checkmate" comes from the Persian phrase *shah mat* — "the king is helpless!"`,
    challenges: [
      {
        id: 'check-1',
        mode: 'checkmate',
        fen: '7k/5Q2/5K2/8/8/8/8/8 w - - 0 1',
        instruction: 'Checkmate in 1! Move your Queen to G7 — protected by your King!',
        targets: ['g7'],
        hintFrom: 'f7',
      },
      {
        id: 'check-2',
        mode: 'checkmate',
        fen: '6k1/5ppp/8/8/8/8/8/R6K w - - 0 1',
        instruction: 'Back-Rank Mate! Blast your Rook from A1 all the way up to A8!',
        targets: ['a8'],
        hintFrom: 'a1',
      },
    ],
  },
];
