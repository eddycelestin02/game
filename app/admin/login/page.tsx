'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import cfg from '@/lib/gameConfig';

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? cfg.adminLogin.errorDefault);
        return;
      }
      router.replace('/admin');
    } catch {
      setError(cfg.adminLogin.errorConnection);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 relative overflow-hidden">
      <div className="scan-beam" />

      {/* Ambient orbs */}
      <div className="absolute top-1/3 left-1/4 w-72 h-72 rounded-full opacity-10 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #9333ea, transparent)', filter: 'blur(70px)' }} />
      <div className="absolute bottom-1/3 right-1/4 w-56 h-56 rounded-full opacity-8 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #3b82f6, transparent)', filter: 'blur(60px)' }} />
      <div className="absolute top-1/2 right-1/3 w-44 h-44 rounded-full opacity-6 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #ec4899, transparent)', filter: 'blur(55px)' }} />

      <div className="w-full max-w-sm relative z-10 fade-slide-up">

        {/* Header */}
        <div className="text-center mb-8">
          {/* Logo */}
          <div className="flex justify-center mb-4">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black glow-pulse"
              style={{
                background: 'linear-gradient(135deg, #9333ea, #2563eb, #ec4899)',
                fontFamily: 'var(--font-orbitron)',
              }}
            >
              γ
            </div>
          </div>
          <div className="font-orbitron text-xs tracking-[0.3em] text-indigo-400 uppercase mb-2"
            style={{ fontFamily: 'var(--font-orbitron)' }}>
            {cfg.adminLogin.orgName}
          </div>
          <h1 className="font-orbitron text-xl font-black text-white tracking-wider"
            style={{ fontFamily: 'var(--font-orbitron)' }}>
            {cfg.adminLogin.centerTitle}
          </h1>
          <p className="mt-1.5 text-slate-500 text-xs tracking-widest uppercase">
            {cfg.adminLogin.accessRestriction}
          </p>
        </div>

        {/* Card */}
        <div className="gamma-card-glow rounded-2xl p-6 relative scanline">
          <div
            className="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl"
            style={{ background: 'linear-gradient(90deg, #9333ea, #2563eb, #ec4899)' }}
          />

          {/* Clearance badge */}
          <div className="flex justify-center mb-5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-950/40 border border-amber-500/30">
              <span className="text-amber-400 text-xs">🔒</span>
              <span className="text-amber-300/80 text-xs font-semibold tracking-widest uppercase font-orbitron"
                style={{ fontFamily: 'var(--font-orbitron)' }}>
                {cfg.adminLogin.clearanceBadge}
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="username" className="block text-xs text-slate-400 uppercase tracking-widest font-semibold mb-2">
                {cfg.adminLogin.usernameLabel}
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                autoComplete="username"
                placeholder={cfg.adminLogin.usernamePlaceholder}
                className="gamma-input w-full rounded-xl px-4 py-3"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-xs text-slate-400 uppercase tracking-widest font-semibold mb-2">
                {cfg.adminLogin.passwordLabel}
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder={cfg.adminLogin.passwordPlaceholder}
                className="gamma-input w-full rounded-xl px-4 py-3"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-950/40 border border-red-500/30 shake">
                <span className="text-red-400 text-xs">⛔</span>
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !username.trim() || !password}
              className="gamma-btn w-full text-white font-bold py-3.5 rounded-xl text-xs tracking-widest uppercase"
              style={{ fontFamily: 'var(--font-orbitron)' }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {cfg.adminLogin.submitLoading}
                </span>
              ) : (
                cfg.adminLogin.submitButton
              )}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-slate-700 tracking-wide">
          {cfg.adminLogin.footer}
        </p>
      </div>
    </main>
  );
}
