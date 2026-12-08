import { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const LOCAL_AUTH_KEY = 'portfoliogenie_local_auth';
const LOCAL_AUTH_EVENT = 'portfoliogenie-auth-change';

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
    if (!isSupabaseConfigured) {
      const nextSession = { user: { email } };
      localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(nextSession));
      setSession(nextSession);
      notifyLocalAuthChange();
      return nextSession;
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    setSession(data.session);
    return data.session;
  };

  const signUp = async (email, password) => {
    if (!isSupabaseConfigured) {
      const nextSession = { user: { email } };
      localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(nextSession));
      setSession(nextSession);
      notifyLocalAuthChange();
      return nextSession;
    }
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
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
