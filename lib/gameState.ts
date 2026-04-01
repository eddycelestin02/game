import { loadTeams, getTotalStages } from './csvLoader';

export type TeamStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'TIME_UP';
export type GamePhase = 'waiting' | 'running' | 'over';

export interface TeamState {
  team_id: string;
  team_name: string;
  team_color: string;
  login_code: string;
  final_code: string;
  status: TeamStatus;
  current_stage: number;
  current_step: number;
  total_stages: number;
  wrong_attempts: number;
  cooldown_expiry: number;
  login_time: number;
  start_time: number;
  finish_time: number;
  progress_step: number;
  progress_percent: number;
}

export interface TimerState {
  duration_ms: number;
  start_time: number;
  paused_at: number;
  elapsed_ms: number;
  running: boolean;
}

export interface EventEntry {
  id: number;
  ts: number;
  message: string;
}

interface GameStateStore {
  teams: Map<string, TeamState>;
  timer: TimerState;
  gamePhase: GamePhase;
  events: EventEntry[];
  eventSeq: number;
  sseClients: Set<ReadableStreamDefaultController>;
}

// ── Singleton ─────────────────────────────────────────────────────────────────

const key = Symbol.for('gamma-game-state');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
if (!(globalThis as any)[key]) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (globalThis as any)[key] = {
    teams: buildInitialTeams(),
    timer: {
      duration_ms: 30 * 60 * 1000,
      start_time: 0,
      paused_at: 0,
      elapsed_ms: 0,
      running: false,
    } as TimerState,
    gamePhase: 'waiting' as GamePhase,
    events: [] as EventEntry[],
    eventSeq: 0,
    sseClients: new Set<ReadableStreamDefaultController>(),
  } as GameStateStore;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const store: GameStateStore = (globalThis as any)[key];

function buildInitialTeams(): Map<string, TeamState> {
  const map = new Map<string, TeamState>();
  for (const team of loadTeams()) {
    map.set(team.team_id, makeBlankTeam(team));
  }
  return map;
}

