# 🏰 Chess for Kids — Medieval Chess Academy 🧙‍♂️

A gamified, medieval‑themed chess web app built to teach tactical foresight, spatial awareness, and strategic planning to kids aged **8–12**. Battle a real chess engine, solve quests, duel a friend online, and rise through the **Hall of Fame**.

🌐 **Live app:** <https://chess-for-kids-one.vercel.app>
📖 **Player tutorial:** [docs/tutorial/01-getting-started.md](docs/tutorial/01-getting-started.md)

---

## ✨ Features at a Glance

| Category | What's inside |
|---|---|
| **Single Player** | Local Stockfish AI (WASM with JS fallback) with 4 difficulty levels — Squire, Knight, Bishop, King |
| **Adaptive Difficulty** | Tracks rolling AI results and suggests stepping up after 3 wins or down after tough losses |
| **Multiplayer** | Real‑time online play via Firebase Realtime DB — create or join a 6‑char room code (anonymous auth) |
| **Wizard Coach** | Merlin narrates your game, warns about blunders, detects tactical motifs, and celebrates great moves |
| **Time Spells ⏳** | 3 charges per game — rewind a blunder by "peeking into the future" |
| **Quest Map & Daily Quest 🗺️** | Story‑driven tactical puzzles (Mate in 1, Knight Fork, Pin, Back Rank Mate, Royal Skewer) plus a 2× gold Daily Quest streak |
| **Endgame & Openings Trainers** | Focused practice drills for classic mating patterns and famous openings |
| **Coach Replay 📜** | Step through completed or saved games with move‑quality badges and tactical explanations |
| **Saved Games 💾** | Save and resume up to 50 local games with full PGN move history |
| **Armoury Shop 🪙** | Spend gold on 4 board themes, 4 wizard skins, and 6 **Knight Avatars** |
| **Hall of Fame 🏆** | Personal trophy room — equipped avatar, all‑time record vs AI, rank progression, and badge wall |
| **13 Badges** | First Step, Brave Knight, Dragon Slayer, Castle Builder, Grand Master, Scholar's Sword, and more |
| **Tutorial Mode 🎓** | 13 interactive lessons covering the board, every piece, values, castling, forks, pins, openings, and checkmate |
| **Vision Powers** | Territory Map overlay, Golden Shield auras, Red Target crosshairs |
| **Takeback ↩️** | Undo your last move and learn from the mistake |
| **Installable PWA** | Web app manifest + crown icon, responsive for phone, tablet, and desktop |

---

## 🚀 Quick Start (Developers)

### Prerequisites
- **Node.js 18+** (`node -v` to check)
- An optional Firebase project if you want to test multiplayer locally (see below)

### Install & Run
```bash
npm install
npm run dev
```
Open <http://localhost:3000>.

### Scripts
| Command | Purpose |
|---|---|
| `npm run dev` | Next.js dev server (Turbopack) |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | TypeScript type‑check |
| `npm run test:e2e` | Playwright end‑to‑end tests |
| `npm run test:e2e:ui` | Playwright UI mode |

### Environment Variables & Firebase Setup (for Multiplayer)
Create `.env.local` with your Firebase web‑app config:
```bash
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_DATABASE_URL=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=...
```
In the Firebase Console:
1. Enable **Anonymous** sign‑in under **Authentication → Sign‑in method**.
2. Set **Realtime Database → Rules** to:
   ```json
   {
     "rules": {
       "games": {
         "$roomId": {
           ".read": "auth != null && $roomId.length === 6",
           ".write": "auth != null && (!data.exists() || data.child('whiteUid').val() === auth.uid || data.child('blackUid').val() === auth.uid || (data.child('status').val() === 'waiting' && newData.child('blackUid').val() === auth.uid))"
         }
       }
     }
   }
   ```
Single‑player works without Firebase — the multiplayer SDK is lazy‑loaded only when creating, joining, or syncing a room.

---

## 🛠️ Tech Stack

