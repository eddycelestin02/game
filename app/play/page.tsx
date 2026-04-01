'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import type { TeamState } from '@/lib/gameState';
import cfg from '@/lib/gameConfig';

// ── Periodic Table Data ───────────────────────────────────────────────────────

const ELEMENTS = [
  { n: 1, sym: 'H', name: 'Hydrogen' }, { n: 2, sym: 'He', name: 'Helium' },
  { n: 3, sym: 'Li', name: 'Lithium' }, { n: 4, sym: 'Be', name: 'Beryllium' },
  { n: 5, sym: 'B', name: 'Boron' }, { n: 6, sym: 'C', name: 'Carbon' },
  { n: 7, sym: 'N', name: 'Nitrogen' }, { n: 8, sym: 'O', name: 'Oxygen' },
  { n: 9, sym: 'F', name: 'Fluorine' }, { n: 10, sym: 'Ne', name: 'Neon' },
  { n: 11, sym: 'Na', name: 'Sodium' }, { n: 12, sym: 'Mg', name: 'Magnesium' },
  { n: 13, sym: 'Al', name: 'Aluminium' }, { n: 14, sym: 'Si', name: 'Silicon' },
  { n: 15, sym: 'P', name: 'Phosphorus' }, { n: 16, sym: 'S', name: 'Sulfur' },
  { n: 17, sym: 'Cl', name: 'Chlorine' }, { n: 18, sym: 'Ar', name: 'Argon' },
  { n: 19, sym: 'K', name: 'Potassium' }, { n: 20, sym: 'Ca', name: 'Calcium' },
  { n: 21, sym: 'Sc', name: 'Scandium' }, { n: 22, sym: 'Ti', name: 'Titanium' },
  { n: 23, sym: 'V', name: 'Vanadium' }, { n: 24, sym: 'Cr', name: 'Chromium' },
  { n: 25, sym: 'Mn', name: 'Manganese' }, { n: 26, sym: 'Fe', name: 'Iron' },
  { n: 27, sym: 'Co', name: 'Cobalt' }, { n: 28, sym: 'Ni', name: 'Nickel' },
  { n: 29, sym: 'Cu', name: 'Copper' }, { n: 30, sym: 'Zn', name: 'Zinc' },
  { n: 31, sym: 'Ga', name: 'Gallium' }, { n: 32, sym: 'Ge', name: 'Germanium' },
  { n: 33, sym: 'As', name: 'Arsenic' }, { n: 34, sym: 'Se', name: 'Selenium' },
  { n: 35, sym: 'Br', name: 'Bromine' }, { n: 36, sym: 'Kr', name: 'Krypton' },
  { n: 37, sym: 'Rb', name: 'Rubidium' }, { n: 38, sym: 'Sr', name: 'Strontium' },
  { n: 39, sym: 'Y', name: 'Yttrium' }, { n: 40, sym: 'Zr', name: 'Zirconium' },
  { n: 41, sym: 'Nb', name: 'Niobium' }, { n: 42, sym: 'Mo', name: 'Molybdenum' },
  { n: 43, sym: 'Tc', name: 'Technetium' }, { n: 44, sym: 'Ru', name: 'Ruthenium' },
  { n: 45, sym: 'Rh', name: 'Rhodium' }, { n: 46, sym: 'Pd', name: 'Palladium' },
  { n: 47, sym: 'Ag', name: 'Silver' }, { n: 48, sym: 'Cd', name: 'Cadmium' },
  { n: 49, sym: 'In', name: 'Indium' }, { n: 50, sym: 'Sn', name: 'Tin' },
  { n: 51, sym: 'Sb', name: 'Antimony' }, { n: 52, sym: 'Te', name: 'Tellurium' },
  { n: 53, sym: 'I', name: 'Iodine' }, { n: 54, sym: 'Xe', name: 'Xenon' },
  { n: 55, sym: 'Cs', name: 'Cesium' }, { n: 56, sym: 'Ba', name: 'Barium' },
  { n: 57, sym: 'La', name: 'Lanthanum' }, { n: 58, sym: 'Ce', name: 'Cerium' },
  { n: 59, sym: 'Pr', name: 'Praseodymium' }, { n: 60, sym: 'Nd', name: 'Neodymium' },
  { n: 61, sym: 'Pm', name: 'Promethium' }, { n: 62, sym: 'Sm', name: 'Samarium' },
  { n: 63, sym: 'Eu', name: 'Europium' }, { n: 64, sym: 'Gd', name: 'Gadolinium' },
  { n: 65, sym: 'Tb', name: 'Terbium' }, { n: 66, sym: 'Dy', name: 'Dysprosium' },
  { n: 67, sym: 'Ho', name: 'Holmium' }, { n: 68, sym: 'Er', name: 'Erbium' },
  { n: 69, sym: 'Tm', name: 'Thulium' }, { n: 70, sym: 'Yb', name: 'Ytterbium' },
  { n: 71, sym: 'Lu', name: 'Lutetium' }, { n: 72, sym: 'Hf', name: 'Hafnium' },
  { n: 73, sym: 'Ta', name: 'Tantalum' }, { n: 74, sym: 'W', name: 'Tungsten' },
  { n: 75, sym: 'Re', name: 'Rhenium' }, { n: 76, sym: 'Os', name: 'Osmium' },
  { n: 77, sym: 'Ir', name: 'Iridium' }, { n: 78, sym: 'Pt', name: 'Platinum' },
  { n: 79, sym: 'Au', name: 'Gold' }, { n: 80, sym: 'Hg', name: 'Mercury' },
  { n: 81, sym: 'Tl', name: 'Thallium' }, { n: 82, sym: 'Pb', name: 'Lead' },
  { n: 83, sym: 'Bi', name: 'Bismuth' }, { n: 84, sym: 'Po', name: 'Polonium' },
  { n: 85, sym: 'At', name: 'Astatine' }, { n: 86, sym: 'Rn', name: 'Radon' },
  { n: 87, sym: 'Fr', name: 'Francium' }, { n: 88, sym: 'Ra', name: 'Radium' },
  { n: 89, sym: 'Ac', name: 'Actinium' }, { n: 90, sym: 'Th', name: 'Thorium' },
  { n: 91, sym: 'Pa', name: 'Protactinium' }, { n: 92, sym: 'U', name: 'Uranium' },
  { n: 93, sym: 'Np', name: 'Neptunium' }, { n: 94, sym: 'Pu', name: 'Plutonium' },
  { n: 95, sym: 'Am', name: 'Americium' }, { n: 96, sym: 'Cm', name: 'Curium' },
  { n: 97, sym: 'Bk', name: 'Berkelium' }, { n: 98, sym: 'Cf', name: 'Californium' },
  { n: 99, sym: 'Es', name: 'Einsteinium' }, { n: 100, sym: 'Fm', name: 'Fermium' },
  { n: 101, sym: 'Md', name: 'Mendelevium' }, { n: 102, sym: 'No', name: 'Nobelium' },
  { n: 103, sym: 'Lr', name: 'Lawrencium' }, { n: 104, sym: 'Rf', name: 'Rutherfordium' },
  { n: 105, sym: 'Db', name: 'Dubnium' }, { n: 106, sym: 'Sg', name: 'Seaborgium' },
  { n: 107, sym: 'Bh', name: 'Bohrium' }, { n: 108, sym: 'Hs', name: 'Hassium' },
  { n: 109, sym: 'Mt', name: 'Meitnerium' }, { n: 110, sym: 'Ds', name: 'Darmstadtium' },
  { n: 111, sym: 'Rg', name: 'Roentgenium' }, { n: 112, sym: 'Cn', name: 'Copernicium' },
  { n: 113, sym: 'Nh', name: 'Nihonium' }, { n: 114, sym: 'Fl', name: 'Flerovium' },
  { n: 115, sym: 'Mc', name: 'Moscovium' }, { n: 116, sym: 'Lv', name: 'Livermorium' },
  { n: 117, sym: 'Ts', name: 'Tennessine' }, { n: 118, sym: 'Og', name: 'Oganesson' },
];

