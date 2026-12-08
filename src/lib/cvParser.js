const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_NAME = 80;
const MAX_BIO = 1000;
const MAX_EMAIL = 254;
const MAX_URL = 300;
const MAX_SKILLS = 30;
const MAX_SKILL_LENGTH = 40;
const MAX_PROJECTS = 20;
const MAX_PROJECT_DESC = 500;
const MAX_PROJECT_TECH = 12;

const SUPPORTED_EXTENSIONS = new Set(['pdf', 'docx', 'html', 'htm', 'txt', 'md']);

const SECTION_PATTERNS = [
  { key: 'summary', re: /^(?:professional\s+summary|career\s+summary|executive\s+summary|summary|about\s+me|about|profile|objective|career\s+objective)$/i },
  { key: 'experience', re: /^(?:work\s+experience|professional\s+experience|experience|employment(?:\s+history)?|career\s+history|internships?)$/i },
  { key: 'education', re: /^(?:education(?:\s+&\s+training)?|academic\s+background|qualifications)$/i },
  { key: 'technicalSkills', re: /^(?:technical\s+skills|skills|core\s+competencies|technologies|tech\s+stack|tools(?:\s+&\s+technologies)?|skills\s+&\s+tools|programming\s+languages)$/i },
  { key: 'softSkills', re: /^(?:soft\s+skills|interpersonal\s+skills|personal\s+skills)$/i },
  { key: 'projects', re: /^(?:projects|selected\s+projects|key\s+projects|personal\s+projects|academic\s+projects|notable\s+projects)$/i },
  { key: 'certifications', re: /^(?:certifications?|licenses?\s+&\s+certifications?|certificates?)$/i },
  { key: 'courses', re: /^(?:courses(?:\s+and\s+training)?|training|workshops)$/i },
  { key: 'languages', re: /^(?:languages?)$/i },
  { key: 'other', re: /^(?:awards?|honors?|publications?|references?|volunteering|volunteer\s+experience|interests|hobbies|links|contact(?:\s+info(?:rmation)?)?)$/i },
];

const KNOWN_TECH_KEYWORDS = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'C', 'Go', 'Rust', 'Ruby', 'PHP', 'Swift', 'Kotlin', 'Dart',
  'HTML', 'HTML5', 'CSS', 'CSS3', 'Sass', 'SCSS', 'Tailwind CSS', 'Bootstrap',
  'React', 'Next.js', 'Vue', 'Angular', 'Svelte', 'Redux', 'Vite',
  'Node.js', 'Express', 'NestJS', 'Django', 'Flask', 'FastAPI', 'Spring Boot', 'ASP.NET',
  'PostgreSQL', 'MySQL', 'SQLite', 'MongoDB', 'Redis', 'Supabase', 'Firebase', 'GraphQL', 'REST API',
  'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure', 'Linux', 'Git', 'GitHub', 'CI/CD', 'Figma', 'Flutter',
];

function getExtension(filename = '') {
  const parts = String(filename).toLowerCase().split('.');
  return parts.length > 1 ? parts.pop() : '';
}

/**
 * Extracts plain text and embedded hyperlinks from a PDF, DOCX, HTML, or TXT/MD file.
 * Runs completely client-side in the browser.
 */
export async function extractTextFromCvFile(file) {
  if (!file) {
    throw new Error('Please choose a CV file to upload.');
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('File is too large. Please upload a CV smaller than 10 MB.');
  }

  const ext = getExtension(file.name);
  if (!SUPPORTED_EXTENSIONS.has(ext)) {
    throw new Error('Unsupported file format. Upload a PDF, DOCX, HTML, TXT, or MD file.');
  }

  if (ext === 'pdf') {
    return extractFromPdf(file);
  }
  if (ext === 'docx') {
    return extractFromDocx(file);
  }
  if (ext === 'html' || ext === 'htm') {
    return extractFromHtml(await file.text());
  }
  return { text: await file.text(), links: [] };
}

