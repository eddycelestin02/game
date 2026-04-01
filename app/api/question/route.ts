import { NextRequest, NextResponse } from 'next/server';
import { getQuestion, getTotalSteps } from '@/lib/csvLoader';
import { getTeamSnapshot } from '@/lib/gameState';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const teamId = searchParams.get('team_id') ?? '';
  const stage = parseInt(searchParams.get('stage') ?? '0', 10);
  const step = parseInt(searchParams.get('step') ?? '1', 10);

  if (!teamId || !stage) {
    return NextResponse.json({ error: 'team_id and stage required.' }, { status: 400 });
  }

  const team = getTeamSnapshot(teamId);
  if (!team) return NextResponse.json({ error: 'Team not found.' }, { status: 404 });

  // Anti-cheat: only allow access to current stage/step
  if (team.current_stage !== stage) {
    return NextResponse.json({ error: 'Stage not unlocked.' }, { status: 403 });
  }
  const currentStep = team.current_step ?? 1;
  if (currentStep !== step) {
    return NextResponse.json({ error: 'Step not unlocked.' }, { status: 403 });
  }

  const q = getQuestion(teamId, stage, step);
  if (!q) return NextResponse.json({ error: 'Question not found.' }, { status: 404 });

  const totalSteps = getTotalSteps(teamId, stage);

  // Never expose the answer to the client
  return NextResponse.json({
    stage: q.stage,
    step: q.step,
    total_steps: totalSteps,
    type: q.type,
    clue_text: q.clue_text,
    hint: q.hint,
    cooldown_sec: q.cooldown_sec,
  });
}
