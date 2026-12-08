import { supabase, isSupabaseConfigured } from './supabase';

async function invokeAiFunction(fnName, body) {
  if (!isSupabaseConfigured) {
    throw new Error('AI features require Supabase Edge Functions to be configured.');
  }

  const { data, error } = await supabase.functions.invoke(fnName, { body });

  if (error) {
    const response = error.context;
    if (response && typeof response.json === 'function') {
      let parsed = null;
      try {
        parsed = await response.json();
      } catch {
        // Ignore invalid JSON body
      }
      if (parsed?.error?.message || parsed?.message) {
        throw new Error(parsed.error?.message || parsed.message);
      }
      if (response.status === 401) {
        throw new Error('Your session has expired. Sign in again to use AI.');
      }
    }
    throw new Error('Could not reach the AI service. Your original text was kept.');
  }

  if (data?.error?.message || data?.message) {
    throw new Error(data.error?.message || data.message);
  }

  if (!data?.suggestion || typeof data.suggestion !== 'string') {
    throw new Error('AI returned an empty response. Your original text was kept.');
  }

  return data.suggestion.trim();
}

export async function generateAboutMe({ fullName = '', jobTitle = '', bio = '', skills = [], projects = [] }) {
  return invokeAiFunction('ai-about', {
    fullName,
    jobTitle,
    bio,
    skills,
    projects: (projects || []).map((p) => p?.name).filter(Boolean),
  });
}

export async function enhanceProjectDescription({ projectName = '', description = '', techStack = [] }) {
  return invokeAiFunction('ai-enhance', {
    projectName,
    description,
    techStack,
  });
}
