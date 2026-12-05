import { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const LOCAL_AUTH_KEY = 'portfoliogenie_local_auth';

function readLocalSession() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_AUTH_KEY) || 'null');
  } catch {
    return null;
  }
}

export default function useAuth() {
  const [session, setSession] = useState(() =>
    isSupabaseConfigured ? null : readLocalSession()
  );
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return undefined;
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
    isAuthenticated: isSupabaseConfigured ? Boolean(session) : true,
    signIn,
    signUp,
    signOut,
  };
}
