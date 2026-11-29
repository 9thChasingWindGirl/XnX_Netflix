import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRight, faFilm, faKey, faUserPlus } from '@fortawesome/free-solid-svg-icons';
import { useApp } from '../context/AppContext';

type AuthMode = 'login' | 'register' | 'reset';

export const OnboardingPage: React.FC = () => {
  const { signInAccount, navigate, showNotice } = useApp();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (mode === 'reset') {
      showNotice(`Password reset instructions sent to ${email}`, 'success');
      setMode('login');
      return;
    }
    if (password.trim().length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    signInAccount(email.trim(), displayName.trim() || email.split('@')[0]);
    navigate('home');
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-80px)] max-w-md flex-col justify-center px-6 py-12">
      <div className="rounded-2xl border border-white/10 bg-[#181818] p-7 shadow-2xl">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E50914] text-white">
            <FontAwesomeIcon icon={faFilm} />
          </span>
          <div>
            <h1 className="font-display text-xl font-bold text-[#FFFFFF]">XnX Player Account</h1>
            <p className="text-xs text-[#B3B3B3]">Optional sign-in for cross-device sync</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-1 rounded-lg bg-[#242424] p-1">
          {(
            [
              { id: 'login', label: 'Sign In' },
              { id: 'register', label: 'Register' },
              { id: 'reset', label: 'Reset' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id);
                setError(null);
              }}
              className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                mode === tab.id
                  ? 'bg-[#E50914] text-white'
                  : 'text-[#B3B3B3] hover:text-[#FFFFFF]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="onboard-name" className="mb-1.5 block text-xs text-[#E5E5E5]">
                Display Name
              </label>
              <input
                id="onboard-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Cinema Desk"
                className="h-9 w-full rounded-lg border border-white/10 bg-[#242424] px-3 text-sm text-[#FFFFFF] focus:border-[#E50914] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="onboard-email" className="mb-1.5 block text-xs text-[#E5E5E5]">
              Email Address
            </label>
            <input
              id="onboard-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="viewer@example.com"
              className="h-9 w-full rounded-lg border border-white/10 bg-[#242424] px-3 text-sm text-[#FFFFFF] focus:border-[#E50914] focus:outline-none"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <label htmlFor="onboard-pass" className="mb-1.5 block text-xs text-[#E5E5E5]">
                Password
              </label>
              <input
                id="onboard-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="h-9 w-full rounded-lg border border-white/10 bg-[#242424] px-3 text-sm text-[#FFFFFF] focus:border-[#E50914] focus:outline-none"
              />
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="mt-1 flex h-10 items-center justify-center gap-2 rounded-lg bg-[#E50914] text-xs font-semibold text-white hover:bg-[#F40612]"
          >
            <FontAwesomeIcon
              icon={
                mode === 'register' ? faUserPlus : mode === 'reset' ? faKey : faArrowRight
              }
            />
            <span>
              {mode === 'login'
                ? 'Sign In & Sync'
                : mode === 'register'
                ? 'Create Account'
                : 'Send Reset Link'}
            </span>
          </button>
        </form>

        <div className="mt-5 border-t border-white/[0.08] pt-4 text-center">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="text-xs font-medium text-[#B3B3B3] hover:text-[#FFFFFF]"
          >
            Continue without Login (Local Mode)
          </button>
        </div>
      </div>
    </div>
  );
};