// ── Types ─────────────────────────────────────────────────────────────────────

interface StageQuestion {
  stage: number;
  step: number;
  total_steps: number;
  type: string;
  clue_text: string;
  hint: string;
  cooldown_sec: number;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function playSFX(file: string) {
  new Audio(`/sounds/sfx/${file}`).play().catch(() => {});
}

// ── Periodic Table Modal ──────────────────────────────────────────────────────

function PeriodicTableModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.85)' }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[85vh] overflow-hidden rounded-2xl flex flex-col"
        style={{ background: 'rgba(10,12,28,0.98)', border: '1px solid rgba(99,102,241,0.3)' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-3 flex-shrink-0"
          style={{ borderBottom: '1px solid rgba(99,102,241,0.2)', background: 'rgba(99,102,241,0.08)' }}
        >
          <span className="text-white font-semibold text-sm tracking-wider" style={{ fontFamily: 'var(--font-orbitron)' }}>
            ⚗️ PERIODIC TABLE
          </span>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors text-lg leading-none"
          >
            ✕
          </button>
        </div>

        {/* Scrollable grid */}
        <div className="overflow-y-auto p-4 flex-1">
          <div
            className="grid gap-1"
            style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(56px, 1fr))' }}
          >
            {ELEMENTS.map(el => (
              <div
                key={el.n}
                className="rounded-lg p-1.5 text-center flex flex-col items-center justify-center"
                style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.18)' }}
              >
                <div className="text-slate-400 text-[9px] leading-none mb-0.5">{el.n}</div>
                <div className="text-indigo-300 font-bold text-sm leading-tight">{el.sym}</div>
                <div className="text-slate-500 text-[8px] leading-tight truncate w-full text-center">{el.name}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="px-5 py-2.5 text-center flex-shrink-0" style={{ borderTop: '1px solid rgba(99,102,241,0.15)' }}>
          <p className="text-slate-600 text-xs">Each cell shows: atomic number · symbol · name</p>
        </div>
      </div>
    </div>
  );
}

// ── Type-specific question content ────────────────────────────────────────────

function RiddleContent({ question }: { question: StageQuestion }) {
  return (
    <div className="space-y-3">
      <div className="text-xs text-slate-500 uppercase tracking-widest font-semibold">Riddle</div>
      <p className="text-white text-lg leading-relaxed italic">&ldquo;{question.clue_text}&rdquo;</p>
    </div>
  );
}

function JumbleContent({ question }: { question: StageQuestion }) {
  return (
    <div className="space-y-3">
      <div className="text-xs text-slate-500 uppercase tracking-widest font-semibold">Unscramble the word</div>
      <div
        className="rounded-xl px-4 py-5 text-center"
        style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)' }}
      >
        <span
          className="text-3xl font-bold tracking-[0.25em] text-indigo-300"
          style={{ fontFamily: 'var(--font-jetbrains-mono, monospace)' }}
        >
          {question.clue_text}
        </span>
      </div>
      <p className="text-slate-400 text-sm text-center">Office-related word · {question.hint}</p>
    </div>
  );
}

