/**
 * EmptyState — shared UI for empty lists (owner: alaa).
 * Shows an optional icon, a title, a short hint and an optional action (e.g. a Button).
 *
 * <EmptyState title="No projects added yet." action={<Button>Add</Button>} />
 */
export default function EmptyState({ icon: Icon, title, description, action, className = '' }) {
  return (
    <div
      role="status"
      className={`border border-dashed border-line rounded-[2px] p-8 text-center ${className}`}
    >
      {Icon && (
        <div className="h-10 w-10 rounded-full bg-brand/10 text-brand flex items-center justify-center mx-auto mb-3">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      )}
      {title && <p className="text-sm font-medium text-ink">{title}</p>}
      {description && <p className="text-sm text-muted mt-1">{description}</p>}
      {action && <div className="mt-4 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}
