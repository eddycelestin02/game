'use client';

import { useEffect, useState } from 'react';
import type { TeamState } from '@/lib/gameState';

function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60).toString().padStart(2, '0');
  const s = (total % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

interface Winner {
  team_id: string;
  team_name: string;
  team_color: string;
  finish_time: number;
  start_time: number;
}

export default function GameOverPage() {
  const [team, setTeam] = useState<TeamState | null>(null);
  const [winner, setWinner] = useState<Winner | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // Get this team from sessionStorage
    try {
      const raw = sessionStorage.getItem('team');
      if (raw) setTeam(JSON.parse(raw));
    } catch { /* ignore */ }

    // Fetch winner from server
    fetch('/api/game-status')
      .then(r => r.json())
      .then(d => { setWinner(d.winner); setLoaded(true); })
      .catch(() => setLoaded(true));
  }, []);

  if (!loaded) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
      </main>
    );
  }

  const isWinner = team && winner && team.team_id === winner.team_id;
  const tc = isWinner ? winner!.team_color : '#dc2626';

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 relative overflow-hidden">
      <div className="scan-beam" />

      {/* Ambient glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: `radial-gradient(ellipse at center, ${tc}12 0%, transparent 65%)` }}
      />

      <div className="w-full max-w-sm relative z-10 text-center space-y-6 fade-slide-up">

        {isWinner ? (
          /* ── WINNER screen ── */
          <>
            <div className="flex justify-center">
              <div
                className="w-24 h-24 rounded-3xl flex items-center justify-center text-5xl glow-pulse"
                style={{
                  background: `linear-gradient(135deg, ${tc}44, ${tc}22)`,
                  border: `2px solid ${tc}80`,
                  boxShadow: `0 0 40px ${tc}60, 0 0 80px ${tc}30`,
                }}
              >
                🏆
              </div>
            </div>

            <div className="space-y-1">
              <div
                className="font-orbitron text-3xl font-black tracking-tight text-white"
                style={{ fontFamily: 'var(--font-orbitron)', textShadow: '0 0 30px rgba(255,255,255,0.2)' }}
              >
                MISSION
              </div>
              <div
                className="font-orbitron text-4xl font-black tracking-wider"
                style={{
                  fontFamily: 'var(--font-orbitron)',
                  background: `linear-gradient(135deg, ${tc}, #3b82f6)`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  filter: `drop-shadow(0 0 20px ${tc}80)`,
                }}
              >
                ACCOMPLISHED
              </div>
            </div>

            <div
              className="gamma-card rounded-2xl p-6 relative overflow-hidden scanline"
              style={{ borderColor: `${tc}50` }}
            >
              <div
                className="absolute top-0 left-0 right-0 h-0.5"
                style={{ background: `linear-gradient(90deg, transparent, ${tc}, #3b82f6, transparent)` }}
              />
              <div className="flex items-center justify-center gap-2.5 mb-4">
                <div className="w-4 h-4 rounded-full flex-shrink-0"
                  style={{ backgroundColor: tc, boxShadow: `0 0 10px ${tc}` }} />
                <span className="font-orbitron text-lg font-bold text-white"
                  style={{ fontFamily: 'var(--font-orbitron)' }}>
                  {winner!.team_name}
                </span>
              </div>
              <div className="h-px bg-slate-700/50 mb-4" />
              <div className="text-xs text-slate-500 uppercase tracking-[0.25em] font-semibold mb-1">
                Completion Time
              </div>
              <div
                className="font-mono-gamma text-5xl font-black tabular-nums"
                style={{ fontFamily: 'var(--font-mono)', color: tc, textShadow: `0 0 30px ${tc}90` }}
              >
                {formatTime(winner!.finish_time - winner!.start_time)}
              </div>
            </div>

            <div className="px-4 py-3 rounded-xl bg-indigo-950/30 border border-indigo-500/20">
              <p className="text-slate-300 text-sm leading-relaxed">
                🎉 Outstanding work! Your team has successfully breached the system first. Congratulations!
              </p>
            </div>
          </>
        ) : (
          /* ── GAME OVER screen ── */
          <>
            <div className="flex justify-center">
              <div
                className="w-24 h-24 rounded-3xl flex items-center justify-center text-5xl"
                style={{
                  background: 'rgba(220,38,38,0.1)',
                  border: '2px solid rgba(220,38,38,0.4)',
                  boxShadow: '0 0 40px rgba(220,38,38,0.3)',
                }}
              >
                ⏱
              </div>
            </div>

            <div className="space-y-1">
              <div
                className="font-orbitron text-4xl font-black tracking-widest text-red-400"
                style={{ fontFamily: 'var(--font-orbitron)', textShadow: '0 0 30px rgba(220,38,38,0.5)' }}
              >
                GAME OVER
              </div>
              {team && (
                <div className="flex items-center justify-center gap-2 mt-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: team.team_color }} />
                  <span className="text-slate-400 text-sm">{team.team_name}</span>
                </div>
              )}
            </div>

            <div
              className="gamma-card rounded-2xl p-6 relative overflow-hidden"
              style={{ border: '1px solid rgba(220,38,38,0.25)' }}
            >
              <div
                className="absolute top-0 left-0 right-0 h-0.5"
                style={{ background: 'linear-gradient(90deg, transparent, #dc2626, transparent)' }}
              />
              <p className="text-slate-400 text-sm leading-relaxed">
                Time has run out. The mission is over.
                {winner && (
                  <span className="block mt-3 text-slate-500 text-xs">
                    {winner.team_name} completed the mission in {formatTime(winner.finish_time - winner.start_time)}.
                  </span>
                )}
              </p>
            </div>
          </>
        )}

        <p className="text-xs text-slate-700 tracking-wide">Gammatech · Operation System Breach</p>
      </div>
    </main>
  );
}