async function extractFromPdf(file) {
  const [pdfjsLib, workerMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;

  const pageTexts = [];
  const links = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();
    const annotations = await page.getAnnotations().catch(() => []);

    for (const ann of annotations) {
      if (ann?.url && typeof ann.url === 'string') {
        links.push(ann.url);
      }
    }

    // Group items into visual lines by Y coordinate (PDF Y increases upward)
    const lines = [];
    for (const item of textContent.items) {
      if (!item || typeof item.str !== 'string') continue;
      const str = item.str;
      if (!str.trim()) continue;
      const x = item.transform?.[4] ?? 0;
      const y = item.transform?.[5] ?? 0;

      let line = lines.find((l) => Math.abs(l.y - y) <= 3.5);
      if (!line) {
        line = { y, items: [] };
        lines.push(line);
      }
      line.items.push({ x, str, width: item.width || 0 });
    }

    lines.sort((a, b) => b.y - a.y);
    const formattedLines = lines.map((line) => {
      line.items.sort((a, b) => a.x - b.x);
      let text = '';
      let prevEnd = null;
      for (const item of line.items) {
        if (prevEnd !== null && item.x - prevEnd > 6 && !text.endsWith(' ') && !item.str.startsWith(' ')) {
          text += ' ';
        }
        text += item.str;
        prevEnd = item.x + item.width;
      }
      return text.replace(/\s+/g, ' ').trim();
    });

    pageTexts.push(formattedLines.filter(Boolean).join('\n'));
  }

  const text = pageTexts.join('\n').trim();
  if (!text) {
    throw new Error(
      'Could not extract selectable text from this PDF (it may be an image scan). Try a text-based PDF, DOCX, or paste your CV text.'
    );
  }

  return { text, links };
}

async function extractFromDocx(file) {
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const docFile = zip.file('word/document.xml');
  if (!docFile) {
    throw new Error('Invalid DOCX file: missing document content.');
  }

  const xmlText = await docFile.async('string');
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');

  const links = [];
  const relsFile = zip.file('word/_rels/document.xml.rels');
  if (relsFile) {
    const relsXml = await relsFile.async('string');
    const relsDoc = parser.parseFromString(relsXml, 'application/xml');
    for (const rel of relsDoc.getElementsByTagName('Relationship')) {
      const target = rel.getAttribute('Target');
      const mode = rel.getAttribute('TargetMode');
      if (mode === 'External' && target) {
        links.push(target);
      }
    }
  }

  const paragraphs = [];
  const pNodes = doc.getElementsByTagNameNS('*', 'p');
  for (const p of pNodes) {
    const parts = [];
    const tNodes = p.getElementsByTagNameNS('*', 't');
    for (const t of tNodes) {
      if (t.textContent) parts.push(t.textContent);
    }
    const line = parts.join('').replace(/\s+/g, ' ').trim();
    if (line) paragraphs.push(line);
  }

  const text = paragraphs.join('\n').trim();
  if (!text) {
    throw new Error('Could not find readable text inside this DOCX file.');
  }
  return { text, links };
}

function extractFromHtml(htmlString) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlString, 'text/html');
  const links = [];
  for (const a of doc.querySelectorAll('a[href]')) {
    const href = a.getAttribute('href');
    if (href) links.push(href);
  }
  doc.querySelectorAll('script, style, noscript').forEach((el) => el.remove());

  const blockTags = new Set(['P', 'DIV', 'SECTION', 'HEADER', 'FOOTER', 'H1', 'H2', 'H3', 'H4', 'LI', 'TR', 'BR']);
  const chunks = [];
  function walk(node) {
    if (node.nodeType === 3) {
      const val = node.nodeValue;
      if (val && val.trim()) chunks.push(val.replace(/\s+/g, ' '));
      return;
    }
    if (node.nodeType !== 1) return;
    const isBlock = blockTags.has(node.tagName);
    if (isBlock) chunks.push('\n');
    for (const child of node.childNodes) {
      walk(child);
    }
    if (isBlock) chunks.push('\n');
  }
  if (doc.body) walk(doc.body);

  const text = chunks
    .join('')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n');

  if (!text) {
    throw new Error('Could not find readable text inside this HTML file.');
  }
  return { text, links };
}

