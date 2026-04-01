import { NextRequest, NextResponse } from 'next/server';
import { loadAdminCredentials } from '@/lib/csvLoader';
import { createSession, deleteSession, isValidSession, SESSION_COOKIE } from '@/lib/adminSession';

// POST /api/admin/auth  { action: 'login', username, password }
//                      { action: 'logout' }
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const action: string = body.action ?? '';

  if (action === 'login') {
    const { username = '', password = '' } = body;
    const creds = loadAdminCredentials();

    if (
      username.trim() !== creds.username ||
      password !== creds.password
    ) {
      return NextResponse.json({ error: 'Invalid credentials.' }, { status: 401 });
    }

    const token = createSession();
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'strict',
      path: '/',
      maxAge: 8 * 60 * 60, // 8 hours in seconds
    });
    return res;
  }

  if (action === 'logout') {
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    if (token) deleteSession(token);
    const res = NextResponse.json({ ok: true });
    res.cookies.delete(SESSION_COOKIE);
    return res;
  }

  return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
}

// GET /api/admin/auth — check if current session is valid
export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  return NextResponse.json({ authenticated: isValidSession(token) });
}
