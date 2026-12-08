import { escapeHtml, safeUrl } from './escape.js';

/**
 * Normalizes and HTML-escapes portfolio data for safe static template rendering.
 */
export function normalizePortfolioData(data = {}) {
  const profile = data.profile ?? {};

  const rawFullName = typeof profile.fullName === 'string' ? profile.fullName.trim() : '';
  const rawJobTitle = typeof profile.jobTitle === 'string' ? profile.jobTitle.trim() : '';
  const rawBio = typeof profile.bio === 'string' ? profile.bio.trim() : '';
  const rawEmail = typeof profile.email === 'string' ? profile.email.trim() : '';

  const fullName = escapeHtml(rawFullName || 'Your Name');
  const jobTitle = escapeHtml(rawJobTitle || 'Your Profession');
  const bio = escapeHtml(rawBio);

  const email = safeUrl(rawEmail ? `mailto:${rawEmail}` : '');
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
      const rawName = typeof project.name === 'string' ? project.name.trim() : '';
      const rawDescription = typeof project.description === 'string' ? project.description.trim() : '';
      const repoUrl = safeUrl(project.repoUrl || '');
      const liveUrl = safeUrl(project.liveUrl || '');

      if (!rawName && !rawDescription && !repoUrl && !liveUrl && techStack.length === 0) {
        return null;
      }

      return {
        name: escapeHtml(rawName || 'Untitled Project'),
        description: escapeHtml(rawDescription),
        techStack,
        repoUrl,
        liveUrl,
      };
    })
    .filter(Boolean);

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
