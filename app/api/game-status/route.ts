import { NextResponse } from 'next/server';
import { getGamePhase, getWinner } from '@/lib/gameState';

export const dynamic = 'force-dynamic';

export async function GET() {
  const winner = getWinner();
  return NextResponse.json({
    phase: getGamePhase(),
    winner: winner
      ? {
          team_id: winner.team_id,
          team_name: winner.team_name,
          team_color: winner.team_color,
          finish_time: winner.finish_time,
          start_time: winner.start_time,
        }
      : null,
  });
}
