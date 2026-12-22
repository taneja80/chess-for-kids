'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useGameStore } from '../../lib/gameStore';
import PlayerProfile from './PlayerProfile';

interface HomePlayButtonProps {
  id: string;
  className: string;
  children: React.ReactNode;
}

export function HomePlayButton({ id, className, children }: HomePlayButtonProps) {
  const router = useRouter();

  const handlePlay = () => {
    const store = useGameStore.getState();
    store.newGame();
    store.setPhase('playing');
    router.push('/game');
  };

  return (
    <button id={id} className={className} onClick={handlePlay}>
      {children}
    </button>
  );
}

export function HomeProfileSection() {
  useEffect(() => {
    useGameStore.getState().loadSavedData();
  }, []);

  return <PlayerProfile />;
}
