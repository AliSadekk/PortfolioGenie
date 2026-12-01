import { escapeHtml, safeUrl } from '../templates/escape.js';

export const CV_TEMPLATES = [
  {
    id: 'classic',
    name: 'Classic ATS',
    description: 'Black text, crisp horizontal rules, universal ATS standard.',
    accent: '#111827',
  },
  {
    id: 'executive',
    name: 'Executive Navy',
    description: 'Dark navy headings & dividers with refined hierarchy.',
    accent: '#1E3A5F',
  },
  {
    id: 'modern',
    name: 'Modern Minimal',
    description: 'Clean charcoal typography with generous breathing room.',
    accent: '#0F172A',
  },
];

export const CV_FONTS = [
  { id: 'calibri', label: 'Calibri', stack: 'Calibri, Arial, Helvetica, sans-serif' },
  { id: 'arial', label: 'Arial', stack: 'Arial, Helvetica, sans-serif' },
  { id: 'helvetica', label: 'Helvetica', stack: 'Helvetica, Arial, sans-serif' },
  { id: 'times', label: 'Times New Roman', stack: '"Times New Roman", Times, serif' },
];

export const DEFAULT_SECTION_ORDER = [
  'summary',
  'experience',
  'education',
  'technicalSkills',
  'softSkills',
  'projects',
  'certifications',
  'courses',
  'languages',
];

export const SECTION_META = {
  summary: { label: 'Professional Summary', optional: true },
  experience: { label: 'Work Experience', optional: true },
  education: { label: 'Education', optional: true },
  technicalSkills: { label: 'Technical Skills', optional: true },
  softSkills: { label: 'Soft Skills', optional: true },
  projects: { label: 'Projects', optional: true },
  certifications: { label: 'Certifications', optional: true },
  courses: { label: 'Courses and Training', optional: true },
  languages: { label: 'Languages', optional: true },
};

export function splitBullets(text) {
  if (Array.isArray(text)) {
    return text.map((line) => String(line).trim()).filter(Boolean);
  }
  if (typeof text === 'string') {
    return text
      .split(/\r?\n/)
      .map((line) => line.replace(/^[•\-*]\s*/, '').trim())
      .filter(Boolean);
  }
  return [];
}

export function normalizeCvData(data = {}) {
  const profile = data.profile ?? {};
  const technicalSkills = Array.isArray(data.technicalSkills)
    ? data.technicalSkills
    : Array.isArray(data.skills)
      ? data.skills
      : [];
  const softSkills = Array.isArray(data.softSkills) ? data.softSkills : [];
  const experience = Array.isArray(data.experience) ? data.experience : [];
  const education = Array.isArray(data.education) ? data.education : [];
  const projects = Array.isArray(data.projects) ? data.projects : [];
  const certifications = Array.isArray(data.certifications) ? data.certifications : [];
  const courses = Array.isArray(data.courses) ? data.courses : [];
  const languages = Array.isArray(data.languages)
    ? data.languages
    : typeof data.additional?.languages === 'string' && data.additional.languages.trim()
      ? data.additional.languages
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  const hiddenSections = Array.isArray(data.hiddenSections) ? data.hiddenSections : [];
  const rawOrder = Array.isArray(data.sectionOrder) ? data.sectionOrder : DEFAULT_SECTION_ORDER;
  const sectionOrder = [
    ...rawOrder.filter((id) => DEFAULT_SECTION_ORDER.includes(id)),
    ...DEFAULT_SECTION_ORDER.filter((id) => !rawOrder.includes(id)),
  ];

  return {
    cvTemplate: data.cvTemplate || 'executive',
    cvFont: data.cvFont || 'calibri',
    profile: {
      fullName: profile.fullName || '',
      jobTitle: profile.jobTitle || '',
      location: profile.location || '',
      phone: profile.phone || '',
      email: profile.email || '',
      linkedin: profile.linkedin || '',
      github: profile.github || '',
      bio: profile.bio || '',
    },
    technicalSkills: technicalSkills.filter((s) => typeof s === 'string' && s.trim()),
    softSkills: softSkills.filter((s) => typeof s === 'string' && s.trim()),
    experience: experience.filter((e) => e && typeof e === 'object'),
    education: education.filter((e) => e && typeof e === 'object'),
    projects: projects.filter((p) => p && typeof p === 'object'),
    certifications: certifications.filter((c) => c && typeof c === 'object'),
    courses: courses.filter((c) => c && typeof c === 'object'),
    languages: languages.filter((l) => typeof l === 'string' && l.trim()),
    sectionOrder,
    hiddenSections,
  };
}

/**
 * generateCV(data) → HTML string
 * Generates a strict single-column, ATS-compliant resume with centered header.
 */
