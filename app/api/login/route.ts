import { NextRequest, NextResponse } from 'next/server';
import { getTeamByLoginCode } from '@/lib/csvLoader';
import { loginTeam, getTeamSnapshot, getGamePhase } from '@/lib/gameState';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const code: string = (body.login_code ?? '').trim();

  if (!code) {
    return NextResponse.json({ error: 'Login code is required.' }, { status: 400 });
  }

  if (getGamePhase() !== 'running') {
    return NextResponse.json({ error: 'The game has not started yet.' }, { status: 403 });
  }

  const teamConfig = getTeamByLoginCode(code);
  if (!teamConfig) {
    return NextResponse.json({ error: 'Invalid login code.' }, { status: 401 });
  }

  const existing = getTeamSnapshot(teamConfig.team_id);
  if (existing && existing.status !== 'NOT_STARTED') {
    // Team already logged in — return current state so they can resume
    return NextResponse.json({ team: existing, resumed: true });
  }

  const team = loginTeam(teamConfig.team_id);
  return NextResponse.json({ team, resumed: false });
}
