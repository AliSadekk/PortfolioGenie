import { useEffect, useId, useRef, useState } from 'react';
import Button from '../components/Button';
import Input from '../components/Input';
import Textarea from '../components/Textarea';
import Label from '../components/Label';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';
import { extractTextFromCvFile, parseCvText } from '../lib/cvParser';
import { Check, FileUp, Sparkles, Upload, X } from 'lucide-react';

/**
 * ImportCvDialog — Upload a CV (PDF, DOCX, HTML, TXT, MD) or paste CV text,
 * extract structured profile/contacts/skills/projects, review, and apply to the builder.
 */
export default function ImportCvDialog({ open, onClose, applyImportedCv }) {
  const dialogRef = useRef(null);
  const fileInputRef = useRef(null);
  const fileInputId = useId();
  const pasteTextareaId = useId();

  const [mode, setMode] = useState('file'); // 'file' | 'paste'
  const [pastedText, setPastedText] = useState('');
  const [fileName, setFileName] = useState('');
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState('');

  // Extracted editable state
  const [extracted, setExtracted] = useState(null);
  const [includeSections, setIncludeSections] = useState({
    profile: true,
    contacts: true,
    skills: true,
    projects: true,
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const resetToInput = () => {
    setExtracted(null);
    setError('');
    setFileName('');
  };

  const handleClose = () => {
    onClose?.();
  };

  const loadExtracted = (parsed) => {
    const hasAny =
      parsed.profile.fullName ||
      parsed.profile.jobTitle ||
      parsed.profile.bio ||
      parsed.profile.email ||
      parsed.profile.github ||
      parsed.profile.linkedin ||
      parsed.skills.length > 0 ||
      parsed.projects.length > 0;

    if (!hasAny) {
      setError('No recognizable profile, skills, or project details were found. Try another file or edit the text.');
      return;
    }

    setExtracted({
      profile: { ...parsed.profile },
      skills: [...parsed.skills],
      projects: parsed.projects.map((p) => ({ ...p, selected: true })),
    });
    setIncludeSections({
      profile: Boolean(parsed.profile.fullName || parsed.profile.jobTitle || parsed.profile.bio),
      contacts: Boolean(parsed.profile.email || parsed.profile.github || parsed.profile.linkedin),
      skills: parsed.skills.length > 0,
      projects: parsed.projects.length > 0,
    });
  };

  const processFile = async (file) => {
    if (!file) return;
    setError('');
    setFileName(file.name);
    setParsing(true);
    try {
      const { text, links } = await extractTextFromCvFile(file);
      const parsed = parseCvText(text, links);
      loadExtracted(parsed);
    } catch (err) {
      setError(err?.message || 'Failed to read CV file.');
    } finally {
      setParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) processFile(file);
  };

  const handleParseText = () => {
    setError('');
    if (!pastedText.trim()) {
      setError('Paste your CV text first.');
      return;
    }
    const parsed = parseCvText(pastedText, []);
    loadExtracted(parsed);
  };

  const updateExtractedProfile = (field, value) => {
    setExtracted((prev) =>
      prev ? { ...prev, profile: { ...prev.profile, [field]: value } } : prev
    );
  };

  const removeExtractedSkill = (index) => {
    setExtracted((prev) =>
      prev ? { ...prev, skills: prev.skills.filter((_, i) => i !== index) } : prev
    );
  };

  const toggleProject = (index) => {
    setExtracted((prev) =>
      prev
        ? {
            ...prev,
            projects: prev.projects.map((p, i) =>
              i === index ? { ...p, selected: !p.selected } : p
            ),
          }
        : prev
    );
  };

  const handleApply = () => {
    if (!extracted) return;

    const payload = {
      profile: {},
      skills: [],
      projects: [],
    };

    if (includeSections.profile) {
      payload.profile.fullName = extracted.profile.fullName;
      payload.profile.jobTitle = extracted.profile.jobTitle;
      payload.profile.bio = extracted.profile.bio;
    }
    if (includeSections.contacts) {
      payload.profile.email = extracted.profile.email;
      payload.profile.github = extracted.profile.github;
      payload.profile.linkedin = extracted.profile.linkedin;
    }
    if (includeSections.skills) {
      payload.skills = extracted.skills;
    }
    if (includeSections.projects) {
      payload.projects = extracted.projects.filter((p) => p.selected);
    }

    applyImportedCv?.(payload);
    resetToInput();
    handleClose();
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={handleClose}
      aria-labelledby="cv-import-title"
      className="w-[calc(100%-2rem)] max-w-[740px] max-h-[calc(100vh-2rem)] p-0 bg-paper text-ink border border-line rounded-[2px] backdrop:bg-ink/40"
    >
      <div className="flex flex-col max-h-[calc(100vh-2rem)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 p-6 border-b border-line">
          <div>
            <h2 id="cv-import-title" className="text-xl font-serif font-semibold flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-brand" aria-hidden="true" />
              Upload CV &amp; Extract Data
            </h2>
            <p className="text-sm text-muted mt-1">
              Upload your CV (PDF, DOCX, HTML, TXT) to automatically extract your profile, contacts, skills, and projects.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1 text-muted hover:text-ink rounded-[2px]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {!extracted ? (
            <>
              <div className="inline-flex border border-line rounded-[2px] overflow-hidden">
                <button
                  type="button"
                  onClick={() => { setMode('file'); setError(''); }}
                  className={`px-3.5 py-1.5 text-xs font-mono ${
                    mode === 'file' ? 'bg-ink text-paper' : 'bg-paper text-muted hover:text-ink'
                  }`}
                >
                  Upload file
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('paste'); setError(''); }}
                  className={`px-3.5 py-1.5 text-xs font-mono ${
                    mode === 'paste' ? 'bg-ink text-paper' : 'bg-paper text-muted hover:text-ink'
                  }`}
                >
                  Paste CV text
                </button>
              </div>

              {mode === 'file' ? (
                <div>
                  <input
                    ref={fileInputRef}
                    id={fileInputId}
                    type="file"
                    accept=".pdf,.docx,.html,.htm,.txt,.md"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                  <label
                    htmlFor={fileInputId}
                    onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={handleDrop}
                    className={`flex flex-col items-center justify-center gap-3 border-2 border-dashed rounded-[4px] p-10 text-center cursor-pointer transition-colors ${
                      dragging
                        ? 'border-brand bg-brand/5'
                        : 'border-line bg-white/40 hover:border-brand/50 hover:bg-white/70'
                    }`}
                  >
                    {parsing ? (
                      <>
                        <Spinner size={28} />
                        <p className="text-sm font-mono text-muted">
                          Reading &amp; extracting data from {fileName}…
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="h-11 w-11 rounded-full bg-brand/10 text-brand flex items-center justify-center">
                          <FileUp className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-ink">
                            Click to choose a CV file or drag &amp; drop it here
                          </p>
                          <p className="text-xs font-mono text-muted mt-1">
                            Supports PDF, DOCX, HTML, TXT, MD · Up to 10 MB · Processed locally in your browser
                          </p>
                        </div>
                      </>
                    )}
                  </label>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <Label htmlFor={pasteTextareaId}>Paste CV content</Label>
                    <Textarea
                      id={pasteTextareaId}
                      rows={9}
                      value={pastedText}
                      onChange={(e) => setPastedText(e.target.value)}
                      placeholder={'Ahmed Ashraf\nFrontend Developer\nahmed@example.com | https://github.com/ahmed\n\nSummary\n...\n\nSkills\nReact, TypeScript, Tailwind CSS\n\nProjects\nPortfolioGenie | React, Vite\n- Built a portfolio and CV builder...'}
                    />
                  </div>
                  <Button variant="primary" onClick={handleParseText}>
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    Extract Data
                  </Button>
                </div>
              )}

              {error && <ErrorMessage>{error}</ErrorMessage>}
            </>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
                <p className="text-sm text-brand font-medium flex items-center gap-1.5">
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Data extracted{fileName ? ` from ${fileName}` : ''}. Review and edit before applying.
                </p>
                <button
                  type="button"
                  onClick={resetToInput}
                  className="text-xs font-mono text-muted underline hover:text-ink"
                >
                  Upload another CV
                </button>
              </div>

              {/* Profile & Bio */}
              <div className="border border-line rounded-[2px] p-4 space-y-3">
                <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeSections.profile}
                    onChange={(e) =>
                      setIncludeSections((s) => ({ ...s, profile: e.target.checked }))
                    }
                    className="h-4 w-4 accent-brand"
                  />
                  Profile &amp; Summary
                </label>
                {includeSections.profile && (
                  <div className="grid gap-3 sm:grid-cols-2 pt-1">
                    <div>
                      <Label htmlFor="cv-ext-name">Full name</Label>
                      <Input
                        id="cv-ext-name"
                        value={extracted.profile.fullName}
                        onChange={(e) => updateExtractedProfile('fullName', e.target.value.slice(0, 80))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="cv-ext-title">Job title</Label>
                      <Input
                        id="cv-ext-title"
                        value={extracted.profile.jobTitle}
                        onChange={(e) => updateExtractedProfile('jobTitle', e.target.value.slice(0, 80))}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Label htmlFor="cv-ext-bio">About me</Label>
                      <Textarea
                        id="cv-ext-bio"
                        rows={3}
                        value={extracted.profile.bio}
                        onChange={(e) => updateExtractedProfile('bio', e.target.value.slice(0, 1000))}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Contacts */}
              <div className="border border-line rounded-[2px] p-4 space-y-3">
                <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeSections.contacts}
                    onChange={(e) =>
                      setIncludeSections((s) => ({ ...s, contacts: e.target.checked }))
                    }
                    className="h-4 w-4 accent-brand"
                  />
                  Contacts
                </label>
                {includeSections.contacts && (
                  <div className="grid gap-3 sm:grid-cols-3 pt-1">
                    <div>
                      <Label htmlFor="cv-ext-email">Email</Label>
                      <Input
                        id="cv-ext-email"
                        value={extracted.profile.email}
                        onChange={(e) => updateExtractedProfile('email', e.target.value.slice(0, 254))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="cv-ext-github">GitHub</Label>
                      <Input
                        id="cv-ext-github"
                        value={extracted.profile.github}
                        onChange={(e) => updateExtractedProfile('github', e.target.value.slice(0, 300))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="cv-ext-linkedin">LinkedIn</Label>
                      <Input
                        id="cv-ext-linkedin"
                        value={extracted.profile.linkedin}
                        onChange={(e) => updateExtractedProfile('linkedin', e.target.value.slice(0, 300))}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Skills */}
              <div className="border border-line rounded-[2px] p-4 space-y-3">
                <label className="flex items-center justify-between gap-2 text-sm font-semibold cursor-pointer">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={includeSections.skills}
                      onChange={(e) =>
                        setIncludeSections((s) => ({ ...s, skills: e.target.checked }))
                      }
                      className="h-4 w-4 accent-brand"
                    />
                    Skills
                  </span>
                  <span className="text-xs font-mono font-normal text-muted">
                    {extracted.skills.length} extracted
                  </span>
                </label>
                {includeSections.skills && (
                  extracted.skills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {extracted.skills.map((skill, idx) => (
                        <span
                          key={`${skill}-${idx}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono border border-line rounded-[2px] bg-white/70"
                        >
                          {skill}
                          <button
                            type="button"
                            onClick={() => removeExtractedSkill(idx)}
                            className="text-muted hover:text-danger"
                            aria-label={`Remove ${skill}`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted">No skills detected.</p>
                  )
                )}
              </div>

              {/* Projects */}
              <div className="border border-line rounded-[2px] p-4 space-y-3">
                <label className="flex items-center justify-between gap-2 text-sm font-semibold cursor-pointer">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={includeSections.projects}
                      onChange={(e) =>
                        setIncludeSections((s) => ({ ...s, projects: e.target.checked }))
                      }
                      className="h-4 w-4 accent-brand"
                    />
                    Projects
                  </span>
                  <span className="text-xs font-mono font-normal text-muted">
                    {extracted.projects.filter((p) => p.selected).length}/{extracted.projects.length} selected
                  </span>
                </label>
                {includeSections.projects && (
                  extracted.projects.length > 0 ? (
                    <ul className="space-y-2.5 pt-1">
                      {extracted.projects.map((proj, idx) => (
                        <li key={idx} className="border border-line rounded-[2px] p-3 bg-white/50">
                          <label className="flex items-start gap-2.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={proj.selected}
                              onChange={() => toggleProject(idx)}
                              className="h-4 w-4 mt-0.5 accent-brand shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-sm text-ink">{proj.name}</p>
                              {proj.description && (
                                <p className="text-xs text-muted mt-1 whitespace-pre-line line-clamp-3">
                                  {proj.description}
                                </p>
                              )}
                              {proj.techStack?.length > 0 && (
                                <p className="text-[11px] font-mono text-brand mt-1.5">
                                  {proj.techStack.join(' · ')}
                                </p>
                              )}
                            </div>
                          </label>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-muted">No projects detected.</p>
                  )
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 p-6 border-t border-line">
          <Button variant="secondary" onClick={handleClose}>
            Cancel
          </Button>
          {extracted && (
            <Button variant="primary" onClick={handleApply}>
              <Check className="h-4 w-4" aria-hidden="true" />
              Apply to Portfolio
            </Button>
          )}
        </div>
      </div>
    </dialog>
  );
}
