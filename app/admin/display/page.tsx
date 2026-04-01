'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { TeamState, TimerState, EventEntry } from '@/lib/gameState';
import cfg from '@/lib/gameConfig';

// ── Types ──────────────────────────────────────────────────────────────────────

interface GameSnapshot {
  teams: TeamState[];
  timer: TimerState;
  remaining_ms: number;
  events: EventEntry[];
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function pad(n: number, w = 2) { return n.toString().padStart(w, '0'); }

function splitTime(ms: number) {
  const total = Math.max(0, ms);
  const h  = Math.floor(total / 3_600_000);
  const m  = Math.floor((total % 3_600_000) / 60_000);
  const s  = Math.floor((total % 60_000) / 1_000);
  const cs = Math.floor((total % 1_000) / 10);
  return { h, m, s, cs };
}

function formatElapsed(ms: number) {
  const { m, s } = splitTime(ms);
  return `${pad(m)}:${pad(s)}`;
}

function sortedTeams(teams: TeamState[]): TeamState[] {
  return [...teams].sort((a, b) => {
    if (a.status === 'COMPLETED' && b.status !== 'COMPLETED') return -1;
    if (b.status === 'COMPLETED' && a.status !== 'COMPLETED') return 1;
    if (a.status === 'COMPLETED' && b.status === 'COMPLETED')
      return (a.finish_time - a.start_time) - (b.finish_time - b.start_time);
    return a.team_id.localeCompare(b.team_id);
  });
}

// ── CTU-Style Clock Face ───────────────────────────────────────────────────────

function CtUClock({
  remainingMs,
  totalMs,
  running,
}: {
  remainingMs: number;
  totalMs: number;
  running: boolean;
}) {
  const pct     = totalMs > 0 ? Math.max(0, Math.min(1, remainingMs / totalMs)) : 1;
  const arcR    = 120;
  const outerR  = 145;
  const innerR  = 88;
  const cx      = 160;
  const cy      = 160;
  const size    = 320;

  const circumference = 2 * Math.PI * arcR;
  const dashoffset    = circumference * (1 - pct);

  const arcColor =
    pct > 0.5  ? '#22c55e' :
    pct > 0.25 ? '#f59e0b' : '#ef4444';

  const glowColor =
    pct > 0.5  ? 'rgba(34,197,94,0.5)'  :
    pct > 0.25 ? 'rgba(245,158,11,0.5)' : 'rgba(239,68,68,0.5)';

  const ticks = Array.from({ length: 60 }, (_, i) => {
    const angle   = (i / 60) * 2 * Math.PI - Math.PI / 2;
    const isMajor = i % 5 === 0;
    const r1 = outerR - (isMajor ? 16 : 9);
    return {
      x1: cx + r1     * Math.cos(angle),
      y1: cy + r1     * Math.sin(angle),
      x2: cx + outerR * Math.cos(angle),
      y2: cy + outerR * Math.sin(angle),
      isMajor,
    };
  });

  const hourLabels = Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * 2 * Math.PI - Math.PI / 2;
    const r     = outerR - 28;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      n: i === 0 ? 12 : i,
    };
  });

  const { h, m, s, cs } = splitTime(remainingMs);
  const timeStr = h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  const urgent  = pct < 0.25 && remainingMs > 0;

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full h-full"
        style={{ maxWidth: '100%', maxHeight: '100%', filter: `drop-shadow(0 0 20px ${glowColor})` }}
      >
        {/* Outer ring */}
        <circle cx={cx} cy={cy} r={outerR + 4} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />

        {/* Arc background */}
        <circle cx={cx} cy={cy} r={arcR} fill="none"
          stroke="rgba(255,255,255,0.06)" strokeWidth="14"
          transform={`rotate(-90 ${cx} ${cy})`} />

        {/* Glow arc */}
        <circle cx={cx} cy={cy} r={arcR} fill="none"
          stroke={arcColor} strokeWidth="22" strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashoffset}
          style={{ transition: 'stroke-dashoffset 0.3s linear, stroke 0.6s ease', opacity: 0.25, filter: 'blur(10px)' }}
          transform={`rotate(-90 ${cx} ${cy})`} />

        {/* Main depleting arc */}
        <circle cx={cx} cy={cy} r={arcR} fill="none"
          stroke={arcColor} strokeWidth="14" strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashoffset}
          style={{ transition: 'stroke-dashoffset 0.3s linear, stroke 0.6s ease' }}
          transform={`rotate(-90 ${cx} ${cy})`} />

        {/* Tick marks */}
        {ticks.map((t, i) => (
          <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2}
            stroke={t.isMajor ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.15)'}
            strokeWidth={t.isMajor ? 2 : 1} />
        ))}

        {/* Hour labels */}
        {hourLabels.map((lb) => (
          <text key={lb.n} x={lb.x} y={lb.y} textAnchor="middle" dominantBaseline="central"
            fill="rgba(148,163,184,0.35)" fontSize="9" fontWeight="600"
            style={{ fontFamily: 'var(--font-mono), monospace', letterSpacing: '0.05em' }}>
            {lb.n}
          </text>
        ))}

        {/* Inner decoration */}
        <circle cx={cx} cy={cy} r={innerR} fill="none" stroke="rgba(99,102,241,0.12)" strokeWidth="1" />
        <circle cx={cx} cy={cy} r={innerR - 10} fill="rgba(8,12,20,0.7)" stroke="none" />

        {/* CTU corner brackets */}
        {[[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx,sy], i) => {
          const bx = cx + sx! * (innerR - 2);
          const by = cy + sy! * (innerR - 2);
          const len = 12;
          return (
            <g key={`bracket-${i}`} stroke={arcColor} strokeWidth="2" opacity="0.6">
              <line x1={bx} y1={by} x2={bx + sx! * len} y2={by} />
              <line x1={bx} y1={by} x2={bx} y2={by + sy! * len} />
            </g>
          );
        })}
      </svg>

      {/* Overlaid text */}
      <div className="absolute inset-0 flex flex-col items-center justify-center select-none pointer-events-none">
        <div className={`mb-2 px-2 py-0.5 rounded text-xs font-bold tracking-widest uppercase ${
          running
            ? 'text-green-400'
            : remainingMs === 0
            ? 'text-red-400'
            : 'text-amber-400'
        }`} style={{ fontFamily: 'var(--font-orbitron)', fontSize: '0.6rem', letterSpacing: '0.25em' }}>
          {running
            ? cfg.display.timerLabels.live
            : remainingMs === 0
            ? cfg.display.timerLabels.ended
            : cfg.display.timerLabels.paused}
        </div>

        <div
          className={`font-black tabular-nums leading-none ${urgent ? 'timer-urgent' : 'text-white'}`}
          style={{
            fontFamily: 'var(--font-mono), monospace',
            fontSize: 'clamp(2rem, 6vw, 3.5rem)',
            textShadow: urgent ? undefined : `0 0 30px ${arcColor}90, 0 0 60px ${arcColor}40`,
            letterSpacing: '0.04em',
          }}
        >
          {timeStr}
        </div>

        <div
          className="font-bold tabular-nums mt-1"
          style={{
            fontFamily: 'var(--font-mono), monospace',
            fontSize: 'clamp(1rem, 2.5vw, 1.5rem)',
            color: arcColor,
            textShadow: `0 0 12px ${arcColor}80`,
            letterSpacing: '0.1em',
          }}
        >
          :{pad(cs)}
        </div>

        <div
          className="mt-2 text-slate-600 tracking-widest uppercase"
          style={{ fontFamily: 'var(--font-orbitron)', fontSize: '0.5rem', letterSpacing: '0.3em' }}
        >
          {cfg.display.timerLabels.realTime}
        </div>
      </div>
    </div>
  );
}

