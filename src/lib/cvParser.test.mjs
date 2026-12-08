import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCvText } from './cvParser.js';

test('parses standard CV sections cleanly', () => {
  const sampleCv = `
    AHMED ASHRAF HUSSEIN
    Junior Full-Stack Developer
    Cairo, Egypt | +20 100 000 0000 | ahmed@example.com | github.com/ahmed-dev | linkedin.com/in/ahmed-ashraf

    PROFESSIONAL SUMMARY
    Computer Science graduate passionate about building accessible React applications and REST APIs.

    TECHNICAL SKILLS
    Languages: JavaScript, TypeScript, Python
    Frameworks: React, Node.js, Tailwind CSS

    PROJECTS
    PortfolioGenie | React, Vite, Supabase
    - Built a full-stack portfolio and ATS resume generator.
    - https://github.com/ahmed-dev/portfoliogenie
    - Live: https://portfoliogenie.example.com

    Library System (C++, File Handling)
    - Implemented book lending and search records.

    WORK EXPERIENCE
    Frontend Developer Intern | Bright Tech | Cairo, Egypt | Jun 2025 – Present
    - Built reusable UI components in React.

    EDUCATION
    B.Sc. Computer Science | Helwan University | 2021 – 2025
    - GPA: 3.7

    LANGUAGES
    Arabic (Native), English (Fluent)
  `;

  const parsed = parseCvText(sampleCv);

  assert.equal(parsed.profile.fullName, 'Ahmed Ashraf Hussein');
  assert.equal(parsed.profile.jobTitle, 'Junior Full-Stack Developer');
  assert.equal(parsed.profile.email, 'ahmed@example.com');
  assert.equal(parsed.profile.github, 'https://github.com/ahmed-dev');
  assert.equal(parsed.profile.linkedin, 'https://linkedin.com/in/ahmed-ashraf');
  assert.match(parsed.profile.bio, /accessible React applications/);

  assert.deepEqual(parsed.skills, [
    'JavaScript',
    'TypeScript',
    'Python',
    'React',
    'Node.js',
    'Tailwind CSS',
  ]);

  assert.equal(parsed.projects.length, 2);
  assert.equal(parsed.projects[0].name, 'PortfolioGenie');
  assert.deepEqual(parsed.projects[0].techStack, ['React', 'Vite', 'Supabase']);
  assert.equal(parsed.projects[0].repoUrl, 'https://github.com/ahmed-dev/portfoliogenie');
  assert.equal(parsed.projects[0].liveUrl, 'https://portfoliogenie.example.com/');

  assert.equal(parsed.projects[1].name, 'Library System');
  assert.deepEqual(parsed.projects[1].techStack, ['C++', 'File Handling']);

  assert.equal(parsed.experience.length, 1);
  assert.equal(parsed.experience[0].role, 'Frontend Developer Intern');
  assert.equal(parsed.experience[0].company, 'Bright Tech');
  assert.equal(parsed.education.length, 1);
  assert.equal(parsed.education[0].degree, 'B.Sc. Computer Science');
  assert.deepEqual(parsed.languages, ['Arabic (Native)', 'English (Fluent)']);
});

test('uses extracted PDF/DOCX hyperlinks and falls back to tech keyword detection', () => {
  const minimalCv = `
    Sara Ali
    Software Engineer
    Developed scalable backend services with PostgreSQL, Docker, and Node.js.
  `;

  const parsed = parseCvText(minimalCv, [
    'mailto:sara@example.com',
    'https://github.com/sara-ali',
    'https://www.linkedin.com/in/sara-ali/',
  ]);

  assert.equal(parsed.profile.fullName, 'Sara Ali');
  assert.equal(parsed.profile.jobTitle, 'Software Engineer');
  assert.equal(parsed.profile.email, 'sara@example.com');
  assert.equal(parsed.profile.github, 'https://github.com/sara-ali');
  assert.equal(parsed.profile.linkedin, 'https://www.linkedin.com/in/sara-ali/');
  assert.ok(parsed.skills.includes('Node.js'));
  assert.ok(parsed.skills.includes('PostgreSQL'));
  assert.ok(parsed.skills.includes('Docker'));
});
