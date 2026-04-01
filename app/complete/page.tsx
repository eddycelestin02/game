'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import type { TeamState } from '@/lib/gameState';
import cfg from '@/lib/gameConfig';

const ReactConfetti = dynamic(() => import('react-confetti'), { ssr: false });

function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60).toString().padStart(2, '0');
  const s = (total % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export default function CompletePage() {
  const router = useRouter();
  const [team, setTeam] = useState<TeamState | null>(null);
  const [showConfetti, setShowConfetti] = useState(true);
  const [windowSize, setWindowSize] = useState({ width: 0, height: 0 });
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const raw = sessionStorage.getItem('team');
    if (!raw) { router.replace('/'); return; }
    const t: TeamState = JSON.parse(raw);
    if (t.status !== 'COMPLETED') { router.replace('/play'); return; }
    setTeam(t);

    setWindowSize({ width: window.innerWidth, height: window.innerHeight });

    // SFX on mission complete
    new Audio('/sounds/sfx/finish.mp3').play().catch(() => {});

    const stop = setTimeout(() => setShowConfetti(false), 9000);
    const t1 = setTimeout(() => setPhase(1), 100);
    const t2 = setTimeout(() => setPhase(2), 600);
    const t3 = setTimeout(() => setPhase(3), 1100);

    return () => { clearTimeout(stop); clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [router]);

  if (!team) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
      </main>
    );
  }

  const elapsed = team.finish_time - team.start_time;
  const tc = team.team_color;

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 relative overflow-hidden">
      {showConfetti && (
        <ReactConfetti
          width={windowSize.width}
          height={windowSize.height}
          recycle={false}
          numberOfPieces={400}
          colors={[tc, '#ffffff', '#f59e0b', '#34d399', '#a855f7', '#3b82f6', '#ec4899']}
        />
      )}

      {/* Ambient glow from team color */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(ellipse at center, ${tc}18 0%, transparent 65%)`,
        }}
      />
      <div className="scan-beam" />

      <div className="w-full max-w-sm relative z-10 space-y-5 text-center">

        {/* ── Badge ── */}
        {phase >= 1 && (
          <div className="flex justify-center fade-slide-up">
            <div
              className="w-24 h-24 rounded-3xl flex items-center justify-center text-5xl glow-pulse"
              style={{
                background: `linear-gradient(135deg, ${tc}44, ${tc}22)`,
                border: `2px solid ${tc}80`,
                boxShadow: `0 0 40px ${tc}60, 0 0 80px ${tc}30`,
              }}
            >
              {cfg.complete.trophy}
            </div>
          </div>
        )}

        {/* ── Title ── */}
        {phase >= 1 && (
          <div className="fade-slide-up space-y-1">
            <div
              className="font-orbitron text-3xl font-black tracking-tight text-white"
              style={{ fontFamily: 'var(--font-orbitron)', textShadow: '0 0 30px rgba(255,255,255,0.2)' }}
            >
              {cfg.complete.title1}
            </div>
            <div
              className="font-orbitron text-4xl font-black tracking-wider"
              style={{
                fontFamily: 'var(--font-orbitron)',
                background: `linear-gradient(135deg, ${tc}, #3b82f6)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                textShadow: 'none',
                filter: `drop-shadow(0 0 20px ${tc}80)`,
              }}
            >
              {cfg.complete.title2}
            </div>
            <p className="text-slate-400 text-sm tracking-widest uppercase mt-1">
              {cfg.complete.subtitle}
            </p>
          </div>
        )}

        {/* ── Team + Time card ── */}
        {phase >= 2 && (
          <div
            className="gamma-card rounded-2xl p-6 fade-slide-up relative overflow-hidden scanline"
            style={{ borderColor: `${tc}50` }}
          >
            <div
              className="absolute top-0 left-0 right-0 h-0.5"
              style={{ background: `linear-gradient(90deg, transparent, ${tc}, #3b82f6, transparent)` }}
            />

            {/* Team name */}
            <div className="flex items-center justify-center gap-2.5 mb-4">
              <div
                className="w-4 h-4 rounded-full flex-shrink-0"
                style={{ backgroundColor: tc, boxShadow: `0 0 10px ${tc}` }}
              />
              <span
                className="font-orbitron text-lg font-bold text-white"
                style={{ fontFamily: 'var(--font-orbitron)' }}
              >
                {team.team_name}
              </span>
            </div>

            {/* Divider */}
            <div className="h-px bg-slate-700/50 mb-4" />

            {/* Time */}
            <div>
              <div className="text-xs text-slate-500 uppercase tracking-[0.25em] font-semibold mb-1">
                {cfg.complete.completionTimeLabel}
              </div>
              <div
                className="font-mono-gamma text-5xl font-black tabular-nums"
                style={{
                  fontFamily: 'var(--font-mono)',
                  color: tc,
                  textShadow: `0 0 30px ${tc}90`,
                }}
              >
                {formatTime(elapsed)}
              </div>
            </div>
          </div>
        )}

        {/* ── Congrats message ── */}
        {phase >= 3 && (
          <div className="fade-slide-up px-4 py-3 rounded-xl bg-indigo-950/30 border border-indigo-500/20">
            <p className="text-slate-300 text-sm leading-relaxed">
              {cfg.complete.congratsMessage}
            </p>
          </div>
        )}

        <p className="text-slate-700 text-xs tracking-wide">
          {cfg.complete.footer}
        </p>
      </div>
    </main>
  );
}
