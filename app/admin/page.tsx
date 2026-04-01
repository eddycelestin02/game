'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { TeamState, TimerState, EventEntry } from '@/lib/gameState';
import cfg from '@/lib/gameConfig';
import { GammaLogo } from '../page';

// ── Types ─────────────────────────────────────────────────────────────────────

interface GameSnapshot {
  teams: TeamState[];
  timer: TimerState;
  remaining_ms: number;
  events: EventEntry[];
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function formatMs(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60).toString().padStart(2, '0');
  const s = (total % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function completionTime(team: TeamState): number {
  if (team.status !== 'COMPLETED') return 0;
  return team.finish_time - team.start_time;
}

function sortedTeams(teams: TeamState[]): TeamState[] {
  return [...teams].sort((a, b) => {
    if (a.status === 'COMPLETED' && b.status !== 'COMPLETED') return -1;
    if (b.status === 'COMPLETED' && a.status !== 'COMPLETED') return 1;
    if (a.status === 'COMPLETED' && b.status === 'COMPLETED') {
      return completionTime(a) - completionTime(b);
    }
    return a.team_id.localeCompare(b.team_id);
  });
}

const STATUS_COLORS: Record<string, string> = {
  NOT_STARTED: 'bg-slate-800 text-slate-400',
  IN_PROGRESS:  'bg-blue-950 text-blue-300 border border-blue-500/30',
  COMPLETED:    'bg-green-950 text-green-300 border border-green-500/30',
  TIME_UP:      'bg-red-950 text-red-300 border border-red-500/30',
};

const RANK_ICONS = ['🥇', '🥈', '🥉'];

// ── Sub-components ─────────────────────────────────────────────────────────────

function GammaHeader({ onLogout }: { onLogout: () => void }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className="w-42 h-34 rounded-2xl flex items-center justify-center text-3xl font-bold"
        style={{
          background: 'transparent',
          fontFamily: 'var(--font-orbitron)',
        }}
      >
        <GammaLogo />
      </div>
      <div>
        <div
          className="font-orbitron text-base font-black text-white tracking-wide leading-none"
          style={{ fontFamily: 'var(--font-orbitron)' }}
        >
          {cfg.admin.centerTitle}
        </div>
        <div className="text-indigo-400/70 text-xs tracking-widest uppercase mt-0.5"
          style={{ fontFamily: 'var(--font-orbitron)' }}>
          {cfg.admin.orgTagline}
        </div>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <Link
          href="/admin/display"
          target="_blank"
          className="text-xs text-indigo-400 hover:text-indigo-300 border border-indigo-500/30 hover:border-indigo-400/60 px-3 py-1.5 rounded-lg transition-all tracking-wide"
        >
          {cfg.admin.displayViewLink}
        </Link>
        <button
          onClick={onLogout}
          className="text-xs text-slate-500 hover:text-white border border-slate-700 hover:border-slate-500 px-3 py-1.5 rounded-lg transition-all tracking-wide"
        >
          {cfg.admin.signOutButton}
        </button>
      </div>
    </div>
  );
}

function TeamProgressBar({ team }: { team: TeamState }) {
  const labels = ['Login', ...Array.from({ length: team.total_stages }, (_, i) =>
    i + 1 === team.total_stages ? 'Final' : `S${i + 1}`)];

  return (
    <div className="flex items-center gap-1">
      {labels.map((label, i) => {
        const stepNum = i + 1;
        const done = team.progress_step >= stepNum;
        const active = team.status === 'IN_PROGRESS' && team.progress_step === stepNum - 1 && stepNum > 1;
        return (
          <div key={i} className="flex items-center flex-1 min-w-0">
            <div className="flex flex-col items-center flex-1 min-w-0">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-500 ${
                  active ? 'step-pulse' : ''
                }`}
                style={{
                  backgroundColor: done ? team.team_color : active ? 'transparent' : 'rgba(30,41,59,0.8)',
                  border: done ? 'none' : active ? `2px solid ${team.team_color}` : '2px solid rgba(71,85,105,0.5)',
                  color: done ? '#fff' : active ? team.team_color : 'rgba(148,163,184,0.4)',
                  boxShadow: done ? `0 0 8px ${team.team_color}60` : active ? `0 0 12px ${team.team_color}40` : 'none',
                }}
              >
                {done ? '✓' : stepNum}
              </div>
              <span className="text-slate-600 text-xs mt-0.5 truncate max-w-full">{label}</span>
            </div>
            {i < labels.length - 1 && (
              <div
                className="h-px flex-1 mx-0.5 mt-[-12px] transition-all duration-700"
                style={{ backgroundColor: done ? team.team_color : 'rgba(71,85,105,0.3)' }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function TimerWidget({
  timer,
  remainingMs,
  onAction,
}: {
  timer: TimerState;
  remainingMs: number;
  onAction: (action: string, payload?: Record<string, unknown>) => void;
}) {
  const [customMin, setCustomMin] = useState('30');
  const presets = cfg.admin.timer.presets;
  const urgent = remainingMs < 60_000 && timer.running;
  const pct = Math.min(100, (remainingMs / timer.duration_ms) * 100);

  return (
    <div className="gamma-card rounded-2xl p-5 space-y-4 relative overflow-hidden">
      <div
        className="absolute top-0 left-0 right-0 h-0.5"
        style={{ background: 'linear-gradient(90deg, #9333ea, #2563eb, #ec4899)' }}
      />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">⏱</span>
          <span className="font-orbitron text-sm font-bold text-white tracking-wide"
            style={{ fontFamily: 'var(--font-orbitron)' }}>
            {cfg.admin.timer.title}
          </span>
        </div>
        <div className={`font-orbitron text-xs px-2 py-1 rounded-full ${
          timer.running ? 'bg-green-950 text-green-400 border border-green-500/30' :
          timer.start_time > 0 ? 'bg-yellow-950 text-yellow-400 border border-yellow-500/30' :
          'bg-slate-800 text-slate-400'
        }`} style={{ fontFamily: 'var(--font-orbitron)' }}>
          {timer.running ? cfg.admin.timer.status.live : timer.start_time > 0 ? cfg.admin.timer.status.paused : cfg.admin.timer.status.ready}
        </div>
      </div>

      {/* Big countdown */}
      <div className="text-center py-2">
        <div
          className={`font-orbitron text-6xl font-black tabular-nums tracking-tight leading-none ${
            urgent ? 'timer-urgent' : 'text-white'
          }`}
          style={{
            fontFamily: 'var(--font-mono)',
            textShadow: urgent ? undefined : '0 0 30px rgba(99,102,241,0.4)',
          }}
        >
          {formatMs(remainingMs)}
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full bg-slate-800/60 rounded-full h-2 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${pct}%`,
            background: urgent
              ? 'linear-gradient(90deg, #dc2626, #f87171)'
              : 'linear-gradient(90deg, #9333ea, #2563eb, #ec4899)',
            boxShadow: urgent ? '0 0 8px #f87171' : '0 0 8px rgba(147,51,234,0.6)',
          }}
        />
      </div>

      {/* Presets */}
      <div className="flex gap-2 flex-wrap items-center">
        <span className="text-xs text-slate-600 uppercase tracking-widest">{cfg.admin.timer.durationLabel}</span>
        {presets.map(m => (
          <button key={m} disabled={timer.running}
            onClick={() => onAction('set_duration', { minutes: m })}
            className="px-2.5 py-1 rounded-lg text-xs bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 transition border border-slate-700 hover:border-slate-600">
            {m}m
          </button>
        ))}
        <div className="flex items-center gap-1 ml-auto">
          <input type="number" min={1} max={180} value={customMin} disabled={timer.running}
            onChange={e => setCustomMin(e.target.value)}
            className="w-14 px-2 py-1 rounded-lg bg-slate-800 text-white text-xs border border-slate-700 disabled:opacity-40 text-center" />
          <button disabled={timer.running}
            onClick={() => onAction('set_duration', { minutes: parseInt(customMin) })}
            className="px-2.5 py-1 rounded-lg text-xs bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 border border-slate-700 transition">
            {cfg.admin.timer.setButton}
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="flex gap-2 flex-wrap">
        {!timer.running && timer.start_time === 0 && (
          <button onClick={() => onAction('start')}
            className="flex-1 px-4 py-2 rounded-xl text-sm font-bold text-white transition"
            style={{ background: 'linear-gradient(135deg, #16a34a, #22c55e)', boxShadow: '0 0 20px rgba(34,197,94,0.4)' }}>
            {cfg.admin.timer.controls.start}
          </button>
        )}
        {timer.running && (
          <button onClick={() => onAction('pause')}
            className="flex-1 px-4 py-2 rounded-xl text-sm font-bold text-white bg-amber-700 hover:bg-amber-600 transition">
            {cfg.admin.timer.controls.pause}
          </button>
        )}
        {!timer.running && timer.start_time > 0 && (
          <button onClick={() => onAction('resume')}
            className="flex-1 px-4 py-2 rounded-xl text-sm font-bold text-white transition"
            style={{ background: 'linear-gradient(135deg, #16a34a, #22c55e)', boxShadow: '0 0 20px rgba(34,197,94,0.4)' }}>
            {cfg.admin.timer.controls.resume}
          </button>
        )}
        <button onClick={() => onAction('reset')}
          className="px-4 py-2 rounded-xl text-sm font-bold text-slate-300 bg-slate-700 hover:bg-slate-600 transition">
          {cfg.admin.timer.controls.reset}
        </button>
        <button onClick={() => onAction('end')}
          className="px-4 py-2 rounded-xl text-sm font-bold text-white bg-red-800 hover:bg-red-700 transition">
          {cfg.admin.timer.controls.end}
        </button>
      </div>
    </div>
  );
}

function AudioPanel({ remainingMs, timerRunning }: { remainingMs: number; timerRunning: boolean }) {
  const bgRef = useRef<HTMLAudioElement | null>(null);
  const loopRef = useRef<HTMLAudioElement | null>(null);
  const [volume, setVolumeState] = useState(0.5);
  // 'idle' | 'background' | 'loop'
  const [phase, setPhase] = useState<'idle' | 'background' | 'loop'>('idle');
  const phaseRef = useRef<'idle' | 'background' | 'loop'>('idle');

  function applyVolume(v: number) {
    if (bgRef.current) bgRef.current.volume = v;
    if (loopRef.current) loopRef.current.volume = v;
  }

  function setVol(v: number) {
    setVolumeState(v);
    applyVolume(v);
  }

  function playBackground() {
    if (loopRef.current) { loopRef.current.pause(); loopRef.current.currentTime = 0; }
    bgRef.current!.volume = volume;
    bgRef.current!.play().catch(() => {});
    setPhase('background');
    phaseRef.current = 'background';
  }

  function stopAll() {
    if (bgRef.current) { bgRef.current.pause(); bgRef.current.currentTime = 0; }
    if (loopRef.current) { loopRef.current.pause(); loopRef.current.currentTime = 0; }
    setPhase('idle');
    phaseRef.current = 'idle';
  }

  function pauseBackground() {
    bgRef.current?.pause();
    setPhase('idle');
    phaseRef.current = 'idle';
  }

  // Auto-start background.mp3 when timer starts; stop everything when timer stops/resets
  useEffect(() => {
    if (timerRunning && phaseRef.current === 'idle') {
      if (bgRef.current) {
        bgRef.current.volume = volume;
        bgRef.current.play().catch(() => {});
      }
      phaseRef.current = 'background';
      setTimeout(() => setPhase('background'), 0);
    } else if (!timerRunning && phaseRef.current === 'background') {
      bgRef.current?.pause();
      phaseRef.current = 'idle';
      setTimeout(() => setPhase('idle'), 0);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timerRunning]);

  // Switch from background → loop when 1 minute remains
  useEffect(() => {
    if (!timerRunning) return;
    if (remainingMs <= 60_000 && remainingMs > 0 && phaseRef.current === 'background') {
      if (bgRef.current) { bgRef.current.pause(); bgRef.current.currentTime = 0; }
      loopRef.current!.volume = volume;
      loopRef.current!.play().catch(() => {});
      phaseRef.current = 'loop';
      setTimeout(() => setPhase('loop'), 0);
    }
  }, [remainingMs, timerRunning, volume]);

  // Stop all audio when timer ends (remainingMs hits 0)
  useEffect(() => {
    if (remainingMs === 0 && phaseRef.current !== 'idle') {
      if (bgRef.current) { bgRef.current.pause(); bgRef.current.currentTime = 0; }
      if (loopRef.current) { loopRef.current.pause(); loopRef.current.currentTime = 0; }
      phaseRef.current = 'idle';
      setTimeout(() => setPhase('idle'), 0);
    }
  }, [remainingMs]);

  const isBackground = phase === 'background';
  const isLoop = phase === 'loop';

  return (
    <div className="gamma-card rounded-2xl p-5 space-y-4 relative overflow-hidden">
      <div
        className="absolute top-0 left-0 right-0 h-0.5"
        style={{ background: 'linear-gradient(90deg, #9333ea, #2563eb, #ec4899)' }}
      />
      <div className="flex items-center gap-2">
        <span className="text-lg">🔊</span>
        <span className="font-orbitron text-sm font-bold text-white tracking-wide"
          style={{ fontFamily: 'var(--font-orbitron)' }}>
          {cfg.admin.audio.title}
        </span>
        {isLoop && (
          <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-red-950 text-red-400 border border-red-500/30 animate-pulse"
            style={{ fontFamily: 'var(--font-orbitron)' }}>
            ⚠ FINAL MINUTE
          </span>
        )}
        {isBackground && !isLoop && (
          <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-green-950 text-green-400 border border-green-500/30"
            style={{ fontFamily: 'var(--font-orbitron)' }}>
            ♫ PLAYING
          </span>
        )}
      </div>

      <audio ref={bgRef} src="/sounds/music/background.mp3" loop />
      <audio ref={loopRef} src="/sounds/sfx/loop.mp3" loop />

      <div className="space-y-2">
        <p className="text-xs text-slate-600 uppercase tracking-widest font-semibold">{cfg.admin.audio.bgLabel}</p>
        <p className="text-xs text-slate-500 italic">
          {isLoop
            ? 'Loop track playing — final minute!'
            : isBackground
            ? 'Background music playing. Will auto-switch to loop at 1 min.'
            : 'Play background music. Auto-switches to loop track at 1 min remaining.'}
        </p>
        <div className="flex gap-2 flex-wrap">
          <button onClick={playBackground} disabled={isBackground || isLoop}
            className="px-3 py-1.5 text-xs rounded-lg bg-green-900 hover:bg-green-800 border-green-700 disabled:opacity-40 text-white transition border">
            ▶ Play
          </button>
          <button onClick={pauseBackground} disabled={!isBackground}
            className="px-3 py-1.5 text-xs rounded-lg bg-amber-900 hover:bg-amber-800 border-amber-700 disabled:opacity-40 text-white transition border">
            ⏸ Pause
          </button>
          <button onClick={stopAll} disabled={phase === 'idle'}
            className="px-3 py-1.5 text-xs rounded-lg bg-slate-800 hover:bg-slate-700 border-slate-600 disabled:opacity-40 text-white transition border">
            ⏹ Stop
          </button>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-slate-600 text-xs">Vol</span>
          <input type="range" min={0} max={1} step={0.05} value={volume}
            onChange={e => setVol(parseFloat(e.target.value))}
            className="flex-1 accent-indigo-500 h-1.5" />
          <span className="text-slate-400 text-xs w-8 text-right">{Math.round(volume * 100)}%</span>
        </div>
      </div>
    </div>
  );
}

function EventFeed({ events }: { events: EventEntry[] }) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [events]);

  return (
    <div className="gamma-card rounded-2xl p-5 space-y-3 relative overflow-hidden">
      <div
        className="absolute top-0 left-0 right-0 h-0.5"
        style={{ background: 'linear-gradient(90deg, #9333ea, #2563eb, #ec4899)' }}
      />
      <div className="flex items-center gap-2">
        <span className="text-lg">📡</span>
        <span className="font-orbitron text-sm font-bold text-white tracking-wide"
          style={{ fontFamily: 'var(--font-orbitron)' }}>
          {cfg.admin.liveFeed.title}
        </span>
        {events.length > 0 && (
          <span className="ml-auto w-2 h-2 rounded-full bg-green-400 animate-pulse" />
        )}
      </div>
      <div className="h-44 overflow-y-auto space-y-1.5 pr-1" style={{ scrollbarWidth: 'thin' }}>
        {events.length === 0 && (
          <p className="text-slate-600 text-xs italic font-mono-gamma tracking-wide">
            {cfg.admin.liveFeed.empty}
          </p>
        )}
        {[...events].reverse().map(ev => (
          <div key={ev.id} className="flex gap-2.5 text-xs font-mono-gamma">
            <span className="text-indigo-500/60 flex-shrink-0 tabular-nums">
              {new Date(ev.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
            <span className="text-slate-300">{ev.message}</span>
          </div>
        ))}
        <div ref={endRef} />
      </div>
    </div>
  );
}

// ── Main Admin Page ────────────────────────────────────────────────────────────

export default function AdminPage() {
  const router = useRouter();
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [remainingMs, setRemainingMs] = useState(30 * 60 * 1000);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  function startLocalTick(timer: TimerState, serverRemaining: number) {
    if (tickRef.current) clearInterval(tickRef.current);
    if (!timer.running) { setRemainingMs(serverRemaining); return; }
    const base = Date.now();
    tickRef.current = setInterval(() => {
      const elapsed = Date.now() - base;
      setRemainingMs(Math.max(0, serverRemaining - elapsed));
    }, 250);
  }

  useEffect(() => {
    const es = new EventSource('/api/sse');

    es.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.type === 'snapshot') {
        const d = msg.data;
        setSnapshot({ teams: d.teams, timer: d.timer, remaining_ms: d.remaining_ms ?? 30*60*1000, events: d.events });
        startLocalTick(d.timer, d.remaining_ms ?? 30*60*1000);
      } else if (msg.type === 'progress') {
        setSnapshot(prev => {
          if (!prev) return prev;
          return { ...prev, teams: prev.teams.map((t: TeamState) => t.team_id === msg.data.team_id ? msg.data : t) };
        });
      } else if (msg.type === 'timer') {
        fetch('/api/admin/progress').then(r => r.json()).then(d => {
          startLocalTick(msg.data, d.remaining_ms);
          setSnapshot(prev => prev ? { ...prev, timer: msg.data, remaining_ms: d.remaining_ms } : prev);
        });
      } else if (msg.type === 'event') {
        setSnapshot(prev => prev ? { ...prev, events: [...prev.events, msg.data] } : prev);
      } else if (msg.type === 'team_complete') {
        new Audio('/sounds/sfx/finish.mp3').play().catch(() => {});
      } else if (msg.type === 'timer_end') {
        new Audio('/sounds/sfx/alert.wav').play().catch(() => {});
        new Audio('/sounds/sfx/end.mp3').play().catch(() => {});
        if (tickRef.current) clearInterval(tickRef.current);
        setRemainingMs(0);
      }
    };

    fetch('/api/admin/progress').then(r => r.json()).then((d: GameSnapshot) => {
      setSnapshot(d);
      startLocalTick(d.timer, d.remaining_ms);
    });

    return () => { es.close(); if (tickRef.current) clearInterval(tickRef.current); };
  }, []);

  const timerAction = useCallback(async (action: string, payload?: Record<string, unknown>) => {
    await fetch('/api/admin/timer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...payload }),
    });
  }, []);

  async function handleLogout() {
    await fetch('/api/admin/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
    router.replace('/admin/login');
  }

  if (!snapshot) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
        <p className="font-orbitron text-xs text-slate-500 tracking-widest"
          style={{ fontFamily: 'var(--font-orbitron)' }}>
          {cfg.admin.loadingText}
        </p>
      </main>
    );
  }

