import { supabase, isSupabaseConfigured } from './supabase';

const LOCAL_STORAGE_KEY = 'portfoliogenie_local_portfolios';

export function emptyPortfolio() {
  return {
    title: 'Untitled',
    template: 'template1',
    profile: {
      fullName: '',
      jobTitle: '',
      bio: '',
      email: '',
      github: '',
      linkedin: '',
    },
    skills: [],
    projects: [],
  };
}

function readLocalPortfolios() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalPortfolios(rows) {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(rows));
}

function generateLocalId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export async function listPortfolios() {
  if (!isSupabaseConfigured) {
    return readLocalPortfolios()
      .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
      .map(({ id, title, template, is_published, updated_at }) => ({
        id,
        title,
        template,
        is_published: Boolean(is_published),
        updated_at,
      }));
  }

  const { data, error } = await supabase
    .from('portfolios')
    .select('id, title, template, is_published, updated_at')
    .order('updated_at', { ascending: false });

  if (error) {
    // Graceful fallback if 003_publish_portfolio.sql hasn't been applied yet
    if (error.message && error.message.includes('is_published')) {
      const fallback = await supabase
        .from('portfolios')
        .select('id, title, template, updated_at')
        .order('updated_at', { ascending: false });
      if (fallback.error) {
        throw new Error('Failed to load portfolios: ' + fallback.error.message);
      }
      return (fallback.data || []).map((row) => ({ ...row, is_published: false }));
    }
    throw new Error('Failed to load portfolios: ' + error.message);
  }
  return data || [];
}

export async function createPortfolio(title = 'Untitled') {
  const empty = emptyPortfolio();
  empty.title = title;

  if (!isSupabaseConfigured) {
    const now = new Date().toISOString();
    const row = {
      id: generateLocalId(),
      title,
      template: empty.template,
      data: empty,
      is_published: false,
      created_at: now,
      updated_at: now,
    };
    const rows = readLocalPortfolios();
    writeLocalPortfolios([row, ...rows]);
    return row;
  }

  const { data, error } = await supabase
    .from('portfolios')
    .insert({
      title,
      template: empty.template,
      data: empty,
    })
    .select()
    .single();

  if (error) {
    throw new Error('Failed to create portfolio: ' + error.message);
  }
  return data;
}

export async function createPortfolioWithData(imported) {
  const base = emptyPortfolio();
  const profile = imported?.profile || {};
  const fullName = typeof profile.fullName === 'string' ? profile.fullName.trim().slice(0, 80) : '';
  const title = fullName ? `${fullName} Portfolio`.slice(0, 80) : 'Untitled';

  const nextData = {
    ...base,
    title,
    profile: {
      ...base.profile,
      fullName,
      jobTitle: typeof profile.jobTitle === 'string' ? profile.jobTitle.trim().slice(0, 80) : '',
      bio: typeof profile.bio === 'string' ? profile.bio.trim().slice(0, 1000) : '',
      email: typeof profile.email === 'string' ? profile.email.trim().slice(0, 254) : '',
      github: typeof profile.github === 'string' ? profile.github.trim().slice(0, 300) : '',
      linkedin: typeof profile.linkedin === 'string' ? profile.linkedin.trim().slice(0, 300) : '',
    },
    skills: Array.isArray(imported?.skills) ? imported.skills.slice(0, 30) : [],
    projects: Array.isArray(imported?.projects)
      ? imported.projects.slice(0, 20).map((p) => ({
          name: (p?.name || 'Untitled Project').trim().slice(0, 80),
          description: (p?.description || '').trim().slice(0, 500),
          techStack: Array.isArray(p?.techStack) ? p.techStack.slice(0, 12) : [],
          repoUrl: (p?.repoUrl || '').trim().slice(0, 300),
          liveUrl: (p?.liveUrl || '').trim().slice(0, 300),
        }))
      : [],
  };

  if (!isSupabaseConfigured) {
    const now = new Date().toISOString();
    const row = {
      id: generateLocalId(),
      title,
      template: nextData.template,
      data: nextData,
      is_published: false,
      created_at: now,
      updated_at: now,
    };
    const rows = readLocalPortfolios();
    writeLocalPortfolios([row, ...rows]);
    return row;
  }

  const { data, error } = await supabase
    .from('portfolios')
    .insert({
      title,
      template: nextData.template,
      data: nextData,
    })
    .select()
    .single();

  if (error) {
    throw new Error('Failed to create portfolio: ' + error.message);
  }
  return data;
}