function normalizeUrl(raw, allowedHosts = null) {
  if (!raw || typeof raw !== 'string') return '';
  let candidate = raw.trim().replace(/[),.;]+$/, '');
  if (!candidate) return '';
  if (/^mailto:/i.test(candidate)) return '';
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  if (/^http:\/\//i.test(candidate)) {
    candidate = candidate.replace(/^http:\/\//i, 'https://');
  }
  try {
    const u = new URL(candidate);
    if (u.protocol !== 'https:' || !u.hostname) return '';
    if (allowedHosts && !allowedHosts.some((h) => u.hostname.toLowerCase().includes(h))) {
      return '';
    }
    return u.href.slice(0, MAX_URL);
  } catch {
    return '';
  }
}

function normalizeHeadingCandidate(line) {
  return line
    .replace(/^#+\s*/, '')
    .replace(/[:\-–—_]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchSectionKey(line) {
  const cleaned = normalizeHeadingCandidate(line);
  if (!cleaned || cleaned.length > 48) return null;
  for (const { key, re } of SECTION_PATTERNS) {
    if (re.test(cleaned)) return key;
  }
  return null;
}

function toDisplayCaseIfAllCaps(text) {
  const trimmed = text.trim();
  if (!trimmed) return '';
  const letters = trimmed.replace(/[^a-zA-Z]/g, '');
  if (letters.length > 2 && trimmed === trimmed.toUpperCase()) {
    return trimmed
      .toLowerCase()
      .replace(/\b([a-z])/g, (_, ch) => ch.toUpperCase());
  }
  return trimmed;
}

function stripBullet(line) {
  return line.replace(/^[•●▪◦\-*–—]\s*/, '').trim();
}

function isContactOrUrlLine(line) {
  return (
    /@/.test(line) ||
    /https?:\/\//i.test(line) ||
    /github\.com|linkedin\.com/i.test(line) ||
    /(?:\+?\d[\d\s\-().]{7,}\d)/.test(line)
  );
}

function parseHeaderInfo(headerLines, allText, extractedLinks) {
  const joinedAll = `${allText}\n${extractedLinks.join('\n')}`;

  // Email
  let email = '';
  for (const link of extractedLinks) {
    if (typeof link === 'string' && link.toLowerCase().startsWith('mailto:')) {
      const m = link.slice(7).trim().match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
      if (m) {
        email = m[0].slice(0, MAX_EMAIL);
        break;
      }
    }
  }
  if (!email) {
    const emailMatch = allText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    if (emailMatch) email = emailMatch[0].slice(0, MAX_EMAIL);
  }

  // Phone
  const phoneMatch = headerLines.join(' | ').match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)\d{3,4}[\s.-]?\d{3,4}/);
  const phone = phoneMatch ? phoneMatch[0].trim().slice(0, 32) : '';

  // GitHub & LinkedIn
  const githubMatch = joinedAll.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9_.-]+(?:\/)?/i);
  const github = githubMatch ? normalizeUrl(githubMatch[0], ['github.com']) : '';

  const linkedinMatch = joinedAll.match(/(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[A-Za-z0-9_.%-]+(?:\/)?/i);
  const linkedin = linkedinMatch ? normalizeUrl(linkedinMatch[0], ['linkedin.com']) : '';

  // Full name & Job title from top lines before first section
  let fullName = '';
  let jobTitle = '';
  let location = '';

  const candidateLines = headerLines
    .map((l) => l.trim())
    .filter((l) => l && !matchSectionKey(l));

  for (const line of candidateLines) {
    const labeledName = line.match(/^(?:name|full\s+name)\s*:\s*(.+)$/i);
    if (labeledName && !fullName) {
      fullName = toDisplayCaseIfAllCaps(labeledName[1]).slice(0, MAX_NAME);
      continue;
    }
    const labeledTitle = line.match(/^(?:title|role|job\s+title|position)\s*:\s*(.+)$/i);
    if (labeledTitle && !jobTitle) {
      jobTitle = toDisplayCaseIfAllCaps(labeledTitle[1]).slice(0, MAX_NAME);
      continue;
    }
    const labeledLocation = line.match(/^(?:location|address|city)\s*:\s*(.+)$/i);
    if (labeledLocation && !location) {
      location = labeledLocation[1].trim().slice(0, 80);
      continue;
    }

    if (isContactOrUrlLine(line)) {
      // Check if contact line starts with a location segment before email/phone
      const segments = line.split(/\s*[|•]\s*/).map((s) => s.trim()).filter(Boolean);
      for (const seg of segments) {
        if (!location && !isContactOrUrlLine(seg) && seg.length >= 3 && seg.length <= 45 && /,/.test(seg)) {
          location = seg;
        }
      }
      continue;
    }

    if (!fullName && line.length <= 60 && line.split(/\s+/).length <= 6) {
      fullName = toDisplayCaseIfAllCaps(line).slice(0, MAX_NAME);
      continue;
    }

    if (fullName && !jobTitle && line.length <= 75 && line.split(/\s+/).length <= 10) {
      jobTitle = toDisplayCaseIfAllCaps(line).slice(0, MAX_NAME);
      continue;
    }
  }

  return { fullName, jobTitle, email, phone, location, github, linkedin };
}

