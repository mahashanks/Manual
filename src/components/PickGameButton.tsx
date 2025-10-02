import React from "react";

function uuidv4() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

export async function updateBadmintonSession(sessionId, courtNumber, gameInProgress) {
  const currentSession = JSON.parse(localStorage.getItem('badmintonSession') || '[]');
 
  
  let court = currentSession.courts.find(c => c.courtNumber === courtNumber);
  if (!court) {
    throw new Error(`Court number ${courtNumber} not found.`);
  }
  court.gameInProgress = gameInProgress;
  court.sessionId = sessionId;
  localStorage.setItem('badmintonSession', JSON.stringify(currentSession));
  
}

export async function deletePlayerFromQueue(guid) {
  let players = JSON.parse(localStorage.getItem('playersQueue') || '[]');
  players = players.filter(p => p.guid !== guid);
  localStorage.setItem('playersQueue', JSON.stringify(players));
}

export async function addPlayersToSession(sessionId) {
  let players = JSON.parse(localStorage.getItem('playersQueue') || '[]');

  if (players.length === 0) {
    throw new Error("No players available to pick a game.");
  } else if (players.length < 4) {
    throw new Error("Not enough players to pick a game. At least 4 players are required.");
  }

  // Read player games 
  let playerGames = JSON.parse(localStorage.getItem('playerGames') || '[]');

  // Read game history
  let gameHistory = JSON.parse(localStorage.getItem('gameHistory') || '[]');

  // use static variable to track next game number
  let gameNumber = (gameHistory.reduce((max, g) => Math.max(max, g.gameNumber || 0), 0) || 0) + 1;

  // Sort players by least games played
  const sortedPlayers = [...players].sort((a, b) => {
    const pa = playerGames.find(pg => pg.guid === a.guid);
    const pb = playerGames.find(pg => pg.guid === b.guid);
    return (pa?.noOfGamesPlayed || 0) - (pb?.noOfGamesPlayed || 0);
  });

  // Helper to check if a group of four has played together
  function groupPlayedTogether(group) {
    const groupGuids = group.map(p => p.guid).sort();
    return gameHistory.some(g => {
      if (!g.players || g.players.length !== 4) return false;
      const guids = g.players.map(p => p.guid).sort();
      return JSON.stringify(guids) === JSON.stringify(groupGuids);
    });
  }

  // Helper to check if a player has played three consecutive games using gameNumber
  function hasPlayedThreeConsecutive(guid) {
    // Get all gameNumbers where player participated, sorted
    const numbers = gameHistory
      .filter(game => game.players.some(p => p.guid === guid) && typeof game.gameNumber === 'number')
      .map(game => game.gameNumber)
      .sort((a, b) => a - b);
    // Check for three consecutive gameNumbers ending with the last game
    if (numbers.length < 3) return false;
    for (let i = 0; i < numbers.length - 2; i++) {
      if (numbers[i + 1] === numbers[i] + 1 && numbers[i + 2] === numbers[i] + 2) {
        if (numbers[i + 2] === (gameNumber - 1)) {
          return true;
        }
      }
    }
    return false;
  }

  // Filter out players who have played three consecutive games
  const eligiblePlayers = sortedPlayers.filter(p => !hasPlayedThreeConsecutive(p.guid));

  let shuffledPlayers = null;
  // Try to find a group of 4 eligible players who have not played together
  for (let i = 0; i < eligiblePlayers.length; i++) {
    for (let j = i + 1; j < eligiblePlayers.length; j++) {
      for (let k = j + 1; k < eligiblePlayers.length; k++) {
        for (let l = k + 1; l < eligiblePlayers.length; l++) {
          const group = [eligiblePlayers[i], eligiblePlayers[j], eligiblePlayers[k], eligiblePlayers[l]];
          if (!groupPlayedTogether(group)) {
            shuffledPlayers = group;
            break;
          }
        }
        if (shuffledPlayers) break;
      }
      if (shuffledPlayers) break;
    }
    if (shuffledPlayers) break;
  }
  // If all groups have played together, pick the first 4 eligible with least games played
  if (!shuffledPlayers && eligiblePlayers.length >= 4) {
    shuffledPlayers = eligiblePlayers.slice(0, 4);
  }
  // If not enough eligible players, fall back to original logic
  if (!shuffledPlayers) {
    shuffledPlayers = sortedPlayers.slice(0, 4);
  }

  const sessionStartTime = new Date().toISOString();
  const currentSession = JSON.parse(localStorage.getItem('currentSession') || '[]');

  // Add to current sessions
  currentSession.push({
    sessionId,
    startTime: sessionStartTime,
    players: shuffledPlayers,
    gameNumber
  });
  localStorage.setItem('currentSession', JSON.stringify(currentSession));

  // Remove these players from playersQueue
  for (const p of shuffledPlayers) {
    await deletePlayerFromQueue(p.guid);
  }
  

  return shuffledPlayers;

}


export default function PickGameButton({ onPick }: { onPick?: () => void }) {
  const pickGame = async () => {
    const badmintonSession = JSON.parse(localStorage.getItem('badmintonSession') || '{"courts": []}');  
    

    for (const court of badmintonSession.courts) {
      let players;
      if (!court.gameInProgress) {
        console.log(`Picking game for court ${court.courtNumber}`);
        try {
          players = await addPlayersToSession(court.sessionId);
          await updateBadmintonSession(court.sessionId, court.courtNumber, true);
          console.log(`Game started on court ${court.courtNumber} with session ID ${court.sessionId}`);
        }
        catch(error) {
          console.error(`Error picking game for court ${court.courtNumber}: ${error.message}`);
        }
        
      }
    }    
  };

  return (
    <button onClick={pickGame} className="px-6 py-3 bg-teal-600 text-white rounded-lg shadow hover:bg-teal-700 transition">
      Pick Game
    </button>
  );
}
