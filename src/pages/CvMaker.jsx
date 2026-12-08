import { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { ArrowDown, ArrowUp, Download, Eye, EyeOff, FileText, FileUp, FolderOpen, Plus, Printer, Sparkles, Trash2, WandSparkles } from 'lucide-react';
import Navbar from '../components/Navbar';
import Button from '../components/Button';
import Input from '../components/Input';
import Textarea from '../components/Textarea';
import Label from '../components/Label';
import { CV_FONTS, CV_TEMPLATES, DEFAULT_SECTION_ORDER, SECTION_META, generateCV, normalizeCvData } from '../lib/cv';
import { extractTextFromCvFile, parseCvText } from '../lib/cvParser';
import { emptyPortfolio, getPortfolio, listPortfolios } from '../lib/portfolios';

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const verbs = ['Built', 'Delivered', 'Improved', 'Led', 'Optimized', 'Reduced', 'Streamlined'];
const empty = () => normalizeCvData({ ...emptyPortfolio(), profile: { ...emptyPortfolio().profile, location: '', phone: '' } });
const sample = normalizeCvData({ profile: { fullName: 'Emma Thompson', jobTitle: 'Frontend Software Engineer', location: 'Cairo, Egypt', phone: '+20 100 000 0000', email: 'emma.thompson@example.com', linkedin: 'https://linkedin.com/in/emmathompson', bio: 'Results-focused software engineer experienced in building accessible, responsive applications and delivering maintainable products in agile teams.' }, technicalSkills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Git'], softSkills: ['Communication', 'Collaboration', 'Problem solving'], experience: [{ id: 'e1', role: 'Frontend Developer Intern', company: 'Bright Futures Tech', period: 'Jun 2025 – Present', bullets: 'Built reusable React components, reducing delivery time by 25%\nImproved accessibility audit scores from 78 to 98' }], education: [{ id: 'ed1', degree: 'B.Sc. Computer Science', institution: 'Helwan University', period: '2021 – 2025', bullets: 'Relevant coursework: Algorithms, Web Engineering' }], projects: [{ id: 'p1', name: 'PortfolioGenie', techStack: ['React', 'Vite'], description: 'Built an ATS-friendly portfolio and resume builder with live previews.' }], certifications: [], courses: [], languages: ['Arabic (Native)', 'English (Fluent)'] });
const Field = ({ label, children, hint }) => <div><Label>{label}</Label>{children}{hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}</div>;

function Section({ id, title, isOpen, onToggle, children }) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <button type="button" onClick={() => onToggle(id)} className="flex w-full items-center justify-between px-5 py-4 text-left font-semibold">
        <span>{title}</span>
        <span className="text-slate-400">{isOpen ? '−' : '+'}</span>
      </button>
      {isOpen && <div className="space-y-4 border-t border-slate-100 p-5">{children}</div>}
    </section>
  );
}

function Tags({ id, label, values, draftValue, onDraftChange, onAddTag, onRemoveTag }) {
  return (
    <Field label={label}>
      <div className="flex gap-2">
        <Input
          value={draftValue}
          onChange={(e) => onDraftChange(id, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onAddTag(id);
            }
          }}
          placeholder={`Add ${label.toLowerCase()}`}
        />
        <Button variant="secondary" onClick={() => onAddTag(id)} className="rounded-lg px-3">
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {values.map((x) => (
          <span key={x} className="rounded-full bg-slate-100 px-3 py-1 text-xs">
            {x}{' '}
            <button type="button" className="ml-1 text-slate-400 hover:text-red-600" onClick={() => onRemoveTag(id, x)}>
              ×
            </button>
          </span>
        ))}
      </div>
    </Field>
  );
}