function parseSkillsList(lines, limit = MAX_SKILLS) {
  const skills = [];
  const seen = new Set();

  const pushSkill = (raw) => {
    const cleaned = stripBullet(raw)
      .replace(/\s+/g, ' ')
      .replace(/^[^:]{2,28}:\s+/, '')
      .trim();
    if (!cleaned || cleaned.length < 1 || cleaned.length > MAX_SKILL_LENGTH) return;
    if (/^https?:\/\//i.test(cleaned)) return;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    skills.push(cleaned);
  };

  for (const line of lines) {
    // Strip leading category label e.g. "Languages: Python, C++"
    const withoutCategory = line.replace(/^[A-Za-z &/]{2,32}:\s+/, '');
    const tokens = withoutCategory.split(/\s*(?:,|•|●|\||;|\/(?=\s)|(?<=\s)\/)\s*/);
    for (const token of tokens) {
      if (skills.length >= limit) break;
      pushSkill(token);
    }
  }

  return skills;
}

function parseProjectsSection(lines) {
  if (!lines.length) return [];

  const projects = [];
  let current = null;

  const flush = () => {
    if (!current) return;
    const name = current.name.trim().slice(0, MAX_NAME);
    const description = current.descLines.join('\n').trim().slice(0, MAX_PROJECT_DESC);
    if (name || description) {
      projects.push({
        name: name || 'Untitled Project',
        description,
        techStack: current.techStack.slice(0, MAX_PROJECT_TECH),
        repoUrl: current.repoUrl,
        liveUrl: current.liveUrl,
      });
    }
    current = null;
  };

  const isBullet = (line) => /^[•●▪◦\-*–—]\s+/.test(line);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Extract URLs from this line
    const urls = line.match(/https?:\/\/[^\s)>]+/gi) || [];
    const strippedLine = stripBullet(line);

    // Check if this line is a metadata line for the current project (Tech stack / Links)
    const techPrefixMatch = strippedLine.match(/^(?:tech(?:\s*stack)?|technologies|tools|stack|built\s+with)\s*:\s*(.+)$/i);
    if (current && techPrefixMatch) {
      const techs = parseSkillsList([techPrefixMatch[1]], MAX_PROJECT_TECH);
      for (const t of techs) {
        if (!current.techStack.some((x) => x.toLowerCase() === t.toLowerCase())) {
          current.techStack.push(t);
        }
      }
      continue;
    }

    const linkOnlyLine = urls.length > 0 && strippedLine.replace(/https?:\/\/[^\s)>]+/gi, '').replace(/^(?:github|repo|source|live|demo|url|links?)\s*[:|]?\s*/gi, '').replace(/[|/\-:,()]/g, '').trim().length === 0;
    if (current && linkOnlyLine) {
      for (const u of urls) {
        const clean = normalizeUrl(u);
        if (!clean) continue;
        if (clean.includes('github.com/') && !current.repoUrl) current.repoUrl = clean;
        else if (!current.liveUrl) current.liveUrl = clean;
      }
      continue;
    }

    // Header heuristic: non-bullet line with pipe (`Name | Tech`), or short title line when no current project or after bullets
    const pipeParts = !isBullet(line) ? line.split(/\s*\|\s*/).map((s) => s.trim()).filter(Boolean) : [];
    const looksLikeProjectHeader =
      !isBullet(line) &&
      (pipeParts.length >= 2 ||
        !current ||
        (current.descLines.length > 0 && line.length <= 85 && !/[.!?]$/.test(line)));

    if (looksLikeProjectHeader) {
      flush();
      if (projects.length >= MAX_PROJECTS) break;

      let titlePart = pipeParts.length >= 2 ? pipeParts[0] : strippedLine;
      const techStack = [];
      let repoUrl = '';
      let liveUrl = '';

      for (const u of urls) {
        const clean = normalizeUrl(u);
        if (!clean) continue;
        if (clean.includes('github.com/') && !repoUrl) repoUrl = clean;
        else if (!liveUrl) liveUrl = clean;
        titlePart = titlePart.replace(u, '').trim();
      }

      // Check parenthesized tech stack at end: "My Project (React, Vite)"
      const parenMatch = titlePart.match(/^(.+?)\s*\(([^()]{2,60})\)\s*$/);
      if (parenMatch) {
        titlePart = parenMatch[1].trim();
        techStack.push(...parseSkillsList([parenMatch[2]], MAX_PROJECT_TECH));
      }

      if (pipeParts.length >= 2) {
        for (const extra of pipeParts.slice(1)) {
          if (/https?:\/\//i.test(extra) || /^(?:github|live)\b/i.test(extra)) {
            const extraUrls = extra.match(/https?:\/\/[^\s)>]+/gi) || [];
            for (const u of extraUrls) {
              const clean = normalizeUrl(u);
              if (!clean) continue;
              if (clean.includes('github.com/') && !repoUrl) repoUrl = clean;
              else if (!liveUrl) liveUrl = clean;
            }
          } else {
            techStack.push(...parseSkillsList([extra], MAX_PROJECT_TECH));
          }
        }
      }

      titlePart = titlePart.replace(/[|\-–—:,]+$/, '').trim();
      current = {
        name: titlePart || 'Untitled Project',
        descLines: [],
        techStack,
        repoUrl,
        liveUrl,
      };
      continue;
    }

    if (current) {
      let cleanDesc = strippedLine;
      for (const u of urls) {
        const clean = normalizeUrl(u);
        if (clean) {
          if (clean.includes('github.com/') && !current.repoUrl) current.repoUrl = clean;
          else if (!current.liveUrl) current.liveUrl = clean;
        }
      }
      if (cleanDesc) {
        current.descLines.push(cleanDesc);
      }
    }
  }

  flush();
  return projects.slice(0, MAX_PROJECTS);
}

