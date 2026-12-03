interface StatusPanelProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function StatusPanel({ title, description, actionLabel, onAction }: StatusPanelProps) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-center shadow-sm">
      <p className="text-base font-semibold text-zinc-900">{title}</p>
      {description ? <p className="mt-2 text-sm leading-6 text-zinc-600">{description}</p> : null}
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex h-11 items-center justify-center rounded-full bg-zinc-900 px-5 text-sm font-medium text-white transition hover:bg-zinc-700"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
