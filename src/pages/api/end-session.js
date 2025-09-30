import { promises as fs } from 'fs';

const BADMINTON_SESSION_PATH = './src/data/badmintonSession.json';
const GAME_HISTORY_PATH = './src/data/gameHistory.json';

export async function POST() {
  await fs.writeFile(BADMINTON_SESSION_PATH, JSON.stringify({}, null, 2));
  await fs.writeFile(GAME_HISTORY_PATH, JSON.stringify([], null, 2));
  return new Response(JSON.stringify({ success: true }), { status: 200 });
}