function parseEntriesSection(lines, kind) {
  if (!lines.length) return [];
  const entries = [];
  let current = null;

  const isBullet = (line) => /^[•●▪◦\-*–—]\s+/.test(line);
  const periodRegex = /(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}|\b(?:19|20)\d{2}\b)\s*(?:[-–—to]+\s*(?:present|current|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}|\b(?:19|20)\d{2}\b))?/i;

  const flush = () => {
    if (!current) return;
    entries.push({
      ...current,
      bullets: current.bullets.join('\n'),
    });
    current = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (isBullet(line) && current) {
      current.bullets.push(stripBullet(line));
      continue;
    }

    const periodMatch = line.match(periodRegex);
    const hasPipeOrDash = /\s+\|\s+|\s+[—–]\s+/.test(line);
    const startsNew = !current || hasPipeOrDash || Boolean(periodMatch && line.length <= 110);

    if (startsNew) {
      flush();
      let clean = line;
      let period = '';
      if (periodMatch) {
        period = periodMatch[0].trim();
        clean = clean.replace(periodMatch[0], '').replace(/[|\-–—,\s]+$/, '').trim();
      }
      const parts = clean.split(/\s*(?:\||—|–|\bat\b)\s*/i).map((s) => s.trim()).filter(Boolean);
      if (kind === 'experience') {
        current = {
          role: parts[0] || clean || 'Role',
          company: parts[1] || '',
          location: parts[2] || '',
          period,
          bullets: [],
        };
      } else {
        current = {
          degree: parts[0] || clean || 'Degree',
          institution: parts[1] || '',
          period,
          bullets: [],
        };
      }
    } else if (current) {
      current.bullets.push(line);
    }
  }

  flush();
  return entries;
}

