import { useState, useEffect, useCallback, useRef } from 'react';
import { getPortfolio, updatePortfolio, setPortfolioPublished, emptyPortfolio } from '../lib/portfolios';

const MAX_SKILLS = 30;
const MAX_PROJECTS = 20;

export default function useBuilder(id) {
  const [data, setData] = useState(null);
  const [title, setTitle] = useState('Untitled');
  const [template, setTemplateState] = useState('template1');
  const [isPublished, setIsPublished] = useState(false);
  const [status, setStatus] = useState('saved');
  const [loadError, setLoadError] = useState(null);
  const [loadingData, setLoadingData] = useState(true);

  const saveTimeoutRef = useRef(null);
  const seqRef = useRef(0);
  const retryTimeoutRef = useRef(null);
  const latestDataRef = useRef(null);
  const latestTitleRef = useRef('Untitled');
  const latestTemplateRef = useRef('template1');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoadingData(true);
      setLoadError(null);
      try {
        const row = await getPortfolio(id);
        if (cancelled) return;
        const base = emptyPortfolio();
        const portfolioData = row.data || base;
        const merged = {
          ...base,
          ...portfolioData,
          profile: { ...base.profile, ...(portfolioData.profile || {}) },
          skills: Array.isArray(portfolioData.skills) ? portfolioData.skills : [],
          projects: Array.isArray(portfolioData.projects) ? portfolioData.projects : [],
        };
        setData(merged);
        setTitle(row.title || 'Untitled');
        setTemplateState(row.template || 'template1');
        setIsPublished(Boolean(row.is_published));

        latestDataRef.current = merged;
        latestTitleRef.current = row.title || 'Untitled';
        latestTemplateRef.current = row.template || 'template1';
        setStatus('saved');
      } catch (err) {
        if (!cancelled) setLoadError(err.message);
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    }

    if (id) {
      load();
    }
    return () => {
      cancelled = true;
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
    };
  }, [id]);

  const performSaveRef = useRef(null);

  const performSave = useCallback((targetData, targetTitle, targetTemplate, seq, attempt = 1) => {
    setStatus('saving');
    updatePortfolio(id, {
      title: targetTitle,
      template: targetTemplate,
      data: targetData,
    })
      .then(() => {
        if (seq === seqRef.current) {
          setStatus('saved');
        }
      })
      .catch((err) => {
        if (seq !== seqRef.current) return;
        if (attempt === 1) {
          retryTimeoutRef.current = setTimeout(() => {
            performSaveRef.current?.(targetData, targetTitle, targetTemplate, seq, 2);
          }, 2000);
        } else if (attempt === 2) {
          retryTimeoutRef.current = setTimeout(() => {
            performSaveRef.current?.(targetData, targetTitle, targetTemplate, seq, 3);
          }, 4000);
        } else {
          console.error('Autosave failed:', err);
          setStatus('error');
        }
      });
  }, [id]);

  useEffect(() => {
    performSaveRef.current = performSave;
  }, [performSave]);

  const scheduleSave = useCallback((newData, newTitle, newTemplate) => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);

    setStatus('unsaved');
    latestDataRef.current = newData;
    latestTitleRef.current = newTitle;
    latestTemplateRef.current = newTemplate;

    const seq = ++seqRef.current;
    saveTimeoutRef.current = setTimeout(() => {
      performSave(newData, newTitle, newTemplate, seq, 1);
    }, 1000);
  }, [performSave]);

  // Warn on unsaved changes before leaving
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (status !== 'saved') {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [status]);

  const updateField = useCallback((path, value) => {
    setData((prev) => {
      if (!prev) return prev;
      const clone = JSON.parse(JSON.stringify(prev));
      const parts = path.split('.');
      let cur = clone;
      for (let i = 0; i < parts.length - 1; i++) {
        if (cur[parts[i]] === undefined || cur[parts[i]] === null) {
          cur[parts[i]] = {};
        }
        cur = cur[parts[i]];
      }
      cur[parts[parts.length - 1]] = value;

      let nextTitle = latestTitleRef.current;
      let nextTemplate = latestTemplateRef.current;
      if (path === 'title') {
        nextTitle = value;
        setTitle(value);
      }
      if (path === 'template') {
        nextTemplate = value;
        setTemplateState(value);
      }

      scheduleSave(clone, nextTitle, nextTemplate);
      return clone;
    });
  }, [scheduleSave]);

  const addSkill = useCallback((name) => {
    const trimmed = (name || '').trim();
    if (!trimmed) return;
    setData((prev) => {
      if (!prev) return prev;
      if (prev.skills.length >= MAX_SKILLS) return prev;
      if (prev.skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) return prev;
      const clone = { ...prev, skills: [...prev.skills, trimmed] };
      scheduleSave(clone, latestTitleRef.current, latestTemplateRef.current);
      return clone;
    });
  }, [scheduleSave]);

  const removeSkill = useCallback((index) => {
    setData((prev) => {
      if (!prev) return prev;
      const clone = {
        ...prev,
        skills: prev.skills.filter((_, i) => i !== index),
      };
      scheduleSave(clone, latestTitleRef.current, latestTemplateRef.current);
      return clone;
    });
  }, [scheduleSave]);

  const addProject = useCallback((project) => {
    setData((prev) => {
      if (!prev) return prev;
      if (prev.projects.length >= MAX_PROJECTS) return prev;
      const clone = {
        ...prev,
        projects: [...prev.projects, project],
      };
      scheduleSave(clone, latestTitleRef.current, latestTemplateRef.current);
      return clone;
    });
  }, [scheduleSave]);

  const updateProject = useCallback((index, patch) => {
    setData((prev) => {
      if (!prev) return prev;
      const nextProjects = prev.projects.map((p, i) => (i === index ? { ...p, ...patch } : p));
      const clone = { ...prev, projects: nextProjects };
      scheduleSave(clone, latestTitleRef.current, latestTemplateRef.current);
      return clone;
    });
  }, [scheduleSave]);

  const removeProject = useCallback((index) => {
    setData((prev) => {
      if (!prev) return prev;
      const clone = {
        ...prev,
        projects: prev.projects.filter((_, i) => i !== index),
      };
      scheduleSave(clone, latestTitleRef.current, latestTemplateRef.current);
      return clone;
    });
  }, [scheduleSave]);

  const setTemplate = useCallback((templateId) => {
    setTemplateState(templateId);
    setData((prev) => {
      if (!prev) return prev;
      const clone = { ...prev, template: templateId };
      scheduleSave(clone, latestTitleRef.current, templateId);
      return clone;
    });
  }, [scheduleSave]);

  const applyImportedProjects = useCallback((projects) => {
    setData((prev) => {
      if (!prev) return prev;
      const existingUrls = new Set(prev.projects.map((p) => p.repoUrl).filter(Boolean));
      const toAdd = (projects || []).filter((p) => !existingUrls.has(p.repoUrl) && p.repoUrl);
      const available = MAX_PROJECTS - prev.projects.length;
      const added = toAdd.slice(0, available);
      if (added.length === 0) return prev;

      const clone = { ...prev, projects: [...prev.projects, ...added] };
      scheduleSave(clone, latestTitleRef.current, latestTemplateRef.current);
      return clone;
    });
  }, [scheduleSave]);

  const applyImportedCv = useCallback((imported) => {
    if (!imported || typeof imported !== 'object') return;
    setData((prev) => {
      if (!prev) return prev;

      const nextProfile = { ...prev.profile };
      if (imported.profile) {
        for (const field of ['fullName', 'jobTitle', 'bio', 'email', 'github', 'linkedin']) {
          const val = typeof imported.profile[field] === 'string' ? imported.profile[field].trim() : '';
          if (val) nextProfile[field] = val;
        }
      }

      const nextSkills = [...prev.skills];
      if (Array.isArray(imported.skills)) {
        for (const raw of imported.skills) {
          if (nextSkills.length >= MAX_SKILLS) break;
          const skill = typeof raw === 'string' ? raw.trim().slice(0, 40) : '';
          if (skill && !nextSkills.some((s) => s.toLowerCase() === skill.toLowerCase())) {
            nextSkills.push(skill);
          }
        }
      }

      const nextProjects = [...prev.projects];
      if (Array.isArray(imported.projects)) {
        for (const proj of imported.projects) {
          if (nextProjects.length >= MAX_PROJECTS) break;
          if (!proj || typeof proj !== 'object') continue;
          const name = (proj.name || '').trim().slice(0, 80);
          const repoUrl = (proj.repoUrl || '').trim().slice(0, 300);
          const duplicate = nextProjects.some(
            (existing) =>
              (repoUrl && existing.repoUrl && existing.repoUrl === repoUrl) ||
              (name && existing.name && existing.name.toLowerCase() === name.toLowerCase())
          );
          if (!duplicate && (name || proj.description)) {
            nextProjects.push({
              name: name || 'Untitled Project',
              description: (proj.description || '').trim().slice(0, 500),
              techStack: Array.isArray(proj.techStack) ? proj.techStack.slice(0, 12) : [],
              repoUrl,
              liveUrl: (proj.liveUrl || '').trim().slice(0, 300),
            });
          }
        }
      }

      let nextTitle = latestTitleRef.current;
      if ((!nextTitle || nextTitle === 'Untitled') && nextProfile.fullName) {
        nextTitle = `${nextProfile.fullName} Portfolio`.slice(0, 80);
        setTitle(nextTitle);
      }

      const clone = {
        ...prev,
        title: nextTitle,
        profile: nextProfile,
        skills: nextSkills,
        projects: nextProjects,
      };
      scheduleSave(clone, nextTitle, latestTemplateRef.current);
      return clone;
    });
  }, [scheduleSave]);

  const applySuggestion = useCallback((path, text) => {
    updateField(path, text);
  }, [updateField]);

  const retrySave = useCallback(() => {
    if (!latestDataRef.current) return;
    const seq = ++seqRef.current;
    performSave(latestDataRef.current, latestTitleRef.current, latestTemplateRef.current, seq, 1);
  }, [performSave]);

  const setPublished = useCallback(async (nextPublished) => {
    const updated = await setPortfolioPublished(id, nextPublished);
    const resolved = Boolean(updated?.is_published ?? nextPublished);
    setIsPublished(resolved);
    return resolved;
  }, [id]);

  return {
    data,
    title,
    template,
    isPublished,
    status,
    loadError,
    loadingData,
    updateField,
    addSkill,
    removeSkill,
    addProject,
    updateProject,
    removeProject,
    setTemplate,
    setPublished,
    applyImportedProjects,
    applyImportedCv,
    applySuggestion,
    retrySave,
  };
}