  const ranked = sortedTeams(snapshot.teams);
  const completedCount = snapshot.teams.filter(t => t.status === 'COMPLETED').length;
  const inProgressCount = snapshot.teams.filter(t => t.status === 'IN_PROGRESS').length;

  return (
    <main className="min-h-screen p-4 lg:p-6 relative overflow-hidden">
      <div className="scan-beam" />
      <div className="max-w-7xl mx-auto space-y-5 relative z-10">

        {/* ── Header ── */}
        <div className="gamma-card rounded-2xl px-5 py-4">
          <GammaHeader onLogout={handleLogout} />
          {/* Stats strip */}
          <div className="flex gap-3 mt-3 pt-3 border-t border-slate-800 flex-wrap">
            {[
              { label: cfg.admin.stats.active, value: inProgressCount, color: 'text-blue-400' },
              { label: cfg.admin.stats.completed, value: completedCount, color: 'text-green-400' },
              { label: cfg.admin.stats.total, value: snapshot.teams.length, color: 'text-slate-300' },
            ].map(stat => (
              <div key={stat.label} className="flex items-center gap-2">
                <span className={`font-orbitron text-xl font-black ${stat.color}`}
                  style={{ fontFamily: 'var(--font-orbitron)' }}>{stat.value}</span>
                <span className="text-xs text-slate-600 uppercase tracking-wide">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Timer + Audio ── */}
        <div className="grid grid-cols-1 lg:grid-cols-1 gap-4">
          <TimerWidget timer={snapshot.timer} remainingMs={remainingMs} onAction={timerAction} />
          <AudioPanel remainingMs={remainingMs} timerRunning={snapshot.timer.running} />
        </div>

        {/* ── Team Progress ── */}
        <div className="gamma-card rounded-2xl p-5 space-y-5">
          <div className="flex items-center gap-2">
            <span className="text-lg">📊</span>
            <span className="font-orbitron text-sm font-bold text-white tracking-wide"
              style={{ fontFamily: 'var(--font-orbitron)' }}>
              {cfg.admin.teamProgress.title}
            </span>
          </div>
          <div className="divide-y divide-slate-800/60">
            {snapshot.teams.map(team => (
              <div key={team.team_id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: team.team_color, boxShadow: `0 0 6px ${team.team_color}` }}
                    />
                    <span className="font-semibold text-sm text-white">{team.team_name}</span>
                    <span className={`status-badge ${STATUS_COLORS[team.status]}`}>
                      {cfg.admin.statusLabels[team.status as keyof typeof cfg.admin.statusLabels]}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    {team.status === 'COMPLETED' && (
                      <span className="text-green-400 font-mono-gamma font-bold">
                        ✅ {formatMs(completionTime(team))}
                      </span>
                    )}
                    {team.status === 'IN_PROGRESS' && (
                      <span className="text-slate-400">Stage {team.current_stage}/{team.total_stages}</span>
                    )}
                    {team.wrong_attempts > 0 && (
                      <span className="text-red-400">{team.wrong_attempts} ✗</span>
                    )}
                  </div>
                </div>
                <TeamProgressBar team={team} />
              </div>
            ))}
          </div>
        </div>

        {/* ── Leaderboard + Feed ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* Leaderboard */}
          <div className="gamma-card rounded-2xl p-5 space-y-4 relative overflow-hidden">
            <div
              className="absolute top-0 left-0 right-0 h-0.5"
              style={{ background: 'linear-gradient(90deg, #9333ea, #2563eb, #ec4899)' }}
            />
            <div className="flex items-center gap-2">
              <span className="text-lg">🏆</span>
              <span className="font-orbitron text-sm font-bold text-white tracking-wide"
                style={{ fontFamily: 'var(--font-orbitron)' }}>
                {cfg.admin.leaderboard.title}
              </span>
            </div>
            <div className="space-y-2">
              {ranked.map((team, idx) => (
                <div
                  key={team.team_id}
                  className={`flex items-center gap-3 p-3 rounded-xl transition-all ${
                    team.status === 'COMPLETED' ? 'border' : 'bg-slate-900/40'
                  }`}
                  style={team.status === 'COMPLETED' ? {
                    backgroundColor: `${team.team_color}12`,
                    borderColor: `${team.team_color}35`,
                    boxShadow: `0 0 20px ${team.team_color}15`,
                  } : {}}
                >
                  <span className="text-xl w-8 text-center flex-shrink-0">
                    {team.status === 'COMPLETED' && idx < 3 ? RANK_ICONS[idx] : (
                      <span className="text-slate-600 text-sm font-mono-gamma">#{idx + 1}</span>
                    )}
                  </span>
                  <div
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: team.team_color }}
                  />
                  <span className="flex-1 text-sm font-medium text-white">{team.team_name}</span>
                  <span className={`text-sm font-mono-gamma font-semibold ${
                    team.status === 'COMPLETED' ? 'text-green-400' : 'text-slate-500'
                  }`}>
                    {team.status === 'COMPLETED'
                      ? formatMs(completionTime(team))
                      : cfg.admin.statusLabels[team.status as keyof typeof cfg.admin.statusLabels]}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <EventFeed events={snapshot.events} />
        </div>

        {/* ── Detail table ── */}
        <div className="gamma-card rounded-2xl p-5 overflow-x-auto">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-lg">📋</span>
            <span className="font-orbitron text-sm font-bold text-white tracking-wide"
              style={{ fontFamily: 'var(--font-orbitron)' }}>
              {cfg.admin.fullStatus.title}
            </span>
          </div>
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="text-slate-600 border-b border-slate-800">
                {cfg.admin.fullStatus.headers.map(h => (
                  <th key={h} className="pb-2 pr-4 text-xs uppercase tracking-widest font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {snapshot.teams.map(team => (
                <tr key={team.team_id} className="text-slate-300">
                  <td className="py-2.5 pr-4">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: team.team_color }} />
                      <span className="font-medium">{team.team_name}</span>
                    </div>
                  </td>
                  <td className="py-2.5 pr-4">
                    <span className={`status-badge ${STATUS_COLORS[team.status]}`}>
                      {cfg.admin.statusLabels[team.status as keyof typeof cfg.admin.statusLabels]}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 font-mono-gamma text-xs">
                    {team.current_stage > 0 ? `${team.current_stage}/${team.total_stages}` : '—'}
                  </td>
                  <td className="py-2.5 pr-4">
                    <div className="flex items-center gap-2">
                      <div className="w-20 bg-slate-800 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${team.progress_percent}%`, backgroundColor: team.team_color }}
                        />
                      </div>
                      <span className="text-slate-500 text-xs">{team.progress_percent}%</span>
                    </div>
                  </td>
                  <td className="py-2.5 pr-4 text-red-400 font-mono-gamma text-xs">
                    {team.wrong_attempts || '—'}
                  </td>
                  <td className="py-2.5 font-mono-gamma text-xs">
                    {team.status === 'COMPLETED'
                      ? <span className="text-green-400">{formatMs(completionTime(team))}</span>
                      : team.start_time > 0
                      ? <span className="text-slate-400">{formatMs(nowMs - team.start_time)}</span>
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
