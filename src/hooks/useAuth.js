import { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const LOCAL_AUTH_KEY = 'portfoliogenie_local_auth';
const LOCAL_USERS_KEY = 'portfoliogenie_local_users';
const LOCAL_AUTH_EVENT = 'portfoliogenie-auth-change';

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

async function hashPassword(password) {
  const input = String(password || '');
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const bytes = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return input;
}

function readLocalUsers() {
  try {
    const parsed = JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalUsers(users) {
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
}

function readLocalSession() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_AUTH_KEY) || 'null');
  } catch {
    return null;
  }
}

function notifyLocalAuthChange() {
  window.dispatchEvent(new Event(LOCAL_AUTH_EVENT));
}

function formatAuthError(error, fallback) {
  const msg = String(error?.message || '').toLowerCase();
  if (msg.includes('invalid login credentials')) {
    return 'Invalid email or password.';
  }
  if (msg.includes('already registered') || msg.includes('already exists')) {
    return 'An account with this email already exists.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Please confirm your email before signing in.';
  }
  if (msg.includes('network') || msg.includes('fetch')) {
    return 'Network error. Please check your connection and try again.';
  }
  return error?.message || fallback;
}

export default function useAuth() {
  const [session, setSession] = useState(() =>
    isSupabaseConfigured ? null : readLocalSession()
  );
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      const syncLocalSession = () => setSession(readLocalSession());
      window.addEventListener(LOCAL_AUTH_EVENT, syncLocalSession);
      window.addEventListener('storage', syncLocalSession);
      return () => {
        window.removeEventListener(LOCAL_AUTH_EVENT, syncLocalSession);
        window.removeEventListener('storage', syncLocalSession);
      };
    }

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session);
        setLoading(false);
      }
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) setSession(nextSession);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email, password) => {
    const cleanEmail = normalizeEmail(email);
    if (!cleanEmail || !password) {
      throw new Error('Email and password are required.');
    }

    if (!isSupabaseConfigured) {
      const users = readLocalUsers();
      const passwordHash = await hashPassword(password);
      const matched = users.find(
        (u) => normalizeEmail(u.email) === cleanEmail && u.passwordHash === passwordHash
      );
      if (!matched) {
        throw new Error('Invalid email or password.');
      }
      const nextSession = { user: { id: matched.id, email: matched.email } };
      localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(nextSession));
      setSession(nextSession);
      notifyLocalAuthChange();
      return nextSession;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error) throw new Error(formatAuthError(error, 'Unable to sign in.'));
    setSession(data.session);
    return data.session;
  };

  const signUp = async (email, password) => {
    const cleanEmail = normalizeEmail(email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('Please enter a valid email address.');
    }
    if (!password || password.length < 8) {
      throw new Error('Password must be at least 8 characters.');
    }

    if (!isSupabaseConfigured) {
      const users = readLocalUsers();
      if (users.some((u) => normalizeEmail(u.email) === cleanEmail)) {
        throw new Error('An account with this email already exists.');
      }
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `local-user-${Date.now()}`;
      const passwordHash = await hashPassword(password);
      const newUser = { id, email: cleanEmail, passwordHash };
      writeLocalUsers([...users, newUser]);

      const nextSession = { user: { id, email: cleanEmail } };
      localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(nextSession));
      setSession(nextSession);
      notifyLocalAuthChange();
      return nextSession;
    }

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
    });
    if (error) throw new Error(formatAuthError(error, 'Unable to create account.'));
    if (!data.session) {
      throw new Error('Account created. Please check your email to confirm your account, then sign in.');
    }
    setSession(data.session);
    return data.session;
  };

  const signOut = async () => {
    if (!isSupabaseConfigured) {
      localStorage.removeItem(LOCAL_AUTH_KEY);
      setSession(null);
      notifyLocalAuthChange();
      return;
    }
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setSession(null);
  };

  return {
    session,
    user: session?.user || null,
    loading,
    isAuthenticated: Boolean(session),
    signIn,
    signUp,
    signOut,
  };
}