function parseSimpleCredentials(lines, secondField) {
  return lines
    .map(stripBullet)
    .filter(Boolean)
    .map((line) => {
      const dateMatch = line.match(/\(([^()]{3,30})\)\s*$/);
      const date = dateMatch ? dateMatch[1].trim() : '';
      const withoutDate = dateMatch ? line.slice(0, dateMatch.index).trim() : line;
      const parts = withoutDate.split(/\s*(?:—|–|\|)\s*/).map((s) => s.trim()).filter(Boolean);
      return {
        name: parts[0] || withoutDate,
        [secondField]: parts[1] || '',
        date,
      };
    });
}

/**
 * Parses raw CV text + optional hyperlinks into structured portfolio & CV Maker data.
 */
export function parseCvText(rawText = '', extractedLinks = []) {
  const text = String(rawText || '').replace(/\r\n?/g, '\n');
  const allLines = text.split('\n').map((l) => l.trim()).filter(Boolean);

  const headerLines = [];
  const sections = {
    summary: [],
    experience: [],
    education: [],
    technicalSkills: [],
    softSkills: [],
    projects: [],
    certifications: [],
    courses: [],
    languages: [],
    other: [],
  };

  let activeSection = null;
  for (const line of allLines) {
    const matched = matchSectionKey(line);
    if (matched) {
      activeSection = matched;
      continue;
    }
    if (!activeSection) {
      headerLines.push(line);
    } else {
      sections[activeSection].push(line);
    }
  }

  const header = parseHeaderInfo(headerLines, text, extractedLinks);
  const bio = sections.summary.map(stripBullet).join(' ').replace(/\s+/g, ' ').trim().slice(0, MAX_BIO);

  let skills = parseSkillsList(sections.technicalSkills, MAX_SKILLS);
  if (skills.length === 0) {
    // Fallback: scan full CV text for well-known technical keywords
    const lowerText = text.toLowerCase();
    for (const kw of KNOWN_TECH_KEYWORDS) {
      if (skills.length >= MAX_SKILLS) break;
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const boundaryRe = /^[a-z0-9]+$/i.test(kw)
        ? new RegExp(`\\b${escaped}\\b`, 'i')
        : new RegExp(`(?:^|[\\s,•|/()])${escaped}(?:$|[\\s,•|/().])`, 'i');
      if (boundaryRe.test(lowerText) && !skills.some((s) => s.toLowerCase() === kw.toLowerCase())) {
        skills.push(kw);
      }
    }
  }

  const softSkills = parseSkillsList(sections.softSkills, MAX_SKILLS);
  const projects = parseProjectsSection(sections.projects);
  const experience = parseEntriesSection(sections.experience, 'experience');
  const education = parseEntriesSection(sections.education, 'education');
  const certifications = parseSimpleCredentials(sections.certifications, 'issuer');
  const courses = parseSimpleCredentials(sections.courses, 'provider');
  const languages = parseSkillsList(sections.languages, 15);

  return {
    profile: {
      fullName: header.fullName,
      jobTitle: header.jobTitle,
      bio,
      email: header.email,
      phone: header.phone,
      location: header.location,
      github: header.github,
      linkedin: header.linkedin,
    },
    skills,
    softSkills,
    projects,
    experience,
    education,
    certifications,
    courses,
    languages,
  };
}