function ChainContent({ question }: { question: StageQuestion }) {
  const parts = question.clue_text.split('___');
  const word = parts[0]?.trim() ?? question.clue_text;

  return (
    <div className="space-y-3">
      <div className="text-xs text-slate-500 uppercase tracking-widest font-semibold">Chain Challenge</div>
      <div className="text-slate-400 text-sm">Complete the compound word:</div>
      <div
        className="rounded-xl px-4 py-4 flex items-center justify-center gap-2"
        style={{ background: 'rgba(16,163,127,0.08)', border: '1px solid rgba(16,163,127,0.25)' }}
      >
        <span
          className="text-2xl font-bold text-emerald-300 tracking-wider"
          style={{ fontFamily: 'var(--font-jetbrains-mono, monospace)' }}
        >
          {word}
        </span>
        <span className="text-slate-500 text-2xl font-light">+</span>
        <span
          className="text-2xl text-slate-600 tracking-wider"
          style={{ fontFamily: 'var(--font-jetbrains-mono, monospace)' }}
        >
          ???
        </span>
      </div>
      <div className="flex items-center gap-2 text-sm text-emerald-400/70">
        <span>💡 Pattern:</span>
        <span
          className="tracking-widest font-mono"
          style={{ fontFamily: 'var(--font-jetbrains-mono, monospace)' }}
        >
          {question.hint}
        </span>
      </div>
    </div>
  );
}

