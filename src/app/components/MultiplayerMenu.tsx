'use client';

import React, { useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../../lib/gameStore';
import styles from './MultiplayerMenu.module.css';

export default function MultiplayerMenu() {
  const {
    isMultiplayer,
    roomId,
    createMultiplayerRoom,
    joinMultiplayerRoom,
    leaveMultiplayerRoom
  } = useGameStore(
    useShallow((s) => ({
      isMultiplayer: s.isMultiplayer,
      roomId: s.roomId,
      createMultiplayerRoom: s.createMultiplayerRoom,
      joinMultiplayerRoom: s.joinMultiplayerRoom,
      leaveMultiplayerRoom: s.leaveMultiplayerRoom,
    }))
  );

  const [joinCode, setJoinCode] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    setError(null);
    setIsCreating(true);
    try {
      const code = await createMultiplayerRoom();
      if (!code) {
        setError('Could not create room. Please try again later.');
      }
    } catch {
      setError('Could not create room. Please try again later.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setError(null);
    setIsJoining(true);
    try {
      const ok = await joinMultiplayerRoom(joinCode.trim());
      if (ok) {
        setJoinCode('');
      } else {
        setError('Could not join room. Check the code and try again.');
      }
    } catch {
      setError('Could not join room. Check your connection and try again.');
    } finally {
      setIsJoining(false);
    }
  };

  if (isMultiplayer && roomId) {
    return (
      <div className={styles.container}>
        <h3 className={styles.title}>🌐 Multiplayer Mode</h3>
        <div className={styles.activeRoom}>
          <div className={styles.roomCodeBox}>
            <span className={styles.label}>Room Code</span>
            <span className={styles.code} data-testid="room-code">{roomId}</span>
          </div>
          <button className={`btn btn-ghost ${styles.leaveBtn}`} onClick={leaveMultiplayerRoom} data-testid="leave-room-btn">
            Leave Game
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <h3 className={styles.title}>🌐 Play with a Friend</h3>
      
      <div className={styles.actions}>
        <button
          className={`btn btn-gold ${styles.createBtn}`}
          onClick={handleCreate}
          disabled={isCreating}
          data-testid="create-room-btn"
        >
          {isCreating ? 'Creating...' : '🪄 Create New Room'}
        </button>
        
        <div className={styles.divider}>
          <span>OR</span>
        </div>

        <form className={styles.joinForm} onSubmit={handleJoin}>
          <input
            type="text"
            className={styles.input}
            placeholder="Room code"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            maxLength={6}
            data-testid="join-code-input"
          />
          <button 
            type="submit" 
            className={`btn btn-primary ${styles.joinBtn}`}
            disabled={!joinCode.trim() || isJoining}
            data-testid="join-room-btn"
          >
            {isJoining ? '...' : 'Join'}
          </button>
        </form>

        {error && (
          <p className={styles.errorText} role="alert">{error}</p>
        )}
      </div>
    </div>
  );
}
