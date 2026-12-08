import { useEffect, useId, useRef, useState } from 'react';
import Button from '../components/Button';
import Textarea from '../components/Textarea';
import Label from '../components/Label';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';
import { Check, Sparkles, X } from 'lucide-react';

/**
 * AiReviewDialog — Lets the user review, edit, accept, or discard an AI suggestion.
 */
export default function AiReviewDialog({
  open,
  title = 'Review AI Suggestion',
  loading = false,
  error = '',
  originalText = '',
  initialSuggestion = '',
  maxLength = 1000,
  onAccept,
  onClose,
}) {
  const dialogRef = useRef(null);
  const textareaId = useId();
  const [editState, setEditState] = useState({ base: '', value: null });

  const draft =
    editState.base === initialSuggestion && editState.value !== null
      ? editState.value
      : initialSuggestion || '';

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const handleAccept = () => {
    const cleaned = draft.trim().slice(0, maxLength);
    if (!cleaned) return;
    onAccept?.(cleaned);
    onClose?.();
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="ai-review-title"
      className="w-[calc(100%-2rem)] max-w-[640px] max-h-[calc(100vh-2rem)] p-0 bg-paper text-ink border border-line rounded-[2px] backdrop:bg-ink/40"
    >
      <div className="flex flex-col max-h-[calc(100vh-2rem)]">
        <div className="flex items-start justify-between gap-4 p-6 border-b border-line">
          <h2 id="ai-review-title" className="text-xl font-serif font-semibold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-brand" aria-hidden="true" />
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-muted hover:text-ink rounded-[2px]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {loading && (
            <div className="flex items-center gap-3 text-sm font-mono text-muted py-4">
              <Spinner size={20} />
              Generating suggestion…
            </div>
          )}

          {!loading && error && (
            <div className="space-y-2">
              <ErrorMessage>{error}</ErrorMessage>
              <p className="text-xs text-muted">
                Your original text has been preserved unchanged.
              </p>
            </div>
          )}

          {!loading && !error && (
            <>
              {originalText && (
                <div className="p-3 border border-line rounded-[2px] bg-white/40">
                  <p className="text-xs font-mono uppercase tracking-wider text-muted mb-1">
                    Original
                  </p>
                  <p className="text-xs text-muted whitespace-pre-line">{originalText}</p>
                </div>
              )}

              <div>
                <Label htmlFor={textareaId}>AI Suggestion (editable before accepting)</Label>
                <Textarea
                  id={textareaId}
                  rows={5}
                  value={draft}
                  onChange={(e) =>
                    setEditState({
                      base: initialSuggestion,
                      value: e.target.value.slice(0, maxLength),
                    })
                  }
                  maxLength={maxLength}
                />
                <p className="text-xs text-muted mt-1 text-right font-mono">
                  {draft.length}/{maxLength}
                </p>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 p-6 border-t border-line">
          <Button variant="secondary" onClick={onClose}>
            {error ? 'Close' : 'Discard'}
          </Button>
          {!loading && !error && (
            <Button variant="primary" onClick={handleAccept} disabled={!draft.trim()}>
              <Check className="h-4 w-4" aria-hidden="true" />
              Accept
            </Button>
          )}
        </div>
      </div>
    </dialog>
  );
}
