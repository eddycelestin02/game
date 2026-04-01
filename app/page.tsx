'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import cfg from '@/lib/gameConfig';

export function GammaLogo() {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative">
        <div
          className="w-42 h-34 rounded-2xl flex items-center justify-center text-3xl font-bold"
          style={{ background: 'transparent', fontFamily: 'var(--font-orbitron)' }}
        >
          <Image width={860} height={860} src="/GTECH.png" alt="Gamma Logo" className="w-auto h-auto" />
        </div>
      </div>
    </div>
  );
}

type GamePhase = 'waiting' | 'running' | 'over';

interface GameStatus {
  phase: GamePhase;
  winner: { team_id: string; team_name: string; team_color: string } | null;
}

// ── Waiting screen ────────────────────────────────────────────────────────────
function WaitingScreen() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 relative overflow-hidden">
      <div className="scan-beam" />
      <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full opacity-10 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #a855f7, transparent)', filter: 'blur(60px)' }} />
      <div className="absolute bottom-1/4 right-1/4 w-48 h-48 rounded-full opacity-8 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #3b82f6, transparent)', filter: 'blur(50px)' }} />

      <div className="w-full max-w-sm relative z-10 text-center space-y-8 fade-slide-up">
        <GammaLogo />

        <div className="space-y-2">
          <h1 className="font-orbitron text-2xl font-black tracking-tight text-white"
            style={{ fontFamily: 'var(--font-orbitron)' }}>
            {cfg.login.title}
          </h1>
          <h2 className="text-shimmer font-orbitron text-xl font-black tracking-widest"
            style={{ fontFamily: 'var(--font-orbitron)' }}>
            {cfg.login.subtitle}
          </h2>
        </div>

        <div
          className="gamma-card rounded-2xl p-8 relative overflow-hidden scanline"
          style={{ border: '1px solid rgba(99,102,241,0.3)' }}
        >
          <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
            style={{ background: 'linear-gradient(90deg, #9333ea, #2563eb, #db2777)' }} />

          <div className="flex flex-col items-center gap-5">
            {/* Pulsing dot */}
            <div className="relative flex items-center justify-center">
              <div className="w-16 h-16 rounded-full flex items-center justify-center"
                style={{ background: 'rgba(99,102,241,0.1)', border: '2px solid rgba(99,102,241,0.3)' }}>
                <div className="w-4 h-4 rounded-full bg-indigo-400 animate-pulse"
                  style={{ boxShadow: '0 0 16px #6366f1' }} />
              </div>
              <div className="absolute w-20 h-20 rounded-full animate-ping opacity-20"
                style={{ border: '2px solid #6366f1' }} />
            </div>

            <div>
              <p className="font-orbitron text-sm font-bold text-indigo-300 tracking-[0.2em] uppercase"
                style={{ fontFamily: 'var(--font-orbitron)' }}>
                Waiting for Game to Start
              </p>
              <p className="text-slate-500 text-xs mt-2 tracking-wide">
                Stand by — the admin will start the game shortly.
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-600 tracking-wide">{cfg.login.footer}</p>
      </div>
    </main>
  );
}

// ── Game Over screen (for teams who didn't win) ───────────────────────────────
function GameOverScreen() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 relative overflow-hidden">
      <div className="scan-beam" />
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse at center, rgba(220,38,38,0.08) 0%, transparent 65%)' }} />

      <div className="w-full max-w-sm relative z-10 text-center space-y-6 fade-slide-up">
        <GammaLogo />

        <div
          className="gamma-card rounded-2xl p-8 relative overflow-hidden"
          style={{ border: '1px solid rgba(220,38,38,0.3)' }}
        >
          <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
            style={{ background: 'linear-gradient(90deg, #dc2626, #7f1d1d)' }} />

          <div className="flex flex-col items-center gap-4">
            <div className="text-6xl">⏱</div>
            <div>
              <p className="font-orbitron text-2xl font-black text-red-400 tracking-widest"
                style={{ fontFamily: 'var(--font-orbitron)' }}>
                GAME OVER
              </p>
              <p className="text-slate-400 text-sm mt-2 leading-relaxed">
                Time has run out. The mission is over.
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-600 tracking-wide">{cfg.login.footer}</p>
      </div>
    </main>
  );
}

