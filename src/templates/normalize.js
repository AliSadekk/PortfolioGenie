import { escapeHtml, safeUrl } from './escape.js';

/**
 * Normalizes and HTML-escapes portfolio data for safe static template rendering.
 */
export function normalizePortfolioData(data = {}) {
  const profile = data.profile ?? {};

  const fullName = escapeHtml(profile.fullName || 'Your Name');
  const jobTitle = escapeHtml(profile.jobTitle || 'Your Profession');
  const bio = escapeHtml(profile.bio || '');

  const email = safeUrl(profile.email ? `mailto:${profile.email}` : '');
  const github = safeUrl(profile.github || '');
  const linkedin = safeUrl(profile.linkedin || '');

  const skills = (Array.isArray(data.skills) ? data.skills : [])
    .filter((skill) => typeof skill === 'string' && skill.trim())
    .map((skill) => escapeHtml(skill.trim()));

  const projects = (Array.isArray(data.projects) ? data.projects : [])
    .filter((p) => p && typeof p === 'object' && !Array.isArray(p))
    .map((project) => {
      const techStack = Array.isArray(project.techStack)
        ? project.techStack
            .filter((t) => typeof t === 'string' && t.trim())
            .map((t) => escapeHtml(t.trim()))
        : [];
      return {
        name: escapeHtml(project.name || 'Untitled Project'),
        description: escapeHtml(project.description || ''),
        techStack,
        repoUrl: safeUrl(project.repoUrl || ''),
        liveUrl: safeUrl(project.liveUrl || ''),
      };
    });

  return {
    fullName,
    jobTitle,
    bio,
    email,
    github,
    linkedin,
    skills,
    projects,
  };
}
