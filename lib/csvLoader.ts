import fs from 'fs';
import path from 'path';

export interface TeamConfig {
  team_id: string;
  team_name: string;
  login_code: string;
  final_code: string;
  team_color: string;
}

export interface AdminCredentials {
  username: string;
  password: string;
}

export interface QuestionConfig {
  team_id: string;
  stage: number;
  step: number;
  type: string;
  clue_text: string;
  answer: string;
  hint: string;
  cooldown_sec: number;
}

function parseCSV(content: string): Record<string, string>[] {
  const lines = content.trim().split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map(h => h.trim());
  return lines.slice(1).map(line => {
    const values = line.split(',').map(v => v.trim());
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = values[i] ?? ''; });
    return row;
  });
}

let _teams: TeamConfig[] | null = null;
let _adminCredentials: AdminCredentials | null = null;
let _questions: QuestionConfig[] | null = null;

function loadRawTeams(): Record<string, string>[] {
  const filePath = path.join(process.cwd(), 'data', 'teams.csv');
  return parseCSV(fs.readFileSync(filePath, 'utf-8'));
}

export function loadAdminCredentials(): AdminCredentials {
  if (_adminCredentials) return _adminCredentials;
  const raw = loadRawTeams();
  const adminRow = raw.find(r => r.team_id === 'ADMIN');
  if (!adminRow || !adminRow.admin_username || !adminRow.admin_password) {
    throw new Error('Admin credentials not found in teams.csv. Add an ADMIN row with admin_username and admin_password.');
  }
  _adminCredentials = {
    username: adminRow.admin_username,
    password: adminRow.admin_password,
  };
  return _adminCredentials;
}

export function loadTeams(): TeamConfig[] {
  if (_teams) return _teams;
  const raw = loadRawTeams();
  _teams = raw
    .filter(r => r.team_id !== 'ADMIN')
    .map(r => ({
      team_id: r.team_id,
      team_name: r.team_name,
      login_code: r.login_code,
      final_code: r.final_code,
      team_color: r.team_color,
    }));
  return _teams;
}

export function loadQuestions(): QuestionConfig[] {
  if (_questions) return _questions;
  const filePath = path.join(process.cwd(), 'data', 'questions.csv');
  const raw = parseCSV(fs.readFileSync(filePath, 'utf-8'));
  _questions = raw.map(r => ({
    team_id: r.team_id,
    stage: parseInt(r.stage, 10),
    step: parseInt(r.step, 10),
    type: r.type ?? 'riddle',
    clue_text: r.clue_text,
    answer: r.answer,
    hint: r.hint,
    cooldown_sec: parseInt(r.cooldown_sec, 10),
  }));
  return _questions;
}

export function getTeamByLoginCode(code: string): TeamConfig | undefined {
  return loadTeams().find(t => t.login_code === code.trim());
}

export function getQuestion(teamId: string, stage: number, step: number): QuestionConfig | undefined {
  return loadQuestions().find(q => q.team_id === teamId && q.stage === stage && q.step === step);
}

export function getTotalStages(teamId: string): number {
  const stages = loadQuestions()
    .filter(q => q.team_id === teamId)
    .map(q => q.stage);
  return stages.length > 0 ? Math.max(...stages) : 0;
}

export function getTotalSteps(teamId: string, stage: number): number {
  return loadQuestions().filter(q => q.team_id === teamId && q.stage === stage).length;
}