// ── Team Row ───────────────────────────────────────────────────────────────────

function TeamRow({ team, rank }: { team: TeamState; rank: number }) {
  const isComplete = team.status === 'COMPLETED';
  const isActive   = team.status === 'IN_PROGRESS';
  const isTimeUp   = team.status === 'TIME_UP';

  const statusText =
    isComplete ? `✅  ${formatElapsed(team.finish_time - team.start_time)}` :
    isActive   ? `Stage ${team.current_stage} / ${team.total_stages}` :
    isTimeUp   ? cfg.display.teamRow.timeUpText : cfg.display.teamRow.standbyText;

  const statusColor =
    isComplete ? '#22c55e' :
    isActive   ? '#a5b4fc' :
    isTimeUp   ? '#f87171' : '#475569';

  const tc = team.team_color;

  return (
    <div
      className="flex items-center gap-3 px-4 rounded-xl h-full transition-all duration-500"
      style={{
        background: isComplete
          ? `linear-gradient(135deg, ${tc}18, ${tc}08)`
          : isActive
          ? 'rgba(15,22,40,0.7)'
          : 'rgba(10,14,26,0.5)',
        border: `1px solid ${isComplete ? tc + '40' : isActive ? tc + '25' : 'rgba(71,85,105,0.2)'}`,
        boxShadow: isComplete ? `0 0 20px ${tc}20` : 'none',
      }}
    >
      {/* Rank + color dot */}
      <div className="flex items-center gap-2 flex-shrink-0 w-10">
        <span
          className="text-sm font-bold w-5 text-center"
          style={{
            fontFamily: 'var(--font-orbitron)',
            color: isComplete && rank <= 3 ? ['#fbbf24','#94a3b8','#b45309'][rank-1] : '#475569',
            fontSize: '0.7rem',
          }}
        >
          #{rank}
        </span>
        <div
          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
          style={{ backgroundColor: tc, boxShadow: `0 0 ${isActive ? '8px' : '4px'} ${tc}` }}
        />
      </div>

      {/* Team name */}
      <div
        className="font-bold text-white flex-shrink-0 w-28"
        style={{ fontFamily: 'var(--font-orbitron)', fontSize: 'clamp(0.6rem, 1.2vw, 0.8rem)', letterSpacing: '0.05em' }}
      >
        {team.team_name}
      </div>

      {/* Progress steps */}
      <div className="flex items-center gap-1 flex-1 min-w-0">
        {Array.from({ length: team.total_stages + 1 }).map((_, i) => {
          const stepNum = i + 1;
          const done    = team.progress_step >= stepNum;
          const active  = isActive && team.progress_step === stepNum - 1 && stepNum > 1;
          return (
            <div key={i} className="flex items-center flex-1 min-w-0">
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 transition-all duration-500 ${active ? 'step-pulse' : ''}`}
                style={{
                  backgroundColor: done ? tc : 'rgba(30,41,59,0.8)',
                  border: active ? `2px solid ${tc}` : done ? 'none' : '1.5px solid rgba(71,85,105,0.4)',
                  color: done ? '#fff' : active ? tc : '#475569',
                  fontSize: '0.55rem',
                  boxShadow: done ? `0 0 6px ${tc}60` : 'none',
                }}
              >
                {done ? '✓' : stepNum}
              </div>
              {i < team.total_stages && (
                <div
                  className="flex-1 h-px mx-0.5"
                  style={{ backgroundColor: done ? tc : 'rgba(71,85,105,0.3)', transition: 'background-color 0.5s ease' }}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Status */}
      <div
        className="flex-shrink-0 text-right font-mono-gamma font-bold tabular-nums"
        style={{ color: statusColor, fontSize: 'clamp(0.65rem, 1.2vw, 0.8rem)', minWidth: '80px' }}
      >
        {statusText}
      </div>
    </div>
  );
}

// ── Main Display Page ──────────────────────────────────────────────────────────

export default function DisplayPage() {
  const [snapshot, setSnapshot]       = useState<GameSnapshot | null>(null);
  const [remainingMs, setRemainingMs] = useState(30 * 60 * 1000);
  const tickRef  = useRef<ReturnType<typeof setInterval> | null>(null);
  const baseRef  = useRef<{ serverMs: number; capturedAt: number }>({ serverMs: 0, capturedAt: 0 });

  function startLocalTick(timer: TimerState, serverRemaining: number) {
    if (tickRef.current) clearInterval(tickRef.current);
    baseRef.current = { serverMs: serverRemaining, capturedAt: Date.now() };
    if (!timer.running) {
      setRemainingMs(serverRemaining);
      return;
    }
    tickRef.current = setInterval(() => {
      const { serverMs, capturedAt } = baseRef.current;
      setRemainingMs(Math.max(0, serverMs - (Date.now() - capturedAt)));
    }, 50);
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
        setSnapshot(prev => prev
          ? { ...prev, teams: prev.teams.map((t: TeamState) => t.team_id === msg.data.team_id ? msg.data : t) }
          : prev);
      } else if (msg.type === 'timer') {
        fetch('/api/admin/progress').then(r => r.json()).then(d => {
          startLocalTick(msg.data, d.remaining_ms);
          setSnapshot(prev => prev ? { ...prev, timer: msg.data, remaining_ms: d.remaining_ms } : prev);
        });
      } else if (msg.type === 'timer_end') {
        if (tickRef.current) clearInterval(tickRef.current);
        setRemainingMs(0);
        setSnapshot(prev => prev ? { ...prev, timer: { ...prev.timer, running: false } } : prev);
      } else if (msg.type === 'game_phase') {
        // Re-fetch full snapshot on any phase change (reset/start/over)
        fetch('/api/admin/progress').then(r => r.json()).then((d: GameSnapshot) => {
          setSnapshot(d);
          startLocalTick(d.timer, d.remaining_ms);
        });
      } else if (msg.type === 'event') {
        setSnapshot(prev => prev ? { ...prev, events: [...prev.events, msg.data] } : prev);
      }
    };

    fetch('/api/admin/progress').then(r => r.json()).then((d: GameSnapshot) => {
      setSnapshot(d);
      startLocalTick(d.timer, d.remaining_ms);
    });

    return () => { es.close(); if (tickRef.current) clearInterval(tickRef.current); };
  }, []);

  if (!snapshot) {
    return (
      <main className="h-screen overflow-hidden flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
          <p className="font-orbitron text-xs text-slate-500 tracking-widest"
            style={{ fontFamily: 'var(--font-orbitron)' }}>
            {cfg.display.loadingText}
          </p>
        </div>
      </main>
    );
  }

  const ranked = sortedTeams(snapshot.teams);
  const completedCount = snapshot.teams.filter(t => t.status === 'COMPLETED').length;

  return (
    <main className="h-screen overflow-hidden flex flex-col" style={{ userSelect: 'none' }}>
      <div className="scan-beam" />

      {/* ── Header ── */}
      <header className="flex-none flex items-center justify-between px-5 py-2.5 border-b border-slate-800/60"
        style={{ background: 'rgba(8,12,20,0.95)', backdropFilter: 'blur(12px)' }}>
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm"
            style={{ background: 'linear-gradient(135deg, #9333ea, #2563eb, #ec4899)', fontFamily: 'var(--font-orbitron)' }}
          >
            <Image width={16} height={16} src="/GTECH.png" alt="Gamma Logo" className="w-4" />
          </div>
          <div>
            <div className="font-orbitron text-xs font-black text-white tracking-widest"
              style={{ fontFamily: 'var(--font-orbitron)', letterSpacing: '0.2em' }}>
              {cfg.display.orgName}
            </div>
            <div className="font-orbitron text-indigo-500/60 tracking-widest"
              style={{ fontFamily: 'var(--font-orbitron)', fontSize: '0.55rem', letterSpacing: '0.3em' }}>
              {cfg.display.missionName}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="font-orbitron text-lg font-black text-green-400"
              style={{ fontFamily: 'var(--font-orbitron)' }}>{completedCount}</span>
            <span className="text-slate-600 text-xs uppercase tracking-widest">/ {snapshot.teams.length} {cfg.display.breachedSuffix}</span>
          </div>
          <Link href="/admin"
            className="text-xs text-slate-600 hover:text-slate-400 border border-slate-800 hover:border-slate-600 px-3 py-1 rounded-lg transition-all tracking-wide">
            {cfg.display.backLink}
          </Link>
        </div>
      </header>

      {/* ── Main content ── */}
      <div className="flex-1 flex min-h-0 gap-0">

        {/* ── Clock panel ── */}
        <div
          className="flex flex-col items-center justify-center relative"
          style={{
            width: '42%',
            borderRight: '1px solid rgba(99,102,241,0.1)',
            background: 'radial-gradient(ellipse at center, rgba(147,51,234,0.05) 0%, transparent 70%)',
          }}
        >
          <div className="absolute top-3 left-3 w-6 h-6 border-t-2 border-l-2 border-purple-500/30 rounded-tl" />
          <div className="absolute top-3 right-3 w-6 h-6 border-t-2 border-r-2 border-purple-500/30 rounded-tr" />
          <div className="absolute bottom-3 left-3 w-6 h-6 border-b-2 border-l-2 border-purple-500/30 rounded-bl" />
          <div className="absolute bottom-3 right-3 w-6 h-6 border-b-2 border-r-2 border-purple-500/30 rounded-br" />

          <div className="w-full h-full p-6 flex items-center justify-center" style={{ maxWidth: '420px', maxHeight: '420px', margin: 'auto' }}>
            <CtUClock
              remainingMs={remainingMs}
              totalMs={snapshot.timer.duration_ms}
              running={snapshot.timer.running}
            />
          </div>
        </div>

        {/* ── Teams panel ── */}
        <div className="flex-1 flex flex-col p-4 gap-2 min-h-0">
          <div className="flex-none flex items-center justify-between mb-1">
            <div className="font-orbitron text-xs font-bold text-slate-400 tracking-[0.25em] uppercase"
              style={{ fontFamily: 'var(--font-orbitron)' }}>
              {cfg.display.teamStatusLabel}
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              <span className="text-green-400/70 text-xs tracking-widest" style={{ fontFamily: 'var(--font-orbitron)', fontSize: '0.55rem' }}>
                {cfg.display.liveFeedLabel}
              </span>
            </div>
          </div>

          <div className="flex-1 flex flex-col gap-2 min-h-0">
            {ranked.map((team, idx) => (
              <div key={team.team_id} className="flex-1 min-h-0">
                <TeamRow team={team} rank={idx + 1} />
              </div>
            ))}
          </div>

          {snapshot.events.length > 0 && (
            <div className="flex-none mt-1 px-3 py-1.5 rounded-lg border border-slate-800/40 bg-slate-900/30">
              <span className="text-indigo-500/50 text-xs font-mono-gamma mr-2">
                {new Date(snapshot.events[snapshot.events.length - 1].ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
              <span className="text-slate-400 text-xs font-mono-gamma">
                {snapshot.events[snapshot.events.length - 1].message}
              </span>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
