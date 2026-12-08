
import { escapeHtml } from './escape.js';
import { normalizePortfolioData } from './normalize.js';

/**
 * Template 1 — Editorial (Warm Paper + Serif Headings)
 * Returns { 'index.html', 'style.css', 'script.js' }
 */
export function renderTemplate1(data = {}) {
  const { fullName, jobTitle, bio, email, github, linkedin, skills, projects } =
    normalizePortfolioData(data);

  const metaDescription = bio || `${fullName} — ${jobTitle}`;

  // Render skills
  const skillsHtml = skills
    .map((skill) => `<li>${skill}</li>`)
    .join('');

  // Render projects
  const projectsHtml = projects
    .map((project) => {
      const techStackHtml = project.techStack.length
        ? `<ul class="project-tech">${project.techStack
            .map((tech) => `<li>${tech}</li>`)
            .join('')}</ul>`
        : '';

      return `
        <article class="project">
          <h3>${project.name}</h3>

          ${project.description ? `<p>${project.description}</p>` : ''}

          ${techStackHtml}

          ${
            project.repoUrl || project.liveUrl
              ? `
            <div class="project-links">
              ${
                project.repoUrl
                  ? `<a href="${escapeHtml(project.repoUrl)}" target="_blank" rel="noopener noreferrer">Source code</a>`
                  : ''
              }
              ${
                project.liveUrl
                  ? `<a href="${escapeHtml(project.liveUrl)}" target="_blank" rel="noopener noreferrer">Live demo</a>`
                  : ''
              }
            </div>
          `
              : ''
          }
        </article>
      `;
    })
    .join('');

  // Render profile links only when available
  const profileLinksHtml =
    email || github || linkedin
      ? `
        <div class="profile-links">
          ${email ? `<a href="${escapeHtml(email)}">Email</a>` : ''}
          ${
            github
              ? `<a href="${escapeHtml(github)}" target="_blank" rel="noopener noreferrer">GitHub</a>`
              : ''
          }
          ${
            linkedin
              ? `<a href="${escapeHtml(linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn</a>`
              : ''
          }
        </div>
      `
      : '';

  // HTML document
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
  <header class="site-header">
    <a class="site-name" href="#home">${fullName}</a>
    <span class="site-label">PORTFOLIO</span>
  </header>

  <main id="home">
    <section class="intro" aria-labelledby="intro-title">
      <p class="eyebrow">ABOUT ME</p>
      <h1 id="intro-title">${fullName}</h1>
      <p class="job-title">${jobTitle}</p>

      ${bio ? `<p class="bio">${bio}</p>` : ''}

      ${profileLinksHtml}
    </section>

    ${
      skillsHtml
        ? `
    <section class="content-section" aria-labelledby="skills-title">
      <h2 id="skills-title">Skills</h2>
      <ul class="skills-list">${skillsHtml}</ul>
    </section>
    `
        : ''
    }

    ${
      projectsHtml
        ? `
    <section class="content-section" aria-labelledby="projects-title">
      <h2 id="projects-title">Selected Projects</h2>
      <div class="projects-list">${projectsHtml}</div>
    </section>
    `
        : ''
    }
  </main>

  <footer class="site-footer">
    <p>${fullName} · Personal Portfolio</p>
  </footer>
</body>
</html>`;

  // CSS styles
  const css = `
:root {
  color-scheme: light;
  --paper: #F4EFE6;
  --ink: #1B1B1B;
  --muted: #5C574E;
  --brand: #1F4D3A;
  --accent: #C4501B;
  --border: #D6CFC2;
}

* {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

body {
  margin: 0;
  background: var(--paper);
  color: var(--ink);
  font-family: system-ui, -apple-system, 'Segoe UI', Arial, sans-serif;
  line-height: 1.7;
}

h1, h2, h3, .site-name {
  font-family: Georgia, 'Times New Roman', Times, serif;
}

h1, h2 {
  text-wrap: balance;
}

.site-header,
main,
.site-footer {
  width: min(100% - 40px, 720px);
  margin-inline: auto;
}

.site-header {
  min-height: 76px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  border-bottom: 1px solid var(--border);
}

.site-name {
  color: var(--ink);
  font-size: 1.125rem;
  font-weight: 700;
  text-decoration: none;
  overflow-wrap: anywhere;
}

.site-label,
.eyebrow {
  color: var(--brand);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.intro {
  padding-block: 72px;
  border-bottom: 1px solid var(--border);
}

h1 {
  margin: 12px 0;
  font-size: clamp(2.5rem, 8vw, 4.5rem);
  line-height: 1.08;
  letter-spacing: -0.03em;
  overflow-wrap: anywhere;
}

.job-title {
  margin: 8px 0 0;
  color: var(--brand);
  font-size: 1.25rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.bio {
  margin: 16px 0 0;
  max-width: 600px;
  color: var(--muted);
  overflow-wrap: anywhere;
}

.profile-links {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 22px;
}

.profile-links a,
.project-links a {
  color: var(--brand);
  font-weight: 700;
  text-underline-offset: 4px;
  transition: color 0.15s ease;
}

.profile-links a:hover,
.project-links a:hover {
  color: var(--accent);
}

.content-section {
  padding-block: 40px;
  border-bottom: 1px solid var(--border);
}

h2 {
  margin: 0 0 24px;
  font-size: 1.75rem;
  line-height: 1.25;
}

.skills-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.skills-list li {
  padding: 6px 12px;
  border: 1px solid var(--border);
  border-radius: 2px;
  overflow-wrap: anywhere;
}

.projects-list {
  display: grid;
  gap: 24px;
}

.project {
  padding-top: 20px;
  border-top: 2px solid var(--brand);
  overflow-wrap: anywhere;
}

.project h3 {
  margin: 0;
  font-size: 1.25rem;
}

.project p {
  margin: 8px 0 0;
  color: var(--muted);
}

.project-tech {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 12px 0;
  padding: 0;
  list-style: none;
}

.project-tech li {
  color: var(--muted);
  border: 1px solid var(--border);
  padding: 3px 8px;
  font-size: 0.875rem;
  overflow-wrap: anywhere;
}

.project-links {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin-top: 12px;
}

a:focus-visible {
  outline: 3px solid var(--accent);
  outline-offset: 4px;
}

.site-footer {
  padding-block: 24px;
  color: var(--muted);
  font-size: 0.875rem;
  overflow-wrap: anywhere;
}

@media (min-width: 768px) {
  .site-header,
  main,
  .site-footer {
    width: min(100% - 64px, 720px);
  }

  .intro {
    padding-block: 96px;
  }
}

@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }
}
`;

  const js = `document.addEventListener('DOMContentLoaded', () => {
  document.documentElement.dataset.theme = 'editorial';
});`;

  return {
    'index.html': html,
    'style.css': css,
    'script.js': js,
  };
}