- **Next.js 16** (App Router, Turbopack) + **React 19** + **TypeScript 5**
- **Zustand 5** — game state store (with granular `useShallow` selectors)
- **chess.js 1.4** — move generation & legality
- **Stockfish** — lazy‑loaded local WASM chess engine (with JS fallback in `public/`)
- **Firebase 12** — lazy‑loaded Auth (anonymous) + Realtime Database for multiplayer
- **Framer Motion 12** — piece & badge animations
- **Playwright** — end‑to‑end tests
- **Vercel** — production hosting with strict security headers and self‑hosted Google Fonts (`next/font/google`)

---

## 📁 Project Structure

```
src/
├── app/
│   ├── page.tsx               # Server-rendered landing page
│   ├── manifest.ts            # PWA web app manifest
│   ├── game/page.tsx          # Main game with code-split tabbed UI
│   ├── tutorial/page.tsx      # 13 interactive chess lessons
│   └── components/
│       ├── HomeActions.tsx    # Client island for Play CTA & Profile on /
│       ├── ChessBoard.tsx     # Interactive 8x8 board
│       ├── WizardCoach.tsx    # Merlin character + speech
│       ├── MultiplayerMenu.tsx
│       ├── HallOfFame.tsx
│       ├── ArmouryShop.tsx    # Board themes, wizard skins, knight avatars
│       ├── QuestMap.tsx       # Puzzle quest selector + Daily Quest
│       ├── EndgameTrainer.tsx # Endgame mating drills
│       ├── OpeningTrainer.tsx # Guided famous openings
│       ├── CoachReplay.tsx    # Move-by-move game reviewer
│       ├── SavedGamesPanel.tsx
│       ├── PlayerProfile.tsx
│       ├── BadgesPanel.tsx
│       ├── TimeSpellModal.tsx
│       ├── PiecePromotion.tsx
│       ├── CapturedPieces.tsx
│       ├── GameControls.tsx
│       ├── PuzzleControls.tsx
│       └── TutorialBoard.tsx
└── lib/
    ├── gameStore.ts           # Zustand store (game + UI state + persistence)
    ├── gameData.ts            # Quest Map puzzles
    ├── endgameDrills.ts       # Endgame drill positions
    ├── openings.ts            # Guided opening repertoire
    ├── motifs.ts              # Tactical motif detector (forks, pins, skewers, discoveries)
    ├── moveQuality.ts         # Heuristic move-quality grader
    ├── daily.ts               # UTC-safe Daily Quest & streak helpers
    ├── sounds.ts              # Web Audio procedural sound effects
    ├── shareCard.ts           # Canvas victory card generator
    ├── wizardVoice.ts         # Randomized Merlin voice lines
    ├── stockfish.ts           # Lazy WASM/JS AI worker wrapper
    ├── territory.ts           # Square-control calculator
    └── firebase.ts            # Lazy Firebase Auth + RTDB loader
public/
├── icon.svg                   # PWA app icon
├── stockfish.wasm             # Stockfish WASM binary
├── stockfish.wasm.js          # Stockfish WASM worker loader
└── stockfish.js               # Stockfish JS fallback engine
```

---

## 📖 Player Tutorial

The complete player handbook lives in **[docs/tutorial/](docs/tutorial/)**:

1. **[Getting Started](docs/tutorial/01-getting-started.md)** — where to play, the home screen, your first game
2. **[How to Play](docs/tutorial/02-how-to-play.md)** — pieces, rules, the board, vision powers, time spells
3. **[Multiplayer](docs/tutorial/03-multiplayer.md)** — duel a friend online with a 6‑char room code
4. **[Quests, Badges & the Armoury](docs/tutorial/04-quests-and-rewards.md)** — earn gold, unlock avatars, climb the Hall of Fame

---

## 🧪 Testing

End‑to‑end Playwright tests cover the multiplayer flow against a real Firebase instance:

```bash
npm run test:e2e
```

The test in `e2e/multiplayer.spec.ts` opens two browser contexts, creates a room in one, joins from the other, and validates that moves sync in both directions.

---

## 🚢 Deploying

The app auto‑deploys to Vercel on every push to `main`. Preview deployments are spun up for non‑main branches and PRs (Firebase env vars are configured for Production, Preview, and Development).

---

## 🤝 Contributing

PRs welcome! Please run `npm run lint` and `npx tsc --noEmit` before pushing.

---

*Have fun, apprentice — and may the magic of the board guide your army to victory! 🏰♟*