function ElementContent({
  question,
  onOpenTable,
}: {
  question: StageQuestion;
  onOpenTable: () => void;
}) {
  return (
    <div className="space-y-3">
      <div className="text-xs text-slate-500 uppercase tracking-widest font-semibold">Element Puzzle</div>
      <p className="text-white text-base leading-relaxed">{question.clue_text}</p>
      <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-amber-950/25 border border-amber-500/20">
        <span className="text-amber-400 text-sm mt-0.5 flex-shrink-0">💡</span>
        <p className="text-amber-200/70 text-xs leading-relaxed italic">{question.hint}</p>
      </div>
      <button
        type="button"
        onClick={onOpenTable}
        className="w-full py-2.5 rounded-xl text-sm font-semibold tracking-wide transition-all"
        style={{
          background: 'rgba(99,102,241,0.12)',
          border: '1px solid rgba(99,102,241,0.3)',
          color: '#a5b4fc',
        }}
      >
        🔬 View Periodic Table
      </button>
    </div>
  );
}

function CodeContent({ question }: { question: StageQuestion }) {
  return (
    <div className="space-y-3">
      <div className="text-xs text-slate-500 uppercase tracking-widest font-semibold">Enter Code</div>
      <div
        className="rounded-xl px-4 py-4"
        style={{ background: 'rgba(234,179,8,0.06)', border: '1px solid rgba(234,179,8,0.2)' }}
      >
        <p className="text-yellow-100/80 text-sm leading-relaxed">{question.clue_text}</p>
      </div>
      {question.hint && (
        <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-amber-950/25 border border-amber-500/20">
          <span className="text-amber-400 text-sm mt-0.5 flex-shrink-0">💡</span>
          <p className="text-amber-200/70 text-xs leading-relaxed italic">{question.hint}</p>
        </div>
      )}
    </div>
  );
}