function makeBlankTeam(team: { team_id: string; team_name: string; team_color: string; login_code: string; final_code: string }): TeamState {
  return {
    team_id: team.team_id,
    team_name: team.team_name,
    team_color: team.team_color,
    login_code: team.login_code,
    final_code: team.final_code,
    status: 'NOT_STARTED',
    current_stage: 0,
    current_step: 1,
    total_stages: getTotalStages(team.team_id),
    wrong_attempts: 0,
    cooldown_expiry: 0,
    login_time: 0,
    start_time: 0,
    finish_time: 0,
    progress_step: 0,
    progress_percent: 0,
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function calcProgressPercent(step: number, totalStages: number): number {
  const maxSteps = totalStages + 1;
  return Math.round((step / maxSteps) * 100);
}

function pushEvent(message: string) {
  const entry: EventEntry = { id: ++store.eventSeq, ts: Date.now(), message };
  store.events.push(entry);
  if (store.events.length > 200) store.events.shift();
  broadcastSSE({ type: 'event', data: entry });
}

function broadcastSSE(payload: unknown) {
  const data = `data: ${JSON.stringify(payload)}\n\n`;
  for (const ctrl of store.sseClients) {
    try { ctrl.enqueue(data); } catch { store.sseClients.delete(ctrl); }
  }
}

function resetAllTeams() {
  for (const team of loadTeams()) {
    store.teams.set(team.team_id, makeBlankTeam(team));
  }
  store.events = [];
  store.eventSeq = 0;
}

// ── Game Phase ────────────────────────────────────────────────────────────────

export function getGamePhase(): GamePhase {
  return store.gamePhase;
}

export function getWinner(): TeamState | undefined {
  const completed = [...store.teams.values()].filter(t => t.status === 'COMPLETED');
  if (completed.length === 0) return undefined;
  return completed.sort((a, b) => (a.finish_time - a.start_time) - (b.finish_time - b.start_time))[0];
}

// ── Timer ─────────────────────────────────────────────────────────────────────

export function getTimer(): TimerState {
  return { ...store.timer };
}

export function getTimerRemainingMs(): number {
  const t = store.timer;
  if (!t.running && t.start_time === 0) return t.duration_ms;
  let elapsed = t.elapsed_ms;
  if (t.running && !t.paused_at) elapsed += Date.now() - t.start_time;
  return Math.max(0, t.duration_ms - elapsed);
}

export function setTimerDuration(ms: number) {
  store.timer.duration_ms = ms;
  store.timer.start_time = 0;
  store.timer.paused_at = 0;
  store.timer.elapsed_ms = 0;
  store.timer.running = false;
  broadcastSSE({ type: 'timer', data: getTimer() });
}

export function startTimer() {
  if (store.timer.running) return;
  // Reset all team data so every start is a fresh game
  resetAllTeams();
  store.gamePhase = 'running';
  store.timer.start_time = Date.now();
  store.timer.paused_at = 0;
  store.timer.running = true;
  broadcastSSE({ type: 'game_phase', data: { phase: 'running' } });
  broadcastSSE({ type: 'timer', data: getTimer() });
}

export function pauseTimer() {
  if (!store.timer.running || store.timer.paused_at) return;
  const now = Date.now();
  store.timer.elapsed_ms += now - store.timer.start_time;
  store.timer.paused_at = now;
  store.timer.running = false;
  broadcastSSE({ type: 'timer', data: getTimer() });
}

export function resumeTimer() {
  if (store.timer.running || !store.timer.paused_at) return;
  store.timer.start_time = Date.now();
  store.timer.paused_at = 0;
  store.timer.running = true;
  broadcastSSE({ type: 'timer', data: getTimer() });
}

export function resetTimer() {
  store.timer.start_time = 0;
  store.timer.paused_at = 0;
  store.timer.elapsed_ms = 0;
  store.timer.running = false;
  // Reset game back to waiting
  resetAllTeams();
  store.gamePhase = 'waiting';
  broadcastSSE({ type: 'game_phase', data: { phase: 'waiting' } });
  broadcastSSE({ type: 'timer', data: getTimer() });
}

export function handleTimerEnd() {
  store.timer.running = false;
  store.gamePhase = 'over';
  for (const [, team] of store.teams) {
    if (team.status === 'IN_PROGRESS' || team.status === 'NOT_STARTED') {
      team.status = 'TIME_UP';
      broadcastSSE({ type: 'progress', data: getTeamSnapshot(team.team_id) });
    }
  }
  const winner = getWinner();
  pushEvent('Time is up! Game over.');
  broadcastSSE({ type: 'game_phase', data: { phase: 'over', winner_id: winner?.team_id ?? null } });
  broadcastSSE({ type: 'timer_end', data: {} });
}

// ── Team ──────────────────────────────────────────────────────────────────────

export function getTeamSnapshot(teamId: string): TeamState | undefined {
  const t = store.teams.get(teamId);
  return t ? { ...t } : undefined;
}

export function getAllTeams(): TeamState[] {
  return [...store.teams.values()].map(t => ({ ...t }));
}

export function loginTeam(teamId: string): TeamState {
  const team = store.teams.get(teamId)!;
  const now = Date.now();
  team.status = 'IN_PROGRESS';
  team.current_stage = 1;
  team.current_step = 1;
  team.login_time = now;
  team.start_time = now;
  team.progress_step = 1;
  team.progress_percent = calcProgressPercent(1, team.total_stages);
  pushEvent(`${team.team_name} logged in`);
  broadcastSSE({ type: 'progress', data: getTeamSnapshot(team.team_id) });
  return { ...team };
}

export function advanceStep(teamId: string): TeamState {
  const team = store.teams.get(teamId)!;
  team.current_step += 1;
  broadcastSSE({ type: 'progress', data: getTeamSnapshot(team.team_id) });
  return { ...team };
}

export function advanceStage(teamId: string): TeamState {
  const team = store.teams.get(teamId)!;
  team.current_stage += 1;
  team.current_step = 1;
  if (team.current_stage > team.total_stages) {
    team.current_stage = team.total_stages;
  }
  team.progress_step = team.current_stage;
  team.progress_percent = calcProgressPercent(team.progress_step, team.total_stages);
  pushEvent(`${team.team_name} reached Stage ${team.current_stage}`);
  broadcastSSE({ type: 'progress', data: getTeamSnapshot(team.team_id) });
  return { ...team };
}

export function completeTeam(teamId: string): TeamState {
  const team = store.teams.get(teamId)!;
  team.status = 'COMPLETED';
  team.finish_time = Date.now();
  team.progress_step = team.total_stages + 1;
  team.progress_percent = 100;
  pushEvent(`${team.team_name} completed the mission!`);
  broadcastSSE({ type: 'progress', data: getTeamSnapshot(team.team_id) });
  broadcastSSE({ type: 'team_complete', data: { team_id: teamId, team_name: team.team_name } });
  return { ...team };
}

export function recordWrongAttempt(teamId: string, cooldownSec: number) {
  const team = store.teams.get(teamId)!;
  team.wrong_attempts += 1;
  team.cooldown_expiry = Date.now() + cooldownSec * 1000;
  broadcastSSE({ type: 'progress', data: getTeamSnapshot(team.team_id) });
}

export function clearCooldown(teamId: string) {
  const t = store.teams.get(teamId)!;
  t.cooldown_expiry = 0;
}

// ── Events ────────────────────────────────────────────────────────────────────

export function getEvents(): EventEntry[] {
  return [...store.events];
}

// ── SSE ───────────────────────────────────────────────────────────────────────

export function addSSEClient(ctrl: ReadableStreamDefaultController) {
  store.sseClients.add(ctrl);
}

export function removeSSEClient(ctrl: ReadableStreamDefaultController) {
  store.sseClients.delete(ctrl);
}
