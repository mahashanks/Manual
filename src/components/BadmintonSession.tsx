import React, { useEffect, useState } from 'react';

interface Court {
  courtNumber: number;
  sessionId: string;
}

interface SessionPlayer {
  guid: string;
}

interface CurrentSession {
  sessionId: string;
  players: SessionPlayer[];
  startTime?: string;
}

interface Player {
  guid: string;
  name: string;  
}

// interface for playerGames
interface PlayerGame {
  guid: string;
  noOfGamesPlayed: number;
}

interface BadmintonSessionProps {
  onRefresh?: () => void;
}

export default function BadmintonSession({ onRefresh }: BadmintonSessionProps) {
  // Helper to format elapsed time as HH:MM:SS
  function formatElapsedTime(seconds: number) {
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  // Timer state for elapsed time
  // Deduct one hour from now for London offset if needed
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const [courts, setCourts] = useState<Court[]>([]);
  const [currentSessions, setCurrentSessions] = useState<CurrentSession[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);

  useEffect(() => {
    // Load from localStorage instead of fetch
    const badmintonSession = JSON.parse(localStorage.getItem('badmintonSession') || '{"courts": []}');
    const currentSession = JSON.parse(localStorage.getItem('currentSession') || '[]');
    const players = JSON.parse(localStorage.getItem('players') || '[]');
    setCourts(badmintonSession.courts || []);
    setCurrentSessions(currentSession || []);
    setPlayers(players || []);
  }, [now]); // re-run if time changes (for timer)

  function getPlayersForCourt(sessionId: string) {
    const session = currentSessions.find(s => s.sessionId === sessionId);
    if (!session) return [];
    return session.players.map(sp => {
      const player = players.find(p => p.guid === sp.guid);
      return player ? player.name : sp.guid;
    });
  }

  function getStartTimeForCourt(sessionId: string) {
    const session = currentSessions.find(s => s.sessionId === sessionId);
    if (!session || !session.startTime) return null;
    return new Date(session.startTime);
  }

  async function handleFinishSession(sessionId: string) {
    // Remove session from currentSessions
    const updatedSessions = currentSessions.filter(s => s.sessionId !== sessionId);
    setCurrentSessions(updatedSessions);
    localStorage.setItem('currentSession', JSON.stringify(updatedSessions));

    // Add players back to playersQueue
    const session = currentSessions.find(s => s.sessionId === sessionId);
    if (session) {
      let playersQueue: Player[] = [];
      const storedQueue = localStorage.getItem('playersQueue');
      if (storedQueue) playersQueue = JSON.parse(storedQueue);
      session.players.forEach(sp => {
        const player = players.find(p => p.guid === sp.guid);
        if (player && !playersQueue.some(pq => pq.guid === player.guid)) {
          playersQueue.push(player);
        }
      });
      localStorage.setItem('playersQueue', JSON.stringify(playersQueue));
    }

    // Update badmintonSession to mark court as free
    const badmintonSession = JSON.parse(localStorage.getItem('badmintonSession') || '{"courts": []}');    
    console.log('Court Session id before finishing:', sessionId);
    const court = badmintonSession.courts.find((c: Court) => c.sessionId === sessionId);

    if (court) {
      console.log('Finishing court:', court.courtNumber);
      court.gameInProgress = false;
    }
    localStorage.setItem('badmintonSession', JSON.stringify(badmintonSession));
    
    // Update the number of games played for each player
    const playerGames: PlayerGame[] = JSON.parse(localStorage.getItem('playerGames') || '[]');
    // If playerGames is empty, initialize it with all players having 0 games played
    if (playerGames.length === 0) {
      players.forEach(p => {
        playerGames.push({ guid: p.guid, noOfGamesPlayed: 0 });
      });
    }
    session?.players.forEach(sp => {
      const pg = playerGames.find(pg => pg.guid === sp.guid);
      if (pg) {
        pg.noOfGamesPlayed += 1;
      }
    });
    localStorage.setItem('playerGames', JSON.stringify(playerGames));

    // Add entry to gameHistory
    const gameHistory = JSON.parse(localStorage.getItem('gameHistory') || '[]');
    // Generate a unique gameIdGuid and assign to newGame
    const gameIdGuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
    // Retrieve current session using sessionId
    const sessions = JSON.parse(localStorage.getItem('currentSession') || '[]');

    const currentSession = sessions.find(s => s.sessionId === sessionId);
    // Create new game entry
    const newGame = {
      sessionId,
      startTime: session?.startTime || new Date().toISOString(),
      finishTime: new Date().toISOString(),
      players: session?.players || [],
      gameId: gameIdGuid,
      courtNumber: court ? court.courtNumber : undefined,      
      gameNumber: currentSession?.gameNumber || undefined,
    };
    gameHistory.push(newGame);
    localStorage.setItem('gameHistory', JSON.stringify(gameHistory));
    if (onRefresh) onRefresh(); // trigger refresh in parent
  }

  return (
    <div>
      <div className="grid">
        {courts.length === 0 ? (
          <div className="col-span-full text-center text-gray-500">No courts in session.</div>
        ) : (
          courts.map(court => (
            <div key={court.courtNumber} className="bg-white rounded-lg shadow-lg p-6 flex flex-col items-center justify-center border border-teal-200">
              <div className="text-3xl font-extrabold text-teal-600 mb-2">Court {court.courtNumber}</div>
              <div className="w-full">
                <div className="text-center">
                  {getPlayersForCourt(court.sessionId).length === 0 ? (
                    <span className="text-gray-400">No players assigned</span>
                  ) : (
                    <span className="text-gray-800">
                      {getPlayersForCourt(court.sessionId).map((name, idx) => (
                        <span key={idx} className="inline-block mx-6">{name}</span>
                      ))}
                      {(() => {
                        const startDate = getStartTimeForCourt(court.sessionId);
                        if (!startDate) return null;
                        const elapsed = Math.floor((now - startDate.getTime()) / 1000);
                        return (
                          <span className="inline-block ml-4 text-sm text-teal-700">
                            {elapsed >= 0 ? formatElapsedTime(elapsed) : '00:00:00'}
                            <button
                              className="ml-4 px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 transition"
                              onClick={() => handleFinishSession(court.sessionId)}
                            >Finished</button>
                          </span>
                        );
                      })()}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