function PlaceholderContent({ question }: { question: StageQuestion }) {
  return (
    <div className="space-y-3">
      <div className="text-xs text-slate-500 uppercase tracking-widest font-semibold">Final Challenge</div>
      <div
        className="rounded-xl px-4 py-4"
        style={{ background: 'rgba(168,85,247,0.06)', border: '1px solid rgba(168,85,247,0.2)' }}
      >
        <p className="text-purple-100/80 text-sm leading-relaxed">{question.clue_text}</p>
      </div>
      {question.hint && (
        <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-slate-800/50 border border-slate-700/40">
          <span className="text-slate-400 text-sm mt-0.5 flex-shrink-0">📋</span>
          <p className="text-slate-400 text-xs leading-relaxed italic">{question.hint}</p>
        </div>
      )}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function PlayPage() {
  const router = useRouter();
  const [team, setTeam] = useState<TeamState | null>(null);
  const [question, setQuestion] = useState<StageQuestion | null>(null);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success' | 'stage'; msg: string } | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [animKey, setAnimKey] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const [showPeriodicTable, setShowPeriodicTable] = useState(false);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const totalStages = team?.total_stages ?? 5;
  const stageIdx = (team?.current_stage ?? 1) - 1;
  const stageIcon = cfg.play.stageIcons[stageIdx] ?? '🔒';
  const stageName = cfg.play.stageNames[stageIdx] ?? `Stage ${stageIdx + 1}`;

  useEffect(() => {
    const raw = sessionStorage.getItem('team');
    if (!raw) { router.replace('/'); return; }
    const t: TeamState = JSON.parse(raw);
    if (t.status === 'COMPLETED') { router.replace('/complete'); return; }
    if (t.status === 'NOT_STARTED') { router.replace('/'); return; }
    if (!t.current_step) t.current_step = 1;
    setTeam(t);
  }, [router]);

  // Listen for game_phase events — redirect to /gameover when time is up
  useEffect(() => {
    const es = new EventSource('/api/sse');
    es.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === 'game_phase') {
          if (msg.data.phase === 'over') { es.close(); router.replace('/gameover'); }
          if (msg.data.phase === 'waiting') { es.close(); router.replace('/'); }
        }
        if (msg.type === 'snapshot') {
          if (msg.data.game_phase === 'over') { es.close(); router.replace('/gameover'); }
          if (msg.data.game_phase === 'waiting') { es.close(); router.replace('/'); }
        }
      } catch { /* ignore */ }
    };
    return () => es.close();
  }, [router]);

  const fetchQuestion = useCallback(async (t: TeamState) => {
    const step = t.current_step ?? 1;
    try {
      const res = await fetch(`/api/question?team_id=${t.team_id}&stage=${t.current_stage}&step=${step}`);
      if (res.ok) {
        const data = await res.json();
        setQuestion(data);
        setAnimKey(k => k + 1);
        setAnswer('');
        setFeedback(null);
        setShowPeriodicTable(false);
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (team) fetchQuestion(team);
  }, [team, fetchQuestion]);

  function startCooldown(secs: number) {
    setCooldown(secs);
    if (cooldownRef.current) clearInterval(cooldownRef.current);
    cooldownRef.current = setInterval(() => {
      setCooldown(prev => {
        if (prev <= 1) { clearInterval(cooldownRef.current!); return 0; }
        return prev - 1;
      });
    }, 1000);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!team || loading || cooldown > 0) return;
    setLoading(true);
    setFeedback(null);

    const body = { team_id: team.team_id, answer: answer.trim().toLowerCase() };

    try {
      const res = await fetch('/api/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (res.status === 429 || (!data.correct && data.cooldown)) {
        playSFX('wrong.mp3');
        setFeedback({ type: 'error', msg: cfg.play.feedbackErrorCooldown.replace('{n}', String(data.cooldown)) });
        startCooldown(data.cooldown);
        setShakeKey(k => k + 1);
        return;
      }

      if (!res.ok) {
        setFeedback({ type: 'error', msg: data.error ?? cfg.play.feedbackConnectionError });
        return;
      }

      if (!data.correct) {
        playSFX('wrong.mp3');
        setFeedback({ type: 'error', msg: cfg.play.feedbackErrorCooldown.replace('{n}', String(data.cooldown)) });
        startCooldown(data.cooldown);
        setShakeKey(k => k + 1);
        return;
      }

      playSFX('correct.mp3');
      const updatedTeam: TeamState = data.team;
      sessionStorage.setItem('team', JSON.stringify(updatedTeam));

      if (updatedTeam.status === 'COMPLETED') {
        router.push('/complete');
        return;
      }

      if (data.stage_complete) {
        setFeedback({ type: 'stage', msg: '✅ Stage complete! Loading next challenge…' });
        setTimeout(() => {
          setTeam(updatedTeam);
          setFeedback(null);
        }, 1000);
      } else {
        setFeedback({ type: 'success', msg: cfg.play.feedbackSuccess });
        setTimeout(() => {
          setTeam(updatedTeam);
          setFeedback(null);
        }, 600);
      }
    } catch {
      setFeedback({ type: 'error', msg: cfg.play.feedbackConnectionError });
    } finally {
      setLoading(false);
    }
  }

  if (!team || !question) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
        <p className="text-slate-500 text-sm font-orbitron tracking-widest" style={{ fontFamily: 'var(--font-orbitron)' }}>
          {cfg.play.loadingText}
        </p>
      </main>
    );
  }

  const teamColor = team.team_color;
  const progressPct = Math.round(((team.current_stage - 1) / totalStages) * 100);
  const currentStep = question.step;
  const totalSteps = question.total_steps;

  // Placeholder type input placeholder text
  const inputPlaceholder = question.type === 'element'
    ? 'Enter the total…'
    : question.type === 'code' || question.type === 'placeholder'
    ? 'Enter the code…'
    : question.type === 'jumble'
    ? 'Unscrambled word…'
    : cfg.play.answerPlaceholderDefault;

  return (
    <>
      {showPeriodicTable && <PeriodicTableModal onClose={() => setShowPeriodicTable(false)} />}

      <main className="min-h-screen flex flex-col items-center px-4 py-6 relative overflow-hidden">
        <div className="scan-beam" />

        <div className="w-full max-w-md relative z-10 space-y-4">

          {/* ── Top bar ── */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: teamColor, boxShadow: `0 0 8px ${teamColor}` }}
              />
              <span className="font-semibold text-white text-sm">{team.team_name}</span>
            </div>
            {/* Stage dots */}
            <div className="flex items-center gap-1.5">
              {Array.from({ length: totalStages }).map((_, i) => (
                <div
                  key={i}
                  className="w-2 h-2 rounded-full transition-all duration-500"
                  style={{
                    backgroundColor: i < team.current_stage - 1
                      ? teamColor
                      : i === team.current_stage - 1
                      ? teamColor
                      : 'rgba(99,102,241,0.15)',
                    opacity: i === team.current_stage - 1 ? 1 : i < team.current_stage - 1 ? 0.7 : 0.3,
                    boxShadow: i === team.current_stage - 1 ? `0 0 6px ${teamColor}` : 'none',
                  }}
                />
              ))}
              <span className="text-slate-500 text-xs ml-1 font-mono-gamma">
                {team.current_stage}/{totalStages}
              </span>
            </div>
          </div>

          {/* ── Stage progress bar ── */}
          <div className="w-full bg-slate-800/60 rounded-full h-1.5 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${progressPct}%`,
                background: `linear-gradient(90deg, ${teamColor}, color-mix(in srgb, ${teamColor} 70%, #3b82f6))`,
                boxShadow: `0 0 8px ${teamColor}80`,
              }}
            />
          </div>

          {/* ── Mission card ── */}
          <div key={animKey} className="fade-slide-in gamma-card rounded-2xl overflow-hidden">

            {/* Stage header */}
            <div
              className="px-5 py-3 flex items-center justify-between"
              style={{
                background: `linear-gradient(135deg, ${teamColor}22, ${teamColor}0a)`,
                borderBottom: `1px solid ${teamColor}25`,
              }}
            >
              <div className="flex items-center gap-2">
                <span className="text-xl">{stageIcon}</span>
                <div>
                  <div
                    className="font-orbitron text-xs tracking-[0.2em] uppercase"
                    style={{ color: teamColor, fontFamily: 'var(--font-orbitron)' }}
                  >
                    Stage {team.current_stage} · {stageName}
                  </div>
                </div>
              </div>
              <div
                className="font-orbitron text-xs text-slate-500 tracking-widest"
                style={{ fontFamily: 'var(--font-orbitron)' }}
              >
                {cfg.play.classifiedLabel}
              </div>
            </div>

            {/* Step indicator (only if >1 step in this stage) */}
            {totalSteps > 1 && (
              <div
                className="px-5 py-2 flex items-center gap-2"
                style={{ borderBottom: `1px solid ${teamColor}15`, background: `${teamColor}08` }}
              >
                <span className="text-xs text-slate-500 mr-1">Step</span>
                {Array.from({ length: totalSteps }).map((_, i) => (
                  <div
                    key={i}
                    className="rounded-full transition-all duration-300"
                    style={{
                      width: i === currentStep - 1 ? '20px' : '8px',
                      height: '8px',
                      backgroundColor: i < currentStep
                        ? teamColor
                        : 'rgba(99,102,241,0.15)',
                      boxShadow: i === currentStep - 1 ? `0 0 6px ${teamColor}` : 'none',
                    }}
                  />
                ))}
                <span className="text-xs text-slate-600 ml-1 font-mono-gamma">{currentStep}/{totalSteps}</span>
              </div>
            )}

            {/* Question content + form */}
            <div className="px-5 pt-5 pb-4 space-y-4">

              {/* Type-specific content */}
              {question.type === 'riddle' && <RiddleContent question={question} />}
              {question.type === 'jumble' && <JumbleContent question={question} />}
              {question.type === 'chain' && <ChainContent question={question} />}
              {question.type === 'element' && (
                <ElementContent question={question} onOpenTable={() => setShowPeriodicTable(true)} />
              )}
              {question.type === 'code' && <CodeContent question={question} />}
              {question.type === 'placeholder' && <PlaceholderContent question={question} />}

              {/* Answer form */}
              <form onSubmit={handleSubmit} className="space-y-3" key={shakeKey}>
                <input
                  type={question.type === 'element' || question.type === 'code' ? 'text' : 'text'}
                  inputMode={question.type === 'element' ? 'numeric' : 'text'}
                  value={answer}
                  onChange={e => setAnswer(e.target.value)}
                  disabled={cooldown > 0 || loading}
                  placeholder={inputPlaceholder}
                  autoComplete="off"
                  spellCheck={false}
                  className={`gamma-input w-full rounded-xl px-4 py-3 text-base ${
                    feedback?.type === 'error' ? 'shake' : ''
                  } ${question.type === 'jumble' ? 'uppercase tracking-widest' : ''}`}
                />

                {feedback && (
                  <div
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${
                      feedback.type === 'error'
                        ? 'bg-red-950/40 border border-red-500/25 text-red-400'
                        : feedback.type === 'stage'
                        ? 'bg-indigo-950/40 border border-indigo-500/25 text-indigo-300 success-pop'
                        : 'bg-green-950/40 border border-green-500/25 text-green-400 success-pop'
                    }`}
                  >
                    <span>{feedback.type === 'error' ? '⛔' : feedback.type === 'stage' ? '🚀' : '✅'}</span>
                    <span>{feedback.msg}</span>
                    {cooldown > 0 && (
                      <span className="ml-auto font-mono-gamma font-bold text-orange-400 tabular-nums">
                        {cooldown}s
                      </span>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || cooldown > 0 || !answer.trim()}
                  className="w-full font-bold py-3.5 rounded-xl text-white text-sm tracking-widest uppercase transition-all"
                  style={{
                    fontFamily: 'var(--font-orbitron)',
                    background: cooldown > 0
                      ? 'rgba(30,30,50,0.6)'
                      : `linear-gradient(135deg, ${teamColor}cc, ${teamColor})`,
                    boxShadow: cooldown > 0
                      ? 'none'
                      : `0 0 24px ${teamColor}60, 0 4px 12px rgba(0,0,0,0.4)`,
                    opacity: loading || cooldown > 0 || !answer.trim() ? 0.5 : 1,
                    cursor: loading || cooldown > 0 || !answer.trim() ? 'not-allowed' : 'pointer',
                  }}
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      {cfg.play.submitDecrypting}
                    </span>
                  ) : cooldown > 0 ? (
                    cfg.play.feedbackErrorRetry.replace('{n}', String(cooldown))
                  ) : totalSteps > 1 && currentStep < totalSteps ? (
                    'Next →'
                  ) : (
                    cfg.play.submitDefault
                  )}
                </button>
              </form>
            </div>
          </div>

          <p className="text-center text-xs text-slate-700 tracking-wide">
            {cfg.play.footer}
          </p>
        </div>
      </main>
    </>
  );
}
