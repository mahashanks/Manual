import React from 'react';

interface DeletePlayerFormProps {
  guid: string;
  onDeleted?: () => void;
}

export default function DeletePlayerForm({ guid, onDeleted }: DeletePlayerFormProps) {
  function handleDelete(e: React.FormEvent) {
    e.preventDefault();
    let players = [];
    const stored = localStorage.getItem('players');
    if (stored) players = JSON.parse(stored);
    players = players.filter((p: { guid: string }) => p.guid !== guid);
    localStorage.setItem('players', JSON.stringify(players));
    localStorage.setItem('playersQueue', JSON.stringify(players));

    const playerGames = JSON.parse(localStorage.getItem('playerGames') || '[]');
    const updatedPlayerGames = playerGames.filter((pg: { guid: string }) => pg.guid !== guid);
    localStorage.setItem('playerGames', JSON.stringify(updatedPlayerGames));
    if (onDeleted) onDeleted();
    else window.location.reload();
  }

  return (
    <form onSubmit={handleDelete} className="ml-4">
      <button
        type="submit"
        className="bg-red-500 text-white px-2 py-1 rounded hover:bg-red-600 transition"
      >
        Delete
      </button>
    </form>
  );
}
