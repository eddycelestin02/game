// This endpoint is kept for compatibility but the game now completes
// via /api/answer on the last step of the last stage.
// It can still be used as a manual override by the admin if needed.

import { NextRequest, NextResponse } from 'next/server';
import { getTeamSnapshot, completeTeam } from '@/lib/gameState';
import { loadTeams } from '@/lib/csvLoader';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const teamId: string = (body.team_id ?? '').trim();
  const code: string = (body.code ?? '').trim().toLowerCase();

  if (!teamId || !code) {
    return NextResponse.json({ error: 'team_id and code are required.' }, { status: 400 });
  }

  const team = getTeamSnapshot(teamId);
  if (!team) {
    return NextResponse.json({ error: 'Team not found.' }, { status: 404 });
  }
  if (team.status !== 'IN_PROGRESS') {
    return NextResponse.json({ error: 'Team is not in progress.' }, { status: 403 });
  }

  const teamConfig = loadTeams().find(t => t.team_id === teamId);
  const finalCode = teamConfig?.final_code.trim().toLowerCase() ?? '';

  const correct = code === finalCode;
  if (!correct) {
    return NextResponse.json({ correct: false, cooldown: 10 });
  }

  const updated = completeTeam(teamId);
  return NextResponse.json({ correct: true, team: updated });
}
