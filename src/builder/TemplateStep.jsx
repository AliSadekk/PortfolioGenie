import { TEMPLATES } from '../templates/index';
import { Check } from 'lucide-react';

/**
 * TemplateStep — Lets the user pick between available portfolio templates.
 */
export default function TemplateStep({ currentTemplate, setTemplate }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-serif font-semibold">Template</h2>
        <p className="text-sm text-muted mt-1">
          Choose a visual style for your portfolio website. The live preview updates instantly.
        </p>
      </div>

      <div className="grid gap-3.5">
        {TEMPLATES.map((tpl) => {
          const isSelected = currentTemplate === tpl.id;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => setTemplate(tpl.id)}
              aria-pressed={isSelected}
              className={`w-full text-left p-4 border-2 rounded-[4px] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                isSelected
                  ? 'border-brand bg-brand/5 shadow-2xs'
                  : 'border-line bg-white/40 hover:border-brand/40 hover:bg-white/70'
              }`}
            >
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <p className="font-semibold font-serif text-base text-ink">{tpl.name}</p>
                    {Array.isArray(tpl.swatches) && (
                      <span className="inline-flex items-center gap-1" aria-hidden="true">
                        {tpl.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="h-3 w-3 rounded-full border border-black/15"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted mt-1">{tpl.description}</p>
                </div>
                {isSelected && (
                  <span className="shrink-0 inline-flex items-center gap-1 text-xs font-mono text-brand bg-brand/10 border border-brand/30 px-2.5 py-1 rounded-[3px]">
                    <Check className="h-3 w-3" aria-hidden="true" />
                    Selected
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
