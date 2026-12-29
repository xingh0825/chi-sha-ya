interface FilterCardProps {
  indoorOnly: boolean;
  historyCount: number;
  onToggleIndoorOnly: (indoorOnly: boolean) => void;
  onClearHistory: () => void;
}

export function FilterCard({
  indoorOnly,
  historyCount,
  onToggleIndoorOnly,
  onClearHistory,
}: FilterCardProps) {
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <label
            htmlFor="indoor-only-switch"
            className="block cursor-pointer text-sm font-medium text-ink"
          >
            仅看室内/地下直达
          </label>
          <p className="mt-0.5 text-xs text-ink-muted">
            开启后过滤露天步行餐厅，防淋雨防晒
          </p>
        </div>
        <input
          id="indoor-only-switch"
          type="checkbox"
          role={
            typeof HTMLInputElement !== 'undefined' && 'switch' in HTMLInputElement.prototype
              ? undefined
              : 'switch'
          }
          checked={indoorOnly}
          onChange={(event) => onToggleIndoorOnly(event.target.checked)}
          {...({ switch: '' } as Record<string, string>)}
        />
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line/70 pt-3">
        <p className="text-xs text-ink-muted tabular-nums">
          {historyCount > 0
            ? `已记忆近 3 天 ${historyCount} 次抽签，自动降低重复权重`
            : '近 3 天暂无抽签记录，后续会自动记忆并降权'}
        </p>
        {historyCount > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="shrink-0 cursor-pointer text-xs font-medium text-accent-ink hover:underline"
          >
            清空记录
          </button>
        )}
      </div>
    </div>
  );
}
