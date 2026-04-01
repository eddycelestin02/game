import { NextRequest, NextResponse } from 'next/server';
import {
  setTimerDuration,
  startTimer,
  pauseTimer,
  resumeTimer,
  resetTimer,
  handleTimerEnd,
  getTimer,
  getTimerRemainingMs,
} from '@/lib/gameState';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const action: string = body.action ?? '';

  switch (action) {
    case 'set_duration': {
      const minutes = Number(body.minutes);
      if (!minutes || minutes < 1 || minutes > 180) {
        return NextResponse.json({ error: 'Invalid duration.' }, { status: 400 });
      }
      setTimerDuration(minutes * 60 * 1000);
      break;
    }
    case 'start':
      startTimer();
      break;
    case 'pause':
      pauseTimer();
      break;
    case 'resume':
      resumeTimer();
      break;
    case 'reset':
      resetTimer();
      break;
    case 'end':
      handleTimerEnd();
      break;
    default:
      return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  }

  return NextResponse.json({ timer: getTimer(), remaining_ms: getTimerRemainingMs() });
}