export async function getPortfolio(id) {
  if (!isSupabaseConfigured) {
    const found = readLocalPortfolios().find((p) => p.id === id);
    if (!found) {
      throw new Error('Portfolio not found');
    }
    return found;
  }

  const { data, error } = await supabase
    .from('portfolios')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    throw new Error('Portfolio not found or access denied: ' + error.message);
  }
  return data;
}

export async function updatePortfolio(id, updates) {
  const payload = {};
  if (updates.title !== undefined) payload.title = updates.title;
  if (updates.template !== undefined) payload.template = updates.template;
  if (updates.data !== undefined) payload.data = updates.data;

  if (!isSupabaseConfigured) {
    const rows = readLocalPortfolios();
    const idx = rows.findIndex((p) => p.id === id);
    if (idx === -1) {
      throw new Error('Portfolio not found');
    }
    const updated = {
      ...rows[idx],
      ...payload,
      updated_at: new Date().toISOString(),
    };
    rows[idx] = updated;
    writeLocalPortfolios(rows);
    return updated;
  }

  const { data, error } = await supabase
    .from('portfolios')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error('Failed to save portfolio: ' + error.message);
  }
  return data;
}

export async function deletePortfolio(id) {
  if (!isSupabaseConfigured) {
    const rows = readLocalPortfolios().filter((p) => p.id !== id);
    writeLocalPortfolios(rows);
    return;
  }

  const { error } = await supabase
    .from('portfolios')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error('Failed to delete portfolio: ' + error.message);
  }
}

export async function clonePortfolio(id) {
  const original = await getPortfolio(id);
  const clonedData = JSON.parse(JSON.stringify(original.data || emptyPortfolio()));
  const newTitle = `${original.title || 'Untitled'} (copy)`;
  clonedData.title = newTitle;

  if (!isSupabaseConfigured) {
    const now = new Date().toISOString();
    const row = {
      id: generateLocalId(),
      title: newTitle,
      template: original.template || 'template1',
      data: clonedData,
      is_published: false,
      created_at: now,
      updated_at: now,
    };
    const rows = readLocalPortfolios();
    writeLocalPortfolios([row, ...rows]);
    return row;
  }

  const { data, error } = await supabase
    .from('portfolios')
    .insert({
      title: newTitle,
      template: original.template || 'template1',
      data: clonedData,
    })
    .select()
    .single();

  if (error) {
    throw new Error('Failed to clone portfolio: ' + error.message);
  }
  return data;
}

export async function setPortfolioPublished(id, isPublished) {
  const nextPublished = Boolean(isPublished);

  if (!isSupabaseConfigured) {
    const rows = readLocalPortfolios();
    const idx = rows.findIndex((p) => p.id === id);
    if (idx === -1) {
      throw new Error('Portfolio not found');
    }
    const updated = {
      ...rows[idx],
      is_published: nextPublished,
      updated_at: new Date().toISOString(),
    };
    rows[idx] = updated;
    writeLocalPortfolios(rows);
    return updated;
  }

  const { data, error } = await supabase
    .from('portfolios')
    .update({ is_published: nextPublished })
    .eq('id', id)
    .select('id, is_published, updated_at')
    .single();

  if (error) {
    if (error.message && (error.message.includes('is_published') || error.message.includes('schema cache'))) {
      throw new Error(
        'Database migration required: run supabase/migrations/003_publish_portfolio.sql in Supabase SQL Editor to enable publishing.'
      );
    }
    throw new Error('Failed to update publish status: ' + error.message);
  }
  return data;
}

export async function getPublishedPortfolio(id) {
  if (!id || typeof id !== 'string') {
    throw new Error('Portfolio not found or is not published.');
  }

  if (!isSupabaseConfigured) {
    const found = readLocalPortfolios().find((p) => p.id === id && p.is_published);
    if (!found) {
      throw new Error('Portfolio not found or is not published.');
    }
    return found;
  }

  const { data, error } = await supabase
    .from('portfolios')
    .select('id, title, template, data, is_published, updated_at')
    .eq('id', id)
    .eq('is_published', true)
    .single();

  if (error || !data) {
    throw new Error('Portfolio not found or is not published.');
  }
  return data;
}
