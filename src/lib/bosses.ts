import type { Difficulty } from './stockfish';

export interface BossMeta {
  id: Difficulty;
  name: string;
  rank: string;
  emoji: string;
  tagline: string;
  quote: string;
  badgeId: string;
  color: string;
}

export const BOSSES: Record<Difficulty, BossMeta> = {
  squire: {
    id: 'squire',
    name: 'Goblin Scout',
    rank: 'Squire',
    emoji: '👺',
    tagline: 'Easy · Friendly starter',
    quote: 'Ooh, shiny pawns! Wait… where did my rook go?',
    badgeId: 'beat_ai_squire',
    color: '#4ade80',
  },
  knight: {
    id: 'knight',
    name: 'Sir Clanks',
    rank: 'Knight',
    emoji: '🤖',
    tagline: 'Medium · Thinks 2 moves ahead',
    quote: 'Beep boop. Protecting my pieces… mostly.',
    badgeId: 'beat_ai_knight',
    color: '#38bdf8',
  },
  bishop: {
    id: 'bishop',
    name: 'Lady Frost',
    rank: 'Bishop',
    emoji: '❄️',
    tagline: 'Hard · Sharp tactical play',
    quote: 'One careless move and your plan freezes solid.',
    badgeId: 'beat_ai_bishop',
    color: '#a78bfa',
  },
  king: {
    id: 'king',
    name: 'Shadow King',
    rank: 'King',
    emoji: '👑',
    tagline: 'Expert · Final castle boss',
    quote: 'Kneel, young challenger — or claim my crown.',
    badgeId: 'beat_ai_king',
    color: '#fbbf24',
  },
};

export const BOSS_LIST: BossMeta[] = [
  BOSSES.squire,
  BOSSES.knight,
  BOSSES.bishop,
  BOSSES.king,
];
