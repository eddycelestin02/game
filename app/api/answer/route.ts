import { NextRequest, NextResponse } from 'next/server';
import { getQuestion, getTotalSteps } from '@/lib/csvLoader';
import { getTeamSnapshot, recordWrongAttempt, advanceStep, advanceStage, completeTeam, getGamePhase } from '@/lib/gameState';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const teamId: string = (body.team_id ?? '').trim();
  const answer: string = (body.answer ?? '').trim().toLowerCase();

  if (!teamId || !answer) {
    return NextResponse.json({ error: 'team_id and answer are required.' }, { status: 400 });
  }

  const team = getTeamSnapshot(teamId);
  if (!team) {
    return NextResponse.json({ error: 'Team not found.' }, { status: 404 });
  }
  if (getGamePhase() !== 'running') {
    return NextResponse.json({ error: 'The game is not running.' }, { status: 403 });
  }
  if (team.status !== 'IN_PROGRESS') {
    return NextResponse.json({ error: 'Team is not in progress.' }, { status: 403 });
  }

  // Cooldown check
  if (team.cooldown_expiry > Date.now()) {
    const remaining = Math.ceil((team.cooldown_expiry - Date.now()) / 1000);
    return NextResponse.json({ correct: false, cooldown: remaining }, { status: 429 });
  }

  const stage = team.current_stage;
  const step = team.current_step ?? 1;

  const question = getQuestion(teamId, stage, step);
  if (!question) {
    return NextResponse.json({ error: 'Question not found.' }, { status: 404 });
  }

  // Placeholder type: accept any non-empty input
  const isPlaceholder = question.type === 'placeholder';
  const correct = isPlaceholder || answer === question.answer.trim().toLowerCase();

  if (!correct) {
    recordWrongAttempt(teamId, question.cooldown_sec);
    return NextResponse.json({ correct: false, cooldown: question.cooldown_sec }, { status: 200 });
  }

  // Determine advancement
  const totalSteps = getTotalSteps(teamId, stage);
  const isLastStep = step >= totalSteps;
  const isLastStage = stage >= team.total_stages;

  if (!isLastStep) {
    const updated = advanceStep(teamId);
    return NextResponse.json({ correct: true, stage_complete: false, team: updated });
  }

  if (!isLastStage) {
    const updated = advanceStage(teamId);
    return NextResponse.json({ correct: true, stage_complete: true, team: updated });
  }

  // Final stage, final step — complete the team
  const updated = completeTeam(teamId);
  return NextResponse.json({ correct: true, stage_complete: true, team: updated });
}
