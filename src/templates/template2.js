import { escapeHtml } from './escape.js';
import { normalizePortfolioData } from './normalize.js';

/**
 * Template 2 — Terminal (Dark Developer Theme)
 * Returns { 'index.html', 'style.css', 'script.js' }
 */
export function renderTemplate2(data = {}) {
  const { fullName, jobTitle, bio, email, github, linkedin, skills, projects } =
    normalizePortfolioData(data);

  const linksHtml = [
    email ? `<a href="${escapeHtml(email)}" class="cmd-link">--email</a>` : '',
    github
      ? `<a href="${escapeHtml(github)}" target="_blank" rel="noopener noreferrer" class="cmd-link">--github</a>`
      : '',
    linkedin
      ? `<a href="${escapeHtml(linkedin)}" target="_blank" rel="noopener noreferrer" class="cmd-link">--linkedin</a>`
      : '',
  ]
    .filter(Boolean)
    .join('');

  const skillsHtml = skills.length
    ? `
    <section class="panel" id="skills">
      <div class="panel-head"><span class="prompt">$</span> cat skills.txt</div>
      <ul class="chip-grid">
        ${skills.map((s) => `<li class="chip">${s}</li>`).join('')}
      </ul>
    </section>`
    : '';

  const projectsHtml = projects.length
    ? `
    <section class="panel" id="projects">
      <div class="panel-head"><span class="prompt">$</span> ls -la ~/projects</div>
      <div class="project-grid">
        ${projects
          .map(
            (p) => `
          <article class="card">
            <div class="card-top">
              <h3>${p.name}</h3>
              <div class="card-links">
                ${
                  p.repoUrl
                    ? `<a href="${escapeHtml(p.repoUrl)}" target="_blank" rel="noopener noreferrer">git</a>`
                    : ''
                }
                ${
                  p.liveUrl
                    ? `<a href="${escapeHtml(p.liveUrl)}" target="_blank" rel="noopener noreferrer">live</a>`
                    : ''
                }
              </div>
            </div>
            ${p.description ? `<p class="card-desc">${p.description}</p>` : ''}
            ${
              p.techStack.length
                ? `<ul class="tech-row">${p.techStack
                    .map((t) => `<li>${t}</li>`)
                    .join('')}</ul>`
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
  <div class="shell">
    <header class="terminal-bar">
      <div class="dots" aria-hidden="true">
        <span class="dot red"></span>
        <span class="dot yellow"></span>
        <span class="dot green"></span>
      </div>
      <span class="bar-title">portfolio@genie: ~</span>
    </header>

    <main class="content">
      <section class="hero">
        <p class="cmd"><span class="prompt">$</span> whoami</p>
        <h1>${fullName}</h1>
        <p class="role">&gt; ${jobTitle}</p>
        ${bio ? `<p class="bio">${bio}</p>` : ''}
        ${linksHtml ? `<div class="links">${linksHtml}</div>` : ''}
      </section>

      ${skillsHtml}
      ${projectsHtml}
    </main>

    <footer class="footer">
      <span>EOF</span>
      <span>Built with PortfolioGenie</span>
    </footer>
  </div>
</body>
</html>`;

  const css = `*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

:root {
  color-scheme: dark;
  --bg: #0b0f14;
  --surface: #121821;
  --surface-2: #18212d;
  --border: #243041;
  --ink: #e5edf5;
  --muted: #8fa3b8;
  --accent: #34d399;
  --accent-dim: rgba(52, 211, 153, 0.12);
}

html {
  scroll-behavior: smooth;
}

body {
  background: var(--bg);
  color: var(--ink);
  font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
  line-height: 1.6;
  padding: 28px 16px;
}

.shell {
  max-width: 920px;
  margin: 0 auto;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
}

.terminal-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  font-size: 12px;
  color: var(--muted);
}

.dots { display: flex; gap: 6px; }
.dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
.dot.red { background: #ef4444; }
.dot.yellow { background: #f59e0b; }
.dot.green { background: #10b981; }

.content {
  padding: 36px 28px;
  display: grid;
  gap: 32px;
}

.cmd, .panel-head {
  font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  font-size: 13px;
  color: var(--muted);
  margin-bottom: 10px;
}

.prompt {
  color: var(--accent);
  font-weight: 700;
  margin-right: 6px;
}

h1 {
  font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  font-size: clamp(28px, 4vw, 40px);
  font-weight: 700;
  letter-spacing: -0.02em;
  color: #ffffff;
  overflow-wrap: anywhere;
  text-wrap: balance;
}

.role {
  font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  color: var(--accent);
  font-size: 15px;
  margin-top: 4px;
  overflow-wrap: anywhere;
}

.bio {
  margin-top: 14px;
  color: var(--muted);
  max-width: 65ch;
  overflow-wrap: anywhere;
}

.links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 18px;
}

.cmd-link {
  font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  font-size: 13px;
  color: var(--accent);
  background: var(--accent-dim);
  border: 1px solid rgba(52, 211, 153, 0.3);
  padding: 6px 12px;
  border-radius: 4px;
  text-decoration: none;
  transition: background 0.15s ease;
}

.cmd-link:hover { background: rgba(52, 211, 153, 0.22); }

.panel {
  border-top: 1px solid var(--border);
  padding-top: 24px;
}

.chip-grid {
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.chip {
  font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  font-size: 12px;
  padding: 5px 10px;
  border-radius: 4px;
  background: var(--bg);
  border: 1px solid var(--border);
  color: var(--ink);
  overflow-wrap: anywhere;
}

.project-grid {
  display: grid;
  gap: 14px;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
}

.card {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-wrap: anywhere;
}

.card-top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 10px;
}

.card h3 {
  font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  font-size: 16px;
  color: #ffffff;
  overflow-wrap: anywhere;
}

.card-links {
  display: flex;
  flex-shrink: 0;
  gap: 10px;
  font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  font-size: 12px;
}

.card-links a {
  color: var(--accent);
  text-decoration: none;
}

.card-links a:hover { text-decoration: underline; }

.card-desc {
  font-size: 14px;
  color: var(--muted);
  overflow-wrap: anywhere;
}

.tech-row {
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: auto;
}

.tech-row li {
  font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  font-size: 11px;
  color: var(--accent);
  background: var(--accent-dim);
  padding: 2px 7px;
  border-radius: 3px;
  overflow-wrap: anywhere;
}

a:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
  border-radius: 3px;
}

.footer {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 16px;
  padding: 14px 28px;
  border-top: 1px solid var(--border);
  background: var(--surface-2);
  font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  font-size: 12px;
  color: var(--muted);
}

@media (max-width: 520px) {
  .content { padding: 24px 18px; }
  .footer { padding: 14px 18px; }
}

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
}
`;

  const js = `document.addEventListener('DOMContentLoaded', () => {
  document.documentElement.dataset.theme = 'terminal';
});`;

  return {
    'index.html': html,
    'style.css': css,
    'script.js': js,
  };
}
