import { NextRequest } from 'next/server';
import { addSSEClient, removeSSEClient, getAllTeams, getTimer, getTimerRemainingMs, getEvents, getGamePhase, getWinner } from '@/lib/gameState';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest) {
  let controller: ReadableStreamDefaultController;

  const stream = new ReadableStream({
    start(ctrl) {
      controller = ctrl;
      addSSEClient(ctrl);

      const snapshot = {
        type: 'snapshot',
        data: {
          teams: getAllTeams(),
          timer: getTimer(),
          remaining_ms: getTimerRemainingMs(),
          events: getEvents(),
          game_phase: getGamePhase(),
          winner_id: getWinner()?.team_id ?? null,
        },
      };
      ctrl.enqueue(`data: ${JSON.stringify(snapshot)}\n\n`);
    },
    cancel() {
      removeSSEClient(controller);
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