export function generateCV(rawData = {}) {
  const cv = normalizeCvData(rawData);
  const { profile } = cv;
  const hidden = new Set(cv.hiddenSections);

  const fontObj = CV_FONTS.find((f) => f.id === cv.cvFont) || CV_FONTS[0];
  // The generated resume is intentionally monochrome for maximum ATS and print compatibility.
  const headingColor = '#000000';

  const fullName = escapeHtml((profile.fullName || 'YOUR NAME').toUpperCase());
  const jobTitle = escapeHtml((profile.jobTitle || '').toUpperCase());
  const location = profile.location ? escapeHtml(profile.location.trim()) : '';
  const phone = profile.phone ? escapeHtml(profile.phone.trim()) : '';
  const email = profile.email ? escapeHtml(profile.email.trim()) : '';
  const linkedin = safeUrl(profile.linkedin || '');
  const github = safeUrl(profile.github || '');

  const contactItems = [
    location,
    phone,
    email ? `<a href="mailto:${email}">${email}</a>` : '',
    linkedin
      ? `<a href="${escapeHtml(linkedin)}">${escapeHtml(linkedin.replace(/^https?:\/\/(www\.)?/, ''))}</a>`
      : '',
    github
      ? `<a href="${escapeHtml(github)}">${escapeHtml(github.replace(/^https?:\/\/(www\.)?/, ''))}</a>`
      : '',
  ].filter(Boolean);

  const sectionRenderers = {
    summary: () => {
      if (!profile.bio.trim()) return '';
      return `
      <section class="cv-section">
        <h2>PROFESSIONAL SUMMARY</h2>
        <p class="body-text">${escapeHtml(profile.bio.trim())}</p>
      </section>`;
    },

    experience: () => {
      const valid = cv.experience.filter((e) => e.role?.trim() || e.company?.trim());
      if (!valid.length) return '';
      return `
      <section class="cv-section">
        <h2>WORK EXPERIENCE</h2>
        ${valid
          .map((item) => {
            const titleParts = [item.role, item.company]
              .filter((v) => typeof v === 'string' && v.trim())
              .map((v) => escapeHtml(v.trim()));
            const locationPart = item.location?.trim() ? ` — ${escapeHtml(item.location.trim())}` : '';
            const period = item.period ? escapeHtml(item.period.trim()) : '';
            const bullets = splitBullets(item.bullets);
            return `
            <div class="entry">
              <div class="entry-header">
                <span class="entry-title">${titleParts.join(' | ')}${locationPart}</span>
                ${period ? `<span class="entry-date">${period}</span>` : ''}
              </div>
              ${
                bullets.length
                  ? `<ul class="bullet-list">${bullets
                      .map((b) => `<li>${escapeHtml(b)}</li>`)
                      .join('')}</ul>`
                  : ''
              }
            </div>`;
          })
          .join('')}
      </section>`;
    },

    education: () => {
      const valid = cv.education.filter((e) => e.degree?.trim() || e.institution?.trim());
      if (!valid.length) return '';
      return `
      <section class="cv-section">
        <h2>EDUCATION</h2>
        ${valid
          .map((item) => {
            const titleParts = [item.degree, item.institution]
              .filter((v) => typeof v === 'string' && v.trim())
              .map((v) => escapeHtml(v.trim()));
            const period = item.period ? escapeHtml(item.period.trim()) : '';
            const bullets = splitBullets(item.bullets);
            return `
            <div class="entry">
              <div class="entry-header">
                <span class="entry-title">${titleParts.join(' | ')}</span>
                ${period ? `<span class="entry-date">${period}</span>` : ''}
              </div>
              ${
                bullets.length
                  ? `<ul class="bullet-list">${bullets
                      .map((b) => `<li>${escapeHtml(b)}</li>`)
                      .join('')}</ul>`
                  : ''
              }
            </div>`;
          })
          .join('')}
      </section>`;
    },

    technicalSkills: () => {
      if (!cv.technicalSkills.length) return '';
      return `
      <section class="cv-section">
        <h2>TECHNICAL SKILLS</h2>
        <p class="body-text">${cv.technicalSkills.map((s) => escapeHtml(s.trim())).join(' • ')}</p>
      </section>`;
    },

    softSkills: () => {
      if (!cv.softSkills.length) return '';
      return `
      <section class="cv-section">
        <h2>SOFT SKILLS</h2>
        <p class="body-text">${cv.softSkills.map((s) => escapeHtml(s.trim())).join(' • ')}</p>
      </section>`;
    },

    projects: () => {
      const valid = cv.projects.filter((p) => p.name?.trim() || p.description?.trim());
      if (!valid.length) return '';
      return `
      <section class="cv-section">
        <h2>PROJECTS</h2>
        ${valid
          .map((p) => {
            const name = escapeHtml(p.name || 'Untitled Project');
            const techs = Array.isArray(p.techStack)
              ? p.techStack
                  .filter((t) => typeof t === 'string' && t.trim())
                  .map((t) => escapeHtml(t.trim()))
              : [];
            const repo = safeUrl(p.repoUrl || '');
            const live = safeUrl(p.liveUrl || '');
            const links = [
              repo ? `<a href="${escapeHtml(repo)}">GitHub</a>` : '',
              live ? `<a href="${escapeHtml(live)}">Live</a>` : '',
            ]
              .filter(Boolean)
              .join(' | ');
            const bullets = splitBullets(p.description || '');
            const heading = techs.length ? `${name} | ${techs.join(', ')}` : name;
            return `
            <div class="entry">
              <div class="entry-header">
                <span class="entry-title">${heading}</span>
                ${links ? `<span class="entry-date">${links}</span>` : ''}
              </div>
              ${
                bullets.length
                  ? `<ul class="bullet-list">${bullets
                      .map((b) => `<li>${escapeHtml(b)}</li>`)
                      .join('')}</ul>`
                  : ''
              }
            </div>`;
          })
          .join('')}
      </section>`;
    },

    certifications: () => {
      const valid = cv.certifications.filter((c) => c.name?.trim());
      if (!valid.length) return '';
      return `
      <section class="cv-section">
        <h2>CERTIFICATIONS</h2>
        <ul class="bullet-list">
          ${valid
            .map((c) => {
              const name = escapeHtml(c.name.trim());
              const issuer = c.issuer?.trim() ? ` — ${escapeHtml(c.issuer.trim())}` : '';
              const date = c.date?.trim() ? ` (${escapeHtml(c.date.trim())})` : '';
              return `<li><strong>${name}</strong>${issuer}${date}</li>`;
            })
            .join('')}
        </ul>
      </section>`;
    },

    courses: () => {
      const valid = cv.courses.filter((c) => c.name?.trim());
      if (!valid.length) return '';
      return `
      <section class="cv-section">
        <h2>COURSES AND TRAINING</h2>
        <ul class="bullet-list">
          ${valid
            .map((c) => {
              const name = escapeHtml(c.name.trim());
              const provider = c.provider?.trim() ? ` — ${escapeHtml(c.provider.trim())}` : '';
              const date = c.date?.trim() ? ` (${escapeHtml(c.date.trim())})` : '';
              return `<li><strong>${name}</strong>${provider}${date}</li>`;
            })
            .join('')}
        </ul>
      </section>`;
    },

    languages: () => {
      if (!cv.languages.length) return '';
      return `
      <section class="cv-section">
        <h2>LANGUAGES</h2>
        <p class="body-text">${cv.languages.map((l) => escapeHtml(l.trim())).join(' • ')}</p>
      </section>`;
    },
  };

  const sectionsHtml = cv.sectionOrder
    .filter((id) => !hidden.has(id) && sectionRenderers[id])
    .map((id) => sectionRenderers[id]())
    .filter(Boolean)
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${fullName} - Resume</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      background: #ffffff;
      color: #000000;
      font-family: ${fontObj.stack};
      font-size: 10.5pt;
      line-height: 1.45;
      padding: 28px 36px;
      max-width: 820px;
      margin: 0 auto;
    }

    a {
      color: #000000;
      text-decoration: none;
    }

    .cv-header {
      text-align: center;
      margin-bottom: 14px;
    }

    .cv-header h1 {
      font-size: 22pt;
      font-weight: 700;
      letter-spacing: 0.04em;
      color: ${headingColor};
      line-height: 1.15;
    }

    .cv-header .job-title {
      font-size: 11.5pt;
      font-weight: 600;
      letter-spacing: 0.03em;
      color: #000000;
      margin-top: 4px;
    }

    .contact-line {
      font-size: 9.5pt;
      color: #000000;
      margin-top: 5px;
    }

    .cv-section {
      margin-top: 13px;
    }

    .cv-section h2 {
      font-size: 12pt;
      font-weight: 700;
      letter-spacing: 0.04em;
      color: ${headingColor};
      border-bottom: 1px solid ${headingColor};
      padding-bottom: 3px;
      margin-bottom: 7px;
    }

    .body-text {
      font-size: 10.5pt;
      color: #000000;
    }

    .entry {
      margin-bottom: 10px;
    }

    .entry:last-child {
      margin-bottom: 0;
    }

    .entry-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 12px;
      margin-bottom: 3px;
    }

    .entry-title {
      font-weight: 700;
      font-size: 10.5pt;
      color: #000000;
    }

    .entry-date {
      font-weight: 600;
      font-size: 10pt;
      color: #000000;
      white-space: nowrap;
    }

    .bullet-list {
      list-style-type: disc;
      padding-left: 18px;
      font-size: 10.5pt;
      color: #000000;
    }

    .bullet-list li {
      margin-bottom: 2px;
    }

    @media print {
      body {
        padding: 0;
        max-width: none;
      }
      @page {
        margin: 14mm 16mm;
      }
    }
  </style>
</head>
<body>
  <header class="cv-header">
    <h1>${fullName}</h1>
    ${jobTitle ? `<p class="job-title">${jobTitle}</p>` : ''}
    ${contactItems.length ? `<p class="contact-line">${contactItems.join(' | ')}</p>` : ''}
  </header>

  ${sectionsHtml}
</body>
</html>`;
}
