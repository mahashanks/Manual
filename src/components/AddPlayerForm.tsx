// src/components/AddPlayerForm.tsx
import React, { useState } from 'react';

interface Player {
  name: string;
  guid: string;
  arrivedDateTime: string;
}

function generateGUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

export default function AddPlayerForm() {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      let players: Player[] = [];
      const stored = localStorage.getItem('players');
      if (stored) players = JSON.parse(stored);
      const arrivedDateTime = new Date().toLocaleTimeString();
      const newPlayer: Player = { guid: generateGUID(), name, arrivedDateTime };
      players.push(newPlayer);
      localStorage.setItem('players', JSON.stringify(players));
      localStorage.setItem('playersQueue', JSON.stringify(players));

      const playerGames = JSON.parse(localStorage.getItem('playerGames') || '[]');
      playerGames.push({ guid: newPlayer.guid, noOfGamesPlayed: 0 });
      localStorage.setItem('playerGames', JSON.stringify(playerGames));

      setLoading(false);
      window.location.href = '/';
    } catch (err) {
      setLoading(false);
      setError('Failed to add player');
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        name="name"
        type="text"
        required
        placeholder="Player name"
        className="flex-1 border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
        value={name}
        onChange={e => setName(e.target.value)}
        disabled={loading}
      />
      <button
        type="submit"
        className="bg-orange-500 text-white px-4 py-2 rounded hover:bg-orange-600 transition"
        disabled={loading}
      >
        {loading ? 'Adding...' : 'Add Player'}
      </button>
      {error && <div className="text-red-600 ml-2">{error}</div>}
    </form>
  );
}
