import { escapeHtml } from './escape.js';
import { normalizePortfolioData } from './normalize.js';

/**
 * Template 3 — Minimal Modern (Crisp White + Indigo Accent)
 * Returns { 'index.html', 'style.css', 'script.js' }
 */
export function renderTemplate3(data = {}) {
  const { fullName, jobTitle, bio, email, github, linkedin, skills, projects } =
    normalizePortfolioData(data);

  const navLinks = [
    skills.length ? '<a href="#skills">Skills</a>' : '',
    projects.length ? '<a href="#projects">Projects</a>' : '',
    email ? `<a href="${escapeHtml(email)}" class="nav-cta">Contact</a>` : '',
  ]
    .filter(Boolean)
    .join('');

  const socialLinks = [
    email ? `<a href="${escapeHtml(email)}" class="btn-primary">Get in touch</a>` : '',
    github
      ? `<a href="${escapeHtml(github)}" target="_blank" rel="noopener noreferrer" class="btn-ghost">GitHub ↗</a>`
      : '',
    linkedin
      ? `<a href="${escapeHtml(linkedin)}" target="_blank" rel="noopener noreferrer" class="btn-ghost">LinkedIn ↗</a>`
      : '',
  ]
    .filter(Boolean)
    .join('');

  const skillsHtml = skills.length
    ? `
    <section id="skills" class="section">
      <h2 class="section-title">Skills &amp; Tools</h2>
      <ul class="skill-pills">
        ${skills.map((s) => `<li>${s}</li>`).join('')}
      </ul>
    </section>`
    : '';

  const projectsHtml = projects.length
    ? `
    <section id="projects" class="section">
      <h2 class="section-title">Selected Work</h2>
      <div class="bento-grid">
        ${projects
          .map(
            (p) => `
          <article class="project-card">
            <div class="project-meta">
              <h3>${p.name}</h3>
              ${p.description ? `<p>${p.description}</p>` : ''}
            </div>
            ${
              p.techStack.length
                ? `<ul class="tag-list">${p.techStack
                    .map((t) => `<li>${t}</li>`)
                    .join('')}</ul>`
                : ''
            }
            ${
              p.repoUrl || p.liveUrl
                ? `<div class="actions">
                    ${
                      p.liveUrl
                        ? `<a href="${escapeHtml(p.liveUrl)}" target="_blank" rel="noopener noreferrer">Live Demo ↗</a>`
                        : ''
                    }
                    ${
                      p.repoUrl
                        ? `<a href="${escapeHtml(p.repoUrl)}" target="_blank" rel="noopener noreferrer">Source Code ↗</a>`
                        : ''
                    }
                  </div>`
                : ''
            }
          </article>`
          )
          .join('')}
      </div>
    </section>`
    : '';

  const metaDescription = bio || `${fullName} — ${jobTitle}`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="${metaDescription}">
  <title>${fullName} — ${jobTitle}</title>
  <link rel="stylesheet" href="./style.css">
  <script src="./script.js" defer></script>
</head>
<body>
  <header class="topbar">
    <div class="container topbar-inner">
      <span class="brand">${fullName}</span>
      <nav class="nav">${navLinks}</nav>
    </div>
  </header>

  <main class="container">
    <section class="hero">
      <span class="badge">${jobTitle}</span>
      <h1>Hi, I&rsquo;m ${fullName}.</h1>
      ${bio ? `<p class="lead">${bio}</p>` : ''}
      ${socialLinks ? `<div class="hero-actions">${socialLinks}</div>` : ''}
    </section>

    ${skillsHtml}
    ${projectsHtml}
  </main>

  <footer class="footer">
    <div class="container footer-inner">
      <span>${fullName}</span>
      <span>Built with PortfolioGenie</span>
    </div>
  </footer>
</body>
</html>`;

  const css = `*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

:root {
  color-scheme: light;
  --bg: #ffffff;
  --surface: #f8fafc;
  --border: #e2e8f0;
  --ink: #0f172a;
  --muted: #475569;
  --accent: #4f46e5;
  --accent-soft: #eef2ff;
}

html {
  scroll-behavior: smooth;
}

body {
  background: var(--bg);
  color: var(--ink);
  font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
  line-height: 1.65;
}

.container {
  max-width: 980px;
  margin: 0 auto;
  padding: 0 20px;
}

.topbar {
  position: sticky;
  top: 0;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border);
  z-index: 10;
}

.topbar-inner {
  min-height: 60px;
  padding-block: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 16px;
}

.brand {
  font-weight: 700;
  font-size: 15px;
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;
}

.nav {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 18px;
  font-size: 14px;
}

.nav a {
  color: var(--muted);
  text-decoration: none;
  font-weight: 500;
}

.nav a:hover { color: var(--ink); }

.nav .nav-cta {
  color: var(--accent);
  font-weight: 600;
}

.hero {
  padding: 72px 0 56px;
  border-bottom: 1px solid var(--border);
}

.badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 18px;
}

h1 {
  font-size: clamp(34px, 5vw, 52px);
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.03em;
  margin-bottom: 16px;
  overflow-wrap: anywhere;
  text-wrap: balance;
}

.lead {
  font-size: 18px;
  color: var(--muted);
  max-width: 62ch;
  overflow-wrap: anywhere;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 28px;
}

.btn-primary {
  display: inline-block;
  padding: 10px 20px;
  border-radius: 8px;
  background: var(--accent);
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  transition: filter 0.15s ease;
}

.btn-primary:hover { filter: brightness(0.92); }

.btn-ghost {
  display: inline-block;
  padding: 10px 18px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--ink);
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  transition: border-color 0.15s ease;
}

.btn-ghost:hover { border-color: var(--ink); }

.section {
  padding: 52px 0;
  border-bottom: 1px solid var(--border);
  scroll-margin-top: 76px;
}

.section-title {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.01em;
  margin-bottom: 20px;
}

.skill-pills {
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.skill-pills li {
  padding: 6px 14px;
  border-radius: 8px;
  background: var(--surface);
  border: 1px solid var(--border);
  font-size: 14px;
  font-weight: 500;
  overflow-wrap: anywhere;
}

.bento-grid {
  display: grid;
  gap: 18px;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
}

.project-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow-wrap: anywhere;
}

.project-card h3 {
  font-size: 17px;
  font-weight: 700;
  margin-bottom: 6px;
}

.project-card p {
  font-size: 14px;
  color: var(--muted);
}

.tag-list {
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag-list li {
  font-size: 12px;
  font-weight: 500;
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
}

.actions {
  margin-top: auto;
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  font-size: 13px;
  font-weight: 600;
}

.actions a {
  color: var(--accent);
  text-decoration: none;
}

.actions a:hover { text-decoration: underline; }

a:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
  border-radius: 4px;
}

.footer {
  padding: 28px 0;
  color: var(--muted);
  font-size: 13px;
}

.footer-inner {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
}

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
}
`;

  const js = `document.addEventListener('DOMContentLoaded', () => {
  document.documentElement.dataset.theme = 'minimal';
});`;

  return {
    'index.html': html,
    'style.css': css,
    'script.js': js,
  };
}
