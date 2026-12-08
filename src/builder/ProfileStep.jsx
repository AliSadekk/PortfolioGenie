import Input from '../components/Input';
import Textarea from '../components/Textarea';
import Label from '../components/Label';
import Button from '../components/Button';
import { FileUp, Sparkles } from 'lucide-react';

const MAX_NAME = 80;
const MAX_BIO = 1000;

export default function ProfileStep({ data, updateField, onOpenCvImport, onGenerateAbout }) {
  const profile = data?.profile || {};

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-serif font-semibold">Profile</h2>
        <p className="text-sm text-muted mt-1">Start with your basic professional introduction.</p>
      </div>

      {onOpenCvImport && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border border-brand/30 bg-brand/5 rounded-[4px]">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink">Have an existing CV?</p>
            <p className="text-xs text-muted mt-0.5">
              Upload your CV (PDF, DOCX, HTML, or TXT) to auto-fill your profile, contacts, skills, and projects.
            </p>
          </div>
          <Button variant="primary" onClick={onOpenCvImport} className="text-xs shrink-0">
            <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
            Upload CV
          </Button>
        </div>
      )}

      <div>
        <Label htmlFor="fullName">Full name</Label>
        <Input
          id="fullName"
          value={profile.fullName || ''}
          onChange={(e) => updateField('profile.fullName', e.target.value.slice(0, MAX_NAME))}
          placeholder="e.g. Jane Developer"
          maxLength={MAX_NAME}
        />
        <p className="text-xs text-muted mt-1 text-right font-mono">
          {(profile.fullName || '').length}/{MAX_NAME}
        </p>
      </div>

      <div>
        <Label htmlFor="jobTitle">Job title</Label>
        <Input
          id="jobTitle"
          value={profile.jobTitle || ''}
          onChange={(e) => updateField('profile.jobTitle', e.target.value.slice(0, MAX_NAME))}
          placeholder="e.g. Junior Full-Stack Developer"
          maxLength={MAX_NAME}
        />
        <p className="text-xs text-muted mt-1 text-right font-mono">
          {(profile.jobTitle || '').length}/{MAX_NAME}
        </p>
      </div>

      <div>
        <div className="flex items-center justify-between gap-2 mb-1">
          <Label htmlFor="bio" className="mb-0">About me</Label>
          {onGenerateAbout && (
            <Button
              variant="secondary"
              onClick={onGenerateAbout}
              className="text-xs px-2.5 py-1 h-7"
            >
              <Sparkles className="h-3 w-3 text-brand" aria-hidden="true" />
              Generate with AI
            </Button>
          )}
        </div>
        <Textarea
          id="bio"
          value={profile.bio || ''}
          onChange={(e) => updateField('profile.bio', e.target.value.slice(0, MAX_BIO))}
          placeholder="A brief bio summarizing your background, passions, and goals…"
          rows={5}
          maxLength={MAX_BIO}
        />
        <p className="text-xs text-muted mt-1 text-right font-mono">
          {(profile.bio || '').length}/{MAX_BIO}
        </p>
      </div>
    </div>
  );
}
