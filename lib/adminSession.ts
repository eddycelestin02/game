import crypto from 'crypto';

const SESSION_COOKIE = 'admin_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

interface Session {
  token: string;
  expires: number;
}

// In-memory session store — survives hot reloads via globalThis
const key = Symbol.for('gamma-admin-sessions');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
if (!(globalThis as any)[key]) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (globalThis as any)[key] = new Map<string, Session>();
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sessions: Map<string, Session> = (globalThis as any)[key];

export { SESSION_COOKIE };

export function createSession(): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { token, expires: Date.now() + SESSION_TTL_MS });
  return token;
}

export function isValidSession(token: string | undefined): boolean {
  if (!token) return false;
  const session = sessions.get(token);
  if (!session) return false;
  if (Date.now() > session.expires) {
    sessions.delete(token);
    return false;
  }
  return true;
}

export function deleteSession(token: string) {
  sessions.delete(token);
}
