import { NextResponse } from 'next/server';
import { getAllTeams, getTimer, getTimerRemainingMs, getEvents, getGamePhase, getWinner } from '@/lib/gameState';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    teams: getAllTeams(),
    timer: getTimer(),
    remaining_ms: getTimerRemainingMs(),
    events: getEvents(),
    game_phase: getGamePhase(),
    winner_id: getWinner()?.team_id ?? null,
  });
}