function List({ id, name, items, create, emptyText, onAdd, onRemove, children }) {
  return (
    <>
      {items.map((v, i) => (
        <div key={v.id || i} className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="flex justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
            <span>{name} {i + 1}</span>
            <button type="button" onClick={() => onRemove(id, i)} className="text-slate-400 hover:text-red-600">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
          {children(v, i)}
        </div>
      ))}
      {!items.length && <p className="text-sm text-slate-500">{emptyText}</p>}
      <Button variant="secondary" onClick={() => onAdd(id, create)} className="rounded-lg text-xs">
        <Plus className="h-4 w-4" /> Add {name}
      </Button>
    </>
  );
}
function download(blob, name) { const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = name; link.click(); URL.revokeObjectURL(url); }
function docxXml(cv) { const esc = (x) => String(x || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); const p = (x, bold = false) => `<w:p><w:r>${bold ? '<w:rPr><w:b/></w:rPr>' : ''}<w:t xml:space="preserve">${esc(x)}</w:t></w:r></w:p>`; const list = [p(cv.profile.fullName.toUpperCase(), true), p([cv.profile.jobTitle, cv.profile.location, cv.profile.phone, cv.profile.email].filter(Boolean).join(' | '))]; const section = (name, values) => { if (values.filter(Boolean).length) list.push(p(name, true), ...values.filter(Boolean).map((value) => p(value))); }; section('PROFESSIONAL SUMMARY', [cv.profile.bio]); section('WORK EXPERIENCE', cv.experience.flatMap((x) => [`${x.role || ''}${x.company ? ` | ${x.company}` : ''}${x.period ? ` — ${x.period}` : ''}`, ...(x.bullets || '').split('\n').filter(Boolean).map((b) => `• ${b}`)])); section('EDUCATION', cv.education.flatMap((x) => [`${x.degree || ''}${x.institution ? ` | ${x.institution}` : ''}${x.period ? ` — ${x.period}` : ''}`, ...(x.bullets || '').split('\n').filter(Boolean).map((b) => `• ${b}`)])); [['TECHNICAL SKILLS', cv.technicalSkills], ['SOFT SKILLS', cv.softSkills], ['PROJECTS', cv.projects.map((x) => `${x.name} | ${(x.techStack || []).join(', ')}${x.description ? ` — ${x.description}` : ''}`)], ['CERTIFICATIONS', cv.certifications.map((x) => [x.name, x.issuer, x.date].filter(Boolean).join(' — '))], ['COURSES AND TRAINING', cv.courses.map((x) => [x.name, x.provider, x.date].filter(Boolean).join(' — '))], ['LANGUAGES', cv.languages]].forEach(([n, v]) => section(n, [v.join(' • ')])); return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${list.join('')}<w:sectPr/></w:body></w:document>`; }
function analysis(data, jd) { const cv = normalizeCvData(data); const text = [cv.profile.bio, ...cv.technicalSkills, ...cv.experience.flatMap((x) => [x.role, x.company, x.bullets]), ...cv.projects.flatMap((x) => [x.name, x.description, ...(x.techStack || [])])].join(' ').toLowerCase(); const words = [...new Set((jd.toLowerCase().match(/[a-z][a-z+#.-]{2,}/g) || []).filter((x) => !['with','that','this','have','will','from','your','their','and','the','for','are','you','our','role','work','years','experience'].includes(x)))].slice(0, 30); const matched = words.filter((x) => text.includes(x)); const missing = [['Professional Summary', cv.profile.bio], ['Work Experience', cv.experience.length], ['Education', cv.education.length], ['Technical Skills', cv.technicalSkills.length]].filter((x) => !x[1]).map((x) => x[0]); const numbers = (text.match(/\b\d+(%|\+|x| users| clients| projects)?\b/g) || []).length; const score = Math.min(100, 35 + (cv.profile.fullName && cv.profile.email ? 10 : 0) + (cv.profile.bio ? 8 : 0) + (cv.experience.length ? 12 : 0) + (cv.education.length ? 8 : 0) + (cv.technicalSkills.length >= 4 ? 10 : 0) + Math.min(10, numbers * 2) + (words.length ? Math.round(matched.length / words.length * 12) : 0)); return { score, words, matched, tips: [...missing.map((x) => `Add ${x} so ATS software can identify it.`), ...(jd && matched.length < 4 ? ['Use more keywords from the job description in your skills and achievements.'] : []), ...(numbers < 2 ? ['Add measurable outcomes: percentages, costs, time, users, or project scale.'] : [])] }; }

export default function CvMaker() {
  const [cv, setCv] = useState(empty); const [saved, setSaved] = useState([]); const [selected, setSelected] = useState(''); const [open, setOpen] = useState('personal'); const [draft, setDraft] = useState({ technicalSkills: '', softSkills: '', languages: '' }); const [jd, setJd] = useState(''); const [cvUploadState, setCvUploadState] = useState({ loading: false, message: '', error: '' }); const frame = useRef(null); const lastEditor = useRef(null); const cvFileInputRef = useRef(null);
  useEffect(() => { listPortfolios().then(setSaved).catch(() => {}); }, []);
  const html = useMemo(() => generateCV(cv), [cv]); const report = useMemo(() => analysis(cv, jd), [cv, jd]); const completion = Math.round([cv.profile.fullName, cv.profile.email, cv.profile.bio, cv.experience.length, cv.education.length, cv.technicalSkills.length].filter(Boolean).length / 6 * 100);
  const change = (fn) => setCv((old) => normalizeCvData(fn(old))); const profile = (key, value) => change((x) => ({ ...x, profile: { ...x.profile, [key]: value } })); const item = (key, i, field, value) => change((x) => ({ ...x, [key]: x[key].map((v, index) => index === i ? { ...v, [field]: value } : v) })); const add = (key, value) => change((x) => ({ ...x, [key]: [...x[key], { id: uid(), ...value }] })); const remove = (key, i) => change((x) => ({ ...x, [key]: x[key].filter((_, index) => index !== i) }));
  const addTag = (key) => { const value = draft[key].trim(); if (!value || cv[key].includes(value)) return; change((x) => ({ ...x, [key]: [...x[key], value] })); setDraft((x) => ({ ...x, [key]: '' })); };
  const handleDraftChange = (key, value) => setDraft((x) => ({ ...x, [key]: value }));
  const removeTag = (key, value) => change((v) => ({ ...v, [key]: v[key].filter((z) => z !== value) }));
  const toggleSection = (id) => setOpen((cur) => (cur === id ? '' : id));
  const exportDocx = async () => { const zip = new JSZip(); zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'); zip.folder('_rels').file('.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'); zip.folder('word').file('document.xml', docxXml(cv)); download(await zip.generateAsync({ type: 'blob' }), `${(cv.profile.fullName || 'ATS_Resume').replace(/\s+/g, '_')}_Resume.docx`); };
  const move = (id, delta) => change((x) => { const i = x.sectionOrder.indexOf(id), to = i + delta; if (to < 0 || to >= x.sectionOrder.length) return x; const order = [...x.sectionOrder]; [order[i], order[to]] = [order[to], order[i]]; return { ...x, sectionOrder: order }; });
  const handleCvFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCvUploadState({ loading: true, message: '', error: '' });
    try {
      const { text, links } = await extractTextFromCvFile(file);
      const parsed = parseCvText(text, links);
      setCv((old) =>
        normalizeCvData({
          ...old,
          profile: {
            ...old.profile,
            ...(parsed.profile.fullName ? { fullName: parsed.profile.fullName } : {}),
            ...(parsed.profile.jobTitle ? { jobTitle: parsed.profile.jobTitle } : {}),
            ...(parsed.profile.email ? { email: parsed.profile.email } : {}),
            ...(parsed.profile.phone ? { phone: parsed.profile.phone } : {}),
            ...(parsed.profile.location ? { location: parsed.profile.location } : {}),
            ...(parsed.profile.linkedin ? { linkedin: parsed.profile.linkedin } : {}),
            ...(parsed.profile.github ? { github: parsed.profile.github } : {}),
            ...(parsed.profile.bio ? { bio: parsed.profile.bio } : {}),
          },
          technicalSkills: parsed.skills.length ? parsed.skills : old.technicalSkills,
          softSkills: parsed.softSkills.length ? parsed.softSkills : old.softSkills,
          experience: parsed.experience.length ? parsed.experience.map((x) => ({ id: uid(), ...x })) : old.experience,
          education: parsed.education.length ? parsed.education.map((x) => ({ id: uid(), ...x })) : old.education,
          projects: parsed.projects.length ? parsed.projects.map((x) => ({ id: uid(), ...x })) : old.projects,
          certifications: parsed.certifications.length ? parsed.certifications.map((x) => ({ id: uid(), ...x })) : old.certifications,
          courses: parsed.courses.length ? parsed.courses.map((x) => ({ id: uid(), ...x })) : old.courses,
          languages: parsed.languages.length ? parsed.languages : old.languages,
        })
      );
      setCvUploadState({ loading: false, message: `Extracted data from ${file.name}`, error: '' });
    } catch (err) {
      setCvUploadState({ loading: false, message: '', error: err?.message || 'Could not extract data from CV.' });
    } finally {
      if (cvFileInputRef.current) cvFileInputRef.current.value = '';
    }
  };
  const restoreEditorFocus = () => {
    const editor = lastEditor.current;
    if (editor && (document.activeElement === document.body || document.activeElement === frame.current)) editor.focus({ preventScroll: true });
  };
  return <div className="min-h-screen bg-slate-50 text-slate-900"><Navbar /><main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8"><header className="mb-6 rounded-2xl bg-[#0f2747] px-6 py-6 text-white"><div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between"><div><div className="mb-2 flex gap-2 text-xs font-semibold uppercase tracking-[.16em] text-blue-200"><FileText className="h-4 w-4" /> ATS Resume Builder</div><h1 className="text-2xl font-bold sm:text-3xl">Create a resume employers can read</h1><p className="mt-1 text-sm text-blue-100">Single-column, selectable-text exports with live ATS guidance.</p></div><div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={() => cvFileInputRef.current?.click()} disabled={cvUploadState.loading} className="rounded-lg !border-white/35 !text-white hover:!bg-white/15"><FileUp className="h-4 w-4" /> {cvUploadState.loading ? 'Extracting…' : 'Upload CV'}</Button><Button variant="secondary" onClick={() => setCv(sample)} className="rounded-lg border-white/30 text-white hover:bg-white/10"><Sparkles className="h-4 w-4" /> Sample</Button><Button variant="secondary" onClick={() => frame.current?.contentWindow?.print()} className="rounded-lg border-white/30 text-white hover:bg-white/10"><Printer className="h-4 w-4" /> PDF</Button><Button variant="secondary" onClick={exportDocx} className="rounded-lg !bg-paper !text-brand !border-paper hover:!bg-white"><Download className="h-4 w-4" /> DOCX</Button></div></div></header><div className="mb-5 rounded-xl border border-slate-200 bg-white p-4"><div className="flex justify-between text-sm font-semibold"><span>Resume completion</span><span className="text-[#163e6d]">{completion}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-[#163e6d]" style={{ width: `${completion}%` }} /></div></div><div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(480px,.9fr)]"><div className="space-y-4" onFocusCapture={(event) => { if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) lastEditor.current = event.target; }}><section className="rounded-xl border border-slate-200 bg-white p-4 space-y-2"><div className="flex flex-wrap items-center gap-3"><div className="flex flex-1 min-w-[200px] items-center gap-2"><FolderOpen className="h-4 w-4 text-slate-500 shrink-0" /><select value={selected} onChange={async (e) => { setSelected(e.target.value); if (e.target.value) { const row = await getPortfolio(e.target.value); setCv(normalizeCvData(row.data)); } }} className="w-full bg-transparent text-sm outline-none"><option value="">Import details from a saved portfolio…</option>{saved.map((x) => <option key={x.id} value={x.id}>{x.title || 'Untitled'}</option>)}</select></div><input ref={cvFileInputRef} type="file" accept=".pdf,.docx,.html,.htm,.txt,.md" onChange={handleCvFileUpload} className="sr-only" aria-label="Upload CV file" /><Button variant="secondary" onClick={() => cvFileInputRef.current?.click()} disabled={cvUploadState.loading} className="rounded-lg text-xs shrink-0"><FileUp className="h-3.5 w-3.5" /> {cvUploadState.loading ? 'Extracting…' : 'Upload CV'}</Button></div>{cvUploadState.message && <p className="text-xs text-emerald-700">{cvUploadState.message}</p>}{cvUploadState.error && <p className="text-xs text-red-600">{cvUploadState.error}</p>}</section>
  <Section id="personal" title="1. Personal information" isOpen={open === 'personal'} onToggle={toggleSection}><div className="grid gap-3 sm:grid-cols-2"><Field label="Full name"><Input required value={cv.profile.fullName} onChange={(e) => profile('fullName', e.target.value)} /></Field><Field label="Professional title"><Input value={cv.profile.jobTitle} onChange={(e) => profile('jobTitle', e.target.value)} /></Field><Field label="Email"><Input type="email" value={cv.profile.email} onChange={(e) => profile('email', e.target.value)} /></Field><Field label="Phone"><Input value={cv.profile.phone} onChange={(e) => profile('phone', e.target.value)} /></Field><Field label="Location"><Input value={cv.profile.location} onChange={(e) => profile('location', e.target.value)} /></Field><Field label="LinkedIn URL"><Input type="url" value={cv.profile.linkedin} onChange={(e) => profile('linkedin', e.target.value)} /></Field></div></Section>
  <Section id="summary" title="2. Professional Summary" isOpen={open === 'summary'} onToggle={toggleSection}><Textarea value={cv.profile.bio} onChange={(e) => profile('bio', e.target.value)} rows={5} placeholder="Write 2–4 focused sentences about your expertise, value, and achievements." /><Button variant="secondary" onClick={() => profile('bio', cv.profile.bio ? `${verbs[0]} user-focused solutions and ${cv.profile.bio}` : '')} className="rounded-lg text-xs"><WandSparkles className="h-4 w-4" /> Improve wording</Button></Section>
  <Section id="experience" title="3. Work Experience" isOpen={open === 'experience'} onToggle={toggleSection}><List id="experience" name="Role" items={cv.experience} onAdd={add} onRemove={remove} emptyText="Add internships, employment, or volunteer work." create={{ role: '', company: '', location: '', period: '', bullets: '' }}>{(x, i) => <><div className="grid gap-3 sm:grid-cols-2"><Field label="Job title"><Input value={x.role || ''} onChange={(e) => item('experience', i, 'role', e.target.value)} /></Field><Field label="Employer"><Input value={x.company || ''} onChange={(e) => item('experience', i, 'company', e.target.value)} /></Field><Field label="Location"><Input value={x.location || ''} onChange={(e) => item('experience', i, 'location', e.target.value)} /></Field><Field label="Dates"><Input value={x.period || ''} onChange={(e) => item('experience', i, 'period', e.target.value)} placeholder="Jan 2024 – Present" /></Field></div><Field label="Achievement bullets" hint="One per line. Start with an action verb and include measurable outcomes."><Textarea value={x.bullets || ''} onChange={(e) => item('experience', i, 'bullets', e.target.value)} rows={4} /></Field></>}</List></Section>
  <Section id="education" title="4. Education" isOpen={open === 'education'} onToggle={toggleSection}><List id="education" name="Education" items={cv.education} onAdd={add} onRemove={remove} emptyText="Add degrees, diplomas, or qualifications." create={{ degree: '', institution: '', period: '', bullets: '' }}>{(x, i) => <><div className="grid gap-3 sm:grid-cols-2"><Field label="Degree / program"><Input value={x.degree || ''} onChange={(e) => item('education', i, 'degree', e.target.value)} /></Field><Field label="Institution"><Input value={x.institution || ''} onChange={(e) => item('education', i, 'institution', e.target.value)} /></Field></div><Field label="Dates"><Input value={x.period || ''} onChange={(e) => item('education', i, 'period', e.target.value)} /></Field><Field label="Highlights"><Textarea value={x.bullets || ''} onChange={(e) => item('education', i, 'bullets', e.target.value)} rows={2} /></Field></>}</List></Section>
  <Section id="skills" title="5–6. Skills" isOpen={open === 'skills'} onToggle={toggleSection}><Tags id="technicalSkills" label="Technical skills" values={cv.technicalSkills} draftValue={draft.technicalSkills} onDraftChange={handleDraftChange} onAddTag={addTag} onRemoveTag={removeTag} /><Tags id="softSkills" label="Soft skills" values={cv.softSkills} draftValue={draft.softSkills} onDraftChange={handleDraftChange} onAddTag={addTag} onRemoveTag={removeTag} /></Section>
  <Section id="projects" title="7. Projects" isOpen={open === 'projects'} onToggle={toggleSection}><List id="projects" name="Project" items={cv.projects} onAdd={add} onRemove={remove} emptyText="Show relevant projects with technologies and outcomes." create={{ name: '', description: '', techStack: [] }}>{(x, i) => <><Field label="Project name"><Input value={x.name || ''} onChange={(e) => item('projects', i, 'name', e.target.value)} /></Field><Field label="Technologies (comma separated)"><Input value={(x.techStack || []).join(', ')} onChange={(e) => item('projects', i, 'techStack', e.target.value.split(',').map((a) => a.trim()).filter(Boolean))} /></Field><Field label="Impact / bullets"><Textarea value={x.description || ''} onChange={(e) => item('projects', i, 'description', e.target.value)} rows={3} /></Field></>}</List></Section>
  <Section id="credentials" title="8–10. Credentials" isOpen={open === 'credentials'} onToggle={toggleSection}><List id="certifications" name="Certification" items={cv.certifications} onAdd={add} onRemove={remove} emptyText="Optional: add certifications." create={{ name: '', issuer: '', date: '' }}>{(x, i) => <div className="grid gap-3 sm:grid-cols-3"><Field label="Name"><Input value={x.name || ''} onChange={(e) => item('certifications', i, 'name', e.target.value)} /></Field><Field label="Issuer"><Input value={x.issuer || ''} onChange={(e) => item('certifications', i, 'issuer', e.target.value)} /></Field><Field label="Date"><Input value={x.date || ''} onChange={(e) => item('certifications', i, 'date', e.target.value)} /></Field></div>}</List><List id="courses" name="Course" items={cv.courses} onAdd={add} onRemove={remove} emptyText="Optional: add courses or training." create={{ name: '', provider: '', date: '' }}>{(x, i) => <div className="grid gap-3 sm:grid-cols-3"><Field label="Name"><Input value={x.name || ''} onChange={(e) => item('courses', i, 'name', e.target.value)} /></Field><Field label="Provider"><Input value={x.provider || ''} onChange={(e) => item('courses', i, 'provider', e.target.value)} /></Field><Field label="Date"><Input value={x.date || ''} onChange={(e) => item('courses', i, 'date', e.target.value)} /></Field></div>}</List><Tags id="languages" label="Languages" values={cv.languages} draftValue={draft.languages} onDraftChange={handleDraftChange} onAddTag={addTag} onRemoveTag={removeTag} /></Section>
  <Section id="layout" title="Template, font & section order" isOpen={open === 'layout'} onToggle={toggleSection}><div className="grid gap-3 sm:grid-cols-2"><Field label="Template"><select value={cv.cvTemplate} onChange={(e) => change((x) => ({ ...x, cvTemplate: e.target.value }))} className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm">{CV_TEMPLATES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field><Field label="Font"><select value={cv.cvFont} onChange={(e) => change((x) => ({ ...x, cvFont: e.target.value }))} className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm">{CV_FONTS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></Field></div>{cv.sectionOrder.map((id, i) => <div key={id} className="mt-2 flex items-center justify-between rounded-lg border border-slate-200 p-2 text-sm"><span>{SECTION_META[id].label}</span><div className="flex gap-1"><button type="button" onClick={() => change((x) => ({ ...x, hiddenSections: x.hiddenSections.includes(id) ? x.hiddenSections.filter((z) => z !== id) : [...x.hiddenSections, id] }))} className="p-1">{cv.hiddenSections.includes(id) ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button><button type="button" disabled={!i} onClick={() => move(id, -1)} className="p-1 disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button><button type="button" disabled={i === DEFAULT_SECTION_ORDER.length - 1} onClick={() => move(id, 1)} className="p-1 disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button></div></div>)}</Section>
  <section className="rounded-xl border border-blue-100 bg-blue-50 p-5"><div className="text-sm font-bold text-[#163e6d]">ATS compatibility estimate: {report.score}/100</div><p className="mt-1 text-xs text-slate-600">An educational estimate, not a guarantee of results with a specific ATS.</p><Textarea value={jd} onChange={(e) => setJd(e.target.value)} rows={4} placeholder="Paste a job description to compare skills and keywords…" className="mt-4 bg-white" />{jd && <p className="mt-3 text-sm"><strong>Matched:</strong> {report.matched.slice(0, 10).join(', ') || 'None yet'}<br /><strong>Suggested:</strong> {report.words.filter((x) => !report.matched.includes(x)).slice(0, 10).join(', ') || 'Great coverage'}</p>}<ul className="mt-3 text-sm text-slate-700">{report.tips.slice(0, 4).map((x) => <li key={x}>• {x}</li>)}</ul></section></div><aside className="xl:sticky xl:top-5"><div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"><div className="flex justify-between border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600"><span>Live ATS preview</span><span>Centered name · single column</span></div><iframe ref={frame} title="Live ATS resume preview" srcDoc={html} onLoad={restoreEditorFocus} sandbox="allow-same-origin allow-modals" tabIndex={-1} className="h-[78vh] min-h-[650px] w-full border-0 bg-white" /></div></aside></div></main></div>;
}