// ── Login form ────────────────────────────────────────────────────────────────
function LoginForm() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login_code: code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? cfg.login.errorDefault);
        return;
      }
      sessionStorage.setItem('team', JSON.stringify(data.team));
      router.push('/play');
    } catch {
      setError(cfg.login.errorConnection);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 relative overflow-hidden">
      <div className="scan-beam" />
      <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full opacity-10 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #a855f7, transparent)', filter: 'blur(60px)' }} />
      <div className="absolute bottom-1/4 right-1/4 w-48 h-48 rounded-full opacity-8 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #3b82f6, transparent)', filter: 'blur(50px)' }} />
      <div className="absolute top-3/4 left-1/2 w-40 h-40 rounded-full opacity-8 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #ec4899, transparent)', filter: 'blur(50px)' }} />

      <div className="w-full max-w-sm relative z-10 fade-slide-up">
        <div className="flex flex-col items-center mb-8">
          <GammaLogo />
          <div className="mt-5 text-center">
            <h1 className="font-orbitron text-2xl font-black tracking-tight text-white"
              style={{ fontFamily: 'var(--font-orbitron)' }}>
              {cfg.login.title}
            </h1>
            <h2 className="text-shimmer font-orbitron text-xl font-black tracking-widest"
              style={{ fontFamily: 'var(--font-orbitron)' }}>
              {cfg.login.subtitle}
            </h2>
            <p className="mt-2 text-slate-400 text-sm tracking-wide">{cfg.login.tagline}</p>
          </div>
        </div>

        <div className="gamma-card rounded-2xl p-6 border-glow relative scanline">
          <div className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
            style={{ background: 'linear-gradient(90deg, #9333ea, #2563eb, #db2777)' }} />

          <div className="mb-5 pt-1">
            <div className="font-orbitron text-xs tracking-[0.25em] text-indigo-400 uppercase mb-1"
              style={{ fontFamily: 'var(--font-orbitron)' }}>
              {cfg.login.agentIdLabel}
            </div>
            <p className="text-slate-400 text-sm leading-relaxed">{cfg.login.agentIdDescription}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="code" className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2">
                {cfg.login.accessCodeLabel}
              </label>
              <input
                id="code"
                type="text"
                value={code}
                onChange={e => setCode(e.target.value.toUpperCase())}
                placeholder="Enter team code"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                className="gamma-input w-full rounded-xl px-4 py-3 text-lg tracking-widest"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-950/40 border border-red-500/30 shake">
                <span className="text-red-400 text-xs">⚠</span>
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !code.trim()}
              className="gamma-btn w-full text-white font-bold py-3.5 rounded-xl text-sm tracking-widest uppercase"
              style={{ fontFamily: 'var(--font-orbitron)' }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {cfg.login.submitLoading}
                </span>
              ) : (
                cfg.login.submitButton
              )}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-slate-600 tracking-wide">{cfg.login.footer}</p>
      </div>
    </main>
  );
}

// ── Root page — polls game-status and shows the right screen ──────────────────
export default function LoginPage() {
  const [status, setStatus] = useState<GameStatus | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  async function fetchStatus() {
    try {
      const res = await fetch('/api/game-status');
      if (res.ok) setStatus(await res.json());
    } catch { /* ignore */ }
  }

  useEffect(() => {
    fetchStatus();
    intervalRef.current = setInterval(fetchStatus, 2000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  if (!status) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
      </main>
    );
  }

  if (status.phase === 'waiting') return <WaitingScreen />;
  if (status.phase === 'over') return <GameOverScreen />;
  return <LoginForm />;
}
